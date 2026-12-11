// Vercel serverless function:
//   POST /api/outfit   { weather, pieces, previous? }  →  { pieceIds, note }
// Asks Gemini to put together today's outfit from any of the user's pieces,
// capsule-wardrobe style: anything can pair with anything, so there are no
// fixed sets. Keeps the Gemini key on the server (env var GEMINI_API_KEY).
// Uses the Gemini Interactions API with a JSON schema for the reply.

import type { OutfitPieceInput, OutfitRequest, OutfitResponse } from '../src/wardrobe/outfitApi.ts'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const API_REVISION = '2026-05-20'
/** Fast, stable and on the free tier. Override with GEMINI_MODEL. */
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const MAX_PIECES = 80
const MAX_IMAGE_CHARS = 120_000 // ~90 KB of JPEG per thumbnail

const SCHEMA = {
  type: 'object',
  properties: {
    pieceIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Ids of the 2 to 4 pieces to wear, outer layer first, then top, then bottom.',
    },
    note: { type: 'string', description: 'One short, friendly sentence (under 15 words) on why this works today. Mention only the chosen pieces, described accurately.' },
  },
  required: ['pieceIds', 'note'],
}

const INSTRUCTIONS = `You are the stylist in Ease, a capsule-wardrobe app. The user owns a small set of pieces that are meant to mix and match freely: any top can go with any bottom, any layer over any top.

Choose ONE outfit for today from the pieces listed, for the weather given:
- 1 to 4 pieces, each from a different category, that together make a complete, wearable outfit: always something for the bottom half and something for the top half (a piece from Dresses — a dress, jumpsuit, romper or overalls — covers both), plus an outer layer when it is cold, wet or windy, or will be later today. Coats are heavy winter coats; Jackets are lighter layers.
- Dress for how it feels and for later today: warm layers below about 50°F, a light layer around 55–68°F, light breathable pieces above about 78°F.
- Match the weight of the outer layer to the temperature: heavy coats and puffers only when it is cold; above about 55°F pick a lighter jacket, and for rain at mild temperatures prefer a windbreaker or other water-resistant light jacket.
- Make the colours and styles go together.
- If "previous" is given, pick a different combination when the wardrobe allows it, so the user wears everything in turn.
- Only use ids from the list. If a part is missing from the wardrobe (no bottoms at all, for example), leave it out rather than inventing one.
Reply with JSON only.`

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

function describe(p: OutfitPieceInput): string {
  const bits = [`id: ${p.id}`, `category: ${p.category}`, `name: ${p.name}`]
  if (p.look) bits.push(`looks like: ${p.look}`)
  if (p.material) bits.push(`material: ${p.material}`)
  if (p.photo) bits.push('photo: attached below')
  return bits.join(' | ')
}

function buildInput(req: OutfitRequest) {
  const w = req.weather
  const weatherText = [
    `Feels like ${Math.round(w.feelsLikeF)}°F (actual ${Math.round(w.temperatureF)}°F, high ${Math.round(w.highF)}°F, low ${Math.round(w.lowF)}°F).`,
    `${w.description}, wind ${Math.round(w.windSpeed)} mph, ${Math.round(w.precipitationChance * 100)}% chance of rain or snow today.`,
    w.isNight ? 'It is night now.' : '',
    w.later.length ? `Next few hours: ${w.later.join('; ')}.` : '',
  ].filter(Boolean).join(' ')

  const parts: object[] = [{
    type: 'text',
    text: `${INSTRUCTIONS}\n\nWEATHER\n${weatherText}\n\nPIECES\n${req.pieces.map(describe).join('\n')}`
      + (req.previous?.length ? `\n\nPREVIOUS OUTFIT\n${req.previous.join(', ')}` : ''),
  }]
  for (const p of req.pieces) {
    if (!p.photo) continue
    parts.push({ type: 'text', text: `Photo of ${p.id}:` })
    parts.push({ type: 'image', data: p.photo, mime_type: 'image/jpeg' })
  }
  return parts
}

/** Finds the model's JSON reply wherever the response puts its text. */
function findReply(body: unknown): OutfitResponse | null {
  const seen: unknown[] = [body]
  while (seen.length) {
    const node = seen.shift()
    if (typeof node === 'string') {
      try {
        const parsed = JSON.parse(node)
        if (parsed && Array.isArray(parsed.pieceIds)) return parsed as OutfitResponse
      } catch { /* not the reply */ }
    } else if (node && typeof node === 'object') {
      seen.push(...Object.values(node))
    }
  }
  return null
}

function validRequest(body: unknown): body is OutfitRequest {
  const b = body as OutfitRequest
  return !!b && typeof b.weather?.feelsLikeF === 'number' && Array.isArray(b.pieces)
    && b.pieces.every(p => typeof p?.id === 'string' && typeof p.category === 'string' && typeof p.name === 'string')
}

export async function handleOutfitRequest(request: Request, apiKey: string | undefined, model = DEFAULT_MODEL): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Use POST' }, 405)
  if (!apiKey) return json({ error: 'Outfit suggestions aren’t set up yet' }, 503)

  const body = await request.json().catch(() => null)
  if (!validRequest(body)) return json({ error: 'Bad request' }, 400)
  const pieces = body.pieces.slice(0, MAX_PIECES).map(p => ({
    ...p,
    photo: p.photo && p.photo.length <= MAX_IMAGE_CHARS ? p.photo : undefined,
  }))
  if (pieces.length < 2) return json({ error: 'Add a few more pieces first' }, 422)

  let upstream: Response
  try {
    upstream = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json', 'Api-Revision': API_REVISION },
      body: JSON.stringify({
        model,
        input: buildInput({ ...body, pieces }),
        response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA },
      }),
    })
  } catch {
    return json({ error: 'Could not reach the stylist right now' }, 502)
  }
  if (!upstream.ok) {
    console.error('[outfit] Gemini returned', upstream.status, (await upstream.text()).slice(0, 500))
    return json({ error: 'Could not put an outfit together right now' }, upstream.status === 429 ? 429 : 502)
  }

  const reply = findReply(await upstream.json().catch(() => null))
  const known = new Set(pieces.map(p => p.id))
  const pieceIds = [...new Set(reply?.pieceIds.filter(id => known.has(id)) ?? [])].slice(0, 4)
  // One piece is only a whole outfit when it's a dress (or jumpsuit, romper…). Checked by the
  // category's id, not its name, since the user can rename categories ("Dress shirts" isn't one).
  const isDress = (id: string) => pieces.find(p => p.id === id)?.categoryId === 'dresses'
  if (pieceIds.length < 2 && !pieceIds.some(isDress)) return json({ error: 'Could not put an outfit together right now' }, 502)
  return json({ pieceIds, note: typeof reply?.note === 'string' ? reply.note.slice(0, 200) : '' } satisfies OutfitResponse)
}

export function POST(request: Request): Promise<Response> {
  return handleOutfitRequest(request, process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL || undefined)
}
