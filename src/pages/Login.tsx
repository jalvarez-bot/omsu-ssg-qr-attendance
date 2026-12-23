import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { Logo } from '../components/Logo'
import { Button, ErrorState, Field, Input } from '../components/ui'
import { useStore } from '../store/AppStore'

export function Login() {
  const { login } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (!username.trim() || !password) return
    setLoading(true)
    const r = await login(username, password)
    setLoading(false)
    if (!r.ok) setError(r.error ?? 'Unable to sign in.')
  }
  const fill = (u: string, p: string) => { setUsername(u); setPassword(p); setError('') }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Logo size={140} className="mx-auto" />
          <h1 className="mt-5 text-4xl font-extrabold tracking-wide text-gold-400">OMSU SSG QR Attendance</h1>
          <p className="mt-1 text-sm text-mute">Supreme Student Government · San Jose Campus</p>
        </div>
        <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border-2 border-ink-600 bg-ink-800 p-6">
          {error && <ErrorState message={error} />}
          <Field label="Username" error={touched && !username.trim() ? 'Username is required.' : undefined}>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder="Enter your username" invalid={touched && !username.trim()} />
          </Field>
          <Field label="Password" error={touched && !password ? 'Password is required.' : undefined}>
            <div className="relative">
              <Input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Enter your password" invalid={touched && !password} className="pr-11" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-mute hover:text-white">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Button type="submit" size="lg" loading={loading} icon={<LogIn className="size-4" />} className="w-full">{loading ? 'Signing in…' : 'Login'}</Button>
        </form>
        {import.meta.env.DEV && (
        <div className="mt-5 rounded-xl border-2 border-dashed border-ink-600 p-4 text-xs text-mute">
          <p className="mb-2 font-bold uppercase tracking-wider">Prototype demo accounts</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" onClick={() => fill('admin', 'admin123')}>Use ADMIN</Button>
            <Button size="sm" variant="outline" type="button" onClick={() => fill('nash', 'scan123')}>Use SCANNER</Button>
          </div>
          <p className="mt-2">Mock authentication only. No real credentials are stored.</p>
        </div>
        )}
      </div>
    </div>
  )
}
