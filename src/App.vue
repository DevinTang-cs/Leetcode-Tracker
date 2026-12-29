<script setup lang="ts">
import { computed } from 'vue'
import AppHeader from './components/AppHeader.vue'
import HeroPrism from './components/HeroPrism.vue'
import CategoryCard from './components/CategoryCard.vue'
import BaseToast from './components/BaseToast.vue'
import { CATEGORIES, PROBLEMS } from './data/hot100'
import { uiEpoch } from './stores/tracker'

/** 分类色循环（粉 → 青 → 绿 → 黄 → 橙 → 紫），仅用于分类卡顶边/序号/图标 */
const CATEGORY_HUES = ['#FF2E7E', '#16C7E8', '#14D08A', '#FFD028', '#FF5A1F', '#7A3BFF']

const groups = computed(() =>
  CATEGORIES.slice()
    .sort((a, b) => a.order - b.order)
    .map((category, i) => ({
      category,
      hue: CATEGORY_HUES[i % CATEGORY_HUES.length],
      problems: PROBLEMS.filter((p) => p.categoryId === category.id).sort(
        (a, b) => a.orderInCategory - b.orderInCategory
      )
    }))
)
</script>

<template>
  <AppHeader />
  <main id="top" class="container" :key="uiEpoch">
    <HeroPrism />

    <div class="list-head">
      <h2>
        题目清单
        <small>严格按官方分类与顺序 · 共 {{ PROBLEMS.length }} 题</small>
      </h2>
    </div>

    <CategoryCard
      v-for="g in groups"
      :key="g.category.id"
      :category="g.category"
      :problems="g.problems"
      :hue="g.hue"
    />

    <p class="foot">
      <strong>数据只保存在本机浏览器</strong> · 建议定期通过右上角「数据备份」导出 JSON，防止清理浏览器后丢失
    </p>
  </main>
  <BaseToast />
</template>

<style scoped>
.container {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 32px 64px;
}
.list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 34px 0 14px;
}
.list-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 0.3px;
}
.list-head h2 small {
  margin-left: 10px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-3);
}
.foot {
  margin: 34px 0 0;
  text-align: center;
  font-size: 12.5px;
  color: var(--ink-3);
}
.foot strong {
  color: var(--ink-2);
}
@media (max-width: 640px) {
  .container {
    padding: 0 16px 48px;
  }
}
</style>
