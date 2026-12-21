<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { storeToRefs } from 'pinia'
import CartDrawer from '@/components/CartDrawer.vue'
import NavigationSheet from '@/components/NavigationSheet.vue'
import OrderCheckout from '@/components/OrderCheckout.vue'
import PickupSuccess from '@/components/PickupSuccess.vue'
import ProductConfigurator from '@/components/ProductConfigurator.vue'
import { shops } from '@/mock'
import { useCampusStore } from '@/stores/campus'
import { useCartStore } from '@/stores/cart'
import { useNavigationStore } from '@/stores/navigation'
import type { Product } from '@/types/domain'
import { hideToast, showToast } from '@/utils/feedback'
import { formatCount, formatPrice, formatRating } from '@/utils/format'

interface ScrollEventLike {
  detail?: { scrollTop?: number; scrollHeight?: number }
}

interface RectLike {
  top?: number
  bottom?: number
  height?: number
}

const campus = useCampusStore()
const cart = useCartStore()
const navigation = useNavigationStore()
const { receipt } = storeToRefs(cart)

const shopId = ref('')
const missingShop = ref(false)
const activeSection = ref(0)
const categoryScrollIntoView = ref('')
const productScrollIntoView = ref('')
const instance = getCurrentInstance()

let scrollTimer: ReturnType<typeof setTimeout> | null = null
let programmaticUntil = 0
let latestProductScrollTop = 0
let latestProductScrollHeight = 0

const shop = computed(() => campus.campusShops.find((item) => item.id === shopId.value) ?? null)

const sections = computed(() => {
  if (!shop.value) return []
  const list: { id: string; index: number; name: string; items: Product[] }[] = []
  for (const product of shop.value.products) {
    let section = list.find((item) => item.name === product.section)
    if (!section) {
      section = { id: `section-${list.length}`, index: list.length, name: product.section, items: [] }
      list.push(section)
    }
    section.items.push(product)
  }
  return list
})

const configuringProduct = computed(() => {
  if (!shop.value || !cart.configuringProductId) return null
  return shop.value.products.find((product) => product.id === cart.configuringProductId) ?? null
})

const review = computed(() => shop.value?.featuredReview)

function specHint(product: Product): string {
  if (!product.specGroups.length) return '标准份'
  return `${product.specGroups.map((group) => group.name).join(' / ')}可选`
}

function selectSection(index: number, shouldScroll = true): void {
  if (!sections.value[index]) return
  activeSection.value = index
  categoryScrollIntoView.value = ''
  nextTick(() => {
    categoryScrollIntoView.value = `cat-${index}`
  })
  if (!shouldScroll) return
  programmaticUntil = Date.now() + 520
  productScrollIntoView.value = ''
  nextTick(() => {
    setTimeout(() => {
      productScrollIntoView.value = `section-${index}`
    }, 20)
  })
}

function syncSectionFromScroll(): void {
  const query = uni.createSelectorQuery().in(instance?.proxy)
  query.select('.product-scroll').boundingClientRect()
  query.selectAll('.product-section').boundingClientRect()
  query.exec((result: unknown[]) => {
    const pane = result[0] as RectLike | null
    const blocks = result[1] as RectLike[] | null
    if (!pane || !blocks?.length || typeof pane.top !== 'number') return
    const threshold = pane.top + 24
    let next = 0
    for (let index = 0; index < blocks.length; index += 1) {
      const top = blocks[index].top
      if (typeof top === 'number' && top <= threshold) next = index
    }
    const atBottom =
      latestProductScrollHeight > 0 &&
      typeof pane.height === 'number' &&
      latestProductScrollTop + pane.height >= latestProductScrollHeight - 8
    if (atBottom) next = blocks.length - 1
    if (next !== activeSection.value) selectSection(next, false)
  })
}

function handleProductScroll(event: ScrollEventLike): void {
  const detail = event?.detail
  if (detail) {
    if (typeof detail.scrollTop === 'number') latestProductScrollTop = detail.scrollTop
    if (typeof detail.scrollHeight === 'number') latestProductScrollHeight = detail.scrollHeight
  }
  if (Date.now() < programmaticUntil || scrollTimer) return
  scrollTimer = setTimeout(() => {
    scrollTimer = null
    if (Date.now() >= programmaticUntil) syncSectionFromScroll()
  }, 40)
}

function chooseProduct(product: Product): void {
  hideToast()
  selectSection(sections.value.findIndex((section) => section.name === product.section), false)
  cart.openConfigure(product.id)
}

function openCart(): void {
  if (!cart.count) {
    showToast('先挑一份喜欢的，点「+」加入购物袋')
    return
  }
  cart.openDrawer()
}

function goBack(): void {
  hideToast()
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack({ delta: 1 })
  } else {
    uni.reLaunch({ url: '/pages/index/index' })
  }
}

function handleContinue(): void {
  cart.dismissReceipt()
  uni.reLaunch({ url: '/pages/index/index' })
}

function handleStay(): void {
  cart.dismissReceipt()
}

function handleNavigation(): void {
  if (!shop.value) return
  hideToast()
  navigation.openForShop(shop.value)
}

onLoad((query) => {
  const rawId = query && typeof query.id === 'string' ? query.id : ''
  let targetId = ''
  try {
    targetId = decodeURIComponent(rawId)
  } catch {
    targetId = rawId
  }
  const target = shops.find((item) => item.id === targetId)
  if (!target) {
    missingShop.value = true
    return
  }
  if (campus.campusId !== target.campusId) campus.setCampus(target.campusId)
  shopId.value = target.id
  cart.bindShop(target.id)
  activeSection.value = 0
})

onUnload(() => {
  if (scrollTimer) clearTimeout(scrollTimer)
  scrollTimer = null
  navigation.close()
  cart.leavePage()
})
</script>

<template>
  <view class="shop-page">
    <view v-if="shop" class="shop-canvas">
      <view class="shop-topbar">
        <button class="shop-back pressable" aria-label="返回上一页" @click="goBack">
          <text class="shop-back__arrow">‹</text>
        </button>
        <view class="shop-topbar__copy">
          <text class="shop-topbar__title">{{ shop.name }}</text>
          <text class="shop-topbar__sub">{{ shop.areaName }}</text>
        </view>
        <button class="nav-trigger pressable" aria-label="查看店铺位置与校园导航" @click="handleNavigation">
          <view class="nav-trigger__pin" aria-hidden="true" />
          <text>导航</text>
          <text class="nav-trigger__arrow">›</text>
        </button>
      </view>

      <view class="shop-overview">
        <view class="shop-overview__row">
          <view class="shop-meta">
            <view class="shop-meta__state"><view class="shop-meta__dot" /><text>营业中 · 校园好店</text></view>
            <view class="shop-meta__line">
              <text class="shop-meta__rating">★ {{ formatRating(shop.rating) }}</text>
              <text>月售 {{ formatCount(shop.monthlySales) }}</text>
              <text>人均 {{ formatPrice(shop.averageSpendCents) }}</text>
            </view>
          </view>
          <view class="shop-route">
            <text class="shop-route__main">{{ shop.walkMinutes }} 分钟</text>
            <text class="shop-route__sub">步行 · {{ shop.distanceText }}</text>
          </view>
        </view>

        <view class="shop-hero">
          <image class="shop-hero__img" :src="shop.coverImage" mode="aspectFill" :alt="shop.coverAlt" />
          <view class="shop-offer">
            <text class="shop-offer__tag">交大专属</text>
            <text class="shop-offer__text">{{ shop.discount.label }}</text>
          </view>
        </view>
      </view>

      <view class="menu-workspace">
        <scroll-view
          scroll-y
          class="category-scroll"
          :scroll-into-view="categoryScrollIntoView"
          :scroll-with-animation="true"
          :show-scrollbar="false"
        >
          <view class="category-list">
            <button
              v-for="section in sections"
              :id="`cat-${section.index}`"
              :key="section.id"
              class="category-tab pressable"
              :class="{ 'category-tab--active': activeSection === section.index }"
              :aria-pressed="activeSection === section.index"
              @click="selectSection(section.index)"
            >
              <view class="category-tab__bar" aria-hidden="true" />
              <text class="category-tab__name">{{ section.name }}</text>
              <text class="category-tab__count">{{ section.items.length }} 款</text>
            </button>
          </view>
        </scroll-view>

        <scroll-view
          scroll-y
          class="product-scroll"
          :scroll-into-view="productScrollIntoView"
          :scroll-with-animation="true"
          :show-scrollbar="false"
          @scroll="handleProductScroll"
        >
          <view class="menu-intro">
            <view>
              <text class="menu-intro__eyebrow">MENU</text>
              <text class="menu-intro__title">菜单</text>
            </view>
            <text class="menu-intro__count">{{ shop.products.length }} 款可选</text>
          </view>

          <view v-for="section in sections" :id="section.id" :key="section.id" class="product-section">
            <view class="product-section__head">
              <text class="product-section__name">{{ section.name }}</text>
              <text class="product-section__rule">{{ section.items.length }} 款</text>
            </view>

            <view v-for="product in section.items" :key="product.id" class="product-row">
              <view class="product-row__copy">
                <view class="product-row__name-line">
                  <text class="product-row__name">{{ product.name }}</text>
                  <text v-if="product.badge" class="product-row__badge">{{ product.badge }}</text>
                </view>
                <text class="product-row__desc">{{ product.description }}</text>
                <text class="product-row__hint">{{ specHint(product) }}</text>
                <view class="product-row__prices">
                  <text class="product-row__price">{{ formatPrice(product.priceCents) }}</text>
                  <text v-if="product.originalPriceCents" class="product-row__original">{{ formatPrice(product.originalPriceCents) }}</text>
                </view>
              </view>
              <view class="product-row__side">
                <view class="product-row__thumb">
                  <image class="product-row__img" :src="shop.coverImage" mode="aspectFill" :alt="product.name" />
                </view>
                <button
                  class="product-add pressable"
                  aria-label="选择规格并加入购物袋"
                  @click="chooseProduct(product)"
                >
                  <text class="product-add__sign">+</text>
                </button>
                <text v-if="cart.quantityOfProduct(product.id) > 0" class="product-add__count">
                  {{ cart.quantityOfProduct(product.id) }}
                </text>
              </view>
            </view>
          </view>

          <view v-if="review" class="menu-review">
            <text class="menu-review__eyebrow">同学怎么说</text>
            <view class="menu-review__stars"><text>★ {{ formatRating(review.rating) }}</text><text>{{ review.author }} · {{ review.identity }}</text></view>
            <text class="menu-review__content">“{{ review.content }}”</text>
          </view>

          <view class="menu-end"><text>已经到底了 · 选好就加购</text></view>
        </scroll-view>
      </view>

      <view class="cart-dock">
        <view
          class="cart-bar"
          :class="{ 'cart-bar--filled': cart.count > 0 }"
          :role="cart.count ? 'button' : undefined"
          :tabindex="cart.count ? 0 : undefined"
          :aria-label="cart.count ? `购物袋，已选${cart.count}件，点击查看明细` : '购物袋还是空的'"
          @click="openCart"
          @keydown.enter.prevent="openCart"
          @keydown.space.prevent="openCart"
        >
          <view class="cart-bar__icon-wrap">
            <text class="cart-bar__icon">袋</text>
            <view v-if="cart.count" class="cart-bar__badge">{{ cart.count }}</view>
          </view>
          <view class="cart-bar__copy">
            <template v-if="cart.count">
              <text class="cart-bar__price">{{ formatPrice(cart.subtotalCents) }}</text>
              <text class="cart-bar__sub">已选 {{ cart.count }} 件 · 点击查看明细</text>
            </template>
            <template v-else>
              <text class="cart-bar__empty-title">购物袋还是空的</text>
              <text class="cart-bar__sub">挑一份想吃的，点「+」加入购物袋</text>
            </template>
          </view>
          <button
            v-if="cart.count"
            class="cart-bar__cta pressable"
            aria-label="去结算"
            @click.stop="cart.openCheckout()"
          >
            <text>去结算</text>
            <text class="cart-bar__cta-arrow">→</text>
          </button>
          <text v-else class="cart-bar__hint">模拟点单</text>
        </view>
      </view>

      <ProductConfigurator
        v-if="configuringProduct"
        :product="configuringProduct"
        @close="cart.closeConfigure()"
        @add="cart.addConfigured(configuringProduct, $event)"
      />
      <CartDrawer v-if="cart.drawerOpen && cart.count > 0" :shop="shop" />
      <OrderCheckout v-if="cart.checkoutOpen" :shop="shop" />
      <PickupSuccess v-if="receipt" :order="receipt" @close="handleStay" @continue="handleContinue" />
      <NavigationSheet />
    </view>

    <view v-else-if="missingShop" class="shop-missing">
      <view class="shop-missing__mark">?</view>
      <text class="shop-missing__title">没有找到这家店</text>
      <text class="shop-missing__desc">它可能已经打烊，或只是一个走错的演示链接。</text>
      <button class="shop-missing__btn primary-button pressable" @click="goBack">返回首页看看</button>
    </view>
  </view>
</template>

<style scoped>
.shop-page {
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: var(--bg);
  color: var(--ink);
}

.shop-canvas {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  background: var(--bg);
}

.shop-topbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  padding: calc(var(--status-bar-height, 0px) + 10px) 16px 8px;
}

.shop-back {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-soft);
}

.shop-back__arrow {
  color: var(--ink);
  font-size: 29px;
  font-weight: 350;
  line-height: 1;
  margin-top: -3px;
}

.shop-topbar__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.shop-topbar__title {
  overflow: hidden;
  color: var(--ink);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shop-topbar__sub {
  overflow: hidden;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-trigger {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--forest-text);
  font-size: 11.5px;
  font-weight: 650;
}

.nav-trigger__pin {
  position: relative;
  width: 9px;
  height: 9px;
  border: 2px solid currentColor;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg) scale(0.9);
}

.nav-trigger__arrow {
  margin-top: -2px;
  color: var(--muted);
  font-size: 16px;
  line-height: 1;
}

.shop-overview {
  flex: none;
  padding: 5px 16px 0;
}

.shop-overview__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 2px 10px;
}

.shop-meta {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.shop-meta__state {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--forest-text);
  font-size: 10.5px;
  font-weight: 650;
  line-height: 1.3;
}

.shop-meta__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--forest);
}

.shop-meta__line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 9px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.4;
}

.shop-meta__rating {
  color: var(--ink);
  font-weight: 650;
}

.shop-route {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
}

.shop-route__main {
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.35;
}

.shop-route__sub {
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.4;
}

.shop-hero {
  position: relative;
  overflow: hidden;
  height: 152px;
  border-radius: 22px;
  background: var(--bg-deep);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.09);
}

.shop-hero__img {
  width: 100%;
  height: 100%;
  display: block;
}

.shop-offer {
  position: absolute;
  left: 12px;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px 5px 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  background: rgba(18, 18, 22, 0.72);
  color: #fff;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.shop-offer__tag {
  padding: 2px 7px;
  border-radius: 999px;
  background: #fff;
  color: #151518;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.4;
}

.shop-offer__text {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.4;
}

.menu-workspace {
  display: flex;
  flex: 1;
  min-height: 0;
  margin-top: 10px;
  overflow: hidden;
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.category-scroll {
  flex: none;
  width: 82px;
  height: 100%;
  background: var(--bg-deep);
}

.category-list {
  padding: 10px 0 20px;
}

.category-tab {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
  width: 100%;
  min-height: 62px;
  padding: 8px 8px 8px 13px;
  border-radius: 0;
  background: transparent;
  color: var(--muted);
  text-align: left;
}

.category-tab__bar {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 0;
  border-radius: 0 3px 3px 0;
  background: var(--forest);
  transform: translateY(-50%);
  transition: height 0.22s ease;
}

.category-tab__name {
  font-size: 12px;
  font-weight: 550;
  line-height: 1.35;
}

.category-tab__count {
  font-size: 9px;
  font-weight: 450;
  line-height: 1.35;
  opacity: 0.8;
}

.category-tab--active {
  background: var(--surface);
  color: var(--ink);
}

.category-tab--active .category-tab__name {
  font-weight: 700;
}

.category-tab--active .category-tab__bar {
  height: 22px;
}

.product-scroll {
  flex: 1;
  height: 100%;
  min-width: 0;
  padding: 0 14px;
  box-sizing: border-box;
}

.menu-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 2px 8px;
}

.menu-intro__eyebrow {
  display: block;
  color: var(--muted);
  font-size: 8px;
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: 0.12em;
}

.menu-intro__title {
  display: block;
  margin-top: 1px;
  color: var(--ink);
  font-size: 21px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.025em;
}

.menu-intro__count {
  padding-bottom: 2px;
  color: var(--muted);
  font-size: 10px;
}

.product-section {
  padding-top: 5px;
}

.product-section__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 2px 5px;
}

.product-section__name {
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
}

.product-section__rule {
  color: var(--muted-light);
  font-size: 9.5px;
}

.product-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 2px;
  border-bottom: 1px solid var(--line);
}

.product-row__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.product-row__name-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.product-row__name {
  color: var(--ink);
  font-size: 14px;
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: -0.01em;
}

.product-row__badge {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 8px;
  font-weight: 600;
  line-height: 1.45;
}

.product-row__desc {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 2px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.55;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-row__hint {
  margin-top: 3px;
  color: var(--muted-light);
  font-size: 9px;
  line-height: 1.45;
}

.product-row__prices {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-top: 6px;
}

.product-row__price {
  color: var(--ink);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.product-row__original {
  color: var(--muted-light);
  font-size: 10px;
  text-decoration: line-through;
}

.product-row__side {
  position: relative;
  flex: none;
  width: 72px;
  height: 76px;
  margin-top: 1px;
}

.product-row__thumb {
  overflow: hidden;
  width: 72px;
  height: 72px;
  border-radius: 15px;
  background: var(--bg-deep);
}

.product-row__img {
  display: block;
  width: 100%;
  height: 100%;
}

.product-add {
  position: absolute;
  right: -2px;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  border-radius: 50%;
  background: var(--forest);
  color: #fff;
  box-shadow: 0 3px 9px rgba(0, 0, 0, 0.2);
}

.product-add__sign {
  font-size: 21px;
  font-weight: 350;
  line-height: 1;
  margin-top: -2px;
}

.product-add__count {
  position: absolute;
  top: -3px;
  right: -3px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border: 1.5px solid var(--surface);
  border-radius: 999px;
  background: var(--accent);
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  box-sizing: border-box;
}

.menu-review {
  margin: 14px 0 2px;
  padding: 12px;
  border-radius: 16px;
  background: var(--bg-deep);
}

.menu-review__eyebrow {
  display: block;
  color: var(--muted);
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.04em;
}

.menu-review__stars {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 5px;
  color: var(--ink-soft);
  font-size: 10px;
  font-weight: 550;
}

.menu-review__stars text:first-child { color: #c28b2d; }
.menu-review__stars text:last-child { color: var(--muted); font-weight: 450; }

.menu-review__content {
  display: block;
  margin-top: 5px;
  color: var(--ink);
  font-size: 12px;
  line-height: 1.65;
}

.menu-end {
  padding: 20px 0 110px;
  color: var(--muted-light);
  font-size: 9.5px;
  text-align: center;
}

.cart-dock {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  padding: 10px 14px calc(10px + var(--safe-bottom));
  pointer-events: none;
}

.cart-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 8px 9px 8px 11px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--glass-bg, var(--surface));
  color: var(--ink);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  pointer-events: auto;
  box-sizing: border-box;
}

.cart-bar__icon-wrap {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--bg-deep);
  color: var(--muted);
}

.cart-bar--filled .cart-bar__icon-wrap {
  background: var(--forest);
  color: #fff;
}

.cart-bar__icon {
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
}

.cart-bar__badge {
  position: absolute;
  top: -3px;
  right: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border: 1.5px solid var(--surface);
  border-radius: 999px;
  background: var(--accent);
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  box-sizing: border-box;
}

.cart-bar__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.cart-bar__price {
  color: var(--ink);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}

.cart-bar__empty-title {
  color: var(--ink);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
}

.cart-bar__sub {
  overflow: hidden;
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-bar__cta {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--forest);
  color: #fff;
  font-size: 12.5px;
  font-weight: 650;
}

.cart-bar__cta-arrow { font-size: 14px; font-weight: 400; }

.cart-bar__hint {
  flex: none;
  padding-right: 4px;
  color: var(--muted);
  font-size: 9px;
  font-weight: 550;
}

.shop-missing {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  padding: 32px;
  text-align: center;
}

.shop-missing__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 27px;
  font-weight: 650;
}

.shop-missing__title { margin-top: 15px; color: var(--ink); font-size: 20px; font-weight: 700; }
.shop-missing__desc { margin-top: 6px; color: var(--muted); font-size: 12px; line-height: 1.7; }
.shop-missing__btn { margin-top: 20px; padding: 0 22px; height: 42px; border-radius: 999px; background: var(--forest); color: #fff; font-size: 13px; font-weight: 600; }

@media (max-width: 350px) {
  .shop-topbar { padding-left: 12px; padding-right: 12px; gap: 7px; }
  .shop-overview { padding-left: 12px; padding-right: 12px; }
  .shop-hero { height: 132px; }
  .shop-hero__img { height: 100%; }
  .category-scroll { width: 76px; }
  .category-tab { padding-left: 10px; }
  .product-scroll { padding: 0 10px; }
  .product-row__side { width: 63px; height: 71px; }
  .product-row__thumb { width: 63px; height: 63px; border-radius: 13px; }
  .product-row__name { font-size: 13px; }
  .nav-trigger { padding: 0 8px; }
  .shop-meta__line { gap: 4px 6px; font-size: 9.5px; }
}
</style>
