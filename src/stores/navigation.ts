import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getAreaById, getCampusById } from '@/mock'
import type { ShopWithDistance } from '@/types/domain'
import type { NavigationPlace, NavigationProviderId } from '@/utils/navigation'

export const useNavigationStore = defineStore('navigation', () => {
  const sheetOpen = ref(false)
  const providerId = ref<NavigationProviderId>('amap')
  const place = ref<NavigationPlace | null>(null)

  const isSheetOpen = computed(() => sheetOpen.value && place.value !== null)

  /** 店铺位置由校园地标坐标派生：当前是演示点，正式版改为门店 POI。 */
  function openForShop(shop: ShopWithDistance): void {
    const area = getAreaById(shop.areaId)
    if (!area) return
    place.value = {
      id: shop.id,
      name: shop.name,
      address: shop.address,
      campusName: getCampusById(shop.campusId).name,
      distanceText: shop.distanceText,
      walkMinutes: shop.walkMinutes,
      longitude: area.longitude,
      latitude: area.latitude,
    }
    sheetOpen.value = true
  }

  function selectProvider(next: NavigationProviderId): void {
    providerId.value = next
  }

  function close(): void {
    sheetOpen.value = false
  }

  return {
    sheetOpen,
    isSheetOpen,
    providerId,
    place,
    openForShop,
    selectProvider,
    close,
  }
})
