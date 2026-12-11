// Vercel serverless function:
//   POST /api/details   { label, piece? }  →  { material, care }
// Asks Gemini to read a garment's care label (and look at the piece) so the
// Details page can fill in Material and Care Instruction. Keeps the Gemini key
// on the server (env var GEMINI_API_KEY), like api/outfit.ts.

import type { DetailsRequest, DetailsResponse } from '../src/wardrobe/detailsApi.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const API_REVISION = '2026-05-20'
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const MAX_IMAGE_CHARS = 2_000_000 // ~1.5 MB of JPEG

const SCHEMA = {
  type: 'object',
  properties: {
    material: {
      type: 'string',
      description: 'The fibre content exactly as the label gives it, e.g. "60% cotton, 40% polyester". Empty string if the label does not show it.',
    },
    care: {
      type: 'string',
      description: 'The care instructions in short plain English (under 15 words), e.g. "Machine wash cold, tumble dry low, do not bleach". Translate care symbols. Empty string if the label does not show any.',
    },
  },
  required: ['material', 'care'],
}

const INSTRUCTIONS = `You read clothing care labels for Ease, a wardrobe app.
The first photo is the garment's care label (sewn-in label or shop tag). A second photo of the whole garment may follow.
- Material: copy the fibre content from the label, in English, lowercase fibre names, percentages first ("100% wool", "60% cotton, 40% polyester"). Write fibre names out in full, never as codes or in another language: PES/PL → polyester, CO → cotton, EL/EA → elastane, WO → wool, LI → linen, VI/CV → viscose, PA → polyamide (nylon), "baumwolle"/"coton"/"algodón" → cotton. If several parts are listed (shell, lining), give the main fabric first, e.g. "shell: 100% wool; lining: 100% viscose".
- Care: summarise the washing, drying, ironing and bleaching instructions in short plain English, translating any care symbols.
- Only report what the label shows. If the label is unreadable or missing something, leave that field as an empty string — do not guess.
Reply with JSON only.`

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

/** Finds the model's JSON reply wherever the response puts its text. */
function findReply(body: unknown): DetailsResponse | null {
  const seen: unknown[] = [body]
  while (seen.length) {
    const node = seen.shift()
    if (typeof node === 'string') {
      try {
        const parsed = JSON.parse(node)
        if (parsed && typeof parsed.material === 'string' && typeof parsed.care === 'string') return parsed as DetailsResponse
      } catch { /* not the reply */ }
    } else if (node && typeof node === 'object') {
      seen.push(...Object.values(node))
    }
  }
  return null
}

export async function handleDetailsRequest(request: Request, apiKey: string | undefined, model = DEFAULT_MODEL): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Use POST' }, 405)
  if (!apiKey) return json({ error: 'Label reading isn’t set up yet' }, 503)

  const body = await request.json().catch(() => null) as DetailsRequest | null
  if (!body || typeof body.label !== 'string' || !body.label || body.label.length > MAX_IMAGE_CHARS) {
    return json({ error: 'Bad request' }, 400)
  }

  const input: object[] = [
    { type: 'text', text: INSTRUCTIONS },
    { type: 'text', text: 'Care label:' },
    { type: 'image', data: body.label, mime_type: 'image/jpeg' },
  ]
  if (typeof body.piece === 'string' && body.piece && body.piece.length <= MAX_IMAGE_CHARS) {
    input.push({ type: 'text', text: 'The garment:' }, { type: 'image', data: body.piece, mime_type: 'image/jpeg' })
  }

  let upstream: Response
  try {
    upstream = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json', 'Api-Revision': API_REVISION },
      body: JSON.stringify({
        model,
        input,
        response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA },
      }),
    })
  } catch {
    return json({ error: 'Could not reach Gemini right now' }, 502)
  }
  if (!upstream.ok) {
    console.error('[details] Gemini returned', upstream.status, (await upstream.text()).slice(0, 500))
    return json({ error: 'Could not read the label right now' }, upstream.status === 429 ? 429 : 502)
  }

  const reply = findReply(await upstream.json().catch(() => null))
  if (!reply) return json({ error: 'Could not read the label right now' }, 502)
  return json({ material: reply.material.trim().slice(0, 120), care: reply.care.trim().slice(0, 160) } satisfies DetailsResponse)
}

export function POST(request: Request): Promise<Response> {
  return handleDetailsRequest(request, process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL || undefined)
}
