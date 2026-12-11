import { useCallback, useMemo, useState } from 'react'
import LaunchSplash from './components/LaunchSplash'
import { OpenSearchContext, QuickNavContext, useRouter } from './router'
import CategoryDetail from './screens/CategoryDetail'
import Home from './screens/Home'
import PieceDetail from './screens/PieceDetail'
import Pieces from './screens/Pieces'
import Search from './screens/Search'
import Wardrobe from './screens/Wardrobe'
import { useCategories, currentCategoryId } from './wardrobe/categories'

export default function App() {
  const { route, navigate, back } = useRouter()
  const openSearch = useCallback(() => navigate({ name: 'search' }), [navigate])
  const quickNav = useMemo(() => ({
    home: () => navigate({ name: 'home' }),
    wardrobe: () => navigate({ name: 'wardrobe' }),
  }), [navigate])
  // The logo animation plays over the app each time it opens; the app loads underneath.
  const [splash, setSplash] = useState(true)
  return (
    <OpenSearchContext.Provider value={openSearch}>
      <QuickNavContext.Provider value={quickNav}>
        <Screen route={route} navigate={navigate} back={back} />
        {splash && <LaunchSplash onDone={() => setSplash(false)} />}
      </QuickNavContext.Provider>
    </OpenSearchContext.Provider>
  )
}

function Screen({ route, navigate, back }: ReturnType<typeof useRouter>) {
  const { categories, addCategory, renameCategory, deleteCategory } = useCategories()

  const openCategory = (id: string, opts?: { replace?: boolean }) =>
    navigate({ name: 'category', id }, opts)
  const openPieces = (id: string, opts?: { replace?: boolean }) =>
    navigate({ name: 'pieces', id }, opts)
  const openWardrobe = () => navigate({ name: 'wardrobe' })

  switch (route.name) {
    case 'search':
      return (
        <Search categories={categories} onBack={() => back({ name: 'home' })}
          onOpenCategory={id => navigate({ name: 'category', id })}
          onOpenPiece={(id, pieceId) => navigate({ name: 'piece', id, pieceId })} />
      )
    case 'wardrobe':
      return (
        <Wardrobe categories={categories} onAddCategory={addCategory}
          onOpenCategory={openCategory} />
      )
    case 'category':
    case 'pieces':
    case 'piece': {
      const category = categories.find(c => c.id === currentCategoryId(route.id))
      if (!category) {
        // Unknown or deleted category: fall back to the wardrobe.
        queueMicrotask(() => navigate({ name: 'wardrobe' }, { replace: true }))
        return null
      }
      const openPiece = (pieceId: string, opts?: { replace?: boolean }) =>
        navigate({ name: 'piece', id: category.id, pieceId }, opts)

      if (route.name === 'category') return (
        <CategoryDetail category={category} categories={categories} onAddCategory={addCategory}
          onRenameCategory={renameCategory} onDeleteCategory={deleteCategory}
          onOpenCategory={openCategory} onOpenWardrobe={openWardrobe} onOpenDetails={() => openPieces(category.id)} />
      )
      if (route.name === 'pieces') return (
        <Pieces key={category.id} category={category} categories={categories} onAddCategory={addCategory}
          onOpenPieces={openPieces} onOpenPiece={openPiece} onOpenWardrobe={openWardrobe} />
      )
      return (
        <PieceDetail key={category.id} category={category} pieceId={route.pieceId} categories={categories}
          showDetails={!!route.details}
          onAddCategory={addCategory} onOpenPiece={openPiece} onOpenPieces={openPieces} onOpenWardrobe={openWardrobe}
          onOpenDetails={() => navigate({ name: 'piece', id: category.id, pieceId: route.pieceId, details: true })}
          onCloseDetails={() => back({ name: 'piece', id: category.id, pieceId: route.pieceId })}
          onMissing={() => navigate({ name: 'pieces', id: category.id }, { replace: true })} />
      )
    }
    default:
      return (
        <Home categories={categories} onViewAll={() => navigate({ name: 'wardrobe' })}
          onOpenPiece={(id, pieceId) => navigate({ name: 'piece', id, pieceId })}
          onOpenPieces={openPieces} />
      )
  }
}
