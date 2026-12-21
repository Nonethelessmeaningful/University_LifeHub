<script setup lang="ts">
import { useCampusStore } from '@/stores/campus'
import { useUiStore } from '@/stores/ui'

const campus = useCampusStore()
const ui = useUiStore()
</script>

<template>
  <view class="discovery">
    <view class="discover-head">
      <view class="discover-head__copy">
        <text class="discover-title">附近好店</text>
        <text class="discover-subtitle">按你此刻的偏好排列</text>
      </view>
      <text class="discover-count">{{ campus.feed.length }} 家好店</text>
    </view>

    <button
      class="origin-bar pressable"
      aria-label="当前出发点，点击更换校园地标"
      @click="ui.openAreaPicker()"
    >
      <image class="origin-bar__pin" src="/static/icons/pin-gold.png" mode="aspectFit" />
      <text class="origin-bar__label">从</text>
      <text class="origin-bar__name">{{ campus.currentArea.name }}</text>
      <text class="origin-bar__label">出发</text>
      <view class="origin-bar__action">
        <text class="origin-bar__action-text">更换</text>
        <image class="origin-bar__chevron" src="/static/icons/chevron-right-muted.png" mode="aspectFit" />
      </view>
    </button>

    <view class="sort-list" role="group" aria-label="排序方式">
      <button
        v-for="option in campus.sortOptions"
        :key="option.value"
        class="sort-chip pressable"
        :class="{ 'sort-chip--active': campus.sort === option.value }"
        :aria-pressed="campus.sort === option.value"
        @click="campus.setSort(option.value)"
      >
        {{ option.label }}
      </button>
    </view>

    <view
      class="result-row"
      :class="{ 'result-row--visible': campus.hasActiveKeyword }"
      role="status"
      aria-live="polite"
    >
      <text class="result-row__text">{{ campus.resultSummary }} · {{ campus.sortLabel }}</text>
      <button
        v-if="campus.hasActiveKeyword"
        class="result-row__clear"
        @click="campus.clearKeyword()"
      >
        清除
      </button>
    </view>
  </view>
</template>

<style scoped>
.discovery {
  position: relative;
  padding: 4px 20px 2px;
}

.discover-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 2px;
}

.discover-head__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.discover-title {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.03em;
}

.discover-subtitle {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.discover-count {
  flex: none;
  padding-bottom: 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}

.origin-bar {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 44px;
  padding: 4px 1px;
  color: var(--muted);
  text-align: left;
}

.origin-bar__pin {
  flex: none;
  width: 15px;
  height: 15px;
  margin-right: 6px;
}

.origin-bar__label {
  flex: none;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.origin-bar__name {
  overflow: hidden;
  margin: 0 4px;
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.origin-bar__action {
  display: flex;
  flex: none;
  align-items: center;
  margin-left: auto;
  color: var(--forest-text);
}

.origin-bar__action-text {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.origin-bar__chevron {
  width: 13px;
  height: 13px;
  margin-left: 1px;
}

.sort-list {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 12px;
  background: var(--bg-deep);
}

.sort-chip {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 36px;
  padding: 0 4px;
  border-radius: 9px;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.sort-chip--active {
  background: var(--surface-raised);
  color: var(--ink);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(24, 28, 36, 0.14), 0 0 0 0.5px rgba(24, 28, 36, 0.04);
}

.result-row {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.result-row--visible {
  position: static;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: auto;
  height: auto;
  min-height: 34px;
  padding: 5px 2px 0;
  overflow: visible;
  clip: auto;
  white-space: normal;
}

.result-row__text {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.result-row__clear {
  flex: none;
  min-width: 44px;
  min-height: 32px;
  padding: 0 4px;
  color: var(--forest-text);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  text-align: right;
}
</style>
