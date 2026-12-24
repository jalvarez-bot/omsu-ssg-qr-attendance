import type { Student } from '../types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const fmtTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const fmtDuration = (a: string, b: string) => {
  const mins = Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000))
  const h = Math.floor(mins / 60)
  return h ? `${h}h ${mins % 60}m` : `${mins}m`
}

export const sectionLabel = (s: Pick<Student, 'course' | 'section'>) =>
  s.course && s.course !== '—' ? `${s.course} ${s.section}` : s.section

export const ordinal = (n: number) => ['', '1st', '2nd', '3rd', '4th'][n] ?? `${n}th`

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')

/** School ID format YY-N-NNNNN, e.g. 24-1-02706. Keep in sync with the students_student_id_check database constraint. */
export const STUDENT_ID_RE = /^\d{2}-\d-\d{5}$/
export const STUDENT_ID_EXAMPLE = '24-1-02706'
export const STUDENT_ID_FORMAT = 'YY-N-NNNNN'
