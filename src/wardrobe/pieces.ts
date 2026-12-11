import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STORES, getAll, getAllByIndex, put, requestPersistence } from '../storage/db'
import type { Category, Illustration } from './categories'
import { MORE_ART } from './moreArt'
import jacket from '../assets/illustrations/jacket.svg'
import truckerJacket from '../assets/illustrations/trucker-jacket.svg'
import varsityJacket from '../assets/illustrations/varsity-jacket.svg'
import peacoat from '../assets/illustrations/peacoat.svg'
import parka from '../assets/illustrations/parka.svg'
import puffer from '../assets/illustrations/puffer.svg'
import duffleCoat from '../assets/illustrations/duffle-coat.svg'
import denimJacket from '../assets/illustrations/denim-jacket.svg'

/** One item of clothing the user owns. */
export interface Piece {
  id: string
  categoryId: string
  /** e.g. "Coat No.1" */
  name: string
  /** Its number within the category, used for the default name. */
  number: number
  /** The user's photo. Starter pieces have a drawing (`art`) instead. */
  photo?: Blob
  /** Key into STARTER_ART for pieces that come with the app. */
  art?: string
  /** Free text from the Details screen. */
  material?: string
  care?: string
  createdAt: number
}

export type PieceChanges = Partial<Pick<Piece, 'name' | 'material' | 'care'>>

/** A piece ready to show: a temporary photo URL, or its drawing. */
export interface PieceView extends Piece {
  photoUrl?: string
  illustration?: Illustration
}

const PEACOAT: Illustration = { src: peacoat, width: 110, height: 108, look: 'camel double-breasted wool peacoat' }
const PARKA: Illustration = { src: parka, width: 110, height: 112, look: 'olive parka with a fur-trimmed hood' }
const PUFFER: Illustration = { src: puffer, width: 110, height: 102, look: 'navy quilted puffer jacket' }
const DUFFLE: Illustration = { src: duffleCoat, width: 110, height: 106, look: 'rust duffle coat with toggles' }

/** Drawings for the three starter coats. Keys are stored with the pieces, so they keep their old names. */
const STARTER_ART: Record<string, Illustration> = {
  'winter-coat-1': PEACOAT,
  'winter-coat-2': PARKA,
  'winter-coat-3': PUFFER,
}

/**
 * Placeholder drawings a category cycles through, so new pieces don't all look
 * the same: No.1 gets the first, No.2 the second… and it wraps around.
 * Other categories use their own drawing followed by MORE_ART (moreArt.ts).
 */
const PLACEHOLDER_ART: Record<string, Illustration[]> = {
  coats: [PEACOAT, PARKA, PUFFER, DUFFLE],
  jackets: [
    { src: denimJacket, width: 107, height: 95, look: 'mid-blue denim jacket' },
    { src: jacket, width: 107, height: 107, look: 'sage green zip-up bomber jacket' },
    { src: truckerJacket, width: 111, height: 101, look: 'tan corduroy trucker jacket' },
    { src: varsityJacket, width: 131, height: 96, look: 'black varsity jacket with white sleeves' },
    ...MORE_ART.jackets,
  ],
}

/** The drawing a piece shows until it has a photo. */
function artFor(piece: Piece, category: Category | undefined): Illustration | undefined {
  if (piece.art) return STARTER_ART[piece.art]
  if (!category) return undefined
  const options = PLACEHOLDER_ART[category.id]
    ?? [category.illustration, ...(MORE_ART[category.id] ?? [])].filter((a): a is Illustration => !!a)
  return options.length ? options[(piece.number - 1) % options.length] : undefined
}

/** Pieces the wardrobe starts with, so it isn't empty on first open. */
const STARTER_PIECES: Piece[] = [1, 2, 3].map(n => ({
  id: `starter-winter-coat-${n}`,
  categoryId: 'coats',
  name: `Coat No.${n}`,
  number: n,
  art: `winter-coat-${n}`,
  createdAt: n, // oldest, so they stay first
}))

const SEEDED_KEY = 'ease.seeded.v1'
let seeding: Promise<void> | null = null

/** Add the starter pieces once. If the user removes them later, they stay removed. */
function ensureStarterPieces(): Promise<void> {
  seeding ??= (async () => {
    await moveWinterCoatsToCoats()
    try { if (localStorage.getItem(SEEDED_KEY)) return } catch { return }
    // Fixed ids, so running this twice can't create duplicates.
    for (const piece of STARTER_PIECES) await put(STORES.pieces, piece)
    try { localStorage.setItem(SEEDED_KEY, '1') } catch { /* storage blocked */ }
  })()
  return seeding
}

/**
 * "Winter coats" became "Coats": move saved pieces over, keeping their photos and
 * details, and rename "Winter coat No.2" to "Coat No.2" (names the user typed stay).
 */
async function moveWinterCoatsToCoats() {
  const old = await getAllByIndex<Piece>(STORES.pieces, 'categoryId', 'winter-coats')
  for (const piece of old) {
    const name = piece.name.replace(/^Winter coat No\.(\d+)$/, 'Coat No.$1')
    await put(STORES.pieces, { ...piece, categoryId: 'coats', name })
  }
}

const MAX_PHOTO_EDGE = 1200

/** Shrink a camera photo (often 4000px+, several MB) before storing it. */
async function preparePhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file // e.g. a format the browser can't decode: keep the original
  }
}

/**
 * Every piece in the wardrobe, for search. Each gets its photo, else its
 * starter drawing, else its category's drawing — the same as on its own page.
 */
export function useAllPieces(categories: Category[]) {
  const [stored, setStored] = useState<{ piece: Piece; photoUrl?: string }[] | null>(null)

  useEffect(() => {
    let cancelled = false
    const urls: string[] = []
    ensureStarterPieces()
      .then(() => getAll<Piece>(STORES.pieces))
      .then(list => {
        if (cancelled) return
        setStored(list.sort((a, b) => a.createdAt - b.createdAt).map(piece => {
          if (!piece.photo) return { piece }
          const url = URL.createObjectURL(piece.photo)
          urls.push(url)
          return { piece, photoUrl: url }
        }))
      })
      .catch(() => { if (!cancelled) setStored([]) })
    return () => { cancelled = true; urls.forEach(URL.revokeObjectURL) }
  }, [])

  return useMemo<PieceView[] | null>(() => stored && stored.map(({ piece, photoUrl }) => ({
    ...piece,
    photoUrl,
    illustration: artFor(piece, categories.find(c => c.id === piece.categoryId)),
  })), [stored, categories])
}

/** All pieces in one category, oldest first, with add support. */
export function usePieces(category: Category) {
  const [pieces, setPieces] = useState<PieceView[] | null>(null)
  /** Photo URLs created for this category; released when leaving it. */
  const urls = useRef<string[]>([])
  const photoUrl = (blob: Blob) => { const u = URL.createObjectURL(blob); urls.current.push(u); return u }

  useEffect(() => {
    let cancelled = false
    ensureStarterPieces()
      .then(() => getAllByIndex<Piece>(STORES.pieces, 'categoryId', category.id))
      .then(list => {
        if (cancelled) return
        setPieces(list.sort((a, b) => a.createdAt - b.createdAt).map(p => ({
          ...p,
          photoUrl: p.photo ? photoUrl(p.photo) : undefined,
          illustration: artFor(p, category),
        })))
      })
      .catch(() => { if (!cancelled) setPieces([]) })
    return () => {
      cancelled = true
      urls.current.forEach(URL.revokeObjectURL)
      urls.current = []
    }
  }, [category])

  /**
   * Add the next numbered piece ("Coat No.4"). It starts with a
   * placeholder drawing (see PLACEHOLDER_ART); a photo can be added from its Details.
   */
  const addPiece = useCallback(async () => {
    const current = pieces ?? []
    const number = current.reduce((max, p) => Math.max(max, p.number), 0) + 1
    const piece: Piece = {
      id: crypto.randomUUID(),
      categoryId: category.id,
      name: `${category.pieceName} No.${number}`,
      number,
      createdAt: Date.now(),
    }
    await put(STORES.pieces, piece)
    requestPersistence()
    setPieces([...current, { ...piece, illustration: artFor(piece, category) }])
    return piece
  }, [category, pieces])

  /** Save edits to text fields (material, care…). */
  const updatePiece = useCallback(async (id: string, changes: PieceChanges) => {
    const current = pieces?.find(p => p.id === id)
    if (!current) return
    const { photoUrl: url, illustration, ...stored } = current
    const next: Piece = { ...stored, ...changes }
    await put(STORES.pieces, next)
    setPieces(list => list?.map(p => (p.id === id ? { ...next, photoUrl: url, illustration } : p)) ?? null)
  }, [pieces])

  /** Replace a piece's picture with a new photo (e.g. from the camera button). */
  const replacePhoto = useCallback(async (id: string, file: File) => {
    const current = pieces?.find(p => p.id === id)
    if (!current) return
    const photo = await preparePhoto(file)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { photoUrl: _url, illustration: _ill, art: _art, ...stored } = current
    const next: Piece = { ...stored, photo }
    await put(STORES.pieces, next)
    requestPersistence()
    const url = photoUrl(photo)
    setPieces(list => list?.map(p => (p.id === id ? { ...next, photoUrl: url } : p)) ?? null)
  }, [pieces])

  return { pieces, addPiece, updatePiece, replacePhoto }
}
