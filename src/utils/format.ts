import type { SortOption } from '@/types/domain'

export const SORT_OPTIONS: SortOption[] = [
  { value: 'smart', label: '综合推荐' },
  { value: 'nearby', label: '离我最近' },
  { value: 'rating', label: '评分优先' },
  { value: 'discount', label: '折扣优先' },
]

export function formatDistance(meters: number): string {
  if (meters < 1000) return `约 ${Math.max(10, Math.round(meters / 10) * 10)} m`
  return `约 ${(meters / 1000).toFixed(1)} km`
}

/** 分 → 元。整数金额省略小数，非整数保留两位小数。 */
export function formatYuan(cents: number): string {
  const yuan = cents / 100
  return Number.isInteger(yuan) ? String(yuan) : yuan.toFixed(2).replace(/0$/, '')
}

export function formatPrice(cents: number): string {
  return `¥${formatYuan(cents)}`
}

export function formatCount(count: number): string {
  if (count >= 10_000) return `${(count / 10_000).toFixed(1).replace(/\.0$/, '')}万`
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`
  return String(count)
}

export function formatRating(rating: number): string {
  return rating.toFixed(1)
}

export function normalizeKeyword(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '')
}

export function formatSpecDelta(deltaCents: number): string {
  if (deltaCents === 0) return ''
  return `+${formatPrice(deltaCents)}`
}
