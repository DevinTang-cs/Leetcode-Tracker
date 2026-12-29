const pad = (n: number): string => String(n).padStart(2, '0')

/** 将 ISO 时间字符串格式化为本地时间 `YYYY-MM-DD HH:mm` */
export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** ISO 时间字符串 → `<input type="datetime-local">` 的本地时间值 `YYYY-MM-DDTHH:mm` */
export function toDateTimeLocalValue(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * `<input type="datetime-local">` 的本地时间值 → ISO UTC 字符串（可入库）。
 * 按浏览器本地时区解析；空值或非法值返回 null。
 */
export function fromDateTimeLocalValue(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}
