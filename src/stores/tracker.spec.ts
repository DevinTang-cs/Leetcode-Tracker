import { beforeEach, describe, expect, it } from 'vitest'
import {
  addRecord,
  applyUserData,
  completedCount,
  createEmptyUserData,
  deleteNote,
  deleteRecord,
  hasNote,
  initUserData,
  isCompleted,
  noteFor,
  overallRate,
  recordsFor,
  replaceUserData,
  repsFor,
  saveNote,
  setTargetReps,
  targetReps,
  updateRecordTime,
  userData
} from './tracker'
import { hideToast, toast } from '../composables/useToast'
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  loadStoredUserData,
  saveUserData
} from '../services/storage'
import type { UserData } from '../types/user'

function resetUserData() {
  applyUserData(createEmptyUserData())
}

beforeEach(() => {
  resetUserData()
  localStorage.clear()
  hideToast()
})

describe('刷题记录动作', () => {
  it('完成一次：自动写入当前时间，生成稳定唯一 ID，只影响该题', () => {
    const before = Date.now()
    const r1 = addRecord('lc-1-two-sum')
    const r2 = addRecord('lc-1-two-sum')
    expect(r1).not.toBeNull()
    expect(r2).not.toBeNull()
    expect(r1!.id).not.toBe(r2!.id)
    expect(new Date(r1!.completedAt).getTime()).toBeGreaterThanOrEqual(before)
    expect(Math.abs(new Date(r1!.completedAt).getTime() - Date.now())).toBeLessThan(5000)
    expect(repsFor('lc-1-two-sum')).toBe(2)
    expect(repsFor('lc-49-group-anagrams')).toBe(0)
    expect(recordsFor('lc-1-two-sum')).toHaveLength(2)
  })

  it('修改记录时间：只更新对应记录，非法输入与不存在记录不改动数据', () => {
    const r1 = addRecord('p', new Date('2026-12-01T10:00:00Z'))!
    const r2 = addRecord('p', new Date('2026-12-02T10:00:00Z'))!

    expect(updateRecordTime('p', r2.id, '2026-12-03T08:30:00Z')).toBe(true)
    expect(recordsFor('p')[0].completedAt).toBe('2026-12-01T10:00:00.000Z')
    expect(recordsFor('p')[1].completedAt).toBe('2026-12-03T08:30:00.000Z')

    expect(updateRecordTime('p', 'missing-id', '2026-12-03T08:30:00Z')).toBe(false)
    expect(updateRecordTime('p', r1.id, 'not-a-date')).toBe(false)
    expect(updateRecordTime('no-such-problem', r1.id, '2026-12-03T08:30:00Z')).toBe(false)
    expect(recordsFor('p')[0].completedAt).toBe('2026-12-01T10:00:00.000Z')
  })

  it('删除单条记录：只删对应记录，删空后清理该题条目；不存在的记录返回 false', () => {
    const r1 = addRecord('p', new Date('2026-12-01T10:00:00Z'))!
    const r2 = addRecord('p', new Date('2026-12-02T10:00:00Z'))!
    const r3 = addRecord('p', new Date('2026-12-03T10:00:00Z'))!

    expect(deleteRecord('p', 'missing-id')).toBe(false)
    expect(deleteRecord('no-such-problem', r1.id)).toBe(false)
    expect(repsFor('p')).toBe(3)

    expect(deleteRecord('p', r2.id)).toBe(true)
    expect(recordsFor('p').map((r) => r.id)).toEqual([r1.id, r3.id])
    expect(recordsFor('p').map((r) => r.completedAt)).toEqual([
      '2026-12-01T10:00:00.000Z',
      '2026-12-03T10:00:00.000Z'
    ])

    expect(deleteRecord('p', r1.id)).toBe(true)
    expect(deleteRecord('p', r3.id)).toBe(true)
    expect(repsFor('p')).toBe(0)
    expect('p' in userData.records).toBe(false)
  })

  it('删除记录后完成状态按真实记录重算（可从已完成退回未完成）', () => {
    const id = 'lc-1-two-sum'
    const r1 = addRecord(id)!
    addRecord(id)
    addRecord(id)
    expect(isCompleted(id)).toBe(true)
    expect(completedCount.value).toBe(1)

    expect(deleteRecord(id, r1.id)).toBe(true)
    expect(repsFor(id)).toBe(2)
    expect(isCompleted(id)).toBe(false)
    expect(completedCount.value).toBe(0)
    expect(overallRate.value).toBe(0)
  })
})

describe('完成状态与目标次数', () => {
  it('记录数 >= 目标才完成；调整目标只重算状态，不改动记录', () => {
    const id = 'lc-1-two-sum'
    addRecord(id)
    addRecord(id)
    addRecord(id)

    expect(isCompleted(id)).toBe(true)
    expect(completedCount.value).toBe(1)
    expect(overallRate.value).toBe(1)

    const snapshot = JSON.stringify(recordsFor(id))
    expect(setTargetReps(5)).toBe(true)
    expect(targetReps.value).toBe(5)
    expect(isCompleted(id)).toBe(false)
    expect(completedCount.value).toBe(0)
    expect(overallRate.value).toBe(0)
    expect(JSON.stringify(recordsFor(id))).toBe(snapshot) // 记录未被修改或删除

    addRecord(id)
    addRecord(id)
    expect(isCompleted(id)).toBe(true)

    expect(setTargetReps(3)).toBe(true)
    expect(isCompleted(id)).toBe(true) // 记录数超过新目标仍算已完成
    expect(repsFor(id)).toBe(5)
    expect(completedCount.value).toBe(1)
  })

  it('非法目标被拒绝且不改变状态', () => {
    expect(setTargetReps(0)).toBe(false)
    expect(setTargetReps(-2)).toBe(false)
    expect(setTargetReps(2.5)).toBe(false)
    expect(setTargetReps(Number.NaN)).toBe(false)
    expect(targetReps.value).toBe(3)
  })
})

describe('长期笔记动作', () => {
  const id = 'lc-1-two-sum'

  it('新增、覆盖保存、删除；不保留历史，空白内容被拒绝', () => {
    expect(hasNote(id)).toBe(false)
    expect(noteFor(id)).toBeUndefined()
    expect(saveNote(id, '   ')).toBeNull()
    expect(hasNote(id)).toBe(false)

    const n1 = saveNote(id, '  先查后存  ', new Date('2026-12-30T01:00:00Z'))
    expect(n1?.content).toBe('先查后存')
    expect(n1?.updatedAt).toBe('2026-12-30T01:00:00.000Z')
    expect(hasNote(id)).toBe(true)

    const n2 = saveNote(id, '覆盖后的笔记\n第二行')
    expect(n2?.content).toBe('覆盖后的笔记\n第二行')
    expect(noteFor(id)?.content).toBe('覆盖后的笔记\n第二行')
    expect(Object.keys(userData.notes)).toHaveLength(1) // 每题只有一份，无历史

    expect(deleteNote(id)).toBe(true)
    expect(hasNote(id)).toBe(false)
    expect(noteFor(id)).toBeUndefined()
    expect(deleteNote(id)).toBe(false)
  })

  it('不同题目的笔记互不影响', () => {
    saveNote(id, '题 A 的笔记')
    saveNote('lc-49-group-anagrams', '题 B 的笔记')
    expect(noteFor(id)?.content).toBe('题 A 的笔记')
    expect(noteFor('lc-49-group-anagrams')?.content).toBe('题 B 的笔记')
    deleteNote(id)
    expect(hasNote(id)).toBe(false)
    expect(hasNote('lc-49-group-anagrams')).toBe(true)
  })
})

describe('LocalStorage 持久化', () => {
  it('每次修改都会写入 LocalStorage，读取后可校验还原', () => {
    const rec = addRecord('lc-1-two-sum', new Date('2026-12-30T02:00:00Z'))!
    saveNote('lc-1-two-sum', '持久化笔记')
    setTargetReps(5)

    const loaded = loadStoredUserData()
    expect(loaded.status).toBe('ok')
    if (loaded.status === 'ok') {
      expect(loaded.data.settings.targetReps).toBe(5)
      expect(loaded.data.records['lc-1-two-sum']).toHaveLength(1)
      expect(loaded.data.records['lc-1-two-sum'][0].id).toBe(rec.id)
      expect(loaded.data.notes['lc-1-two-sum'].content).toBe('持久化笔记')
    }
  })

  it('initUserData 从 LocalStorage 恢复数据到内存', () => {
    saveUserData({
      schemaVersion: 1,
      settings: { targetReps: 5 },
      records: {
        'lc-1-two-sum': [{ id: 'r1', completedAt: '2026-12-30T02:00:00.000Z' }]
      },
      notes: {
        'lc-1-two-sum': { content: '恢复的笔记', updatedAt: '2026-12-30T02:00:00.000Z' }
      }
    })
    resetUserData()
    initUserData()
    expect(targetReps.value).toBe(5)
    expect(repsFor('lc-1-two-sum')).toBe(1)
    expect(isCompleted('lc-1-two-sum')).toBe(false)
    expect(noteFor('lc-1-two-sum')?.content).toBe('恢复的笔记')
  })

  it('本地数据损坏：不覆盖原存储，按空数据启动并给出错误提示', () => {
    localStorage.setItem(STORAGE_KEY, '{broken json')
    resetUserData()
    initUserData()
    expect(targetReps.value).toBe(3)
    expect(repsFor('lc-1-two-sum')).toBe(0)
    expect(toast.visible).toBe(true)
    expect(toast.tone).toBe('error')
    expect(toast.message).toContain('读取失败')
    // 原数据未被覆盖，且保留了无法解析的原始副本
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken json')
    expect(localStorage.getItem(UNREADABLE_BACKUP_KEY)).toBe('{broken json')
  })

  it('写入失败：回滚本次操作并给出明确错误提示（不静默成功）', () => {
    const originalSetItem = localStorage.setItem.bind(localStorage)
    localStorage.setItem = () => {
      throw new DOMException('quota', 'QuotaExceededError')
    }
    try {
      const rec = addRecord('lc-1-two-sum')
      expect(rec).toBeNull()
      expect(repsFor('lc-1-two-sum')).toBe(0)
      expect('lc-1-two-sum' in userData.records).toBe(false)
      expect(toast.visible).toBe(true)
      expect(toast.tone).toBe('error')
      expect(toast.message).toContain('保存失败')
      expect(toast.message).toContain('本地存储空间不足')

      expect(setTargetReps(5)).toBe(false)
      expect(targetReps.value).toBe(3)

      expect(saveNote('lc-1-two-sum', 'x')).toBeNull()
      expect(hasNote('lc-1-two-sum')).toBe(false)
    } finally {
      localStorage.setItem = originalSetItem
    }
  })

  it('replaceUserData 完整替换并持久化（不合并原有数据）', () => {
    addRecord('lc-1-two-sum')
    saveNote('lc-1-two-sum', '旧笔记')
    const incoming: UserData = {
      schemaVersion: 1,
      settings: { targetReps: 5 },
      records: {
        'lc-49-group-anagrams': [{ id: 'x1', completedAt: '2026-12-20T00:00:00.000Z' }]
      },
      notes: {
        'lc-49-group-anagrams': {
          content: '导入的笔记',
          updatedAt: '2026-12-20T00:00:00.000Z'
        }
      }
    }
    expect(replaceUserData(incoming)).toBe(true)
    expect(repsFor('lc-1-two-sum')).toBe(0) // 旧数据被完整替换，不合并
    expect(hasNote('lc-1-two-sum')).toBe(false)
    expect(repsFor('lc-49-group-anagrams')).toBe(1)
    expect(noteFor('lc-49-group-anagrams')?.content).toBe('导入的笔记')
    expect(targetReps.value).toBe(5)
    const loaded = loadStoredUserData()
    expect(loaded.status).toBe('ok')
    if (loaded.status === 'ok') {
      expect(loaded.data.notes['lc-49-group-anagrams'].content).toBe('导入的笔记')
    }
  })
})
