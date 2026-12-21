import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { getServiceNotice } from '@/mock'
import type { ServiceKey, ShopWithDistance } from '@/types/domain'
import { hideToast } from '@/utils/feedback'
import { useCampusStore } from './campus'

/**
 * 只保存跨组件共享的浮层状态；按钮选中态等局部 UI 状态留在各自组件内。
 */
export const useUiStore = defineStore('ui', () => {
  const campusStore = useCampusStore()
  const selectedShopId = ref<string | null>(null)
  const activeServiceKey = ref<ServiceKey | null>(null)
  const areaPickerOpen = ref(false)

  const selectedShop = computed<ShopWithDistance | null>(() => {
    if (!selectedShopId.value) return null
    return (
      campusStore.feed.find((shop) => shop.id === selectedShopId.value) ??
      campusStore.campusShops.find((shop) => shop.id === selectedShopId.value) ??
      null
    )
  })
  const activeService = computed(() =>
    activeServiceKey.value ? getServiceNotice(activeServiceKey.value) : undefined,
  )
  const isOverlayOpen = computed(() =>
    Boolean(selectedShop.value || activeService.value || areaPickerOpen.value),
  )

  // 切换校区后旧店铺不再存在，清掉悬空 id，避免不可见浮层仍锁住页面滚动。
  watch(
    () => campusStore.campusId,
    () => {
      selectedShopId.value = null
      activeServiceKey.value = null
      areaPickerOpen.value = false
    },
  )

  function openShop(shopId: string): void {
    hideToast()
    areaPickerOpen.value = false
    activeServiceKey.value = null
    selectedShopId.value = shopId
  }

  function closeShop(): void {
    selectedShopId.value = null
  }

  function openService(key: ServiceKey): void {
    hideToast()
    areaPickerOpen.value = false
    selectedShopId.value = null
    activeServiceKey.value = key
  }

  function closeService(): void {
    activeServiceKey.value = null
  }

  function openAreaPicker(): void {
    hideToast()
    activeServiceKey.value = null
    selectedShopId.value = null
    areaPickerOpen.value = true
  }

  function closeAreaPicker(): void {
    areaPickerOpen.value = false
  }

  function closeAllOverlays(): void {
    hideToast()
    selectedShopId.value = null
    activeServiceKey.value = null
    areaPickerOpen.value = false
  }

  return {
    selectedShopId,
    activeServiceKey,
    areaPickerOpen,
    selectedShop,
    activeService,
    isOverlayOpen,
    openShop,
    closeShop,
    openService,
    closeService,
    openAreaPicker,
    closeAreaPicker,
    closeAllOverlays,
  }
})
