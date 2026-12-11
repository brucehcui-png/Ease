import { useState } from 'react'
import plusIcon from '../assets/icons/plus.svg'
import CategoryFilter from '../components/CategoryFilter'
import TileRow from '../components/TileRow'
import Tag from '../components/Tag'
import WardrobeHeader from '../components/WardrobeHeader'
import { similarTo, type Category } from '../wardrobe/categories'
import { usePieces } from '../wardrobe/pieces'
import './Pieces.css'

/**
 * Figma frame 83:1354: the pieces you own in one category ("Coat No.1"…),
 * then a "+" tag that adds the next numbered piece, then donated pieces, then similar categories.
 * Photos are added per piece, from its Details.
 */
export default function Pieces({ category, categories, onAddCategory, onOpenPieces, onOpenPiece, onOpenWardrobe }: {
  category: Category
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenPieces: (categoryId: string, opts?: { replace?: boolean }) => void
  onOpenPiece: (pieceId: string) => void
  onOpenWardrobe: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const { pieces, donated, addPiece } = usePieces(category)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onAdd() {
    setAdding(true)
    setError(null)
    try { await addPiece() }
    catch { setError('Couldn’t add a piece. Try again.') }
    finally { setAdding(false) }
  }

  return (
    <main className="pieces">
      <WardrobeHeader title={category.label}
        filterOpen={filterOpen} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <div className="pieces__inset">
          <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
            onPick={id => { setFilterOpen(false); if (id !== category.id) onOpenPieces(id, { replace: true }) }}
            onPickAll={onOpenWardrobe} />
        </div>
      ) : (
        <>
          <p className="visually-hidden" aria-live="polite">
            {pieces && `${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}`}
          </p>
          {/* Nothing until the saved pieces have loaded, so the "+" doesn't jump. */}
          {pieces && (
            <ul className="tag-grid pieces__inset">
              {pieces.map(p => (
                <li key={p.id}>
                  <Tag label={p.name} photoUrl={p.photoUrl} illustration={p.illustration}
                    transitionName={`piece-${p.id}`} onClick={() => onOpenPiece(p.id)} />
                </li>
              ))}
              <li>
                <button className="category-tag category-tag--add" disabled={adding}
                  aria-label={`Add a ${category.pieceName.toLowerCase()}`}
                  onClick={onAdd}>
                  {adding
                    ? <span className="pieces__saving">Adding…</span>
                    : <img src={plusIcon} width={20} height={20} alt="" />}
                </button>
              </li>
            </ul>
          )}
          {error && <p className="pieces__error pieces__inset" role="alert">{error}</p>}

          {/* Pieces donated from this category; open one to bring it back or delete it. Hidden when empty. */}
          <TileRow title="Donated" thumb={{ width: 100, height: 79 }} onOpen={id => onOpenPiece(id)}
            items={(donated ?? []).map(p => ({
              id: p.id, label: p.name, illustration: p.illustration, photoUrl: p.photoUrl,
              transitionName: `piece-${p.id}`,
            }))} />

          <TileRow title="Similar Categories" thumb={{ width: 59, height: 103 }} onOpen={id => onOpenPieces(id)}
            onViewAll={onOpenWardrobe}
            items={similarTo(category, categories).map(c => ({ id: c.id, label: c.label, illustration: c.illustration }))} />
        </>
      )}
    </main>
  )
}
