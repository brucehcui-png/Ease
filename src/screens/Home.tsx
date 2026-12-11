import { useRef, useState, type FormEvent } from 'react'
import IconButton from '../components/IconButton'
import '../components/Dialog.css'
import tagHole from '../assets/icons/tag-hole.svg'
import jackets from '../assets/illustrations/denim-trucker-jacket.svg'
import sweaters from '../assets/illustrations/sweaters.svg'
import jeans from '../assets/illustrations/jeans.svg'
import { adviceFor } from '../weather/advice'
import WeatherIcon from '../components/WeatherIcon'
import type { HourlyForecast } from '../weather/types'
import { inUnit, useUnit, type TempUnit } from '../weather/useUnit'
import { useWeather } from '../weather/useWeather'
import { useOpenSearch } from '../router'
import { fit, type Category } from '../wardrobe/categories'
import { useAllPieces } from '../wardrobe/pieces'
import type { OutfitItem } from '../wardrobe/outfit'
import { useOutfit } from '../wardrobe/useOutfit'
import './Home.css'

/** Default category illustrations shown until the wardrobe has real items. */
const DEFAULT_OUTFIT = [
  { id: 'outerwear', label: 'Jacket', src: jackets, width: 72, height: 71 },
  { id: 'tops', label: 'Sweater', src: sweaters, width: 72, height: 71 },
  { id: 'bottoms', label: 'Jeans', src: jeans, width: 38, height: 76 },
]

interface HomeProps {
  categories: Category[]
  onViewAll: () => void
  onOpenPiece: (categoryId: string, pieceId: string) => void
  onOpenPieces: (categoryId: string) => void
}

export default function Home({ categories, onViewAll, onOpenPiece, onOpenPieces }: HomeProps) {
  const { state, zip, setZip, retry, locate } = useWeather()
  const { unit, setUnit } = useUnit()
  const pieces = useAllPieces()
  const outfit = useOutfit(state.status === 'ready' ? state.weather : null, pieces, categories)
  const openSearch = useOpenSearch()
  const zipDialog = useRef<HTMLDialogElement>(null)
  const [zipOpen, setZipOpen] = useState(false)
  const openZip = () => { zipDialog.current?.showModal(); setZipOpen(true) }

  return (
    <main className="home">
      <header className="screen-header screen-header--wide">
        <IconButton icon="location" label="Change location" active={zipOpen} onClick={openZip} />
        <h1 className="screen-header__title">Today’s weather</h1>
        <div className="screen-header__end">
          <IconButton icon="wardrobe" label="My wardrobe" onClick={onViewAll} />
          <IconButton icon="search" label="Search wardrobe" onClick={openSearch} />
        </div>
      </header>

      <section className="weather-tag" aria-live="polite">
        <img className="weather-tag__hole" src={tagHole} width={25} height={25} alt="" />

        {state.status === 'ready' ? (() => {
          const w = state.weather
          return (
            <>
              <UnitSwitch unit={unit} onChange={setUnit} />
              <div className="weather-tag__reading">
                <WeatherIcon kind={w.kind} night={w.isNight} width={118} label={w.description} />
                <div className="weather-tag__headline">
                  <p className="weather-tag__temp">{inUnit(w.temperatureF, unit)}°{unit}</p>
                  <p className="weather-tag__place">{w.locationLabel}</p>
                </div>
              </div>
              {w.hourly?.length > 0 && <HourlyRow hours={w.hourly} unit={unit} />}
            </>
          )
        })() : (
          <div className="weather-tag__status">
            {state.status === 'loading' && <p className="weather-tag__advice">Checking the sky…</p>}
            {state.status === 'needs-location' && (
              <>
                <p className="weather-tag__advice">Where are you today?</p>
                <button className="pill-button" onClick={locate}>Use my location</button>
                <p className="weather-tag__hint">
                  {state.reason === 'denied'
                    ? 'Location is off for Ease. Turn it on in your phone’s settings, or tap the pin at the top to enter a ZIP code.'
                    : 'Or tap the pin at the top to enter a ZIP code.'}
                </p>
              </>
            )}
            {state.status === 'error' && (
              <>
                <p className="weather-tag__advice">{state.message}</p>
                <button className="pill-button" onClick={retry}>Try again</button>
              </>
            )}
          </div>
        )}
      </section>

      {state.status === 'ready' && (
        <section className="advice-card" aria-live="polite">
          <p className="advice-card__text">{withShortLeadBreak(adviceFor(state.weather).sentence)}</p>
        </section>
      )}

      <section className="outfit" aria-labelledby="outfit-title">
        <div className="outfit__header">
          <h2 id="outfit-title" className="outfit__title">Recommended outfit</h2>
          <button className="outfit__link" onClick={onViewAll}>View all</button>
        </div>
        <ul className="outfit__row">
          {outfit ? outfit.items.map((item, i) => (
            <li key={item.piece?.id ?? `${item.categoryId}-${i}`}>
              <OutfitTile item={item} onOpen={() => item.piece
                ? onOpenPiece(item.categoryId, item.piece.id)
                : onOpenPieces(item.categoryId)} />
            </li>
          )) : DEFAULT_OUTFIT.map(item => (
            <li key={item.id}>
              <button className="outfit__tile" aria-label={item.label} onClick={onViewAll}>
                <img src={item.src} width={item.width} height={item.height} alt="" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <ZipDialog ref={zipDialog} currentZip={zip} onSave={setZip} onClose={() => setZipOpen(false)} />
    </main>
  )
}

/** One part of today's set: the user's photo, or the piece's / category's drawing. */
function OutfitTile({ item, onOpen }: { item: OutfitItem; onOpen: () => void }) {
  const photo = item.piece?.photoUrl
  const art = item.piece?.illustration ?? item.illustration
  const size = art && fit(art, 84, 96)
  return (
    <button className={`outfit__tile${photo ? ' outfit__tile--photo' : ''}`} aria-label={item.label} onClick={onOpen}>
      {photo
        ? <img src={photo} alt="" />
        : art && size && <img src={art.src} width={size.width} height={size.height} alt="" />}
    </button>
  )
}

function ZipDialog({ ref, currentZip, onSave, onClose }: {
  ref: React.RefObject<HTMLDialogElement | null>
  currentZip: string | null
  onSave: (zip: string | null) => void
  onClose: () => void
}) {
  const [value, setValue] = useState(currentZip ?? '')
  const valid = /^\d{5}$/.test(value)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    onSave(value)
    ref.current?.close()
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={e => e.target === ref.current && ref.current?.close()}>
      <form onSubmit={submit}>
        <label className="dialog__label" htmlFor="zip">Your ZIP code</label>
        <input id="zip" className="dialog__input" inputMode="numeric" autoComplete="postal-code"
          maxLength={5} placeholder="10010" value={value}
          onChange={e => setValue(e.target.value.replace(/\D/g, ''))} />
        <div className="dialog__actions">
          {currentZip && (
            <button type="button" className="pill-button pill-button--ghost"
              onClick={() => { onSave(null); setValue(''); ref.current?.close() }}>
              Use my location
            </button>
          )}
          <button type="submit" className="pill-button" disabled={!valid}>Save</button>
        </div>
      </form>
    </dialog>
  )
}

/** A two-way switch between °F and °C; tapping anywhere on it flips the unit. */
function UnitSwitch({ unit, onChange }: { unit: TempUnit; onChange: (u: TempUnit) => void }) {
  return (
    <button type="button" className="unit-switch" role="switch" aria-checked={unit === 'C'}
      aria-label={`Show temperatures in ${unit === 'F' ? 'Celsius' : 'Fahrenheit'}`}
      onClick={() => onChange(unit === 'F' ? 'C' : 'F')}>
      <span className={unit === 'F' ? 'unit-switch__on' : ''}>°F</span>
      <span className={unit === 'C' ? 'unit-switch__on' : ''}>°C</span>
    </button>
  )
}

/** "3 PM", "12 AM" — the hour at the weather's location. */
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`

/** The next few forecast points, every 3 hours. Rain/snow chance shows from 30%. */
function HourlyRow({ hours, unit }: { hours: HourlyForecast[]; unit: TempUnit }) {
  return (
    <ol className="hourly" aria-label="Next 12 hours">
      {hours.map(h => (
        <li key={h.hour} className="hourly__slot">
          <span className="hourly__temp">{inUnit(h.temperatureF, unit)}°{unit}</span>
          <WeatherIcon kind={h.kind} night={h.isNight} width={36} label={h.kind} />
          <span className="hourly__time">{hourLabel(h.hour)}</span>
        </li>
      ))}
    </ol>
  )
}

/**
 * "Chilly tonight. Wear a warm jacket!": when the first sentence is only two
 * words, the next sentence starts on its own line instead of wrapping mid-way.
 */
function withShortLeadBreak(sentence: string) {
  const match = /^(\S+\s+\S+[.!?])\s+(.+)$/.exec(sentence)
  if (!match) return sentence
  return <>{match[1]}<br />{match[2]}</>
}
