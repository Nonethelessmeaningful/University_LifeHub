import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CampusCoupon, CouponStatus, InvoiceDraft, InvoiceRecord } from '@/types/account'

const COUPONS_KEY = 'jiaowoxuan:coupons'
const INVOICES_KEY = 'jiaowoxuan:invoices'

const seedCoupons: CampusCoupon[] = [
  {
    id: 'coupon-dining-5',
    title: '校园餐饮立减券',
    subtitle: '好好吃饭，也好好省一点',
    valueLabel: '¥5',
    condition: '满 ¥20 可用',
    scope: '闵行校区 · 校园好店',
    expiresAt: '2026-12-31',
    code: 'JX-DEMO-0501',
    status: 'available',
    tone: 'forest',
  },
  {
    id: 'coupon-tea-half',
    title: '第二杯半价券',
    subtitle: '哈乐手打柠檬茶 · 大杯可用',
    valueLabel: '5折',
    condition: '第二杯同款享半价',
    scope: '哈乐手打柠檬茶',
    expiresAt: '2026-12-30',
    code: 'JX-TEA-0502',
    status: 'available',
    shopId: 'mh-hale-lemon-tea',
    tone: 'crimson',
  },
  {
    id: 'coupon-bakery-3',
    title: '烘焙满减券',
    subtitle: '已用于玉兰苑面包坊订单',
    valueLabel: '¥3',
    condition: '满 ¥15 可用',
    scope: '玉兰苑面包坊',
    expiresAt: '2026-12-20',
    code: 'JX-BAK-0301',
    status: 'used',
    shopId: 'mh-yulan-bakery',
    tone: 'gold',
  },
  {
    id: 'coupon-breakfast-2',
    title: '早餐元气券',
    subtitle: '早起也要好好吃早餐',
    valueLabel: '¥2',
    condition: '满 ¥10 可用',
    scope: '校园早餐档口',
    expiresAt: '2026-12-15',
    code: 'JX-MOR-0201',
    status: 'expired',
    tone: 'sky',
  },
]

const seedInvoices: InvoiceRecord[] = [
  {
    id: 'invoice-seed-bakery',
    orderId: 'seed-order-bakery',
    orderLabel: '玉兰苑面包坊 · 2 件',
    titleType: 'personal',
    title: '交大生活家（演示）',
    email: 'demo@sjtu.edu.cn',
    amountCents: 1300,
    createdAt: '2026-12-19T02:00:00.000Z',
    status: 'issued',
    number: 'SJTU-DEMO-20261219-0001',
  },
]

function readCoupons(): CampusCoupon[] {
  try {
    const saved = uni.getStorageSync(COUPONS_KEY)
    return Array.isArray(saved) ? (saved as CampusCoupon[]) : seedCoupons.map((item) => ({ ...item }))
  } catch {
    return seedCoupons.map((item) => ({ ...item }))
  }
}

function readInvoices(): InvoiceRecord[] {
  try {
    const saved = uni.getStorageSync(INVOICES_KEY)
    return Array.isArray(saved) ? (saved as InvoiceRecord[]) : seedInvoices.map((item) => ({ ...item }))
  } catch {
    return seedInvoices.map((item) => ({ ...item }))
  }
}

function persistCoupons(coupons: CampusCoupon[]): void {
  try {
    uni.setStorageSync(COUPONS_KEY, coupons)
  } catch {
    // 设置不可用时仅有当前会话状态。
  }
}

function persistInvoices(invoices: InvoiceRecord[]): void {
  try {
    uni.setStorageSync(INVOICES_KEY, invoices)
  } catch {
    // 设置不可用时仅有当前会话状态。
  }
}

export const useBenefitsStore = defineStore('benefits', () => {
  const coupons = ref<CampusCoupon[]>(readCoupons())
  const invoices = ref<InvoiceRecord[]>(readInvoices())

  const availableCoupons = computed(() => coupons.value.filter((item) => item.status === 'available'))
  const usedCoupons = computed(() => coupons.value.filter((item) => item.status === 'used'))
  const expiredCoupons = computed(() => coupons.value.filter((item) => item.status === 'expired'))

  function setCouponStatus(couponId: string, status: CouponStatus): void {
    const coupon = coupons.value.find((item) => item.id === couponId)
    if (!coupon) return
    coupon.status = status
    persistCoupons(coupons.value)
  }

  function invoiceForOrder(orderId: string): InvoiceRecord | undefined {
    return invoices.value.find((item) => item.orderId === orderId)
  }

  function createInvoice(draft: InvoiceDraft, amountCents: number, orderLabel: string): InvoiceRecord | null {
    const title = draft.title.trim()
    const email = draft.email.trim()
    if (!draft.orderId || !title || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
    if (invoiceForOrder(draft.orderId)) return invoiceForOrder(draft.orderId) ?? null
    const now = new Date()
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate(),
    ).padStart(2, '0')}`
    const invoice: InvoiceRecord = {
      id: `invoice-${now.getTime()}`,
      orderId: draft.orderId,
      orderLabel,
      titleType: draft.titleType,
      title: title.slice(0, 50),
      email: email.slice(0, 80),
      amountCents,
      createdAt: now.toISOString(),
      status: 'issued',
      number: `SJTU-DEMO-${stamp}-${String(invoices.value.length + 1).padStart(4, '0')}`,
    }
    invoices.value = [invoice, ...invoices.value].slice(0, 40)
    persistInvoices(invoices.value)
    return invoice
  }

  function resetBenefits(): void {
    coupons.value = seedCoupons.map((item) => ({ ...item }))
    invoices.value = seedInvoices.map((item) => ({ ...item }))
    for (const key of [COUPONS_KEY, INVOICES_KEY]) {
      try {
        uni.removeStorageSync(key)
      } catch {
        // 忽略存储不可用；内存状态已恢复。
      }
    }
  }

  return {
    coupons,
    invoices,
    availableCoupons,
    usedCoupons,
    expiredCoupons,
    setCouponStatus,
    invoiceForOrder,
    createInvoice,
    resetBenefits,
  }
})
