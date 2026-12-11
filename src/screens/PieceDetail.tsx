import { useRef, useState } from 'react'
import BigTag from '../components/BigTag'
import PieceDetailsCard from '../components/PieceDetailsCard'
import CategoryFilter from '../components/CategoryFilter'
import TileRow from '../components/TileRow'
import WardrobeHeader from '../components/WardrobeHeader'
import type { Category } from '../wardrobe/categories'
import { usePieces } from '../wardrobe/pieces'

/**
 * Figma frame 83:1563: one piece shown as a large tag (Delete / Details),
 * with the other pieces in the same category below.
 */
export default function PieceDetail({
  category, pieceId, categories, showDetails, onAddCategory, onOpenPiece, onOpenPieces,
  onOpenDetails, onCloseDetails, onOpenWardrobe, onMissing,
}: {
  category: Category
  pieceId: string
  /** Figma 83:1622: the tag opened up to material, care and the camera. */
  showDetails: boolean
  onOpenDetails: () => void
  onCloseDetails: () => void
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenPiece: (pieceId: string, opts?: { replace?: boolean }) => void
  onOpenPieces: (categoryId: string, opts?: { replace?: boolean }) => void
  onOpenWardrobe: () => void
  /** The piece doesn't exist (e.g. deleted): leave this screen. */
  onMissing: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const { pieces, donated, updatePiece, replacePhoto, deletePiece, donatePiece, restorePiece } = usePieces(category)
  const confirmDelete = useRef<HTMLDialogElement>(null)

  if (!pieces || !donated) return <main className="detail-screen" aria-busy="true" />
  const piece = pieces.find(p => p.id === pieceId) ?? donated.find(p => p.id === pieceId)
  if (!piece) { queueMicrotask(onMissing); return null }
  const others = pieces.filter(p => p.id !== piece.id)
  const isDonated = Boolean(piece.donatedAt)
  /**
   * A piece the user has made their own (photo, material or care) is donated, not deleted.
   * A piece already on the donated list is deleted for good.
   */
  const donate = !isDonated && Boolean(piece.photo || piece.material?.trim() || piece.care?.trim())

  return (
    <main className="detail-screen">
      <WardrobeHeader title={piece.name}
        filterOpen={filterOpen} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
          onPick={id => { setFilterOpen(false); onOpenPieces(id, { replace: true }) }}
          onPickAll={onOpenWardrobe} />
      ) : (
        showDetails ? (
          <PieceDetailsCard piece={piece}
            guide={piece.art ? piece.illustration : category.custom ? null : category.illustration} transitionName={`piece-${piece.id}`} onClose={onCloseDetails}
            onSave={changes => updatePiece(piece.id, changes)} onPhoto={file => replacePhoto(piece.id, file)} />
        ) : <>
          <BigTag kind={isDonated ? 'donated' : 'piece'} label={piece.name}
            illustration={piece.illustration} photoUrl={piece.photoUrl} transitionName={`piece-${piece.id}`}
            onPrimary={isDonated ? () => restorePiece(piece.id) : onOpenDetails}
            onSecondary={() => confirmDelete.current?.showModal()} />
          <TileRow title={`Other ${category.label}`} thumb={{ width: 100, height: 79 }}
            onOpen={id => onOpenPiece(id, { replace: true })}
            items={others.map(p => ({
              id: p.id, label: p.name, illustration: p.illustration, photoUrl: p.photoUrl,
              transitionName: `piece-${p.id}`,
            }))} />
        </>
      )}

      {/* Asks before deleting or donating; afterwards it's back to the category's pieces. */}
      <dialog ref={confirmDelete} className="dialog" autoFocus
        onClick={e => e.target === confirmDelete.current && confirmDelete.current?.close()}>
        <p className="dialog__label">Delete {piece.name}?</p>
        <div className="dialog__actions">
          <button type="button" className="pill-button pill-button--ghost"
            onClick={() => confirmDelete.current?.close()}>Cancel</button>
          <button type="button" className="pill-button"
            onClick={() => {
              confirmDelete.current?.close()
              // Donating keeps the piece, so leave its page ourselves; a deleted one triggers onMissing.
              if (donate) donatePiece(piece.id).then(onMissing); else deletePiece(piece.id)
            }}>
            {donate ? 'Donate' : 'Delete'}
          </button>
        </div>
      </dialog>
    </main>
  )
}
