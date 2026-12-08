import { useRef, useState } from 'react'
import { fit } from '../wardrobe/categories'
import type { PieceChanges, PieceView } from '../wardrobe/pieces'
import IconButton from './IconButton'
import './PieceDetailsCard.css'

const ART_BOX = 244

/**
 * Figma frame 83:1622: the piece's tag opened up to show its details.
 * Material and care are typed straight into the card and saved when you leave
 * the field. The camera button opens the phone's camera to retake the photo.
 */
export default function PieceDetailsCard({ piece, transitionName, onClose, onSave, onPhoto }: {
  piece: PieceView
  transitionName: string
  onClose: () => void
  onSave: (changes: PieceChanges) => Promise<void>
  onPhoto: (file: File) => Promise<void>
}) {
  const camera = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const size = piece.illustration && fit(piece.illustration, ART_BOX, ART_BOX)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same photo can be picked again
    if (!file) return
    setSaving(true)
    setError(null)
    try { await onPhoto(file) }
    catch { setError('Couldn’t save that photo. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <section className="details-card" style={{ viewTransitionName: transitionName }} aria-label={`${piece.name} details`}>
      <IconButton className="details-card__close" icon="close" label="Close details" inverted onClick={onClose} />

      <div className="details-card__art">
        {piece.photoUrl
          ? <img className="details-card__photo" src={piece.photoUrl} alt="" />
          : piece.illustration && size
            ? <img src={piece.illustration.src} width={size.width} height={size.height} alt="" />
            : null}
      </div>

      <dl className="details-card__fields">
        <Field id="material" label="Material:" value={piece.material} placeholder="e.g. 100% wool"
          onSave={material => onSave({ material })} />
        <Field id="care" label="Care Instruction:" value={piece.care} placeholder="e.g. dry clean only"
          onSave={care => onSave({ care })} />
      </dl>

      {error && <p className="details-card__error" role="alert">{error}</p>}

      <IconButton className="details-card__camera" icon="camera" disabled={saving}
        label={saving ? 'Saving photo…' : 'Take a photo of this piece'}
        onClick={() => camera.current?.click()} />
      {/* `capture` opens the camera directly on iPhone; desktop browsers show a file picker. */}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
    </section>
  )
}

function Field({ id, label, value, placeholder, onSave }: {
  id: string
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
        <input id={inputId} className="details-card__input" defaultValue={value ?? ''} placeholder={placeholder}
          autoComplete="off" enterKeyHint="done"
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          onBlur={e => { const v = e.currentTarget.value.trim(); if (v !== (value ?? '')) onSave(v) }} />
      </dd>
    </div>
  )
}
