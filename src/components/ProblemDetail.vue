<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Check, Pencil, Plus, StickyNote, Trash2, X } from 'lucide-vue-next'
import type { Problem } from '../types/bank'
import type { StudyRecord } from '../types/user'
import {
  addRecord,
  deleteNote,
  deleteRecord,
  isCompleted,
  noteFor,
  recordsFor,
  repsFor,
  saveNote,
  targetReps,
  updateRecordTime
} from '../stores/tracker'
import {
  formatDateTime,
  fromDateTimeLocalValue,
  toDateTimeLocalValue
} from '../utils/datetime'
import { showToast } from '../composables/useToast'

const props = defineProps<{
  problem: Problem
}>()

const records = computed(() => recordsFor(props.problem.id))
const reps = computed(() => repsFor(props.problem.id))
const completed = computed(() => isCompleted(props.problem.id))
const note = computed(() => noteFor(props.problem.id))
const hasNoteContent = computed(() => {
  const n = note.value
  return !!n && n.content.trim().length > 0
})
const noteContent = computed(() => note.value?.content ?? '')
const noteUpdatedAt = computed(() => (note.value ? formatDateTime(note.value.updatedAt) : ''))

/* ============ 完成一次 ============ */
const lastAddedId = ref<string | null>(null)

function onAddRecord() {
  const wasCompleted = completed.value
  const rec = addRecord(props.problem.id)
  if (!rec) return // 写入本地存储失败：store 已回滚并提示
  lastAddedId.value = rec.id
  window.setTimeout(() => {
    if (lastAddedId.value === rec.id) lastAddedId.value = null
  }, 1000)

  if (completed.value && !wasCompleted) {
    showToast(`已点亮一瓣：「${props.problem.title}」刷满 ${targetReps.value} 次`)
  } else {
    showToast(`已记录第 ${reps.value} 次完成 · ${formatDateTime(rec.completedAt)}`)
  }
}

/* ============ 编辑 / 删除记录时间 ============ */
const editingId = ref<string | null>(null)
const confirmDeleteRecordId = ref<string | null>(null)
const draftTime = ref('')

function startEdit(record: StudyRecord) {
  editingId.value = record.id
  confirmDeleteRecordId.value = null
  draftTime.value = toDateTimeLocalValue(record.completedAt)
}

function cancelEdit() {
  editingId.value = null
  confirmDeleteRecordId.value = null
  draftTime.value = ''
}

function saveEdit(recordId: string) {
  const iso = fromDateTimeLocalValue(draftTime.value)
  if (!iso) {
    showToast('请选择有效的日期和时间', 'error')
    return
  }
  if (!records.value.some((r) => r.id === recordId)) {
    showToast('更新时间失败：记录不存在', 'error')
    return
  }
  if (!updateRecordTime(props.problem.id, recordId, iso)) return // 写入失败：store 已回滚并提示
  editingId.value = null
  confirmDeleteRecordId.value = null
  draftTime.value = ''
  showToast('完成时间已更新')
}

function askDeleteRecord(recordId: string) {
  confirmDeleteRecordId.value = recordId
}

function cancelDeleteRecord() {
  confirmDeleteRecordId.value = null
}

function confirmDeleteRecord(recordId: string, idx: number) {
  const wasCompleted = completed.value
  const ok = deleteRecord(props.problem.id, recordId)
  confirmDeleteRecordId.value = null
  editingId.value = null
  draftTime.value = ''
  if (!ok) return // 记录不存在，或写入失败（store 已回滚并提示）
  if (wasCompleted && !completed.value) {
    showToast(`已删除第 ${idx + 1} 次记录，该题不再计入已完成`)
  } else {
    showToast(`已删除第 ${idx + 1} 次记录`)
  }
}

/* ============ 长期笔记 ============ */
const editingNote = ref(false)
const noteDraft = ref('')
const noteError = ref('')
const confirmingDelete = ref(false)
const noteTextarea = ref<HTMLTextAreaElement | null>(null)
const canSaveNote = computed(() => noteDraft.value.trim().length > 0)

function focusNoteTextarea() {
  nextTick(() => noteTextarea.value?.focus())
}

function startAddNote() {
  editingNote.value = true
  noteDraft.value = ''
  noteError.value = ''
  confirmingDelete.value = false
  focusNoteTextarea()
}

function startEditNote() {
  editingNote.value = true
  noteDraft.value = noteContent.value
  noteError.value = ''
  confirmingDelete.value = false
  focusNoteTextarea()
}

function cancelNoteEdit() {
  editingNote.value = false
  noteDraft.value = ''
  noteError.value = ''
}

function saveNoteDraft() {
  if (!canSaveNote.value) {
    noteError.value = '笔记内容不能为空'
    return
  }
  const saved = saveNote(props.problem.id, noteDraft.value)
  if (!saved) return // 写入失败：store 已回滚并提示
  editingNote.value = false
  noteDraft.value = ''
  noteError.value = ''
  showToast('笔记已保存')
}

function askDeleteNote() {
  confirmingDelete.value = true
}

function cancelDeleteNote() {
  confirmingDelete.value = false
}

function confirmDeleteNote() {
  const ok = deleteNote(props.problem.id)
  confirmingDelete.value = false
  if (ok) showToast('笔记已删除') // 写入失败时 store 已回滚并提示
}
</script>

<template>
  <div class="p-detail">
    <!-- 左栏：刷题记录（4） -->
    <section class="detail-col" aria-label="刷题记录">
      <div class="d-head">
        <h4>刷题记录</h4>
        <span class="d-count">已刷 {{ reps }} / {{ targetReps }}</span>
        <button class="btn btn-primary btn-done" type="button" @click="onAddRecord">
          <Plus :size="14" aria-hidden="true" />完成一次
        </button>
      </div>

      <ol v-if="records.length" class="records">
        <li
          v-for="(rec, idx) in records"
          :key="rec.id"
          class="record"
          :class="{ editing: editingId === rec.id, fresh: lastAddedId === rec.id }"
        >
          <template v-if="editingId === rec.id">
            <!-- 删除二次确认 -->
            <template v-if="confirmDeleteRecordId === rec.id">
              <span class="rec-no">第 {{ idx + 1 }} 次</span>
              <span class="rec-confirm-text">删除这条记录？</span>
              <button
                class="btn btn-ghost rec-confirm-cancel"
                type="button"
                @click="cancelDeleteRecord"
              >
                取消
              </button>
              <button
                class="btn btn-danger-fill rec-confirm-del"
                type="button"
                @click="confirmDeleteRecord(rec.id, idx)"
              >
                删除
              </button>
            </template>
            <!-- 编辑时间 / 删除入口 / 取消 -->
            <template v-else>
              <span class="rec-no">第 {{ idx + 1 }} 次</span>
              <input
                v-model="draftTime"
                class="rec-input"
                type="datetime-local"
                aria-label="完成时间"
                @keydown.enter="saveEdit(rec.id)"
              />
              <button
                class="rec-ok"
                type="button"
                title="保存"
                aria-label="保存时间"
                @click="saveEdit(rec.id)"
              >
                <Check :size="14" aria-hidden="true" />
              </button>
              <button
                class="rec-del"
                type="button"
                title="删除这条记录"
                aria-label="删除这条记录"
                @click="askDeleteRecord(rec.id)"
              >
                <Trash2 :size="14" aria-hidden="true" />
              </button>
              <button
                class="rec-cancel"
                type="button"
                title="取消编辑"
                aria-label="取消编辑"
                @click="cancelEdit"
              >
                <X :size="14" aria-hidden="true" />
              </button>
            </template>
          </template>
          <template v-else>
            <span class="rec-no">第 {{ idx + 1 }} 次</span>
            <span class="rec-time">{{ formatDateTime(rec.completedAt) }}</span>
            <button
              class="rec-edit"
              type="button"
              title="修改时间"
              :aria-label="`修改第 ${idx + 1} 次完成时间`"
              @click="startEdit(rec)"
            >
              <Pencil :size="14" aria-hidden="true" />
            </button>
          </template>
        </li>
      </ol>
      <div v-else class="empty-box">
        <Check class="empty-ico" :size="22" aria-hidden="true" />
        <span>还没有刷题记录<br />刷完一遍就点「完成一次」，会自动记下时间</span>
      </div>
      <p class="records-hint">点「完成一次」会自动记下当前时间；点铅笔可以修改或删除这条记录。</p>
    </section>

    <!-- 右栏：长期笔记（6） -->
    <section class="detail-col" aria-label="长期笔记">
      <div class="d-head">
        <h4>长期笔记</h4>
        <div v-if="!editingNote && hasNoteContent" class="note-actions">
          <template v-if="confirmingDelete">
            <span class="confirm-text">确认删除笔记？</span>
            <button class="btn btn-ghost" type="button" @click="cancelDeleteNote">取消</button>
            <button class="btn btn-danger-fill" type="button" @click="confirmDeleteNote">
              删除
            </button>
          </template>
          <template v-else>
            <button class="btn btn-ghost" type="button" @click="startEditNote">
              <Pencil :size="14" aria-hidden="true" />编辑
            </button>
            <button class="btn btn-ghost btn-danger" type="button" @click="askDeleteNote">
              <Trash2 :size="14" aria-hidden="true" />删除
            </button>
          </template>
        </div>
      </div>

      <!-- 编辑态 -->
      <template v-if="editingNote">
        <textarea
          ref="noteTextarea"
          v-model="noteDraft"
          class="note-input"
          rows="6"
          placeholder="写下思路、易错点、模板……"
          aria-label="长期笔记内容"
          @keydown.esc="cancelNoteEdit"
        ></textarea>
        <p v-if="noteError" class="note-error" role="alert">{{ noteError }}</p>
        <div class="note-edit-actions">
          <button
            class="btn btn-primary btn-sm"
            type="button"
            :disabled="!canSaveNote"
            @click="saveNoteDraft"
          >
            保存笔记
          </button>
          <button class="btn btn-ghost" type="button" @click="cancelNoteEdit">取消</button>
          <span class="note-edit-hint">保存后直接覆盖，不保留历史</span>
        </div>
      </template>

      <!-- 有笔记 -->
      <template v-else-if="hasNoteContent">
        <div class="note-body">{{ noteContent }}</div>
        <p class="note-meta">最后编辑于 {{ noteUpdatedAt }} · 每题只保留一份笔记</p>
      </template>

      <!-- 空状态 -->
      <div v-else class="empty-box">
        <StickyNote class="empty-ico" :size="22" aria-hidden="true" />
        <span>还没有笔记，写下你的思路吧</span>
        <button class="btn btn-ghost" type="button" @click="startAddNote">
          <Plus :size="14" aria-hidden="true" />添加笔记
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.p-detail {
  position: relative;
  overflow: hidden;
  margin: 4px 6px 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  background: linear-gradient(150deg, #ffffff 0%, #fcf8ff 52%, #f5fbff 100%);
  padding: 22px 20px 20px;
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  gap: 24px;
  box-shadow: 0 16px 36px -28px rgba(122, 59, 255, 0.45);
  animation: bodyIn 0.22s var(--ease-out);
}
.p-detail::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--holo-line);
  opacity: 0.85;
}
@keyframes bodyIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.detail-col + .detail-col {
  border-left: 1px dashed #e2d9f3;
  padding-left: 24px;
}
.d-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.d-head h4 {
  margin: 0;
  font-size: 14.5px;
  font-weight: 900;
  letter-spacing: 0.3px;
}
.d-count {
  font-size: 11.5px;
  font-weight: 800;
  color: var(--ink-2);
  background: #fff;
  border: 1.5px solid #e6ddf7;
  border-radius: 999px;
  padding: 1.5px 9px;
  font-variant-numeric: tabular-nums;
}
.btn-done {
  margin-left: auto;
}

/* ---- 刷题记录 ---- */
.records {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #d9cdf3 transparent;
}
.record {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid #eae2f7;
  border-radius: 12px;
  padding: 8px 8px 8px 10px;
  font-size: 13.5px;
  min-height: 44px;
}
.rec-no {
  flex: none;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--ink);
  background: linear-gradient(115deg, #ffe3ed, #ffeadf);
  border-radius: 999px;
  padding: 2px 9px;
  white-space: nowrap;
}
.rec-time {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.2px;
}
.rec-edit {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--ink-3);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    background 0.14s,
    color 0.14s;
}
.rec-edit:hover {
  background: #f1ebff;
  color: var(--ink);
}
.record.editing {
  border-color: var(--violet);
  box-shadow: inset 0 0 0 1.5px var(--violet);
}
.record.fresh {
  animation: freshIn 0.9s ease-out both;
}
@keyframes freshIn {
  0% {
    opacity: 0;
    transform: translateY(-4px);
    background: #e9fbf4;
    box-shadow: inset 0 0 0 1.5px rgba(20, 208, 138, 0.55);
  }
  60% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    box-shadow: inset 0 0 0 1.5px rgba(20, 208, 138, 0);
  }
}
.rec-input {
  border: 1.5px solid #ddd3f2;
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  background: #fff;
  min-width: 0;
  width: 192px;
}
.rec-input:focus {
  outline: none;
  border-color: var(--violet);
}
.rec-ok,
.rec-del,
.rec-cancel {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: none;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex: none;
  color: var(--ink);
}
.rec-ok {
  background: var(--grad-lagoon);
  margin-left: auto;
  box-shadow: 0 4px 10px -3px rgba(20, 200, 160, 0.55);
}
.rec-del {
  background: #fff;
  border: 1.5px solid #e3d9f6;
  color: var(--danger);
}
.rec-del:hover {
  border-color: var(--pink);
  background: #fff1f6;
}
.rec-cancel {
  background: #fff;
  border: 1.5px solid #e3d9f6;
  color: var(--ink-2);
}
.rec-cancel:hover {
  border-color: var(--pink);
  color: var(--danger);
}
.rec-confirm-text {
  margin-right: auto;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--danger);
  white-space: nowrap;
}
.rec-confirm-cancel,
.rec-confirm-del {
  padding: 4px 11px;
  font-size: 12px;
  white-space: nowrap;
}
.records-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--ink-3);
}

/* ---- 长期笔记 ---- */
.note-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}
.confirm-text {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--danger);
}
.btn-danger-fill {
  background: var(--danger);
  color: #fff;
  padding: 5px 13px;
  font-size: 12px;
  box-shadow: 0 8px 16px -8px rgba(217, 38, 107, 0.6);
}
.btn-danger-fill:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
}
.btn-danger-fill:active {
  transform: scale(0.97);
}
.note-body {
  background: #fff;
  border: 1px solid #eae2f7;
  border-radius: 14px;
  padding: 14px 16px;
  font-size: 13.5px;
  line-height: 1.85;
  white-space: pre-wrap;
  min-height: 112px;
  max-height: 320px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #d9cdf3 transparent;
}
.note-meta {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--ink-3);
}
.note-input {
  width: 100%;
  resize: vertical;
  min-height: 132px;
  border: 1.5px solid #ddd3f2;
  border-radius: 14px;
  padding: 12px 14px;
  font-family: inherit;
  font-size: 13.5px;
  line-height: 1.85;
  color: var(--ink);
  background: #fff;
}
.note-input:focus {
  outline: none;
  border-color: var(--violet);
  box-shadow: 0 0 0 2px rgba(122, 59, 255, 0.25);
}
.note-error {
  margin: 8px 0 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--danger);
}
.note-edit-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}
.note-edit-hint {
  margin-left: auto;
  font-size: 12px;
  color: var(--ink-3);
}

.empty-box {
  border: 1.5px dashed #dcd1f3;
  border-radius: 14px;
  min-height: 112px;
  background: rgba(255, 255, 255, 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--ink-3);
  font-size: 13px;
  text-align: center;
  padding: 14px;
}
.empty-ico {
  color: #b9a9dc;
}

@media (max-width: 1000px) {
  .p-detail {
    grid-template-columns: 1fr;
  }
  .detail-col + .detail-col {
    border-left: none;
    padding-left: 0;
    border-top: 1px dashed #e2d9f3;
    padding-top: 18px;
  }
}
</style>
