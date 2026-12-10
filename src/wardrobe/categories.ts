import { useCallback, useState } from 'react'
import jacket from '../assets/illustrations/jacket.svg'
import pants from '../assets/illustrations/pants.svg'
import hoodie from '../assets/illustrations/hoodie.svg'
import jeans from '../assets/illustrations/jeans.svg'
import shirt from '../assets/illustrations/shirt.svg'
import shorts from '../assets/illustrations/shorts.svg'
import denimJacket from '../assets/illustrations/denim-jacket.svg'

export interface Illustration {
  src: string
  /** Size on a wardrobe tag (from the Figma "My Wardrobe" frame). */
  width: number
  height: number
  /** What the drawing shows, so the outfit stylist knows the piece before it has a photo. */
  look?: string
}

export interface Category {
  id: string
  label: string
  /** What one piece is called: "Winter coat" → "Winter coat No.1". */
  pieceName: string
  /** Default drawing shown until the user photographs their own pieces. */
  illustration: Illustration | null
  /** Added by the user with the filter panel's "Add" button. */
  custom?: boolean
}

/** Built-in categories, in the order shown in Figma. */
export const BUILT_IN_CATEGORIES: Category[] = [
  { id: 'winter-coats', label: 'Winter coats', pieceName: 'Winter coat', illustration: { src: jacket, width: 107, height: 107, look: 'sage green zip-up bomber jacket' } },
  { id: 'pants', label: 'Pants', pieceName: 'Pants', illustration: { src: pants, width: 41, height: 101, look: 'grey jogger sweatpants' } },
  { id: 'sweaters', label: 'Sweaters', pieceName: 'Sweater', illustration: { src: hoodie, width: 66, height: 97, look: 'pale yellow hoodie' } },
  { id: 'jeans', label: 'Jeans', pieceName: 'Jeans', illustration: { src: jeans, width: 44, height: 103, look: 'light-wash straight-leg jeans' } },
  { id: 'shirts', label: 'Shirts', pieceName: 'Shirt', illustration: { src: shirt, width: 81, height: 90, look: 'white button-up shirt' } },
  { id: 'shorts', label: 'Shorts', pieceName: 'Shorts', illustration: { src: shorts, width: 54, height: 72, look: 'khaki chino shorts' } },
  // In the filter frame but has no drawing in Figma yet.
  { id: 'jackets', label: 'Jackets', pieceName: 'Jacket', illustration: { src: denimJacket, width: 107, height: 95, look: 'mid-blue denim jacket' } },
]

/** "Similar categories" on a category's page, most related first. */
const SIMILAR: Record<string, string[]> = {
  'winter-coats': ['sweaters', 'jeans', 'pants', 'jackets'],
  jackets: ['winter-coats', 'sweaters', 'shirts', 'jeans'],
  sweaters: ['shirts', 'winter-coats', 'jeans', 'pants'],
  shirts: ['sweaters', 'pants', 'jeans', 'shorts'],
  pants: ['jeans', 'shorts', 'shirts', 'sweaters'],
  jeans: ['pants', 'shorts', 'shirts', 'sweaters'],
  shorts: ['jeans', 'pants', 'shirts', 'sweaters'],
}

export function similarTo(category: Category, all: Category[]): Category[] {
  const ids = SIMILAR[category.id]
  if (ids) return ids.map(id => all.find(c => c.id === id)).filter((c): c is Category => !!c)
  // Custom categories: suggest the built-ins that have drawings.
  return all.filter(c => c.id !== category.id && c.illustration).slice(0, 4)
}

/** Scale an illustration to fit a box, keeping its proportions. */
export function fit(ill: Illustration, maxWidth: number, maxHeight: number) {
  const scale = Math.min(maxWidth / ill.width, maxHeight / ill.height)
  return { width: Math.round(ill.width * scale), height: Math.round(ill.height * scale) }
}

const CUSTOM_KEY = 'ease.customCategories'

function readCustom(): Category[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? '[]') as { id: string; label: string }[]
    return saved.map(c => ({ ...c, pieceName: c.label, illustration: null, custom: true }))
  } catch { return [] }
}

const slug = (label: string) =>
  label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'category'

/** Built-in plus user-added categories. Custom ones are saved on this device. */
export function useCategories() {
  const [custom, setCustom] = useState<Category[]>(readCustom)
  const categories = [...BUILT_IN_CATEGORIES, ...custom]

  const addCategory = useCallback((label: string): Category | null => {
    const name = label.trim()
    if (!name) return null
    const all = [...BUILT_IN_CATEGORIES, ...custom]
    const existing = all.find(c => c.label.toLowerCase() === name.toLowerCase())
    if (existing) return existing

    let id = slug(name)
    while (all.some(c => c.id === id)) id += '-2'
    const added: Category = { id, label: name, pieceName: name, illustration: null, custom: true }
    const next = [...custom, added]
    setCustom(next)
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next.map(({ id, label }) => ({ id, label }))))
    } catch { /* storage blocked */ }
    return added
  }, [custom])

  return { categories, addCategory }
}
