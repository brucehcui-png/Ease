import { useRef, useState, type FormEvent } from 'react'
import type { Category } from '../wardrobe/categories'
import './Dialog.css'
import './CategoryFilter.css'

/**
 * Figma frame 83:944: "All" (the whole wardrobe) first, then every category as a pill,
 * plus "Add". Picking one opens it.
 */
export default function CategoryFilter({ categories, currentId, onPick, onPickAll, onAdd }: {
  categories: Category[]
  /** Category whose page is showing, highlighted in the list. None means the whole wardrobe. */
  currentId?: string
  onPick: (id: string) => void
  onPickAll: () => void
  onAdd: (label: string) => Category | null
}) {
  const addDialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <ul id="category-filter" className="filter-list" aria-label="Categories">
        <li>
          <button className={`filter-pill${currentId ? '' : ' is-selected'}`}
            aria-current={currentId ? undefined : 'page'} onClick={onPickAll}>
            All
          </button>
        </li>
        {categories.map(c => (
          <li key={c.id}>
            <button className={`filter-pill${c.id === currentId ? ' is-selected' : ''}`}
              aria-current={c.id === currentId ? 'page' : undefined} onClick={() => onPick(c.id)}>
              {c.label}
            </button>
          </li>
        ))}
        <li>
          <button className="filter-pill filter-pill--add" onClick={() => addDialog.current?.showModal()}>
            Add
          </button>
        </li>
      </ul>
      <AddCategoryDialog ref={addDialog} onAdd={label => {
        const added = onAdd(label)
        if (added) onPick(added.id)
      }} />
    </>
  )
}

function AddCategoryDialog({ ref, onAdd }: {
  ref: React.RefObject<HTMLDialogElement | null>
  onAdd: (label: string) => void
}) {
  const [value, setValue] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!value.trim()) return
    ref.current?.close()
    onAdd(value)
    setValue('')
  }

  return (
    <dialog ref={ref} className="dialog" onClick={e => e.target === ref.current && ref.current?.close()}>
      <form onSubmit={submit}>
        <label className="dialog__label" htmlFor="new-category">New category</label>
        <input id="new-category" className="dialog__input dialog__input--text" autoComplete="off"
          maxLength={24} placeholder="Dresses" value={value} onChange={e => setValue(e.target.value)} />
        <div className="dialog__actions">
          <button type="button" className="pill-button pill-button--ghost" onClick={() => ref.current?.close()}>Cancel</button>
          <button type="submit" className="pill-button" disabled={!value.trim()}>Add</button>
        </div>
      </form>
    </dialog>
  )
}
