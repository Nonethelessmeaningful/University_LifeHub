<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useCartStore } from '@/stores/cart'
import type { CartLine } from '@/types/cart'
import type { ShopService, ShopWithDistance } from '@/types/domain'
import { showToast } from '@/utils/feedback'
import { formatPrice } from '@/utils/format'
import { openModal, type ModalRegistration } from '@/utils/modal-a11y'

const props = defineProps<{
  shop: ShopWithDistance
}>()

const cart = useCartStore()
const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null

const SERVICE_LABELS: Record<ShopService, string> = {
  pickup: '到店自取',
  dine_in: '食堂堂食',
  delivery: '校园配送',
}

const SERVICE_HINTS: Record<ShopService, string> = {
  pickup: '到档口出示取餐码',
  dine_in: '凭码取餐后堂食',
  delivery: '演示单 · 校内配送至楼下',
}

const fulfillment = ref<ShopService>(props.shop.services[0] ?? 'pickup')
const options = computed(() => props.shop.services.map((service) => ({ value: service, label: SERVICE_LABELS[service] })))
const itemCount = computed(() => cart.count)
const subtotalCents = computed(() => cart.subtotalCents)
const readyInMinutes = computed(() =>
  Math.max(5, Math.min(20, Math.round(props.shop.walkMinutes / 2) + 8 + (fulfillment.value === 'delivery' ? 4 : 0))),
)
const timingLabel = computed(() =>
  fulfillment.value === 'delivery' ? `${readyInMinutes.value} 分钟内送达` : `${readyInMinutes.value} 分钟后可取`,
)

onMounted(() => {
  if (panelRef.value) registration = openModal(panelRef.value, () => cart.closeCheckout())
})

onBeforeUnmount(() => {
  registration?.close()
  registration = null
})

function changeLineQuantity(line: CartLine, delta: number): void {
  cart.changeQuantity(line.key, delta)
}

function removeLine(line: CartLine): void {
  cart.removeLine(line.key)
}

function submitOrder(): void {
  if (!itemCount.value) return
  const order = cart.submitOrder({
    shopId: props.shop.id,
    shopName: props.shop.name,
    campusId: props.shop.campusId,
    fulfillment: fulfillment.value,
    readyInMinutes: readyInMinutes.value,
  })
  if (!order) showToast('购物袋为空，请先选一份喜欢的')
}
</script>

<template>
  <view class="checkout-layer" @click.self="cart.closeCheckout()" @touchmove.self.prevent>
    <view
      ref="panelRef"
      class="checkout-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="确认订单并模拟下单"
      @click.stop
    >
      <view class="checkout-grabber" aria-hidden="true" />
      <view class="checkout-head">
        <view class="checkout-head__copy">
          <text class="checkout-head__eyebrow">REVIEW &amp; PLACE · 模拟结算</text>
          <text class="checkout-head__title">确认取餐信息</text>
        </view>
        <button class="checkout-close pressable" aria-label="关闭确认订单" @click="cart.closeCheckout()">
          <image class="checkout-close__icon" src="/static/icons/close.png" mode="aspectFit" />
        </button>
      </view>

      <view class="checkout-body no-scrollbar">
        <view class="checkout-notice">
          <view class="checkout-notice__dot" />
          <text class="checkout-notice__text">演示模式：不会扣款，也不会向真实档口发送订单。</text>
        </view>

        <view class="checkout-shop">
          <view class="checkout-shop__mark">
            <image class="checkout-shop__img" :src="shop.coverImage" mode="aspectFill" :alt="shop.coverAlt" />
          </view>
          <view class="checkout-shop__copy">
            <text class="checkout-shop__name">{{ shop.name }}</text>
            <text class="checkout-shop__meta">{{ shop.areaName }} · {{ shop.distanceText }}</text>
          </view>
          <view class="checkout-shop__eta">
            <text class="checkout-shop__eta-num">{{ readyInMinutes }}</text>
            <text class="checkout-shop__eta-unit">分钟</text>
          </view>
        </view>

        <view class="checkout-lines">
          <view v-for="line in cart.lines" :key="line.key" class="checkout-line">
            <view class="checkout-line__copy">
              <text class="checkout-line__name">{{ line.productName }}</text>
              <text class="checkout-line__spec">{{ line.specText || '标准份' }}</text>
              <button class="checkout-line__remove pressable" @click="removeLine(line)">移除</button>
            </view>
            <view class="checkout-line__right">
              <text class="checkout-line__price">{{ formatPrice(line.unitPriceCents * line.quantity) }}</text>
              <view class="checkout-stepper" role="group" :aria-label="`${line.productName}份数`">
                <button
                  class="checkout-stepper__btn pressable"
                  :aria-label="`减少一份${line.productName}`"
                  @click="changeLineQuantity(line, -1)"
                >−</button>
                <text class="checkout-stepper__value">{{ line.quantity }}</text>
                <button
                  class="checkout-stepper__btn pressable"
                  :aria-label="`增加一份${line.productName}`"
                  @click="changeLineQuantity(line, 1)"
                >+</button>
              </view>
            </view>
          </view>
        </view>

        <view class="checkout-fulfill">
          <view class="checkout-fulfill__head">
            <text class="checkout-fulfill__label">取餐方式</text>
            <text class="checkout-fulfill__hint">预计 {{ timingLabel }}</text>
          </view>
          <view class="checkout-fulfill__options" role="group" aria-label="取餐方式">
            <button
              v-for="option in options"
              :key="option.value"
              class="fulfill-chip"
              :class="{ 'fulfill-chip--active': fulfillment === option.value }"
              :aria-pressed="fulfillment === option.value"
              @click="fulfillment = option.value"
            >
              <text class="fulfill-chip__label">{{ option.label }}</text>
              <text class="fulfill-chip__hint">{{ SERVICE_HINTS[option.value] }}</text>
            </button>
          </view>
        </view>

        <view class="checkout-offer">
          <view class="checkout-offer__seal">惠</view>
          <view class="checkout-offer__copy">
            <text class="checkout-offer__title">{{ shop.discount.label }}</text>
            <text class="checkout-offer__detail">{{ shop.discount.detail }}</text>
          </view>
        </view>

        <view class="checkout-summary">
          <view class="checkout-summary__row">
            <text>商品小计（{{ itemCount }} 件）</text>
            <text>{{ formatPrice(subtotalCents) }}</text>
          </view>
          <view class="checkout-summary__row">
            <text>包装 / 配送费</text>
            <text>¥0</text>
          </view>
          <view class="checkout-summary__row checkout-summary__row--total">
            <text>合计</text>
            <text class="checkout-summary__total">{{ formatPrice(subtotalCents) }}</text>
          </view>
        </view>
        <text class="checkout-note">校园优惠为 Mock 说明，本次演示不自动计算折扣；取餐码由本地随机生成。</text>
      </view>

      <view class="checkout-foot">
        <button class="checkout-submit primary-button pressable" @click="submitOrder">
          <text>确认下单 · 生成取餐码</text>
          <text class="checkout-submit__price">{{ formatPrice(subtotalCents) }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.checkout-layer {
  position: fixed;
  inset: 0;
  z-index: 150;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--scrim);
  animation: fade-in 0.18s ease both;
}

.checkout-sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: 91vh;
  max-height: 91dvh;
  overflow: hidden;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 30px 30px 0 0;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 -22px 60px rgba(8, 22, 16, 0.28);
  animation: sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.checkout-grabber {
  position: absolute;
  top: 9px;
  left: 50%;
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--line-strong);
  transform: translateX(-50%);
}

.checkout-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 23px 20px 10px 22px;
}

.checkout-head__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.checkout-head__eyebrow {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
  line-height: 1.5;
}

.checkout-head__title {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.03em;
}

.checkout-close {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface-raised);
}

.checkout-close__icon {
  width: 16px;
  height: 16px;
}

.checkout-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 22px 4px;
}

.checkout-notice {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 12px;
  padding: 9px 11px;
  border: 1px dashed var(--line-strong);
  border-radius: 12px;
  background: var(--bg-soft);
}

.checkout-notice__dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.checkout-notice__text {
  color: var(--ink-soft);
  font-size: 10.5px;
  line-height: 1.5;
}

.checkout-shop {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.checkout-shop__mark {
  flex: none;
  width: 43px;
  height: 43px;
  overflow: hidden;
  border-radius: 13px;
  background: var(--forest-soft);
}

.checkout-shop__img {
  display: block;
  width: 100%;
  height: 100%;
}

.checkout-shop__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.checkout-shop__name {
  overflow: hidden;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-shop__meta {
  overflow: hidden;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-shop__eta {
  display: flex;
  flex: none;
  align-items: baseline;
  gap: 2px;
  color: var(--accent-strong);
}

.checkout-shop__eta-num {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  line-height: 1;
}

.checkout-shop__eta-unit {
  font-size: 9px;
  font-weight: 700;
}

.checkout-lines {
  border-top: 1px solid var(--line);
}

.checkout-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.checkout-line__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
}

.checkout-line__name {
  max-width: 100%;
  overflow: hidden;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-line__spec {
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.5;
}

.checkout-line__remove {
  margin-top: 2px;
  color: var(--accent-strong);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.5;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.checkout-line__right {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.checkout-line__price {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.3;
}

.checkout-stepper {
  display: flex;
  align-items: center;
  gap: 1px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-raised);
}

.checkout-stepper__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
}

.checkout-stepper__value {
  min-width: 22px;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 800;
  text-align: center;
}

.checkout-fulfill {
  margin-top: 13px;
}

.checkout-fulfill__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}

.checkout-fulfill__label {
  font-size: 12px;
  font-weight: 800;
}

.checkout-fulfill__hint {
  color: var(--accent-strong);
  font-size: 10px;
  font-weight: 700;
}

.checkout-fulfill__options {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.fulfill-chip {
  display: flex;
  flex: 1 1 30%;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 92px;
  padding: 9px 10px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-raised);
  text-align: left;
}

.fulfill-chip--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  box-shadow: inset 0 0 0 1px var(--forest);
}

.fulfill-chip__label {
  color: var(--ink);
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.4;
}

.fulfill-chip--active .fulfill-chip__label {
  color: var(--forest-text);
}

.fulfill-chip__hint {
  color: var(--muted);
  font-size: 8.5px;
  line-height: 1.4;
}

.checkout-offer {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 12px;
  padding: 10px 11px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--gold-soft);
}

.checkout-offer__seal {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid currentColor;
  border-radius: 50%;
  color: var(--accent-strong);
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 12px;
  font-weight: 800;
  transform: rotate(-8deg);
}

.checkout-offer__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.checkout-offer__title {
  font-size: 11px;
  font-weight: 800;
  line-height: 1.4;
}

.checkout-offer__detail {
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.55;
}

.checkout-summary {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 12px;
  padding-top: 11px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 11px;
}

.checkout-summary__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  line-height: 1.55;
}

.checkout-summary__row--total {
  margin-top: 2px;
  padding-top: 8px;
  border-top: 1px dashed var(--line-strong);
  color: var(--ink);
  font-size: 12px;
  font-weight: 800;
}

.checkout-summary__total {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.checkout-note {
  display: block;
  margin: 8px 0 2px;
  color: var(--muted-light);
  font-size: 9px;
  line-height: 1.55;
}

.checkout-foot {
  flex: none;
  padding: 10px 20px calc(12px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.checkout-submit {
  min-height: 51px;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  border-radius: 17px;
  font-size: 14px;
  font-weight: 800;
}

.checkout-submit__price {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.01em;
}
</style>

<style scoped>
/* Apple-inspired checkout sheet */
.checkout-layer { background: var(--scrim); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.checkout-sheet { max-width: 480px; max-height: 90dvh; border: 1px solid var(--line); border-bottom: 0; border-radius: 28px 28px 0 0; background: var(--surface); box-shadow: 0 -14px 50px rgba(0,0,0,0.24); }
.checkout-grabber { background: var(--line-strong); }
.checkout-head { padding: 23px 20px 10px; align-items: center; }
.checkout-head__eyebrow { color: var(--muted); font-family: var(--font-sans); font-size: 9px; font-weight: 600; letter-spacing: 0.1em; }
.checkout-head__title { color: var(--ink); font-family: var(--font-sans); font-size: 25px; font-weight: 700; line-height: 1.25; letter-spacing: -0.03em; }
.checkout-close { width: 34px; height: 34px; background: var(--bg-deep); border: 0; }
.checkout-close__icon { width: 14px; height: 14px; }
.checkout-body { padding: 0 20px 12px; }
.checkout-notice { padding: 9px 11px; border: 0; border-radius: 12px; background: var(--bg-deep); }
.checkout-notice__dot { background: var(--muted); width: 5px; height: 5px; }
.checkout-notice__text { color: var(--ink-soft); font-size: 10.5px; line-height: 1.5; }
.checkout-shop { margin-top: 14px; padding-bottom: 12px; border-bottom: 1px solid var(--line); gap: 10px; align-items: center; }
.checkout-shop__mark { width: 42px; height: 42px; border-radius: 12px; overflow: hidden; flex: none; }
.checkout-shop__img { width: 100%; height: 100%; display: block; }
.checkout-shop__name { color: var(--ink); font-size: 14px; font-weight: 650; }
.checkout-shop__meta { color: var(--muted); font-size: 10.5px; }
.checkout-shop__eta { color: var(--ink); align-items: baseline; gap: 2px; }
.checkout-shop__eta-num { font-family: var(--font-sans); font-size: 23px; font-weight: 700; letter-spacing: -0.03em; color: var(--ink); }
.checkout-shop__eta-unit { color: var(--muted); font-size: 9px; }
.checkout-line { padding: 13px 0; align-items: center; border-bottom: 1px solid var(--line); }
.checkout-line__name { color: var(--ink); font-size: 14px; font-weight: 650; }
.checkout-line__spec { color: var(--muted); font-size: 11px; margin-top: 2px; }
.checkout-line__remove { margin-top: 4px; color: var(--accent); font-size: 10.5px; font-weight: 500; text-decoration: none; }
.checkout-line__right { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.checkout-line__price { color: var(--ink); font-size: 14px; font-weight: 650; }
.checkout-stepper { border: 1px solid var(--line); border-radius: 999px; background: var(--bg-deep); padding: 2px; gap: 1px; }
.checkout-stepper__btn { width: 27px; height: 27px; border-radius: 50%; background: var(--surface); color: var(--ink); font-family: var(--font-sans); font-size: 16px; font-weight: 500; }
.checkout-stepper__value { font-family: var(--font-sans); font-size: 12px; font-weight: 650; min-width: 21px; text-align: center; }
.checkout-fulfill { margin-top: 14px; }
.checkout-fulfill__label { color: var(--ink); font-size: 13px; font-weight: 650; }
.checkout-fulfill__hint { color: var(--muted); font-size: 10px; font-weight: 450; }
.checkout-fulfill__options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; margin-top: 8px; }
.fulfill-chip { display: flex; flex-direction: column; align-items: flex-start; text-align: left; gap: 2px; min-height: 53px; padding: 8px 9px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.fulfill-chip--active { border-color: var(--forest); background: var(--forest-soft); }
.fulfill-chip__label { color: var(--ink); font-size: 12px; font-weight: 600; }
.fulfill-chip--active .fulfill-chip__label { color: var(--forest-text); }
.fulfill-chip__hint { color: var(--muted); font-size: 8px; line-height: 1.45; }
.checkout-offer { margin-top: 12px; padding: 10px 11px; border: 0; border-radius: 13px; background: var(--gold-soft); gap: 8px; align-items: flex-start; }
.checkout-offer__seal { width: 24px; height: 24px; border: 0; border-radius: 8px; background: var(--surface); color: var(--gold); font-family: var(--font-sans); font-size: 10px; font-weight: 700; flex: none; transform: none; }
.checkout-offer__title { color: var(--ink); font-size: 11px; font-weight: 600; }
.checkout-offer__detail { color: var(--muted); font-size: 9.5px; line-height: 1.55; }
.checkout-summary { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); gap: 5px; }
.checkout-summary__row { display: flex; justify-content: space-between; color: var(--muted); font-size: 11px; }
.checkout-summary__row--total { margin-top: 5px; padding-top: 9px; border-top: 1px solid var(--line); color: var(--ink); font-size: 13px; font-weight: 650; align-items: baseline; }
.checkout-summary__total { color: var(--ink); font-family: var(--font-sans); font-size: 24px; font-weight: 700; letter-spacing: -0.035em; }
.checkout-note { display: block; margin-top: 8px; color: var(--muted); font-size: 9px; line-height: 1.55; }
.checkout-foot { padding: 10px 18px calc(12px + var(--safe-bottom)); border-top: 1px solid var(--line); background: var(--surface); }
.checkout-submit { width: 100%; height: 48px; border-radius: 999px; background: var(--forest); color: #fff; font-size: 13px; font-weight: 650; display: flex; justify-content: space-between; padding: 0 19px; align-items: center; box-shadow: none; }
.checkout-submit__price { font-size: 14px; font-weight: 650; }
</style>
