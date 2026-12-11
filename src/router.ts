import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/** Screens the app can show. Each has its own URL. */
export type Route =
  | { name: 'home' }
  | { name: 'wardrobe' }
  | { name: 'category'; id: string }
  | { name: 'pieces'; id: string }
  | { name: 'piece'; id: string; pieceId: string; details?: boolean }
  | { name: 'search' }

export function pathFor(route: Route): string {
  switch (route.name) {
    case 'home': return '/'
    case 'search': return '/search'
    case 'wardrobe': return '/wardrobe'
    case 'category': return `/wardrobe/${encodeURIComponent(route.id)}`
    case 'pieces': return `/wardrobe/${encodeURIComponent(route.id)}/pieces`
    case 'piece': return `/wardrobe/${encodeURIComponent(route.id)}/pieces/${encodeURIComponent(route.pieceId)}${route.details ? '/details' : ''}`
  }
}

function routeFromPath(path: string): Route {
  if (/^\/search\/?$/.test(path)) return { name: 'search' }
  // /wardrobe, /wardrobe/:id, /wardrobe/:id/pieces, /wardrobe/:id/pieces/:pieceId[/details]
  const m = path.match(/^\/wardrobe(?:\/([^/]+)(\/pieces(?:\/([^/]+)(\/details)?)?)?)?\/?$/)
  if (!m) return { name: 'home' }
  if (!m[1]) return { name: 'wardrobe' }
  const id = decodeURIComponent(m[1])
  if (m[3]) return { name: 'piece', id, pieceId: decodeURIComponent(m[3]), details: !!m[4] }
  return m[2] ? { name: 'pieces', id } : { name: 'category', id }
}

/**
 * Animate a screen change with the View Transitions API where supported
 * (iOS 18+ Safari, Chrome). Elements sharing a `view-transition-name`
 * morph into each other, e.g. a wardrobe tag growing into the big tag.
 */
function transition(update: () => void) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || reduce) return update()
  document.startViewTransition(() => flushSync(update))
}

/**
 * Tiny history-based router. Real URLs mean the browser/Android back works,
 * and a reload or shared link lands on the same screen.
 */
export function useRouter() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(location.pathname))

  useEffect(() => {
    const onPop = () => transition(() => setRoute(routeFromPath(location.pathname)))
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to: Route, { replace = false } = {}) => {
    transition(() => {
      if (replace) history.replaceState(history.state, '', pathFor(to))
      else history.pushState({ inApp: true }, '', pathFor(to))
      setRoute(to)
      scrollTo(0, 0)
    })
  }, [])

  /** Go back if we got here from inside the app, otherwise go to `fallback`. */
  const back = useCallback((fallback: Route) => {
    if (history.state?.inApp) history.back()
    else navigate(fallback, { replace: true })
  }, [navigate])

  return { route, navigate, back }
}

/**
 * Opens search from any header's magnifying glass without threading a prop
 * through every screen. App provides it; headers call `useOpenSearch()`.
 */
export const OpenSearchContext = createContext<() => void>(() => {})
export const useOpenSearch = () => useContext(OpenSearchContext)

/** Jump straight to today's weather (home) or the whole wardrobe from any wardrobe header. */
export const QuickNavContext = createContext<{ home: () => void; wardrobe: () => void }>({ home: () => {}, wardrobe: () => {} })
export const useQuickNav = () => useContext(QuickNavContext)
