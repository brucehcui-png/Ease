import { useRouter } from './router'
import CategoryDetail from './screens/CategoryDetail'
import Home from './screens/Home'
import Pieces from './screens/Pieces'
import Wardrobe from './screens/Wardrobe'
import { useCategories } from './wardrobe/categories'

export default function App() {
  const { route, navigate, back } = useRouter()
  const { categories, addCategory } = useCategories()

  const openCategory = (id: string, opts?: { replace?: boolean }) =>
    navigate({ name: 'category', id }, opts)
  const openPieces = (id: string, opts?: { replace?: boolean }) =>
    navigate({ name: 'pieces', id }, opts)

  switch (route.name) {
    case 'wardrobe':
      return (
        <Wardrobe categories={categories} onAddCategory={addCategory}
          onOpenCategory={openCategory} onBack={() => back({ name: 'home' })} />
      )
    case 'category':
    case 'pieces': {
      const category = categories.find(c => c.id === route.id)
      if (!category) {
        // Unknown or deleted category: fall back to the wardrobe.
        queueMicrotask(() => navigate({ name: 'wardrobe' }, { replace: true }))
        return null
      }
      return route.name === 'category' ? (
        <CategoryDetail category={category} categories={categories} onAddCategory={addCategory}
          onOpenCategory={openCategory} onOpenDetails={() => openPieces(category.id)}
          onBack={() => back({ name: 'wardrobe' })} />
      ) : (
        <Pieces key={category.id} category={category} categories={categories} onAddCategory={addCategory}
          onOpenPieces={openPieces} onBack={() => back({ name: 'category', id: category.id })} />
      )
    }
    default:
      return <Home onViewAll={() => navigate({ name: 'wardrobe' })} />
  }
}
