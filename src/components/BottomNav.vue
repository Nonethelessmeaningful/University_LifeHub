<script setup lang="ts">
const props = defineProps<{
  active: 'home' | 'profile'
}>()

const emit = defineEmits<{
  (event: 'pick'): void
}>()

function scrollTop(): void {
  uni.pageScrollTo({ scrollTop: 0, duration: 260 })
}

function goHome(): void {
  if (props.active === 'home') {
    scrollTop()
    return
  }
  uni.reLaunch({ url: '/pages/index/index' })
}

function goProfile(): void {
  if (props.active === 'profile') {
    scrollTop()
    return
  }
  uni.reLaunch({ url: '/pages/my/index' })
}
</script>

<template>
  <view class="bottom-nav-wrap">
    <view class="bottom-nav" role="tablist" aria-label="主导航">
      <button
        class="nav-item"
        :class="{ 'nav-item--active': active === 'home' }"
        :aria-selected="active === 'home'"
        aria-label="首页"
        @click="goHome"
      >
        <image
          class="nav-item__icon"
          :src="active === 'home' ? '/static/icons/tab-home-active.png' : '/static/icons/tab-home.png'"
          mode="aspectFit"
        />
        <text class="nav-item__label">首页</text>
      </button>

      <button class="nav-item" aria-label="点单：去校园好店" @click="emit('pick')">
        <image class="nav-item__icon" src="/static/icons/tab-explore.png" mode="aspectFit" />
        <text class="nav-item__label">点单</text>
      </button>

      <button
        class="nav-item"
        :class="{ 'nav-item--active': active === 'profile' }"
        :aria-selected="active === 'profile'"
        aria-label="我的"
        @click="goProfile"
      >
        <image
          class="nav-item__icon"
          :src="active === 'profile' ? '/static/icons/tab-me-active.png' : '/static/icons/tab-me.png'"
          mode="aspectFit"
        />
        <text class="nav-item__label">我的</text>
      </button>
    </view>
  </view>
</template>

<style scoped>
.bottom-nav-wrap {
  position: fixed;
  bottom: 0;
  left: 50%;
  z-index: 30;
  width: 100%;
  max-width: 480px;
  transform: translateX(-50%);
  pointer-events: none;
}

.bottom-nav {
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  min-height: 62px;
  padding: 4px 22px calc(4px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--tab-bg);
  box-shadow: 0 -4px 20px rgba(24, 28, 36, 0.04);
  backdrop-filter: blur(22px) saturate(1.4);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  pointer-events: auto;
}

.nav-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  min-height: 52px;
  gap: 2px;
  border-radius: 12px;
  color: var(--muted);
}

.nav-item__icon {
  width: 24px;
  height: 24px;
  opacity: 0.86;
}

.nav-item__label {
  font-size: 11px;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: 0;
}

.nav-item--active {
  color: var(--forest-text);
}

.nav-item--active .nav-item__icon {
  opacity: 1;
}

.nav-item--active .nav-item__label {
  font-weight: 600;
}
</style>
