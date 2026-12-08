import tagHole from '../assets/icons/tag-hole.svg'
import { fit, type Illustration } from '../wardrobe/categories'
import './BigTag.css'

const ART_BOX = 244

/** The 358 × 412 enlarged tag: hole, large picture, Edit / Details. */
export default function BigTag({ label, illustration, photoUrl, transitionName, onEdit, onDetails }: {
  label: string
  illustration?: Illustration | null
  photoUrl?: string
  transitionName: string
  onEdit?: () => void
  onDetails?: () => void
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
        <button className="tag-button" onClick={onEdit}>Edit</button>
        <button className="tag-button tag-button--primary" onClick={onDetails}>Details</button>
      </div>
    </section>
  )
}
