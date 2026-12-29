import type { UserData } from '../types/user'
import { validateUserDataShape } from './validation'

export const STORAGE_KEY = 'leetcode-hot100-tracker:user-data'
/** 当主数据无法解析/校验失败时，原始字符串会保存在此键下，避免被后续写入覆盖而无从排查 */
export const UNREADABLE_BACKUP_KEY = 'leetcode-hot100-tracker:unreadable-backup'

export type LoadStoredResult =
  | { status: 'empty' }
  | { status: 'ok'; data: UserData }
  | { status: 'error'; error: string }

export type SaveResult = { ok: true } | { ok: false; error: string }

function keepUnreadableBackup(raw: string): void {
  try {
    if (!localStorage.getItem(UNREADABLE_BACKUP_KEY)) {
      localStorage.setItem(UNREADABLE_BACKUP_KEY, raw)
    }
  } catch {
    // 无法保存副本时忽略，不影响主流程
  }
}

/** 读取并校验 LocalStorage 中的用户数据（集中封装，禁止组件直接访问 LocalStorage） */
export function loadStoredUserData(): LoadStoredResult {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'error', error: '无法访问浏览器本地存储' }
  }
  if (raw === null) return { status: 'empty' }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    keepUnreadableBackup(raw)
    return { status: 'error', error: '本地数据不是有效的 JSON' }
  }

  const result = validateUserDataShape(parsed)
  if (!result.ok) {
    keepUnreadableBackup(raw)
    const extra = result.errors.length > 1 ? `（共 ${result.errors.length} 个问题）` : ''
    return { status: 'error', error: `${result.errors[0]}${extra}` }
  }
  return { status: 'ok', data: result.data }
}

/** 写入用户数据；失败时返回明确原因（由调用方回滚并提示，不得静默成功） */
export function saveUserData(data: UserData): SaveResult {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return { ok: true }
  } catch (e) {
    const name = (e as { name?: string } | null)?.name ?? ''
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return { ok: false, error: '浏览器本地存储空间不足' }
    }
    return { ok: false, error: '浏览器本地存储不可用（可能被禁用）' }
  }
}
