import { useState } from 'react'
import BigTag from '../components/BigTag'
import PieceDetailsCard from '../components/PieceDetailsCard'
import CategoryFilter from '../components/CategoryFilter'
import TileRow from '../components/TileRow'
import WardrobeHeader from '../components/WardrobeHeader'
import type { Category } from '../wardrobe/categories'
import { usePieces } from '../wardrobe/pieces'

/**
 * Figma frame 83:1563: one piece shown as a large tag (Edit / Details),
 * with the other pieces in the same category below.
 */
export default function PieceDetail({
  category, pieceId, categories, showDetails, onAddCategory, onOpenPiece, onOpenPieces,
  onOpenDetails, onCloseDetails, onOpenWardrobe, onMissing, onBack,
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
  onBack: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const { pieces, updatePiece, replacePhoto } = usePieces(category)

  if (!pieces) return <main className="detail-screen" aria-busy="true" />
  const piece = pieces.find(p => p.id === pieceId)
  if (!piece) { queueMicrotask(onMissing); return null }
  const others = pieces.filter(p => p.id !== piece.id)

  return (
    <main className="detail-screen">
      <WardrobeHeader title={piece.name} backLabel={`Back to ${category.label.toLowerCase()}`}
        filterOpen={filterOpen} onBack={onBack} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
          onPick={id => { setFilterOpen(false); onOpenPieces(id, { replace: true }) }}
          onPickAll={onOpenWardrobe} />
      ) : (
        showDetails ? (
          <PieceDetailsCard piece={piece} transitionName={`piece-${piece.id}`} onClose={onCloseDetails}
            onSave={changes => updatePiece(piece.id, changes)} onPhoto={file => replacePhoto(piece.id, file)} />
        ) : <>
          <BigTag label={piece.name} illustration={piece.illustration} photoUrl={piece.photoUrl}
            transitionName={`piece-${piece.id}`} onDetails={onOpenDetails} />
          <TileRow title={`Other ${category.label}`} thumb={{ width: 100, height: 79 }}
            onOpen={id => onOpenPiece(id, { replace: true })}
            items={others.map(p => ({
              id: p.id, label: p.name, illustration: p.illustration, photoUrl: p.photoUrl,
              transitionName: `piece-${p.id}`,
            }))} />
        </>
      )}
    </main>
  )
}
