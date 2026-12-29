<script setup lang="ts">
import { computed } from 'vue'
import type { PrismFacet } from '../types/ui'
import { prismColorAt } from '../utils/prism'

const props = defineProps<{
  /** 按官方题单顺序排列的 100 个棱面 */
  facets: readonly PrismFacet[]
}>()

const items = computed(() => {
  const total = props.facets.length
  return props.facets.map((f, i) => ({
    key: f.key,
    label: f.label,
    lit: f.lit,
    deg: (i * 360) / (total || 1),
    fill: f.lit ? prismColorAt(i, total) : undefined,
    delayIdx: (i % 10) + Math.floor(i / 10)
  }))
})

const litItems = computed(() => items.value.filter((it) => it.lit))

const ariaLabel = computed(
  () => `${props.facets.length} 道题完成进度环：已点亮 ${litItems.value.length} 瓣`
)
</script>

<template>
  <svg class="iris" viewBox="0 0 400 400" role="img" :aria-label="ariaLabel">
    <defs>
      <filter id="prism-glow" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <radialGradient id="prism-disc" cx="50%" cy="42%" r="70%">
        <stop offset="0" stop-color="#FFFFFF" />
        <stop offset="1" stop-color="#F5F0FF" />
      </radialGradient>
      <linearGradient id="prism-rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FF2E7E" />
        <stop offset=".3" stop-color="#FFD028" />
        <stop offset=".55" stop-color="#14D08A" />
        <stop offset=".8" stop-color="#16C7E8" />
        <stop offset="1" stop-color="#7A3BFF" />
      </linearGradient>
    </defs>

    <!-- 已点亮棱面的发光副本 -->
    <g v-if="litItems.length" filter="url(#prism-glow)" opacity="0.55">
      <rect
        v-for="it in litItems"
        :key="'glow-' + it.key"
        x="195.8"
        y="10"
        width="8.4"
        height="44"
        rx="4.2"
        :transform="`rotate(${it.deg} 200 200)`"
        :fill="it.fill"
      />
    </g>

    <!-- 100 个棱面（按官方题单顺序顺时针） -->
    <rect
      v-for="it in items"
      :key="it.key"
      class="facet"
      :class="it.lit ? 'lit' : 'unlit'"
      x="195.8"
      y="10"
      width="8.4"
      height="44"
      rx="4.2"
      :transform="`rotate(${it.deg} 200 200)`"
      :fill="it.lit ? it.fill : undefined"
      :style="it.lit ? { '--i': it.delayIdx } : undefined"
    >
      <title>{{ it.label }}</title>
    </rect>

    <!-- 环心圆盘 -->
    <circle
      class="disc"
      cx="200"
      cy="200"
      r="123"
      fill="url(#prism-disc)"
      stroke="url(#prism-rim)"
      stroke-width="1.8"
    />
  </svg>
</template>

<style scoped>
.iris {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.disc {
  filter: drop-shadow(0 8px 18px rgba(122, 59, 255, 0.2));
}
.facet {
  transition:
    opacity 0.15s,
    filter 0.15s;
  cursor: default;
}
.facet.unlit {
  fill: #efe9fa;
}
.facet.unlit:hover {
  fill: #e3daf6;
}
.facet.lit {
  animation: litIn 0.55s ease-out both;
  animation-delay: calc(var(--i, 0) * 14ms);
}
@keyframes litIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.facet.lit:hover {
  filter: brightness(1.15) saturate(1.2);
}
</style>
