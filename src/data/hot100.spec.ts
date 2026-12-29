import { describe, expect, it } from 'vitest'
import { CATEGORIES, PROBLEMS, HOT100_SOURCE_URL } from './hot100'

/**
 * 官方题单锚点（核验日期 2026-12-30）。
 * 若官方题单调整，需重新核验并同步更新 hot100.ts 与本测试。
 */
const EXPECTED_CATEGORIES = [
  '哈希',
  '双指针',
  '滑动窗口',
  '子串',
  '普通数组',
  '矩阵',
  '链表',
  '二叉树',
  '图论',
  '回溯',
  '二分查找',
  '栈',
  '堆',
  '贪心算法',
  '动态规划',
  '多维动态规划',
  '技巧'
]

const EXPECTED_SIZES = [3, 4, 2, 3, 5, 4, 14, 15, 4, 8, 6, 5, 3, 4, 10, 5, 5]

const slugsOf = (categoryId: string) =>
  PROBLEMS.filter((p) => p.categoryId === categoryId)
    .sort((a, b) => a.orderInCategory - b.orderInCategory)
    .map((p) => p.slug)

describe('Hot 100 静态题库', () => {
  it('数据来源为官方学习计划页面', () => {
    expect(HOT100_SOURCE_URL).toBe('https://leetcode.cn/studyplan/top-100-liked/')
  })

  it('分类数量、名称与顺序与官方一致', () => {
    expect(CATEGORIES).toHaveLength(17)
    expect(CATEGORIES.map((c) => c.name)).toEqual(EXPECTED_CATEGORIES)
    expect(CATEGORIES.map((c) => c.order)).toEqual(
      Array.from({ length: 17 }, (_, i) => i + 1)
    )
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(17)
  })

  it('题目总数恰好为 100', () => {
    expect(PROBLEMS).toHaveLength(100)
  })

  it('每道题必填字段完整，ID / slug / 题号全局唯一', () => {
    for (const p of PROBLEMS) {
      expect(p.id).toBe(`lc-${p.leetcodeId}-${p.slug}`)
      expect(p.title.trim().length).toBeGreaterThan(0)
      expect(p.titleEn.trim().length).toBeGreaterThan(0)
      expect(p.slug.trim().length).toBeGreaterThan(0)
      expect(p.url).toBe(`https://leetcode.cn/problems/${p.slug}/`)
      expect(p.leetcodeId).toBeGreaterThan(0)
    }
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(100)
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(100)
    expect(new Set(PROBLEMS.map((p) => p.leetcodeId)).size).toBe(100)
  })

  it('每道题的分类引用有效，分类顺序与分类表一致', () => {
    const byId = new Map(CATEGORIES.map((c) => [c.id, c]))
    for (const p of PROBLEMS) {
      const cat = byId.get(p.categoryId)
      expect(cat, `${p.id} 的分类 ${p.categoryId} 不存在`).toBeDefined()
      expect(p.categoryOrder).toBe(cat!.order)
    }
  })

  it('各分类题量正确，且分类内顺序从 1 连续递增', () => {
    for (const cat of CATEGORIES) {
      const inCat = PROBLEMS.filter((p) => p.categoryId === cat.id)
      expect(inCat.length, `分类「${cat.name}」题量异常`).toBe(
        EXPECTED_SIZES[cat.order - 1]
      )
      const orders = inCat.map((p) => p.orderInCategory).sort((a, b) => a - b)
      expect(orders).toEqual(Array.from({ length: inCat.length }, (_, i) => i + 1))
    }
    expect(EXPECTED_SIZES.reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('PROBLEMS 数组本身严格按官方全局顺序排列（分类顺序 → 分类内顺序）', () => {
    for (let i = 1; i < PROBLEMS.length; i++) {
      const prev = PROBLEMS[i - 1]
      const cur = PROBLEMS[i]
      const key = (p: (typeof PROBLEMS)[number]) =>
        p.categoryOrder * 1000 + p.orderInCategory
      expect(key(cur)).toBeGreaterThan(key(prev))
    }
  })

  it('官方锚点抽查', () => {
    // 全局首尾
    expect(PROBLEMS[0]).toMatchObject({ leetcodeId: 1, title: '两数之和', slug: 'two-sum' })
    expect(PROBLEMS[99]).toMatchObject({
      leetcodeId: 287,
      title: '寻找重复数',
      slug: 'find-the-duplicate-number'
    })

    // 分类内容锚点
    expect(slugsOf('hash')).toEqual([
      'two-sum',
      'group-anagrams',
      'longest-consecutive-sequence'
    ])
    expect(slugsOf('two-pointers')).toEqual([
      'move-zeroes',
      'container-with-most-water',
      '3sum',
      'trapping-rain-water'
    ])
    expect(slugsOf('sliding-window')).toEqual([
      'longest-substring-without-repeating-characters',
      'find-all-anagrams-in-a-string'
    ])
    expect(slugsOf('substring')).toEqual([
      'subarray-sum-equals-k',
      'sliding-window-maximum',
      'minimum-window-substring'
    ])
    expect(slugsOf('array')).toEqual([
      'maximum-subarray',
      'merge-intervals',
      'rotate-array',
      'product-of-array-except-self',
      'first-missing-positive'
    ])
    expect(slugsOf('matrix')).toEqual([
      'set-matrix-zeroes',
      'spiral-matrix',
      'rotate-image',
      'search-a-2d-matrix-ii'
    ])
    // 链表：首尾 + 题量 14
    const linked = slugsOf('linked-list')
    expect(linked).toHaveLength(14)
    expect(linked[0]).toBe('intersection-of-two-linked-lists')
    expect(linked[13]).toBe('lru-cache')
    // 二叉树：首尾 + 题量 15
    const tree = slugsOf('binary-tree')
    expect(tree).toHaveLength(15)
    expect(tree[0]).toBe('binary-tree-inorder-traversal')
    expect(tree[14]).toBe('binary-tree-maximum-path-sum')
    expect(slugsOf('graph')).toEqual([
      'number-of-islands',
      'rotting-oranges',
      'course-schedule',
      'implement-trie-prefix-tree'
    ])
    expect(slugsOf('backtracking')).toEqual([
      'permutations',
      'subsets',
      'letter-combinations-of-a-phone-number',
      'combination-sum',
      'generate-parentheses',
      'word-search',
      'palindrome-partitioning',
      'n-queens'
    ])
    expect(slugsOf('binary-search')).toEqual([
      'search-insert-position',
      'search-a-2d-matrix',
      'find-first-and-last-position-of-element-in-sorted-array',
      'search-in-rotated-sorted-array',
      'find-minimum-in-rotated-sorted-array',
      'median-of-two-sorted-arrays'
    ])
    expect(slugsOf('stack')).toEqual([
      'valid-parentheses',
      'min-stack',
      'decode-string',
      'daily-temperatures',
      'largest-rectangle-in-histogram'
    ])
    expect(slugsOf('heap')).toEqual([
      'kth-largest-element-in-an-array',
      'top-k-frequent-elements',
      'find-median-from-data-stream'
    ])
    expect(slugsOf('greedy')).toEqual([
      'best-time-to-buy-and-sell-stock',
      'jump-game',
      'jump-game-ii',
      'partition-labels'
    ])
    const dp = slugsOf('dynamic-programming')
    expect(dp).toHaveLength(10)
    expect(dp[0]).toBe('climbing-stairs')
    expect(dp[9]).toBe('longest-valid-parentheses')
    expect(slugsOf('multidimensional-dp')).toEqual([
      'unique-paths',
      'minimum-path-sum',
      'longest-palindromic-substring',
      'longest-common-subsequence',
      'edit-distance'
    ])
    expect(slugsOf('tricks')).toEqual([
      'single-number',
      'majority-element',
      'sort-colors',
      'next-permutation',
      'find-the-duplicate-number'
    ])
  })
})
