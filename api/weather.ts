// Vercel serverless function:
//   GET /api/weather?lat=..&lon=..   (from the device's location)
//   GET /api/weather?zip=10010       (US ZIP code, from the location button)
// Keeps the OpenWeatherMap key on the server (env var OPENWEATHER_API_KEY).
// Uses the free 2.5 endpoints: current weather + 5-day / 3-hour forecast.

const OWM = 'https://api.openweathermap.org'
// OpenStreetMap reverse geocoding, for state + ZIP (OpenWeatherMap only returns the city).
const NOMINATIM = 'https://nominatim.openstreetmap.org/reverse'
const USER_AGENT = 'Ease-wardrobe-app/0.1'
/** How many upcoming forecast points to return (the free forecast is every 3 hours). */
const HOURLY_COUNT = 5

interface OWMMain { temp: number; feels_like: number; temp_min: number; temp_max: number }
interface OWMCondition { id: number; description: string; icon: string }
interface OWMCurrent { name: string; timezone: number; main: OWMMain; weather: OWMCondition[]; wind: { speed: number } }
interface OWMForecast {
  city: { timezone: number }
  list: { dt: number; main: OWMMain; weather: OWMCondition[]; pop?: number }[]
}

export type WeatherKind = 'clear' | 'partly' | 'clouds' | 'rain' | 'drizzle' | 'thunderstorm' | 'snow' | 'fog'

/** What the app receives. Mirrored in src/weather/types.ts. All temperatures are °F. */
export interface WeatherSnapshot {
  /** e.g. "New York, NY 10010" */
  locationLabel: string
  zip: string | null
  temperatureF: number
  feelsLikeF: number
  highF: number
  lowF: number
  kind: WeatherKind
  /** True when it's night at the location (sun down): clear skies show a moon. */
  isNight: boolean
  description: string
  /** mph */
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
  isNight: boolean
  /** Chance of rain/snow, 0..1 */
  precipitationChance: number
}

export class WeatherError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

/** OpenWeatherMap condition ids: https://openweathermap.org/weather-conditions */
export function kindFromId(id: number): WeatherKind {
  if (id >= 200 && id < 300) return 'thunderstorm'
  if (id >= 300 && id < 400) return 'drizzle'
  if (id >= 500 && id < 600) return 'rain'
  if (id >= 600 && id < 700) return 'snow'
  if (id >= 700 && id < 800) return 'fog'
  if (id === 800) return 'clear'
  if (id === 801 || id === 802) return 'partly' // few / scattered clouds
  return 'clouds'
}

/** OpenWeatherMap icon codes end in "d" (day) or "n" (night), e.g. "04n". */
const isNightIcon = (icon: string | undefined) => icon?.endsWith('n') ?? false

const isWet = (k: WeatherKind) => k === 'rain' || k === 'drizzle' || k === 'thunderstorm'

async function getJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (res.status === 404) throw new WeatherError('Location not found', 404)
  if (!res.ok) throw new WeatherError(`Upstream returned ${res.status}`, res.status === 401 ? 500 : 502)
  return res.json() as Promise<T>
}

/** US ZIP → coordinates via OpenWeatherMap's geocoder. */
async function geocodeZip(zip: string, apiKey: string) {
  const g = await getJSON<{ lat: number; lon: number; name: string }>(
    `${OWM}/geo/1.0/zip?${new URLSearchParams({ zip: `${zip},US`, appid: apiKey })}`)
  return { lat: g.lat, lon: g.lon }
}

/** Coordinates → "City, ST 12345". Falls back to OpenWeatherMap's city name if this fails. */
async function describePlace(lat: number, lon: number, fallbackCity: string, knownZip: string | null) {
  try {
    const r = await getJSON<{ address?: Record<string, string> }>(
      `${NOMINATIM}?${new URLSearchParams({ lat: String(lat), lon: String(lon), format: 'jsonv2', zoom: '18', addressdetails: '1' })}`,
      { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' } })
    const a = r.address ?? {}
    const city = a.city ?? a.town ?? a.village ?? a.hamlet ?? fallbackCity
    const state = a['ISO3166-2-lvl4']?.split('-')[1] ?? a.state ?? ''
    const zip = knownZip ?? a.postcode?.split(/[-\s]/)[0] ?? null
    return { label: [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', '), zip }
  } catch {
    return { label: knownZip ? `${fallbackCity} ${knownZip}` : fallbackCity, zip: knownZip }
  }
}

export async function fetchWeather(lat: number, lon: number, apiKey: string, knownZip: string | null = null, now = Date.now()): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon), units: 'imperial', appid: apiKey })
  const [c, f] = await Promise.all([
    getJSON<OWMCurrent>(`${OWM}/data/2.5/weather?${params}`),
    getJSON<OWMForecast>(`${OWM}/data/2.5/forecast?${params}`),
  ])
  const place = await describePlace(lat, lon, c.name, knownZip)

  // "Today" in the location's own time zone (OWM gives the UTC offset in seconds).
  const offsetMs = (f.city?.timezone ?? c.timezone) * 1000
  const localNow = new Date(now + offsetMs)
  const endOfLocalDay = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate(), 23, 59, 59) - offsetMs
  const today = f.list.filter(e => e.dt * 1000 >= now - 3 * 3600_000 && e.dt * 1000 <= endOfLocalDay)

  const localHour = (ms: number) => new Date(ms + offsetMs).getUTCHours()
  const hourly = f.list.filter(e => e.dt * 1000 > now).slice(0, HOURLY_COUNT).map(e => ({
    hour: localHour(e.dt * 1000),
    temperatureF: e.main.temp,
    kind: kindFromId(e.weather[0]?.id ?? 800),
    isNight: isNightIcon(e.weather[0]?.icon),
    precipitationChance: e.pop ?? 0,
  }))

  // Only slots from now on: the start hour should never be a time that has already passed.
  const wet = today.find(e => e.dt * 1000 >= now && ((e.pop ?? 0) >= 0.4 || isWet(kindFromId(e.weather[0]?.id ?? 800))))
  const cond = c.weather[0]

  return {
    locationLabel: place.label,
    zip: place.zip,
    temperatureF: c.main.temp,
    feelsLikeF: c.main.feels_like,
    highF: Math.max(c.main.temp_max, ...today.map(e => e.main.temp_max)),
    lowF: Math.min(c.main.temp_min, ...today.map(e => e.main.temp_min)),
    kind: kindFromId(cond?.id ?? 800),
    isNight: isNightIcon(cond?.icon),
    description: cond?.description ?? '',
    windSpeed: c.wind.speed,
    precipitationChance: Math.max(0, ...today.map(e => e.pop ?? 0)),
    precipitationStartHour: wet ? localHour(wet.dt * 1000) : null,
    hourly,
  }
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers })

/** Shared by the Vercel function and the local dev server (vite.config.ts). */
export async function handleWeatherRequest(url: URL, apiKey: string | undefined): Promise<Response> {
  if (!apiKey) return json({ error: 'Server is missing OPENWEATHER_API_KEY' }, 500)

  const q = url.searchParams
  const zip = q.get('zip')?.trim() ?? null
  if (zip !== null && !/^\d{5}$/.test(zip)) return json({ error: 'Enter a 5-digit ZIP code' }, 400)

  const lat = Number(q.get('lat'))
  const lon = Number(q.get('lon'))
  const hasCoords = q.has('lat') && q.has('lon') && Number.isFinite(lat) && Number.isFinite(lon) &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180
  if (!zip && !hasCoords) return json({ error: 'Provide lat & lon, or zip' }, 400)

  try {
    const coords = zip ? await geocodeZip(zip, apiKey)
      // Round to ~1 km so nearby requests share the CDN cache.
      : { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 }
    const snapshot = await fetchWeather(coords.lat, coords.lon, apiKey, zip)
    return json(snapshot, 200, { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' })
  } catch (err) {
    if (err instanceof WeatherError && err.status === 404) return json({ error: 'We couldn’t find that ZIP code' }, 404)
    const status = err instanceof WeatherError ? err.status : 502
    return json({ error: 'Could not load the weather right now' }, status)
  }
}

export function GET(request: Request): Promise<Response> {
  return handleWeatherRequest(new URL(request.url), process.env.OPENWEATHER_API_KEY)
}
