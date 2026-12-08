import { useState } from 'react'
import { fit } from '../wardrobe/categories'
import type { PieceChanges, PieceView } from '../wardrobe/pieces'
import CameraSheet from './CameraSheet'
import IconButton from './IconButton'
import './PieceDetailsCard.css'

const ART_BOX = 244

/**
 * Figma frame 83:1622: the piece's tag opened up to show its details.
 * Material and care are typed straight into the card and saved when you leave
 * the field. The camera button opens a live camera in the app (any phone or
 * webcam) to replace the drawing with a photo of the real piece.
 */
export default function PieceDetailsCard({ piece, transitionName, onClose, onSave, onPhoto }: {
  piece: PieceView
  transitionName: string
  onClose: () => void
  onSave: (changes: PieceChanges) => Promise<void>
  onPhoto: (file: File) => Promise<void>
}) {
  const [cameraOpen, setCameraOpen] = useState(false)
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

      <IconButton className="details-card__camera" icon="camera" label="Take a photo of this piece"
        active={cameraOpen} onClick={() => setCameraOpen(true)} />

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
