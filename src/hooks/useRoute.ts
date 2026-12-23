import { useEffect, useState } from 'react'
import { portals, type RouteId } from '../data/portals'

const read = (): RouteId => {
  const h = window.location.hash.replace('#/', '')
  return (h === 'home' || portals.some((p) => p.id === h) ? h : 'home') as RouteId
}
export function useRoute() {
  const [route, setRoute] = useState<RouteId>(read)
  useEffect(() => {
    const f = () => setRoute(read())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return [route, (r: RouteId) => { window.location.hash = `#/${r}` }] as const
}
