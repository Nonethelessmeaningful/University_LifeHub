<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
// #ifdef H5
import { openModal } from '@/utils/modal-a11y'
import type { ModalRegistration } from '@/utils/modal-a11y'
// #endif

const props = withDefaults(
  defineProps<{
    visible: boolean
    title: string
    eyebrow?: string
  }>(),
  { eyebrow: '' },
)

const emit = defineEmits<{
  (event: 'close'): void
}>()

const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null
let stopVisibilityWatch: (() => void) | undefined

function syncModal(): void {
  // #ifdef H5
  if (props.visible && panelRef.value) {
    if (!registration) registration = openModal(panelRef.value, () => emit('close'))
  } else if (registration) {
    registration.close()
    registration = null
  }
  // #endif
}

onMounted(() => {
  // #ifdef H5
  syncModal()
  stopVisibilityWatch = watch([() => props.visible, panelRef], syncModal, { flush: 'post' })
  // #endif
})

onBeforeUnmount(() => {
  stopVisibilityWatch?.()
  // #ifdef H5
  registration?.close()
  registration = null
  // #endif
})
</script>

<template>
  <view
    v-if="visible"
    class="sheet-layer"
    @click.self="emit('close')"
    @touchmove.self.prevent
  >
    <view
      class="sheet-panel"
      ref="panelRef"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.stop
    >
      <view class="sheet-head">
        <view class="sheet-grabber" aria-hidden="true" />
        <view class="sheet-heading">
          <text v-if="eyebrow" class="sheet-eyebrow">{{ eyebrow }}</text>
          <text class="sheet-title">{{ title }}</text>
        </view>
        <button class="sheet-close pressable" aria-label="关闭弹层" @click="emit('close')">
          <image class="sheet-close__icon" src="/static/icons/close.png" mode="aspectFit" />
        </button>
      </view>

      <view class="sheet-body no-scrollbar">
        <slot />
      </view>
      <view v-if="$slots.footer" class="sheet-footer">
        <slot name="footer" />
      </view>
    </view>
  </view>
</template>

<style scoped>
.sheet-layer {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--scrim);
  animation: fade-in 0.2s ease both;
}

.sheet-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  max-height: 90dvh;
  overflow: hidden;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 28px 28px 0 0;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 -18px 60px rgba(8, 22, 16, 0.22);
  animation: sheet-up 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.sheet-head {
  position: relative;
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 20px 12px 24px;
}

.sheet-grabber {
  position: absolute;
  top: 8px;
  left: 50%;
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--line-strong);
  transform: translateX(-50%);
}

.sheet-heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding-top: 2px;
}

.sheet-eyebrow {
  color: var(--accent-strong);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.15em;
  line-height: 1.4;
}

.sheet-title {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: -0.02em;
}

.sheet-close {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface-raised);
}

.sheet-close__icon {
  width: 18px;
  height: 18px;
}

.sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 0 22px 18px;
}

.sheet-footer {
  flex: none;
  padding: 12px 22px calc(16px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--surface);
}
</style>
