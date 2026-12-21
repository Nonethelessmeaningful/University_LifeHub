<script setup lang="ts">
defineProps<{
  keyword?: string
}>()

const emit = defineEmits<{
  clear: []
  changeCampus: []
}>()
</script>

<template>
  <view class="empty-state">
    <view class="empty-state__art">
      <view class="empty-state__ring empty-state__ring--outer" />
      <image class="empty-state__icon" src="/static/icons/search.png" mode="aspectFit" />
      <view class="empty-state__spark empty-state__spark--one" />
      <view class="empty-state__spark empty-state__spark--two" />
    </view>
    <text class="empty-state__title">这个味道，还没入驻</text>
    <text class="empty-state__desc">
      {{ keyword ? `暂时没搜到「${keyword}」，换个关键词或去另一个校区看看。` : '换个校区逛逛，更多好店正在路上。' }}
    </text>
    <view class="empty-state__actions">
      <button v-if="keyword" class="empty-state__btn empty-state__btn--primary pressable" @click="emit('clear')">
        清空关键词
      </button>
      <button class="empty-state__btn pressable" @click="emit('changeCampus')">切换校区</button>
    </view>
  </view>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 42px 24px 26px;
  text-align: center;
}

.empty-state__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  margin-bottom: 16px;
  border-radius: 50%;
  background: var(--surface);
  box-shadow: var(--shadow-soft);
}

.empty-state__ring {
  position: absolute;
  border: 1px solid var(--line);
  border-radius: 50%;
}

.empty-state__ring--outer {
  inset: -9px;
  border-style: dashed;
  opacity: 0.8;
}

.empty-state__icon {
  width: 34px;
  height: 34px;
}

.empty-state__spark {
  position: absolute;
  border-radius: 50%;
  background: var(--accent);
}

.empty-state__spark--one {
  top: -5px;
  right: 11px;
  width: 7px;
  height: 7px;
}

.empty-state__spark--two {
  bottom: 6px;
  left: -3px;
  width: 4px;
  height: 4px;
  background: var(--gold);
}

.empty-state__title {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: -0.015em;
}

.empty-state__desc {
  max-width: 260px;
  margin-top: 8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.75;
}

.empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 9px;
  margin-top: 18px;
}

.empty-state__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 0 18px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}

.empty-state__btn--primary {
  border-color: var(--forest);
  background: var(--forest);
  color: var(--on-forest);
}
</style>
