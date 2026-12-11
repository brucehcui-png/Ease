import { useCallback, useState } from 'react'
import { ART, HANGER } from './art'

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
  { id: 't-shirts', label: 'T-shirts', pieceName: 'T-shirt', illustration: ART['crewneck-tee'] },
  { id: 'shirts', label: 'Shirts', pieceName: 'Shirt', illustration: ART['button-up-shirt'] },
  { id: 'sweaters', label: 'Sweaters', pieceName: 'Sweater', illustration: ART['ribbed-sweater'] },
  { id: 'pants', label: 'Pants', pieceName: 'Pants', illustration: ART['tailored-trousers'] },
  { id: 'jeans', label: 'Jeans', pieceName: 'Jeans', illustration: ART['straight-leg-jeans'] },
  { id: 'shorts', label: 'Shorts', pieceName: 'Shorts', illustration: ART['casual-shorts'] },
  { id: 'skirts', label: 'Skirts', pieceName: 'Skirt', illustration: ART['a-line-midi-skirt'] },
  { id: 'dresses', label: 'Dresses', pieceName: 'Dress', illustration: ART['utility-jumpsuit'] },
  { id: 'jackets', label: 'Jackets', pieceName: 'Jacket', illustration: ART['denim-trucker-jacket'] },
  { id: 'coats', label: 'Coats', pieceName: 'Coat', illustration: ART['hooded-raincoat'] },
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
  // Custom categories: suggest the first built-ins.
  return all.filter(c => c.id !== category.id && !c.custom).slice(0, 4)
}

/** Scale an illustration to fit a box, keeping its proportions. */
export function fit(ill: Illustration, maxWidth: number, maxHeight: number) {
  const scale = Math.min(maxWidth / ill.width, maxHeight / ill.height)
  return { width: Math.round(ill.width * scale), height: Math.round(ill.height * scale) }
}

const CUSTOM_KEY = 'ease.customCategories'
/** New names the user gave built-in categories, by id. */
const NAMES_KEY = 'ease.categoryNames'
/** Built-in categories the user deleted. */
const REMOVED_KEY = 'ease.removedCategories'

function readJson<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback } catch { return fallback }
}
function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
}

/** The built-in categories as this user has them: renamed ones relabelled, deleted ones left out. */
function readBuiltIns(): Category[] {
  const names = readJson<Record<string, string>>(NAMES_KEY, {})
  const removed = readJson<string[]>(REMOVED_KEY, [])
  return BUILT_IN_CATEGORIES
    .filter(c => !removed.includes(c.id))
    .map(c => (names[c.id] ? { ...c, label: names[c.id] } : c))
}

function readCustom(): Category[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? '[]') as { id: string; label: string }[]
    // A category the user added that is now built in (say "Dresses") shows once, as the built-in one.
    return saved
      .filter(c => !BUILT_IN_CATEGORIES.some(b => b.id === c.id || b.label.toLowerCase() === c.label.toLowerCase()))
      .map(c => ({ ...c, pieceName: c.label, illustration: HANGER, custom: true }))
  } catch { return [] }
}

const slug = (label: string) =>
  label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'category'

/** Built-in plus user-added categories. Custom ones are saved on this device. */
export function useCategories() {
  const [custom, setCustom] = useState<Category[]>(readCustom)
  const [builtIns, setBuiltIns] = useState<Category[]>(readBuiltIns)
  const categories = [...builtIns, ...custom]

  const saveCustom = (next: Category[]) => {
    setCustom(next)
    writeJson(CUSTOM_KEY, next.map(({ id, label }) => ({ id, label })))
  }

  const addCategory = useCallback((label: string): Category | null => {
    const name = label.trim()
    if (!name) return null
    const all = [...builtIns, ...custom]
    const existing = all.find(c => c.label.toLowerCase() === name.toLowerCase())
    if (existing) return existing

    // Adding back a built-in the user deleted ("Coats") brings that one back, drawing and all.
    const removed = readJson<string[]>(REMOVED_KEY, [])
    const deleted = BUILT_IN_CATEGORIES.find(c =>
      removed.includes(c.id) && (c.label.toLowerCase() === name.toLowerCase() || c.id === slug(name)))
    if (deleted) {
      writeJson(REMOVED_KEY, removed.filter(id => id !== deleted.id))
      const names = readJson<Record<string, string>>(NAMES_KEY, {})
      delete names[deleted.id]
      writeJson(NAMES_KEY, names)
      setBuiltIns(readBuiltIns())
      return deleted
    }

    let id = slug(name)
    while (all.some(c => c.id === id) || BUILT_IN_CATEGORIES.some(c => c.id === id)) id += '-2'
    const added: Category = { id, label: name, pieceName: name, illustration: HANGER, custom: true }
    saveCustom([...custom, added])
    return added
  }, [builtIns, custom])

  /** Give a category a new name. False if the name is empty or another category has it. */
  const renameCategory = useCallback((id: string, label: string): boolean => {
    const name = label.trim()
    if (!name) return false
    if ([...builtIns, ...custom].some(c => c.id !== id && c.label.toLowerCase() === name.toLowerCase())) return false
    if (custom.some(c => c.id === id)) {
      saveCustom(custom.map(c => (c.id === id ? { ...c, label: name, pieceName: name } : c)))
    } else {
      // Built-ins keep their piece name ("T-shirt No.1") and drawing; only the label changes.
      writeJson(NAMES_KEY, { ...readJson<Record<string, string>>(NAMES_KEY, {}), [id]: name })
      setBuiltIns(readBuiltIns())
    }
    return true
  }, [builtIns, custom])

  /** Take a category out of the wardrobe. Its pieces are deleted separately (see deleteCategoryPieces). */
  const deleteCategory = useCallback((id: string) => {
    if (custom.some(c => c.id === id)) {
      saveCustom(custom.filter(c => c.id !== id))
    } else {
      const removed = readJson<string[]>(REMOVED_KEY, [])
      if (!removed.includes(id)) writeJson(REMOVED_KEY, [...removed, id])
      setBuiltIns(readBuiltIns())
    }
  }, [custom])

  return { categories, addCategory, renameCategory, deleteCategory }
}
