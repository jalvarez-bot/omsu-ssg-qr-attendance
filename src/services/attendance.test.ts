import { describe, expect, it } from 'vitest'
import type { AttendanceRecord, Student } from '../types'
import { buildRows } from './attendance'

const student = (id: string): Student => ({ id, fullName: `Student ${id}`, course: 'BSIT', year: 1, section: '1A', qrVersion: 1 })

describe('buildRows', () => {
  const students = [student('25-1-00001'), student('25-1-00002'), student('25-1-00003')]
  const records: AttendanceRecord[] = [
    { studentId: '25-1-00001', eventId: 'ev1', timeIn: '2026-01-01T08:00:00Z', timeOut: '2026-01-01T10:00:00Z', inBy: 'A', outBy: 'A' },
    { studentId: '25-1-00002', eventId: 'ev1', timeIn: '2026-01-01T08:05:00Z', inBy: 'A' },
    { studentId: '25-1-00003', eventId: 'ev2', timeIn: '2026-01-01T08:10:00Z', inBy: 'A' },
  ]

  it('marks checked-in and checked-out students as present', () => {
    expect(buildRows('ev1', students, records)[0].status).toBe('present')
  })
  it('marks checked-in students without a check-out as incomplete', () => {
    expect(buildRows('ev1', students, records)[1].status).toBe('incomplete')
  })
  it('marks students with no record for this event as absent, even if present at another event', () => {
    expect(buildRows('ev1', students, records)[2].status).toBe('absent')
  })
  it('returns one row per student', () => {
    expect(buildRows('ev1', students, records)).toHaveLength(3)
  })
})
