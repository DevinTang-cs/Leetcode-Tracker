<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronDown, ExternalLink, StickyNote } from 'lucide-vue-next'
import type { Problem } from '../types/bank'

const props = defineProps<{
  problem: Problem
  reps: number
  target: number
  completed: boolean
  hasNote: boolean
  expanded: boolean
}>()

const emit = defineEmits<{ (e: 'toggle'): void }>()

const idxLabel = computed(() => String(props.problem.orderInCategory).padStart(2, '0'))
const filled = computed(() => Math.min(props.reps, props.target))
const extra = computed(() => Math.max(0, props.reps - props.target))

/** 刚达成完成时，本行短暂闪光反馈 */
const flash = ref(false)
let flashTimer: number | undefined
watch(
  () => props.completed,
  (now, before) => {
    if (now && !before) {
      flash.value = true
      window.clearTimeout(flashTimer)
      flashTimer = window.setTimeout(() => {
        flash.value = false
      }, 760)
    }
  }
)

function onKeydown(e: KeyboardEvent) {
  // 仅当焦点在本行本身时响应；焦点在题目链接上时保留链接的原生键盘行为
  if (e.target !== e.currentTarget) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('toggle')
  }
}
</script>

<template>
  <div
    class="p-row"
    :class="{ flash }"
    role="button"
    tabindex="0"
    :aria-expanded="expanded"
    @click="emit('toggle')"
    @keydown="onKeydown"
  >
    <span class="p-status">
      <span v-if="completed" class="seal" aria-label="已完成">
        <Check :size="13" :stroke-width="3.4" aria-hidden="true" />
      </span>
      <span v-else class="p-idx">{{ idxLabel }}</span>
    </span>

    <a
      class="p-name"
      :href="problem.url"
      target="_blank"
      rel="noopener noreferrer"
      :title="`在新标签页打开 LeetCode：${problem.title}`"
      @click.stop
    >
      {{ problem.title }}
      <ExternalLink class="ext" :size="14" aria-hidden="true" />
    </a>

    <span v-if="hasNote" class="p-note" title="有笔记" aria-label="有笔记">
      <StickyNote :size="14" aria-hidden="true" />
    </span>

    <div class="p-right">
      <span v-if="target <= 5" class="pips" aria-hidden="true">
        <i
          v-for="n in target"
          :key="n"
          class="pip"
          :class="{ on: n <= filled, done: completed && n <= filled }"
        ></i>
      </span>
      <span v-if="extra > 0" class="p-extra" :class="{ 'p-extra-solo': target > 5 }">
        +{{ extra }}
      </span>
      <span class="p-frac">{{ reps }}/{{ target }}</span>
      <ChevronDown class="p-chev" :class="{ open: expanded }" :size="18" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.p-row {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 12px;
  min-height: 50px;
  border-radius: 14px;
  cursor: pointer;
  position: relative;
  transition: background 0.15s;
}
.p-row:hover {
  background: #f8f4ff;
}
.p-status {
  width: 30px;
  height: 30px;
  flex: none;
  display: grid;
  place-items: center;
}
.p-idx {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 11px;
  color: var(--ink-3);
}
.seal {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--holo);
  display: grid;
  place-items: center;
  box-shadow:
    0 5px 14px -4px rgba(255, 46, 126, 0.55),
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.6);
  animation: sealIn 0.5s var(--ease-pop) both;
}
@keyframes sealIn {
  0% {
    opacity: 0;
    transform: scale(1.6) rotate(-14deg);
  }
  60% {
    opacity: 1;
    transform: scale(0.92) rotate(3deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}
.p-row.flash {
  animation: rowFlash 0.76s ease-out;
}
@keyframes rowFlash {
  0% {
    background: rgba(20, 208, 138, 0.16);
    box-shadow: inset 0 0 0 1.5px rgba(20, 208, 138, 0.55);
  }
  100% {
    background: transparent;
    box-shadow: inset 0 0 0 1.5px rgba(20, 208, 138, 0);
  }
}
.seal svg {
  color: #fff;
  filter: drop-shadow(0 1px 1px rgba(30, 11, 59, 0.5));
}
.p-name {
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--ink);
}
.p-name:hover {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
  text-decoration-color: var(--pink);
}
.p-name .ext {
  opacity: 0;
  color: var(--ink-3);
  transition: opacity 0.14s;
}
.p-row:hover .p-name .ext,
.p-name:focus-visible .ext {
  opacity: 1;
}
.p-note {
  width: 22px;
  height: 22px;
  flex: none;
  display: grid;
  place-items: center;
  color: var(--ink-3);
}
.p-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 14px;
}
.pips {
  display: flex;
  gap: 5px;
}
.pip {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #fff;
  border: 1.5px solid #dcd2f0;
  display: inline-block;
}
.pip.on {
  border-color: transparent;
  background: var(--grad-sunset);
  box-shadow: 0 2px 6px -1px rgba(255, 60, 110, 0.5);
  animation: pipIn 0.35s var(--ease-pop);
}
@keyframes pipIn {
  0% {
    transform: scale(0.4);
  }
  60% {
    transform: scale(1.25);
  }
  100% {
    transform: scale(1);
  }
}
.pip.on.done {
  background: var(--grad-lagoon);
  box-shadow: 0 2px 6px -1px rgba(20, 200, 160, 0.5);
}
.p-extra {
  font-size: 11.5px;
  font-weight: 800;
  color: var(--ink-2);
  margin-left: -6px;
  font-variant-numeric: tabular-nums;
}
.p-extra-solo {
  margin-left: 0;
}
.p-frac {
  font-size: 13px;
  font-weight: 800;
  color: var(--ink-2);
  min-width: 30px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.p-chev {
  color: var(--ink-3);
  transition: transform 0.22s var(--ease-out);
}
.p-chev.open {
  transform: rotate(180deg);
  color: var(--ink);
}
</style>
