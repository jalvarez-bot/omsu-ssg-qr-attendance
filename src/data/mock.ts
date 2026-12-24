import type { Account, AttendanceRecord, EventInfo, Student } from '../types'

export const COURSES = ['BSIT', 'BSED', 'BSBA', 'BSCS', 'BSHM']

const first = ['Maria', 'Jose', 'Angel', 'Mark', 'Ana', 'Paolo', 'Kristine', 'Miguel', 'Jasmine', 'Carlo', 'Bianca', 'Ronnie', 'Lea', 'Dennis', 'Cheska', 'Joshua', 'Trisha', 'Allan', 'Nicole', 'Kevin']
const last = ['Santos', 'Reyes', 'Garcia', 'Mendoza', 'Ramos', 'Aquino', 'Bautista', 'Navarro', 'Castillo', 'Flores', 'Villanueva', 'Domingo', 'Salazar', 'Pascual', 'Manalo', 'Soriano']
const yearPrefix = ['', '25', '24', '23', '22']

export const seedStudents: Student[] = Array.from({ length: 64 }, (_, i) => {
  const year = (i % 4) + 1
  const letter = ['A', 'B'][(i >> 2) % 2]
  const base = {
    id: `${yearPrefix[year]}-1-${String(100 + i * 3).padStart(5, '0')}`,
    fullName: `${first[i % 20]} ${last[(i * 7) % 16]}`,
    course: letter === 'A' ? 'BSIT' : 'BSBA',
    year,
    section: `${year}${letter}`,
    qrVersion: 1,
  }
  return i === 2 ? { ...base, id: '23-1-00123', fullName: 'Juan Dela Cruz', course: 'BSIT', year: 3, section: '3A' } : base
})

export const seedAccounts: Account[] = [
  { id: 'a1', fullName: 'SSG Administrator', username: 'admin', role: 'ADMIN', active: true, createdAt: '2025-06-02T08:00:00', mockPassword: 'admin123' },
  { id: 'a2', fullName: 'Officer Nash', username: 'nash', role: 'SCANNER', active: true, createdAt: '2025-06-10T09:30:00', mockPassword: 'scan123' },
  { id: 'a3', fullName: 'Officer Dela Rosa', username: 'delarosa', role: 'SCANNER', active: true, createdAt: '2025-07-01T10:15:00', mockPassword: 'scan123' },
  { id: 'a4', fullName: 'Officer Lim (Gate 2)', username: 'lim_gate2', role: 'SCANNER', active: false, createdAt: '2025-07-19T13:45:00', mockPassword: 'scan123' },
]

const today = new Date()
const dayOffset = (d: number) => {
  const x = new Date(today)
  x.setDate(x.getDate() - d)
  return x.toISOString()
}

export const TODAY_EVENT_ID = 'ev-today'
export const events: EventInfo[] = [
  { id: TODAY_EVENT_ID, name: 'SSG General Assembly', date: dayOffset(0) },
  { id: 'ev-2', name: 'Foundation Day Convocation', date: dayOffset(14) },
  { id: 'ev-3', name: 'Leadership Seminar', date: dayOffset(30) },
]

export const scannerNames = ['Officer Nash', 'Officer Dela Rosa']

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function seedRecords(students: Student[]): AttendanceRecord[] {
  const out: AttendanceRecord[] = []
  const now = Date.now()
  events.forEach((ev, ei) => {
    const r = rng(11 + ei * 97)
    students.forEach((s) => {
      if (r() > (ei === 0 ? 0.62 : 0.8)) return
      let tin: number
      let tout: number | undefined
      if (ei === 0) {
        tin = now - (20 + r() * 220) * 60000
        const ageMin = (now - tin) / 60000
        if (ageMin > 60 && r() > 0.55) tout = Math.min(now - 5 * 60000, tin + (40 + r() * 140) * 60000)
      } else {
        const d = new Date(ev.date)
        d.setHours(7, 30 + Math.floor(r() * 90), 0, 0)
        tin = d.getTime()
        if (r() > 0.18) tout = tin + (90 + r() * 200) * 60000
      }
      const by = scannerNames[Math.floor(r() * 2)]
      out.push({
        studentId: s.id,
        eventId: ev.id,
        timeIn: new Date(tin).toISOString(),
        timeOut: tout ? new Date(tout).toISOString() : undefined,
        inBy: by,
        outBy: tout ? scannerNames[Math.floor(r() * 2)] : undefined,
      })
    })
  })
  return out
}
