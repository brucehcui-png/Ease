import { fit, type Category } from '../wardrobe/categories'
import './SimilarRow.css'

/** "Similar categories": a row of small tiles that scrolls sideways. */
export default function SimilarRow({ categories, onOpen }: {
  categories: Category[]
  onOpen: (id: string) => void
}) {
  if (categories.length === 0) return null
  return (
    <section className="similar" aria-labelledby="similar-title">
      <h2 id="similar-title" className="similar__title">Similar Categories</h2>
      <ul className="similar__row">
        {categories.map(c => {
          const size = c.illustration && fit(c.illustration, 59, 103)
          return (
            <li key={c.id}>
              <button className="similar__tile" aria-label={c.label}
                style={{ viewTransitionName: `tag-${c.id}` }} onClick={() => onOpen(c.id)}>
                {c.illustration && size
                  ? <img src={c.illustration.src} width={size.width} height={size.height} alt="" />
                  : <span className="similar__name">{c.label}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
