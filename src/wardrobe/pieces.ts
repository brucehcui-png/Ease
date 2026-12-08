import { useCallback, useEffect, useRef, useState } from 'react'
import { STORES, getAllByIndex, put, requestPersistence } from '../storage/db'
import type { Category } from './categories'

/** One item of clothing the user owns. */
export interface Piece {
  id: string
  categoryId: string
  /** e.g. "Winter coat No.1" */
  name: string
  /** Its number within the category, used for the default name. */
  number: number
  photo: Blob
  createdAt: number
}

/** A piece plus a temporary URL for showing its photo. */
export interface PieceView extends Piece {
  photoUrl: string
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

/** All pieces in one category, oldest first, with add support. */
export function usePieces(category: Category) {
  const [pieces, setPieces] = useState<PieceView[] | null>(null)
  /** Photo URLs created for this category; released when leaving it. */
  const urls = useRef<string[]>([])
  const photoUrl = (blob: Blob) => { const u = URL.createObjectURL(blob); urls.current.push(u); return u }

  useEffect(() => {
    let cancelled = false
    getAllByIndex<Piece>(STORES.pieces, 'categoryId', category.id).then(list => {
      if (cancelled) return
      setPieces(list.sort((a, b) => a.createdAt - b.createdAt).map(p => ({ ...p, photoUrl: photoUrl(p.photo) })))
    }).catch(() => { if (!cancelled) setPieces([]) })
    return () => {
      cancelled = true
      urls.current.forEach(URL.revokeObjectURL)
      urls.current = []
    }
  }, [category.id])

  const addPiece = useCallback(async (file: File) => {
    const photo = await preparePhoto(file)
    const current = pieces ?? []
    const number = current.reduce((max, p) => Math.max(max, p.number), 0) + 1
    const piece: Piece = {
      id: crypto.randomUUID(),
      categoryId: category.id,
      name: `${category.pieceName} No.${number}`,
      number,
      photo,
      createdAt: Date.now(),
    }
    await put(STORES.pieces, piece)
    requestPersistence()
    setPieces([...current, { ...piece, photoUrl: photoUrl(photo) }])
  }, [category, pieces])

  return { pieces, addPiece }
}
