import { describe, expect, it } from 'vitest'
import { fmtDuration, ordinal, sectionLabel, slug } from './format'

describe('format helpers', () => {
  it('formats durations', () => {
    expect(fmtDuration('2026-01-01T08:00:00Z', '2026-01-01T08:45:00Z')).toBe('45m')
    expect(fmtDuration('2026-01-01T08:00:00Z', '2026-01-01T10:05:00Z')).toBe('2h 5m')
  })
  it('never returns a negative duration', () => {
    expect(fmtDuration('2026-01-01T10:00:00Z', '2026-01-01T08:00:00Z')).toBe('0m')
  })
  it('builds ordinals for year levels', () => {
    expect([1, 2, 3, 4].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th'])
  })
  it('hides the placeholder course dash in section labels', () => {
    expect(sectionLabel({ course: 'BSIT', section: '3A' })).toBe('BSIT 3A')
    expect(sectionLabel({ course: '—', section: '3A' })).toBe('3A')
  })
  it('makes filename-safe slugs', () => {
    expect(slug('SSG General Assembly!')).toBe('SSG_General_Assembly')
  })
})
