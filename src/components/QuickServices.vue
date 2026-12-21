<script setup lang="ts">
import { serviceNotices } from '@/mock'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
</script>

<template>
  <view class="services-wrap">
    <view class="services-head">
      <text class="services-title">校园服务</text>
      <text class="services-soon">更多场景 · 即将接入</text>
    </view>
    <view class="services-card">
      <button
        v-for="service in serviceNotices"
        :key="service.key"
        class="service-item pressable"
        :aria-label="`${service.label}，即将上线，查看说明`"
        @click="ui.openService(service.key)"
      >
        <view class="service-item__icon" :class="`service-item__icon--${service.tone}`">
          <image
            class="service-item__img"
            :src="`/static/icons/service-${service.icon}.png`"
            mode="aspectFit"
          />
        </view>
        <text class="service-item__label">{{ service.label }}</text>
      </button>
    </view>
  </view>
</template>

<style scoped>
.services-wrap {
  padding: 8px 20px 0;
}

.services-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 0 2px 10px;
}

.services-title {
  color: var(--ink);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.02em;
}

.services-soon {
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
}

.services-card {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 14px 6px 12px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.service-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
  min-height: 78px;
  padding: 2px 0;
  border-radius: 14px;
  text-align: center;
}

.service-item__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 13px;
}

.service-item__icon--tomato {
  background: var(--accent-soft);
}

.service-item__icon--sky {
  background: var(--sky-soft);
}

.service-item__icon--mint {
  background: var(--mint-soft);
}

.service-item__icon--sun {
  background: var(--sun-soft);
}

.service-item__img {
  width: 23px;
  height: 23px;
}

.service-item__label {
  margin-top: 7px;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
}
</style>
