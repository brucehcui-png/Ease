import { useOpenSearch, useQuickNav } from '../router'
import IconButton from './IconButton'

/**
 * Header on wardrobe screens: [back][filter][weather]  TITLE  [wardrobe][search]
 * Back returns to the previous screen; weather and wardrobe jump straight there.
 */
export default function WardrobeHeader({ title, filterOpen, onBack, onToggleFilter, onWardrobe, backLabel }: {
  title: string
  filterOpen: boolean
  onBack: () => void
  onToggleFilter: () => void
  /** Overrides the wardrobe button, e.g. on My Wardrobe itself where it just closes the filter. */
  onWardrobe?: () => void
  backLabel: string
}) {
  const openSearch = useOpenSearch()
  const nav = useQuickNav()
  return (
    <header className="screen-header screen-header--triple">
      <div className="screen-header__start">
        <IconButton icon="back" label={backLabel} onClick={onBack} />
        <IconButton icon="filter" label="Filter by category" toggle active={filterOpen}
          aria-expanded={filterOpen} aria-controls="category-filter" onClick={onToggleFilter} />
        <IconButton icon="weather" label="Today’s weather" onClick={nav.home} />
      </div>
      <h1 className="screen-header__title">{title}</h1>
      <div className="screen-header__end">
        <IconButton icon="wardrobe" label="My wardrobe" onClick={onWardrobe ?? nav.wardrobe} />
        <IconButton icon="search" label="Search wardrobe" onClick={openSearch} />
      </div>
    </header>
  )
}
