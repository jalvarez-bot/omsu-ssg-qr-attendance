import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { RouteId } from '../data/portals'
import { useStore } from '../store/AppStore'

// Single-column layout that mirrors the reference: content centered, Logout below.
export function AppLayout({ route, go, children }: { route: RouteId; go: (r: RouteId) => void; children: ReactNode }) {
  const { user, logout } = useStore()
  if (!user) return null
  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-8 sm:py-12">
      <main className="w-full max-w-5xl flex-1">
        {route !== 'home' && (
          <button onClick={() => go('home')} className="mb-6 inline-flex items-center gap-2 rounded-xl border-2 border-slate-200/90 px-4 py-2 text-sm font-bold text-gold-400 transition hover:border-gold-400 hover:bg-ink-800">
            <ArrowLeft className="size-4" />Back to Menu
          </button>
        )}
        {children}
      </main>
      <button onClick={logout} className="mt-10 rounded-xl bg-logout px-6 py-2.5 text-sm font-bold text-white hover:bg-pink-400">
        Logout
      </button>
    </div>
  )
}
