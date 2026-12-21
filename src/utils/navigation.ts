export type NavigationProviderId = 'amap' | 'baidu' | 'tencent'

export interface NavigationPlace {
  id: string
  name: string
  address: string
  campusName: string
  distanceText: string
  walkMinutes: number
  longitude: number
  latitude: number
}

export interface NavigationProvider {
  id: NavigationProviderId
  name: string
  en: string
  accent: string
  buildUrl(place: NavigationPlace): string
}

export interface NavigationOpenResult {
  ok: boolean
  mode: 'web-link' | 'clipboard' | 'native' | 'blocked'
  message?: string
}

/** 预留统一导航适配口：未来接入校方 SDK / 小程序插件时只需替换它。 */
export interface NavigationAdapter {
  open(url: string, place: NavigationPlace): Promise<NavigationOpenResult>
}

export const NAVIGATION_PROVIDERS: NavigationProvider[] = [
  {
    id: 'amap',
    name: '高德地图',
    en: 'AMAP',
    accent: '#1677ff',
    buildUrl: (place) =>
      `https://uri.amap.com/marker?position=${place.longitude},${place.latitude}&name=${encodeURIComponent(place.name)}&src=jiaowoxuan&coordinate=gaode&callnative=1`,
  },
  {
    id: 'baidu',
    name: '百度地图',
    en: 'BAIDU MAP',
    accent: '#2468f2',
    buildUrl: (place) =>
      `https://api.map.baidu.com/marker?location=${place.latitude},${place.longitude}&title=${encodeURIComponent(place.name)}&content=${encodeURIComponent(place.address)}&output=html&coord_type=gcj02&src=jiaowoxuan`,
  },
  {
    id: 'tencent',
    name: '腾讯地图',
    en: 'TENCENT MAP',
    accent: '#2d8cf0',
    buildUrl: (place) =>
      `https://apis.map.qq.com/uri/v1/marker?marker=coord:${place.latitude},${place.longitude};title:${encodeURIComponent(place.name)};addr:${encodeURIComponent(place.address)}&referer=jiaowoxuan`,
  },
]

export function buildNavigationUrl(providerId: NavigationProviderId, place: NavigationPlace): string {
  const provider = NAVIGATION_PROVIDERS.find((item) => item.id === providerId) ?? NAVIGATION_PROVIDERS[0]
  return provider.buildUrl(place)
}

/**
 * 当前默认实现：
 * - H5：新窗口打开公开地图的占位链接；
 * - 小程序 / App：导航 SDK 尚未接入，先复制同一链接，待适配器接管。
 */
const defaultAdapter: NavigationAdapter = {
  async open(url, place) {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const opened = window.open(url, '_blank')
      if (opened) opened.opener = null
      return { ok: true, mode: 'web-link' }
    }
    uni.setClipboardData({
      data: url,
      success: () => undefined,
    })
    return {
      ok: true,
      mode: 'clipboard',
      message: `导航 SDK 尚未接入，已复制到「${place.name}」的地图链接`,
    }
  },
}

let navigationAdapter: NavigationAdapter = defaultAdapter

export function registerNavigationAdapter(adapter: NavigationAdapter): void {
  navigationAdapter = adapter
}

export function openNavigationLink(providerId: NavigationProviderId, place: NavigationPlace): Promise<NavigationOpenResult> {
  return navigationAdapter.open(buildNavigationUrl(providerId, place), place)
}
