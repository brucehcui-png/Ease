import tagHole from '../assets/icons/tag-hole-small.svg'
import type { Illustration } from '../wardrobe/categories'
import './Tag.css'

/** A 170 × 196 hanging tag: hole, picture (drawing or photo), label. */
export default function Tag({ label, illustration, photoUrl, transitionName, onClick }: {
  label: string
  illustration?: Illustration | null
  photoUrl?: string
  /** Shared with the matching element on the next screen so it morphs into it. */
  transitionName?: string
  onClick?: () => void
}) {
  const hasArt = Boolean(photoUrl || illustration)
  return (
    <button className="category-tag" style={transitionName ? { viewTransitionName: transitionName } : undefined}
      onClick={onClick}>
      <img className="category-tag__hole" src={tagHole} width={16} height={16} alt="" />
      {hasArt && (
        <span className="category-tag__art">
          {photoUrl
            ? <img className="category-tag__photo" src={photoUrl} alt="" />
            : <img src={illustration!.src} width={illustration!.width} height={illustration!.height} alt="" />}
        </span>
      )}
      <span className={`category-tag__label${hasArt ? '' : ' category-tag__label--solo'}`}>{label}</span>
    </button>
  )
}
