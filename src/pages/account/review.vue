<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { useCartStore } from '@/stores/cart'
import { useEngagementStore } from '@/stores/engagement'
import { formatOrderDate, fulfillmentLabel } from '@/utils/account'
import { showToast } from '@/utils/feedback'

const cart = useCartStore()
const engagement = useEngagementStore()
const orderId = ref('')
const rating = ref(5)
const content = ref('')
const selectedTags = ref<string[]>([])
const submitting = ref(false)

const TAG_OPTIONS = ['分量足', '口味赞', '出餐快', '性价比高', '环境好', '会回购']

onLoad((query) => {
  orderId.value = typeof query?.orderId === 'string' ? decodeURIComponent(query.orderId) : ''
})

const order = computed(() => cart.getOrderById(orderId.value))
const existing = computed(() => (order.value ? engagement.commentForOrder(order.value.id) : undefined))
const canReview = computed(() => order.value?.status === 'completed' && !existing.value)
const ratingCopy = computed(() => ['', '有待改进', '不太满意', '中规中矩', '挺不错', '非常满意'][rating.value])

function toggleTag(tag: string): void {
  if (selectedTags.value.includes(tag)) {
    selectedTags.value = selectedTags.value.filter((item) => item !== tag)
  } else if (selectedTags.value.length < 4) {
    selectedTags.value = [...selectedTags.value, tag]
  } else {
    showToast('最多选择 4 个印象标签')
  }
}

function submit(): void {
  if (!order.value || submitting.value) return
  if (order.value.status !== 'completed') {
    showToast('完成取餐后再来评价吧')
    return
  }
  const text = content.value.trim()
  if (text.length < 5) {
    showToast('再多写几个字，分享真实感受')
    return
  }
  submitting.value = true
  const created = engagement.submitComment({
    orderId: order.value.id,
    shopId: order.value.shopId,
    shopName: order.value.shopName,
    rating: rating.value,
    content: text,
    tags: selectedTags.value,
  })
  submitting.value = false
  if (created) showToast('评价已发布，感谢分享')
  else showToast('这笔订单已经评价过啦')
}

function goOrder(): void {
  if (order.value) uni.redirectTo({ url: `/pages/account/order?id=${encodeURIComponent(order.value.id)}` })
  else goHistory()
}

function goHistory(): void {
  uni.redirectTo({ url: '/pages/account/history' })
}

function goExplore(): void {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="评价订单" eyebrow="SHARE YOUR TASTE" fallback="/pages/account/history" />
    <view class="review-content">
      <view v-if="!order" class="center-state">
        <view class="center-state__mark">评</view>
        <text class="center-state__title">没有找到可评价的订单</text>
        <text class="center-state__desc">去订单列表选择一笔已完成的订单吧。</text>
        <button class="center-state__btn primary-button pressable" @click="goHistory">查看我的订单</button>
      </view>

      <template v-else>
        <view class="order-context">
          <view class="order-context__mark">{{ order.shopName.slice(0, 1) }}</view>
          <view class="order-context__copy">
            <text class="order-context__shop">{{ order.shopName }}</text>
            <text class="order-context__meta">{{ formatOrderDate(order.createdAt) }} · {{ fulfillmentLabel(order.fulfillment) }} · {{ order.lines.map((line) => line.productName).join('、') }}</text>
          </view>
        </view>

        <view v-if="existing" class="review-success">
          <view class="review-success__check">✓</view>
          <text class="review-success__title">谢谢你的认真评价</text>
          <text class="review-success__desc">你的分享会出现在店铺「同学怎么说」中（本机演示）。</text>
        </view>

        <view v-else-if="order.status !== 'completed'" class="center-state center-state--compact">
          <view class="center-state__mark">时</view>
          <text class="center-state__title">取餐后再来评价</text>
          <text class="center-state__desc">在订单详情里点「演示 · 标记已取餐」，即可解锁评价与售后体验。</text>
          <button class="center-state__btn primary-button pressable" @click="goOrder">返回订单详情</button>
        </view>

        <view v-if="existing" class="submitted-card">
          <view class="submitted-card__top">
            <text class="submitted-card__date">{{ formatOrderDate(existing.createdAt, true) }}</text>
            <text class="submitted-card__stars">{{ '★'.repeat(existing.rating) }}{{ '☆'.repeat(5 - existing.rating) }}</text>
          </view>
          <text class="submitted-card__text">{{ existing.content }}</text>
          <view class="submitted-card__tags"><text v-for="tag in existing.tags" :key="tag">#{{ tag }}</text></view>
          <text class="submitted-card__note">已发布 · 仅保存在本机</text>
        </view>

        <view v-else-if="canReview" class="review-form">
          <view class="form-section">
            <text class="form-title">这餐吃起来怎么样？</text>
            <view class="star-row" role="radiogroup" aria-label="评分">
              <button
                v-for="star in 5"
                :key="star"
                class="star-button"
                :class="{ 'star-button--active': star <= rating }"
                :aria-label="`${star} 星`"
                :aria-pressed="star === rating"
                @click="rating = star"
              >★</button>
            </view>
            <text class="rating-copy">{{ ratingCopy }} · {{ rating }}.0</text>
          </view>

          <view class="form-section">
            <text class="form-title">用几个词概括这顿饭</text>
            <view class="tag-cloud">
              <button
                v-for="tag in TAG_OPTIONS"
                :key="tag"
                class="tag-option"
                :class="{ 'tag-option--active': selectedTags.includes(tag) }"
                :aria-pressed="selectedTags.includes(tag)"
                @click="toggleTag(tag)"
              >{{ tag }}</button>
            </view>
          </view>

          <view class="form-section">
            <view class="form-title-row">
              <text class="form-title">写点真实感受</text>
              <text class="form-counter">{{ content.length }}/240</text>
            </view>
            <textarea
              v-model="content"
              class="review-textarea"
              maxlength="240"
              placeholder="口味、分量、出餐速度，或是下次还想点的理由…"
              :show-confirm-bar="false"
              auto-height
            />
          </view>

          <button class="primary-button publish-button pressable" :disabled="submitting" @click="submit">发布评价</button>
          <text class="review-tip">评价为本地演示数据，不会公开到真实社区。</text>
        </view>

        <view class="review-actions">
          <button class="secondary-button pressable" @click="goOrder">返回订单</button>
          <button class="text-button pressable" @click="goExplore">继续逛逛</button>
        </view>
      </template>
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

.review-content {
  padding: 10px 20px 46px;
}

.order-context {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 7px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.order-context__mark {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 16px;
  font-weight: 650;
}

.order-context__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.order-context__shop {
  font-size: 14.5px;
  font-weight: 650;
}

.order-context__meta {
  overflow: hidden;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-form {
  margin-top: 22px;
}

.form-section {
  margin-bottom: 24px;
}

.form-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.form-title {
  display: block;
  margin-bottom: 11px;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.form-counter {
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.star-row {
  display: flex;
  gap: 6px;
}

.star-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  color: var(--line-strong);
  font-size: 30px;
  line-height: 1;
}

.star-button--active {
  color: var(--gold);
}

.rating-copy {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 12px;
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-option {
  height: 36px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 500;
}

.tag-option--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  color: var(--forest-text);
  font-weight: 600;
}

.review-textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 122px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface);
  color: var(--ink);
  font-size: 14px;
  line-height: 1.7;
}

.publish-button {
  width: 100%;
  height: 48px;
  font-size: 15px;
}

.review-tip {
  display: block;
  margin-top: 10px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
  text-align: center;
}

.review-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 27px 0 10px;
  text-align: center;
}

.review-success__check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 23px;
  font-weight: 700;
}

.review-success__title {
  margin-top: 12px;
  font-size: 20px;
  font-weight: 650;
}

.review-success__desc {
  margin-top: 5px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.6;
}

.submitted-card {
  margin-top: 18px;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}

.submitted-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.submitted-card__date {
  color: var(--muted);
  font-size: 11px;
}

.submitted-card__stars {
  color: var(--gold);
  font-size: 13px;
  letter-spacing: 1px;
}

.submitted-card__text {
  display: block;
  margin-top: 10px;
  color: var(--ink);
  font-size: 14px;
  line-height: 1.7;
}

.submitted-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 11px;
}

.submitted-card__tags text {
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 11px;
}

.submitted-card__note {
  display: block;
  margin-top: 11px;
  color: var(--muted);
  font-size: 10.5px;
}

.center-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 72px 10px 20px;
  text-align: center;
}

.center-state--compact {
  padding: 38px 8px 12px;
}

.center-state__mark {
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

.center-state__title {
  margin-top: 16px;
  font-size: 18px;
  font-weight: 650;
}

.center-state__desc {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

.center-state__btn {
  height: 42px;
  margin-top: 17px;
  padding: 0 23px;
  font-size: 13px;
}

.review-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 24px;
}

.secondary-button {
  height: 40px;
  padding: 0 18px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
  font-weight: 550;
}

.text-button {
  padding: 6px 2px;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 550;
}
</style>
