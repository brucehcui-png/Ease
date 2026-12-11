import { useState } from 'react'
import CategoryFilter from '../components/CategoryFilter'
import Tag from '../components/Tag'
import WardrobeHeader from '../components/WardrobeHeader'
import type { Category } from '../wardrobe/categories'
import './Wardrobe.css'

export default function Wardrobe({ categories, onAddCategory, onOpenCategory }: {
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenCategory: (id: string) => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)

  return (
    <main className="wardrobe">
      <WardrobeHeader title="My Wardrobe" filterOpen={filterOpen}
        onToggleFilter={() => setFilterOpen(o => !o)} onWardrobe={() => setFilterOpen(false)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} onPick={onOpenCategory} onAdd={onAddCategory}
          onPickAll={() => setFilterOpen(false)} />
      ) : (
        <ul className="tag-grid">
          {categories.map(c => (
            <li key={c.id}>
              <Tag label={c.label} illustration={c.illustration} transitionName={`tag-${c.id}`}
                onClick={() => onOpenCategory(c.id)} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
