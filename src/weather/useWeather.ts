import { useCallback, useEffect, useState } from 'react'
import type { WeatherSnapshot } from './types'

const ZIP_KEY = 'ease.zip'

export type WeatherState =
  | { status: 'loading' }
  | { status: 'ready'; weather: WeatherSnapshot }
  /** Location was denied or unavailable: ask for a ZIP code instead. */
  | { status: 'needs-location'; message: string }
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

function currentPosition(): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'))
    navigator.geolocation.getCurrentPosition(p => resolve(p.coords), reject,
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 30 * 60_000 })
  })
}

async function fetchWeather(params: Record<string, string>): Promise<WeatherSnapshot> {
  const res = await fetch(`/api/weather?${new URLSearchParams(params)}`)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Could not load the weather right now')
  return body as WeatherSnapshot
}

/**
 * Today's weather for a saved ZIP code if the user picked one,
 * otherwise for the device's current location.
 */
export function useWeather() {
  const [zip, setZipState] = useState<string | null>(readZip)
  const [state, setState] = useState<WeatherState>({ status: 'loading' })

  const load = useCallback(async (signal: { cancelled: boolean }) => {
    setState({ status: 'loading' })
    try {
      let params: Record<string, string>
      if (zip) {
        params = { zip }
      } else {
        try {
          const c = await currentPosition()
          params = { lat: c.latitude.toFixed(3), lon: c.longitude.toFixed(3) }
        } catch {
          if (!signal.cancelled) setState({ status: 'needs-location', message: 'Turn on location or enter your ZIP code.' })
          return
        }
      }
      const weather = await fetchWeather(params)
      if (!signal.cancelled) setState({ status: 'ready', weather })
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

  const retry = useCallback(() => { load({ cancelled: false }) }, [load])

  return { state, zip, setZip, retry }
}
