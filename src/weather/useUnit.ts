import { useCallback, useState } from 'react'
import { toCelsius } from './types'

export type TempUnit = 'F' | 'C'

const UNIT_KEY = 'ease.unit'

function readUnit(): TempUnit {
  try { return localStorage.getItem(UNIT_KEY) === 'C' ? 'C' : 'F' } catch { return 'F' }
}

/** °F or °C for every temperature in the app, remembered between visits. */
export function useUnit() {
  const [unit, setUnitState] = useState<TempUnit>(readUnit)
  const setUnit = useCallback((next: TempUnit) => {
    setUnitState(next)
    try { localStorage.setItem(UNIT_KEY, next) } catch { /* storage blocked */ }
  }, [])
  return { unit, setUnit }
}

/** A °F reading in the chosen unit, rounded. */
export const inUnit = (f: number, unit: TempUnit) => Math.round(unit === 'C' ? toCelsius(f) : f)
