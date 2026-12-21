<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    eyebrow?: string
    fallback?: string
  }>(),
  { eyebrow: '', fallback: '/pages/my/index' },
)

function goBack(fallback: string): void {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
    return
  }
  uni.reLaunch({ url: fallback })
}
</script>

<template>
  <view class="subpage-header">
    <button class="subpage-back pressable" aria-label="返回上一页" @click="goBack(fallback)">
      <view class="subpage-back__chevron" aria-hidden="true" />
    </button>
    <view class="subpage-heading">
      <text v-if="eyebrow" class="subpage-eyebrow">{{ eyebrow }}</text>
      <text class="subpage-title">{{ title }}</text>
    </view>
    <view class="subpage-slot">
      <slot />
    </view>
  </view>
</template>

<style scoped>
.subpage-header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: calc(var(--status-bar-height, 0px) + 10px) 16px 10px;
  background: var(--tab-bg);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
}

.subpage-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface);
}

.subpage-back__chevron {
  width: 10px;
  height: 10px;
  margin-left: 4px;
  border-left: 1.8px solid var(--ink);
  border-bottom: 1.8px solid var(--ink);
  transform: rotate(45deg);
}

.subpage-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  min-width: 0;
  text-align: center;
}

.subpage-eyebrow {
  color: var(--accent-strong);
  font-size: 9px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.1em;
}

.subpage-title {
  max-width: 100%;
  overflow: hidden;
  color: var(--ink);
  font-size: 17px;
  font-weight: 650;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subpage-slot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 40px;
}
</style>
