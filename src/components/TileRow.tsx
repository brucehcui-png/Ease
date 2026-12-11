import { fit, type Illustration } from '../wardrobe/categories'
import './TileRow.css'

export interface TileItem {
  id: string
  label: string
  illustration?: Illustration | null
  photoUrl?: string
  /** Shared with the matching element on the next screen so it morphs into it. */
  transitionName?: string
}

/**
 * A titled row of 131 × 130 tiles that scrolls sideways, e.g. "Similar categories"
 * or "Other coats". Pictures are scaled to fit `thumb` (from Figma).
 */
export default function TileRow({ title, items, thumb, onOpen, onViewAll }: {
  title: string
  items: TileItem[]
  thumb: { width: number; height: number }
  onOpen: (id: string) => void
  /** Shows "View all" beside the title (Similar Categories → My Wardrobe). */
  onViewAll?: () => void
}) {
  if (items.length === 0) return null
  const titleId = `tile-row-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section className="tile-row" aria-labelledby={titleId}
      style={{ '--thumb-w': `${thumb.width}px`, '--thumb-h': `${thumb.height}px` } as React.CSSProperties}>
      <div className="tile-row__header">
        <h2 id={titleId} className="tile-row__title">{title}</h2>
        {onViewAll && <button className="tile-row__link" onClick={onViewAll}>View all</button>}
      </div>
      <ul className="tile-row__row">
        {items.map(item => {
          const size = item.illustration && fit(item.illustration, thumb.width, thumb.height)
          return (
            <li key={item.id}>
              <button className="tile-row__tile" aria-label={item.label}
                style={item.transitionName ? { viewTransitionName: item.transitionName } : undefined}
                onClick={() => onOpen(item.id)}>
                {item.photoUrl
                  ? <img className="tile-row__photo" src={item.photoUrl} alt="" />
                  : item.illustration && size
                    ? <img src={item.illustration.src} width={size.width} height={size.height} alt="" />
                    : <span className="tile-row__name">{item.label}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
