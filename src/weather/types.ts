// Mirrors the response of /api/weather (see api/weather.ts).

export type WeatherKind = 'clear' | 'clouds' | 'rain' | 'drizzle' | 'thunderstorm' | 'snow' | 'fog'

export interface WeatherSnapshot {
  /** e.g. "New York, NY 10010" */
  locationLabel: string
  zip: string | null
  temperatureF: number
  feelsLikeF: number
  highF: number
  lowF: number
  kind: WeatherKind
  description: string
  windSpeed: number
  /** Highest chance of rain/snow for the rest of today, 0..1 */
  precipitationChance: number
  /** Local hour (0-23) when precipitation first looks likely today, or null */
  precipitationStartHour: number | null
  /** The next few forecast points (3 hours apart), soonest first. */
  hourly: HourlyForecast[]
}

export interface HourlyForecast {
  /** Local hour at the location, 0-23 */
  hour: number
  temperatureF: number
  kind: WeatherKind
  /** Chance of rain/snow, 0..1 */
  precipitationChance: number
}

export const toCelsius = (f: number) => (f - 32) * 5 / 9
