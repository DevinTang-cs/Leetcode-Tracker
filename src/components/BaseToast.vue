<script setup lang="ts">
import { Check, TriangleAlert } from 'lucide-vue-next'
import { toast } from '../composables/useToast'
</script>

<template>
  <div v-if="toast.visible" class="toast" :class="toast.tone" role="status" aria-live="polite">
    <span class="toast-dot">
      <Check v-if="toast.tone === 'success'" :size="12" :stroke-width="3.2" aria-hidden="true" />
      <TriangleAlert v-else :size="12" :stroke-width="2.6" aria-hidden="true" />
    </span>
    <span>{{ toast.message }}</span>
  </div>
</template>

<style scoped>
.toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 120;
  background: var(--ink);
  color: #fff;
  border-radius: 999px;
  padding: 11px 20px 11px 12px;
  font-size: 13.5px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: calc(100vw - 32px);
  box-shadow: 0 14px 34px -10px rgba(30, 11, 59, 0.55);
  animation: toastIn 0.24s var(--ease-pop);
}
.toast-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--grad-lagoon);
  color: var(--ink);
  display: grid;
  place-items: center;
  flex: none;
}
.toast.error .toast-dot {
  background: var(--pink);
  color: #fff;
}
@keyframes toastIn {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}
</style>
