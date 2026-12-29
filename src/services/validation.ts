import { PROBLEMS } from '../data/hot100'
import type { LongTermNote, StudyRecord, UserData } from '../types/user'
import { USER_DATA_SCHEMA_VERSION } from '../types/user'
import { isValidTarget } from '../utils/progress'

export type ValidationResult =
  | { ok: true; data: UserData }
  | { ok: false; errors: string[] }

const PROBLEM_ID_SET = new Set(PROBLEMS.map((p) => p.id))
const MAX_ERRORS = 30

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isValidDateString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0 && !Number.isNaN(new Date(v).getTime())
}

/**
 * 校验用户数据结构（LocalStorage 读取与 JSON 导入共用）。
 * 校验项：根对象、数据版本、字段类型、题目 ID、刷题记录结构、笔记结构。
 * 通过后返回一份规范化（只含已知字段）的新对象。
 */
export function validateUserDataShape(input: unknown): ValidationResult {
  const errors: string[] = []
  const push = (msg: string) => {
    if (errors.length < MAX_ERRORS) errors.push(msg)
  }

  if (!isPlainObject(input)) {
    return { ok: false, errors: ['数据格式错误：根节点应为对象'] }
  }

  // schemaVersion
  const version = input.schemaVersion
  if (version === undefined || version === null) {
    push('缺少数据版本字段（schemaVersion）')
  } else if (typeof version !== 'number' || !Number.isInteger(version)) {
    push('数据版本字段（schemaVersion）应为整数')
  } else if (version !== USER_DATA_SCHEMA_VERSION) {
    push(`不支持的数据版本：${version}（当前仅支持版本 ${USER_DATA_SCHEMA_VERSION}）`)
  }

  // settings
  let targetReps = 0
  if (!isPlainObject(input.settings)) {
    push('缺少设置对象（settings）')
  } else if (!isValidTarget(input.settings.targetReps)) {
    push('全局目标次数（settings.targetReps）应为正整数')
  } else {
    targetReps = input.settings.targetReps
  }

  // records
  const records: Record<string, StudyRecord[]> = {}
  const seenRecordIds = new Set<string>()
  if (!isPlainObject(input.records)) {
    push('刷题记录（records）格式错误：应为以题目 ID 为键的对象')
  } else {
    for (const [problemId, list] of Object.entries(input.records)) {
      if (!PROBLEM_ID_SET.has(problemId)) {
        push(`刷题记录包含未知题目 ID：${problemId}`)
        continue
      }
      if (!Array.isArray(list)) {
        push(`题目 ${problemId} 的刷题记录应为数组`)
        continue
      }
      const clean: StudyRecord[] = []
      list.forEach((item, idx) => {
        const label = `题目 ${problemId} 的第 ${idx + 1} 条记录`
        if (!isPlainObject(item)) {
          push(`${label}应为对象`)
          return
        }
        if (typeof item.id !== 'string' || item.id.trim().length === 0) {
          push(`${label}缺少有效 id`)
          return
        }
        if (seenRecordIds.has(item.id)) {
          push(`刷题记录存在重复 id：${item.id}`)
          return
        }
        if (!isValidDateString(item.completedAt)) {
          push(`${label}的完成时间（completedAt）无效`)
          return
        }
        seenRecordIds.add(item.id)
        clean.push({ id: item.id, completedAt: new Date(item.completedAt).toISOString() })
      })
      records[problemId] = clean
    }
  }

  // notes
  const notes: Record<string, LongTermNote> = {}
  if (!isPlainObject(input.notes)) {
    push('长期笔记（notes）格式错误：应为以题目 ID 为键的对象')
  } else {
    for (const [problemId, raw] of Object.entries(input.notes)) {
      if (!PROBLEM_ID_SET.has(problemId)) {
        push(`长期笔记包含未知题目 ID：${problemId}`)
        continue
      }
      if (!isPlainObject(raw)) {
        push(`题目 ${problemId} 的笔记应为对象`)
        continue
      }
      if (typeof raw.content !== 'string' || raw.content.trim().length === 0) {
        push(`题目 ${problemId} 的笔记内容（content）应为非空字符串`)
        continue
      }
      if (!isValidDateString(raw.updatedAt)) {
        push(`题目 ${problemId} 的笔记最后编辑时间（updatedAt）无效`)
        continue
      }
      notes[problemId] = {
        content: raw.content.trim(),
        updatedAt: new Date(raw.updatedAt).toISOString()
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors }

  return {
    ok: true,
    data: {
      schemaVersion: USER_DATA_SCHEMA_VERSION,
      settings: { targetReps },
      records,
      notes
    }
  }
}
