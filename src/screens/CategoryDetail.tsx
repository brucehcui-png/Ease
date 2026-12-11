import { useState } from 'react'
import BigTag from '../components/BigTag'
import CategoryFilter from '../components/CategoryFilter'
import EditCategoryDialog from '../components/EditCategoryDialog'
import TileRow from '../components/TileRow'
import WardrobeHeader from '../components/WardrobeHeader'
import { similarTo, type Category } from '../wardrobe/categories'
import { deleteCategoryPieces } from '../wardrobe/pieces'

/** Figma frame 83:1235: a category's tag shown large, with similar categories below. */
export default function CategoryDetail({
  category, categories, onAddCategory, onRenameCategory, onDeleteCategory, onOpenCategory, onOpenWardrobe, onOpenDetails,
}: {
  category: Category
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onRenameCategory: (id: string, label: string) => boolean
  /** Removes the category itself; this screen deletes its pieces first. */
  onDeleteCategory: (id: string) => void
  onOpenCategory: (id: string, opts?: { replace?: boolean }) => void
  onOpenWardrobe: () => void
  onOpenDetails: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const [editing, setEditing] = useState(false)

  return (
    <main className="detail-screen">
      <WardrobeHeader title={category.label} filterOpen={filterOpen}
        onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
          onPick={id => { setFilterOpen(false); if (id !== category.id) onOpenCategory(id, { replace: true }) }}
          onPickAll={onOpenWardrobe} />
      ) : (
        <>
          <BigTag kind="category" label={category.label} illustration={category.illustration}
            transitionName={`tag-${category.id}`} onPrimary={onOpenDetails}
            onSecondary={() => setEditing(true)} />
          <TileRow title="Similar Categories" thumb={{ width: 59, height: 103 }} onOpen={id => onOpenCategory(id)}
            onViewAll={onOpenWardrobe}
            items={similarTo(category, categories).map(c => ({
              id: c.id, label: c.label, illustration: c.illustration, transitionName: `tag-${c.id}`,
            }))} />
        </>
      )}

      <EditCategoryDialog category={category} open={editing} onClose={() => setEditing(false)}
        onRename={label => onRenameCategory(category.id, label)}
        onDelete={async () => {
          await deleteCategoryPieces(category.id)
          // Once it's gone, App sends this screen on to the wardrobe (replacing it in history).
          onDeleteCategory(category.id)
        }} />
    </main>
  )
}
