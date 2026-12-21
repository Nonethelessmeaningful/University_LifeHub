import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CartAddPayload, CartLine, PickupOrder } from '@/types/cart'
import type { CampusId, Product, ShopService } from '@/types/domain'
import { hideToast } from '@/utils/feedback'

const ORDERS_STORAGE_KEY = 'jiaowoxuan:pickup-orders'
const MAX_ORDERS = 50

/** 三条可重复回放的已完成演示订单，用于汇报累计订单、评价、售后与发票。 */
const seedOrders: PickupOrder[] = [
  {
    id: 'seed-order-yican',
    code: 'SJTU-MH-620518',
    pickupNo: 'MH-620518',
    shopId: 'mh-yican-selfselect',
    shopName: '一餐二楼自选',
    lines: [
      {
        key: 'p-yican-braised-pork::_',
        productId: 'p-yican-braised-pork',
        productName: '本帮红烧肉',
        specText: '份量 · 标准',
        unitPriceCents: 900,
        quantity: 1,
      },
      {
        key: 'p-yican-tomato-egg::_',
        productId: 'p-yican-tomato-egg',
        productName: '番茄炒蛋',
        specText: '份量 · 标准',
        unitPriceCents: 500,
        quantity: 1,
      },
    ],
    totalCents: 1400,
    count: 2,
    fulfillment: 'dine_in',
    createdAt: '2026-12-20T04:06:00.000Z',
    pickupBy: '12:22',
    status: 'completed',
    completedAt: '2026-12-20T04:24:00.000Z',
    isSeed: true,
  },
  {
    id: 'seed-order-bakery',
    code: 'SJTU-MH-334920',
    pickupNo: 'MH-334920',
    shopId: 'mh-yulan-bakery',
    shopName: '玉兰苑面包坊',
    lines: [
      {
        key: 'p-yulan-croissant::_',
        productId: 'p-yulan-croissant',
        productName: '黄油可颂',
        specText: '标准份',
        unitPriceCents: 680,
        quantity: 1,
      },
      {
        key: 'p-yulan-sea-salt-roll::_',
        productId: 'p-yulan-sea-salt-roll',
        productName: '海盐卷',
        specText: '标准份',
        unitPriceCents: 620,
        quantity: 1,
      },
    ],
    totalCents: 1300,
    count: 2,
    fulfillment: 'pickup',
    createdAt: '2026-12-18T10:42:00.000Z',
    pickupBy: '18:56',
    status: 'completed',
    completedAt: '2026-12-18T11:01:00.000Z',
    isSeed: true,
  },
  {
    id: 'seed-order-lemon',
    code: 'SJTU-MH-817204',
    pickupNo: 'MH-817204',
    shopId: 'mh-hale-lemon-tea',
    shopName: '哈乐手打柠檬茶',
    lines: [
      {
        key: 'p-hale-lemon::大杯|少糖|去冰',
        productId: 'p-hale-lemon',
        productName: '招牌手打柠檬茶',
        specText: '大杯 · 少糖 · 去冰',
        unitPriceCents: 1290,
        quantity: 1,
      },
    ],
    totalCents: 1290,
    count: 1,
    fulfillment: 'pickup',
    createdAt: '2026-12-16T07:18:00.000Z',
    pickupBy: '15:32',
    status: 'completed',
    completedAt: '2026-12-16T07:35:00.000Z',
    isSeed: true,
  },
]

function cloneSeedOrders(): PickupOrder[] {
  return seedOrders.map((order) => ({
    ...order,
    lines: order.lines.map((line) => ({ ...line })),
  }))
}

function sortOrders(orders: PickupOrder[]): PickupOrder[] {
  return [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

function restoreOrders(): PickupOrder[] {
  try {
    const saved = uni.getStorageSync(ORDERS_STORAGE_KEY)
    if (!Array.isArray(saved)) return cloneSeedOrders()
    const seedIds = new Set(seedOrders.map((order) => order.id))
    const userOrders = (saved as PickupOrder[]).filter(
      (order) => order && typeof order.id === 'string' && !seedIds.has(order.id),
    )
    // 老版本本地订单缺少的状态字段按待取餐兼容，保留用户既有凭证。
    return sortOrders([...userOrders, ...cloneSeedOrders()]).slice(0, MAX_ORDERS)
  } catch {
    return cloneSeedOrders()
  }
}

function persistOrders(orders: PickupOrder[]): void {
  try {
    uni.setStorageSync(ORDERS_STORAGE_KEY, orders.slice(0, MAX_ORDERS))
  } catch {
    // 无痕模式或配额受限时，历史订单仅保留在当前会话内存中。
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * 点单链路唯一状态源：进店绑定 -> 规格加购 -> 购物袋 -> 确认结算 -> 取餐凭证。
 * 订单历史写入本地存储；“我的”页面可直接回看最近凭证。
 */
export const useCartStore = defineStore('cart', () => {
  const shopId = ref<string | null>(null)
  const lines = ref<CartLine[]>([])
  const drawerOpen = ref(false)
  const checkoutOpen = ref(false)
  const configuringProductId = ref<string | null>(null)
  const receipt = ref<PickupOrder | null>(null)
  const orders = ref<PickupOrder[]>(restoreOrders())

  const count = computed(() => lines.value.reduce((sum, line) => sum + line.quantity, 0))
  const subtotalCents = computed(() =>
    lines.value.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
  )
  const awaitingCount = computed(() => orders.value.filter((item) => item.status === 'awaiting_pickup').length)
  const completedOrders = computed(() =>
    orders.value.filter((item) => item.status === 'completed'),
  )

  function resetTransient(): void {
    drawerOpen.value = false
    checkoutOpen.value = false
    configuringProductId.value = null
    receipt.value = null
    hideToast()
  }

  /** 进入某家店时绑定购物车；换店则清空，避免跨店串单。 */
  function bindShop(nextShopId: string): void {
    if (shopId.value === nextShopId) return
    shopId.value = nextShopId
    lines.value = []
    resetTransient()
  }

  function leavePage(): void {
    resetTransient()
  }

  function quantityOfProduct(productId: string): number {
    return lines.value
      .filter((line) => line.productId === productId)
      .reduce((sum, line) => sum + line.quantity, 0)
  }

  /** 返回加入后的行 key；必选规格缺失或售罄时返回 null。 */
  function addItem(product: Product, payload: CartAddPayload): string | null {
    if (payload.quantity < 1) return null
    let unitPriceCents = product.priceCents
    const names: string[] = []

    for (let index = 0; index < product.specGroups.length; index += 1) {
      const group = product.specGroups[index]
      const selected = group.options.find((option) => option.name === payload.selections[index])
      if (!selected) {
        if (group.required) return null
        names.push('')
        continue
      }
      if (selected.soldOut) return null
      unitPriceCents += selected.priceDeltaCents
      names.push(selected.name)
    }

    const key = `${product.id}::${names.map((name) => name || '_').join('|')}`
    const existing = lines.value.find((line) => line.key === key)
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + payload.quantity)
      return key
    }

    lines.value.push({
      key,
      productId: product.id,
      productName: product.name,
      specText: names.filter(Boolean).join(' · '),
      unitPriceCents,
      quantity: Math.min(99, payload.quantity),
    })
    return key
  }

  function addConfigured(product: Product, payload: CartAddPayload): boolean {
    const key = addItem(product, payload)
    if (!key) return false
    configuringProductId.value = null
    drawerOpen.value = true
    checkoutOpen.value = false
    hideToast()
    return true
  }

  function openConfigure(productId: string): void {
    drawerOpen.value = false
    configuringProductId.value = productId
  }

  function closeConfigure(): void {
    configuringProductId.value = null
  }

  function openDrawer(): void {
    if (!count.value) return
    configuringProductId.value = null
    checkoutOpen.value = false
    drawerOpen.value = true
  }

  function closeDrawer(): void {
    drawerOpen.value = false
  }

  function setQuantity(key: string, quantity: number): void {
    const line = lines.value.find((item) => item.key === key)
    if (!line) return
    if (quantity <= 0) {
      removeLine(key)
      return
    }
    line.quantity = Math.max(1, Math.min(99, quantity))
  }

  function changeQuantity(key: string, delta: number): void {
    const line = lines.value.find((item) => item.key === key)
    if (line) setQuantity(key, line.quantity + delta)
  }

  function removeLine(key: string): void {
    lines.value = lines.value.filter((item) => item.key !== key)
    if (!lines.value.length) {
      checkoutOpen.value = false
      drawerOpen.value = false
    }
  }

  function clearCart(): void {
    lines.value = []
    drawerOpen.value = false
    checkoutOpen.value = false
  }

  function openCheckout(): void {
    if (!count.value) return
    drawerOpen.value = false
    configuringProductId.value = null
    checkoutOpen.value = true
    hideToast()
  }

  function closeCheckout(): void {
    checkoutOpen.value = false
  }

  function createPickupNumber(campusId: CampusId): { code: string; pickupNo: string } {
    const prefix = campusId === 'xuhui' ? 'XH' : 'MH'
    const digits = String(Math.floor(100000 + Math.random() * 900000))
    const pickupNo = `${prefix}-${digits}`
    return { pickupNo, code: `SJTU-${pickupNo}` }
  }

  function submitOrder(input: {
    shopId: string
    shopName: string
    campusId: CampusId
    fulfillment: ShopService
    readyInMinutes: number
  }): PickupOrder | null {
    if (!lines.value.length || shopId.value !== input.shopId) return null
    const now = new Date()
    const pickupAt = new Date(now.getTime() + input.readyInMinutes * 60_000)
    const { code, pickupNo } = createPickupNumber(input.campusId)
    const order: PickupOrder = {
      id: `pickup-${now.getTime()}-${pickupNo}`,
      code,
      pickupNo,
      shopId: input.shopId,
      shopName: input.shopName,
      lines: lines.value.map((line) => ({ ...line })),
      totalCents: subtotalCents.value,
      count: count.value,
      fulfillment: input.fulfillment,
      createdAt: now.toISOString(),
      pickupBy: `${pad(pickupAt.getHours())}:${pad(pickupAt.getMinutes())}`,
      status: 'awaiting_pickup',
    }
    orders.value = [order, ...orders.value].slice(0, MAX_ORDERS)
    persistOrders(orders.value)
    receipt.value = order
    lines.value = []
    drawerOpen.value = false
    checkoutOpen.value = false
    configuringProductId.value = null
    return order
  }

  function dismissReceipt(): void {
    receipt.value = null
  }

  /** 演示核销：仅推进本地状态，不触达档口或支付系统。 */
  function completePickup(orderId: string): boolean {
    const order = orders.value.find((item) => item.id === orderId)
    if (!order || order.status !== 'awaiting_pickup') return false
    order.status = 'completed'
    order.completedAt = new Date().toISOString()
    persistOrders(orders.value)
    if (receipt.value?.id === orderId) receipt.value = null
    return true
  }

  function reopenReceipt(order: PickupOrder): void {
    if (order.status === 'awaiting_pickup') receipt.value = order
  }

  function getOrderById(orderId: string): PickupOrder | undefined {
    return orders.value.find((item) => item.id === orderId)
  }

  /** 设置页的演示数据重置：清空购物袋，并恢复三条已完成演示订单。 */
  function resetDemoOrders(): void {
    shopId.value = null
    lines.value = []
    resetTransient()
    orders.value = cloneSeedOrders()
    try {
      uni.removeStorageSync(ORDERS_STORAGE_KEY)
    } catch {
      // 存储不可用时只重置内存状态。
    }
  }

  return {
    shopId,
    lines,
    drawerOpen,
    checkoutOpen,
    configuringProductId,
    receipt,
    orders,
    count,
    subtotalCents,
    awaitingCount,
    completedOrders,
    bindShop,
    leavePage,
    quantityOfProduct,
    addItem,
    addConfigured,
    openConfigure,
    closeConfigure,
    openDrawer,
    closeDrawer,
    setQuantity,
    changeQuantity,
    removeLine,
    clearCart,
    openCheckout,
    closeCheckout,
    submitOrder,
    dismissReceipt,
    completePickup,
    reopenReceipt,
    getOrderById,
    resetDemoOrders,
  }
})
