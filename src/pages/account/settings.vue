<script setup lang="ts">
import { ref } from 'vue'
import BottomSheet from '@/components/BottomSheet.vue'
import SubpageHeader from '@/components/SubpageHeader.vue'
import { useAuthStore } from '@/stores/auth'
import { useBenefitsStore } from '@/stores/benefits'
import { useCartStore } from '@/stores/cart'
import { useEngagementStore } from '@/stores/engagement'
import { usePreferencesStore } from '@/stores/preferences'
import type { AppLanguage, PaymentMethod } from '@/types/account'
import { showToast } from '@/utils/feedback'

const preferences = usePreferencesStore()
const cart = useCartStore()
const engagement = useEngagementStore()
const benefits = useBenefitsStore()
const auth = useAuthStore()

const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; label: string; native: string }> = [
  { value: 'zh-CN', label: '简体中文', native: 'Chinese (Simplified)' },
  { value: 'en-US', label: 'English', native: 'English (US)' },
]

const PAYMENT_OPTIONS: Array<{ value: PaymentMethod; label: string; mark: string; hint: string }> = [
  { value: 'campus_card', label: '校园卡', mark: '卡', hint: '到店出示虚拟卡（演示）' },
  { value: 'wechat', label: '微信支付', mark: '微', hint: '预留支付方式' },
  { value: 'alipay', label: '支付宝', mark: '支', hint: '预留支付方式' },
]

const privacyOpen = ref(false)

function chooseLanguage(value: AppLanguage): void {
  preferences.setLanguage(value)
  showToast(value === 'zh-CN' ? '界面语言：简体中文' : 'Language preference saved')
}

function choosePayment(value: PaymentMethod): void {
  preferences.setPaymentMethod(value)
  showToast('默认支付方式已更新')
}

function toggleCardFirst(): void {
  preferences.setCampusCardFirst(!preferences.campusCardFirst)
}

function resetAll(): void {
  uni.showModal({
    title: '重置演示数据？',
    content: '将恢复演示订单、取餐码、收藏、评价、卡券与偏好设置。此操作不可撤销。',
    confirmText: '重置',
    cancelText: '取消',
    success: (result) => {
      if (!result.confirm) return
      cart.resetDemoOrders()
      engagement.resetEngagement()
      benefits.resetBenefits()
      preferences.resetPreferences()
      auth.refreshDemoSession()
      privacyOpen.value = false
      showToast('演示数据已恢复至初始状态')
    },
  })
}
</script>

<template>
  <view class="account-page">
    <SubpageHeader title="设置" eyebrow="SETTINGS" />
    <view class="settings-content">
      <view class="page-intro">
        <text class="page-title">按你的习惯来。</text>
        <text class="page-desc">偏好设置保存在本机，仅用于演示交互。</text>
      </view>

      <view class="settings-section">
        <text class="settings-label">界面语言</text>
        <view class="settings-card">
          <button
            v-for="item in LANGUAGE_OPTIONS"
            :key="item.value"
            class="choice-row"
            :aria-pressed="preferences.language === item.value"
            @click="chooseLanguage(item.value)"
          >
            <view class="choice-row__copy">
              <text class="choice-row__title">{{ item.label }}</text>
              <text class="choice-row__hint">{{ item.native }}</text>
            </view>
            <view class="check-circle" :class="{ 'check-circle--on': preferences.language === item.value }">
              <text v-if="preferences.language === item.value">✓</text>
            </view>
          </button>
        </view>
        <text class="settings-hint">当前 Demo 仅切换语言偏好；正式版将联动全站文案。</text>
      </view>

      <view class="settings-section">
        <text class="settings-label">默认支付方式</text>
        <view class="settings-card settings-card--compact">
          <button
            v-for="item in PAYMENT_OPTIONS"
            :key="item.value"
            class="choice-row"
            :aria-pressed="preferences.paymentMethod === item.value"
            @click="choosePayment(item.value)"
          >
            <view class="pay-mark">{{ item.mark }}</view>
            <view class="choice-row__copy">
              <text class="choice-row__title">{{ item.label }}</text>
              <text class="choice-row__hint">{{ item.hint }}</text>
            </view>
            <view class="check-circle" :class="{ 'check-circle--on': preferences.paymentMethod === item.value }">
              <text v-if="preferences.paymentMethod === item.value">✓</text>
            </view>
          </button>
        </view>
      </view>

      <view class="settings-section">
        <text class="settings-label">支付偏好</text>
        <view class="settings-card">
          <view class="switch-row">
            <view class="choice-row__copy">
              <text class="choice-row__title">优先使用校园卡</text>
              <text class="choice-row__hint">在可用档口优先展示校园卡入口（演示）</text>
            </view>
            <button
              class="toggle-switch"
              :class="{ 'toggle-switch--on': preferences.campusCardFirst }"
              role="switch"
              :aria-checked="preferences.campusCardFirst"
              aria-label="优先使用校园卡"
              @click="toggleCardFirst"
            >
              <view class="toggle-switch__knob" />
            </button>
          </view>
        </view>
      </view>

      <view class="settings-section">
        <text class="settings-label">隐私与数据</text>
        <view class="settings-card">
          <button class="link-row" @click="privacyOpen = true">
            <view class="link-row__icon link-row__icon--privacy">隐</view>
            <view class="choice-row__copy">
              <text class="choice-row__title">隐私摘要</text>
              <text class="choice-row__hint">了解本 Demo 读取、保存与不上传的数据</text>
            </view>
            <text class="link-row__arrow">›</text>
          </button>
          <button class="link-row" @click="resetAll">
            <view class="link-row__icon link-row__icon--reset">清</view>
            <view class="choice-row__copy">
              <text class="choice-row__title link-row__danger">重置演示数据</text>
              <text class="choice-row__hint">恢复初始订单、收藏、卡券与偏好</text>
            </view>
            <text class="link-row__arrow">›</text>
          </button>
        </view>
      </view>

      <view class="settings-meta">
        <text class="settings-meta__brand">交我选 · SJTU LifeHub</text>
        <text class="settings-meta__version">MVP Demo v0.3.0 · 本地前端演示</text>
        <text class="settings-meta__note">所有登录状态、支付与校方服务均为演示占位，不代表真实系统。</text>
      </view>
    </view>

    <BottomSheet
      :visible="privacyOpen"
      eyebrow="PRIVACY · 演示说明"
      title="我们如何对待你的数据"
      @close="privacyOpen = false"
    >
      <view class="privacy-content">
        <view class="privacy-lead">
          <text class="privacy-lead__title">当前 MVP 不接入真实登录，也不上传个人信息。</text>
          <text class="privacy-lead__desc">以下内容仅描述本 Demo 的本地行为，正式立项后将按校方规范与最小必要原则接入。</text>
        </view>
        <view class="privacy-list">
          <view class="privacy-item">
            <text class="privacy-item__index">01</text>
            <view class="privacy-item__copy">
              <text class="privacy-item__title">只保存在本机</text>
              <text class="privacy-item__desc">订单、取餐码、收藏、评价、卡券、发票抬头与偏好写入浏览器或小程序本地存储，不发送到服务器。</text>
            </view>
          </view>
          <view class="privacy-item">
            <text class="privacy-item__index">02</text>
            <view class="privacy-item__copy">
              <text class="privacy-item__title">不读取真实身份与位置</text>
              <text class="privacy-item__desc">jAccount 与「交我办」均为界面原型；距离由校园地标模拟估算，不调用 GPS，请输入演示信息。</text>
            </view>
          </view>
          <view class="privacy-item">
            <text class="privacy-item__index">03</text>
            <view class="privacy-item__copy">
              <text class="privacy-item__title">你可以随时清除</text>
              <text class="privacy-item__desc">在设置中重置演示数据，或清除浏览器站点存储，即可恢复初始状态。</text>
            </view>
          </view>
        </view>
        <button class="primary-button privacy-button pressable" @click="privacyOpen = false">我知道了</button>
      </view>
    </BottomSheet>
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

.settings-content {
  padding: 8px 20px 46px;
}

.page-intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 2px 24px;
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

.settings-section + .settings-section {
  margin-top: 23px;
}

.settings-label {
  display: block;
  margin: 0 3px 8px;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.015em;
}

.settings-card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface);
}

.choice-row,
.switch-row,
.link-row {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 11px;
  padding: 12px 14px;
  text-align: left;
}

.choice-row + .choice-row,
.switch-row + .switch-row,
.link-row + .link-row {
  border-top: 1px solid var(--line);
}

.choice-row__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.choice-row__title {
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.4;
}

.choice-row__hint {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.check-circle {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 21px;
  border: 1.5px solid var(--line-strong);
  border-radius: 50%;
  color: #fff;
  font-size: 12px;
  font-weight: 650;
  line-height: 1;
}

.check-circle--on {
  border-color: var(--forest);
  background: var(--forest);
}

.settings-hint {
  display: block;
  margin: 7px 4px 0;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.6;
}

.pay-mark {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 33px;
  height: 33px;
  border-radius: 10px;
  background: var(--bg-deep);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 650;
}

.toggle-switch {
  position: relative;
  flex: none;
  width: 48px;
  height: 30px;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg-deep);
  transition: background 0.2s ease;
}

.toggle-switch--on {
  background: var(--forest);
}

.toggle-switch__knob {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--surface-raised);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 0.2s ease;
}

.toggle-switch--on .toggle-switch__knob {
  transform: translateX(18px);
}

.link-row__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 33px;
  height: 33px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 650;
}

.link-row__icon--privacy { background: var(--sky-soft); color: var(--sky); }
.link-row__icon--reset { background: var(--accent-soft); color: var(--accent-strong); }

.link-row__danger {
  color: var(--accent-strong);
}

.link-row__arrow {
  flex: none;
  color: var(--muted-light);
  font-size: 21px;
  line-height: 1;
}

.settings-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 30px;
  gap: 4px;
  text-align: center;
}

.settings-meta__brand {
  color: var(--ink-soft);
  font-size: 11.5px;
  font-weight: 600;
}

.settings-meta__version,
.settings-meta__note {
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.6;
}

.settings-meta__note {
  max-width: 280px;
  margin-top: 4px;
}

.privacy-content {
  padding-bottom: 4px;
}

.privacy-lead__title {
  display: block;
  color: var(--ink);
  font-size: 15px;
  font-weight: 650;
  line-height: 1.55;
}

.privacy-lead__desc {
  display: block;
  margin-top: 6px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.65;
}

.privacy-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 20px;
}

.privacy-item {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}

.privacy-item__index {
  flex: none;
  padding-top: 1px;
  color: var(--forest-text);
  font-size: 11px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.privacy-item__copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.privacy-item__title {
  font-size: 13.5px;
  font-weight: 650;
}

.privacy-item__desc {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.65;
}

.privacy-button {
  width: 100%;
  height: 44px;
  margin-top: 22px;
  font-size: 14px;
}
</style>
