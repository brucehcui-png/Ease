import { useEffect, useRef, useState } from 'react'
import IconButton from '../components/IconButton'
import Tag from '../components/Tag'
import type { Category } from '../wardrobe/categories'
import { useAllPieces, type PieceView } from '../wardrobe/pieces'
import './Search.css'

/** Lower-case, accents removed, so "Café" matches "cafe". */
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** True when every word typed appears somewhere in `text` ("wool coat" finds "Winter coat No.2 · 100% wool"). */
function matches(query: string, ...text: (string | undefined)[]) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const haystack = normalize(text.filter(Boolean).join(' '))
  return words.length > 0 && words.every(w => haystack.includes(w))
}

/**
 * Search the wardrobe: categories by name, pieces by name, category,
 * material and care notes. Results are the same tags as elsewhere; tapping one
 * opens that category or piece.
 */
export default function Search({ categories, onOpenCategory, onOpenPiece, onBack }: {
  categories: Category[]
  onOpenCategory: (id: string) => void
  onOpenPiece: (categoryId: string, pieceId: string) => void
  onBack: () => void
}) {
  // Kept in history so Back from a result returns to the same search.
  const [query, setQuery] = useState<string>(() => history.state?.searchQuery ?? '')
  const input = useRef<HTMLInputElement>(null)
  const pieces = useAllPieces(categories)

  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => {
    history.replaceState({ ...history.state, searchQuery: query }, '')
  }, [query])

  const q = query.trim()
  const labelOf = (id: string) => categories.find(c => c.id === id)?.label
  const categoryHits = q ? categories.filter(c => matches(q, c.label, c.pieceName)) : []
  const pieceHits: PieceView[] = q && pieces
    ? pieces.filter(p => matches(q, p.name, labelOf(p.categoryId), p.material, p.care))
    : []
  const nothing = q && pieces && categoryHits.length === 0 && pieceHits.length === 0

  return (
    <main className="search">
      <header className="search__bar">
        <IconButton icon="back" label="Close search" onClick={onBack} />
        <form role="search" className="search__field" onSubmit={e => { e.preventDefault(); input.current?.blur() }}>
          <label htmlFor="search-input" className="visually-hidden">Search categories and pieces</label>
          <input ref={input} id="search-input" type="search" className="search__input"
            placeholder="Search your wardrobe" value={query} autoComplete="off" enterKeyHint="search"
            onChange={e => setQuery(e.target.value)} />
        </form>
      </header>

      <p className="visually-hidden" aria-live="polite">
        {q && pieces && `${categoryHits.length} categories, ${pieceHits.length} pieces`}
      </p>

      {!q && <p className="search__hint">Find a category, a piece, or what it’s made of — try “coat” or “wool”.</p>}
      {nothing && <p className="search__hint">Nothing matches “{q}”.</p>}

      {categoryHits.length > 0 && (
        <section aria-labelledby="search-categories">
          <h2 id="search-categories" className="search__heading">Categories</h2>
          <ul className="tag-grid search__grid">
            {categoryHits.map(c => (
              <li key={c.id}>
                <Tag label={c.label} illustration={c.illustration} transitionName={`tag-${c.id}`}
                  onClick={() => onOpenCategory(c.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {pieceHits.length > 0 && (
        <section aria-labelledby="search-pieces">
          <h2 id="search-pieces" className="search__heading">Pieces</h2>
          <ul className="tag-grid search__grid">
            {pieceHits.map(p => (
              <li key={p.id}>
                <Tag label={p.name} photoUrl={p.photoUrl} illustration={p.illustration}
                  transitionName={`piece-${p.id}`} onClick={() => onOpenPiece(p.categoryId, p.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
