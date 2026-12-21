<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import BottomSheet from '@/components/BottomSheet.vue'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { useBenefitsStore } from '@/stores/benefits'
import { useCartStore } from '@/stores/cart'
import type { CampusCoupon, CouponStatus } from '@/types/account'
import { formatOrderDate, orderAmount } from '@/utils/account'
import { showToast } from '@/utils/feedback'

const benefits = useBenefitsStore()
const cart = useCartStore()

const tab = ref<'coupons' | 'invoice'>('coupons')
const couponFilter = ref<CouponStatus>('available')
const invoiceFormOpen = ref(false)
const selectedOrderId = ref('')
const titleType = ref<'personal' | 'organization'>('personal')
const invoiceTitle = ref('')
const invoiceEmail = ref('')
const submitting = ref(false)

const couponFilters = computed<Array<{ key: CouponStatus; label: string; count: number }>>(() => [
  { key: 'available', label: '可使用', count: benefits.availableCoupons.length },
  { key: 'used', label: '已使用', count: benefits.usedCoupons.length },
  { key: 'expired', label: '已过期', count: benefits.expiredCoupons.length },
])

const visibleCoupons = computed<CampusCoupon[]>(() => {
  if (couponFilter.value === 'used') return benefits.usedCoupons
  if (couponFilter.value === 'expired') return benefits.expiredCoupons
  return benefits.availableCoupons
})

const eligibleOrders = computed(() =>
  cart.completedOrders.filter((order) => !benefits.invoiceForOrder(order.id)),
)
const selectedOrder = computed(() => eligibleOrders.value.find((order) => order.id === selectedOrderId.value))
const invoiceTotal = computed(() => benefits.invoices.reduce((sum, item) => sum + item.amountCents, 0))

function openInvoiceForm(orderId = ''): void {
  const availableIds = eligibleOrders.value.map((order) => order.id)
  const preferred = orderId && availableIds.includes(orderId) ? orderId : availableIds[0] ?? ''
  selectedOrderId.value = preferred
  titleType.value = 'personal'
  invoiceTitle.value = '交大生活家（个人演示）'
  invoiceEmail.value = 'demo@sjtu.edu.cn'
  invoiceFormOpen.value = Boolean(preferred)
  if (!preferred) showToast('已完成订单都已开票，无需重复申请')
}

function selectTitleType(next: 'personal' | 'organization'): void {
  if (titleType.value === next) return
  titleType.value = next
  invoiceTitle.value = next === 'personal' ? '交大生活家（个人演示）' : '校园生活课题组（演示）'
}

function chooseCoupon(coupon: CampusCoupon): void {
  if (coupon.shopId) {
    uni.navigateTo({ url: `/pages/shop/detail?id=${encodeURIComponent(coupon.shopId)}` })
  } else {
    uni.reLaunch({ url: '/pages/index/index' })
  }
}

function markCouponUsed(couponId: string): void {
  benefits.setCouponStatus(couponId, 'used')
  couponFilter.value = 'used'
  showToast('已模拟核销，可在“已使用”查看')
}

function submitInvoice(): void {
  if (!selectedOrder.value || submitting.value) return
  submitting.value = true
  const order = selectedOrder.value
  const created = benefits.createInvoice(
    {
      orderId: order.id,
      titleType: titleType.value,
      title: invoiceTitle.value,
      email: invoiceEmail.value,
    },
    order.totalCents,
    `${order.shopName} · ${order.count} 件`,
  )
  submitting.value = false
  if (!created) {
    showToast('请填写正确的发票抬头与邮箱')
    return
  }
  invoiceFormOpen.value = false
  tab.value = 'invoice'
  showToast('电子发票已开具（演示）')
}

onLoad((query) => {
  if (query?.tab === 'invoice') tab.value = 'invoice'
  const orderId = typeof query?.orderId === 'string' ? decodeURIComponent(query.orderId) : ''
  if (orderId) {
    tab.value = 'invoice'
    nextTick(() => {
      if (benefits.invoiceForOrder(orderId)) return
      openInvoiceForm(orderId)
    })
  }
})
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="卡券与发票" eyebrow="BENEFITS & RECEIPTS" />
    <view class="benefits-content">
      <view class="page-intro">
        <text class="page-title">校园权益，清清楚楚。</text>
        <text class="page-desc">在这里管理你的演示卡券与电子发票。</text>
      </view>

      <view class="segment" role="tablist" aria-label="卡券与发票切换">
        <button class="segment__item" :class="{ 'segment__item--active': tab === 'coupons' }" :aria-selected="tab === 'coupons'" @click="tab = 'coupons'">
          卡券 <text class="segment__count">{{ benefits.availableCoupons.length }}</text>
        </button>
        <button class="segment__item" :class="{ 'segment__item--active': tab === 'invoice' }" :aria-selected="tab === 'invoice'" @click="tab = 'invoice'">
          发票 <text class="segment__count">{{ benefits.invoices.length }}</text>
        </button>
      </view>

      <template v-if="tab === 'coupons'">
        <view class="filter-row" role="tablist" aria-label="卡券状态">
          <button
            v-for="item in couponFilters"
            :key="item.key"
            class="filter-pill"
            :class="{ 'filter-pill--active': couponFilter === item.key }"
            :aria-selected="couponFilter === item.key"
            @click="couponFilter = item.key"
          >{{ item.label }} <text class="filter-pill__count">{{ item.count }}</text></button>
        </view>

        <view v-if="visibleCoupons.length" class="coupon-list">
          <view v-for="coupon in visibleCoupons" :key="coupon.id" class="coupon-card" :class="`coupon-card--${coupon.tone}`">
            <view class="coupon-left">
              <text class="coupon-value">{{ coupon.valueLabel }}</text>
              <text class="coupon-value__label">交我选 · 演示券</text>
            </view>
            <view class="coupon-cut coupon-cut--top" aria-hidden="true" />
            <view class="coupon-cut coupon-cut--bottom" aria-hidden="true" />
            <view class="coupon-body">
              <view class="coupon-head">
                <text class="coupon-title">{{ coupon.title }}</text>
                <text class="coupon-status" :class="{ 'coupon-status--off': coupon.status !== 'available' }">{{ coupon.status === 'available' ? '可使用' : coupon.status === 'used' ? '已使用' : '已过期' }}</text>
              </view>
              <text class="coupon-subtitle">{{ coupon.subtitle }}</text>
              <text class="coupon-condition">{{ coupon.condition }} · {{ coupon.scope }}</text>
              <view class="coupon-foot">
                <view class="coupon-meta">
                  <text>有效期至 {{ coupon.expiresAt }}</text>
                  <text class="coupon-code">{{ coupon.code }}</text>
                </view>
                <view v-if="coupon.status === 'available'" class="coupon-actions">
                  <button class="coupon-use pressable" @click="chooseCoupon(coupon)">去使用</button>
                  <button class="coupon-use coupon-use--ghost pressable" @click="markCouponUsed(coupon.id)">核销</button>
                </view>
                <text v-else class="coupon-stamp">{{ coupon.status === 'used' ? '已核销' : '已失效' }}</text>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="empty-block">
          <view class="empty-block__mark">券</view>
          <text class="empty-block__title">这里暂时没有卡券</text>
          <text class="empty-block__desc">校园权益会不定期出现在这里，敬请期待。</text>
        </view>
        <text class="benefits-disclaimer">卡券、优惠与核销均为产品演示，不代表真实校内权益。</text>
      </template>

      <template v-else>
        <view class="invoice-summary">
          <view class="invoice-summary__copy">
            <text class="invoice-summary__label">演示开票累计</text>
            <text class="invoice-summary__amount">{{ orderAmount(invoiceTotal) }}</text>
            <text class="invoice-summary__hint">{{ benefits.invoices.length }} 张电子发票 · 仅本地生成</text>
          </view>
          <button class="invoice-summary__btn pressable" @click="openInvoiceForm()">+ 申请开票</button>
        </view>

        <view v-if="benefits.invoices.length" class="invoice-list">
          <view v-for="invoice in benefits.invoices" :key="invoice.id" class="invoice-card">
            <view class="invoice-head">
              <view class="invoice-head__copy">
                <text class="invoice-head__title">{{ invoice.title }}</text>
                <text class="invoice-head__type">{{ invoice.titleType === 'personal' ? '个人抬头' : '单位抬头' }} · {{ invoice.orderLabel }}</text>
              </view>
              <text class="invoice-amount">{{ orderAmount(invoice.amountCents) }}</text>
            </view>
            <view class="invoice-rule" />
            <view class="invoice-row"><text>发票状态</text><text class="invoice-issued">已开具 · 演示</text></view>
            <view class="invoice-row"><text>发票号码</text><text class="invoice-code">{{ invoice.number }}</text></view>
            <view class="invoice-row"><text>接收邮箱</text><text>{{ invoice.email }}</text></view>
            <view class="invoice-row"><text>开票时间</text><text>{{ formatOrderDate(invoice.createdAt, true) }}</text></view>
            <text class="invoice-note">本凭证为界面演示，不具备财务报销效力；正式版将对接合规电子发票服务。</text>
          </view>
        </view>
        <view v-else class="empty-block">
          <view class="empty-block__mark">票</view>
          <text class="empty-block__title">还没有电子发票</text>
          <text class="empty-block__desc">完成一笔订单后，可在这里申请电子发票。</text>
        </view>
      </template>
    </view>

    <BottomSheet
      :visible="invoiceFormOpen"
      eyebrow="E-INVOICE · 演示开票"
      title="申请电子发票"
      @close="invoiceFormOpen = false"
    >
      <view class="invoice-form">
        <text class="form-label">选择已完成订单</text>
        <view v-if="eligibleOrders.length" class="order-picks">
          <button
            v-for="order in eligibleOrders"
            :key="order.id"
            class="order-pick"
            :class="{ 'order-pick--active': selectedOrderId === order.id }"
            :aria-pressed="selectedOrderId === order.id"
            @click="selectedOrderId = order.id"
          >
            <view class="order-pick__radio"><view v-if="selectedOrderId === order.id" class="order-pick__dot" /></view>
            <view class="order-pick__copy">
              <text class="order-pick__name">{{ order.shopName }} · {{ order.count }} 件</text>
              <text class="order-pick__meta">{{ formatOrderDate(order.createdAt) }} · {{ order.pickupNo }}</text>
            </view>
            <text class="order-pick__amount">{{ orderAmount(order.totalCents) }}</text>
          </button>
        </view>
        <text v-else class="no-order-hint">暂无可开票的已完成订单，去订单列表看看或先在订单详情里模拟完成取餐。</text>

        <text class="form-label">抬头类型</text>
        <view class="title-type">
          <button class="title-type__btn" :class="{ 'title-type__btn--active': titleType === 'personal' }" @click="selectTitleType('personal')">个人</button>
          <button class="title-type__btn" :class="{ 'title-type__btn--active': titleType === 'organization' }" @click="selectTitleType('organization')">单位</button>
        </view>

        <text class="form-label">发票抬头</text>
        <input v-model="invoiceTitle" class="form-input" maxlength="50" placeholder="请输入抬头名称" />

        <text class="form-label">接收邮箱</text>
        <input v-model="invoiceEmail" class="form-input" type="text" maxlength="80" placeholder="name@example.com" />

        <view class="invoice-form__total">
          <text>开票金额</text><text>{{ selectedOrder ? orderAmount(selectedOrder.totalCents) : '¥0' }}</text>
        </view>
      </view>
      <template #footer>
        <button class="primary-button sheet-submit pressable" :disabled="submitting || !eligibleOrders.length" @click="submitInvoice">确认开票（演示）</button>
      </template>
    </BottomSheet>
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

.benefits-content {
  padding: 8px 20px 50px;
}

.page-intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 2px 21px;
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
  line-height: 1.6;
}

.segment {
  display: flex;
  gap: 3px;
  padding: 3px;
  border-radius: 12px;
  background: var(--bg-deep);
}

.segment__item {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 36px;
  border-radius: 9px;
  color: var(--muted);
  font-size: 13px;
  font-weight: 550;
}

.segment__item--active {
  background: var(--surface-raised);
  color: var(--ink);
  font-weight: 650;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.segment__count {
  font-size: 11px;
  opacity: 0.64;
}

.filter-row {
  display: flex;
  gap: 8px;
  padding: 18px 0 15px;
}

.filter-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 12px;
  font-weight: 550;
}

.filter-pill--active {
  background: var(--ink);
  color: var(--surface);
  font-weight: 600;
}

.filter-pill__count {
  opacity: 0.64;
  font-size: 10.5px;
}

.coupon-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.coupon-card {
  --coupon-accent: var(--forest);
  --coupon-soft: var(--forest-soft);
  position: relative;
  display: flex;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.coupon-card--crimson { --coupon-accent: var(--accent-strong); --coupon-soft: var(--accent-soft); }
.coupon-card--gold { --coupon-accent: var(--gold); --coupon-soft: var(--gold-soft); }
.coupon-card--sky { --coupon-accent: var(--sky); --coupon-soft: var(--sky-soft); }

.coupon-left {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 92px;
  padding: 13px 7px;
  background: var(--coupon-soft);
  color: var(--coupon-accent);
}

.coupon-value {
  font-size: 29px;
  font-weight: 750;
  line-height: 1.15;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
}

.coupon-value__label {
  margin-top: 6px;
  font-size: 9px;
  font-weight: 600;
  opacity: 0.82;
}

.coupon-cut {
  position: absolute;
  left: 83px;
  z-index: 2;
  width: 16px;
  height: 16px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--bg);
  transform: translateX(-50%);
}

.coupon-cut--top { top: -9px; }
.coupon-cut--bottom { bottom: -9px; }

.coupon-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 13px 13px 11px 17px;
}

.coupon-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.coupon-title {
  font-size: 14px;
  font-weight: 650;
  line-height: 1.4;
}

.coupon-status {
  flex: none;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--coupon-soft);
  color: var(--coupon-accent);
  font-size: 9.5px;
  font-weight: 650;
}

.coupon-status--off {
  background: var(--bg-deep);
  color: var(--muted);
}

.coupon-subtitle {
  margin-top: 5px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.coupon-condition {
  margin-top: 3px;
  color: var(--ink-soft);
  font-size: 10.5px;
  line-height: 1.5;
}

.coupon-foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed var(--line);
}

.coupon-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.4;
}

.coupon-code {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
}

.coupon-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
}

.coupon-use {
  height: 27px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--coupon-accent);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
}

.coupon-use--ghost {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink-soft);
}

.coupon-stamp {
  flex: none;
  color: var(--muted);
  font-size: 10px;
  font-weight: 550;
}

.benefits-disclaimer {
  display: block;
  margin-top: 19px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.65;
  text-align: center;
}

.invoice-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 18px;
  padding: 17px;
  border-radius: 20px;
  background: var(--forest);
  color: var(--on-forest);
}

.invoice-summary__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.invoice-summary__label {
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
}

.invoice-summary__amount {
  font-size: 29px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.invoice-summary__hint {
  color: rgba(255, 255, 255, 0.7);
  font-size: 10.5px;
}

.invoice-summary__btn {
  flex: none;
  height: 34px;
  padding: 0 11px;
  border-radius: 10px;
  background: #fff;
  color: var(--forest);
  font-size: 11px;
  font-weight: 650;
}

.invoice-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin-top: 14px;
}

.invoice-card {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.invoice-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.invoice-head__copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.invoice-head__title {
  font-size: 14px;
  font-weight: 650;
  line-height: 1.45;
}

.invoice-head__type {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.invoice-amount {
  flex: none;
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.invoice-rule {
  height: 1px;
  margin: 13px 0 9px;
  background: var(--line);
}

.invoice-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 4px 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.55;
}

.invoice-row text:last-child {
  color: var(--ink-soft);
  font-weight: 500;
  text-align: right;
  word-break: break-all;
}

.invoice-row .invoice-issued {
  color: var(--forest-text);
  font-weight: 600;
}

.invoice-row .invoice-code {
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.invoice-note {
  display: block;
  margin-top: 9px;
  padding-top: 9px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.6;
}

.empty-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 43px 14px 20px;
  text-align: center;
}

.empty-block__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 21px;
  font-weight: 650;
}

.empty-block__title {
  margin-top: 15px;
  font-size: 17px;
  font-weight: 650;
}

.empty-block__desc {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

.invoice-form {
  padding-bottom: 2px;
}

.form-label {
  display: block;
  margin: 15px 2px 7px;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 600;
}

.form-label:first-child {
  margin-top: 0;
}

.order-picks {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.order-pick {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 9px;
  padding: 10px 11px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface);
  text-align: left;
}

.order-pick--active {
  border-color: var(--forest);
  background: var(--forest-soft);
}

.order-pick__radio {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border: 1.5px solid var(--muted-light);
  border-radius: 50%;
}

.order-pick--active .order-pick__radio {
  border-color: var(--forest);
}

.order-pick__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--forest);
}

.order-pick__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.order-pick__name {
  color: var(--ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.order-pick__meta {
  color: var(--muted);
  font-size: 10px;
  line-height: 1.4;
}

.order-pick__amount {
  flex: none;
  color: var(--ink);
  font-size: 12px;
  font-weight: 650;
}

.no-order-hint {
  display: block;
  padding: 12px;
  border-radius: 12px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.title-type {
  display: flex;
  gap: 7px;
}

.title-type__btn {
  flex: 1;
  height: 37px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 550;
}

.title-type__btn--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  color: var(--forest-text);
  font-weight: 650;
}

.form-input {
  box-sizing: border-box;
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--bg-soft);
  color: var(--ink);
  font-size: 13px;
}

.invoice-form__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
}

.invoice-form__total text:last-child {
  color: var(--ink);
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.sheet-submit {
  width: 100%;
  height: 46px;
  font-size: 14px;
}
</style>
