import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Account, AttendanceRecord, Role, ScanMode, ScanResult, Student } from '../types'
import { TODAY_EVENT_ID, events, scannerNames, seedAccounts, seedRecords, seedStudents } from '../data/mock'
import { isValidToken, parsePayload } from '../utils/qr'

/**
 * Prototype state container. Every mutating method here is the seam where
 * a Supabase call will replace the in-memory logic later.
 */
interface Store {
  user: Account | null
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
  students: Student[]
  addStudent: (s: Omit<Student, 'qrVersion'>) => { ok: boolean; error?: string; student?: Student }
  importStudents: (rows: Omit<Student, 'qrVersion'>[]) => number
  regenerateQr: (id: string) => void
  accounts: Account[]
  createAccount: (a: { fullName: string; username: string; password: string; role: Role }) => { ok: boolean; error?: string }
  setAccountActive: (id: string, active: boolean) => void
  records: AttendanceRecord[]
  scanLog: ScanResult[]
  processScan: (raw: string, mode: ScanMode) => ScanResult
  simulateActivity: () => void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null)
  const [students, setStudents] = useState<Student[]>(seedStudents)
  const [accounts, setAccounts] = useState<Account[]>(seedAccounts)
  const [records, setRecords] = useState<AttendanceRecord[]>(() => seedRecords(seedStudents))
  const [scanLog, setScanLog] = useState<ScanResult[]>([])

  const studentsRef = useRef(students)
  const recordsRef = useRef(records)
  const setStu = (n: Student[]) => ((studentsRef.current = n), setStudents(n))
  const setRec = (n: AttendanceRecord[]) => ((recordsRef.current = n), setRecords(n))

  const login: Store['login'] = useCallback(
    async (username, password) => {
      await new Promise((r) => setTimeout(r, 800))
      const acc = accounts.find((a) => a.username.toLowerCase() === username.trim().toLowerCase())
      if (!acc || acc.mockPassword !== password) return { ok: false, error: 'Incorrect username or password.' }
      if (!acc.active) return { ok: false, error: 'This account has been deactivated. Contact an administrator.' }
      setUser(acc)
      return { ok: true }
    },
    [accounts],
  )

  const addStudent: Store['addStudent'] = (s) => {
    if (studentsRef.current.some((x) => x.id.toLowerCase() === s.id.toLowerCase()))
      return { ok: false, error: `Student ID ${s.id} already exists.` }
    const student = { ...s, qrVersion: 1 }
    setStu([student, ...studentsRef.current])
    return { ok: true, student }
  }

  const importStudents: Store['importStudents'] = (rows) => {
    const ids = new Set(studentsRef.current.map((s) => s.id))
    const fresh = rows.filter((r) => !ids.has(r.id)).map((r) => ({ ...r, qrVersion: 1 }))
    setStu([...fresh, ...studentsRef.current])
    return fresh.length
  }

  const regenerateQr = (id: string) =>
    setStu(studentsRef.current.map((s) => (s.id === id ? { ...s, qrVersion: s.qrVersion + 1 } : s)))

  const createAccount: Store['createAccount'] = (a) => {
    if (accounts.some((x) => x.username.toLowerCase() === a.username.toLowerCase()))
      return { ok: false, error: `Username "${a.username}" is already taken.` }
    setAccounts((p) => [
      { id: `a${Date.now()}`, fullName: a.fullName, username: a.username, role: a.role, active: true, createdAt: new Date().toISOString(), mockPassword: a.password },
      ...p,
    ])
    return { ok: true }
  }

  const setAccountActive = (id: string, active: boolean) =>
    setAccounts((p) => p.map((a) => (a.id === id ? { ...a, active } : a)))

  const apply = useCallback((student: Student, mode: ScanMode, by: string): ScanResult => {
    const at = new Date().toISOString()
    const recs = recordsRef.current
    const rec = recs.find((r) => r.studentId === student.id && r.eventId === TODAY_EVENT_ID)
    let result: ScanResult
    if (mode === 'in') {
      if (rec) {
        result = { kind: 'duplicate-in', student, record: rec, at, by, mode }
      } else {
        const nr: AttendanceRecord = { studentId: student.id, eventId: TODAY_EVENT_ID, timeIn: at, inBy: by }
        setRec([nr, ...recs])
        result = { kind: 'in-ok', student, record: nr, at, by, mode }
      }
    } else if (!rec) {
      result = { kind: 'no-checkin', student, at, by, mode }
    } else if (rec.timeOut) {
      result = { kind: 'already-out', student, record: rec, at, by, mode }
    } else {
      const nr = { ...rec, timeOut: at, outBy: by }
      setRec(recs.map((r) => (r === rec ? nr : r)))
      result = { kind: 'out-ok', student, record: nr, at, by, mode }
    }
    setScanLog((l) => [result, ...l].slice(0, 50))
    return result
  }, [])

  const processScan: Store['processScan'] = (raw, mode) => {
    const by = user?.fullName ?? 'Unknown'
    const p = parsePayload(raw.trim())
    const student = p && studentsRef.current.find((s) => s.id === p.id && isValidToken(s, p.token))
    if (!student) {
      const result: ScanResult = { kind: 'invalid', at: new Date().toISOString(), by, mode }
      setScanLog((l) => [result, ...l].slice(0, 50))
      return result
    }
    return apply(student, mode, by)
  }

  const simulateActivity = () => {
    const list = studentsRef.current
    const by = scannerNames[Math.floor(Math.random() * scannerNames.length)]
    for (let i = 0; i < 12; i++) {
      const s = list[Math.floor(Math.random() * list.length)]
      const rec = recordsRef.current.find((r) => r.studentId === s.id && r.eventId === TODAY_EVENT_ID)
      if (!rec) return void apply(s, 'in', by)
      if (!rec.timeOut && Date.now() - new Date(rec.timeIn).getTime() > 60000) return void apply(s, 'out', by)
    }
  }

  const value = useMemo<Store>(
    () => ({ user, login, logout: () => setUser(null), students, addStudent, importStudents, regenerateQr, accounts, createAccount, setAccountActive, records, scanLog, processScan, simulateActivity }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, login, students, accounts, records, scanLog],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export { events }
