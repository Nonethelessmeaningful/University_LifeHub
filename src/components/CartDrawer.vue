<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useCartStore } from '@/stores/cart'
import type { CartLine } from '@/types/cart'
import type { ShopWithDistance } from '@/types/domain'
import { formatPrice } from '@/utils/format'
import { openModal, type ModalRegistration } from '@/utils/modal-a11y'

const props = defineProps<{
  shop: ShopWithDistance
}>()

const cart = useCartStore()
const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null

const itemCount = computed(() => cart.count)
const subtotal = computed(() => cart.subtotalCents)

onMounted(() => {
  if (panelRef.value) registration = openModal(panelRef.value, () => cart.closeDrawer())
})

onBeforeUnmount(() => {
  registration?.close()
  registration = null
})

function step(line: CartLine, delta: number): void {
  cart.changeQuantity(line.key, delta)
}

function lineIndex(index: number): string {
  return String(index + 1).padStart(2, '0')
}
</script>

<template>
  <view class="cart-layer" @click.self="cart.closeDrawer()" @touchmove.self.prevent>
    <view
      ref="panelRef"
      class="cart-panel"
      role="dialog"
      aria-modal="true"
      aria-label="已选商品购物袋"
      @click.stop
    >
      <view class="cart-grabber" aria-hidden="true" />
      <view class="cart-head">
        <view class="cart-head__copy">
          <text class="cart-head__eyebrow">YOUR BAG · 已选好味</text>
          <view class="cart-head__title-row">
            <text class="cart-head__title">购物袋</text>
            <text class="cart-head__count">{{ itemCount }} 件</text>
          </view>
        </view>
        <view class="cart-head__actions">
          <button class="cart-clear pressable" @click="cart.clearCart()">清空</button>
          <button class="cart-close pressable" aria-label="收起购物袋" @click="cart.closeDrawer()">
            <image class="cart-close__icon" src="/static/icons/close.png" mode="aspectFit" />
          </button>
        </view>
      </view>

      <view class="cart-shop-line">
        <view class="cart-shop-line__dot" />
        <text class="cart-shop-line__name">{{ shop.name }}</text>
        <text class="cart-shop-line__meta">同店混搭 · 到店取餐</text>
      </view>

      <view class="cart-lines no-scrollbar">
        <view v-for="(line, index) in cart.lines" :key="line.key" class="cart-line">
          <view class="cart-line__index">{{ lineIndex(index) }}</view>
          <view class="cart-line__copy">
            <text class="cart-line__name">{{ line.productName }}</text>
            <text class="cart-line__spec">{{ line.specText || '标准份' }}</text>
            <text class="cart-line__price">{{ formatPrice(line.unitPriceCents) }}</text>
          </view>
          <view class="cart-stepper" role="group" :aria-label="`${line.productName}份数`">
            <button
              class="cart-stepper__btn pressable"
              :class="{ 'cart-stepper__btn--remove': line.quantity <= 1 }"
              :aria-label="line.quantity <= 1 ? `移除${line.productName}` : `减少一份${line.productName}`"
              @click="step(line, -1)"
            >
              <text>{{ line.quantity <= 1 ? '×' : '−' }}</text>
            </button>
            <text class="cart-stepper__value" aria-live="polite">{{ line.quantity }}</text>
            <button
              class="cart-stepper__btn pressable"
              :aria-label="`增加一份${line.productName}`"
              @click="step(line, 1)"
            >
              <text>+</text>
            </button>
          </view>
        </view>
      </view>

      <view class="cart-perk">
        <view class="cart-perk__seal">惠</view>
        <view class="cart-perk__copy">
          <text class="cart-perk__title">{{ shop.discount.label }}</text>
          <text class="cart-perk__desc">{{ shop.discount.detail }}</text>
        </view>
        <text class="cart-perk__tag">演示</text>
      </view>

      <view class="cart-foot">
        <view class="cart-total">
          <text class="cart-total__label">合计 · {{ itemCount }} 件</text>
          <text class="cart-total__price">{{ formatPrice(subtotal) }}</text>
          <text class="cart-total__hint">演示金额，不含未接入的优惠计算</text>
        </view>
        <button class="cart-checkout primary-button pressable" @click="cart.openCheckout()">
          <text>去结算</text>
          <text class="cart-checkout__arrow">→</text>
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.cart-layer {
  position: fixed;
  inset: 0;
  z-index: 130;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--scrim);
  animation: fade-in 0.18s ease both;
}

.cart-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: 78vh;
  max-height: 78dvh;
  overflow: hidden;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 30px 30px 0 0;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 -22px 60px rgba(8, 22, 16, 0.28);
  animation: sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.cart-grabber {
  position: absolute;
  top: 9px;
  left: 50%;
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--line-strong);
  transform: translateX(-50%);
}

.cart-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 23px 20px 9px 22px;
}

.cart-head__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.cart-head__eyebrow {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
  line-height: 1.5;
}

.cart-head__title-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.cart-head__title {
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.03em;
}

.cart-head__count {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 12px;
  font-weight: 800;
}

.cart-head__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cart-clear {
  padding: 6px 8px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.cart-close {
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

.cart-close__icon {
  width: 16px;
  height: 16px;
}

.cart-shop-line {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin: 0 22px 7px;
  padding-bottom: 9px;
  border-bottom: 1px solid var(--line);
}

.cart-shop-line__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--forest);
}

.cart-shop-line__name {
  overflow: hidden;
  font-size: 11.5px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-shop-line__meta {
  flex: none;
  margin-left: auto;
  color: var(--muted-light);
  font-size: 10px;
}

.cart-lines {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 22px;
}

.cart-line {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.cart-line:last-child {
  border-bottom: 0;
}

.cart-line__index {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-family: var(--font-display);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.cart-line__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  min-width: 0;
}

.cart-line__name {
  overflow: hidden;
  max-width: 100%;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-line__spec {
  overflow: hidden;
  max-width: 100%;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-line__price {
  margin-top: 2px;
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 800;
  line-height: 1.3;
}

.cart-stepper {
  display: flex;
  flex: none;
  align-items: center;
  gap: 1px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-raised);
}

.cart-stepper__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  line-height: 1;
}

.cart-stepper__btn--remove {
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 14px;
}

.cart-stepper__value {
  min-width: 23px;
  font-family: var(--font-display);
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  text-align: center;
}

.cart-perk {
  display: flex;
  flex: none;
  align-items: center;
  gap: 9px;
  margin: 4px 22px 0;
  padding: 8px 10px;
  border: 1px dashed var(--line-strong);
  border-radius: 13px;
  background: var(--gold-soft);
}

.cart-perk__seal {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid currentColor;
  border-radius: 50%;
  color: var(--accent-strong);
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 12px;
  font-weight: 800;
  transform: rotate(-7deg);
}

.cart-perk__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.cart-perk__title {
  color: var(--ink);
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.4;
}

.cart-perk__desc {
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-perk__tag {
  flex: none;
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
}

.cart-foot {
  display: flex;
  flex: none;
  align-items: center;
  gap: 13px;
  margin-top: 11px;
  padding: 12px 20px calc(12px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.cart-total {
  display: grid;
  flex: 1;
  grid-template-columns: auto 1fr;
  align-items: baseline;
  column-gap: 6px;
  min-width: 0;
}

.cart-total__label {
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
}

.cart-total__price {
  grid-column: 1 / -1;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.04em;
}

.cart-total__hint {
  display: none;
}

.cart-checkout {
  flex: none;
  width: auto;
  min-width: 142px;
  min-height: 49px;
  gap: 9px;
  padding: 11px 20px;
  border-radius: 16px;
  font-size: 14px;
}

.cart-checkout__arrow {
  font-size: 18px;
  font-weight: 500;
  line-height: 1;
}
</style>

<style scoped>
/* Apple-inspired surface: system sans, calm hierarchy, single green action. */
.cart-layer {
  background: var(--scrim);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}
.cart-panel {
  max-height: 82dvh;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 28px 28px 0 0;
  background: var(--surface);
  box-shadow: 0 -14px 50px rgba(0, 0, 0, 0.22);
}
.cart-grabber { background: var(--line-strong); }
.cart-head { padding: 23px 20px 9px; align-items: center; }
.cart-head__eyebrow { color: var(--muted); font-family: var(--font-sans); font-size: 9px; font-weight: 600; letter-spacing: 0.1em; }
.cart-head__title { font-family: var(--font-sans); font-size: 25px; font-weight: 700; letter-spacing: -0.03em; }
.cart-head__count { padding: 2px 7px; border-radius: 999px; background: var(--bg-deep); color: var(--ink-soft); font-family: var(--font-sans); font-size: 10px; font-weight: 600; }
.cart-clear { color: var(--muted); font-size: 11px; text-decoration: none; padding: 8px 6px; }
.cart-close { width: 34px; height: 34px; background: var(--bg-deep); border-color: transparent; }
.cart-close__icon { width: 14px; height: 14px; }
.cart-shop-line { margin: 0 20px 5px; padding: 9px 0 10px; }
.cart-shop-line__dot { background: var(--forest); }
.cart-shop-line__name { font-size: 12px; font-weight: 600; }
.cart-shop-line__meta { color: var(--muted); font-size: 10px; }
.cart-lines { padding: 0 20px; }
.cart-line { padding: 13px 0; gap: 10px; }
.cart-line__index { width: 30px; height: 30px; border-radius: 9px; background: var(--bg-deep); color: var(--muted); font-family: var(--font-sans); font-size: 10px; font-weight: 600; }
.cart-line__name { font-size: 14px; font-weight: 600; }
.cart-line__spec { font-size: 10.5px; color: var(--muted); }
.cart-line__price { color: var(--ink); font-family: var(--font-sans); font-size: 14px; font-weight: 650; }
.cart-stepper { border-color: var(--line); background: var(--bg-deep); gap: 2px; padding: 2px; }
.cart-stepper__btn { width: 27px; height: 27px; background: var(--surface); color: var(--ink); font-family: var(--font-sans); font-weight: 500; font-size: 17px; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
.cart-stepper__btn--remove { color: var(--accent); }
.cart-stepper__value { font-family: var(--font-sans); font-size: 12px; font-weight: 650; }
.cart-perk { margin: 5px 20px 0; border: 0; border-radius: 13px; background: var(--gold-soft); padding: 9px 10px; }
.cart-perk__seal { border: 0; width: 25px; height: 25px; background: var(--surface); color: var(--gold); font-family: var(--font-sans); font-size: 10px; font-weight: 700; transform: none; border-radius: 8px; }
.cart-perk__title { font-size: 11px; font-weight: 600; }
.cart-perk__desc { font-size: 9.5px; color: var(--muted); }
.cart-perk__tag { color: var(--gold); font-size: 9px; font-weight: 600; }
.cart-foot { margin-top: 10px; padding: 12px 20px calc(12px + var(--safe-bottom)); border-top: 1px solid var(--line); }
.cart-total__label { color: var(--muted); font-size: 10.5px; font-weight: 500; }
.cart-total__price { font-family: var(--font-sans); font-size: 25px; font-weight: 700; letter-spacing: -0.035em; }
.cart-checkout { min-width: 132px; min-height: 46px; border-radius: 999px; background: var(--forest); color: #fff; font-size: 13px; font-weight: 650; box-shadow: none; }
.cart-checkout__arrow { font-size: 16px; }
</style>
