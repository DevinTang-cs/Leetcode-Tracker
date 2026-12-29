/**
 * 用户数据（与静态题库分离）。所有字段都会纳入 LocalStorage 持久化与 JSON 导出。
 */

export interface StudyRecord {
  /** 稳定唯一 ID */
  id: string
  /** 完成时间：ISO 8601 UTC 字符串（new Date().toISOString()） */
  completedAt: string
}

export interface LongTermNote {
  /** 笔记正文（纯文本，每题只保留一份，不保存历史） */
  content: string
  /** 最后编辑时间：ISO 8601 UTC 字符串 */
  updatedAt: string
}

export interface AppSettings {
  /** 全局目标刷题次数（正整数，所有题目共用） */
  targetReps: number
}

export interface UserData {
  /** 数据结构版本，为未来升级留空间 */
  schemaVersion: number
  settings: AppSettings
  /** problemId -> 刷题记录列表 */
  records: Record<string, StudyRecord[]>
  /** problemId -> 长期笔记 */
  notes: Record<string, LongTermNote>
}

export const USER_DATA_SCHEMA_VERSION = 1
export const DEFAULT_TARGET_REPS = 3
