import { useRef, useState, type DragEvent } from 'react'
import Papa from 'papaparse'
import { CheckCircle2, Download, FileSpreadsheet, UploadCloud } from 'lucide-react'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, ConfirmDialog, DataTable, ErrorState, PageHeader } from '../components/ui'
import { useStore } from '../store/AppStore'
import { downloadBlob, ordinal, STUDENT_ID_EXAMPLE, STUDENT_ID_FORMAT, STUDENT_ID_RE } from '../utils/format'

const REQUIRED = ['student_id', 'full_name', 'year_level', 'section']
const TEMPLATE = 'student_id,full_name,year_level,section\n25-1-00501,Juan Dela Cruz,1,1A\n24-1-00502,Maria Santos,2,2B\n'
const SAMPLE = 'student_id,full_name,year_level,section\n25-1-00601,Liza Ferrer,1,1A\n24-1-00602,Ben Torres,2,2B\n23-1-00123,Duplicate Existing,3,3A\n22-1-0603,Bad Id Student,4,4A\n23-1-00604,,3,3B\n25-1-00605,Rico Lim,7,1A\n'

interface Row { line: number; id: string; name: string; year: number; section: string; errors: string[] }

const parseYear = (v: string) => {
  const m = v.trim().toLowerCase().match(/^([1-4])(st|nd|rd|th)?$/)
  return m ? Number(m[1]) : NaN
}

export function UploadCsv() {
  const { students, importStudents } = useStore()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [file, setFile] = useState<{ name: string; size: number } | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [summary, setSummary] = useState<{ imported: number; skipped: number } | null>(null)

  const handle = (src: File | string, meta: { name: string; size: number }) => {
    setError(''); setRows([]); setSummary(null); setFile(meta)
    Papa.parse<Record<string, string>>(src as never, {
      header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase(),
      complete: (res) => {
        const missing = REQUIRED.filter((c) => !res.meta.fields?.includes(c))
        if (missing.length) return setError(`Missing required column(s): ${missing.join(', ')}. Download the template for the correct format.`)
        const existing = new Set(students.map((s) => s.id))
        const seen = new Set<string>()
        setRows(res.data.map((r, i) => {
          const id = (r.student_id ?? '').trim(), name = (r.full_name ?? '').trim(), section = (r.section ?? '').trim().toUpperCase()
          const year = parseYear(r.year_level ?? '')
          const errors: string[] = []
          if (!STUDENT_ID_RE.test(id)) errors.push(`Student ID must be ${STUDENT_ID_FORMAT} (e.g. ${STUDENT_ID_EXAMPLE})`)
          else if (existing.has(id)) errors.push('Student ID already exists')
          else if (seen.has(id)) errors.push('Duplicate ID in file')
          if (!name) errors.push('Full name is required')
          if (Number.isNaN(year)) errors.push('Year level must be 1–4')
          if (!section) errors.push('Section is required')
          seen.add(id)
          return { line: i + 2, id, name, year, section, errors }
        }))
      },
      error: (e: Error) => setError(`Could not read file: ${e.message}`),
    })
  }
  const pick = (f?: File) => {
    if (!f) return
    if (!/\.csv$/i.test(f.name)) return setError('Please choose a .csv file.')
    handle(f, { name: f.name, size: f.size })
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]) }

  const valid = rows.filter((r) => !r.errors.length)
  const invalid = rows.length - valid.length
  const doImport = () => {
    const n = importStudents(valid.map((r) => ({ id: r.id, fullName: r.name, course: '—', year: r.year, section: r.section })))
    setSummary({ imported: n, skipped: invalid }); setRows([]); setFile(null); setConfirm(false)
    toast('success', `${n} students imported.`)
  }

  return (
    <>
      <PageHeader title="Upload CSV" crumb="Upload CSV" description="Import large student lists. Records are validated before anything is added to the master list." />
      <Card title="1 · Choose a file" action={<Button size="sm" variant="outline" icon={<Download className="size-4" />} onClick={() => downloadBlob(new Blob([TEMPLATE], { type: 'text/csv' }), 'student_template.csv')}>Download CSV Template</Button>}>
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
          className={`flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${drag ? 'border-gold-400 bg-gold-400/10' : 'border-ink-500'}`}>
          <UploadCloud className="mb-3 size-10 text-gold-400" />
          <p className="font-display text-lg font-bold text-white">Drag and drop your CSV here</p>
          <p className="mb-4 mt-1 text-sm text-mute">Required columns: <code className="text-gold-300">student_id, full_name, year_level, section</code></p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => input.current?.click()}>Browse File</Button>
            {import.meta.env.DEV && <Button variant="ghost" onClick={() => handle(SAMPLE, { name: 'sample_students.csv', size: SAMPLE.length })}>Try sample data</Button>}
          </div>
          <input ref={input} type="file" accept=".csv,text/csv" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        {file && <p className="mt-4 flex items-center gap-2 text-sm text-slate-300"><FileSpreadsheet className="size-4 text-gold-400" />{file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
        {error && <div className="mt-4"><ErrorState message={error} /></div>}
      </Card>

      {rows.length > 0 && (
        <Card className="mt-6" title="2 · Preview & validate" action={<div className="flex gap-2"><Badge tone="green">{valid.length} valid</Badge><Badge tone="red">{invalid} invalid</Badge></div>}>
          <DataTable<Row> rows={rows} rowKey={(r) => String(r.line)} rowClass={(r) => (r.errors.length ? 'bg-red-500/10' : 'bg-emerald-500/5')}
            columns={[
              { header: 'Line', cell: (r) => r.line, className: 'text-mute' },
              { header: 'Student ID', cell: (r) => r.id || '—' },
              { header: 'Full Name', cell: (r) => r.name || '—' },
              { header: 'Year', cell: (r) => (Number.isNaN(r.year) ? '—' : ordinal(r.year)) },
              { header: 'Section', cell: (r) => r.section || '—' },
              { header: 'Validation', cell: (r) => (r.errors.length ? <span className="text-red-300">{r.errors.join('; ')}</span> : <Badge tone="green">Valid</Badge>) },
            ]} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-mute">Invalid rows will be skipped.</p>
            <Button disabled={!valid.length} onClick={() => setConfirm(true)}>Confirm Import ({valid.length})</Button>
          </div>
        </Card>
      )}

      {summary && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-emerald-400/50 bg-emerald-500/10 p-5">
          <CheckCircle2 className="size-6 text-emerald-400" />
          <div><p className="font-display text-lg font-bold text-emerald-300">Import complete</p>
            <p className="text-sm text-slate-300">{summary.imported} students added to the master list · {summary.skipped} rows skipped. They are now available in QR generation and scanning (prototype data, not saved to a database).</p></div>
        </div>
      )}
      <ConfirmDialog open={confirm} title="Import students?" confirmLabel={`Import ${valid.length} students`} onCancel={() => setConfirm(false)} onConfirm={doImport}
        message={`${valid.length} valid records will be added. ${invalid} invalid records will be skipped.`} />
    </>
  )
}
