<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import BrandMark from '@/components/BrandMark.vue'
import type { PickupOrder } from '@/types/cart'
import type { ShopService } from '@/types/domain'
import { formatPrice } from '@/utils/format'
import { openModal, type ModalRegistration } from '@/utils/modal-a11y'

const props = withDefaults(
  defineProps<{
    order: PickupOrder
    primaryLabel?: string
    secondaryLabel?: string
  }>(),
  { primaryLabel: '继续逛逛', secondaryLabel: '留在店铺' },
)

const emit = defineEmits<{
  close: []
  continue: []
}>()

const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null

const SERVICE_LABELS: Record<ShopService, string> = {
  pickup: '到店自取',
  dine_in: '食堂堂食',
  delivery: '校园配送',
}

const QR_SIZE = 17
const qrCells = computed(() => {
  let state = 2166136261
  for (let index = 0; index < props.order.code.length; index += 1) {
    state ^= props.order.code.charCodeAt(index)
    state = Math.imul(state, 16777619)
  }
  const cells: boolean[] = []

  const finderAt = (row: number, col: number): boolean | null => {
    const origins: [number, number][] = [
      [0, 0],
      [0, QR_SIZE - 5],
      [QR_SIZE - 5, 0],
    ]
    for (const [originRow, originCol] of origins) {
      const localRow = row - originRow
      const localCol = col - originCol
      if (localRow < 0 || localRow > 4 || localCol < 0 || localCol > 4) continue
      const isBorder = localRow === 0 || localRow === 4 || localCol === 0 || localCol === 4
      const isCenter = localRow === 2 && localCol === 2
      return isBorder || isCenter
    }
    return null
  }

  for (let row = 0; row < QR_SIZE; row += 1) {
    for (let col = 0; col < QR_SIZE; col += 1) {
      const finder = finderAt(row, col)
      if (finder !== null) {
        cells.push(finder)
        continue
      }
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      cells.push((state >>> 0) % 100 < 47)
    }
  }
  return cells
})

const fulfillmentLabel = computed(() => SERVICE_LABELS[props.order.fulfillment])
const pickupTitle = computed(() =>
  props.order.fulfillment === 'delivery' ? '预定号已生成' : '取餐码已生成',
)
const pickupInstruction = computed(() =>
  props.order.fulfillment === 'delivery'
    ? '留意校内骑手来电，凭预定号核验'
    : '到店后向档口出示此号，即可取餐',
)

onMounted(() => {
  if (panelRef.value) registration = openModal(panelRef.value, () => emit('close'))
})

onBeforeUnmount(() => {
  registration?.close()
  registration = null
})
</script>

<template>
  <view class="pickup-screen" @touchmove.self.prevent>
    <view
      ref="panelRef"
      class="pickup-canvas no-scrollbar"
      role="dialog"
      aria-modal="true"
      aria-label="模拟下单成功，交大校内取餐码"
    >
      <view class="pickup-halo pickup-halo--one" aria-hidden="true" />
      <view class="pickup-halo pickup-halo--two" aria-hidden="true" />
      <view class="pickup-grid" aria-hidden="true" />

      <view class="pickup-topline">
        <view class="pickup-brand">
          <BrandMark :size="33" inverse />
          <view class="pickup-brand__copy">
            <text class="pickup-brand__name">交我选</text>
            <text class="pickup-brand__en">CAMPUS PICKUP PASS</text>
          </view>
        </view>
        <view class="pickup-demo-pill">
          <view class="pickup-demo-pill__dot" />
          <text>DEMO · 演示凭证</text>
        </view>
      </view>

      <view class="pickup-hero">
        <view class="pickup-seal">
          <view class="pickup-seal__ring" aria-hidden="true" />
          <image class="pickup-seal__icon" src="/static/icons/check-forest.png" mode="aspectFit" />
        </view>
        <text class="pickup-hero__eyebrow">ORDER PLACED · 模拟下单成功</text>
        <text class="pickup-hero__title">{{ pickupTitle }}</text>
        <text class="pickup-hero__hint">{{ order.shopName }} · 预计 {{ order.pickupBy }} 可取</text>
      </view>

      <view class="pickup-ticket">
        <view class="ticket-notch ticket-notch--left" aria-hidden="true" />
        <view class="ticket-notch ticket-notch--right" aria-hidden="true" />
        <view class="ticket-top">
          <view class="ticket-top__copy">
            <text class="ticket-top__kicker">SJTU CAMPUS PICKUP</text>
            <text class="ticket-top__title">交大校内取餐码</text>
          </view>
          <view class="ticket-top__seal">交大专属</view>
        </view>

        <view class="ticket-code-wrap">
          <text class="ticket-code-label">取餐号 / PICKUP NO.</text>
          <text class="ticket-code" aria-label="模拟取餐号">{{ order.pickupNo }}</text>
          <text class="ticket-code-sub">{{ order.code }}</text>
        </view>

        <view class="ticket-perforation" aria-hidden="true" />

        <view class="ticket-body">
          <view class="ticket-qr">
            <view
              class="ticket-qr__grid"
              :style="{ gridTemplateColumns: `repeat(${QR_SIZE}, 1fr)` }"
              role="img"
              aria-label="模拟核销码图案，仅供演示，不可扫码"
            >
              <view
                v-for="(cell, index) in qrCells"
                :key="index"
                class="ticket-qr__cell"
                :class="{ 'ticket-qr__cell--on': cell }"
              />
            </view>
            <text class="ticket-qr__caption">模拟核销图案 · 不可扫码</text>
          </view>

          <view class="ticket-info">
            <view class="ticket-info__row">
              <text class="ticket-info__label">取餐方式</text>
              <text class="ticket-info__value">{{ fulfillmentLabel }}</text>
            </view>
            <view class="ticket-info__row">
              <text class="ticket-info__label">取餐时间</text>
              <text class="ticket-info__value ticket-info__value--accent">{{ order.pickupBy }} 前</text>
            </view>
            <view class="ticket-info__row">
              <text class="ticket-info__label">商品合计</text>
              <text class="ticket-info__value">{{ order.count }} 件 · {{ formatPrice(order.totalCents) }}</text>
            </view>
          </view>
        </view>

        <view class="ticket-shop">
          <view class="ticket-shop__pin">
            <image class="ticket-shop__pin-icon" src="/static/icons/pin-gold.png" mode="aspectFit" />
          </view>
          <view class="ticket-shop__copy">
            <text class="ticket-shop__name">{{ order.shopName }}</text>
            <text class="ticket-shop__desc">{{ pickupInstruction }}</text>
          </view>
        </view>
      </view>

      <view class="pickup-items">
        <view class="pickup-items__head">
          <text class="pickup-items__label">本单好味</text>
          <text class="pickup-items__count">{{ order.lines.length }} 种 · {{ order.count }} 件</text>
        </view>
        <view v-for="line in order.lines" :key="line.key" class="pickup-item">
          <text class="pickup-item__qty">×{{ line.quantity }}</text>
          <view class="pickup-item__copy">
            <text class="pickup-item__name">{{ line.productName }}</text>
            <text class="pickup-item__spec">{{ line.specText || '标准份' }}</text>
          </view>
          <text class="pickup-item__price">{{ formatPrice(line.unitPriceCents * line.quantity) }}</text>
        </view>
      </view>

      <view class="pickup-actions">
        <button class="pickup-btn pickup-btn--ghost pressable" @click="emit('close')">
          {{ secondaryLabel }}
        </button>
        <button class="pickup-btn pickup-btn--cream pressable" @click="emit('continue')">
          <text>{{ primaryLabel }}</text>
          <text class="pickup-btn__arrow">→</text>
        </button>
      </view>
      <text class="pickup-disclaimer">演示界面 · 取餐码与核销图案均为随机模拟生成，不会进入真实制作或支付流程。</text>
    </view>
  </view>
</template>

<style scoped>
.pickup-screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  overflow: hidden;
  background: #0c3429;
  animation: fade-in 0.22s ease both;
}

.pickup-canvas {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  height: 100vh;
  height: 100dvh;
  min-height: 100%;
  margin: 0 auto;
  padding: calc(var(--status-bar-height, 0px) + 18px) 22px calc(14px + var(--safe-bottom));
  overflow-y: auto;
  color: #fff9ed;
  background:
    radial-gradient(circle at 90% 1%, rgba(241, 196, 111, 0.32) 0, transparent 27%),
    linear-gradient(155deg, #103f32 0%, #1a5b43 53%, #0c3529 100%);
}

.pickup-halo {
  position: absolute;
  pointer-events: none;
  border: 1px solid rgba(248, 227, 180, 0.15);
  border-radius: 50%;
}

.pickup-halo--one {
  top: -144px;
  right: -150px;
  width: 332px;
  height: 332px;
}

.pickup-halo--two {
  top: -92px;
  right: -95px;
  width: 220px;
  height: 220px;
  border-style: dashed;
}

.pickup-grid {
  position: absolute;
  right: -16px;
  bottom: 154px;
  width: 134px;
  height: 134px;
  opacity: 0.11;
  background-image: radial-gradient(#f8e0aa 1px, transparent 1px);
  background-size: 11px 11px;
  transform: rotate(-12deg);
  pointer-events: none;
}

.pickup-topline {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pickup-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pickup-brand__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pickup-brand__name {
  color: #fff9ed;
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: 0.08em;
}

.pickup-brand__en {
  color: rgba(255, 249, 237, 0.7);
  font-family: var(--font-display);
  font-size: 7.5px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.13em;
}

.pickup-demo-pill {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px;
  border: 1px solid rgba(247, 223, 169, 0.25);
  border-radius: 999px;
  background: rgba(7, 30, 22, 0.26);
  color: #f4dba4;
  font-family: var(--font-display);
  font-size: 8px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.pickup-demo-pill__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #f1c46f;
}

.pickup-hero {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  padding: 15px 0 12px;
  text-align: center;
}

.pickup-seal {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-bottom: 7px;
  border: 1px solid rgba(255, 246, 223, 0.68);
  border-radius: 50%;
  background: #fbf3dd;
  box-shadow: 0 0 0 6px rgba(251, 243, 221, 0.1), 0 6px 16px rgba(5, 25, 17, 0.25);
  animation: seal-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.pickup-seal__ring {
  position: absolute;
  inset: -9px;
  border: 1px dashed rgba(251, 243, 221, 0.38);
  border-radius: 50%;
}

.pickup-seal__icon {
  width: 23px;
  height: 23px;
}

.pickup-hero__eyebrow {
  color: #f3d594;
  font-family: var(--font-display);
  font-size: 8.5px;
  font-weight: 800;
  line-height: 1.5;
  letter-spacing: 0.12em;
}

.pickup-hero__title {
  margin-top: 2px;
  color: #fff9ed;
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 29px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.025em;
  text-shadow: 0 2px 12px rgba(3, 20, 14, 0.15);
}

.pickup-hero__hint {
  margin-top: 4px;
  color: rgba(255, 249, 237, 0.77);
  font-size: 10.5px;
  line-height: 1.5;
  letter-spacing: 0.01em;
}

.pickup-ticket {
  position: relative;
  z-index: 1;
  flex: none;
  padding: 16px 17px 13px;
  border: 1px solid rgba(255, 253, 245, 0.88);
  border-radius: 24px;
  background:
    radial-gradient(circle at 100% 0%, rgba(239, 206, 140, 0.23), transparent 32%),
    #fffdf5;
  color: #1a3e30;
  box-shadow: 0 20px 36px rgba(3, 19, 13, 0.31), 0 3px 0 rgba(238, 224, 194, 0.45);
  animation: ticket-rise 0.46s 0.08s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.ticket-notch {
  position: absolute;
  top: 173px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #18543f;
  box-shadow: inset 0 0 0 1px rgba(255, 253, 245, 0.08);
}

.ticket-notch--left {
  left: -10px;
}

.ticket-notch--right {
  right: -10px;
}

.ticket-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.ticket-top__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ticket-top__kicker {
  color: #a56e24;
  font-family: var(--font-display);
  font-size: 8px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0.14em;
}

.ticket-top__title {
  color: #193f30;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0.03em;
}

.ticket-top__seal {
  flex: none;
  padding: 4px 7px;
  border: 1px solid rgba(163, 72, 38, 0.53);
  border-radius: 5px;
  color: #a33e21;
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 9px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0.07em;
  transform: rotate(3deg);
}

.ticket-code-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 0 12px;
}

.ticket-code-label {
  color: #718277;
  font-family: var(--font-display);
  font-size: 8px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.12em;
}

.ticket-code {
  margin: 2px 0 1px;
  color: #145138;
  font-family: "SFMono-Regular", "Cascadia Mono", "Menlo", "Consolas", "Liberation Mono", monospace;
  font-size: 46px;
  font-weight: 800;
  line-height: 1.14;
  letter-spacing: 0.025em;
  white-space: nowrap;
}

.ticket-code-sub {
  color: #829086;
  font-family: var(--font-display);
  font-size: 8px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.15em;
}

.ticket-perforation {
  height: 1px;
  margin: 0 -2px;
  background: repeating-linear-gradient(90deg, rgba(28, 72, 54, 0.28) 0 4px, transparent 4px 8px);
}

.ticket-body {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 12px 0 10px;
}

.ticket-qr {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.ticket-qr__grid {
  display: grid;
  width: 86px;
  height: 86px;
  padding: 5px;
  gap: 0;
  border: 1px solid rgba(20, 81, 56, 0.24);
  border-radius: 4px;
  background: #fffef9;
}

.ticket-qr__cell {
  border-radius: 0.4px;
  background: transparent;
}

.ticket-qr__cell--on {
  background: #145138;
}

.ticket-qr__caption {
  color: #8b958b;
  font-size: 7px;
  line-height: 1.3;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.ticket-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.ticket-info__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 7px;
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(27, 68, 51, 0.08);
  line-height: 1.4;
}

.ticket-info__row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.ticket-info__label {
  flex: none;
  color: #7d8a80;
  font-size: 9px;
}

.ticket-info__value {
  overflow: hidden;
  color: #1b4434;
  font-family: var(--font-display);
  font-size: 10.5px;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ticket-info__value--accent {
  color: #a54220;
  font-size: 11.5px;
}

.ticket-shop {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid rgba(27, 68, 51, 0.1);
}

.ticket-shop__pin {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  border-radius: 9px;
  background: #f8e9c8;
}

.ticket-shop__pin-icon {
  width: 14px;
  height: 14px;
}

.ticket-shop__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ticket-shop__name {
  overflow: hidden;
  color: #1c4434;
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ticket-shop__desc {
  color: #7c8a80;
  font-size: 9px;
  line-height: 1.4;
}

.pickup-items {
  position: relative;
  z-index: 1;
  flex: none;
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 246, 223, 0.13);
  border-radius: 16px;
  background: rgba(7, 31, 22, 0.19);
}

.pickup-items__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 4px;
}

.pickup-items__label {
  color: #f2d79c;
  font-size: 10px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0.07em;
}

.pickup-items__count {
  color: rgba(255, 249, 237, 0.62);
  font-size: 9px;
  line-height: 1.4;
}

.pickup-item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 5px 0;
  border-top: 1px solid rgba(255, 246, 223, 0.09);
}

.pickup-item__qty {
  flex: none;
  width: 24px;
  padding-top: 1px;
  color: #f1c46f;
  font-family: var(--font-display);
  font-size: 10px;
  font-weight: 800;
  line-height: 1.5;
}

.pickup-item__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.pickup-item__name {
  overflow: hidden;
  color: #fff9ed;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pickup-item__spec {
  overflow: hidden;
  color: rgba(255, 249, 237, 0.56);
  font-size: 8.5px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pickup-item__price {
  flex: none;
  color: #fff9ed;
  font-family: var(--font-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.5;
}

.pickup-actions {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  gap: 9px;
  margin-top: auto;
  padding-top: 13px;
}

.pickup-btn {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 10px 13px;
  border-radius: 15px;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.4;
}

.pickup-btn--ghost {
  flex: 0.78;
  border: 1px solid rgba(255, 249, 237, 0.35);
  background: rgba(255, 249, 237, 0.06);
  color: #fff9ed;
}

.pickup-btn--cream {
  background: #fbf3dd;
  color: #173e2e;
  box-shadow: 0 8px 17px rgba(4, 23, 16, 0.21);
}

.pickup-btn__arrow {
  font-size: 17px;
  font-weight: 500;
  line-height: 1;
}

.pickup-disclaimer {
  position: relative;
  z-index: 1;
  display: block;
  flex: none;
  margin-top: 8px;
  color: rgba(255, 247, 226, 0.48);
  font-size: 8px;
  line-height: 1.55;
  text-align: center;
}

.pickup-canvas:focus {
  outline: none;
}

@keyframes seal-pop {
  from {
    opacity: 0;
    transform: scale(0.6) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

@keyframes ticket-rise {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media screen and (max-height: 760px) {
  .pickup-canvas {
    padding-top: calc(var(--status-bar-height, 0px) + 10px);
  }

  .pickup-hero {
    padding: 8px 0 7px;
  }

  .pickup-seal {
    width: 40px;
    height: 40px;
    margin-bottom: 4px;
  }

  .pickup-hero__eyebrow {
    display: none;
  }

  .pickup-hero__title {
    font-size: 25px;
  }

  .pickup-ticket {
    padding-top: 12px;
    padding-bottom: 10px;
  }

  .ticket-code {
    font-size: 40px;
  }

  .ticket-code-wrap {
    padding-top: 2px;
    padding-bottom: 8px;
  }

  .ticket-notch {
    top: 152px;
  }

  .ticket-body {
    padding: 9px 0 8px;
  }

  .pickup-items {
    margin-top: 8px;
    padding-top: 7px;
    padding-bottom: 7px;
  }

  .pickup-actions {
    padding-top: 9px;
  }
}
</style>

<style scoped>
/* Apple Wallet-inspired green campus pass */
.pickup-screen { background: #062b22; }
.pickup-canvas {
  color: #fff;
  background: linear-gradient(160deg, #0b5d49 0%, #073e31 58%, #062b22 100%);
}
.pickup-grid { display: none; }
.pickup-halo { border-color: rgba(255, 255, 255, 0.08); }
.pickup-halo--two { border-style: solid; }
.pickup-brand__name { color: #fff; font-family: var(--font-sans); font-size: 16px; font-weight: 650; letter-spacing: 0; }
.pickup-brand__en { color: rgba(255, 255, 255, 0.63); font-family: var(--font-sans); font-size: 7px; font-weight: 550; letter-spacing: 0.11em; }
.pickup-demo-pill { border-color: rgba(255, 255, 255, 0.18); background: rgba(0, 0, 0, 0.14); color: rgba(255, 255, 255, 0.88); font-family: var(--font-sans); font-weight: 550; letter-spacing: 0.03em; }
.pickup-demo-pill__dot { background: #6ee7b7; }
.pickup-seal { width: 44px; height: 44px; border: 0; background: #fff; box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.09); }
.pickup-seal__ring { border: 1px solid rgba(255, 255, 255, 0.2); }
.pickup-hero { padding-top: 14px; padding-bottom: 12px; }
.pickup-hero__eyebrow { color: rgba(255, 255, 255, 0.66); font-family: var(--font-sans); font-size: 8.5px; font-weight: 600; letter-spacing: 0.1em; }
.pickup-hero__title { margin-top: 3px; font-family: var(--font-sans); font-size: 27px; font-weight: 700; letter-spacing: -0.025em; }
.pickup-hero__hint { color: rgba(255, 255, 255, 0.7); font-size: 10.5px; }
.pickup-ticket { border: 0; border-radius: 24px; background: #fff; color: #1d1d1f; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.23); }
.ticket-notch { background: #0b4d3d; box-shadow: none; }
.ticket-top__kicker { color: var(--forest-text, #0a5e4e); font-family: var(--font-sans); font-size: 8px; font-weight: 650; letter-spacing: 0.11em; }
.ticket-top__title { color: #1d1d1f; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
.ticket-top__seal { padding: 3px 7px; border: 1px solid rgba(11, 104, 87, 0.26); border-radius: 6px; background: #e8f3f0; color: #0a5e4e; font-family: var(--font-sans); font-size: 9px; font-weight: 600; letter-spacing: 0; transform: none; }
.ticket-code-wrap { padding: 7px 0 13px; }
.ticket-code-label { color: #5f5f66; font-family: var(--font-sans); font-size: 8px; font-weight: 600; letter-spacing: 0.08em; }
.ticket-code { color: #0a5e4e; font-family: ui-monospace, "SF Mono", "SFMono-Regular", Menlo, Consolas, monospace; font-size: 43px; font-weight: 700; letter-spacing: 0.01em; line-height: 1.17; }
.ticket-code-sub { color: #6e6e73; font-family: var(--font-sans); font-size: 8px; font-weight: 500; letter-spacing: 0.1em; }
.ticket-perforation { background: repeating-linear-gradient(90deg, rgba(60, 60, 67, 0.2) 0 4px, transparent 4px 8px); }
.ticket-qr__grid { border-color: rgba(11, 104, 87, 0.2); border-radius: 8px; background: #fff; }
.ticket-qr__cell--on { background: #0b6857; }
.ticket-qr__caption { color: #6e6e73; font-family: var(--font-sans); }
.ticket-info__label { color: #6e6e73; }
.ticket-info__value { color: #1d1d1f; font-weight: 600; }
.ticket-info__value--accent { color: #0a5e4e; }
.ticket-shop { background: #f5f5f7; border-radius: 13px; padding: 9px 10px; border: 0; }
.ticket-shop__pin { background: #e8f3f0; }
.ticket-shop__name { color: #1d1d1f; font-weight: 600; }
.ticket-shop__desc { color: #5f5f66; }
.pickup-items { border: 1px solid rgba(255, 255, 255, 0.11); border-radius: 18px; background: rgba(255, 255, 255, 0.065); }
.pickup-items__label { color: rgba(255, 255, 255, 0.92); font-family: var(--font-sans); font-size: 11px; font-weight: 600; }
.pickup-items__count { color: rgba(255, 255, 255, 0.55); }
.pickup-item__qty { color: #8ee4cb; font-family: var(--font-sans); font-weight: 600; }
.pickup-item__name { color: #fff; font-weight: 600; }
.pickup-item__spec { color: rgba(255, 255, 255, 0.6); }
.pickup-item__price { color: #fff; font-weight: 650; }
.pickup-btn { border-radius: 999px; font-family: var(--font-sans); font-size: 13px; font-weight: 650; }
.pickup-btn--ghost { border-color: rgba(255, 255, 255, 0.27); background: rgba(255, 255, 255, 0.045); color: #fff; }
.pickup-btn--cream { background: #fff; color: #0a4f3f; }
.pickup-disclaimer { color: rgba(255, 255, 255, 0.48); font-size: 8.5px; }
</style>
