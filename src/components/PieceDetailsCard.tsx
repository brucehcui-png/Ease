import { useState } from 'react'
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

      <div className="details-card__art">
        {piece.photoUrl
          ? <img className="details-card__photo" src={piece.photoUrl} alt="" />
          : piece.illustration && size
            ? <img src={piece.illustration.src} width={size.width} height={size.height} alt="" />
            : null}
      </div>

      <dl className="details-card__fields">
        <Field id="material" label="Material:" value={piece.material}
          placeholder={reading ? 'Reading label…' : 'e.g. 100% wool'}
          onSave={material => onSave({ material })} />
        <Field id="care" label="Care Instruction:" value={piece.care}
          placeholder={reading ? 'Reading label…' : 'e.g. dry clean only'}
          onSave={care => onSave({ care })} />
      </dl>

      <IconButton className="details-card__camera" icon="camera" label="Take a photo of this piece"
        active={cameraOpen} onClick={() => setCameraOpen(true)} />

      {cameraOpen && (
        <PhotoFlow title={piece.name} guideSrc={guide?.src}
          onClose={() => setCameraOpen(false)}
          onPiecePhoto={async file => { await onPhoto(file); setPiecePhoto(file) }}
          onLabelPhoto={readLabel} />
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
        <input key={value ?? ''} id={inputId} className="details-card__input" defaultValue={value ?? ''} placeholder={placeholder}
          autoComplete="off" enterKeyHint="done"
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          onBlur={e => { const v = e.currentTarget.value.trim(); if (v !== (value ?? '')) onSave(v) }} />
      </dd>
    </div>
  )
}
