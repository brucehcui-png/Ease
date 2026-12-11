import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Category } from '../wardrobe/categories'

type Step = 'edit' | 'confirm' | 'really'

/**
 * A category's Edit: rename it, or delete it. Deleting always asks twice, since
 * everything saved in the category goes with it.
 */
export default function EditCategoryDialog({ category, open, onClose, onRename, onDelete }: {
  category: Category
  open: boolean
  onClose: () => void
  /** False if the name can't be used (empty, or another category has it). */
  onRename: (label: string) => boolean
  onDelete: () => Promise<void>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<Step>('edit')
  const [value, setValue] = useState(category.label)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setStep('edit')
      setValue(category.label)
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  }, [open, category.label])

  const name = value.trim()
  const unchanged = name === category.label

  function save(e: FormEvent) {
    e.preventDefault()
    if (!name) return
    if (unchanged || onRename(name)) ref.current?.close()
  }

  async function confirmDelete() {
    if (step === 'confirm') { setStep('really'); return }
    setBusy(true)
    try { await onDelete() } finally { setBusy(false) }
    ref.current?.close()
  }


  return (
    <dialog ref={ref} className="dialog" onClose={onClose}
      onClick={e => e.target === ref.current && ref.current?.close()}>
      {step === 'edit' ? (
        <form onSubmit={save}>
          <label className="dialog__label" htmlFor="category-name">Edit category</label>
          <input id="category-name" className="dialog__input" autoComplete="off" maxLength={24}
            value={value} onChange={e => setValue(e.target.value)} />
          <div className="dialog__actions">
            <button type="button" className="pill-button pill-button--ghost dialog__start" onClick={() => setStep('confirm')}>Delete</button>
            <button type="button" className="pill-button pill-button--ghost" onClick={() => ref.current?.close()}>Cancel</button>
            <button type="submit" className="pill-button" disabled={!name}>Save</button>
          </div>
        </form>
      ) : (
        <>
          <p className="dialog__label">
            {step === 'confirm'
              ? `Delete ${category.label}? You will lose everything saved in it.`
              : `Do you really want to delete ${category.label}?`}
          </p>
          <div className="dialog__actions">
            <button type="button" className="pill-button pill-button--ghost" onClick={() => ref.current?.close()}>Cancel</button>
            <button type="button" className="pill-button" disabled={busy} onClick={confirmDelete}>Delete</button>
          </div>
        </>
      )}
    </dialog>
  )
}
