import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STORES, getAll, getAllByIndex, put, remove, requestPersistence } from '../storage/db'
import { BUILT_IN_CATEGORIES, type Category, type Illustration } from './categories'
import { ART, HANGER, STARTER_ART, type ArtKey } from './art'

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
  /** Key into ART for the starter pieces that come with the app; others show their category's drawing. */
  art?: string
  /** Free text from the Details screen. */
  material?: string
  care?: string
  /** Anything else the user wants to remember about it. */
  notes?: string
  createdAt: number
  /** When the user donated it. Donated pieces leave the wardrobe but are kept for the donated list. */
  donatedAt?: number
}

export type PieceChanges = Partial<Pick<Piece, 'name' | 'material' | 'care' | 'notes'>>

/** A piece ready to show: a temporary photo URL, or its drawing. */
export interface PieceView extends Piece {
  photoUrl?: string
  illustration?: Illustration
}

/**
 * The drawing a piece shows until it has a photo: starter pieces have their own;
 * pieces added with the + card show the empty hanger, in every category.
 */
function artFor(piece: Piece): Illustration {
  if (piece.art && piece.art in ART) return ART[piece.art as ArtKey]
  return HANGER
}

/** Pieces the wardrobe starts with: one per drawing in STARTER_ART ("T-shirt No.1"…). */
const STARTER_PIECES: Piece[] = BUILT_IN_CATEGORIES.flatMap(category =>
  (STARTER_ART[category.id] ?? []).map((art, i) => ({
    id: `starter-${category.id}-${i + 1}`,
    categoryId: category.id,
    name: `${category.pieceName} No.${i + 1}`,
    number: i + 1,
    art,
    createdAt: i + 1, // oldest, so they stay first
  })))

const SEEDED_KEY = 'ease.seeded.v2'
let seeding: Promise<void> | null = null

/** Add the starter pieces once. If the user removes them later, they stay removed. */
function ensureStarterPieces(): Promise<void> {
  seeding ??= (async () => {
    await moveWinterCoatsToCoats()
    try { if (localStorage.getItem(SEEDED_KEY)) return } catch { return }
    const saved = await getAll<Piece>(STORES.pieces)
    await replaceOldStarterCoats(saved)
    const ids = new Set((await getAll<Piece>(STORES.pieces)).map(p => p.id))
    for (const category of BUILT_IN_CATEGORIES) {
      const starters = STARTER_PIECES.filter(p => p.categoryId === category.id)
      await numberAfterStarters(category, starters.length)
      // Fixed ids, so running this twice can't create duplicates.
      for (const piece of starters) if (!ids.has(piece.id)) await put(STORES.pieces, piece)
    }
    try { localStorage.setItem(SEEDED_KEY, '1') } catch { /* storage blocked */ }
  })()
  return seeding
}

/**
 * The app used to start with three coats sharing one drawing; now it starts with two.
 * Coats No.1 and No.2 become the new starter coats, keeping any photo or details;
 * No.3 is removed unless the user gave it a photo or details.
 */
async function replaceOldStarterCoats(saved: Piece[]) {
  for (const n of [1, 2, 3]) {
    const old = saved.find(p => p.id === `starter-winter-coat-${n}`)
    if (!old) continue
    const starter = STARTER_PIECES.find(p => p.id === `starter-coats-${n}`)
    const touched = Boolean(old.photo || old.material || old.care)
    if (starter) {
      await put(STORES.pieces, { ...starter, name: old.name, photo: old.photo, material: old.material, care: old.care })
    } else if (touched) {
      await put(STORES.pieces, { ...old, art: undefined })
      continue
    }
    await remove(STORES.pieces, old.id)
  }
}

/** Pieces the user added before the starters existed move after them, so numbers don't repeat. */
async function numberAfterStarters(category: Category, count: number) {
  if (!count) return
  const own = (await getAllByIndex<Piece>(STORES.pieces, 'categoryId', category.id))
    .filter(p => !p.id.startsWith('starter-'))
    .sort((a, b) => a.number - b.number)
  for (const [i, piece] of own.entries()) {
    const number = count + i + 1
    const defaultName = piece.name === `${category.pieceName} No.${piece.number}`
    await put(STORES.pieces, { ...piece, number, name: defaultName ? `${category.pieceName} No.${number}` : piece.name })
  }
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

/** Delete every piece in a category for good (photos and details too), donated ones included. */
export async function deleteCategoryPieces(categoryId: string): Promise<void> {
  await ensureStarterPieces()
  const list = await getAllByIndex<Piece>(STORES.pieces, 'categoryId', categoryId)
  await Promise.all(list.map(p => remove(STORES.pieces, p.id)))
}

/**
 * Every piece in the wardrobe, for search. Each gets its photo, else its
 * own drawing (see artFor) — the same as on its own page.
 */
export function useAllPieces() {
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

  return useMemo<PieceView[] | null>(() => stored && stored
    .filter(({ piece }) => !piece.donatedAt)
    .map(({ piece, photoUrl }) => ({ ...piece, photoUrl, illustration: artFor(piece) })), [stored])
}

/** All pieces in one category, oldest first, with add support. */
export function usePieces(category: Category) {
  /** Every piece in the category, donated ones included (they still hold their numbers). */
  const [all, setPieces] = useState<PieceView[] | null>(null)
  const pieces = useMemo(() => all && all.filter(p => !p.donatedAt), [all])
  /** This category's donated pieces, for its "Donated" row. */
  const donated = useMemo(() => all && all.filter(p => p.donatedAt), [all])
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
          illustration: artFor(p),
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
   * the hanger drawing; a photo can be added from its Details.
   */
  const addPiece = useCallback(async () => {
    const current = all ?? []
    // Count donated pieces too, so a new piece never reuses a donated one's name.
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
    setPieces([...current, { ...piece, illustration: artFor(piece) }])
    return piece
  }, [category, all])

  /** Save edits to text fields (material, care…). */
  // Latest list, for saves that finish after other edits (e.g. a care label read while you typed).
  const latest = useRef(all)
  useEffect(() => { latest.current = all }, [all])

  const updatePiece = useCallback(async (id: string, changes: PieceChanges) => {
    const current = latest.current?.find(p => p.id === id)
    if (!current) return
    const { photoUrl: url, illustration, ...stored } = current
    const next: Piece = { ...stored, ...changes }
    latest.current = latest.current?.map(p => (p.id === id ? { ...next, photoUrl: url, illustration } : p)) ?? null
    await put(STORES.pieces, next)
    setPieces(list => list?.map(p => (p.id === id ? { ...p, ...changes } : p)) ?? null)
  }, [])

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

  /** Remove a piece for good, photo and details included. Starter pieces stay removed. */
  const deletePiece = useCallback(async (id: string) => {
    await remove(STORES.pieces, id)
    setPieces(list => list?.filter(p => p.id !== id) ?? null)
  }, [])

  /** Take a piece out of the wardrobe but keep it, photo and details included, on the donated list. */
  const donatePiece = useCallback(async (id: string) => {
    const current = all?.find(p => p.id === id)
    if (!current) return
    const { photoUrl: url, illustration, ...stored } = current
    const next: Piece = { ...stored, donatedAt: Date.now() }
    await put(STORES.pieces, next)
    setPieces(list => list?.map(p => (p.id === id ? { ...next, photoUrl: url, illustration } : p)) ?? null)
  }, [all])

  /** Put a donated piece back in the wardrobe, with its number, photo and details. */
  const restorePiece = useCallback(async (id: string) => {
    const current = all?.find(p => p.id === id)
    if (!current) return
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { photoUrl: url, illustration, donatedAt: _donatedAt, ...stored } = current
    await put(STORES.pieces, stored)
    setPieces(list => list?.map(p => (p.id === id ? { ...stored, photoUrl: url, illustration } : p)) ?? null)
  }, [all])

  return { pieces, donated, addPiece, updatePiece, replacePhoto, deletePiece, donatePiece, restorePiece }
}
