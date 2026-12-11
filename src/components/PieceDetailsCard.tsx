import { useRef, useState } from 'react'
import { fit, type Illustration } from '../wardrobe/categories'
import type { PieceChanges, PieceView } from '../wardrobe/pieces'
import { readCareLabel } from '../wardrobe/readLabel'
import IconButton from './IconButton'
import PhotoFlow from './PhotoFlow'
import './PieceDetailsCard.css'

const ART_BOX = 244

/**
 * Figma frame 83:1622: the piece's tag opened up to show its details.
 * Material and care are typed straight into the card and saved when you leave
 * the field. The camera button opens a live camera in the app (any phone or
 * webcam) to replace the drawing with a photo of the real piece, then offers to
 * photograph the care label so Gemini can fill in Material and Care.
 */
export default function PieceDetailsCard({ piece, guide, transitionName, onClose, onSave, onPhoto }: {
  piece: PieceView
  /** Drawing whose outline guides the photo (the piece's own, or its category's); none for your own categories. */
  guide?: Illustration | null
  transitionName: string
  onClose: () => void
  onSave: (changes: PieceChanges) => Promise<void>
  onPhoto: (file: File) => Promise<void>
}) {
  const [cameraOpen, setCameraOpen] = useState(false)
  const [reading, setReading] = useState(false)
  const [piecePhoto, setPiecePhoto] = useState<File | null>(null)
  const confirmReplace = useRef<HTMLDialogElement>(null)
  /** "Congrats!" once the camera closes after a new photo was saved. */
  const congrats = useRef<HTMLDialogElement>(null)
  const photoSaved = useRef(false)
  /** Fields are locked until the switch is on Edit, so nothing changes by accident. */
  const [editing, setEditing] = useState(false)

  /** Gemini reads the label; it only fills fields that are still empty, never what you typed. */
  async function readLabel(label: File) {
    setReading(true)
    const found = await readCareLabel(label, piecePhoto ?? undefined)
    setReading(false)
    if (!found) return
    const isEmpty = (id: string) => {
      const input = document.getElementById(`details-${id}`) as HTMLInputElement | null
      return !!input && !input.value.trim() && document.activeElement !== input
    }
    const changes: PieceChanges = {}
    if (found.material && isEmpty('material')) changes.material = found.material
    if (found.care && isEmpty('care')) changes.care = found.care
    if (Object.keys(changes).length) await onSave(changes)
  }
  const size = piece.illustration && fit(piece.illustration, ART_BOX, ART_BOX)

  return (
    <section className="details-card" style={{ viewTransitionName: transitionName }} aria-label={`${piece.name} details`}>
      <IconButton className="details-card__close" icon="close" label="Close details" inverted onClick={onClose} />

      <button type="button" className="edit-switch details-card__switch" role="switch" aria-checked={editing}
        aria-label="Edit details" onClick={() => setEditing(e => !e)}>
        <span className={editing ? '' : 'edit-switch__on'}>View</span>
        <span className={editing ? 'edit-switch__on' : ''}>Edit</span>
      </button>

      {/* In Edit, tapping the picture offers to replace it with a photo (camera or upload). */}
      <button type="button" className="details-card__art" disabled={!editing}
        aria-label={editing ? (piece.photoUrl ? 'Replace this photo' : 'Replace this drawing with a photo') : undefined}
        onClick={() => confirmReplace.current?.showModal()}>
        {piece.photoUrl
          ? <img className="details-card__photo" src={piece.photoUrl} alt="" />
          : piece.illustration && size
            ? <img src={piece.illustration.src} width={size.width} height={size.height} alt="" />
            : null}
      </button>

      <dl className={`details-card__fields${editing ? ' is-editing' : ''}`}>
        {editing && (
          <Field id="name" label="Name:" value={piece.name} placeholder={piece.name} editing required
            onSave={name => onSave({ name })} />
        )}
        <Field id="material" editing={editing} label="Material:" value={piece.material}
          placeholder={reading ? 'Reading label…' : 'e.g. 100% wool'}
          onSave={material => onSave({ material })} />
        <Field id="care" editing={editing} label="Care Instruction:" value={piece.care}
          placeholder={reading ? 'Reading label…' : 'e.g. dry clean only'}
          onSave={care => onSave({ care })} />
        <Field id="notes" editing={editing} label="Notes:" value={piece.notes} placeholder="e.g. runs small"
          onSave={notes => onSave({ notes })} />
      </dl>

      <dialog ref={confirmReplace} className="dialog" autoFocus
        onClick={e => e.target === confirmReplace.current && confirmReplace.current?.close()}>
        <p className="dialog__label">
          {piece.photoUrl ? 'Take a new photo to replace the current one?' : 'Take a photo of your own piece to replace this illustration?'}
        </p>
        <div className="dialog__actions">
          <button type="button" className="pill-button pill-button--ghost"
            onClick={() => confirmReplace.current?.close()}>Cancel</button>
          <button type="button" className="pill-button"
            onClick={() => { confirmReplace.current?.close(); setCameraOpen(true) }}>Take photo</button>
        </div>
      </dialog>

      {cameraOpen && (
        <PhotoFlow title={piece.name} guideSrc={guide?.src}
          onClose={() => {
            setCameraOpen(false)
            if (photoSaved.current) { photoSaved.current = false; congrats.current?.showModal() }
          }}
          onPiecePhoto={async file => { await onPhoto(file); setPiecePhoto(file); photoSaved.current = true }}
          onLabelPhoto={readLabel} />
      )}

      <dialog ref={congrats} className="dialog congrats" autoFocus
        onClick={e => e.target === congrats.current && congrats.current?.close()}>
        <IconButton className="congrats__close" icon="close" label="Close" inverted
          onClick={() => congrats.current?.close()} />
        <p className="congrats__title">Congrats!</p>
        <p className="congrats__text">You have successfully uploaded a picture</p>
        <button type="button" className="pill-button congrats__done" onClick={() => congrats.current?.close()}>Done</button>
      </dialog>
    </section>
  )
}

function Field({ id, label, value, placeholder, editing, required, onSave }: {
  id: string
  /** Can't be left empty: clearing it puts the old text back. */
  required?: boolean
  /** Off: the text can be read but not changed. */
  editing: boolean
  label: string
  value?: string
  placeholder: string
  onSave: (value: string) => void
}) {
  const inputId = `details-${id}`
  return (
    <div className="details-card__field">
      <dt><label htmlFor={inputId}>{label}</label></dt>
      <dd>
        {/* A textarea so long text (a full care label) wraps onto more lines instead of being cut off. */}
        <textarea key={value ?? ''} ref={fitHeight} id={inputId} className="details-card__input" rows={1}
          defaultValue={value ?? ''} placeholder={placeholder} readOnly={!editing}
          autoComplete="off" enterKeyHint="done"
          onInput={e => fitHeight(e.currentTarget)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
          onBlur={e => {
            const v = e.currentTarget.value.trim()
            if (required && !v) { e.currentTarget.value = value ?? ''; fitHeight(e.currentTarget); return }
            if (v !== (value ?? '')) onSave(v)
          }} />
      </dd>
    </div>
  )
}

/** Grow the field to fit its text. It's drawn at 81.25% scale, so the space it takes is trimmed to match. */
function fitHeight(el: HTMLTextAreaElement | null) {
  if (!el) return
  el.style.height = 'auto'
  const h = el.scrollHeight
  el.style.height = `${h}px`
  el.style.marginBottom = `${-h * (1 - 0.8125)}px`
}
