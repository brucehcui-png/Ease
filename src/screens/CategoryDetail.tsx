import { useState } from 'react'
import tagHole from '../assets/icons/tag-hole.svg'
import CategoryFilter from '../components/CategoryFilter'
import SimilarRow from '../components/SimilarRow'
import WardrobeHeader from '../components/WardrobeHeader'
import { fit, similarTo, type Category } from '../wardrobe/categories'
import './CategoryDetail.css'

/** Figma frame 83:1235: a category's tag shown large, with similar categories below. */
export default function CategoryDetail({ category, categories, onAddCategory, onOpenCategory, onBack, onOpenDetails }: {
  category: Category
  categories: Category[]
  onAddCategory: (label: string) => Category | null
  onOpenCategory: (id: string, opts?: { replace?: boolean }) => void
  onBack: () => void
  onOpenDetails: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const art = category.illustration
  const hero = art && fit(art, 244, 244)

  return (
    <main className="category-detail">
      <WardrobeHeader title={category.label} backLabel="Back to wardrobe" filterOpen={filterOpen}
        onBack={onBack} onToggleFilter={() => setFilterOpen(o => !o)} />

      {filterOpen ? (
        <CategoryFilter categories={categories} currentId={category.id} onAdd={onAddCategory}
          onPick={id => { setFilterOpen(false); if (id !== category.id) onOpenCategory(id, { replace: true }) }} />
      ) : (
        <>
          <section className="big-tag" style={{ viewTransitionName: `tag-${category.id}` }}
            aria-label={category.label}>
            <img src={tagHole} width={25} height={25} alt="" />
            <div className="big-tag__art">
              {art && hero
                ? <img src={art.src} width={hero.width} height={hero.height} alt="" />
                : <p className="big-tag__name">{category.label}</p>}
            </div>
            <div className="big-tag__actions">
              <button className="tag-button">Edit</button>
              <button className="tag-button tag-button--primary" onClick={onOpenDetails}>Details</button>
            </div>
          </section>

          <SimilarRow categories={similarTo(category, categories)} onOpen={id => onOpenCategory(id)} />
        </>
      )}
    </main>
  )
}
