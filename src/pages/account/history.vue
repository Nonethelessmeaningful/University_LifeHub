<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { useCartStore } from '@/stores/cart'
import type { PickupOrder } from '@/types/cart'
import { formatOrderDate, fulfillmentLabel, orderAmount, orderStatusLabel } from '@/utils/account'

type FilterKey = 'all' | 'awaiting_pickup' | 'completed'

const cart = useCartStore()
const { orders } = storeToRefs(cart)
const filter = ref<FilterKey>('all')

const filters: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'awaiting_pickup', label: '待取餐' },
  { key: 'completed', label: '已完成' },
]

const filteredOrders = computed(() =>
  filter.value === 'all' ? orders.value : orders.value.filter((order) => order.status === filter.value),
)

const groupedOrders = computed(() => {
  const groups: Array<{ month: string; items: PickupOrder[] }> = []
  for (const order of filteredOrders.value) {
    const date = new Date(order.createdAt)
    const month = `${date.getFullYear()}年${date.getMonth() + 1}月`
    const group = groups.find((item) => item.month === month)
    if (group) group.items.push(order)
    else groups.push({ month, items: [order] })
  }
  return groups
})

function filterCount(key: FilterKey): number {
  if (key === 'all') return orders.value.length
  return orders.value.filter((order) => order.status === key).length
}

function openOrder(orderId: string): void {
  uni.navigateTo({ url: `/pages/account/order?id=${encodeURIComponent(orderId)}` })
}

function showCode(order: PickupOrder): void {
  cart.reopenReceipt(order)
  uni.navigateTo({ url: `/pages/shop/detail?id=${encodeURIComponent(order.shopId)}` })
}

function goExplore(): void {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="我的订单" eyebrow="ORDER HISTORY" />
    <view class="account-content">
      <view class="page-intro">
        <text class="page-title">每一餐，都有记录。</text>
        <text class="page-desc">查看累计订单、历史取餐码与消费明细。</text>
      </view>

      <view class="filter-row" role="tablist" aria-label="订单状态筛选">
        <button
          v-for="item in filters"
          :key="item.key"
          class="filter-pill"
          :class="{ 'filter-pill--active': filter === item.key }"
          :aria-selected="filter === item.key"
          @click="filter = item.key"
        >
          {{ item.label }}
          <text class="filter-pill__count">{{ filterCount(item.key) }}</text>
        </button>
      </view>

      <view v-if="groupedOrders.length" class="order-groups">
        <view v-for="group in groupedOrders" :key="group.month" class="order-group">
          <view class="group-head">
            <text class="group-month">{{ group.month }}</text>
            <text class="group-count">{{ group.items.length }} 笔</text>
          </view>
          <view class="order-list">
            <view
              v-for="order in group.items"
              :key="order.id"
              class="order-card"
              role="button"
              tabindex="0"
              :aria-label="`查看 ${order.shopName} 订单详情`"
              @click="openOrder(order.id)"
            >
              <view class="order-card__top">
                <view class="order-mark" :class="{ 'order-mark--live': order.status === 'awaiting_pickup' }">
                  {{ order.shopName.slice(0, 1) }}
                </view>
                <view class="order-info">
                  <text class="order-shop">{{ order.shopName }}</text>
                  <text class="order-date">{{ formatOrderDate(order.createdAt) }} · {{ fulfillmentLabel(order.fulfillment) }}</text>
                </view>
                <text class="status-pill" :class="`status-pill--${order.status}`">{{ orderStatusLabel(order) }}</text>
              </view>
              <view class="order-card__summary">
                <text class="order-items">
                  {{ order.lines.map((line) => `${line.productName} ×${line.quantity}`).join('、') }}
                </text>
                <text class="order-total">{{ orderAmount(order.totalCents) }}</text>
              </view>
              <view class="order-card__foot">
                <text class="order-id">共 {{ order.count }} 件 · {{ order.pickupNo }}</text>
                <view class="order-actions">
                  <button
                    v-if="order.status === 'awaiting_pickup'"
                    class="text-action text-action--strong"
                    @click.stop="showCode(order)"
                  >
                    查看取餐码
                  </button>
                  <button class="text-action" @click.stop="openOrder(order.id)">查看详情 ›</button>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-else class="empty-state">
        <view class="empty-state__mark">单</view>
        <text class="empty-state__title">这里还没有{{ filter === 'awaiting_pickup' ? '待取餐订单' : '已完成订单' }}</text>
        <text class="empty-state__desc">去校园里逛逛，下一顿好味正在等你。</text>
        <button class="empty-state__btn primary-button pressable" @click="goExplore">去首页点单</button>
      </view>

      <view class="account-footnote">
        <text>订单为本机演示数据，可在「我的 → 设置 → 数据与隐私」重置。</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.account-page {
  width: 100%;
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
  background: var(--bg);
  color: var(--ink);
}

.account-content {
  padding: 10px 20px 48px;
}

.page-intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 2px 20px;
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.035em;
}

.page-desc {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.55;
}

.filter-row {
  display: flex;
  gap: 8px;
  padding-bottom: 22px;
}

.filter-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 13px;
  font-weight: 550;
}

.filter-pill--active {
  background: var(--ink);
  color: var(--surface);
  font-weight: 600;
}

.filter-pill__count {
  opacity: 0.64;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.order-group + .order-group {
  margin-top: 24px;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 9px;
  padding: 0 2px;
}

.group-month {
  font-size: 14px;
  font-weight: 650;
}

.group-count {
  color: var(--muted);
  font-size: 12px;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.order-card {
  display: block;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.order-card__top {
  display: flex;
  align-items: center;
  gap: 11px;
}

.order-mark {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--bg-deep);
  color: var(--ink-soft);
  font-size: 17px;
  font-weight: 700;
}

.order-mark--live {
  background: var(--forest-soft);
  color: var(--forest-text);
}

.order-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.order-shop {
  overflow: hidden;
  color: var(--ink);
  font-size: 15px;
  font-weight: 650;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-date {
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.4;
}

.status-pill {
  flex: none;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
}

.status-pill--awaiting_pickup {
  background: var(--accent-soft);
  color: var(--accent-strong);
}

.status-pill--completed {
  background: var(--bg-deep);
  color: var(--muted);
}

.order-card__summary {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-top: 13px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.order-items {
  flex: 1;
  display: -webkit-box;
  overflow: hidden;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
}

.order-total {
  flex: none;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}

.order-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
}

.order-id {
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.order-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.text-action {
  padding: 3px 0;
  color: var(--muted);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.4;
}

.text-action--strong {
  color: var(--forest-text);
  font-weight: 650;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 42px 10px 28px;
  text-align: center;
}

.empty-state__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 60px;
  margin-bottom: 16px;
  border-radius: 18px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 22px;
  font-weight: 650;
}

.empty-state__title {
  font-size: 18px;
  font-weight: 650;
}

.empty-state__desc {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
}

.empty-state__btn {
  margin-top: 18px;
  padding: 0 24px;
  height: 42px;
  font-size: 13px;
}

.account-footnote {
  padding: 26px 6px 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}
</style>
