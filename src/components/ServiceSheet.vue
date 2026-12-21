<script setup lang="ts">
import { computed } from 'vue'
import { useUiStore } from '@/stores/ui'
import BottomSheet from './BottomSheet.vue'

const ui = useUiStore()
const service = computed(() => ui.activeService)
const iconSrc = computed(() =>
  service.value ? `/static/icons/service-${service.value.icon}.png` : '',
)
</script>

<template>
  <BottomSheet
    :visible="Boolean(service)"
    :title="service?.title ?? ''"
    eyebrow="CAMPUS SERVICES · 即将接入"
    @close="ui.closeService()"
  >
    <template v-if="service">
      <view class="service-banner" :class="`service-banner--${service.tone}`">
        <view class="service-banner__icon">
          <image class="service-banner__img" :src="iconSrc" mode="aspectFit" />
        </view>
        <view class="service-banner__copy">
          <view class="status-pill">
            <view class="status-pill__dot" />
            <text class="status-pill__text font-bold">{{ service.notice }}</text>
          </view>
          <text class="service-banner__desc">{{ service.description }}</text>
        </view>
        <view class="service-banner__ring service-banner__ring--a" />
        <view class="service-banner__ring service-banner__ring--b" />
      </view>

      <view class="feature-intro">
        <text class="feature-intro__label">上线后，你可以</text>
        <text class="feature-intro__hint">KEEP AN EYE ON IT</text>
      </view>
      <view class="feature-list">
        <view v-for="(feature, index) in service.features" :key="feature" class="feature-row">
          <text class="feature-row__index">0{{ index + 1 }}</text>
          <text class="feature-row__text">{{ feature }}</text>
          <view class="feature-row__check">
            <image class="feature-row__check-icon" src="/static/icons/check-forest.png" mode="aspectFit" />
          </view>
        </view>
      </view>

      <view class="service-note">
        <view class="service-note__line" />
        <text class="service-note__text">{{ service.footnote }}</text>
      </view>
    </template>

    <template #footer>
      <button class="primary-button pressable" @click="ui.closeService()">
        知道啦，期待上线
      </button>
    </template>
  </BottomSheet>
</template>

<style scoped>
.service-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px 18px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 22px;
}

.service-banner--tomato {
  background: linear-gradient(135deg, var(--accent-soft) 0%, var(--surface-raised) 100%);
}

.service-banner--sky {
  background: linear-gradient(135deg, var(--sky-soft) 0%, var(--surface-raised) 100%);
}

.service-banner--mint {
  background: linear-gradient(135deg, var(--mint-soft) 0%, var(--surface-raised) 100%);
}

.service-banner--sun {
  background: linear-gradient(135deg, var(--sun-soft) 0%, var(--surface-raised) 100%);
}

.service-banner__icon {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  border: 1px solid rgba(255, 255, 255, 0.64);
  border-radius: 20px;
  background: rgba(255, 253, 248, 0.72);
  box-shadow: 0 8px 20px rgba(48, 38, 23, 0.06);
}

.service-banner__img {
  width: 32px;
  height: 32px;
}

.service-banner__copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-raised);
  color: var(--ink);
}

.status-pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.status-pill__text {
  font-size: 11px;
  line-height: 1.25;
  letter-spacing: 0.01em;
}

.service-banner__desc {
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.55;
  letter-spacing: -0.005em;
}

.service-banner__ring {
  position: absolute;
  border: 1px solid var(--line);
  border-radius: 50%;
  pointer-events: none;
}

.service-banner__ring--a {
  top: -32px;
  right: -26px;
  width: 100px;
  height: 100px;
  opacity: 0.55;
}

.service-banner__ring--b {
  right: -52px;
  bottom: -58px;
  width: 138px;
  height: 138px;
  opacity: 0.35;
}

.feature-intro {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 22px 2px 6px;
}

.feature-intro__label {
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
}

.feature-intro__hint {
  color: var(--muted-light);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.feature-list {
  padding: 0 2px;
}

.feature-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid var(--line);
}

.feature-row:last-child {
  border-bottom: 0;
}

.feature-row__index {
  width: 24px;
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.feature-row__text {
  flex: 1;
  color: var(--ink-soft);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
}

.feature-row__check {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--forest-soft);
}

.feature-row__check-icon {
  width: 13px;
  height: 13px;
}

.service-note {
  display: flex;
  gap: 10px;
  align-items: stretch;
  margin-top: 14px;
  padding: 12px 13px;
  border-radius: 14px;
  background: var(--bg);
}

.service-note__line {
  flex: none;
  width: 2px;
  border-radius: 2px;
  background: var(--accent);
  opacity: 0.7;
}

.service-note__text {
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.65;
}
</style>
