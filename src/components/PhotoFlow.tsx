import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import CameraSheet from './CameraSheet'
import IconButton from './IconButton'

type Step = 'piece' | 'ask' | 'label'

/**
 * The camera button's steps: photograph the piece (lined up with its outline),
 * then choose to photograph the care label — so Gemini can fill in Material and
 * Care — or to fill them in yourself.
 */
export default function PhotoFlow({ title, guideSrc, onPiecePhoto, onLabelPhoto, onClose }: {
  title: string
  /** The piece's drawing; its blue outline guides the first photo. Without one, corner marks frame it. */
  guideSrc?: string
  onPiecePhoto: (file: File) => Promise<void>
  onLabelPhoto: (file: File) => void
  onClose: () => void
}) {
  const [step, setStep] = useState<Step>('piece')
  const guide = useOutline(guideSrc)

  if (step === 'piece') return (
    <CameraSheet key="piece" title={title} guide={guide} corners={!guideSrc}
      hint={guideSrc
        ? 'Now take a photo of your piece. Line it up with the outline.'
        : 'Now take a photo of your piece. Lay it flat and fit the whole piece inside the frame.'}
      onCancel={onClose}
      onCapture={async file => { await onPiecePhoto(file); setStep('ask') }} />
  )

  if (step === 'label') return (
    <CameraSheet key="label" title={title}
      hint="Take a close photo of the care label so the words are sharp."
      onCancel={onClose}
      onCapture={async file => { onLabelPhoto(file); onClose() }} />
  )

  return createPortal(
    <div className="camera" role="dialog" aria-modal="true" aria-label={title}>
      <div className="camera__top">
        <IconButton icon="close" label="Close" inverted onClick={onClose} />
        <p className="camera__title">{title}</p>
        <span className="camera__spacer" />
      </div>
      <div className="camera__ask">
        <p className="camera__ask-title">Add the care label?</p>
        <p className="camera__ask-text">
          Take a photo of the care label and we’ll fill in the material and care for you.
        </p>
        <p className="camera__ask-text">
          You’ll usually find it sewn inside, along a side seam or at the back of the neck.
          On something new, check the tag it came with.
        </p>
      </div>
      <div className="camera__controls">
        <button className="camera__pill camera__pill--ghost" onClick={onClose}>Fill in myself</button>
        <button className="camera__pill" onClick={() => setStep('label')}>Scan care label</button>
      </div>
    </div>,
    document.body,
  )
}

/**
 * The drawing with its yellow fill taken out, leaving just the blue lines.
 * Some drawings are a solid blue shape with yellow on top, so this keeps only
 * the blue pixels rather than editing the SVG.
 */
function useOutline(src?: string) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!src) return
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      const scale = 800 / Math.max(img.naturalWidth, img.naturalHeight)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.naturalWidth * scale)
      canvas.height = Math.round(img.naturalHeight * scale)
      const g = canvas.getContext('2d')!
      g.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = g.getImageData(0, 0, canvas.width, canvas.height)
      const px = data.data
      for (let i = 0; i < px.length; i += 4) {
        // How blue the pixel is: the ink (#2023A5) scores ~131, the yellow below zero.
        const blueness = px[i + 2] - (px[i] + px[i + 1]) / 2
        px[i + 3] = Math.round(px[i + 3] * Math.max(0, Math.min(1, blueness / 120)))
        px[i] = 0x20; px[i + 1] = 0x23; px[i + 2] = 0xa5
      }
      g.putImageData(data, 0, 0)
      setUrl(canvas.toDataURL('image/png'))
    }
    img.src = src
    return () => { cancelled = true }
  }, [src])
  return src ? url : null
}
