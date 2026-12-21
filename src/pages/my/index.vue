<script setup lang="ts">
import { computed, ref } from 'vue'
import BottomNav from '@/components/BottomNav.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import BrandMark from '@/components/BrandMark.vue'
import PickupSuccess from '@/components/PickupSuccess.vue'
import ServiceSheet from '@/components/ServiceSheet.vue'
import { serviceNotices } from '@/mock'
import { useAuthStore } from '@/stores/auth'
import { useBenefitsStore } from '@/stores/benefits'
import { useCampusStore } from '@/stores/campus'
import { useCartStore } from '@/stores/cart'
import { useEngagementStore } from '@/stores/engagement'
import { useUiStore } from '@/stores/ui'
import type { ShopService } from '@/types/domain'
import { formatOrderDate, fulfillmentLabel } from '@/utils/account'
import { formatPrice } from '@/utils/format'

const auth = useAuthStore()
const benefits = useBenefitsStore()
const campus = useCampusStore()
const cart = useCartStore()
const engagement = useEngagementStore()
const ui = useUiStore()

const accountInfoOpen = ref(false)
const bridgeInfoOpen = ref(false)

const awaitingOrders = computed(() => cart.orders.filter((order) => order.status === 'awaiting_pickup'))
const latestAwaiting = computed(() => awaitingOrders.value[0])
const favoriteCount = computed(() => engagement.favoriteShopIds.length)

const serviceLabels: Record<ShopService, string> = {
  dine_in: '堂食',
  pickup: '自取',
  delivery: '配送',
}

function go(url: string): void {
  uni.navigateTo({ url })
}

function goHome(): void {
  cart.dismissReceipt()
  uni.reLaunch({ url: '/pages/index/index' })
}

function goExplore(): void {
  uni.reLaunch({ url: '/pages/index/index' })
}

function showVoucher(): void {
  if (latestAwaiting.value) cart.reopenReceipt(latestAwaiting.value)
}

function openOrderHistory(status = 'all'): void {
  go(`/pages/account/history?status=${status}`)
}

function onPick(): void {
  goExplore()
}
</script>

<template>
  <view class="my-page">
    <view class="my-topbar">
      <view class="my-brand">
        <BrandMark :size="30" />
        <view class="my-brand__copy">
          <text class="my-brand__name">交我选</text>
          <text class="my-brand__en">MY CAMPUS LIFE</text>
        </view>
      </view>
      <button class="settings-pill pressable" aria-label="打开设置" @click="go('/pages/account/settings')">
        <text class="settings-pill__gear" aria-hidden="true">⚙</text>
        <text>设置</text>
      </button>
    </view>

    <view class="my-content">
      <!-- jAccount 成功登录态（Demo） -->
      <view class="identity-card">
        <view class="identity-card__ring identity-card__ring--one" aria-hidden="true" />
        <view class="identity-card__ring identity-card__ring--two" aria-hidden="true" />
        <view
          class="identity"
          role="button"
          tabindex="0"
          aria-label="jAccount 演示认证成功，点击查看说明"
          @click="accountInfoOpen = true"
        >
          <view class="identity__top">
            <view class="identity__provider">
              <view class="identity__logo">jA</view>
              <view class="identity__provider-copy">
                <text class="identity__provider-name">jAccount 统一身份认证</text>
                <text class="identity__provider-en">SHANGHAI JIAO TONG UNIVERSITY</text>
              </view>
            </view>
            <view class="identity__success"><text aria-hidden="true">✓</text><text>认证成功</text></view>
          </view>

          <view class="identity__main">
            <view class="identity__seal">
              <text class="identity__seal-cn">交</text>
              <text class="identity__seal-year">SJTU · 1896</text>
              <text class="identity__seal-motto">饮水思源</text>
            </view>
            <view class="identity__welcome">
              <text class="identity__eyebrow">WELCOME BACK · 已登录（演示）</text>
              <text class="identity__title">嗨，{{ auth.user.displayName }}</text>
              <view class="identity__chips">
                <text class="identity__chip">{{ auth.user.identityLabel }}</text>
                <text class="identity__chip">{{ auth.user.campusLabel }}</text>
              </view>
            </view>
          </view>

          <view class="identity__foot">
            <view class="identity__session"><view class="identity__session-dot" /><text>jAccount 已通过 · 本次演示会话</text></view>
            <text class="identity__demo">高保真演示 · 未连接真实认证系统</text>
          </view>
        </view>
      </view>

      <!-- 交我办微应用预留徽标 -->
      <view
        class="bridge-badge"
        role="button"
        tabindex="0"
        aria-label="交我办微应用接入认证中，点击查看规划"
        @click="bridgeInfoOpen = true"
      >
        <view class="bridge-badge__mark">
          <text class="bridge-badge__mark-cn">交我办</text>
          <text class="bridge-badge__mark-en">MINI APP</text>
        </view>
        <view class="bridge-badge__copy">
          <text class="bridge-badge__eyebrow">CAMPUS OS · 校方生态预留</text>
          <text class="bridge-badge__title">交我办微应用接入认证中</text>
          <text class="bridge-badge__desc">统一身份已就绪 · 等待微应用免登授权</text>
        </view>
        <view class="bridge-badge__status">
          <view class="bridge-badge__pulse" />
          <text>接入中</text>
        </view>
      </view>

      <!-- 账户数据概览 -->
      <view class="stat-card">
        <button class="stat" @click="showVoucher">
          <text class="stat__value">{{ awaitingOrders.length }}</text>
          <text class="stat__label">待取餐</text>
          <text class="stat__hint">演示凭证</text>
        </button>
        <view class="stat-divider" />
        <button class="stat" @click="openOrderHistory()">
          <text class="stat__value">{{ cart.orders.length }}</text>
          <text class="stat__label">累计订单</text>
          <text class="stat__hint">本地保存</text>
        </button>
        <view class="stat-divider" />
        <button class="stat" @click="go('/pages/account/benefits')">
          <text class="stat__value stat__value--rose">{{ benefits.availableCoupons.length }}</text>
          <text class="stat__label">可用卡券</text>
          <text class="stat__hint">演示权益</text>
        </button>
      </view>

      <!-- 我的工具 -->
      <view class="section-heading">
        <text class="section-heading__title">我的工具</text>
        <text class="section-heading__sub">常用功能，一步直达</text>
      </view>
      <view class="tool-grid">
        <button class="tool" @click="openOrderHistory()">
          <view class="tool__icon tool__icon--forest"><text>单</text></view>
          <view class="tool__copy"><text class="tool__title">我的订单</text><text class="tool__desc">历史与售后</text></view>
          <text class="tool__arrow">›</text>
        </button>
        <button class="tool" @click="go('/pages/account/benefits')">
          <view class="tool__icon tool__icon--rose"><text>券</text></view>
          <view class="tool__copy"><text class="tool__title">卡券与发票</text><text class="tool__desc">权益与抬头</text></view>
          <text class="tool__arrow">›</text>
        </button>
        <button class="tool" @click="go('/pages/account/favorites')">
          <view class="tool__icon tool__icon--amber"><text>♥</text></view>
          <view class="tool__copy"><text class="tool__title">收藏与点赞</text><text class="tool__desc">{{ favoriteCount }} 家收藏</text></view>
          <text class="tool__arrow">›</text>
        </button>
        <button class="tool" @click="go('/pages/account/settings')">
          <view class="tool__icon tool__icon--sky"><text>设</text></view>
          <view class="tool__copy"><text class="tool__title">设置</text><text class="tool__desc">语言与隐私</text></view>
          <text class="tool__arrow">›</text>
        </button>
      </view>

      <!-- 最近待取餐码 -->
      <view class="section-heading section-heading--row">
        <text class="section-heading__title">我的取餐码</text>
        <button class="section-link" @click="openOrderHistory('awaiting_pickup')">全部订单 ›</button>
      </view>
      <view v-if="latestAwaiting" class="voucher-card">
        <view class="voucher-card__top">
          <view class="voucher-card__live"><view class="voucher-card__live-dot" /><text>最新凭证 · 待取餐</text></view>
          <text class="voucher-card__date">{{ formatOrderDate(latestAwaiting.createdAt) }}</text>
        </view>
        <view class="voucher-card__main">
          <view class="voucher-card__copy">
            <text class="voucher-card__code">{{ latestAwaiting.pickupNo }}</text>
            <text class="voucher-card__shop">{{ latestAwaiting.shopName }}</text>
            <text class="voucher-card__meta">{{ latestAwaiting.count }} 件 · {{ formatPrice(latestAwaiting.totalCents) }} · {{ fulfillmentLabel(latestAwaiting.fulfillment) }}</text>
          </view>
          <button class="voucher-card__btn pressable" @click="showVoucher">看码 ›</button>
        </view>
      </view>
      <view v-else class="voucher-empty">
        <view class="voucher-empty__icon">码</view>
        <view class="voucher-empty__copy">
          <text class="voucher-empty__title">取餐码，留给下一顿好味</text>
          <text class="voucher-empty__desc">去店里选规格加购，下单成功后就会生成一张交大校内取餐码。</text>
        </view>
        <button class="voucher-empty__btn pressable" @click="goExplore">去点单 →</button>
      </view>

      <!-- 交我办官方服务预留 -->
      <view class="section-heading section-heading--row">
        <text class="section-heading__title">交我办 · 校方服务</text>
        <text class="section-heading__sub">{{ serviceNotices.length }} 项 · 即将接入</text>
      </view>
      <view class="official-grid">
        <button
          v-for="service in serviceNotices"
          :key="service.key"
          class="official-tile pressable"
          @click="ui.openService(service.key)"
        >
          <view class="official-tile__top">
            <view class="official-tile__icon" :class="`official-tile__icon--${service.tone}`">
              <image class="official-tile__img" :src="`/static/icons/service-${service.icon}.png`" mode="aspectFit" />
            </view>
            <text class="official-tile__tag">即将上线</text>
          </view>
          <text class="official-tile__title">{{ service.label }}</text>
          <text class="official-tile__desc">{{ service.key === 'food' ? '外卖预定 · 到店自取' : service.key === 'study' ? '空教室 · 图书馆座位' : service.key === 'clinic' ? '门诊排班 · 就医引导' : '文印 · 洗护 · 生活导航' }}</text>
        </button>
      </view>

      <view class="my-foot">
        <text class="my-foot__brand">交我选 · SJTU LifeHub</text>
        <text class="my-foot__note">当前为演示环境：jAccount 成功状态、「交我办」认证中标识、订单、卡券与发票均为本地界面原型，不代表真实校方认证或支付。</text>
        <text class="my-foot__version">MVP Demo · v0.3.0</text>
      </view>
    </view>

    <BottomNav active="profile" @pick="onPick" />
    <ServiceSheet />

    <BottomSheet
      :visible="accountInfoOpen"
      eyebrow="jACCOUNT · 演示说明"
      title="一次认证，校园畅通"
      @close="accountInfoOpen = false"
    >
      <view class="info-sheet">
        <view class="info-sheet__card">
          <view class="info-sheet__seal">交</view>
          <view>
            <text class="info-sheet__card-title">已展示认证成功态</text>
            <text class="info-sheet__card-sub">演示身份：交大生活家 · 在校师生 · 闵行校区</text>
          </view>
        </view>
        <text class="info-sheet__lead">这是为汇报演示设计的高保真界面，不包含真实登录凭证，也没有连接学校认证服务。</text>
        <view class="info-sheet__points">
          <view class="info-point"><text class="info-point__n">01</text><text>正式接入时，仅申请完成服务必需的学号、姓名与校园身份字段。</text></view>
          <view class="info-point"><text class="info-point__n">02</text><text>由校方 OAuth / 统一身份网关完成授权，不在前端保存密码或令牌。</text></view>
          <view class="info-point"><text class="info-point__n">03</text><text>当前展示的会话时间、订单与身份标签均来自本地演示数据。</text></view>
        </view>
        <button class="primary-button info-sheet__btn pressable" @click="accountInfoOpen = false">我知道了</button>
      </view>
    </BottomSheet>

    <BottomSheet
      :visible="bridgeInfoOpen"
      eyebrow="CAMPUS OS · 生态接入规划"
      title="交我办微应用 · 接入预留"
      @close="bridgeInfoOpen = false"
    >
      <view class="info-sheet">
        <view class="bridge-preview">
          <view class="bridge-preview__top"><text>交我办</text><text class="bridge-preview__tag">接入认证中</text></view>
          <text class="bridge-preview__title">交大校园生活，一个入口就够了</text>
          <text class="bridge-preview__sub">未来将以 H5 微应用嵌入「交我办」，共享统一身份与校内服务入口。</text>
          <view class="bridge-preview__steps"><text>统一身份</text><text>›</text><text>微应用免登</text><text>›</text><text>校园生活服务</text></view>
        </view>
        <view class="info-sheet__points">
          <view class="info-point"><text class="info-point__n">01</text><text>依托 jAccount 会话完成微应用免登，减少重复注册与信息录入。</text></view>
          <view class="info-point"><text class="info-point__n">02</text><text>预留校历、场地预约、校园卡、后勤报修等校方服务卡片位置。</text></view>
          <view class="info-point"><text class="info-point__n">03</text><text>正式接入需经校方安全评估、接口审批与数据合规评审，当前仅为规划展示。</text></view>
        </view>
        <text class="info-sheet__foot">当前状态：演示占位，尚未与「交我办」或校内系统建立连接。</text>
        <button class="primary-button info-sheet__btn pressable" @click="bridgeInfoOpen = false">期待正式接入</button>
      </view>
    </BottomSheet>

    <PickupSuccess
      v-if="cart.receipt"
      :order="cart.receipt"
      primary-label="继续逛逛"
      secondary-label="留在我的"
      @close="cart.dismissReceipt()"
      @continue="goHome"
    />
  </view>
</template>

<style scoped>
.my-page {
  position: relative;
  width: 100%;
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
  background: var(--bg);
  color: var(--ink);
}

.my-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: calc(var(--status-bar-height, 0px) + 14px) 20px 10px;
}

.my-brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.my-brand__copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.my-brand__name {
  color: var(--ink);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.02em;
}

.my-brand__en {
  color: var(--muted);
  font-size: 8px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.13em;
}

.settings-pill {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 550;
}

.settings-pill__gear {
  font-size: 13px;
  line-height: 1;
}

.my-content {
  padding: 8px 18px 0;
}

/* jAccount identity */
.identity-card {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(135deg, #af1c2e 0%, #921326 58%, #7e1021 100%);
  box-shadow: 0 12px 30px rgba(126, 16, 33, 0.2);
  color: #fff;
}

.identity-card__ring {
  position: absolute;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  pointer-events: none;
}

.identity-card__ring--one {
  top: -88px;
  right: -68px;
  width: 245px;
  height: 245px;
}

.identity-card__ring--two {
  top: -46px;
  right: -26px;
  width: 167px;
  height: 167px;
}

.identity {
  position: relative;
  display: block;
  padding: 16px 16px 15px;
}

.identity__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.identity__provider {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.identity__logo {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 16px;
  font-style: italic;
  font-weight: 750;
  letter-spacing: -0.04em;
}

.identity__provider-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.identity__provider-name {
  font-size: 13px;
  font-weight: 650;
  line-height: 1.35;
  white-space: nowrap;
}

.identity__provider-en {
  color: rgba(255, 255, 255, 0.64);
  font-size: 7.5px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.identity__success {
  display: flex;
  flex: none;
  align-items: center;
  gap: 3px;
  padding: 5px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
}

.identity__success text:first-child {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #ffe6a8;
  color: #8e1323;
  font-size: 9px;
  font-weight: 800;
}

.identity__main {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 15px;
}

.identity__seal {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 66px;
  height: 66px;
  border: 1px solid rgba(255, 255, 255, 0.32);
  border-radius: 50%;
  background: #fbf1e2;
  color: #8e1323;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.1);
}

.identity__seal-cn {
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.05;
}

.identity__seal-year {
  margin-top: 1px;
  font-size: 5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.4;
}

.identity__seal-motto {
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 6px;
  font-weight: 600;
  letter-spacing: 0.09em;
  line-height: 1.3;
}

.identity__welcome {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.identity__eyebrow {
  color: rgba(255, 230, 168, 0.95);
  font-size: 8.5px;
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: 0.05em;
}

.identity__title {
  margin-top: 2px;
  color: #fff;
  font-size: 23px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.identity__chips {
  display: flex;
  gap: 5px;
  margin-top: 7px;
}

.identity__chip {
  padding: 2px 7px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.9);
  font-size: 9.5px;
  font-weight: 500;
  line-height: 1.4;
}

.identity__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 15px;
  padding-top: 11px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}

.identity__session {
  display: flex;
  align-items: center;
  gap: 5px;
  color: rgba(255, 255, 255, 0.91);
  font-size: 9px;
  line-height: 1.4;
}

.identity__session-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #f8d889;
}

.identity__demo {
  color: rgba(255, 255, 255, 0.57);
  font-size: 8px;
  line-height: 1.4;
  text-align: right;
}

/* 交我办 bridge */
.bridge-badge {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 12px 13px;
  border: 1px solid rgba(11, 104, 87, 0.22);
  border-radius: 19px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.bridge-badge::before {
  content: '';
  position: absolute;
  top: 14px;
  bottom: 14px;
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--forest);
}

.bridge-badge__mark {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 48px;
  border-radius: 13px;
  background: var(--forest-soft);
  color: var(--forest-text);
}

.bridge-badge__mark-cn {
  font-size: 13px;
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.bridge-badge__mark-en {
  margin-top: 2px;
  font-size: 6px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.09em;
}

.bridge-badge__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.bridge-badge__eyebrow {
  color: var(--forest-text);
  font-size: 8px;
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: 0.035em;
}

.bridge-badge__title {
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: -0.015em;
  white-space: nowrap;
}

.bridge-badge__desc {
  overflow: hidden;
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bridge-badge__status {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  color: var(--forest-text);
  font-size: 9px;
  font-weight: 650;
}

.bridge-badge__pulse {
  width: 20px;
  height: 20px;
  border: 4px solid var(--forest-soft);
  border-radius: 50%;
  background: var(--forest);
}

/* stats */
.stat-card {
  display: flex;
  align-items: stretch;
  margin-top: 13px;
  padding: 12px 4px;
  border: 1px solid var(--line);
  border-radius: 19px;
  background: var(--surface);
}

.stat {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 2px 0;
  border-radius: 10px;
}

.stat__value {
  color: var(--ink);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
}

.stat__value--rose {
  color: var(--accent);
}

.stat__label {
  margin-top: 3px;
  color: var(--ink-soft);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.35;
}

.stat__hint {
  color: var(--muted);
  font-size: 9px;
  line-height: 1.45;
}

.stat-divider {
  align-self: center;
  width: 1px;
  height: 30px;
  background: var(--line);
}

/* headings */
.section-heading {
  display: flex;
  align-items: baseline;
  gap: 9px;
  padding: 26px 3px 11px;
}

.section-heading--row {
  justify-content: space-between;
  gap: 10px;
}

.section-heading__title {
  color: var(--ink);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.025em;
}

.section-heading__sub {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

.section-link {
  padding: 4px 0;
  color: var(--forest-text);
  font-size: 11.5px;
  font-weight: 600;
}

/* tools */
.tool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.tool {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 64px;
  padding: 9px 9px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface);
  text-align: left;
}

.tool__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
}

.tool__icon--forest { background: var(--forest-soft); color: var(--forest-text); }
.tool__icon--rose { background: var(--accent-soft); color: var(--accent-strong); }
.tool__icon--amber { background: var(--gold-soft); color: var(--gold); }
.tool__icon--sky { background: var(--sky-soft); color: var(--sky); }

.tool__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.tool__title {
  color: var(--ink);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.4;
  white-space: nowrap;
}

.tool__desc {
  overflow: hidden;
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool__arrow {
  flex: none;
  color: var(--muted-light);
  font-size: 18px;
  line-height: 1;
}

/* voucher */
.voucher-card {
  padding: 14px 15px;
  border: 1px solid var(--line);
  border-radius: 19px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.voucher-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.voucher-card__live {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-strong);
  font-size: 10.5px;
  font-weight: 650;
}

.voucher-card__live-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.voucher-card__date {
  color: var(--muted);
  font-size: 10px;
}

.voucher-card__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
}

.voucher-card__copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.voucher-card__code {
  color: var(--forest-text);
  font-size: 28px;
  font-weight: 750;
  line-height: 1.2;
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;
}

.voucher-card__shop {
  color: var(--ink);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
}

.voucher-card__meta {
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.45;
}

.voucher-card__btn {
  flex: none;
  height: 36px;
  padding: 0 15px;
  border-radius: 999px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 12px;
  font-weight: 650;
}

.voucher-empty {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 13px;
  border: 1px solid var(--line);
  border-radius: 19px;
  background: var(--surface);
}

.voucher-empty__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 15px;
  font-weight: 650;
}

.voucher-empty__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.voucher-empty__title {
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.4;
}

.voucher-empty__desc {
  color: var(--muted);
  font-size: 9.5px;
  line-height: 1.5;
}

.voucher-empty__btn {
  flex: none;
  height: 30px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--forest-soft);
  color: var(--forest-text);
  font-size: 10px;
  font-weight: 650;
}

/* official services */
.official-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.official-tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface);
  text-align: left;
}

.official-tile__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 9px;
}

.official-tile__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--bg-deep);
}

.official-tile__img {
  width: 19px;
  height: 19px;
}

.official-tile__tag {
  padding: 3px 6px;
  border-radius: 5px;
  background: var(--bg-deep);
  color: var(--muted);
  font-size: 8.5px;
  font-weight: 550;
  line-height: 1.4;
}

.official-tile__title {
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 650;
  line-height: 1.4;
}

.official-tile__desc {
  margin-top: 2px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.5;
}

.my-foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 28px 8px calc(106px + var(--safe-bottom));
  text-align: center;
}

.my-foot__brand {
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.my-foot__note {
  max-width: 320px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.65;
}

.my-foot__version {
  color: var(--muted-light);
  font-size: 9px;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

/* info sheets */
.info-sheet__card {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px;
  border-radius: 15px;
  background: var(--accent-soft);
}

.info-sheet__seal {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #94152a;
  color: #fff4e4;
  font-family: "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif;
  font-size: 23px;
  font-weight: 700;
}

.info-sheet__card-title {
  display: block;
  color: var(--accent-strong);
  font-size: 13.5px;
  font-weight: 650;
}

.info-sheet__card-sub {
  display: block;
  margin-top: 3px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.info-sheet__lead {
  display: block;
  margin-top: 14px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.7;
}

.info-sheet__points {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
}

.info-point {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.65;
}

.info-point__n {
  flex: none;
  padding-top: 1px;
  color: var(--forest-text);
  font-size: 10.5px;
  font-weight: 650;
}

.info-sheet__btn {
  width: 100%;
  height: 44px;
  margin-top: 20px;
  font-size: 14px;
}

.info-sheet__foot {
  display: block;
  margin-top: 14px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.6;
}

.bridge-preview {
  padding: 15px;
  border-radius: 16px;
  background: var(--forest);
  color: #fff;
}

.bridge-preview__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 650;
}

.bridge-preview__tag {
  padding: 3px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.15);
  font-size: 9px;
  font-weight: 550;
}

.bridge-preview__title {
  display: block;
  margin-top: 11px;
  font-size: 19px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: -0.02em;
}

.bridge-preview__sub {
  display: block;
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.75);
  font-size: 11.5px;
  line-height: 1.65;
}

.bridge-preview__steps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 11px;
  color: rgba(255, 255, 255, 0.83);
  font-size: 10px;
  font-weight: 550;
}

.bridge-preview__steps text:nth-child(even) {
  opacity: 0.45;
}

/* 320px 级小屏：保住认证标题与徽标说明，不挤占主信息。 */
@media (max-width: 350px) {
  .identity {
    padding: 14px 12px 13px;
  }

  .identity__provider {
    gap: 6px;
  }

  .identity__logo {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    font-size: 9px;
  }

  .identity__provider-name {
    font-size: 11px;
  }

  .identity__provider-en {
    font-size: 6px;
    letter-spacing: 0.03em;
  }

  .identity__success {
    gap: 2px;
    padding: 3px 5px;
    font-size: 8px;
  }

  .identity__success text:first-child {
    width: 11px;
    height: 11px;
    font-size: 8px;
  }

  .identity__demo {
    display: none;
  }

  .identity__session {
    flex: 1;
    min-width: 0;
    font-size: 8.5px;
    white-space: nowrap;
  }

  .identity__foot {
    justify-content: flex-start;
    margin-top: 12px;
  }

  .bridge-badge {
    align-items: flex-start;
    gap: 8px;
    padding: 11px 10px;
  }

  .bridge-badge__mark {
    width: 44px;
    height: 44px;
  }

  .bridge-badge__desc {
    overflow: visible;
    font-size: 8.5px;
    line-height: 1.35;
    text-overflow: clip;
    white-space: normal;
  }

  .bridge-badge__eyebrow {
    font-size: 7px;
  }
}
</style>
