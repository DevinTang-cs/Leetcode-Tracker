import { describe, expect, it } from 'vitest'
import {
  BACKUP_APP_ID,
  buildBackupObject,
  exportBackupFileName,
  parseBackupText,
  validateBackupPayload
} from './backup'
import type { UserData } from '../types/user'

const sampleData: UserData = {
  schemaVersion: 1,
  settings: { targetReps: 5 },
  records: {
    'lc-1-two-sum': [
      { id: 'r1', completedAt: '2026-12-21T12:15:00.000Z' },
      { id: 'r2', completedAt: '2026-12-28T13:40:00.000Z' }
    ]
  },
  notes: {
    'lc-1-two-sum': { content: '先查后存', updatedAt: '2026-12-28T13:52:00.000Z' }
  }
}

describe('备份导出', () => {
  it('文件名按本地日期命名', () => {
    expect(exportBackupFileName(new Date(2026, 11, 30, 10, 0))).toBe(
      'leetcode-hot100-backup-2026-12-30.json'
    )
    expect(exportBackupFileName(new Date(2027, 0, 5))).toBe(
      'leetcode-hot100-backup-2027-01-05.json'
    )
  })

  it('导出对象包含应用标识、数据版本、导出时间、目标次数、记录与笔记（深拷贝）', () => {
    const now = new Date('2026-12-30T02:00:00.000Z')
    const obj = buildBackupObject(sampleData, now)
    expect(obj).toEqual({
      app: BACKUP_APP_ID,
      schemaVersion: 1,
      exportedAt: '2026-12-30T02:00:00.000Z',
      settings: { targetReps: 5 },
      records: sampleData.records,
      notes: sampleData.notes
    })
    obj.records['lc-1-two-sum'].push({ id: 'mut', completedAt: now.toISOString() })
    expect(sampleData.records['lc-1-two-sum']).toHaveLength(2) // 源数据不受影响
  })
})

describe('备份导入校验', () => {
  const valid = () => buildBackupObject(sampleData, new Date('2026-12-30T02:00:00.000Z'))

  it('合法备份通过校验并返回摘要与规范化数据', () => {
    const res = validateBackupPayload(valid())
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.summary).toEqual({
        exportedAt: '2026-12-30T02:00:00.000Z',
        targetReps: 5,
        recordCount: 2,
        noteCount: 1
      })
      expect(res.data).toEqual(sampleData)
    }
  })

  it('不是有效 JSON', () => {
    expect(parseBackupText('{oops')).toEqual({
      ok: false,
      errors: ['文件不是有效的 JSON，无法解析']
    })
  })

  it('app 标识不匹配', () => {
    const res = validateBackupPayload({ ...valid(), app: 'other-app' })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.errors[0]).toContain('不是本应用导出的备份文件')
  })

  it('缺少或不支持的数据版本', () => {
    const missing = { ...valid() } as Record<string, unknown>
    delete missing.schemaVersion
    const r1 = validateBackupPayload(missing)
    expect(r1.ok).toBe(false)
    if (!r1.ok) expect(r1.errors.join('|')).toContain('缺少数据版本字段')

    const r2 = validateBackupPayload({ ...valid(), schemaVersion: 2 })
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.errors.join('|')).toContain('不支持的数据版本：2')
  })

  it('目标次数非法', () => {
    const payload = valid()
    payload.settings.targetReps = 0
    const res = validateBackupPayload(payload)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.errors.join('|')).toContain('settings.targetReps）应为正整数')
  })

  it('未知题目 ID 被拒绝（记录与笔记）', () => {
    const p = valid() as unknown as Record<string, unknown>
    p.records = { 'not-a-real-id': [{ id: 'x', completedAt: '2026-12-30T00:00:00.000Z' }] }
    p.notes = { 'ghost-problem': { content: 'abc', updatedAt: '2026-12-30T00:00:00.000Z' } }
    const res = validateBackupPayload(p)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      const joined = res.errors.join('|')
      expect(joined).toContain('刷题记录包含未知题目 ID：not-a-real-id')
      expect(joined).toContain('长期笔记包含未知题目 ID：ghost-problem')
    }
  })

  it('记录结构非法：时间无效 / 缺 id / id 重复', () => {
    const p = valid() as unknown as Record<string, unknown>
    p.records = {
      'lc-1-two-sum': [
        { id: 'a', completedAt: 'bad-date' },
        { id: '', completedAt: '2026-12-30T00:00:00.000Z' },
        { id: 'dup', completedAt: '2026-12-30T00:00:00.000Z' },
        { id: 'dup', completedAt: '2026-12-30T01:00:00.000Z' }
      ]
    }
    const res = validateBackupPayload(p)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      const joined = res.errors.join('|')
      expect(joined).toContain('完成时间（completedAt）无效')
      expect(joined).toContain('缺少有效 id')
      expect(joined).toContain('重复 id：dup')
    }
  })

  it('笔记结构非法：内容为空 / updatedAt 无效', () => {
    const p = valid() as unknown as Record<string, unknown>
    p.notes = {
      'lc-1-two-sum': { content: '   ', updatedAt: '2026-12-30T00:00:00.000Z' },
      'lc-49-group-anagrams': { content: 'ok', updatedAt: 'nope' }
    }
    const res = validateBackupPayload(p)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      const joined = res.errors.join('|')
      expect(joined).toContain('笔记内容（content）应为非空字符串')
      expect(joined).toContain('最后编辑时间（updatedAt）无效')
    }
  })

  it('exportedAt 无效被拒绝', () => {
    const res = validateBackupPayload({ ...valid(), exportedAt: 'not-a-date' })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.errors.join('|')).toContain('导出时间（exportedAt）无效')
  })
})
