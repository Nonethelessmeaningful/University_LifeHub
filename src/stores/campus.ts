import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  areas,
  campuses,
  getAreaById,
  getCampusById,
  getCategoryNames,
  getProductsByShop,
  getReviewsByShop,
  shops,
} from '@/mock'
import type { CampusId, FeedSort, Shop, ShopWithDistance } from '@/types/domain'
import { haversineMeters, estimateWalkMinutes } from '@/utils/distance'
import { formatDistance, normalizeKeyword, SORT_OPTIONS } from '@/utils/format'

const CAMPUS_STORAGE_KEY = 'jiaowoxuan:selected-campus'
const AREA_STORAGE_KEY = 'jiaowoxuan:selected-area'

function readStorage(key: string): string {
  try {
    const value = uni.getStorageSync(key)
    return typeof value === 'string' ? value : ''
  } catch {
    return ''
  }
}

function writeStorage(key: string, value: string): void {
  try {
    uni.setStorageSync(key, value)
  } catch {
    // 无痕模式或存储配额受限时，状态仍保留在当前内存中。
  }
}

function restoreCampusId(): CampusId {
  const saved = readStorage(CAMPUS_STORAGE_KEY)
  return campuses.some((campus) => campus.id === saved) ? (saved as CampusId) : 'minhang'
}

function restoreAreaId(campusId: CampusId): string {
  const saved = readStorage(AREA_STORAGE_KEY)
  const savedArea = getAreaById(saved)
  if (savedArea && savedArea.campusId === campusId) return savedArea.id
  return getCampusById(campusId).defaultAreaId
}

export const useCampusStore = defineStore('campus', () => {
  const campusId = ref<CampusId>(restoreCampusId())
  const areaId = ref<string>(restoreAreaId(campusId.value))
  const sort = ref<FeedSort>('smart')
  const keyword = ref('')

  const campus = computed(() => getCampusById(campusId.value))
  const areasInCampus = computed(() => areas.filter((area) => area.campusId === campusId.value))
  const currentArea = computed(() => getAreaById(areaId.value) ?? areasInCampus.value[0])
  const sortOptions = SORT_OPTIONS
  const sortLabel = computed(
    () => SORT_OPTIONS.find((option) => option.value === sort.value)?.label ?? '综合推荐',
  )

  function decorateShop(shop: Shop): ShopWithDistance {
    const origin = currentArea.value
    const shopProducts = getProductsByShop(shop.id)
    const destination = getAreaById(shop.areaId)
    const straightMeters =
      destination && origin
        ? haversineMeters(
            { longitude: origin.longitude, latitude: origin.latitude },
            { longitude: destination.longitude, latitude: destination.latitude },
          )
        : 0
    // 直线距离 × 1.18 作为步行路线长度的演示估算，不用于真实导航。
    const distanceMeters = Math.max(40, Math.round((straightMeters * 1.18) / 10) * 10)
    return {
      ...shop,
      priceFromCents: shopProducts.length
        ? Math.min(...shopProducts.map((product) => product.priceCents))
        : 0,
      areaName: destination?.name ?? campus.value.name,
      distanceMeters,
      distanceText: formatDistance(distanceMeters),
      walkMinutes: estimateWalkMinutes(distanceMeters),
      products: shopProducts,
      featuredReview: getReviewsByShop(shop.id)[0],
    }
  }

  const campusShops = computed<ShopWithDistance[]>(() => {
    return shops
      .filter((shop) => shop.campusId === campusId.value)
      .map((shop) => decorateShop(shop))
  })

  function getShopWithDistance(shopId: string): ShopWithDistance | undefined {
    const shop = shops.find((item) => item.id === shopId)
    return shop ? decorateShop(shop) : undefined
  }

  const filteredShops = computed<ShopWithDistance[]>(() => {
    const tokens = keyword.value
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map(normalizeKeyword)
    if (!tokens.length) return campusShops.value

    return campusShops.value.filter((shop) => {
      const haystack = normalizeKeyword(
        [
          shop.name,
          shop.subtitle,
          shop.address,
          shop.areaName,
          ...shop.tags,
          ...shop.cuisines,
          ...shop.searchTerms,
          ...getCategoryNames(shop.categoryIds),
          shop.discount.label,
          ...shop.products.flatMap((product) => [product.name, product.description]),
        ].join(' '),
      )
      // 让“红烧肉 套餐”这类以空格分隔的多关键词也能命中。
      return tokens.every((token) => haystack.includes(token))
    })
  })

  const feed = computed<ShopWithDistance[]>(() => {
    const list = [...filteredShops.value]
    if (sort.value === 'nearby') {
      return list.sort((a, b) => a.distanceMeters - b.distanceMeters || b.rating - a.rating)
    }
    if (sort.value === 'rating') {
      return list.sort(
        (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount || a.distanceMeters - b.distanceMeters,
      )
    }
    if (sort.value === 'discount') {
      return list.sort(
        (a, b) =>
          b.discount.sortWeight - a.discount.sortWeight || a.distanceMeters - b.distanceMeters,
      )
    }
    return list.sort(
      (a, b) => b.recommendScore - a.recommendScore || b.rating - a.rating || a.distanceMeters - b.distanceMeters,
    )
  })

  const hasActiveKeyword = computed(() => normalizeKeyword(keyword.value).length > 0)
  const resultSummary = computed(() => {
    if (!hasActiveKeyword.value) return `本校区已收录 ${feed.value.length} 家好店`
    return `找到 ${feed.value.length} 家与“${keyword.value.trim()}”相关的店`
  })

  function setCampus(nextCampusId: CampusId): void {
    if (nextCampusId === campusId.value) return
    if (!campuses.some((item) => item.id === nextCampusId)) return
    campusId.value = nextCampusId
    areaId.value = getCampusById(nextCampusId).defaultAreaId
    sort.value = 'smart'
    keyword.value = ''
    writeStorage(CAMPUS_STORAGE_KEY, campusId.value)
    writeStorage(AREA_STORAGE_KEY, areaId.value)
  }

  function setArea(nextAreaId: string): void {
    const nextArea = getAreaById(nextAreaId)
    if (!nextArea || nextArea.campusId !== campusId.value) return
    areaId.value = nextAreaId
    writeStorage(AREA_STORAGE_KEY, areaId.value)
  }

  function setSort(nextSort: FeedSort): void {
    sort.value = nextSort
  }

  function setKeyword(nextKeyword: string): void {
    keyword.value = nextKeyword
  }

  function clearKeyword(): void {
    keyword.value = ''
  }

  function quickSearch(term: string): void {
    keyword.value = term
    sort.value = 'smart'
  }

  return {
    campusId,
    areaId,
    sort,
    keyword,
    campus,
    areasInCampus,
    currentArea,
    sortOptions,
    sortLabel,
    campusShops,
    getShopWithDistance,
    feed,
    hasActiveKeyword,
    resultSummary,
    setCampus,
    setArea,
    setSort,
    setKeyword,
    clearKeyword,
    quickSearch,
  }
})
