import { useMemo, useState } from 'react'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, DataTable, Field, PageHeader, Select } from '../components/ui'
import { events } from '../data/mock'
import { buildRows, type AttRow, type AttStatus } from '../services/attendance'
import { useStore } from '../store/AppStore'
import { downloadBlob, fmtDate, fmtTime, ordinal, sectionLabel, slug } from '../utils/format'

const statusUi: Record<AttStatus, { label: string; tone: 'green' | 'yellow' | 'red' }> = {
  present: { label: 'Present', tone: 'green' },
  incomplete: { label: 'No Check-Out', tone: 'yellow' },
  absent: { label: 'Absent', tone: 'red' },
}

export function Export() {
  const { students, records } = useStore()
  const toast = useToast()
  const [eventId, setEventId] = useState(events[0].id)
  const [year, setYear] = useState('')
  const [section, setSection] = useState('')
  const [status, setStatus] = useState('all')
  const event = events.find((e) => e.id === eventId)!
  const sections = useMemo(() => [...new Set(students.map((s) => s.section))].sort(), [students])

  const rows = buildRows(eventId, students, records).filter((r) =>
    (!year || r.student.year === Number(year)) && (!section || r.student.section === section) &&
    (status === 'all' || (status === 'present' && r.status === 'present') || (status === 'absent' && r.status === 'absent') || (status === 'incomplete' && r.status === 'incomplete')))

  const flat = (r: AttRow) => ({
    'Student ID': r.student.id, 'Full Name': r.student.fullName, Section: sectionLabel(r.student),
    'Time In': fmtTime(r.record?.timeIn), 'Time Out': fmtTime(r.record?.timeOut), Status: statusUi[r.status].label, 'Verified By': r.record?.inBy ?? '',
  })
  const base = `attendance_${slug(event.name)}`
  const csv = () => { downloadBlob(new Blob([Papa.unparse(rows.map(flat))], { type: 'text/csv' }), `${base}.csv`); toast('success', `CSV exported (${rows.length} rows).`) }
  const xlsx = () => {
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(flat)), 'Attendance')
    XLSX.writeFile(wb, `${base}.xlsx`)
    toast('success', `Excel file exported (${rows.length} rows).`)
  }

  return (
    <>
      <PageHeader title="Export Attendance" crumb="Export" description="Generate attendance reports for official submission. Filters apply to both the preview and the downloaded file." />
      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Event / Date"><Select value={eventId} onChange={(e) => setEventId(e.target.value)}>{events.map((e) => <option key={e.id} value={e.id}>{e.name} — {fmtDate(e.date)}</option>)}</Select></Field>
          <Field label="Year Level"><Select value={year} onChange={(e) => setYear(e.target.value)}><option value="">All years</option>{[1, 2, 3, 4].map((y) => <option key={y} value={y}>{ordinal(y)} Year</option>)}</Select></Field>
          <Field label="Section"><Select value={section} onChange={(e) => setSection(e.target.value)}><option value="">All sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Attendance Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All</option><option value="present">Present Only</option><option value="absent">Absent Only</option><option value="incomplete">Incomplete / No Check-Out</option>
            </Select>
          </Field>
        </div>
      </Card>
      <Card title="Report Preview" action={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={!rows.length} icon={<FileText className="size-4" />} onClick={csv}>Download CSV</Button>
          <Button size="sm" disabled={!rows.length} icon={<FileSpreadsheet className="size-4" />} onClick={xlsx}>Download Excel (.xlsx)</Button>
        </div>}>
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-ink-950 p-3">
          <Logo size={44} />
          <div><p className="font-display font-bold text-gold-400">OMSU Supreme Student Government · San Jose Campus</p><p className="text-xs text-mute">{event.name} · {fmtDate(event.date)} · {rows.length} record{rows.length === 1 ? '' : 's'}</p></div>
        </div>
        <DataTable<AttRow> rows={rows} rowKey={(r) => r.student.id}
          columns={[
            { header: 'Student ID', cell: (r) => r.student.id },
            { header: 'Full Name', cell: (r) => <span className="font-semibold text-white">{r.student.fullName}</span> },
            { header: 'Section', cell: (r) => sectionLabel(r.student) },
            { header: 'Time In', cell: (r) => fmtTime(r.record?.timeIn) },
            { header: 'Time Out', cell: (r) => fmtTime(r.record?.timeOut) },
            { header: 'Status', cell: (r) => <Badge tone={statusUi[r.status].tone}>{statusUi[r.status].label}</Badge> },
            { header: 'Verified By', cell: (r) => <span className="text-mute">{r.record?.inBy ?? ''}</span> },
          ]} />
      </Card>
    </>
  )
}
