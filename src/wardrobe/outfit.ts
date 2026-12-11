import type { WeatherSnapshot } from '../weather/types'
import type { Category, Illustration } from './categories'
import type { PieceView } from './pieces'

export type OutfitRole = 'outer' | 'top' | 'bottom' | 'dress'

export interface OutfitItem {
  /** Set for the app's own picks; Gemini's picks are free-form. */
  role?: OutfitRole
  categoryId: string
  /** The piece to wear, or null when the user owns nothing that fits yet. */
  piece: PieceView | null
  /** What the tile shows when there's no piece: the category's drawing. */
  illustration?: Illustration
  label: string
}

/**
 * Category groups to try for one part of the outfit, best first.
 * Categories in the same group are equally good (jeans or pants), so their
 * pieces are pooled; the next group is only used if the first has no pieces.
 */
interface Slot {
  role: OutfitRole
  groups: string[][]
}

const RAIN_KINDS = new Set(['rain', 'drizzle', 'thunderstorm', 'snow'])
const WINDY_MPH = 20

/** Which parts make up today's outfit, by how it feels outside. */
function slotsFor(w: WeatherSnapshot): Slot[] {
  const feels = w.feelsLikeF
  const soon = (w.hourly ?? []).slice(0, 3)
  const wet = RAIN_KINDS.has(w.kind) || w.precipitationChance >= 0.4
    || soon.some(h => RAIN_KINDS.has(h.kind) && h.precipitationChance >= 0.3)
  const windy = w.windSpeed >= WINDY_MPH
  const coolingOff = soon.some(h => w.temperatureF - h.temperatureF >= 12 && h.temperatureF < 60)
  const needsLayer = wet || windy || coolingOff

  const coat: Slot = { role: 'outer', groups: [['coats'], ['jackets']] }
  const jacket: Slot = { role: 'outer', groups: [['jackets'], ['coats']] }
  const warmTop: Slot = { role: 'top', groups: [['sweaters'], ['shirts', 't-shirts']] }
  const lightTop: Slot = { role: 'top', groups: [['shirts', 't-shirts'], ['sweaters']] }
  const longBottom: Slot = { role: 'bottom', groups: [['pants', 'jeans'], ['skirts'], ['shorts']] }
  const anyBottom: Slot = { role: 'bottom', groups: [['jeans', 'pants', 'shorts', 'skirts']] }
  const shorts: Slot = { role: 'bottom', groups: [['shorts', 'skirts'], ['jeans', 'pants']] }

  if (feels < 45) return [coat, warmTop, longBottom] // coat + sweater + pants
  if (feels < 58) return [jacket, warmTop, longBottom] // jacket + sweater + jeans
  if (feels < 68) return [jacket, lightTop, longBottom] // light jacket + shirt + jeans
  if (feels < 78) return needsLayer ? [jacket, lightTop, wet ? longBottom : anyBottom] : [lightTop, anyBottom]
  return needsLayer ? [jacket, lightTop, shorts] : [lightTop, shorts] // t-shirt + shorts
}

/** Days since 1970 in local time, so the outfit changes once a day. */
export function localDay(now = new Date()) {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000)
}

/**
 * A matching set for today's weather, one piece per part (outer layer, top,
 * bottom), picked from the user's own pieces. Each day — or each `shuffle` —
 * rotates to different pieces. Parts the user owns nothing for show the
 * category's drawing instead (left out if the user deleted those categories).
 */
export function outfitFor(
  weather: WeatherSnapshot,
  pieces: PieceView[],
  categories: Category[],
  day = localDay(),
  shuffle = 0,
): OutfitItem[] {
  let slots = slotsFor(weather)
  // Some days (every other one), a dress stands in for the top and bottom when it's mild enough.
  const dress: Slot = { role: 'dress', groups: [['dresses']] }
  if (weather.feelsLikeF >= 58 && (day + shuffle) % 2 === 1 && pieces.some(p => p.categoryId === 'dresses')) {
    slots = [...slots.filter(s => s.role === 'outer'), dress]
  }
  return slots.flatMap((slot, i): OutfitItem[] => {
    const group = slot.groups.find(g => pieces.some(p => g.includes(p.categoryId)))
    const pool = group ? pieces.filter(p => group.includes(p.categoryId)) : []
    if (pool.length) {
      // Every part moves on one piece a day, so everything gets worn in turn.
      const piece = pool[(day + shuffle + i) % pool.length]
      return [{ role: slot.role, categoryId: piece.categoryId, piece, label: piece.name }]
    }
    // Nothing to wear for this part: show the first of its categories the user still has.
    // If they deleted all of them, leave the part out.
    const category = slot.groups.flat().map(id => categories.find(c => c.id === id)).find(c => !!c)
    if (!category) return []
    return [{
      role: slot.role, categoryId: category.id, piece: null,
      illustration: category.illustration ?? undefined, label: category.label,
    }]
  })
}
