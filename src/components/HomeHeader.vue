<script setup lang="ts">
import { campuses } from '@/mock'
import { useCampusStore } from '@/stores/campus'
import type { CampusId } from '@/types/domain'
import { hideToast } from '@/utils/feedback'
import BrandMark from './BrandMark.vue'

const campus = useCampusStore()

function switchCampus(next: CampusId): void {
  hideToast()
  campus.setCampus(next)
}
</script>

<template>
  <view class="home-header">
    <view class="brand-lockup">
      <BrandMark :size="32" />
      <view class="brand-copy">
        <text class="brand-name">交我选</text>
        <text class="brand-en">SJTU LifeHub</text>
      </view>
    </view>

    <view class="campus-switch" role="group" aria-label="切换校区">
      <button
        v-for="item in campuses"
        :key="item.id"
        class="campus-option"
        :class="{ 'campus-option--active': campus.campusId === item.id }"
        :aria-pressed="campus.campusId === item.id"
        @click="switchCampus(item.id)"
      >
        {{ item.shortName }}
      </button>
    </view>
  </view>
</template>

<style scoped>
.home-header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: calc(var(--status-bar-height, 0px) + 8px) 20px 8px;
  background: var(--bg);
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.brand-name {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.brand-en {
  color: var(--muted);
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.08em;
}

.campus-switch {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 12px;
  background: var(--bg-deep);
}

.campus-option {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 52px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.campus-option--active {
  background: var(--surface-raised);
  color: var(--ink);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(24, 28, 36, 0.14), 0 0 0 0.5px rgba(24, 28, 36, 0.04);
}
</style>
