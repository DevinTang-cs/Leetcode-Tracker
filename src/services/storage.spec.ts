import { beforeEach, describe, expect, it } from 'vitest'
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  loadStoredUserData,
  saveUserData
} from './storage'
import type { UserData } from '../types/user'

beforeEach(() => {
  localStorage.clear()
})

const sample: UserData = {
  schemaVersion: 1,
  settings: { targetReps: 5 },
  records: {
    'lc-1-two-sum': [{ id: 'a', completedAt: '2026-12-30T00:00:00.000Z' }]
  },
  notes: {}
}

describe('storage 服务', () => {
  it('没有本地数据时返回 empty', () => {
    expect(loadStoredUserData()).toEqual({ status: 'empty' })
  })

  it('写入后可读取并通过校验', () => {
    expect(saveUserData(sample)).toEqual({ ok: true })
    const res = loadStoredUserData()
    expect(res.status).toBe('ok')
    if (res.status === 'ok') expect(res.data).toEqual(sample)
  })

  it('存储内容不是有效 JSON：返回 error 并保留原始副本，不覆盖原数据', () => {
    localStorage.setItem(STORAGE_KEY, 'oops')
    const res = loadStoredUserData()
    expect(res).toEqual({ status: 'error', error: '本地数据不是有效的 JSON' })
    expect(localStorage.getItem(UNREADABLE_BACKUP_KEY)).toBe('oops')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('oops')
  })

  it('存储内容结构不合法：返回具体原因', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 9, settings: {}, records: [], notes: [] })
    )
    const res = loadStoredUserData()
    expect(res.status).toBe('error')
    if (res.status === 'error') {
      expect(res.error).toContain('不支持的数据版本：9')
    }
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull() // 原数据未被改动
  })

  it('写入失败返回明确原因（配额不足 / 存储不可用）', () => {
    const original = localStorage.setItem.bind(localStorage)
    try {
      localStorage.setItem = () => {
        throw new DOMException('quota', 'QuotaExceededError')
      }
      expect(saveUserData(sample)).toEqual({ ok: false, error: '浏览器本地存储空间不足' })

      localStorage.setItem = () => {
        throw new DOMException('denied', 'SecurityError')
      }
      expect(saveUserData(sample)).toEqual({
        ok: false,
        error: '浏览器本地存储不可用（可能被禁用）'
      })
    } finally {
      localStorage.setItem = original
    }
  })
})
