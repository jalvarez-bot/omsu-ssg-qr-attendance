import { useState, type FormEvent } from 'react'
import { UserRoundPlus } from 'lucide-react'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, ConfirmDialog, DataTable, Field, Input, PageHeader, Select } from '../components/ui'
import { useStore } from '../store/AppStore'
import type { Account, Role } from '../types'
import { fmtDate } from '../utils/format'

const empty = { fullName: '', username: '', password: '', confirm: '', role: 'SCANNER' as Role }

export function CreateAccount() {
  const { accounts, createAccount, setAccountActive, user } = useStore()
  const toast = useToast()
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [target, setTarget] = useState<Account | null>(null)
  const set = (k: keyof typeof empty, v: string) => { setF({ ...f, [k]: v }); setErrors({ ...errors, [k]: '' }) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!f.fullName.trim()) er.fullName = 'Full name / officer label is required.'
    if (!/^[a-z0-9_.]{3,}$/i.test(f.username)) er.username = 'At least 3 letters, numbers, dots or underscores.'
    if (f.password.length < 8) er.password = 'Use at least 8 characters.'
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match.'
    if (Object.keys(er).length) return setErrors(er)
    const r = createAccount({ fullName: f.fullName.trim(), username: f.username.trim(), password: f.password, role: f.role })
    if (!r.ok) { setErrors({ username: r.error! }); toast('error', r.error!); return }
    toast('success', `Account "${f.username}" created as ${f.role}.`)
    setF(empty)
  }

  return (
    <>
      <PageHeader title="Create Account" crumb="Create Account" description="Create accounts for student leaders and authorized event personnel." />
      <Card title="New Account" className="mb-6">
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name / Officer Label" error={errors.fullName}><Input value={f.fullName} onChange={(e) => set('fullName', e.target.value)} invalid={!!errors.fullName} placeholder="Officer Nash" /></Field>
          <Field label="Username" error={errors.username}><Input value={f.username} onChange={(e) => set('username', e.target.value)} invalid={!!errors.username} autoComplete="off" placeholder="nash" /></Field>
          <Field label="Password" error={errors.password}><Input type="password" value={f.password} onChange={(e) => set('password', e.target.value)} invalid={!!errors.password} autoComplete="new-password" /></Field>
          <Field label="Confirm Password" error={errors.confirm}><Input type="password" value={f.confirm} onChange={(e) => set('confirm', e.target.value)} invalid={!!errors.confirm} autoComplete="new-password" /></Field>
          <Field label="Role" hint={f.role === 'SCANNER' ? 'Scanners can only use Check-In and Check-Out.' : 'Admins can access all portals.'}>
            <Select value={f.role} onChange={(e) => set('role', e.target.value)}><option value="SCANNER">SCANNER</option><option value="ADMIN">ADMIN</option></Select>
          </Field>
          <div className="flex items-start sm:items-center sm:pt-5"><Button type="submit" icon={<UserRoundPlus className="size-4" />}>Create Account</Button></div>
        </form>
      </Card>
      <Card title="Active Accounts">
        <DataTable<Account> rows={accounts} rowKey={(a) => a.id}
          columns={[
            { header: 'Full Name', cell: (a) => <span className="font-semibold text-white">{a.fullName}</span> },
            { header: 'Username', cell: (a) => <span className="text-mute">@{a.username}</span> },
            { header: 'Role', cell: (a) => <Badge tone={a.role === 'ADMIN' ? 'gold' : 'blue'}>{a.role}</Badge> },
            { header: 'Status', cell: (a) => <Badge tone={a.active ? 'green' : 'neutral'}>{a.active ? 'Active' : 'Deactivated'}</Badge> },
            { header: 'Created', cell: (a) => fmtDate(a.createdAt) },
            { header: 'Actions', cell: (a) => a.active
              ? <Button size="sm" variant="ghost" disabled={a.id === user?.id} title={a.id === user?.id ? 'You cannot deactivate your own account' : undefined} onClick={() => setTarget(a)}>Deactivate</Button>
              : <Button size="sm" variant="ghost" onClick={() => { setAccountActive(a.id, true); toast('success', `${a.fullName} reactivated.`) }}>Reactivate</Button> },
          ]} />
      </Card>
      <ConfirmDialog open={!!target} danger title="Deactivate account?" confirmLabel="Deactivate"
        message={<>{target?.fullName} (@{target?.username}) will no longer be able to sign in. You can reactivate the account later.</>}
        onCancel={() => setTarget(null)}
        onConfirm={() => { setAccountActive(target!.id, false); toast('warning', `${target!.fullName} deactivated.`); setTarget(null) }} />
    </>
  )
}
