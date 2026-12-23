import type { AttendanceRecord, Student } from '../types'

export type AttStatus = 'present' | 'incomplete' | 'absent'
export interface AttRow { student: Student; record?: AttendanceRecord; status: AttStatus }

/** Present = checked in and out. Incomplete = checked in, no check-out. Absent = no record. */
export function buildRows(eventId: string, students: Student[], records: AttendanceRecord[]): AttRow[] {
  const map = new Map(records.filter((r) => r.eventId === eventId).map((r) => [r.studentId, r]))
  return students.map((student) => {
    const record = map.get(student.id)
    return { student, record, status: !record ? 'absent' : record.timeOut ? 'present' : 'incomplete' }
  })
}
