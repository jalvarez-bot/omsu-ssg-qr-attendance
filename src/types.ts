export type Role = 'ADMIN' | 'SCANNER'

export interface Student {
  id: string
  fullName: string
  course: string
  year: number
  section: string
  qrVersion: number
}

export interface Account {
  id: string
  fullName: string
  username: string
  role: Role
  active: boolean
  createdAt: string
  /** Prototype only: held in memory so demo accounts can sign in. Never persisted. */
  mockPassword: string
}

export interface EventInfo {
  id: string
  name: string
  date: string
}

export interface AttendanceRecord {
  studentId: string
  eventId: string
  timeIn: string
  timeOut?: string
  inBy: string
  outBy?: string
}

export type ScanMode = 'in' | 'out'
export type ScanKind = 'in-ok' | 'out-ok' | 'duplicate-in' | 'already-out' | 'no-checkin' | 'invalid'

export interface ScanResult {
  kind: ScanKind
  student?: Student
  record?: AttendanceRecord
  at: string
  by: string
  mode: ScanMode
}
