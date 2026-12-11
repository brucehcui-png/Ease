// Reads a care label with Gemini, through POST /api/details.
import type { DetailsRequest, DetailsResponse } from './detailsApi'

const MAX_EDGE = 1600

/** A photo as a smallish JPEG in base64, sharp enough for a care label's small print. */
export async function photoForGemini(photo: Blob, maxEdge = MAX_EDGE): Promise<string> {
  let blob = photo
  try {
    const bitmap = await createImageBitmap(photo)
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    blob = (await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85))) ?? photo
  } catch { /* keep the original */ }
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

/** Ask Gemini (through /api/details) to read a care label. Null if it can't right now. */
export async function readCareLabel(label: Blob, piece?: Blob): Promise<DetailsResponse | null> {
  try {
    const body: DetailsRequest = {
      label: await photoForGemini(label),
      piece: piece ? await photoForGemini(piece, 768) : undefined,
    }
    const res = await fetch('/api/details', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return null
    const reply = await res.json() as DetailsResponse
    return { material: String(reply.material ?? '').trim(), care: String(reply.care ?? '').trim() }
  } catch {
    return null
  }
}
