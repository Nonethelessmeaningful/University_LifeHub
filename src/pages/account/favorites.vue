<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { reviews } from '@/mock'
import { useCampusStore } from '@/stores/campus'
import { useEngagementStore } from '@/stores/engagement'
import type { ShopWithDistance } from '@/types/domain'
import { showToast } from '@/utils/feedback'
import { formatPrice, formatRating } from '@/utils/format'

type TabKey = 'shops' | 'likes'
const campus = useCampusStore()
const engagement = useEngagementStore()
const tab = ref<TabKey>('shops')

onLoad((query) => {
  if (query?.tab === 'likes') tab.value = 'likes'
})
onShow(() => {
  // 让收藏店铺的距离随当前出发点刷新。
})

const favoriteShops = computed<ShopWithDistance[]>(() =>
  engagement.favoriteShopIds
    .map((id) => campus.getShopWithDistance(id))
    .filter((shop): shop is ShopWithDistance => Boolean(shop)),
)

const likedReviews = computed(() =>
  reviews
    .filter((review) => engagement.isReviewLiked(review.id))
    .map((review) => ({ ...review, shopName: campus.getShopWithDistance(review.shopId)?.name ?? '校园好店' })),
)

function openShop(shopId: string): void {
  uni.navigateTo({ url: `/pages/shop/detail?id=${encodeURIComponent(shopId)}` })
}

function removeFavorite(shopId: string): void {
  engagement.toggleFavorite(shopId)
  showToast('已取消收藏')
}

function unlikeReview(reviewId: string): void {
  engagement.toggleReviewLike(reviewId)
  showToast('已取消点赞')
}

function goExplore(): void {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="收藏与点赞" eyebrow="SAVED FOR LATER" />
    <view class="account-content">
      <view class="page-intro">
        <text class="page-title">把喜欢的，留在这里。</text>
        <text class="page-desc">收藏的校园好店、点赞过的同学评价，随时回来看看。</text>
      </view>

      <view class="segment" role="tablist" aria-label="收藏与点赞">
        <button
          class="segment__item"
          :class="{ 'segment__item--active': tab === 'shops' }"
          :aria-selected="tab === 'shops'"
          @click="tab = 'shops'"
        >
          收藏好店 <text class="segment__count">{{ favoriteShops.length }}</text>
        </button>
        <button
          class="segment__item"
          :class="{ 'segment__item--active': tab === 'likes' }"
          :aria-selected="tab === 'likes'"
          @click="tab = 'likes'"
        >
          点赞的评价 <text class="segment__count">{{ likedReviews.length }}</text>
        </button>
      </view>

      <view v-if="tab === 'shops'">
        <view v-if="favoriteShops.length" class="saved-list">
          <view
            v-for="shop in favoriteShops"
            :key="shop.id"
            class="saved-shop"
            role="button"
            tabindex="0"
            :aria-label="`查看 ${shop.name}`"
            @click="openShop(shop.id)"
          >
            <image class="saved-shop__image" :src="shop.coverImage" mode="aspectFill" :alt="shop.coverAlt" />
            <view class="saved-shop__copy">
              <text class="saved-shop__name">{{ shop.name }}</text>
              <view class="saved-shop__meta">
                <text class="saved-shop__rating">★ {{ formatRating(shop.rating) }}</text>
                <text>· {{ shop.areaName.replace('闵行校区-', '').replace('徐汇校区-', '') }}</text>
                <text class="saved-shop__distance">· {{ shop.distanceText }}</text>
              </view>
              <view class="saved-shop__bottom">
                <text class="saved-shop__price">{{ formatPrice(shop.priceFromCents) }} <text class="saved-shop__unit">起</text></text>
              </view>
            </view>
            <button class="favorite-btn pressable" aria-label="取消收藏" @click.stop="removeFavorite(shop.id)">
              <text class="favorite-btn__heart">♥</text>
            </button>
            <button class="saved-shop__go pressable" @click.stop="openShop(shop.id)">去点单</button>
          </view>
        </view>
        <view v-else class="empty-block">
          <view class="empty-block__mark">藏</view>
          <text class="empty-block__title">还没有收藏的店铺</text>
          <text class="empty-block__desc">在店铺详情点一下爱心，把喜欢的校园好店留在这里。</text>
          <button class="empty-block__btn primary-button pressable" @click="goExplore">去逛逛</button>
        </view>
      </view>

      <view v-else>
        <view v-if="likedReviews.length" class="liked-list">
          <view
            v-for="review in likedReviews"
            :key="review.id"
            class="liked-review"
            role="button"
            tabindex="0"
            :aria-label="`查看 ${review.shopName} 的评价`"
            @click="openShop(review.shopId)"
          >
            <view class="liked-review__head">
              <view class="liked-review__avatar">{{ review.avatarInitial }}</view>
              <view class="liked-review__who">
                <text class="liked-review__author">{{ review.author }} <text class="liked-review__shop">评价了 {{ review.shopName }}</text></text>
                <text class="liked-review__identity">{{ review.identity }} · {{ review.createdAt }}</text>
              </view>
              <text class="liked-review__score">★ {{ formatRating(review.rating) }}</text>
            </view>
            <text class="liked-review__content">{{ review.content }}</text>
            <view class="liked-review__foot">
              <view class="liked-review__tags">
                <text v-for="tag in review.tags" :key="tag">#{{ tag }}</text>
              </view>
              <button class="unlike-btn pressable" aria-label="取消点赞" @click.stop="unlikeReview(review.id)">♥ 已赞 {{ review.likes + 1 }}</button>
            </view>
          </view>
        </view>
        <view v-else class="empty-block">
          <view class="empty-block__mark">赞</view>
          <text class="empty-block__title">还没有点赞的评价</text>
          <text class="empty-block__desc">在店铺详情里点“有用”，你认可的同学评价会出现在这里。</text>
          <button class="empty-block__btn primary-button pressable" @click="goExplore">去逛逛</button>
        </view>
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
  padding: 8px 20px 48px;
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
  margin-bottom: 20px;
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

.saved-list,
.liked-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.saved-shop {
  position: relative;
  display: flex;
  align-items: stretch;
  padding: 11px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.saved-shop__image {
  flex: none;
  width: 88px;
  height: 88px;
  border-radius: 13px;
  background: var(--bg-deep);
}

.saved-shop__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 1px 31px 1px 12px;
}

.saved-shop__name {
  overflow: hidden;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.saved-shop__meta {
  display: flex;
  gap: 4px;
  margin-top: 3px;
  overflow: hidden;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
  white-space: nowrap;
}

.saved-shop__rating {
  color: var(--ink-soft);
  font-weight: 600;
}

.saved-shop__bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
}

.saved-shop__price {
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.saved-shop__unit {
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 400;
}

.saved-shop__distance {
  color: var(--muted);
  font-size: 10.5px;
}

.favorite-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent-soft);
}

.favorite-btn__heart {
  color: var(--accent-strong);
  font-size: 14px;
  line-height: 1;
}

.saved-shop__go {
  position: absolute;
  right: 11px;
  bottom: 10px;
  height: 27px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--forest);
  color: #fff;
  font-size: 10.5px;
  font-weight: 600;
}

.liked-review {
  padding: 15px 15px 13px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.liked-review__head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.liked-review__avatar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 12px;
  font-weight: 650;
}

.liked-review__who {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.liked-review__author {
  overflow: hidden;
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.liked-review__shop {
  color: var(--muted);
  font-size: 11px;
  font-weight: 450;
}

.liked-review__identity {
  color: var(--muted);
  font-size: 10.5px;
}

.liked-review__score {
  flex: none;
  color: var(--gold);
  font-size: 11.5px;
  font-weight: 650;
}

.liked-review__content {
  display: block;
  margin-top: 11px;
  color: var(--ink);
  font-size: 13.5px;
  line-height: 1.65;
}

.liked-review__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
}

.liked-review__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.liked-review__tags text {
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 10.5px;
}

.unlike-btn {
  flex: none;
  height: 29px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 10.5px;
  font-weight: 600;
}

.empty-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 46px 14px 20px;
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

.empty-block__btn {
  height: 42px;
  margin-top: 17px;
  padding: 0 24px;
  font-size: 13px;
}
</style>
