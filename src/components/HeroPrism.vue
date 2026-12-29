<script setup lang="ts">
import { computed } from 'vue'
import PrismRing from './PrismRing.vue'
import type { PrismFacet } from '../types/ui'
import { PROBLEMS } from '../data/hot100'
import {
  completedCount,
  overallRate,
  recordsFor,
  repsFor,
  targetReps
} from '../stores/tracker'
import { isProblemCompleted } from '../utils/progress'

const facets = computed<PrismFacet[]>(() =>
  PROBLEMS.map((p) => {
    const reps = repsFor(p.id)
    const lit = isProblemCompleted(recordsFor(p.id), targetReps.value)
    return {
      key: p.id,
      label: `${p.title} · ${lit ? '已点亮' : '未点亮'} ${reps}/${targetReps.value}`,
      lit
    }
  })
)
</script>

<template>
  <section class="hero" aria-label="总体进度">
    <div class="hero-aurora" aria-hidden="true"></div>
    <p class="hero-kicker">LeetCode 热题 100 · 棱镜式刷题记录</p>
    <h1>把 100 道热题，<br />刷成一道完整的虹彩。</h1>

    <div class="iris-wrap">
      <div class="iris-halo" aria-hidden="true"></div>
      <PrismRing :facets="facets" />
      <div class="iris-center">
        <div class="ic-main">{{ completedCount }}<span class="den">/{{ PROBLEMS.length }}</span></div>
        <div class="ic-label">已完成题目</div>
        <div class="ic-rate"><b class="grad-text">{{ overallRate }}%</b> 整体完成率</div>
      </div>
      <span class="spark s1" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z"
            fill="#FF2E7E"
          />
        </svg>
      </span>
      <span class="spark s2" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z"
            fill="#16C7E8"
          />
        </svg>
      </span>
      <span class="spark s3" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z"
            fill="#14D08A"
          />
        </svg>
      </span>
      <span class="spark s4" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z"
            fill="#FFD028"
          />
        </svg>
      </span>
    </div>

    <p class="hero-legend">
      <span><i class="sw sw-lit" aria-hidden="true"></i>每题刷满 <b>{{ targetReps }}</b> 次点亮一瓣</span>
      <span><i class="sw sw-off" aria-hidden="true"></i>未点亮</span>
      <span>100 瓣全亮 = 完整虹彩</span>
    </p>
  </section>
</template>

<style scoped>
.hero {
  margin-top: 26px;
  position: relative;
  overflow: hidden;
  border: 1.5px solid transparent;
  border-radius: var(--r-xl);
  background:
    linear-gradient(#fff, #fff) padding-box,
    var(--holo-line) border-box;
  box-shadow:
    0 30px 70px -36px rgba(255, 46, 126, 0.4),
    0 22px 60px -40px rgba(22, 199, 232, 0.5),
    0 14px 34px -26px rgba(122, 59, 255, 0.4);
  padding: 34px 44px 28px;
  text-align: center;
}
.hero-aurora {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(420px 300px at 9% 6%, rgba(255, 46, 126, 0.15), transparent 70%),
    radial-gradient(460px 320px at 93% 8%, rgba(22, 199, 232, 0.17), transparent 70%),
    radial-gradient(440px 320px at 88% 95%, rgba(255, 208, 40, 0.16), transparent 70%),
    radial-gradient(400px 300px at 6% 94%, rgba(20, 208, 138, 0.14), transparent 70%),
    radial-gradient(300px 220px at 50% 0%, rgba(122, 59, 255, 0.08), transparent 70%);
}
.hero > *:not(.hero-aurora) {
  position: relative;
}
.hero-kicker {
  margin: 0 0 8px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-2);
  letter-spacing: 1px;
}
.hero h1 {
  margin: 0;
  font-size: 31px;
  line-height: 1.32;
  font-weight: 900;
  letter-spacing: 0.4px;
}

.iris-wrap {
  position: relative;
  width: 400px;
  max-width: 88vw;
  margin: 8px auto 4px;
  aspect-ratio: 1 / 1;
}
.iris-halo {
  position: absolute;
  inset: -26px;
  border-radius: 50%;
  background: var(--holo);
  filter: blur(44px);
  opacity: 0.3;
  animation: spin 36s linear infinite;
  pointer-events: none;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.iris-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.ic-main {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 44px;
  line-height: 1;
  letter-spacing: -1px;
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.ic-main .den {
  font-size: 15px;
  font-weight: 600;
  color: var(--ink-3);
  letter-spacing: 0;
}
.ic-label {
  margin-top: 8px;
  font-size: 12px;
  font-weight: 800;
  color: var(--ink-2);
  letter-spacing: 1.5px;
}
.ic-rate {
  margin-top: 11px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
}
.ic-rate b {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 19px;
  letter-spacing: -0.3px;
}

.spark {
  position: absolute;
  pointer-events: none;
  animation: twinkle 3.8s ease-in-out infinite alternate;
}
.spark svg {
  display: block;
  width: 100%;
  height: 100%;
}
.spark.s1 {
  width: 30px;
  height: 30px;
  top: 5%;
  left: 11%;
  animation-delay: 0.2s;
  filter: drop-shadow(0 0 10px rgba(255, 46, 126, 0.55));
}
.spark.s2 {
  width: 20px;
  height: 20px;
  top: 30%;
  right: 2%;
  animation-delay: 1.3s;
  filter: drop-shadow(0 0 8px rgba(22, 199, 232, 0.65));
}
.spark.s3 {
  width: 16px;
  height: 16px;
  bottom: 13%;
  left: 3%;
  animation-delay: 2.1s;
  filter: drop-shadow(0 0 8px rgba(20, 208, 138, 0.6));
}
.spark.s4 {
  width: 12px;
  height: 12px;
  bottom: 5%;
  right: 15%;
  animation-delay: 0.8s;
  filter: drop-shadow(0 0 6px rgba(255, 208, 40, 0.75));
}
@keyframes twinkle {
  from {
    opacity: 0.35;
    transform: scale(0.82) rotate(0deg);
  }
  to {
    opacity: 1;
    transform: scale(1.08) rotate(14deg);
  }
}

.hero-legend {
  margin: 6px 0 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px 20px;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
}
.hero-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.hero-legend b {
  font-weight: 900;
  color: var(--ink);
}
.sw {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  display: inline-block;
}
.sw-lit {
  background: var(--grad-sunset);
  box-shadow: 0 0 8px rgba(255, 90, 31, 0.65);
}
.sw-off {
  background: #e7dff7;
}

@media (max-width: 640px) {
  .hero {
    padding: 26px 20px 24px;
  }
  .hero h1 {
    font-size: 24px;
  }
  .ic-main {
    font-size: 36px;
  }
}
</style>
