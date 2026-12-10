import { useOpenSearch } from '../router'
import IconButton from './IconButton'

/** Header on wardrobe screens: [back][filter]  TITLE  [search] */
export default function WardrobeHeader({ title, filterOpen, onBack, onToggleFilter, backLabel }: {
  title: string
  filterOpen: boolean
  onBack: () => void
  onToggleFilter: () => void
  backLabel: string
}) {
  const openSearch = useOpenSearch()
  return (
    <header className="screen-header screen-header--wide">
      <div className="screen-header__start">
        <IconButton icon="back" label={backLabel} onClick={onBack} />
        <IconButton icon="filter" label="Filter by category" toggle active={filterOpen}
          aria-expanded={filterOpen} aria-controls="category-filter" onClick={onToggleFilter} />
      </div>
      <h1 className="screen-header__title">{title}</h1>
      <IconButton icon="search" label="Search wardrobe" onClick={openSearch} />
    </header>
  )
}
