<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import BottomSheet from '@/components/BottomSheet.vue'
import PickupSuccess from '@/components/PickupSuccess.vue'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { useBenefitsStore } from '@/stores/benefits'
import { useCampusStore } from '@/stores/campus'
import { useCartStore } from '@/stores/cart'
import { useEngagementStore } from '@/stores/engagement'
import type { AfterSaleReason } from '@/types/account'
import {
  AFTER_SALE_REASONS,
  afterSaleReasonLabel,
  formatOrderDate,
  fulfillmentLabel,
  orderAmount,
  orderStatusLabel,
} from '@/utils/account'
import { showToast } from '@/utils/feedback'
import { formatPrice } from '@/utils/format'

const cart = useCartStore()
const campus = useCampusStore()
const engagement = useEngagementStore()
const benefits = useBenefitsStore()

const orderId = ref('')
onLoad((query) => {
  orderId.value = typeof query?.id === 'string' ? decodeURIComponent(query.id) : ''
})

const order = computed(() => cart.getOrderById(orderId.value))
const shop = computed(() => (order.value ? campus.getShopWithDistance(order.value.shopId) : undefined))
const comment = computed(() => (order.value ? engagement.commentForOrder(order.value.id) : undefined))
const invoice = computed(() => (order.value ? benefits.invoiceForOrder(order.value.id) : undefined))
const ticket = computed(() => (order.value ? engagement.afterSaleForOrder(order.value.id) : undefined))
const receiptVisible = computed(() => Boolean(order.value && cart.receipt?.id === order.value.id))

const afterSaleOpen = ref(false)
const afterSaleReason = ref<AfterSaleReason>('quality')
const afterSaleNote = ref('')

function showPickup(): void {
  if (!order.value) return
  cart.reopenReceipt(order.value)
  if (cart.receipt?.id !== order.value.id) showToast('该订单已完成取餐')
}

function completePickupDemo(): void {
  if (!order.value) return
  if (cart.completePickup(order.value.id)) showToast('已标记为取餐完成')
}

function goReview(): void {
  if (!order.value) return
  uni.navigateTo({ url: `/pages/account/review?orderId=${encodeURIComponent(order.value.id)}` })
}

function goInvoice(): void {
  if (!order.value) return
  uni.navigateTo({
    url: `/pages/account/benefits?tab=invoice&orderId=${encodeURIComponent(order.value.id)}`,
  })
}

function goShop(): void {
  if (order.value) uni.navigateTo({ url: `/pages/shop/detail?id=${encodeURIComponent(order.value.shopId)}` })
}

function openAfterSale(): void {
  afterSaleNote.value = ''
  afterSaleOpen.value = true
}

function submitAfterSale(): void {
  if (!order.value) return
  const created = engagement.createAfterSale({
    orderId: order.value.id,
    reason: afterSaleReason.value,
    note: afterSaleNote.value,
  })
  if (!created) {
    showToast('该订单已提交过售后')
    return
  }
  afterSaleOpen.value = false
  showToast('售后申请已登记（演示）')
}

function goHome(): void {
  cart.dismissReceipt()
  uni.reLaunch({ url: '/pages/index/index' })
}

function goHistory(): void {
  uni.redirectTo({ url: '/pages/account/history' })
}
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="订单详情" eyebrow="ORDER DETAILS" />

    <view v-if="!order" class="missing-order">
      <view class="missing-order__mark">单</view>
      <text class="missing-order__title">没有找到这笔订单</text>
      <text class="missing-order__desc">本地演示订单可能已被重置，去“我的订单”看看其他记录吧。</text>
      <button class="missing-order__btn primary-button pressable" @click="goHistory">
        查看全部订单
      </button>
    </view>

    <view v-else class="order-detail">
      <view class="ticket-hero" :class="{ 'ticket-hero--done': order.status === 'completed' }">
        <view class="ticket-hero__glow" aria-hidden="true" />
        <view class="ticket-hero__top">
          <text class="ticket-hero__eyebrow">{{ order.status === 'awaiting_pickup' ? 'CAMPUS PICKUP PASS' : 'ORDER COMPLETE' }}</text>
          <text class="ticket-hero__status">{{ orderStatusLabel(order) }}</text>
        </view>
        <template v-if="order.status === 'awaiting_pickup'">
          <text class="ticket-hero__hint">交大校内取餐码 · 请向档口出示</text>
          <text class="ticket-hero__code">{{ order.pickupNo }}</text>
          <text class="ticket-hero__shop">{{ order.shopName }} · {{ order.pickupBy }} 前可取</text>
          <view class="ticket-hero__actions">
            <button class="hero-btn hero-btn--solid pressable" @click="showPickup">查看取餐码</button>
            <button class="hero-btn hero-btn--ghost pressable" @click="completePickupDemo">演示 · 标记已取餐</button>
          </view>
        </template>
        <template v-else>
          <view class="ticket-hero__check" aria-hidden="true">✓</view>
          <text class="ticket-hero__done-title">这餐已好好享用</text>
          <text class="ticket-hero__shop">{{ order.shopName }} · {{ formatOrderDate(order.completedAt || order.createdAt) }} 完成</text>
          <button class="hero-btn hero-btn--cream pressable" @click="goShop">再来一单</button>
        </template>
      </view>

      <view class="section-block">
        <view class="section-heading">
          <text class="section-heading__title">商品明细</text>
          <text class="section-heading__count">共 {{ order.count }} 件</text>
        </view>
        <view class="detail-card">
          <view v-for="line in order.lines" :key="line.key" class="line-row">
            <view class="line-row__copy">
              <text class="line-row__name">{{ line.productName }}</text>
              <text class="line-row__spec">{{ line.specText || '标准份' }}</text>
            </view>
            <view class="line-row__price">
              <text class="line-row__total">{{ formatPrice(line.unitPriceCents * line.quantity) }}</text>
              <text class="line-row__qty">×{{ line.quantity }}</text>
            </view>
          </view>
          <view class="summary-rule" />
          <view class="summary-row summary-row--total">
            <text>实付金额</text>
            <text class="summary-row__total">{{ orderAmount(order.totalCents) }}</text>
          </view>
          <text class="summary-tip">演示订单 · 未发生真实支付，不参与优惠计算</text>
        </view>
      </view>

      <view class="section-block">
        <view class="section-heading">
          <text class="section-heading__title">订单信息</text>
        </view>
        <view class="detail-card detail-card--facts">
          <view class="fact-row"><text class="fact-row__label">订单编号</text><text class="fact-row__value fact-row__value--code">{{ order.code }}</text></view>
          <view class="fact-row"><text class="fact-row__label">下单时间</text><text class="fact-row__value">{{ formatOrderDate(order.createdAt, true) }}</text></view>
          <view class="fact-row"><text class="fact-row__label">取餐方式</text><text class="fact-row__value">{{ fulfillmentLabel(order.fulfillment) }}</text></view>
          <view class="fact-row"><text class="fact-row__label">取餐地点</text><text class="fact-row__value">{{ shop?.areaName || '校园档口' }}</text></view>
          <view class="fact-row"><text class="fact-row__label">状态说明</text><text class="fact-row__value">{{ order.status === 'awaiting_pickup' ? '等待到店出示取餐码' : '已完成取餐' }}</text></view>
        </view>
      </view>

      <view class="section-block">
        <view class="section-heading">
          <text class="section-heading__title">订单服务</text>
          <text class="section-heading__count">本地演示</text>
        </view>
        <view class="service-list">
          <button class="service-row pressable" @click="goReview">
            <view class="service-row__icon service-row__icon--rose">评</view>
            <view class="service-row__copy">
              <text class="service-row__title">{{ comment ? '查看我的评价' : '写评价' }}</text>
              <text class="service-row__desc">{{ comment ? `已评分 ${comment.rating}.0 · 感谢你的真实反馈` : order.status === 'completed' ? '分享口味与分量，帮助更多同学' : '完成取餐后可以评价' }}</text>
            </view>
            <text class="service-row__arrow">›</text>
          </button>
          <button class="service-row pressable" @click="openAfterSale">
            <view class="service-row__icon service-row__icon--amber">售</view>
            <view class="service-row__copy">
              <text class="service-row__title">{{ ticket ? '查看售后进度' : '申请售后' }}</text>
              <text class="service-row__desc">{{ ticket ? `${afterSaleReasonLabel(ticket.reason)} · 已登记，等待专员联系` : '少件、错送或品质问题，可在这里反馈' }}</text>
            </view>
            <text class="service-row__arrow">›</text>
          </button>
          <button class="service-row pressable" @click="goInvoice">
            <view class="service-row__icon service-row__icon--sky">票</view>
            <view class="service-row__copy">
              <text class="service-row__title">{{ invoice ? '查看电子发票' : '申请电子发票' }}</text>
              <text class="service-row__desc">{{ invoice ? `${invoice.number} · ${orderAmount(invoice.amountCents)}` : '抬头与接收邮箱可在卡券与发票中心填写' }}</text>
            </view>
            <text class="service-row__arrow">›</text>
          </button>
        </view>
      </view>

      <view v-if="ticket" class="after-sale-receipt">
        <view class="after-sale-receipt__head">
          <text class="after-sale-receipt__title">售后工单 · {{ afterSaleReasonLabel(ticket.reason) }}</text>
          <text class="after-sale-receipt__status">已受理 · 演示</text>
        </view>
        <text class="after-sale-receipt__note">{{ ticket.note || '用户未补充文字说明，仅登记了问题类型。' }}</text>
        <text class="after-sale-receipt__id">{{ ticket.id }} · {{ formatOrderDate(ticket.createdAt, true) }}</text>
      </view>

      <view class="order-footnote">订单状态、评价与售后仅保存在本机，不会发送到任何真实系统。</view>
    </view>

    <BottomSheet
      :visible="afterSaleOpen"
      eyebrow="AFTER-SALE · 演示工单"
      title="告诉我们发生了什么"
      @close="afterSaleOpen = false"
    >
      <view class="after-sale-form">
        <text class="after-sale-form__lead">请选择问题类型，我们会记录你的反馈并展示处理进度（仅演示）。</text>
        <view class="reason-list">
          <button
            v-for="item in AFTER_SALE_REASONS"
            :key="item.value"
            class="reason-option"
            :class="{ 'reason-option--active': afterSaleReason === item.value }"
            :aria-pressed="afterSaleReason === item.value"
            @click="afterSaleReason = item.value"
          >
            <view class="reason-radio"><view v-if="afterSaleReason === item.value" class="reason-radio__dot" /></view>
            <view class="reason-copy"><text class="reason-title">{{ item.label }}</text><text class="reason-hint">{{ item.hint }}</text></view>
          </button>
        </view>
        <text class="after-sale-form__label">补充说明（选填）</text>
        <textarea
          v-model="afterSaleNote"
          class="after-sale-textarea"
          maxlength="200"
          placeholder="例如：红烧肉分量偏少，希望核实处理…"
          :show-confirm-bar="false"
          auto-height
        />
        <text class="after-sale-form__count">{{ afterSaleNote.length }} / 200</text>
      </view>
      <template #footer>
        <button class="primary-button sheet-submit pressable" @click="submitAfterSale">提交售后申请（演示）</button>
      </template>
    </BottomSheet>

    <PickupSuccess
      v-if="receiptVisible && order && cart.receipt"
      :order="cart.receipt"
      primary-label="继续逛逛"
      secondary-label="返回订单"
      @close="cart.dismissReceipt()"
      @continue="goHome"
    />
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

.order-detail {
  padding: 8px 18px 46px;
}

.ticket-hero {
  position: relative;
  overflow: hidden;
  padding: 20px 20px 19px;
  border-radius: 24px;
  background: var(--forest);
  color: var(--on-forest);
}

.ticket-hero--done {
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--ink);
}

.ticket-hero__glow {
  position: absolute;
  top: -90px;
  right: -70px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.17), transparent 68%);
  pointer-events: none;
}

.ticket-hero__top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ticket-hero__eyebrow {
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0.11em;
  opacity: 0.78;
}

.ticket-hero__status {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 11px;
  font-weight: 650;
}

.ticket-hero--done .ticket-hero__status {
  background: var(--forest-soft);
  color: var(--forest-text);
}

.ticket-hero__hint {
  position: relative;
  display: block;
  margin-top: 19px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
}

.ticket-hero__code {
  position: relative;
  display: block;
  margin-top: 2px;
  font-size: 44px;
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

.ticket-hero__shop {
  position: relative;
  display: block;
  margin-top: 3px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 12.5px;
}

.ticket-hero--done .ticket-hero__shop {
  color: var(--muted);
}

.ticket-hero__actions {
  position: relative;
  display: flex;
  gap: 9px;
  margin-top: 19px;
}

.hero-btn {
  height: 40px;
  padding: 0 15px;
  border-radius: 12px;
  font-size: 12.5px;
  font-weight: 600;
}

.hero-btn--solid {
  flex: 1;
  background: #fff;
  color: var(--forest);
}

.hero-btn--ghost {
  flex: 1.2;
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: #fff;
}

.hero-btn--cream {
  display: inline-flex;
  align-items: center;
  margin-top: 16px;
  background: var(--forest);
  color: #fff;
}

.ticket-hero__check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-top: 14px;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 22px;
  font-weight: 700;
}

.ticket-hero__done-title {
  display: block;
  margin-top: 9px;
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.ticket-hero__done-title + .ticket-hero__shop {
  margin-top: 5px;
}

.section-block {
  margin-top: 23px;
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 0 3px 9px;
}

.section-heading__title {
  font-size: 17px;
  font-weight: 650;
}

.section-heading__count {
  color: var(--muted);
  font-size: 11.5px;
}

.detail-card {
  padding: 5px 16px 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.line-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 13px 0;
}

.line-row + .line-row {
  border-top: 1px solid var(--line);
}

.line-row__copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.line-row__name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}

.line-row__spec {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.line-row__price {
  display: flex;
  flex: none;
  align-items: baseline;
  gap: 5px;
}

.line-row__total {
  font-size: 14px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.line-row__qty {
  color: var(--muted);
  font-size: 11.5px;
}

.summary-rule {
  height: 1px;
  background: var(--line);
}

.summary-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 13px;
  font-size: 13px;
  font-weight: 600;
}

.summary-row__total {
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}

.summary-tip {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.detail-card--facts {
  padding: 5px 16px;
}

.fact-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 11px 0;
  font-size: 12.5px;
  line-height: 1.5;
}

.fact-row + .fact-row {
  border-top: 1px solid var(--line);
}

.fact-row__label {
  flex: none;
  color: var(--muted);
}

.fact-row__value {
  color: var(--ink-soft);
  font-weight: 500;
  text-align: right;
}

.fact-row__value--code {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}

.service-list {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.service-row {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 11px;
  padding: 13px 14px;
  text-align: left;
}

.service-row + .service-row {
  border-top: 1px solid var(--line);
}

.service-row__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  font-size: 13px;
  font-weight: 650;
}

.service-row__icon--rose { background: var(--accent-soft); color: var(--accent-strong); }
.service-row__icon--amber { background: var(--gold-soft); color: var(--gold); }
.service-row__icon--sky { background: var(--sky-soft); color: var(--sky); }

.service-row__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.service-row__title {
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 600;
}

.service-row__desc {
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.service-row__arrow {
  flex: none;
  color: var(--muted-light);
  font-size: 20px;
  font-weight: 400;
  line-height: 1;
}

.after-sale-receipt {
  margin-top: 15px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--bg-soft);
}

.after-sale-receipt__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.after-sale-receipt__title {
  font-size: 12.5px;
  font-weight: 650;
}

.after-sale-receipt__status {
  color: var(--forest-text);
  font-size: 11px;
  font-weight: 600;
}

.after-sale-receipt__note {
  display: block;
  margin-top: 7px;
  color: var(--ink-soft);
  font-size: 12px;
  line-height: 1.6;
}

.after-sale-receipt__id {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.5;
  word-break: break-all;
}

.order-footnote {
  margin-top: 25px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}

.missing-order {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 92px 28px 50px;
  text-align: center;
}

.missing-order__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 23px;
  font-weight: 650;
}

.missing-order__title {
  margin-top: 18px;
  font-size: 19px;
  font-weight: 650;
}

.missing-order__desc {
  margin-top: 7px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

.missing-order__btn {
  height: 42px;
  margin-top: 20px;
  padding: 0 24px;
  font-size: 13px;
}

.after-sale-form {
  padding-bottom: 5px;
}

.after-sale-form__lead {
  display: block;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

.reason-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 15px;
}

.reason-option {
  display: flex;
  align-items: flex-start;
  width: 100%;
  gap: 10px;
  padding: 11px 12px;
  border: 1px solid var(--line);
  border-radius: 13px;
  text-align: left;
}

.reason-option--active {
  border-color: var(--forest);
  background: var(--forest-soft);
}

.reason-radio {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border: 1.5px solid var(--muted-light);
  border-radius: 50%;
}

.reason-option--active .reason-radio {
  border-color: var(--forest);
}

.reason-radio__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--forest);
}

.reason-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.reason-title {
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
}

.reason-hint {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.after-sale-form__label {
  display: block;
  margin-top: 18px;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 600;
}

.after-sale-textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 76px;
  margin-top: 8px;
  padding: 11px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg-soft);
  color: var(--ink);
  font-size: 13px;
  line-height: 1.6;
}

.after-sale-form__count {
  display: block;
  margin-top: 4px;
  color: var(--muted);
  font-size: 10.5px;
  text-align: right;
}

.sheet-submit {
  width: 100%;
  height: 46px;
  font-size: 14px;
}
</style>
