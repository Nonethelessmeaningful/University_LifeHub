<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useCampusStore } from '@/stores/campus'
import type { CampusId } from '@/types/domain'

const campus = useCampusStore()
const { keyword, campusId } = storeToRefs(campus)
const focused = ref(false)

const SUGGESTIONS: Record<CampusId, string[]> = {
  minhang: ['自选', '柠檬茶', '现烤', '牛肉面'],
  xuhui: ['红烧肉', '烤鱼', '牛肉面', '拿铁'],
}

const suggestions = computed(() => SUGGESTIONS[campusId.value])
</script>

<template>
  <view class="search-wrap">
    <view class="search-box" :class="{ 'search-box--focused': focused }">
      <image class="search-box__icon" src="/static/icons/search.png" mode="aspectFit" />
      <input
        v-model="keyword"
        class="search-box__input"
        type="text"
        maxlength="24"
        confirm-type="search"
        placeholder="搜索食堂、档口或想吃的"
        placeholder-class="search-placeholder"
        aria-label="搜索食堂、档口或想吃的"
        @focus="focused = true"
        @blur="focused = false"
      />
      <button
        v-if="keyword"
        class="search-box__clear pressable"
        aria-label="清空搜索关键词"
        @click="campus.clearKeyword()"
      >
        <image class="search-box__clear-icon" src="/static/icons/close.png" mode="aspectFit" />
      </button>
      <text v-else class="search-box__hint">搜索</text>
    </view>

    <view v-if="!campus.hasActiveKeyword" class="suggestions">
      <text class="suggestions__label">热门</text>
      <button
        v-for="term in suggestions"
        :key="term"
        class="suggestion-chip pressable"
        @click="campus.quickSearch(term)"
      >
        {{ term }}
      </button>
    </view>
  </view>
</template>

<style scoped>
.search-wrap {
  position: relative;
  z-index: 2;
  padding: 0 20px;
}

.search-box {
  display: flex;
  align-items: center;
  min-height: 46px;
  padding: 0 12px 0 13px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: var(--bg-deep);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.search-box--focused {
  border-color: var(--forest);
  background: var(--surface);
  box-shadow: 0 0 0 3px var(--forest-soft);
}

.search-box__icon {
  flex: none;
  width: 19px;
  height: 19px;
  margin-right: 8px;
  opacity: 0.72;
}

.search-box__input {
  flex: 1;
  min-width: 0;
  height: 44px;
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 44px;
}

.search-box__clear {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface);
}

.search-box__clear-icon {
  width: 15px;
  height: 15px;
  opacity: 0.65;
}

.search-box__hint {
  flex: none;
  padding-left: 8px;
  color: var(--forest-text);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
}

.suggestions {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 42px;
  padding: 4px 0 2px;
  overflow: hidden;
}

.suggestions__label {
  flex: none;
  margin-right: 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}

.suggestion-chip {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 11px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}
</style>
