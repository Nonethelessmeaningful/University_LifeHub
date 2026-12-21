<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import BottomNav from '@/components/BottomNav.vue'
import EmptyState from '@/components/EmptyState.vue'
import HeroBanner from '@/components/HeroBanner.vue'
import HomeHeader from '@/components/HomeHeader.vue'
import QuickServices from '@/components/QuickServices.vue'
import SearchBar from '@/components/SearchBar.vue'
import ShopCard from '@/components/ShopCard.vue'
import SortBar from '@/components/SortBar.vue'
import AreaPickerSheet from '@/components/AreaPickerSheet.vue'
import ServiceSheet from '@/components/ServiceSheet.vue'
import { useCampusStore } from '@/stores/campus'
import type { ShopWithDistance } from '@/types/domain'
import { hideToast, showToast } from '@/utils/feedback'

const campus = useCampusStore()
const { feed, keyword, campusId } = storeToRefs(campus)

const viewportWidth = ref(375)
const cardWidth = computed(() => (Math.min(viewportWidth.value, 480) - 40 - 12) / 2)

function updateViewportWidth(): void {
  try {
    viewportWidth.value = uni.getSystemInfoSync().windowWidth
  } catch {
    viewportWidth.value = 375
  }
}

function imageHeightFor(shop: ShopWithDistance): number {
  return Math.max(96, Math.round(cardWidth.value / shop.coverAspect))
}

function handlePick(): void {
  const firstMatch = feed.value[0]
  if (!firstMatch) {
    showToast('先清空搜索，再挑一份今天想吃的')
    return
  }
  openShopDetail(firstMatch.id)
}

function openShopDetail(shopId: string): void {
  hideToast()
  uni.navigateTo({ url: `/pages/shop/detail?id=${encodeURIComponent(shopId)}` })
}

function handleEmptyCampusSwitch(): void {
  hideToast()
  const next = campusId.value === 'minhang' ? 'xuhui' : 'minhang'
  campus.setCampus(next)
  showToast(`已切换到${campus.campus.shortName}校区 · 看看这里的味道`)
}

let removeResizeListener: (() => void) | undefined

onMounted(() => {
  updateViewportWidth()
  // #ifdef H5
  window.addEventListener('resize', updateViewportWidth)
  removeResizeListener = () => window.removeEventListener('resize', updateViewportWidth)
  // #endif
})

onUnmounted(() => {
  removeResizeListener?.()
})
</script>

<template>
  <view class="home page-content">
    <HomeHeader />
    <view class="home__hero">
      <HeroBanner />
    </view>

    <SearchBar />
    <SortBar />

    <view v-if="feed.length" class="waterfall" role="list" aria-label="校园好店瀑布流">
      <view
        v-for="shop in feed"
        :key="shop.id"
        class="waterfall__item rise-in"
        role="listitem"
      >
        <ShopCard
          :shop="shop"
          :image-height="imageHeightFor(shop)"
          @select="openShopDetail"
        />
      </view>
    </view>
    <EmptyState
      v-else
      :keyword="keyword.trim()"
      @clear="campus.clearKeyword()"
      @change-campus="handleEmptyCampusSwitch"
    />

    <QuickServices />

    <view class="home__foot">
      <text class="home__foot-word">交我选 · SJTU LifeHub</text>
      <text class="home__foot-note">产品演示 · 店铺、菜品、优惠与距离均为模拟数据</text>
    </view>

    <BottomNav active="home" @pick="handlePick" />

    <ServiceSheet />
    <AreaPickerSheet />
  </view>
</template>

<style scoped>
.home {
  position: relative;
  min-height: 100vh;
  background: var(--bg);
}

.home__hero {
  position: relative;
}

.waterfall {
  padding: 9px 20px 0;
  column-count: 2;
  column-gap: 12px;
}

.waterfall__item {
  display: block;
  width: 100%;
  margin: 0 0 12px;
  break-inside: avoid;
  -webkit-column-break-inside: avoid;
  page-break-inside: avoid;
}

.home__foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 22px calc(104px + var(--safe-bottom));
  text-align: center;
}

.home__foot-word {
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.04em;
}

.home__foot-note {
  margin-top: 7px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
  letter-spacing: 0;
}
</style>
