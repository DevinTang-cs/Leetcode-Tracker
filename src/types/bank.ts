/**
 * 题库静态数据类型（只读）。
 * 用户产生的数据（刷题记录、笔记、设置）类型将在后续阶段单独定义，与此严格分离。
 */

export interface Category {
  /** 稳定的内部 ID（英文短名），如 "hash" */
  id: string
  /** 官方分类名称，如 "哈希" */
  name: string
  /** 官方分类顺序，从 1 开始 */
  order: number
}

export interface Problem {
  /** 稳定唯一 ID：lc-{题号}-{slug}，如 "lc-1-two-sum" */
  id: string
  /** 官方题目题号（questionFrontendId） */
  leetcodeId: number
  /** 官方中文题目名 */
  title: string
  /** 官方英文题目名 */
  titleEn: string
  /** LeetCode titleSlug（稳定标识） */
  slug: string
  /** 题目页链接：https://leetcode.cn/problems/{slug}/ */
  url: string
  /** 所属分类 ID */
  categoryId: string
  /** 所属分类顺序（1–17） */
  categoryOrder: number
  /** 分类内顺序，从 1 开始 */
  orderInCategory: number
}
