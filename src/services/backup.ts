import type { AppSettings, LongTermNote, StudyRecord, UserData } from '../types/user'
import { validateUserDataShape } from './validation'

export const BACKUP_APP_ID = 'leetcode-hot100-tracker'

/** JSON 备份文件结构（导出内容；导入时按此结构校验） */
export interface BackupFile {
  app: string
  schemaVersion: number
  exportedAt: string
  settings: AppSettings
  records: Record<string, StudyRecord[]>
  notes: Record<string, LongTermNote>
}

export interface BackupSummary {
  exportedAt: string | null
  targetReps: number
  recordCount: number
  noteCount: number
}

export type BackupParseResult =
  | { ok: true; data: UserData; summary: BackupSummary }
  | { ok: false; errors: string[] }

const pad = (n: number): string => String(n).padStart(2, '0')

/** 本地日期 `YYYY-MM-DD` */
export function localDateStamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function exportBackupFileName(now: Date = new Date()): string {
  return `leetcode-hot100-backup-${localDateStamp(now)}.json`
}

/** 构造导出 JSON 对象（深拷贝，不包含响应式引用） */
export function buildBackupObject(data: UserData, now: Date = new Date()): BackupFile {
  return {
    app: BACKUP_APP_ID,
    schemaVersion: data.schemaVersion,
    exportedAt: now.toISOString(),
    settings: { targetReps: data.settings.targetReps },
    records: JSON.parse(JSON.stringify(data.records)) as Record<string, StudyRecord[]>,
    notes: JSON.parse(JSON.stringify(data.notes)) as Record<string, LongTermNote>
  }
}

/** 导出并触发浏览器下载，返回文件名 */
export function exportBackupFile(data: UserData, now: Date = new Date()): string {
  const payload = buildBackupObject(data, now)
  const filename = exportBackupFileName(now)
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  return filename
}

/** 解析备份文本：JSON 语法 → 应用标识 → 数据版本 → 字段类型 / 题目 ID / 记录结构 */
export function parseBackupText(text: string): BackupParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['文件不是有效的 JSON，无法解析'] }
  }
  return validateBackupPayload(parsed)
}

/** 校验已解析的备份对象（不做自动合并；完整替换） */
export function validateBackupPayload(input: unknown): BackupParseResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, errors: ['备份文件格式错误：根节点应为对象'] }
  }
  const record = input as Record<string, unknown>
  const errors: string[] = []

  if (record.app !== BACKUP_APP_ID) {
    errors.push('不是本应用导出的备份文件（app 标识不匹配）')
  }

  let exportedAt: string | null = null
  if (record.exportedAt !== undefined) {
    if (
      typeof record.exportedAt !== 'string' ||
      Number.isNaN(new Date(record.exportedAt).getTime())
    ) {
      errors.push('导出时间（exportedAt）无效')
    } else {
      exportedAt = new Date(record.exportedAt).toISOString()
    }
  }

  const shape = validateUserDataShape(input)
  if (!shape.ok) return { ok: false, errors: [...errors, ...shape.errors] }
  if (errors.length > 0) return { ok: false, errors }

  const recordCount = Object.values(shape.data.records).reduce(
    (sum, list) => sum + list.length,
    0
  )
  const noteCount = Object.keys(shape.data.notes).length
  return {
    ok: true,
    data: shape.data,
    summary: {
      exportedAt,
      targetReps: shape.data.settings.targetReps,
      recordCount,
      noteCount
    }
  }
}
