import { describe, expect, it } from 'vitest'
import { formatDateTime, fromDateTimeLocalValue, toDateTimeLocalValue } from './datetime'

describe('时间工具', () => {
  it('formatDateTime 输出本地 YYYY-MM-DD HH:mm', () => {
    const iso = new Date(2026, 11, 30, 14, 5).toISOString()
    expect(formatDateTime(iso)).toBe('2026-12-30 14:05')
    expect(formatDateTime('not-a-date')).toBe('not-a-date')
  })

  it('datetime-local 值与 ISO 互转可往返（分钟精度）', () => {
    const iso = new Date(2026, 11, 28, 21, 40).toISOString()
    const local = toDateTimeLocalValue(iso)
    expect(local).toBe('2026-12-28T21:40')
    expect(fromDateTimeLocalValue(local)).toBe(iso)
  })

  it('空值/非法值返回 null', () => {
    expect(fromDateTimeLocalValue('')).toBeNull()
    expect(fromDateTimeLocalValue('abc')).toBeNull()
    expect(toDateTimeLocalValue('abc')).toBe('')
  })
})
