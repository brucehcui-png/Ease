import { useOpenSearch, useQuickNav } from '../router'
import IconButton from './IconButton'

/**
 * Header on wardrobe screens: [weather][filter]  TITLE  [wardrobe][search]
 * No back arrow: the hanger returns to My Wardrobe, the weather icon to today's weather.
 */
export default function WardrobeHeader({ title, filterOpen, onToggleFilter, onWardrobe }: {
  title: string
  filterOpen: boolean
  onToggleFilter: () => void
  /** Overrides the wardrobe button, e.g. on My Wardrobe itself where it just closes the filter. */
  onWardrobe?: () => void
}) {
  const openSearch = useOpenSearch()
  const nav = useQuickNav()
  return (
    <header className="screen-header screen-header--wide">
      <div className="screen-header__start">
        <IconButton icon="weather" label="Today’s weather" onClick={nav.home} />
        <IconButton icon="filter" label="Filter by category" toggle active={filterOpen}
          aria-expanded={filterOpen} aria-controls="category-filter" onClick={onToggleFilter} />
      </div>
      <h1 className="screen-header__title">{title}</h1>
      <div className="screen-header__end">
        <IconButton icon="wardrobe" label="My wardrobe" onClick={onWardrobe ?? nav.wardrobe} />
        <IconButton icon="search" label="Search wardrobe" onClick={openSearch} />
      </div>
    </header>
  )
}
