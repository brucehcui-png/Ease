import tagHole from '../assets/icons/tag-hole.svg'
import { fit, type Illustration } from '../wardrobe/categories'
import './BigTag.css'

const ART_BOX = 244

/** The two buttons per kind of tag: grey, then blue. */
const BUTTONS = {
  category: ['Edit', 'Details'],
  piece: ['Delete', 'Details'],
  donated: ['Delete', 'Bring back'],
} as const

/**
 * The 358 × 412 enlarged tag: hole, large picture, and two buttons —
 * Edit / Details on a category, Delete / Details on a piece,
 * Delete / Bring back on a donated piece.
 */
export default function BigTag({ kind, label, illustration, photoUrl, transitionName, onSecondary, onPrimary }: {
  kind: keyof typeof BUTTONS
  label: string
  illustration?: Illustration | null
  photoUrl?: string
  transitionName: string
  /** The grey button: Edit (category) or Delete (piece). */
  onSecondary?: () => void
  /** The blue button: Details, or Bring back on a donated piece. */
  onPrimary?: () => void
}) {
  const size = illustration && fit(illustration, ART_BOX, ART_BOX)
  return (
    <section className="big-tag" style={{ viewTransitionName: transitionName }} aria-label={label}>
      <img src={tagHole} width={25} height={25} alt="" />
      <div className="big-tag__art">
        {photoUrl
          ? <img className="big-tag__photo" src={photoUrl} alt="" />
          : illustration && size
            ? <img src={illustration.src} width={size.width} height={size.height} alt="" />
            : <p className="big-tag__name">{label}</p>}
      </div>
      <div className="big-tag__actions">
        <button className="tag-button" onClick={onSecondary}>{BUTTONS[kind][0]}</button>
        <button className="tag-button tag-button--primary" onClick={onPrimary}>{BUTTONS[kind][1]}</button>
      </div>
    </section>
  )
}
