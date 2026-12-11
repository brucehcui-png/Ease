import { useEffect, useMemo, useState } from 'react'
import type { OutfitPieceInput, OutfitRequest, OutfitResponse } from './outfitApi'
import type { WeatherSnapshot } from '../weather/types'
import type { Category } from './categories'
import { localDay, outfitFor, type OutfitItem } from './outfit'
import type { PieceView } from './pieces'

const CACHE_KEY = 'ease.outfit.v1'
const THUMB_EDGE = 256

interface Cached extends OutfitResponse {
  key: string
  day: number
}

function readCache(): Cached | null {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') } catch { return null }
}
function writeCache(c: Cached) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)) } catch { /* storage blocked */ }
}

/**
 * Same day, similar weather, same wardrobe → same outfit, so the stylist is
 * asked about once a day (again only if the weather turns or pieces change).
 */
function outfitKey(w: WeatherSnapshot, pieces: PieceView[], day: number) {
  const wet = ['rain', 'drizzle', 'thunderstorm', 'snow'].includes(w.kind) || w.precipitationChance >= 0.4
  const wardrobe = pieces.map(p => `${p.id}:${p.photo ? p.photo.size : ''}:${p.material ?? ''}`).sort().join(',')
  return `${day}|${Math.round(w.feelsLikeF / 8)}|${wet}|${w.windSpeed >= 20}|${wardrobe}`
}

/** A small JPEG of a photo, base64, so Gemini can see the piece. */
async function thumbnail(photo: Blob): Promise<string | undefined> {
  try {
    const bitmap = await createImageBitmap(photo)
    const scale = Math.min(1, THUMB_EDGE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.7).split(',')[1]
  } catch {
    return undefined
  }
}

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`

async function askStylist(w: WeatherSnapshot, pieces: PieceView[], categories: Category[], previous?: string[]) {
  const label = (id: string) => categories.find(c => c.id === id)?.label ?? id
  const input: OutfitPieceInput[] = await Promise.all(pieces.map(async p => ({
    id: p.id,
    categoryId: p.categoryId,
    category: label(p.categoryId),
    name: p.name,
    look: p.photo ? undefined : p.illustration?.look,
    material: p.material || undefined,
    photo: p.photo ? await thumbnail(p.photo) : undefined,
  })))
  const body: OutfitRequest = {
    weather: {
      feelsLikeF: w.feelsLikeF, temperatureF: w.temperatureF, highF: w.highF, lowF: w.lowF,
      description: w.description, windSpeed: w.windSpeed, precipitationChance: w.precipitationChance,
      isNight: w.isNight,
      later: (w.hourly ?? []).map(h =>
        `${hourLabel(h.hour)} ${Math.round(h.temperatureF)}°F ${h.kind}${h.precipitationChance >= 0.3 ? ` ${Math.round(h.precipitationChance * 100)}%` : ''}`),
    },
    pieces: input,
    previous,
  }
  const res = await fetch('/api/outfit', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`outfit ${res.status}`)
  return res.json() as Promise<OutfitResponse>
}

export interface OutfitState {
  items: OutfitItem[]
  /** Gemini's one-line reason, when the outfit came from it. */
  note?: string
  source: 'stylist' | 'rules'
}

/**
 * Today's outfit. Gemini picks freely from every piece in the wardrobe
 * (capsule style: anything can pair with anything). Until it answers — or if
 * it can't (offline, no key, rate limit) — the app's own weather rules fill in.
 */
export function useOutfit(weather: WeatherSnapshot | null, pieces: PieceView[] | null, categories: Category[]): OutfitState | null {
  const day = localDay()
  const key = weather && pieces ? outfitKey(weather, pieces, day) : null
  const [answer, setAnswer] = useState<Cached | null>(readCache)

  useEffect(() => {
    if (!key || !weather || !pieces || pieces.length < 2) return
    const cached = readCache()
    if (cached?.key === key) { setAnswer(cached); return }
    let cancelled = false
    // Pass the last outfit from an earlier day so tomorrow isn't the same.
    const previous = cached && cached.day !== day ? cached.pieceIds : undefined
    askStylist(weather, pieces, categories, previous)
      .then(reply => {
        if (cancelled) return
        const next = { ...reply, key, day }
        writeCache(next)
        setAnswer(next)
      })
      .catch(() => { /* keep the rule-based outfit */ })
    return () => { cancelled = true }
    // `key` captures everything about weather and pieces that matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return useMemo(() => {
    if (!weather || !pieces) return null
    if (answer?.key === key) {
      const chosen = answer.pieceIds.map(id => pieces.find(p => p.id === id)).filter((p): p is PieceView => !!p)
      if (chosen.length >= 2 || chosen.some(p => p.categoryId === 'dresses')) {
        return {
          source: 'stylist',
          note: answer.note,
          items: chosen.map(piece => ({ categoryId: piece.categoryId, piece, label: piece.name })),
        }
      }
    }
    return { source: 'rules', items: outfitFor(weather, pieces, categories, day) }
  }, [answer, key, weather, pieces, categories, day])
}
