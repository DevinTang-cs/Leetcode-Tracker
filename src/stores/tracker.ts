import { computed, reactive, ref } from 'vue'
import { PROBLEMS } from '../data/hot100'
import type { LongTermNote, StudyRecord, UserData } from '../types/user'
import { DEFAULT_TARGET_REPS, USER_DATA_SCHEMA_VERSION } from '../types/user'
import { createId } from '../utils/id'
import { showToast } from '../composables/useToast'
import { loadStoredUserData, saveUserData } from '../services/storage'
import {
  completionRate,
  countCompleted,
  isProblemCompleted,
  isValidTarget,
  repsOf
} from '../utils/progress'

export function createEmptyUserData(): UserData {
  return {
    schemaVersion: USER_DATA_SCHEMA_VERSION,
    settings: { targetReps: DEFAULT_TARGET_REPS },
    records: {},
    notes: {}
  }
}

/** 全局唯一的响应式用户数据（所有变更经持久化封装写入 LocalStorage） */
export const userData = reactive<UserData>(createEmptyUserData())

/** 导入成功等需要整体重置界面本地状态时递增，App 以它为 key 重挂载主内容 */
export const uiEpoch = ref(0)
export function bumpUiEpoch(): void {
  uiEpoch.value++
}

const ALL_PROBLEM_IDS = PROBLEMS.map((p) => p.id)
const EMPTY_RECORDS: readonly StudyRecord[] = []

export const targetReps = computed(() => userData.settings.targetReps)

/** 已完成题目数（记录数 >= 目标次数的题目数） */
export const completedCount = computed(() =>
  countCompleted(ALL_PROBLEM_IDS, userData.records, userData.settings.targetReps)
)

/** 整体完成率（百分比整数） */
export const overallRate = computed(() =>
  completionRate(completedCount.value, PROBLEMS.length)
)

/** 用给定数据整体替换内存中的用户数据（不做合并） */
export function applyUserData(data: UserData): void {
  userData.schemaVersion = data.schemaVersion
  userData.settings = { ...data.settings }
  userData.records = data.records
  userData.notes = data.notes
}

/**
 * 将当前内存数据写入 LocalStorage；失败时回滚到 snapshot 并弹出明确的错误提示。
 * 返回 false 表示本次操作未生效。
 */
function commitOrRollback(snapshot: string): boolean {
  const res = saveUserData(userData)
  if (res.ok) return true
  try {
    applyUserData(JSON.parse(snapshot) as UserData)
  } catch {
    applyUserData(createEmptyUserData())
  }
  showToast(`保存失败：${res.error}。本次操作未生效`, 'error', 0)
  return false
}

/** 启动时从 LocalStorage 恢复数据（由 main.ts 调用一次） */
export function initUserData(): void {
  const res = loadStoredUserData()
  if (res.status === 'empty') return
  if (res.status === 'ok') {
    applyUserData(res.data)
    return
  }
  // 读取失败：不覆盖原有 LocalStorage 内容（storage 服务已保留无法解析的原始副本）
  showToast(`本地数据读取失败：${res.error}。已按空数据启动，原有存储内容未被覆盖`, 'error', 8000)
}

/** 完整替换用户数据（导入备份用）；持久化失败时回滚，返回是否成功 */
export function replaceUserData(data: UserData): boolean {
  const snapshot = JSON.stringify(userData)
  applyUserData(data)
  return commitOrRollback(snapshot)
}

/** 设置全局目标次数；只影响完成判定，不修改任何刷题记录 */
export function setTargetReps(target: number): boolean {
  if (!isValidTarget(target)) return false
  if (target === userData.settings.targetReps) return true
  const snapshot = JSON.stringify(userData)
  userData.settings.targetReps = target
  return commitOrRollback(snapshot)
}

export function recordsFor(problemId: string): readonly StudyRecord[] {
  return userData.records[problemId] ?? EMPTY_RECORDS
}

export function repsFor(problemId: string): number {
  return repsOf(userData.records[problemId])
}

export function isCompleted(problemId: string): boolean {
  return isProblemCompleted(userData.records[problemId], userData.settings.targetReps)
}

/* ============ 刷题记录 ============ */

/**
 * 新增一条刷题完成记录（自动写入当前日期时间，生成唯一 ID）。
 * 返回新记录；写入本地存储失败时回滚并返回 null（已弹出错误提示）。
 */
export function addRecord(problemId: string, completedAt: Date = new Date()): StudyRecord | null {
  const snapshot = JSON.stringify(userData)
  const record: StudyRecord = {
    id: createId(),
    completedAt: completedAt.toISOString()
  }
  const list = userData.records[problemId]
  if (list) list.push(record)
  else userData.records[problemId] = [record]
  return commitOrRollback(snapshot) ? record : null
}

/** 修改某条记录的完成时间；只更新对应记录，失败时回滚并返回 false */
export function updateRecordTime(
  problemId: string,
  recordId: string,
  completedAt: string | Date
): boolean {
  const list = userData.records[problemId]
  if (!list) return false
  const record = list.find((r) => r.id === recordId)
  if (!record) return false
  const d = completedAt instanceof Date ? completedAt : new Date(completedAt)
  if (Number.isNaN(d.getTime())) return false
  const snapshot = JSON.stringify(userData)
  record.completedAt = d.toISOString()
  return commitOrRollback(snapshot)
}

/**
 * 删除某一条刷题记录（用户确认的 MVP 边界扩展：用于纠正误点的记录）。
 * 删除后会由真实记录重新计算完成状态；失败时回滚并返回 false。
 */
export function deleteRecord(problemId: string, recordId: string): boolean {
  const list = userData.records[problemId]
  if (!list) return false
  const idx = list.findIndex((r) => r.id === recordId)
  if (idx === -1) return false
  const snapshot = JSON.stringify(userData)
  list.splice(idx, 1)
  if (list.length === 0) delete userData.records[problemId]
  return commitOrRollback(snapshot)
}

/* ============ 长期笔记 ============ */

export function noteFor(problemId: string): LongTermNote | undefined {
  return userData.notes[problemId]
}

export function hasNote(problemId: string): boolean {
  const note = userData.notes[problemId]
  return !!note && note.content.trim().length > 0
}

/**
 * 新增或覆盖保存长期笔记（每题仅一份，不保留历史）。
 * 空白内容或写入失败返回 null（写入失败已回滚并提示）。
 */
export function saveNote(
  problemId: string,
  content: string,
  updatedAt: Date = new Date()
): LongTermNote | null {
  const trimmed = content.trim()
  if (!trimmed) return null
  const snapshot = JSON.stringify(userData)
  const note: LongTermNote = { content: trimmed, updatedAt: updatedAt.toISOString() }
  userData.notes[problemId] = note
  return commitOrRollback(snapshot) ? note : null
}

/** 删除长期笔记；失败时回滚并返回 false */
export function deleteNote(problemId: string): boolean {
  if (!(problemId in userData.notes)) return false
  const snapshot = JSON.stringify(userData)
  delete userData.notes[problemId]
  return commitOrRollback(snapshot)
}
