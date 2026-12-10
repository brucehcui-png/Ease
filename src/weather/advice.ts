import type { WeatherKind, WeatherSnapshot } from './types'

export type ClothingCategory = 'tops' | 'bottoms' | 'outerwear' | 'shoes'

export interface WeatherAdvice {
  /** The one-line nudge on the weather card. */
  sentence: string
  /** Wardrobe section to open from the advice or a reminder notification. */
  focusCategory: ClothingCategory
}

const WINDY_MPH = 20
/** Degrees the next few hours must rise or fall by to call it out. */
const BIG_SWING_F = 12

const isWet = (k: WeatherKind) => k === 'rain' || k === 'drizzle' || k === 'thunderstorm'

/** "this morning" / "this afternoon" / "tonight" for a local hour. */
function partOfDay(hour: number) {
  if (hour < 5) return 'tonight'
  if (hour < 12) return 'this morning'
  if (hour < 17) return 'this afternoon'
  return 'tonight'
}

/** "Morning storms" / "Afternoon storms" / "Storms tonight", kept short so it fits two lines. */
function leadWith(what: string, when: string) {
  if (when === 'this morning') return `Morning ${what.toLowerCase()}`
  if (when === 'this afternoon') return `Afternoon ${what.toLowerCase()}`
  return `${what} ${when}`
}

const advice = (sentence: string, focusCategory: ClothingCategory): WeatherAdvice => ({ sentence, focusCategory })

/**
 * Picks the sentence on the weather card, most important first:
 * storms → snow → rain → wind → a big change later → how it feels (7 bands).
 * Uses "tonight" instead of "today" after dark.
 */
export function adviceFor(w: WeatherSnapshot): WeatherAdvice {
  const feels = Math.round(w.feelsLikeF)
  const today = w.isNight ? 'tonight' : 'today'
  const hourly = w.hourly ?? []
  const nowWet = isWet(w.kind) || w.kind === 'snow'
  const soon = hourly.slice(0, 3) // next ~9 hours
  const later = (kind: WeatherKind) => soon.find(h => h.kind === kind && h.precipitationChance >= 0.3)
  const when = (hour: number | null | undefined) => (hour == null ? today : partOfDay(hour))

  // Storms
  const storm = w.kind === 'thunderstorm' ? { hour: null } : later('thunderstorm')
  if (storm) {
    return advice(w.kind === 'thunderstorm'
      ? 'Storms now. Wear your rain jacket!'
      : `${leadWith('Storms', when(storm.hour))}. Grab a raincoat!`, 'outerwear')
  }

  // Snow
  const snow = w.kind === 'snow' ? { hour: null } : later('snow')
  if (snow) {
    if (feels < 20) return advice('Snow and bitter cold. Bundle up!', 'outerwear')
    return advice(w.kind === 'snow'
      ? 'It’s snowing! Wear your boots.'
      : `Snow ${when(snow.hour)}. Wear your boots!`, 'shoes')
  }

  // Rain / drizzle
  const rainNext = later('rain') ?? later('drizzle')
  if (nowWet || rainNext || w.precipitationChance >= 0.4) {
    const drizzle = w.kind === 'drizzle' || (!nowWet && rainNext?.kind === 'drizzle')
    const hour = nowWet ? undefined : (rainNext?.hour ?? w.precipitationStartHour)
    if (drizzle) {
      return advice(nowWet ? 'Drizzly out. Bring a light rain layer!'
        : `${leadWith('Drizzle', when(hour))}. Grab a light layer!`, 'outerwear')
    }
    if (nowWet) {
      return advice(feels < 45 ? 'Cold rain now. Wear a warm rain jacket!'
        : 'Raining now. Grab your rain jacket!', 'outerwear')
    }
    return advice(`Rain ${when(hour)}. Grab your rain jacket!`, 'outerwear')
  }

  // Wind
  if (w.windSpeed >= WINDY_MPH) {
    return advice(feels < 55 ? 'Windy and cold. Wear a windproof jacket!'
      : `Breezy ${today}. Bring a windbreaker!`, 'outerwear')
  }

  // A big change in the next few hours
  const temps = soon.map(h => h.temperatureF)
  if (temps.length) {
    const warmest = Math.max(...temps)
    const coldest = Math.min(...temps)
    if (warmest - w.temperatureF >= BIG_SWING_F && feels < 70) {
      return advice('Chilly now, warmer later. Wear layers!', 'tops')
    }
    if (w.temperatureF - coldest >= BIG_SWING_F && coldest < 60) {
      return advice('Cooling off later. Bring a layer!', 'outerwear')
    }
  }

  // How it feels
  if (feels < 20) return advice('Bitter cold! Wear your warmest coat.', 'outerwear')
  if (feels < 35) return advice(`Freezing ${today}! Wear a winter coat.`, 'outerwear')
  if (feels < 50) return advice(`Chilly ${today}. Wear a warm jacket!`, 'outerwear')
  if (feels < 62) return advice(`Cool ${today}. Bring a light jacket!`, 'outerwear')
  if (feels < 72) return advice(`Mild ${today}. A light layer will do!`, 'tops')
  if (feels < 82) {
    return advice(w.isNight ? 'A warm night. T-shirt weather!' : 'Warm out! T-shirt weather today.', 'tops')
  }
  if (w.kind === 'clear' && !w.isNight) return advice('Sunny and hot! Keep it light today.', 'bottoms')
  return advice(`Hot ${today}! Keep it light and breezy.`, 'bottoms')
}
