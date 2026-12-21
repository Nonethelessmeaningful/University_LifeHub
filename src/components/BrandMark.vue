<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    size?: number
    inverse?: boolean
  }>(),
  { size: 40, inverse: false },
)

const radius = computed(() => `${Math.round(props.size * 0.32)}px`)
const fontSize = computed(() => `${Math.round(props.size * 0.54)}px`)
const dotSize = computed(() => `${Math.max(5, Math.round(props.size * 0.155))}px`)
</script>

<template>
  <view
    class="brand-mark"
    :class="{ 'brand-mark--inverse': inverse }"
    :style="{ width: `${size}px`, height: `${size}px`, borderRadius: radius }"
    aria-hidden="true"
  >
    <text class="brand-mark__char" :style="{ fontSize }">交</text>
    <view class="brand-mark__dot" :style="{ width: dotSize, height: dotSize }" />
  </view>
</template>

<style scoped>
.brand-mark {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  background: var(--forest);
  color: var(--on-forest);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1);
}

.brand-mark--inverse {
  background: var(--on-forest);
  color: var(--forest-strong);
}

.brand-mark__char {
  font-family: var(--font-sans);
  font-weight: 700;
  line-height: 1;
  transform: translateY(-0.03em);
}

.brand-mark__dot {
  position: absolute;
  top: 12%;
  right: 11%;
  border-radius: 50%;
  background: #d52b3e;
}

.brand-mark--inverse .brand-mark__dot {
  background: #d52b3e;
}
</style>
