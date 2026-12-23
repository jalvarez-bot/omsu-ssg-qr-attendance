import { useMemo, useState } from 'react'
import JSZip from 'jszip'
import { Download, PackageOpen, RefreshCw } from 'lucide-react'
import { QrImage } from '../components/QrImage'
import { useToast } from '../components/Toast'
import { Button, Card, ConfirmDialog, EmptyState, Modal, PageHeader, SearchBar, Select } from '../components/ui'
import { useStore } from '../store/AppStore'
import type { Student } from '../types'
import { downloadBlob, ordinal, sectionLabel, slug } from '../utils/format'
import { buildQrCardPng, payloadFor } from '../utils/qr'

export function QrCodes() {
  const { students, regenerateQr } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [year, setYear] = useState('')
  const [section, setSection] = useState('')
  const [view, setView] = useState<Student | null>(null)
  const [regen, setRegen] = useState<Student | null>(null)
  const [zipping, setZipping] = useState(false)

  const sections = useMemo(() => [...new Set(students.map((s) => s.section))].sort(), [students])
  const list = students.filter((s) =>
    (!year || s.year === Number(year)) && (!section || s.section === section) &&
    (!q || s.fullName.toLowerCase().includes(q.toLowerCase()) || s.id.toLowerCase().includes(q.toLowerCase())))

  const one = async (s: Student) => {
    downloadBlob(await buildQrCardPng(s), `${s.id}_${slug(s.fullName)}.png`)
    toast('success', `QR code for ${s.fullName} downloaded.`)
  }
  const all = async () => {
    setZipping(true)
    const zip = new JSZip()
    for (const s of list) zip.folder(`Section_${slug(s.section)}`)!.file(`${s.id}_${slug(s.fullName)}.png`, await buildQrCardPng(s))
    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'ssg-qr-codes.zip')
    setZipping(false)
    toast('success', `${list.length} QR codes downloaded as ZIP, organized by section.`)
  }

  return (
    <>
      <PageHeader title="Generate QR Codes" crumb="QR Codes" description="Generate, view, download and regenerate student QR codes. Payloads are mock values for this prototype." />
      <Card className="mb-6">
        <div className="grid gap-3 md:grid-cols-[1fr_10rem_10rem_auto]">
          <SearchBar value={q} onChange={setQ} placeholder="Search by name or student ID" />
          <Select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year level"><option value="">All years</option>{[1, 2, 3, 4].map((y) => <option key={y} value={y}>{ordinal(y)} Year</option>)}</Select>
          <Select value={section} onChange={(e) => setSection(e.target.value)} aria-label="Section"><option value="">All sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</Select>
          <Button loading={zipping} disabled={!list.length} onClick={all} icon={<PackageOpen className="size-4" />}>Download All ({list.length})</Button>
        </div>
      </Card>
      {!list.length ? <EmptyState title="No students match" message="Try a different search or clear the filters." action={<Button variant="outline" onClick={() => { setQ(''); setYear(''); setSection('') }}>Clear filters</Button>} /> : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <div key={s.id} className="rounded-2xl border-2 border-ink-700 bg-ink-800 p-4">
              <button onClick={() => setView(s)} aria-label={`View QR for ${s.fullName}`} className="mx-auto block rounded-xl bg-white p-2">
                <QrImage payload={payloadFor(s)} size={240} className="size-44" />
              </button>
              <p className="mt-3 truncate font-display text-lg font-bold text-white">{s.fullName}</p>
              <p className="text-sm text-gold-400">{s.id}</p>
              <p className="text-xs text-mute">{s.course} · {sectionLabel(s) === s.section ? s.section : `Section ${s.section}`}{s.qrVersion > 1 && ` · v${s.qrVersion}`}</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" className="flex-1" icon={<Download className="size-4" />} onClick={() => one(s)}>PNG</Button>
                <Button size="sm" variant="outline" icon={<RefreshCw className="size-4" />} onClick={() => setRegen(s)} aria-label={`Regenerate QR for ${s.fullName}`}>Regenerate</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title="Student QR Code" footer={view && <Button icon={<Download className="size-4" />} onClick={() => one(view)}>Download PNG</Button>}>
        {view && <div className="text-center"><QrImage payload={payloadFor(view)} size={480} className="mx-auto size-72 rounded-xl bg-white p-2" /><p className="mt-3 font-display text-xl font-bold">{view.fullName}</p><p className="text-sm text-mute">{view.id} · {sectionLabel(view)}</p></div>}
      </Modal>
      <ConfirmDialog open={!!regen} danger title="Regenerate QR code?" confirmLabel="Regenerate" onCancel={() => setRegen(null)}
        message={<>A new QR code will be issued for {regen?.fullName}. The previous printed or downloaded QR code will stop working and be reported as invalid when scanned.</>}
        onConfirm={() => { regenerateQr(regen!.id); toast('success', `New QR code issued for ${regen!.fullName}.`); setRegen(null) }} />
    </>
  )
}
