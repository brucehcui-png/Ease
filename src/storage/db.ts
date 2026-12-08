// Minimal IndexedDB wrapper. The wardrobe (including photos) lives only on this
// device, in the browser's database for the installed app.

const DB_NAME = 'ease'
const DB_VERSION = 1

export const STORES = { pieces: 'pieces' } as const

let dbPromise: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORES.pieces)) {
        const pieces = db.createObjectStore(STORES.pieces, { keyPath: 'id' })
        pieces.createIndex('categoryId', 'categoryId')
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => { dbPromise = null; reject(req.error) }
  })
  return dbPromise
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function getAllByIndex<T>(store: string, index: string, value: IDBValidKey): Promise<T[]> {
  const db = await open()
  return done(db.transaction(store).objectStore(store).index(index).getAll(value)) as Promise<T[]>
}

export async function getAll<T>(store: string): Promise<T[]> {
  const db = await open()
  return done(db.transaction(store).objectStore(store).getAll()) as Promise<T[]>
}

export async function put<T>(store: string, value: T): Promise<void> {
  const db = await open()
  await done(db.transaction(store, 'readwrite').objectStore(store).put(value))
}

export async function remove(store: string, key: IDBValidKey): Promise<void> {
  const db = await open()
  await done(db.transaction(store, 'readwrite').objectStore(store).delete(key))
}

/** Ask the browser not to clear our data when the device is low on space. */
export async function requestPersistence() {
  try { await navigator.storage?.persist?.() } catch { /* not supported */ }
}
