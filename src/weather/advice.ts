import type { WeatherKind, WeatherSnapshot } from './types'

export type ClothingCategory = 'tops' | 'bottoms' | 'outerwear' | 'shoes'

export interface WeatherAdvice {
  /** The one-line nudge on the weather card. */
  sentence: string
  /** Wardrobe section to open from the advice or a reminder notification. */
  focusCategory: ClothingCategory
}

const wet = (k: WeatherKind) => k === 'rain' || k === 'drizzle' || k === 'thunderstorm'

function partOfDay(hour: number) {
  if (hour < 12) return 'this morning'
  if (hour < 17) return 'this afternoon'
  return 'tonight'
}

export function adviceFor(w: WeatherSnapshot): WeatherAdvice {
  const feels = w.feelsLikeF

  if (w.kind === 'snow') {
    return { sentence: 'Snow today. Bundle up in your warmest coat!', focusCategory: 'outerwear' }
  }
  if (wet(w.kind) || w.precipitationChance >= 0.4) {
    const when = w.precipitationStartHour === null ? 'today' : partOfDay(w.precipitationStartHour)
    return { sentence: `Rain ${when}. Grab your rain jacket!`, focusCategory: 'outerwear' }
  }
  if (feels < 40) return { sentence: 'Put on your warmest layers today!', focusCategory: 'outerwear' }
  if (feels < 60) return { sentence: 'Put on some warm clothes today!', focusCategory: 'outerwear' }
  if (feels < 78) return { sentence: 'Light layers are perfect today!', focusCategory: 'tops' }
  return { sentence: 'Keep it light and breezy today!', focusCategory: 'tops' }
}
