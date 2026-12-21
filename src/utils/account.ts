import type { AfterSaleReason } from '@/types/account'
import type { PickupOrder } from '@/types/cart'
import type { ShopService } from '@/types/domain'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatOrderDate(iso: string, withYear = false): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const prefix = withYear ? `${date.getFullYear()}年` : ''
  return `${prefix}${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function orderStatusLabel(order: PickupOrder): string {
  return order.status === 'awaiting_pickup' ? '待取餐' : '已完成'
}

export function fulfillmentLabel(service: ShopService): string {
  if (service === 'dine_in') return '食堂堂食'
  if (service === 'delivery') return '校园配送'
  return '到店自取'
}

export function orderAmount(cents: number): string {
  const yuan = cents / 100
  return `¥${Number.isInteger(yuan) ? yuan : yuan.toFixed(2).replace(/0$/, '')}`
}

export const AFTER_SALE_REASONS: Array<{ value: AfterSaleReason; label: string; hint: string }> = [
  { value: 'missing_item', label: '漏送 / 少件', hint: '商品数量或搭配与订单不一致' },
  { value: 'quality', label: '口味或品质问题', hint: '异物、变凉、与描述明显不符' },
  { value: 'wrong_item', label: '错送商品', hint: '收到的商品或规格不对' },
  { value: 'other', label: '其他情况', hint: '补充说明即可，我们会尽快查看' },
]

export function afterSaleReasonLabel(reason: AfterSaleReason): string {
  return AFTER_SALE_REASONS.find((item) => item.value === reason)?.label ?? '其他情况'
}

export function reviewDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${date.getMonth() + 1}月${date.getDate()}日`
}
