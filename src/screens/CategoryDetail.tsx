import { useState } from 'react'
import BigTag from '../components/BigTag'
import CategoryFilter from '../components/CategoryFilter'
import TileRow from '../components/TileRow'
import WardrobeHeader from '../components/WardrobeHeader'
import { similarTo, type Category } from '../wardrobe/categories'

/** Figma frame 83:1235: a category's tag shown large, with similar categories below. */
export default function CategoryDetail({ category, categories, onAddCategory, onOpenCategory, onOpenWardrobe, onBack, onOpenDetails }: {
  category: Category
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenCategory: (id: string, opts?: { replace?: boolean }) => void
  onOpenWardrobe: () => void
  onBack: () => void
  onOpenDetails: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)

  return (
    <main className="detail-screen">
      <WardrobeHeader title={category.label} backLabel="Back to wardrobe" filterOpen={filterOpen}
        onBack={onBack} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
          onPick={id => { setFilterOpen(false); if (id !== category.id) onOpenCategory(id, { replace: true }) }}
          onPickAll={onOpenWardrobe} />
      ) : (
        <>
          <BigTag label={category.label} illustration={category.illustration}
            transitionName={`tag-${category.id}`} onDetails={onOpenDetails} />
          <TileRow title="Similar Categories" thumb={{ width: 59, height: 103 }} onOpen={id => onOpenCategory(id)}
            items={similarTo(category, categories).map(c => ({
              id: c.id, label: c.label, illustration: c.illustration, transitionName: `tag-${c.id}`,
            }))} />
        </>
      )}
    </main>
  )
}
