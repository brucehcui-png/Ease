import { useRef, useState, type ChangeEvent } from 'react'
import plusIcon from '../assets/icons/plus.svg'
import CategoryFilter from '../components/CategoryFilter'
import TileRow from '../components/TileRow'
import Tag from '../components/Tag'
import WardrobeHeader from '../components/WardrobeHeader'
import { similarTo, type Category } from '../wardrobe/categories'
import { usePieces } from '../wardrobe/pieces'
import './Pieces.css'

/**
 * Figma frame 83:1354: the pieces you own in one category ("Winter coat No.1"…),
 * then a "+" tag to photograph or upload another, then similar categories.
 */
export default function Pieces({ category, categories, onAddCategory, onOpenPieces, onOpenPiece, onBack }: {
  category: Category
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenPieces: (categoryId: string, opts?: { replace?: boolean }) => void
  onOpenPiece: (pieceId: string) => void
  onBack: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const { pieces, addPiece } = usePieces(category)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same photo again
    if (!file) return
    setAdding(true)
    setError(null)
    try { await addPiece(file) }
    catch { setError('Couldn’t save that photo. Try another one.') }
    finally { setAdding(false) }
  }

  return (
    <main className="pieces">
      <WardrobeHeader title={category.label} backLabel={`Back to ${category.label.toLowerCase()}`}
        filterOpen={filterOpen} onBack={onBack} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <div className="pieces__inset">
          <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
            onPick={id => { setFilterOpen(false); if (id !== category.id) onOpenPieces(id, { replace: true }) }} />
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
                  onClick={() => fileInput.current?.click()}>
                  {adding
                    ? <span className="pieces__saving">Saving…</span>
                    : <img src={plusIcon} width={20} height={20} alt="" />}
                </button>
              </li>
            </ul>
          )}
          {error && <p className="pieces__error pieces__inset" role="alert">{error}</p>}
          {/* On iPhone this offers Take Photo, Photo Library or Choose File. */}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onFile} />

          <TileRow title="Similar Categories" thumb={{ width: 59, height: 103 }} onOpen={id => onOpenPieces(id)}
            items={similarTo(category, categories).map(c => ({ id: c.id, label: c.label, illustration: c.illustration }))} />
        </>
      )}
    </main>
  )
}
