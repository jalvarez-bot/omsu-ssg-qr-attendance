import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DoorOpen, LogIn, LogOut, Pause, Play, Users } from 'lucide-react'
import { Badge, Button, Card, DataTable, EmptyState, KpiCard, PageHeader, Select } from '../components/ui'
import { TODAY_EVENT_ID, events } from '../data/mock'
import { buildRows } from '../services/attendance'
import { useStore } from '../store/AppStore'
import { fmtDate, fmtTime, ordinal, sectionLabel } from '../utils/format'

interface Feed { at: string; name: string; id: string; section: string; action: 'IN' | 'OUT'; by: string }
const tip = { contentStyle: { background: '#1b1a23', border: '1px solid #4a4959', borderRadius: 12, color: '#fff' }, cursor: { fill: 'rgba(255,255,255,0.05)' } }
const axis = { stroke: '#a3a1b5', fontSize: 12 }

export function LiveDashboard() {
  const { students, records, simulateActivity } = useStore()
  const [eventId, setEventId] = useState(TODAY_EVENT_ID)
  const [live, setLive] = useState(false)
  const isToday = eventId === TODAY_EVENT_ID

  useEffect(() => {
    if (!live || !isToday) return
    const t = setInterval(simulateActivity, 3500)
    return () => clearInterval(t)
  }, [live, isToday, simulateActivity])

  const rows = buildRows(eventId, students, records)
  const present = rows.filter((r) => r.record)
  const inside = present.filter((r) => !r.record!.timeOut).length
  const out = present.length - inside

  const group = (key: (s: (typeof rows)[number]['student']) => string, label: (k: string) => string) => {
    const m = new Map<string, { total: number; att: number }>()
    rows.forEach((r) => {
      const k = key(r.student)
      const v = m.get(k) ?? { total: 0, att: 0 }
      v.total++
      if (r.record) v.att++
      m.set(k, v)
    })
    return [...m.entries()].sort().map(([k, v]) => ({ name: label(k), Registered: v.total, Attended: v.att, pct: Math.round((v.att / v.total) * 100) }))
  }
  const byYear = group((s) => String(s.year), (k) => `${ordinal(Number(k))} Year`)
  const bySection = group((s) => s.section, (k) => k)

  const feed = useMemo<Feed[]>(() => {
    const f: Feed[] = []
    rows.forEach(({ student: s, record: r }) => {
      if (!r) return
      const b = { name: s.fullName, id: s.id, section: sectionLabel(s) }
      f.push({ ...b, at: r.timeIn, action: 'IN', by: r.inBy })
      if (r.timeOut) f.push({ ...b, at: r.timeOut, action: 'OUT', by: r.outBy ?? '' })
    })
    return f.sort((a, b) => +new Date(b.at) - +new Date(a.at))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, records, students])

  const activity = useMemo(() => {
    const m = new Map<number, { hour: number; In: number; Out: number }>()
    feed.forEach((f) => {
      const h = new Date(f.at).getHours()
      const v = m.get(h) ?? { hour: h, In: 0, Out: 0 }
      f.action === 'IN' ? v.In++ : v.Out++
      m.set(h, v)
    })
    return [...m.values()].sort((a, b) => a.hour - b.hour).map((v) => ({ ...v, label: new Date(2000, 0, 1, v.hour).toLocaleTimeString('en-US', { hour: 'numeric' }) }))
  }, [feed])

  return (
    <>
      <PageHeader title="Live Dashboard" crumb="Live Dashboard" description="Monitor attendance in real time. Figures update as students are scanned in or out." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Select value={eventId} onChange={(e) => { setEventId(e.target.value); setLive(false) }} className="w-auto min-w-64" aria-label="Event">
          {events.map((e) => <option key={e.id} value={e.id}>{e.name} — {fmtDate(e.date)}</option>)}
        </Select>
        {import.meta.env.DEV && <Button variant={live ? 'danger' : 'outline'} disabled={!isToday} onClick={() => setLive(!live)} icon={live ? <Pause className="size-4" /> : <Play className="size-4" />}>
          {live ? 'Stop live simulation' : 'Simulate live scans'}
        </Button>}
        {live && <Badge tone="green">● LIVE (simulated)</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Registered" value={students.length} icon={<Users className="size-5" />} hint="Students in master list" />
        <KpiCard label="Total Checked In" value={present.length} tone="green" icon={<LogIn className="size-5" />} hint={`${Math.round((present.length / Math.max(1, students.length)) * 100)}% attendance`} />
        <KpiCard label="Currently Inside" value={inside} tone="blue" icon={<DoorOpen className="size-5" />} hint="Checked in, not yet out" />
        <KpiCard label="Total Checked Out" value={out} tone="orange" icon={<LogOut className="size-5" />} hint="Completed attendance" />
      </div>

      {present.length === 0 ? (
        <div className="mt-6"><EmptyState title="No attendance activity yet" message="Charts and the activity feed will fill in once students are scanned for this event." /></div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card title="Attendance by Year Level">
              <div className="h-64"><ResponsiveContainer><BarChart data={byYear}><CartesianGrid stroke="#383746" vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend /><Bar dataKey="Registered" fill="#4a4959" radius={[6, 6, 0, 0]} /><Bar dataKey="Attended" fill="#f7c85c" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
            </Card>
            <Card title="Attendance by Section (%)">
              <div className="h-64"><ResponsiveContainer><BarChart data={bySection}><CartesianGrid stroke="#383746" vertical={false} /><XAxis dataKey="name" {...axis} /><YAxis {...axis} domain={[0, 100]} unit="%" /><Tooltip {...tip} formatter={(v) => `${v}%`} /><Legend /><Bar dataKey="pct" name="Attendance %" fill="#2a6fc0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
            </Card>
          </div>
          <Card className="mt-6" title="Check-In and Check-Out Activity by Hour">
            <div className="h-64"><ResponsiveContainer><LineChart data={activity}><CartesianGrid stroke="#383746" vertical={false} /><XAxis dataKey="label" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend /><Line type="monotone" dataKey="In" name="Check-ins" stroke="#34d399" strokeWidth={3} dot={{ r: 3 }} /><Line type="monotone" dataKey="Out" name="Check-outs" stroke="#fb923c" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div>
          </Card>
          <Card className="mt-6" title="Attendance Breakdown">
            <DataTable rows={[...byYear.map((r) => ({ ...r, group: 'Year Level' })), ...bySection.map((r) => ({ ...r, group: 'Section' }))]} rowKey={(r) => r.group + r.name}
              columns={[
                { header: 'Group', cell: (r) => <span className="text-mute">{r.group}</span> },
                { header: 'Name', cell: (r) => <span className="font-semibold text-white">{r.name}</span> },
                { header: 'Attended', cell: (r) => `${r.Attended} / ${r.Registered}` },
                { header: 'Attendance %', cell: (r) => (
                  <div className="flex items-center gap-3"><div className="h-2 w-28 overflow-hidden rounded-full bg-ink-600"><div className="h-full bg-gold-400" style={{ width: `${r.pct}%` }} /></div><span className="font-bold text-gold-400">{r.pct}%</span></div>) },
              ]} />
          </Card>
          <Card className="mt-6" title="Live Activity Feed">
            <DataTable<Feed> rows={feed.slice(0, 12)} rowKey={(f) => f.id + f.action + f.at}
              columns={[
                { header: 'Timestamp', cell: (f) => fmtTime(f.at) },
                { header: 'Student Name', cell: (f) => <span className="font-semibold text-white">{f.name}</span> },
                { header: 'Student ID', cell: (f) => f.id },
                { header: 'Section', cell: (f) => f.section },
                { header: 'Action', cell: (f) => <Badge tone={f.action === 'IN' ? 'green' : 'orange'}>{f.action}</Badge> },
                { header: 'Scanned By', cell: (f) => <span className="text-mute">{f.by}</span> },
              ]} />
          </Card>
        </>
      )}
    </>
  )
}
