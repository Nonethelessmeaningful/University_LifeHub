<script setup lang="ts">
import { useCampusStore } from '@/stores/campus'
import { useUiStore } from '@/stores/ui'
import { showToast } from '@/utils/feedback'
import BottomSheet from './BottomSheet.vue'

const campus = useCampusStore()
const ui = useUiStore()

function chooseArea(areaId: string): void {
  const changed = areaId !== campus.areaId
  campus.setArea(areaId)
  ui.closeAreaPicker()
  if (changed) showToast(`出发点已切换为${campus.currentArea.shortName}`)
}
</script>

<template>
  <BottomSheet
    :visible="ui.areaPickerOpen"
    title="你现在在校园的哪里？"
    eyebrow="WHERE ARE YOU · 选择出发点"
    @close="ui.closeAreaPicker()"
  >
    <text class="area-lead">
      选一个离你最近的校园地标，我们会以它为起点估算到各店的步行距离。
    </text>
    <view class="area-list">
      <button
        v-for="area in campus.areasInCampus"
        :key="area.id"
        class="area-option pressable"
        :class="{ 'area-option--active': area.id === campus.areaId }"
        :aria-pressed="area.id === campus.areaId"
        @click="chooseArea(area.id)"
      >
        <view class="area-option__icon">
          <image class="area-option__pin" src="/static/icons/pin-ink.png" mode="aspectFit" />
        </view>
        <view class="area-option__copy">
          <text class="area-option__name">{{ area.name }}</text>
          <text class="area-option__desc">{{ area.description }}</text>
        </view>
        <view class="area-option__radio">
          <image
            v-if="area.id === campus.areaId"
            class="area-option__check"
            src="/static/icons/check-forest.png"
            mode="aspectFit"
          />
        </view>
      </button>
    </view>
    <view class="area-privacy">
      <text class="area-privacy__tag">DEMO MODE</text>
      <text class="area-privacy__text">
        不会调用真实定位，也不会上传位置。演示距离为地标间的估算值。
      </text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.area-lead {
  display: block;
  margin: 0 2px 16px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

.area-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.area-option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 62px;
  padding: 9px 12px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface-raised);
  text-align: left;
}

.area-option--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  box-shadow: inset 0 0 0 1px var(--forest);
}

.area-option__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 13px;
  background: var(--bg);
}

.area-option--active .area-option__icon {
  background: var(--surface-raised);
}

.area-option__pin {
  width: 20px;
  height: 20px;
}

.area-option__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.area-option__name {
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.area-option__desc {
  overflow: hidden;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.area-option__radio {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1.5px solid var(--line-strong);
  border-radius: 50%;
  background: var(--surface-raised);
}

.area-option--active .area-option__radio {
  border-color: var(--forest);
  background: var(--surface-raised);
}

.area-option__check {
  width: 14px;
  height: 14px;
}

.area-privacy {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 16px;
  padding: 12px 13px;
  border-radius: 14px;
  background: var(--bg);
}

.area-privacy__tag {
  flex: none;
  margin-top: 1px;
  color: var(--accent-strong);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.1em;
  line-height: 1.8;
}

.area-privacy__text {
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.6;
}
</style>
