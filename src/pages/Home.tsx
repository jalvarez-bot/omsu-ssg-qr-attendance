import { portals, type RouteId } from '../data/portals'
import { useStore } from '../store/AppStore'
import { Logo } from '../components/Logo'

export function Home({ go }: { go: (r: RouteId) => void }) {
  const { user } = useStore()
  if (!user) return null
  const list = portals.filter((p) => p.roles.includes(user.role))
  return (
    <div className="flex flex-col items-center text-center">
      <Logo size={72} />
      <h1 className="mt-3 text-3xl font-bold text-gold-400 sm:text-5xl">OMSU SSG QR Attendance System</h1>
      <p className="mt-1 text-sm font-semibold text-gold-500">San Jose Campus</p>
      <p className="mt-8 text-sm text-mute">[ Logged in as: {user.role} ({user.username}) ]</p>
      <div className="mt-8 grid w-full max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
        {list.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => go(id)}
            className="flex min-h-28 items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200/90 px-3 py-4 text-center font-display text-base font-bold leading-tight text-gold-400 transition hover:border-gold-400 hover:bg-ink-800 sm:min-h-32">
            <Icon className="size-4 shrink-0" /><span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
