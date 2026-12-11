import { useCallback, useState } from 'react'
import tShirts from '../assets/illustrations/t-shirts.svg'
import shirts from '../assets/illustrations/shirts.svg'
import sweaters from '../assets/illustrations/sweaters.svg'
import pants from '../assets/illustrations/pants.svg'
import jeans from '../assets/illustrations/jeans.svg'
import shorts from '../assets/illustrations/shorts.svg'
import skirts from '../assets/illustrations/skirts.svg'
import dresses from '../assets/illustrations/dresses.svg'
import jackets from '../assets/illustrations/jackets.svg'
import coats from '../assets/illustrations/coats.svg'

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
  /** What one piece is called: "Coat" → "Coat No.1". */
  pieceName: string
  /** Default drawing shown until the user photographs their own pieces. */
  illustration: Illustration | null
  /** Added by the user with the filter panel's "Add" button. */
  custom?: boolean
}

/**
 * The ten main categories of the capsule wardrobe. What belongs where:
 *   T-shirts — tees, tanks, other casual tops · Shirts — button-ups, blouses, polos
 *   Sweaters — sweaters, cardigans, hoodies, crewnecks · Pants — trousers, chinos, cargos (not denim)
 *   Jeans — denim · Shorts — casual and tailored · Skirts — any length
 *   Dresses — dresses, jumpsuits, rompers, overalls · Jackets — thinner layers · Coats — winter coats
 */
export const BUILT_IN_CATEGORIES: Category[] = [
  { id: 't-shirts', label: 'T-shirts', pieceName: 'T-shirt', illustration: { src: tShirts, width: 86, height: 88, look: 'crewneck tee' } },
  { id: 'shirts', label: 'Shirts', pieceName: 'Shirt', illustration: { src: shirts, width: 89, height: 99, look: 'button-up shirt' } },
  { id: 'sweaters', label: 'Sweaters', pieceName: 'Sweater', illustration: { src: sweaters, width: 92, height: 91, look: 'ribbed sweater' } },
  { id: 'pants', label: 'Pants', pieceName: 'Pants', illustration: { src: pants, width: 52, height: 106, look: 'tailored trousers' } },
  { id: 'jeans', label: 'Jeans', pieceName: 'Jeans', illustration: { src: jeans, width: 53, height: 106, look: 'straight-leg jeans' } },
  { id: 'shorts', label: 'Shorts', pieceName: 'Shorts', illustration: { src: shorts, width: 86, height: 75, look: 'casual shorts' } },
  { id: 'skirts', label: 'Skirts', pieceName: 'Skirt', illustration: { src: skirts, width: 77, height: 98, look: 'midi skirt' } },
  { id: 'dresses', label: 'Dresses', pieceName: 'Dress', illustration: { src: dresses, width: 58, height: 110, look: 'utility jumpsuit' } },
  { id: 'jackets', label: 'Jackets', pieceName: 'Jacket', illustration: { src: jackets, width: 86, height: 85, look: 'denim trucker jacket' } },
  { id: 'coats', label: 'Coats', pieceName: 'Coat', illustration: { src: coats, width: 91, height: 86, look: 'bomber jacket' } },
]

/** Old category ids that now live under another id (links saved before the rename still work). */
const RENAMED: Record<string, string> = { 'winter-coats': 'coats' }
export const currentCategoryId = (id: string) => RENAMED[id] ?? id

/** "Similar categories" on a category's page, most related first. */
const SIMILAR: Record<string, string[]> = {
  't-shirts': ['shirts', 'shorts', 'jeans', 'sweaters'],
  shirts: ['t-shirts', 'sweaters', 'pants', 'jeans'],
  sweaters: ['shirts', 'coats', 'jeans', 'pants'],
  pants: ['jeans', 'shorts', 'skirts', 'shirts'],
  jeans: ['pants', 'shorts', 'skirts', 't-shirts'],
  shorts: ['t-shirts', 'jeans', 'skirts', 'pants'],
  skirts: ['dresses', 'shorts', 't-shirts', 'shirts'],
  dresses: ['skirts', 'jackets', 'sweaters', 'coats'],
  jackets: ['coats', 'sweaters', 't-shirts', 'jeans'],
  coats: ['jackets', 'sweaters', 'jeans', 'pants'],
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
    // A category the user added that is now built in (say "Dresses") shows once, as the built-in one.
    return saved
      .filter(c => !BUILT_IN_CATEGORIES.some(b => b.id === c.id || b.label.toLowerCase() === c.label.toLowerCase()))
      .map(c => ({ ...c, pieceName: c.label, illustration: null, custom: true }))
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
