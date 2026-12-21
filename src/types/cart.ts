import type { ShopService } from './domain'

export interface CartAddPayload {
  selections: string[]
  quantity: number
}

export interface CartLine {
  /** 商品 + 已选规格的组合键 */
  key: string
  productId: string
  productName: string
  specText: string
  unitPriceCents: number
  quantity: number
}

export interface OrderReceipt {
  code: string
  totalCents: number
  count: number
  fulfillment: ShopService
}

export type PickupOrderStatus = 'awaiting_pickup' | 'completed'

/** 可在“我的”中回看的演示取餐凭证。 */
export interface PickupOrder {
  id: string
  /** 完整核销编号，例如 SJTU-MH-482719 */
  code: string
  /** 绿色取餐凭证上突出展示的预定号，例如 MH-482719 */
  pickupNo: string
  shopId: string
  shopName: string
  lines: CartLine[]
  totalCents: number
  count: number
  fulfillment: ShopService
  createdAt: string
  /** 建议取餐时间，例如 12:45 前 */
  pickupBy: string
  status: PickupOrderStatus
  /** 完成取餐的演示时间；历史种子订单预填。 */
  completedAt?: string
  /** 本地演示订单的历史数据标记。 */
  isSeed?: boolean
}
