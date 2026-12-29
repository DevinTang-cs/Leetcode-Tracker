<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Archive,
  ChevronDown,
  Download,
  Target,
  TriangleAlert,
  Upload,
  X
} from 'lucide-vue-next'
import {
  bumpUiEpoch,
  replaceUserData,
  setTargetReps,
  targetReps,
  userData
} from '../stores/tracker'
import { isValidTarget } from '../utils/progress'
import { formatDateTime } from '../utils/datetime'
import { showToast } from '../composables/useToast'
import { exportBackupFile, parseBackupText, type BackupSummary } from '../services/backup'
import type { UserData } from '../types/user'

type PopName = 'goal' | 'backup'

const openPop = ref<PopName | null>(null)
const choice = ref<'3' | '5' | 'custom'>('3')
const customValue = ref<number | string>(3)
const goalError = ref('')

function togglePop(name: PopName) {
  goalError.value = ''
  if (name === 'goal') {
    const cur = targetReps.value
    if (cur === 3) {
      choice.value = '3'
      customValue.value = 3
    } else if (cur === 5) {
      choice.value = '5'
      customValue.value = 5
    } else {
      choice.value = 'custom'
      customValue.value = cur
    }
  }
  openPop.value = openPop.value === name ? null : name
}

function closePop() {
  openPop.value = null
}

function pickPreset(n: 3 | 5) {
  choice.value = n === 3 ? '3' : '5'
  customValue.value = n
  goalError.value = ''
}

function onCustomInput() {
  choice.value = 'custom'
  goalError.value = ''
}

function saveGoal() {
  const raw = choice.value === 'custom' ? Number(customValue.value) : Number(choice.value)
  if (!isValidTarget(raw)) {
    goalError.value = '请输入正整数（≥ 1）'
    return
  }
  const changed = raw !== targetReps.value
  const ok = setTargetReps(raw) // 写入失败时 store 会回滚并弹出错误提示
  closePop()
  if (ok && changed) showToast(`目标已更新：每题 ${raw} 次`)
}

/* ============ 导出 / 导入备份 ============ */
type ImportState =
  | { stage: 'idle' }
  | { stage: 'confirm'; fileName: string; summary: BackupSummary; data: UserData }
  | { stage: 'invalid'; fileName: string; errors: string[] }

const importState = ref<ImportState>({ stage: 'idle' })
const fileInput = ref<HTMLInputElement | null>(null)
const MAX_VISIBLE_ERRORS = 6

const confirmState = computed(() =>
  importState.value.stage === 'confirm' ? importState.value : null
)
const invalidState = computed(() =>
  importState.value.stage === 'invalid' ? importState.value : null
)
const visibleErrors = computed(() =>
  invalidState.value ? invalidState.value.errors.slice(0, MAX_VISIBLE_ERRORS) : []
)
const hiddenErrorCount = computed(() =>
  invalidState.value ? Math.max(0, invalidState.value.errors.length - MAX_VISIBLE_ERRORS) : 0
)
const summaryExportedAt = computed(() => {
  const s = confirmState.value
  if (s && s.summary.exportedAt) return formatDateTime(s.summary.exportedAt)
  return '未知'
})

function closeImportDialog() {
  importState.value = { stage: 'idle' }
}

/* 弹窗打开时把焦点放到安全按钮上（取消 / 知道了），避免误触破坏性操作 */
const modalSafeBtn = ref<HTMLButtonElement | null>(null)
watch(
  () => importState.value.stage,
  async (stage) => {
    if (stage === 'confirm' || stage === 'invalid') {
      await nextTick()
      modalSafeBtn.value?.focus()
    }
  }
)

function onExport() {
  closePop()
  const filename = exportBackupFile(userData)
  showToast(`已导出 ${filename}`)
}

function onPickImport() {
  closePop()
  fileInput.value?.click()
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files && input.files[0]
  input.value = '' // 允许再次选择同一个文件
  if (!file) return
  let text: string
  try {
    text = await file.text()
  } catch {
    importState.value = {
      stage: 'invalid',
      fileName: file.name,
      errors: ['无法读取文件内容，请重试']
    }
    return
  }
  const result = parseBackupText(text)
  if (result.ok) {
    importState.value = {
      stage: 'confirm',
      fileName: file.name,
      summary: result.summary,
      data: result.data
    }
  } else {
    importState.value = { stage: 'invalid', fileName: file.name, errors: result.errors }
  }
}

function confirmImport() {
  const s = confirmState.value
  if (!s) return
  const ok = replaceUserData(s.data)
  importState.value = { stage: 'idle' }
  if (ok) {
    bumpUiEpoch() // 重置手风琴等界面本地状态，保证展示一致
    showToast('导入成功，已恢复全部刷题进度与笔记')
  }
  // 失败时 replaceUserData 已回滚并提示，原数据保持不变
}

/* ============ 全局监听 ============ */
function onDocClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (!target || !target.closest('.pop-wrap')) closePop()
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    closePop()
    closeImportDialog()
  }
}
onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="#top">
        <span class="brand-mark"><span class="grad-text">100</span></span>
        <span class="brand-text">
          <span class="brand-name grad-text">HOT 100</span>
          <span class="brand-sub">刷题记录</span>
        </span>
      </a>

      <div class="top-actions">
        <!-- 全局目标次数 -->
        <div class="pop-wrap">
          <button
            class="pill-btn"
            type="button"
            aria-haspopup="true"
            :aria-expanded="openPop === 'goal'"
            @click.stop="togglePop('goal')"
          >
            <Target :size="18" aria-hidden="true" />
            每题目标 <strong>{{ targetReps }} 次</strong>
            <ChevronDown class="pill-chev" :size="14" aria-hidden="true" />
          </button>
          <div
            v-if="openPop === 'goal'"
            class="popover"
            role="dialog"
            aria-label="设置全局目标次数"
          >
            <div class="pop-title">全局目标次数</div>
            <p class="pop-desc">一道题刷满几次才算「已点亮」？所有题目共用这个目标。</p>
            <div class="goal-opts">
              <button
                class="goal-opt"
                :class="{ active: choice === '3' }"
                type="button"
                @click="pickPreset(3)"
              >
                3 次
              </button>
              <button
                class="goal-opt"
                :class="{ active: choice === '5' }"
                type="button"
                @click="pickPreset(5)"
              >
                5 次
              </button>
              <label class="goal-custom" :class="{ active: choice === 'custom' }">
                自定义
                <input
                  v-model.number="customValue"
                  type="number"
                  min="1"
                  step="1"
                  aria-label="自定义目标次数"
                  @focus="choice = 'custom'"
                  @input="onCustomInput"
                />
                次
              </label>
            </div>
            <p v-if="goalError" class="pop-error" role="alert">{{ goalError }}</p>
            <p class="pop-note">
              修改目标只会重新判定点亮状态，不会改动或删除任何刷题记录。
            </p>
            <div class="pop-actions">
              <button class="btn btn-ghost" type="button" @click="closePop">取消</button>
              <button class="btn btn-primary btn-sm" type="button" @click="saveGoal">
                保存目标
              </button>
            </div>
          </div>
        </div>

        <!-- 数据备份 -->
        <div class="pop-wrap">
          <button
            class="pill-btn pill-dark"
            type="button"
            aria-haspopup="true"
            :aria-expanded="openPop === 'backup'"
            @click.stop="togglePop('backup')"
          >
            <Archive :size="18" aria-hidden="true" />
            数据备份
            <ChevronDown class="pill-chev" :size="14" aria-hidden="true" />
          </button>
          <div
            v-if="openPop === 'backup'"
            class="popover pop-menu"
            role="menu"
            aria-label="数据备份"
          >
            <button class="menu-item" type="button" role="menuitem" @click="onExport">
              <span class="menu-ico"><Download :size="18" aria-hidden="true" /></span>
              <span>
                <strong>导出备份</strong>
                <small>下载 leetcode-hot100-backup-YYYY-MM-DD.json</small>
              </span>
            </button>
            <button class="menu-item" type="button" role="menuitem" @click="onPickImport">
              <span class="menu-ico menu-ico-import"><Upload :size="18" aria-hidden="true" /></span>
              <span>
                <strong>导入备份</strong>
                <small>从 JSON 文件恢复，完整替换当前数据</small>
              </span>
            </button>
            <p class="pop-hint">导出不会修改数据；导入会在确认后完整替换当前数据</p>
          </div>
        </div>
      </div>
    </div>
    <input
      ref="fileInput"
      class="file-input"
      type="file"
      accept=".json,application/json"
      tabindex="-1"
      aria-hidden="true"
      @change="onFileChange"
    />
  </header>

  <!-- 导入确认弹窗 -->
  <template v-if="confirmState">
    <div class="overlay" @click="closeImportDialog"></div>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="importTitle">
      <div class="modal-head">
        <span class="modal-badge"><Upload :size="20" aria-hidden="true" /></span>
        <div class="modal-titles">
          <h3 id="importTitle">确认导入备份？</h3>
          <p class="modal-file">{{ confirmState.fileName }}</p>
        </div>
        <button class="modal-x" type="button" aria-label="关闭" @click="closeImportDialog">
          <X :size="18" aria-hidden="true" />
        </button>
      </div>
      <dl class="import-sum">
        <div><dt>导出时间</dt><dd>{{ summaryExportedAt }}</dd></div>
        <div><dt>目标次数</dt><dd>{{ confirmState.summary.targetReps }} 次</dd></div>
        <div><dt>刷题记录</dt><dd>{{ confirmState.summary.recordCount }} 条</dd></div>
        <div><dt>长期笔记</dt><dd>{{ confirmState.summary.noteCount }} 条</dd></div>
      </dl>
      <div class="warn-box">
        <TriangleAlert class="warn-ico" :size="18" aria-hidden="true" />
        <p>
          <strong>导入会完整替换当前本地数据。</strong>这台电脑上现有的 100 道题进度与笔记都会被覆盖，且无法撤销。
        </p>
      </div>
      <div class="modal-actions">
        <button
          ref="modalSafeBtn"
          class="btn btn-ghost modal-btn"
          type="button"
          @click="closeImportDialog"
        >
          取消，保留当前数据
        </button>
        <button class="btn btn-dark" type="button" @click="confirmImport">确认替换</button>
      </div>
    </div>
  </template>

  <!-- 校验失败弹窗 -->
  <template v-else-if="invalidState">
    <div class="overlay" @click="closeImportDialog"></div>
    <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="importErrTitle">
      <div class="modal-head">
        <span class="modal-badge modal-badge-err">
          <TriangleAlert :size="20" aria-hidden="true" />
        </span>
        <div class="modal-titles">
          <h3 id="importErrTitle">这个备份文件用不了</h3>
          <p class="modal-file">{{ invalidState.fileName }}</p>
        </div>
        <button class="modal-x" type="button" aria-label="关闭" @click="closeImportDialog">
          <X :size="18" aria-hidden="true" />
        </button>
      </div>
      <ul class="error-list">
        <li v-for="(err, i) in visibleErrors" :key="i">{{ err }}</li>
        <li v-if="hiddenErrorCount > 0" class="error-more">…以及另外 {{ hiddenErrorCount }} 个问题</li>
      </ul>
      <p class="error-note">原有数据未受影响，当前本地进度与笔记保持不变。</p>
      <div class="modal-actions">
        <button ref="modalSafeBtn" class="btn btn-dark" type="button" @click="closeImportDialog">
          知道了
        </button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 60;
  background: rgba(246, 243, 252, 0.86);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(30, 11, 59, 0.08);
}
.topbar-inner {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 32px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.file-input {
  display: none;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  flex: none;
}
.brand-mark {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 1.5px solid transparent;
  background:
    linear-gradient(#fff, #fff) padding-box,
    var(--holo) border-box;
  box-shadow: 0 8px 18px -8px rgba(255, 46, 126, 0.5);
  display: grid;
  place-items: center;
  transform: rotate(-5deg);
}
.brand-mark span {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.3px;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.brand-name {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 16px;
  letter-spacing: 0.5px;
  white-space: nowrap;
}
.brand-sub {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ink-2);
  letter-spacing: 2.5px;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.pop-wrap {
  position: relative;
}
.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  white-space: nowrap;
  padding: 9px 15px;
  border-radius: 999px;
  border: 1.5px solid transparent;
  background:
    linear-gradient(#fff, #fff) padding-box,
    var(--holo-line) border-box;
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  box-shadow: 0 8px 18px -12px rgba(122, 59, 255, 0.45);
  transition:
    transform 0.14s var(--ease-out),
    box-shadow 0.14s var(--ease-out);
}
.pill-btn strong {
  font-weight: 900;
  color: var(--pink);
}
.pill-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 22px -12px rgba(255, 46, 126, 0.55);
}
.pill-btn:active {
  transform: translateY(1px);
}
.pill-chev {
  transition: transform 0.2s var(--ease-out);
}
.pill-btn[aria-expanded='true'] .pill-chev {
  transform: rotate(180deg);
}
.pill-dark {
  background: var(--ink);
  color: #fff;
  border: 1.5px solid var(--ink);
  box-shadow: 0 10px 20px -10px rgba(30, 11, 59, 0.55);
}
.pill-dark:hover {
  box-shadow: 0 14px 24px -10px rgba(30, 11, 59, 0.6);
}

.popover {
  position: absolute;
  right: 0;
  top: calc(100% + 12px);
  z-index: 80;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: var(--shadow-pop);
  padding: 20px 16px 16px;
  width: 320px;
  animation: popIn 0.18s var(--ease-out);
}
.popover::before {
  content: '';
  position: absolute;
  top: 0;
  left: 16px;
  right: 16px;
  height: 2.5px;
  border-radius: 2px;
  background: var(--holo-line);
}
@keyframes popIn {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.pop-title {
  font-size: 15px;
  font-weight: 900;
}
.pop-desc {
  margin: 6px 0 12px;
  font-size: 12.5px;
  color: var(--ink-2);
  line-height: 1.6;
}
.goal-opts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.goal-opt {
  cursor: pointer;
  padding: 7px 16px;
  border-radius: 999px;
  border: 1.5px solid #e3d9f6;
  background: var(--card);
  font-size: 13px;
  font-weight: 800;
  transition:
    background 0.14s,
    transform 0.14s,
    border-color 0.14s,
    box-shadow 0.14s;
}
.goal-opt:hover {
  transform: translateY(-1px);
  border-color: var(--violet);
}
.goal-opt.active {
  background: var(--grad-sunset);
  border-color: transparent;
  color: var(--ink);
  box-shadow: 0 8px 16px -8px rgba(255, 60, 110, 0.65);
}
.goal-custom {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  border: 1.5px dashed #d9cdf3;
  border-radius: 999px;
  padding: 5px 10px;
  transition: border-color 0.14s;
}
.goal-custom.active {
  border-style: solid;
  border-color: var(--violet);
}
.goal-custom input {
  width: 46px;
  border: 1.5px solid #ddd3f2;
  border-radius: 8px;
  padding: 2px 6px;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  color: var(--ink);
  background: #fff;
}
.goal-custom input:focus {
  outline: none;
  border-color: var(--violet);
}
.pop-error {
  margin: 10px 0 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--danger);
}
.pop-note {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--ink-3);
  line-height: 1.6;
}
.pop-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}

.pop-menu {
  width: 300px;
  padding: 14px 8px 10px;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  padding: 10px;
  border-radius: 12px;
  border: none;
  background: transparent;
  cursor: pointer;
  transition: background 0.14s;
}
.menu-item:hover {
  background: #f6f1ff;
}
.menu-ico {
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 11px;
  display: grid;
  place-items: center;
  color: var(--ink);
  background: linear-gradient(135deg, #ffe3ed, #ffeadf);
}
.menu-ico-import {
  background: linear-gradient(135deg, #e1f8fd, #e2fbf1);
}
.menu-item strong {
  display: block;
  font-size: 14px;
  font-weight: 800;
}
.menu-item small {
  display: block;
  font-size: 11.5px;
  color: var(--ink-2);
  line-height: 1.4;
  margin-top: 1px;
}
.pop-hint {
  margin: 4px 10px 0;
  font-size: 12px;
  color: var(--ink-3);
}

/* ============ 弹窗 ============ */
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(30, 11, 59, 0.45);
  z-index: 90;
  backdrop-filter: blur(3px);
}
.modal {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 100;
  width: min(480px, calc(100vw - 40px));
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 24px;
  box-shadow: var(--shadow-pop);
  padding: 24px;
  overflow: hidden;
  animation: modalIn 0.2s var(--ease-pop);
}
.modal::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--holo-line);
}
@keyframes modalIn {
  from {
    opacity: 0;
    transform: translate(-50%, -46%) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
.modal-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.modal-titles {
  min-width: 0;
}
.modal-badge {
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 13px;
  background: linear-gradient(135deg, #ffe3ed, #e4f8ff 55%, #fff4ce);
  display: grid;
  place-items: center;
  color: var(--ink);
}
.modal-badge-err {
  background: linear-gradient(135deg, #ffe1ec, #ffd6e4);
  color: var(--danger);
}
.modal-head h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
}
.modal-file {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ink-2);
  word-break: break-all;
}
.modal-x {
  margin-left: auto;
  align-self: flex-start;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: var(--ink-2);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.modal-x:hover {
  background: #f1ebff;
  color: var(--ink);
}
.import-sum {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 18px 0 0;
  padding: 0;
}
.import-sum div {
  background: #fbf8ff;
  border: 1px solid #eee7fa;
  border-radius: 12px;
  padding: 8px 12px;
}
.import-sum dt {
  font-size: 11.5px;
  color: var(--ink-3);
  font-weight: 700;
}
.import-sum dd {
  margin: 1px 0 0;
  font-size: 14px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.warn-box {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-top: 14px;
  background: #fff1f6;
  border: 1.5px solid #ffa8c8;
  border-radius: 14px;
  padding: 11px 13px;
  font-size: 12.5px;
  line-height: 1.65;
  color: #7a1040;
}
.warn-box p {
  margin: 0;
}
.warn-ico {
  color: #e11d74;
  flex: none;
  margin-top: 1px;
}
.warn-box strong {
  color: #5c0b30;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  flex-wrap: wrap;
}
.modal-btn {
  padding: 8px 14px;
  font-size: 12.5px;
}
.btn-dark {
  background: var(--ink);
  color: #fff;
  border-radius: 999px;
  border: none;
  font-size: 13px;
  font-weight: 800;
  padding: 9px 18px;
  cursor: pointer;
  box-shadow: 0 10px 20px -10px rgba(30, 11, 59, 0.55);
  transition:
    transform 0.12s var(--ease-out),
    box-shadow 0.14s;
}
.btn-dark:hover {
  transform: translateY(-1px);
}
.btn-dark:active {
  transform: scale(0.97);
}
.error-list {
  list-style: none;
  margin: 18px 0 0;
  padding: 12px 14px;
  background: #fff1f6;
  border: 1.5px solid #ffa8c8;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 220px;
  overflow-y: auto;
  font-size: 12.5px;
  line-height: 1.55;
  color: #7a1040;
}
.error-list li {
  position: relative;
  padding-left: 14px;
  word-break: break-word;
}
.error-list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #e11d74;
}
.error-more {
  color: #a33566;
  font-weight: 700;
}
.error-note {
  margin: 12px 0 0;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-2);
}

@media (max-width: 640px) {
  .topbar-inner {
    padding: 0 16px;
  }
  .brand-sub {
    display: none;
  }
  .brand-name {
    font-size: 14px;
  }
  .brand-mark {
    width: 34px;
    height: 34px;
  }
  .pill-btn {
    padding: 7px 10px;
    font-size: 12px;
    gap: 5px;
  }
}
@media (max-width: 480px) {
  .pill-chev {
    display: none;
  }
}
</style>
