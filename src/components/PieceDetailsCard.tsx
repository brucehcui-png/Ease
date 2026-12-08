import { useRef, useState } from 'react'
import { fit } from '../wardrobe/categories'
import type { PieceChanges, PieceView } from '../wardrobe/pieces'
import CameraSheet from './CameraSheet'
import IconButton from './IconButton'
import './PieceDetailsCard.css'

const ART_BOX = 244

/**
 * Figma frame 83:1622: the piece's tag opened up to show its details.
 * Material and care are typed straight into the card and saved when you leave
 * the field. Upload picks a photo already on the device; the camera button
 * opens a live camera in the app (any phone or webcam). Either one replaces
 * the drawing with a photo of the real piece.
 */
export default function PieceDetailsCard({ piece, transitionName, onClose, onSave, onPhoto }: {
  piece: PieceView
  transitionName: string
  onClose: () => void
  onSave: (changes: PieceChanges) => Promise<void>
  onPhoto: (file: File) => Promise<void>
}) {
  const [cameraOpen, setCameraOpen] = useState(false)
  const upload = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same photo can be picked again
    if (!file) return
    setUploading(true)
    setError(null)
    try { await onPhoto(file) }
    catch { setError('Couldn’t save that photo. Try another one.') }
    finally { setUploading(false) }
  }
  const size = piece.illustration && fit(piece.illustration, ART_BOX, ART_BOX)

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

      <div className="details-card__photo-actions">
        <IconButton icon="upload" disabled={uploading}
          label={uploading ? 'Saving photo…' : 'Upload a photo of this piece'}
          active={uploading} onClick={() => upload.current?.click()} />
        <IconButton icon="camera" label="Take a photo of this piece"
          active={cameraOpen} onClick={() => setCameraOpen(true)} />
      </div>
      {/* No `capture`: opens the photo library / files (most phones also offer the camera here). */}
      <input ref={upload} type="file" accept="image/*" hidden onChange={onUpload} />

      {cameraOpen && (
        <CameraSheet title={piece.name} onCancel={() => setCameraOpen(false)}
          onCapture={async file => { await onPhoto(file); setCameraOpen(false) }} />
      )}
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
