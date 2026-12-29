import type { StudyRecord } from '../types/user'

/** 该题的刷题记录条数 */
export function repsOf(records: readonly StudyRecord[] | undefined | null): number {
  return records ? records.length : 0
}

/** 完成判定：记录数 >= 全局目标次数（超过目标仍算已完成） */
export function isProblemCompleted(
  records: readonly StudyRecord[] | undefined | null,
  target: number
): boolean {
  return target > 0 && repsOf(records) >= target
}

/** 已点亮（已完成）题目数 */
export function countCompleted(
  problemIds: readonly string[],
  recordsByProblem: Readonly<Record<string, readonly StudyRecord[] | undefined>>,
  target: number
): number {
  let count = 0
  for (const id of problemIds) {
    if (isProblemCompleted(recordsByProblem[id], target)) count++
  }
  return count
}

/** 整体完成率（百分比整数）：已完成题目数 / 总数 * 100 */
export function completionRate(completed: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((completed / total) * 100)
}

/** 目标次数合法性：正整数 */
export function isValidTarget(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}
