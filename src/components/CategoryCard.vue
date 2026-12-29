<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import {
  Boxes,
  Coins,
  GitFork,
  Grid3x3,
  Hash,
  Layers,
  Link2,
  ListOrdered,
  Mountain,
  MoveHorizontal,
  PanelsLeftRight,
  Search,
  Sparkles,
  Table2,
  Type,
  Undo2,
  Waypoints
} from 'lucide-vue-next'
import type { Category, Problem } from '../types/bank'
import { hasNote, isCompleted, repsFor, targetReps } from '../stores/tracker'
import ProblemRow from './ProblemRow.vue'
import ProblemDetail from './ProblemDetail.vue'

const props = defineProps<{
  category: Category
  problems: readonly Problem[]
  hue: string
}>()

/** 官方分类 → 图标（按 category.id 映射） */
const CATEGORY_ICONS: Record<string, Component> = {
  hash: Hash,
  'two-pointers': MoveHorizontal,
  'sliding-window': PanelsLeftRight,
  substring: Type,
  array: ListOrdered,
  matrix: Grid3x3,
  'linked-list': Link2,
  'binary-tree': GitFork,
  graph: Waypoints,
  backtracking: Undo2,
  'binary-search': Search,
  stack: Layers,
  heap: Mountain,
  greedy: Coins,
  'dynamic-programming': Table2,
  'multidimensional-dp': Boxes,
  tricks: Sparkles
}

const icon = computed(() => CATEGORY_ICONS[props.category.id] ?? Sparkles)
const indexLabel = computed(() => String(props.category.order).padStart(2, '0'))

/** 同一分类内一次只展开一题 */
const openProblemId = ref<string | null>(null)

const rows = computed(() =>
  props.problems.map((problem) => ({
    problem,
    reps: repsFor(problem.id),
    completed: isCompleted(problem.id),
    hasNote: hasNote(problem.id)
  }))
)
const doneCount = computed(() => rows.value.filter((r) => r.completed).length)

function toggle(id: string) {
  openProblemId.value = openProblemId.value === id ? null : id
}
</script>

<template>
  <article class="category" :style="{ '--hue': hue }">
    <header class="cat-head">
      <span class="cat-index" aria-hidden="true">{{ indexLabel }}</span>
      <span class="cat-icon" aria-hidden="true"><component :is="icon" :size="18" /></span>
      <h3 class="cat-name">{{ category.name }}</h3>
      <div class="cat-meta">
        <span class="cat-segs" aria-hidden="true">
          <i v-for="row in rows" :key="row.problem.id" :class="{ done: row.completed }"></i>
        </span>
        <span class="cat-count" :aria-label="`已完成 ${doneCount} 题，共 ${problems.length} 题`">
          {{ doneCount }} / {{ problems.length }}
        </span>
      </div>
    </header>
    <div class="cat-body">
      <ul class="problems">
        <li
          v-for="row in rows"
          :key="row.problem.id"
          class="problem"
          :class="{ expanded: openProblemId === row.problem.id }"
        >
          <ProblemRow
            :problem="row.problem"
            :reps="row.reps"
            :target="targetReps"
            :completed="row.completed"
            :has-note="row.hasNote"
            :expanded="openProblemId === row.problem.id"
            @toggle="toggle(row.problem.id)"
          />
          <ProblemDetail
            v-if="openProblemId === row.problem.id"
            :problem="row.problem"
          />
        </li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.category {
  position: relative;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  overflow: hidden;
  margin-bottom: 16px;
  box-shadow: 0 14px 34px -26px rgba(30, 11, 59, 0.3);
  --hue: var(--pink);
}
.category::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--hue), transparent 72%);
  opacity: 0.9;
}
.cat-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px 12px;
  border-bottom: 1px solid var(--line);
}
.cat-index {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 15px;
  width: 28px;
  color: color-mix(in srgb, var(--hue) 70%, var(--ink));
  letter-spacing: 0.5px;
}
.cat-icon {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 11px;
  display: grid;
  place-items: center;
  color: color-mix(in srgb, var(--hue) 70%, var(--ink));
  background: color-mix(in srgb, var(--hue) 12%, #fff);
  border: 1px solid color-mix(in srgb, var(--hue) 26%, #fff);
}
.cat-name {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 0.4px;
}
.cat-meta {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
}
.cat-segs {
  display: flex;
  gap: 3px;
}
.cat-segs i {
  width: 14px;
  height: 6px;
  border-radius: 3px;
  background: #ede7f9;
  display: block;
}
.cat-segs i.done {
  background: var(--grad-sunset);
  animation: segIn 0.4s var(--ease-pop) both;
}
@keyframes segIn {
  0% {
    transform: scale(0.4);
    opacity: 0.4;
  }
  60% {
    transform: scale(1.25);
    opacity: 1;
  }
  100% {
    transform: scale(1);
  }
}
.cat-count {
  font-size: 13px;
  font-weight: 800;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
  min-width: 36px;
  text-align: right;
}
.cat-body {
  padding: 6px 10px 12px;
}
.problems {
  list-style: none;
  margin: 0;
  padding: 0;
}
.problem {
  border-radius: 14px;
}
.problem.expanded > :deep(.p-row) {
  background: linear-gradient(
    90deg,
    rgba(255, 46, 126, 0.08),
    rgba(255, 90, 31, 0.07) 45%,
    rgba(22, 199, 232, 0.09)
  );
  box-shadow: inset 0 0 0 1.5px #edd6e8;
}

@media (max-width: 640px) {
  .cat-segs {
    display: none;
  }
}
</style>
