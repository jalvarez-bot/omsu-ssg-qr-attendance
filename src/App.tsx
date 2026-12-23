import { lazy, Suspense } from 'react'
import { Spinner } from './components/ui'
import { ToastProvider } from './components/Toast'
import { portals } from './data/portals'
import { useRoute } from './hooks/useRoute'
import { AppLayout } from './layouts/AppLayout'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { AppStoreProvider, useStore } from './store/AppStore'

// Heavy pages are loaded on demand so scanner phones don't download charts, Excel and ZIP libraries.
const AddStudent = lazy(() => import('./pages/AddStudent').then((m) => ({ default: m.AddStudent })))
const CreateAccount = lazy(() => import('./pages/CreateAccount').then((m) => ({ default: m.CreateAccount })))
const Export = lazy(() => import('./pages/Export').then((m) => ({ default: m.Export })))
const LiveDashboard = lazy(() => import('./pages/LiveDashboard').then((m) => ({ default: m.LiveDashboard })))
const QrCodes = lazy(() => import('./pages/QrCodes').then((m) => ({ default: m.QrCodes })))
const Scan = lazy(() => import('./pages/Scan').then((m) => ({ default: m.Scan })))
const UploadCsv = lazy(() => import('./pages/UploadCsv').then((m) => ({ default: m.UploadCsv })))

function Shell() {
  const { user } = useStore()
  const [route, go] = useRoute()
  if (!user) return <Login />
  // Prototype-only guard; the backend must enforce real authorization.
  const allowed = route === 'home' || portals.find((p) => p.id === route)?.roles.includes(user.role)
  const r = allowed ? route : 'home'
  return (
    <AppLayout route={r} go={go}>
      <Suspense fallback={<Spinner />}>
      {r === 'home' && <Home go={go} />}
      {r === 'add-student' && <AddStudent />}
      {r === 'upload-csv' && <UploadCsv />}
      {r === 'qr-codes' && <QrCodes />}
      {r === 'create-account' && <CreateAccount />}
      {r === 'check-in' && <Scan mode="in" />}
      {r === 'check-out' && <Scan mode="out" />}
      {r === 'live' && <LiveDashboard />}
      {r === 'export' && <Export />}
      </Suspense>
    </AppLayout>
  )
}

export default function App() {
  return (
    <AppStoreProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </AppStoreProvider>
  )
}
