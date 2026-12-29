import { reactive } from 'vue'

export type ToastTone = 'success' | 'error'

export interface ToastState {
  visible: boolean
  message: string
  tone: ToastTone
}

export const toast = reactive<ToastState>({
  visible: false,
  message: '',
  tone: 'success'
})

let timer: ReturnType<typeof setTimeout> | undefined

/**
 * 显示轻量提示。duration <= 0 时不自动消失（用于存储写入失败等必须被看到的错误）。
 */
export function showToast(message: string, tone: ToastTone = 'success', duration = 2600): void {
  toast.message = message
  toast.tone = tone
  toast.visible = true
  if (timer) clearTimeout(timer)
  if (duration > 0) {
    timer = setTimeout(() => {
      toast.visible = false
    }, duration)
  }
}

export function hideToast(): void {
  if (timer) clearTimeout(timer)
  toast.visible = false
}
