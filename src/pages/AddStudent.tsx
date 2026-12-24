import { useState, type FormEvent } from 'react'
import { QrCode, UserPlus } from 'lucide-react'
import { QrImage } from '../components/QrImage'
import { useToast } from '../components/Toast'
import { Button, Card, Field, Input, Modal, PageHeader, Select } from '../components/ui'
import { COURSES } from '../data/mock'
import { useStore } from '../store/AppStore'
import type { Student } from '../types'
import { ordinal, sectionLabel, STUDENT_ID_EXAMPLE, STUDENT_ID_FORMAT, STUDENT_ID_RE } from '../utils/format'
import { payloadFor } from '../utils/qr'

const empty = { id: '', fullName: '', course: '', year: '', section: '' }

export function AddStudent() {
  const { addStudent, students } = useStore()
  const toast = useToast()
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<Student | null>(null)
  const [viewQr, setViewQr] = useState(false)
  const set = (k: keyof typeof empty, v: string) => { setF({ ...f, [k]: v }); setErrors({ ...errors, [k]: '' }) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!f.id.trim()) er.id = 'Student ID is required.'
    else if (!STUDENT_ID_RE.test(f.id.trim())) er.id = `Use the school ID format ${STUDENT_ID_FORMAT} (e.g. ${STUDENT_ID_EXAMPLE}).`
    if (f.fullName.trim().length < 3) er.fullName = 'Enter the student’s full name.'
    if (!f.course) er.course = 'Select a course/program.'
    if (!f.year) er.year = 'Select a year level.'
    if (!f.section.trim()) er.section = 'Section is required.'
    if (Object.keys(er).length) return setErrors(er)
    const r = addStudent({ id: f.id.trim(), fullName: f.fullName.trim(), course: f.course, year: Number(f.year), section: f.section.trim().toUpperCase() })
    if (!r.ok) { setErrors({ id: r.error! }); toast('error', r.error!); return }
    setSaved(r.student!)
    setF(empty)
    toast('success', `${r.student!.fullName} was registered.`)
  }

  return (
    <>
      <PageHeader title="Add Student" crumb="Add Student" description="Manually register students who are missing from the initial master list." />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card title="Student Registration">
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Student ID" error={errors.id} hint={`e.g. ${STUDENT_ID_EXAMPLE}`}><Input value={f.id} onChange={(e) => set('id', e.target.value)} invalid={!!errors.id} placeholder={STUDENT_ID_EXAMPLE} /></Field>
            <Field label="Full Name" error={errors.fullName}><Input value={f.fullName} onChange={(e) => set('fullName', e.target.value)} invalid={!!errors.fullName} placeholder="Juan Dela Cruz" /></Field>
            <Field label="Course / Program" error={errors.course}>
              <Select value={f.course} onChange={(e) => set('course', e.target.value)} invalid={!!errors.course}><option value="">Select course</option>{COURSES.map((c) => <option key={c}>{c}</option>)}</Select>
            </Field>
            <Field label="Year Level" error={errors.year}>
              <Select value={f.year} onChange={(e) => set('year', e.target.value)} invalid={!!errors.year}><option value="">Select year</option>{[1, 2, 3, 4].map((y) => <option key={y} value={y}>{ordinal(y)} Year</option>)}</Select>
            </Field>
            <Field label="Section" error={errors.section}><Input value={f.section} onChange={(e) => set('section', e.target.value)} invalid={!!errors.section} placeholder="e.g. 3A" maxLength={6} /></Field>
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button type="submit" icon={<UserPlus className="size-4" />}>Save Student</Button>
              <Button type="button" variant="ghost" onClick={() => { setF(empty); setErrors({}) }}>Clear</Button>
            </div>
          </form>
          {saved && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-emerald-400/50 bg-emerald-500/10 p-4">
              <div><p className="font-bold text-emerald-300">Registered successfully</p><p className="text-sm text-slate-300">{saved.fullName} · {saved.id} · {sectionLabel(saved)}</p></div>
              <Button variant="success" size="sm" icon={<QrCode className="size-4" />} onClick={() => setViewQr(true)}>View QR Code</Button>
            </div>
          )}
        </Card>
        <Card title="Master List">
          <p className="font-display text-4xl font-extrabold text-gold-400">{students.length}</p>
          <p className="text-sm text-mute">students registered. New registrations appear immediately in QR generation, scanning, and reports.</p>
        </Card>
      </div>
      <Modal open={viewQr && !!saved} onClose={() => setViewQr(false)} title="Student QR Code">
        {saved && (
          <div className="text-center">
            <QrImage payload={payloadFor(saved)} size={360} className="mx-auto size-64 rounded-xl bg-white p-2" />
            <p className="mt-3 font-display text-xl font-bold text-white">{saved.fullName}</p>
            <p className="text-sm text-mute">{saved.id} · {sectionLabel(saved)}</p>
          </div>
        )}
      </Modal>
    </>
  )
}
