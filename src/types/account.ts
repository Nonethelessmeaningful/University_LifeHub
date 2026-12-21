/** 账户偏好、卡券、发票与社区互动的本地演示模型。 */

export type AppLanguage = 'zh-CN' | 'en-US'
export type PaymentMethod = 'campus_card' | 'wechat' | 'alipay'

export interface AppPreferences {
  language: AppLanguage
  paymentMethod: PaymentMethod
  campusCardFirst: boolean
}

export type CouponStatus = 'available' | 'used' | 'expired'

export interface CampusCoupon {
  id: string
  title: string
  subtitle: string
  valueLabel: string
  condition: string
  scope: string
  expiresAt: string
  code: string
  status: CouponStatus
  shopId?: string
  tone: 'forest' | 'crimson' | 'gold' | 'sky'
}

export interface InvoiceRecord {
  id: string
  orderId: string
  orderLabel: string
  titleType: 'personal' | 'organization'
  title: string
  email: string
  amountCents: number
  createdAt: string
  status: 'processing' | 'issued'
  number?: string
}

export interface InvoiceDraft {
  orderId: string
  titleType: 'personal' | 'organization'
  title: string
  email: string
}

export interface UserComment {
  id: string
  orderId: string
  shopId: string
  shopName: string
  rating: number
  content: string
  tags: string[]
  createdAt: string
  likes: number
}

export type AfterSaleReason = 'missing_item' | 'quality' | 'wrong_item' | 'other'

export interface AfterSaleTicket {
  id: string
  orderId: string
  reason: AfterSaleReason
  note: string
  status: 'received'
  createdAt: string
}
