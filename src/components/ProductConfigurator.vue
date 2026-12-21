<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Product } from '@/types/domain'
import type { CartAddPayload } from '@/types/cart'
import { formatPrice, formatSpecDelta } from '@/utils/format'
// #ifdef H5
import { openModal } from '@/utils/modal-a11y'
import type { ModalRegistration } from '@/utils/modal-a11y'
// #endif

const props = defineProps<{
  product: Product
}>()

const emit = defineEmits<{
  close: []
  add: [payload: CartAddPayload]
}>()

function createSelection(product: Product): string[] {
  return product.specGroups.map((group) => group.options.find((option) => !option.soldOut)?.name ?? '')
}

const selection = ref<string[]>(createSelection(props.product))
const quantity = ref(1)
const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null

const unitPriceCents = computed(() =>
  props.product.specGroups.reduce((sum, group, index) => {
    const option = group.options.find((item) => item.name === selection.value[index])
    return sum + (option?.priceDeltaCents ?? 0)
  }, props.product.priceCents),
)

const totalCents = computed(() => unitPriceCents.value * quantity.value)
const hasMissingRequired = computed(() =>
  props.product.specGroups.some(
    (group, index) => group.required && !group.options.some((option) => option.name === selection.value[index] && !option.soldOut),
  ),
)

watch(
  () => props.product.id,
  () => {
    selection.value = createSelection(props.product)
    quantity.value = 1
  },
)

onMounted(() => {
  // #ifdef H5
  if (panelRef.value) registration = openModal(panelRef.value, () => emit('close'))
  // #endif
})

onBeforeUnmount(() => {
  // #ifdef H5
  registration?.close()
  registration = null
  // #endif
})

function chooseOption(groupIndex: number, optionName: string): void {
  const group = props.product.specGroups[groupIndex]
  const option = group.options.find((item) => item.name === optionName)
  if (!group || !option || option.soldOut) return

  // 必选规格保持单选；可选规格再次点击可取消。
  if (!group.required && selection.value[groupIndex] === optionName) {
    selection.value[groupIndex] = ''
  } else {
    selection.value[groupIndex] = optionName
  }
}

function changeQuantity(delta: number): void {
  quantity.value = Math.min(20, Math.max(1, quantity.value + delta))
}

function confirmAdd(): void {
  if (hasMissingRequired.value) return
  emit('add', {
    selections: [...selection.value],
    quantity: quantity.value,
  })
}
</script>

<template>
  <view class="config-layer" @click.self="emit('close')" @touchmove.self.prevent>
    <view ref="panelRef" class="config-panel" role="dialog" aria-modal="true" :aria-label="`${product.name}，选择规格`" @click.stop>
      <view class="config-head">
        <view class="config-head__copy">
          <text class="config-head__kicker">CUSTOMIZE YOUR ORDER</text>
          <text class="config-head__title">{{ product.name }}</text>
        </view>
        <button class="config-close pressable" aria-label="关闭规格选择" @click="emit('close')">
          <image class="config-close__icon" src="/static/icons/close.png" mode="aspectFit" />
        </button>
      </view>

      <view class="config-body no-scrollbar">
        <text class="config-desc">{{ product.description }}</text>
        <view class="config-price-line">
          <text class="config-price">{{ formatPrice(product.priceCents) }}</text>
          <text class="config-price__hint">起 · 规格加价已计入下方合计</text>
        </view>
        <view v-if="hasMissingRequired" class="config-required-warning" role="alert">
          有必选规格已售罄，请换一款或稍后再来。
        </view>

        <view v-if="!product.specGroups.length" class="config-no-spec">
          <image class="config-no-spec__icon" src="/static/icons/check-forest.png" mode="aspectFit" />
          <text>标准份，无需选择规格</text>
        </view>

        <view
          v-for="(group, groupIndex) in product.specGroups"
          :key="group.name"
          class="spec-group"
        >
          <view class="spec-group__head">
            <text class="spec-group__name">{{ group.name }}</text>
            <text class="spec-group__rule">
              {{ group.required ? '必选 · 单选' : '可选 · 可再次点击取消' }}
            </text>
          </view>
          <view class="spec-options">
            <button
              v-for="option in group.options"
              :key="option.name"
              class="spec-chip"
              :class="{
                'spec-chip--active': selection[groupIndex] === option.name,
                'spec-chip--disabled': option.soldOut,
              }"
              :disabled="option.soldOut"
              :aria-pressed="selection[groupIndex] === option.name"
              @click="chooseOption(groupIndex, option.name)"
            >
              <text class="spec-chip__name">{{ option.name }}{{ option.soldOut ? ' · 售罄' : '' }}</text>
              <text v-if="option.priceDeltaCents && !option.soldOut" class="spec-chip__delta">
                {{ formatSpecDelta(option.priceDeltaCents) }}
              </text>
            </button>
          </view>
        </view>
      </view>

      <view class="config-foot">
        <view class="qty-stepper" role="group" :aria-label="`${product.name}份数`">
          <button
            class="qty-stepper__btn pressable"
            :disabled="quantity <= 1"
            aria-label="减少份数"
            @click="changeQuantity(-1)"
          >
            <text class="qty-stepper__minus" />
          </button>
          <text class="qty-stepper__value" aria-live="polite">{{ quantity }}</text>
          <button
            class="qty-stepper__btn pressable"
            :disabled="quantity >= 20"
            aria-label="增加份数"
            @click="changeQuantity(1)"
          >
            <text class="qty-stepper__plus" />
          </button>
        </view>
        <button
          class="config-submit primary-button pressable"
          :disabled="hasMissingRequired"
          @click="confirmAdd"
        >
          {{ hasMissingRequired ? '请选择必选规格' : `加入购物袋 · ${formatPrice(totalCents)}` }}
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.config-layer {
  position: fixed;
  inset: 0;
  z-index: 140;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--scrim);
  animation: fade-in 0.18s ease both;
}

.config-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: 86vh;
  max-height: 86dvh;
  overflow: hidden;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 28px 28px 0 0;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 -18px 60px rgba(8, 22, 16, 0.24);
  animation: sheet-up 0.26s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.config-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 22px 20px 12px 22px;
}

.config-head__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.config-head__kicker {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 9px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0.14em;
}

.config-head__title {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: -0.02em;
}

.config-close {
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

.config-close__icon {
  width: 17px;
  height: 17px;
}

.config-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 22px 12px;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.config-desc {
  display: block;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.config-price-line {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 9px;
}

.config-price {
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.03em;
}

.config-price__hint {
  color: var(--muted-light);
  font-size: 10px;
  line-height: 1.4;
}

.config-no-spec {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  padding: 12px 13px;
  border-radius: 13px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 12px;
  line-height: 1.4;
}

.config-required-warning {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-size: 11.5px;
  line-height: 1.5;
}

.config-no-spec__icon {
  width: 15px;
  height: 15px;
}

.spec-group {
  margin-top: 19px;
}

.spec-group__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 9px;
}

.spec-group__name {
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.4;
}

.spec-group__rule {
  color: var(--muted-light);
  font-size: 9.5px;
  line-height: 1.4;
  white-space: nowrap;
}

.spec-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.spec-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-raised);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.spec-chip--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  color: var(--forest-text);
  font-weight: 700;
  box-shadow: inset 0 0 0 0.5px var(--forest);
}

.spec-chip__delta {
  font-family: var(--font-display);
  font-size: 10.5px;
  font-weight: 700;
}

.spec-chip--disabled {
  opacity: 0.42;
}

.config-foot {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  padding: 12px 20px calc(16px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.qty-stepper {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-raised);
}

.qty-stepper__btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 35px;
  height: 35px;
  border-radius: 50%;
  color: var(--ink);
}

.qty-stepper__btn[disabled] {
  opacity: 0.32;
}

.qty-stepper__minus,
.qty-stepper__plus {
  position: relative;
  display: block;
  width: 12px;
  height: 1.5px;
  border-radius: 2px;
  background: currentColor;
}

.qty-stepper__plus::after {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 1.5px;
  height: 12px;
  border-radius: 2px;
  background: currentColor;
  content: "";
  transform: translate(-50%, -50%);
}

.qty-stepper__value {
  min-width: 22px;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  text-align: center;
}

.config-submit {
  flex: 1;
  min-width: 0;
  padding: 0 10px;
  font-size: 13px;
  white-space: nowrap;
}

.config-submit[disabled] {
  cursor: not-allowed;
  opacity: 0.46;
  box-shadow: none;
}
</style>

<style scoped>
/* Apple-inspired configuration sheet */
.config-layer { background: var(--scrim); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.config-panel { max-width: 480px; max-height: 88dvh; border: 1px solid var(--line); border-bottom: 0; border-radius: 28px 28px 0 0; background: var(--surface); box-shadow: 0 -14px 50px rgba(0,0,0,0.24); }
.config-head { padding: 23px 20px 12px; align-items: center; }
.config-head__kicker { color: var(--muted); font-family: var(--font-sans); font-size: 9px; font-weight: 600; letter-spacing: 0.1em; }
.config-head__title { color: var(--ink); font-family: var(--font-sans); font-size: 25px; font-weight: 700; line-height: 1.25; letter-spacing: -0.03em; }
.config-close { width: 34px; height: 34px; background: var(--bg-deep); border: 0; }
.config-close__icon { width: 14px; height: 14px; }
.config-body { padding: 0 20px 16px; }
.config-desc { color: var(--muted); font-size: 12px; line-height: 1.65; }
.config-price-line { margin-top: 9px; gap: 7px; align-items: baseline; }
.config-price { color: var(--ink); font-family: var(--font-sans); font-size: 26px; font-weight: 700; letter-spacing: -0.03em; }
.config-price__hint { color: var(--muted); font-size: 10px; font-weight: 450; }
.config-no-spec { border: 0; border-radius: 13px; background: var(--forest-soft); color: var(--forest-text); padding: 10px 12px; font-size: 11.5px; font-weight: 550; }
.spec-group { margin-top: 18px; }
.spec-group__head { margin-bottom: 8px; align-items: baseline; }
.spec-group__name { color: var(--ink); font-size: 14px; font-weight: 650; }
.spec-group__rule { color: var(--muted); font-size: 10px; font-weight: 450; }
.spec-options { display: flex; flex-wrap: wrap; gap: 8px; }
.spec-chip { display: inline-flex; align-items: baseline; gap: 4px; min-height: 38px; padding: 8px 13px; border: 1px solid var(--line); border-radius: 11px; background: var(--surface); color: var(--ink-soft); font-size: 12px; font-weight: 550; }
.spec-chip--active { border-color: var(--forest); background: var(--forest-soft); color: var(--forest-text); box-shadow: none; }
.spec-chip__delta { color: var(--muted); font-size: 10px; font-weight: 500; }
.spec-chip--active .spec-chip__delta { color: var(--forest-text); }
.spec-chip--disabled { opacity: 0.42; }
.config-foot { padding: 11px 18px calc(12px + var(--safe-bottom)); border-top: 1px solid var(--line); background: var(--surface); gap: 10px; }
.qty-stepper { flex: none; border: 1px solid var(--line); border-radius: 999px; background: var(--bg-deep); padding: 2px; gap: 1px; }
.qty-stepper__btn { width: 32px; height: 32px; border-radius: 50%; background: var(--surface); color: var(--ink); }
.qty-stepper__btn[disabled] { color: var(--muted-light); background: transparent; }
.qty-stepper__plus, .qty-stepper__minus { background: currentColor; }
.qty-stepper__value { min-width: 24px; font-family: var(--font-sans); font-size: 13px; font-weight: 650; color: var(--ink); }
.config-submit { flex: 1; height: 46px; border-radius: 999px; background: var(--forest); color: #fff; font-size: 13px; font-weight: 650; box-shadow: none; }
.config-submit[disabled] { background: var(--bg-deep); color: var(--muted); }
</style>
