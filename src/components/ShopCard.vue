<script setup lang="ts">
import { computed } from 'vue'
import type { ShopWithDistance } from '@/types/domain'
import { formatCount, formatRating, formatYuan } from '@/utils/format'

const props = defineProps<{
  shop: ShopWithDistance
  imageHeight: number
}>()

const emit = defineEmits<{
  select: [shopId: string]
}>()

const highlightDish = computed(() => {
  const products = props.shop.products
  return products.find((product) => product.badge) ?? products[0]
})
</script>

<template>
  <button
    class="shop-card pressable"
    hover-class="shop-card--pressed"
    :aria-label="`${shop.name}，评分 ${formatRating(shop.rating)}，${shop.discount.shortLabel}，${shop.distanceText}，查看点单`"
    @click="emit('select', shop.id)"
  >
    <view class="shop-card__cover" :style="{ height: `${imageHeight}px` }">
      <image class="shop-card__img" :src="shop.coverImage" mode="aspectFill" :alt="shop.coverAlt" />
      <view class="shop-card__badge">
        <text class="shop-card__badge-text">{{ shop.discount.shortLabel }}</text>
      </view>
    </view>

    <view class="shop-card__body">
      <text class="shop-card__name">{{ shop.name }}</text>

      <view class="shop-card__meta">
        <image class="shop-card__star" src="/static/icons/star.png" mode="aspectFit" />
        <text class="shop-card__rating">{{ formatRating(shop.rating) }}</text>
        <text class="shop-card__meta-sep">·</text>
        <text class="shop-card__sales">月售 {{ formatCount(shop.monthlySales) }}</text>
      </view>

      <text v-if="highlightDish" class="shop-card__dish">{{ highlightDish.name }}</text>

      <view class="shop-card__footer">
        <view class="shop-card__price">
          <text class="shop-card__currency">¥</text>
          <text class="shop-card__amount">{{ formatYuan(shop.priceFromCents) }}</text>
          <text class="shop-card__suffix">起</text>
        </view>
        <view class="shop-card__distance">
          <image class="shop-card__pin" src="/static/icons/pin-gold.png" mode="aspectFit" />
          <text class="shop-card__distance-text">{{ shop.distanceText }}</text>
        </view>
      </view>
    </view>
  </button>
</template>

<style scoped>
.shop-card {
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
  text-align: left;
  vertical-align: top;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.shop-card--pressed {
  transform: scale(0.985);
}

.shop-card__cover {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--forest-soft);
}

.shop-card__img {
  display: block;
  width: 100%;
  height: 100%;
}

.shop-card__badge {
  position: absolute;
  top: 9px;
  left: 9px;
  display: flex;
  align-items: center;
  max-width: calc(100% - 18px);
  padding: 4px 9px;
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 999px;
  background: rgba(24, 24, 28, 0.64);
  backdrop-filter: blur(12px) saturate(1.25);
  -webkit-backdrop-filter: blur(12px) saturate(1.25);
}

.shop-card__badge-text {
  overflow: hidden;
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shop-card__body {
  padding: 11px 12px 13px;
}

.shop-card__name {
  display: -webkit-box;
  overflow: hidden;
  color: var(--ink);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.shop-card__meta {
  display: flex;
  align-items: center;
  gap: 3px;
  min-height: 20px;
  margin-top: 4px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.5;
  white-space: nowrap;
}

.shop-card__star {
  flex: none;
  width: 12px;
  height: 12px;
}

.shop-card__rating {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.shop-card__meta-sep {
  margin: 0 1px;
  color: var(--muted-light);
}

.shop-card__sales {
  overflow: hidden;
  text-overflow: ellipsis;
}

.shop-card__dish {
  display: block;
  overflow: hidden;
  margin-top: 6px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shop-card__footer {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  margin-top: 9px;
}

.shop-card__price {
  display: flex;
  flex: none;
  align-items: baseline;
  color: var(--ink);
}

.shop-card__currency {
  margin-right: 1px;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.shop-card__amount {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.035em;
}

.shop-card__suffix {
  margin-left: 2px;
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 400;
  line-height: 1.3;
}

.shop-card__distance {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  min-width: 0;
  color: var(--muted);
}

.shop-card__pin {
  flex: none;
  width: 10px;
  height: 10px;
}

.shop-card__distance-text {
  overflow: hidden;
  font-size: 10.5px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) {
  .shop-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-lift);
  }
}
</style>
