import { useCallback, useEffect, useState } from 'react'
import type { WeatherSnapshot } from './types'

const ZIP_KEY = 'ease.zip'
/** Last place the device reported, so the weather shows right away next time. */
const COORDS_KEY = 'ease.lastCoords'

export type WeatherState =
  | { status: 'loading' }
  | { status: 'ready'; weather: WeatherSnapshot }
  /**
   * No location yet. `denied`: the user (or the phone's settings) blocked it,
   * so only Settings or a ZIP code can help. `unavailable`: it failed or timed
   * out, so asking again from a tap may work.
   */
  | { status: 'needs-location'; reason: 'denied' | 'unavailable' }
  | { status: 'error'; message: string }

function readZip(): string | null {
  try { return localStorage.getItem(ZIP_KEY) } catch { return null }
}
function writeZip(zip: string | null) {
  try {
    if (zip) localStorage.setItem(ZIP_KEY, zip)
    else localStorage.removeItem(ZIP_KEY)
  } catch { /* storage blocked (private mode) */ }
}

interface Coords { lat: string; lon: string }

function readCoords(): Coords | null {
  try {
    const c = JSON.parse(localStorage.getItem(COORDS_KEY) ?? 'null')
    return c && typeof c.lat === 'string' && typeof c.lon === 'string' ? c : null
  } catch { return null }
}
function writeCoords(c: Coords) {
  try { localStorage.setItem(COORDS_KEY, JSON.stringify(c)) } catch { /* storage blocked */ }
}

class LocationError extends Error {
  readonly denied: boolean
  constructor(denied: boolean) {
    super(denied ? 'denied' : 'unavailable')
    this.denied = denied
  }
}

/** The device's position, rounded to ~100 m (plenty for weather). */
function currentPosition(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new LocationError(false))
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude.toFixed(3), lon: p.coords.longitude.toFixed(3) }),
      err => reject(new LocationError(err.code === err.PERMISSION_DENIED)),
      // A position from the last hour is fine for weather, and much faster.
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60 * 60_000 })
  })
}

/** Within ~1 km: not worth fetching the weather again. */
const near = (a: Coords, b: Coords) =>
  Math.abs(+a.lat - +b.lat) < 0.01 && Math.abs(+a.lon - +b.lon) < 0.01

async function fetchWeather(params: Record<string, string>): Promise<WeatherSnapshot> {
  const res = await fetch(`/api/weather?${new URLSearchParams(params)}`)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Could not load the weather right now')
  return body as WeatherSnapshot
}

/**
 * Today's weather for a saved ZIP code if the user picked one, otherwise for
 * the device's location. The last location is remembered, so the weather
 * shows straight away while the phone works out where it is now; the user is
 * only asked when Ease has never had a location.
 */
export function useWeather() {
  const [zip, setZipState] = useState<string | null>(readZip)
  const [state, setState] = useState<WeatherState>({ status: 'loading' })

  const load = useCallback(async (signal: { cancelled: boolean }) => {
    setState({ status: 'loading' })
    const show = async (params: Record<string, string>) => {
      const weather = await fetchWeather(params)
      if (!signal.cancelled) setState({ status: 'ready', weather })
    }
    try {
      if (zip) return await show({ zip })

      const last = readCoords()
      if (last) {
        // Show the last place first, then move if the phone is somewhere else now.
        // If the last place won't load, still try where the phone is now before giving up.
        const shownLast = await show({ ...last }).then(() => true, () => false)
        const now = await currentPosition().catch(() => null)
        if (now && (!shownLast || !near(now, last))) {
          writeCoords(now)
          await show({ ...now })
        } else if (!shownLast) {
          await show({ ...last })
        }
        return
      }

      try {
        const now = await currentPosition()
        writeCoords(now)
        await show({ ...now })
      } catch (e) {
        if (e instanceof LocationError) {
          if (!signal.cancelled) setState({ status: 'needs-location', reason: e.denied ? 'denied' : 'unavailable' })
          return
        }
        throw e
      }
    } catch (e) {
      if (!signal.cancelled) setState({ status: 'error', message: (e as Error).message })
    }
  }, [zip])

  useEffect(() => {
    const signal = { cancelled: false }
    load(signal)
    return () => { signal.cancelled = true }
  }, [load])

  const setZip = useCallback((next: string | null) => {
    writeZip(next)
    setZipState(next)
  }, [])

  /** "Use my location" from a tap: some phones only ask for permission after one. */
  const locate = useCallback(() => {
    writeZip(null)
    setZipState(null)
    load({ cancelled: false })
  }, [load])

  const retry = useCallback(() => { load({ cancelled: false }) }, [load])

  return { state, zip, setZip, retry, locate }
}
