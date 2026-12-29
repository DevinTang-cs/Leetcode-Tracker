/** 百瓣虹彩环的光谱取色：沿环索引在 6 个锚点色之间线性插值（粉→橙→黄→绿→青→紫→粉） */

export interface PrismAnchor {
  /** 0–100 的环上位置 */
  at: number
  rgb: readonly [number, number, number]
}

export const PRISM_ANCHORS: readonly PrismAnchor[] = [
  { at: 0, rgb: [255, 46, 126] }, // 荧光粉/玫红 #FF2E7E
  { at: 15, rgb: [255, 90, 31] }, // 橙红 #FF5A1F
  { at: 30, rgb: [255, 208, 40] }, // 亮黄 #FFD028
  { at: 55, rgb: [20, 200, 138] }, // 翠绿 #14D08A
  { at: 75, rgb: [22, 199, 232] }, // 青蓝 #16C7E8
  { at: 90, rgb: [122, 59, 255] }, // 紫 #7A3BFF
  { at: 100, rgb: [255, 46, 126] } // 回到粉，形成闭环
]

export function prismColorAt(index: number, total = 100): string {
  const safeTotal = total > 0 ? total : 100
  const wrapped = ((index % safeTotal) + safeTotal) % safeTotal
  const t = (wrapped / safeTotal) * PRISM_ANCHORS[PRISM_ANCHORS.length - 1].at
  for (let k = 0; k < PRISM_ANCHORS.length - 1; k++) {
    const a = PRISM_ANCHORS[k]
    const b = PRISM_ANCHORS[k + 1]
    if (t >= a.at && t <= b.at) {
      const f = b.at === a.at ? 0 : (t - a.at) / (b.at - a.at)
      const r = Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * f)
      const g = Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * f)
      const bl = Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * f)
      return `rgb(${r},${g},${bl})`
    }
  }
  return 'rgb(255,46,126)'
}
