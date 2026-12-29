import { describe, expect, it } from 'vitest'
import { prismColorAt } from './prism'

describe('prismColorAt 光谱取色', () => {
  it('锚点位置返回锚点颜色', () => {
    expect(prismColorAt(0)).toBe('rgb(255,46,126)')
    expect(prismColorAt(15)).toBe('rgb(255,90,31)')
    expect(prismColorAt(30)).toBe('rgb(255,208,40)')
    expect(prismColorAt(55)).toBe('rgb(20,200,138)')
    expect(prismColorAt(75)).toBe('rgb(22,199,232)')
    expect(prismColorAt(90)).toBe('rgb(122,59,255)')
  })

  it('首尾闭环并支持越界回绕', () => {
    expect(prismColorAt(100)).toBe(prismColorAt(0))
    expect(prismColorAt(-1)).toBe(prismColorAt(99))
    expect(prismColorAt(199)).toBe(prismColorAt(99))
  })

  it('任意索引都输出合法 rgb 字符串', () => {
    for (let i = 0; i < 100; i++) {
      expect(prismColorAt(i)).toMatch(/^rgb\(\d{1,3},\d{1,3},\d{1,3}\)$/)
    }
  })
})
