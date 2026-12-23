import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import { cx } from '../utils/format'

type Kind = 'success' | 'error' | 'warning' | 'info'
interface T { id: number; kind: Kind; message: string }
const Ctx = createContext<(kind: Kind, message: string) => void>(() => {})
export const useToast = () => useContext(Ctx)

const style: Record<Kind, [string, typeof Info]> = {
  success: ['border-emerald-400 text-emerald-300', CheckCircle2],
  error: ['border-red-400 text-red-300', AlertCircle],
  warning: ['border-yellow-300 text-yellow-300', TriangleAlert],
  info: ['border-sky-400 text-sky-300', Info],
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([])
  const push = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random()
    setList((l) => [...l, { id, kind, message }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4000)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {list.map((t) => {
          const [c, Icon] = style[t.kind]
          return (
            <div key={t.id} style={{ animation: 'pop .15s ease-out' }} className={cx('flex items-start gap-3 rounded-xl border-2 bg-ink-950 px-4 py-3 text-sm shadow-xl', c)}>
              <Icon className="mt-0.5 size-5 shrink-0" />
              <span className="text-white">{t.message}</span>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}
