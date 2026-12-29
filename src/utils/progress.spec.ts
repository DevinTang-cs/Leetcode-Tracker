import { describe, expect, it } from 'vitest'
import { completionRate, countCompleted, isProblemCompleted, isValidTarget, repsOf } from './progress'
import type { StudyRecord } from '../types/user'

const rec = (id: string): StudyRecord => ({ id, completedAt: '2026-12-30T06:22:00.000Z' })

describe('进度计算纯函数', () => {
  it('repsOf 统计记录条数，兼容缺失', () => {
    expect(repsOf(undefined)).toBe(0)
    expect(repsOf(null)).toBe(0)
    expect(repsOf([])).toBe(0)
    expect(repsOf([rec('a'), rec('b')])).toBe(2)
  })

  it('记录数 >= 目标次数才算已完成', () => {
    expect(isProblemCompleted(undefined, 3)).toBe(false)
    expect(isProblemCompleted([rec('a'), rec('b')], 3)).toBe(false)
    expect(isProblemCompleted([rec('a'), rec('b'), rec('c')], 3)).toBe(true)
    // 超过目标仍算已完成
    expect(isProblemCompleted([rec('a'), rec('b'), rec('c'), rec('d'), rec('e')], 3)).toBe(true)
    expect(isProblemCompleted([], 0)).toBe(false)
  })

  it('调整目标次数只重新判定状态，不修改记录本身', () => {
    const records: Record<string, StudyRecord[]> = {
      p1: [rec('a'), rec('b'), rec('c'), rec('d'), rec('e')]
    }
    const snapshot = structuredClone(records)
    expect(isProblemCompleted(records.p1, 3)).toBe(true)
    expect(isProblemCompleted(records.p1, 5)).toBe(true)
    expect(isProblemCompleted(records.p1, 6)).toBe(false)
    expect(records).toEqual(snapshot)
  })

  it('countCompleted 按全局目标统计已完成题目数', () => {
    const ids = Array.from({ length: 100 }, (_, i) => `p${i}`)
    const records: Record<string, StudyRecord[]> = {
      p0: [rec('1'), rec('2'), rec('3')],
      p1: [rec('3')],
      p2: [rec('4'), rec('5'), rec('6'), rec('7'), rec('8')]
    }
    expect(countCompleted(ids, records, 3)).toBe(2) // p0、p2 达标；p2 超过目标仍算
    expect(countCompleted(ids, records, 5)).toBe(1) // 目标 5：只有 p2 达标
    expect(countCompleted(ids, records, 1)).toBe(3)
    expect(countCompleted(ids, records, 6)).toBe(0)
    expect(countCompleted(ids, {}, 3)).toBe(0)
  })

  it('completionRate 返回百分比整数', () => {
    expect(completionRate(32, 100)).toBe(32)
    expect(completionRate(0, 100)).toBe(0)
    expect(completionRate(100, 100)).toBe(100)
    expect(completionRate(1, 3)).toBe(33)
    expect(completionRate(0, 0)).toBe(0)
  })

  it('目标次数必须是正整数', () => {
    expect(isValidTarget(1)).toBe(true)
    expect(isValidTarget(3)).toBe(true)
    expect(isValidTarget(12)).toBe(true)
    const invalid: unknown[] = [0, -1, 1.5, NaN, Infinity, -Infinity, '3', null, undefined, {}]
    for (const v of invalid) expect(isValidTarget(v)).toBe(false)
  })
})
