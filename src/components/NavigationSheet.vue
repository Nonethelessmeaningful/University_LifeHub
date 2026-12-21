<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { hideToast, showToast } from '@/utils/feedback'
import { NAVIGATION_PROVIDERS, openNavigationLink } from '@/utils/navigation'
import { openModal, type ModalRegistration } from '@/utils/modal-a11y'
import type { NavigationOpenResult, NavigationPlace, NavigationProvider, NavigationProviderId } from '@/utils/navigation'

const navigation = useNavigationStore()
const panelRef = ref<HTMLElement | null>(null)
let registration: ModalRegistration | null = null
let mounted = false
let opening = false

const place = computed(() => navigation.place as NavigationPlace | null)
const selectedProvider = computed(
  () => NAVIGATION_PROVIDERS.find((item) => item.id === navigation.providerId) ?? NAVIGATION_PROVIDERS[0],
)

function registerModal(panel: HTMLElement | null): void {
  if (registration || !mounted || !panel) return
  registration = openModal(panel, () => navigation.close())
}

onMounted(() => {
  mounted = true
  registerModal(panelRef.value)
})

// 弹层由 v-if 按需出现；面板挂载或卸载时同步 H5 模态焦点栈。
watch(panelRef, (panel) => {
  if (panel) {
    registerModal(panel)
    return
  }
  registration?.close()
  registration = null
})

onBeforeUnmount(() => {
  mounted = false
  registration?.close()
  registration = null
})

function checkpoint(result: NavigationOpenResult, provider: NavigationProvider): void {
  if (!result.ok) {
    showToast(result.message ?? `${provider.name} 导航链接打开失败，请稍后重试`)
    return
  }
  showToast(result.message ?? `已在新窗口打开${provider.name}导航（演示坐标）`, 2600)
}

async function goNavigation(): Promise<void> {
  if (!place.value || opening) return
  opening = true
  const provider = selectedProvider.value
  const target = place.value
  hideToast()
  try {
    const result = await openNavigationLink(provider.id, target)
    checkpoint(result, provider)
  } catch {
    showToast('暂未找到可用的导航服务，请稍后重试')
  } finally {
    opening = false
  }
}

function copyAddress(): void {
  if (!place.value) return
  uni.setClipboardData({
    data: `${place.value.campusName} · ${place.value.address}`,
    success: () => showToast('地点已复制，可粘贴到地图 App'),
  })
}

function pickProvider(id: NavigationProviderId): void {
  navigation.selectProvider(id)
  if (!mounted) return
  hideToast()
}
</script>

<template>
  <view
    v-if="place && navigation.isSheetOpen"
    class="nav-layer"
    @click.self="navigation.close()"
    @touchmove.self.prevent
  >
    <view
      ref="panelRef"
      class="nav-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="查看店铺位置与校园导航"
      @click.stop
    >
      <view class="nav-sheet__grabber" aria-hidden="true" />
      <view class="nav-head">
        <view class="nav-head__copy">
          <text class="nav-head__eyebrow">CAMPUS ROUTE · 校园导航</text>
          <text class="nav-head__title">去店里，怎么走？</text>
        </view>
        <button class="nav-close pressable" aria-label="关闭位置与导航" @click="navigation.close()">
          <image class="nav-close__icon" src="/static/icons/close.png" mode="aspectFit" />
        </button>
      </view>

      <view class="nav-body no-scrollbar">
        <view class="nav-map" aria-hidden="true">
          <view class="nav-map__block nav-map__block--a" />
          <view class="nav-map__block nav-map__block--b" />
          <view class="nav-map__block nav-map__block--c" />
          <view class="nav-map__road nav-map__road--one" />
          <view class="nav-map__road nav-map__road--two" />
          <view class="nav-map__route" />
          <view class="nav-map__pin nav-map__pin--from"><text>你</text></view>
          <view class="nav-map__pin nav-map__pin--to">
            <image class="nav-map__pin-icon" src="/static/icons/pin-gold.png" mode="aspectFit" />
          </view>
          <view class="nav-map__labels">
            <text class="nav-map__tag">起点 · 当前校园地标</text>
            <text class="nav-map__tag nav-map__tag--end">目的地 · {{ place.walkMinutes }} 分钟步行</text>
          </view>
        </view>

        <view class="nav-place">
          <view class="nav-place__mark">
            <image class="nav-place__pin" src="/static/icons/pin-gold.png" mode="aspectFit" />
          </view>
          <view class="nav-place__copy">
            <text class="nav-place__name">{{ place.name }}</text>
            <text class="nav-place__address">{{ place.campusName }} · {{ place.address }}</text>
            <text class="nav-place__meta">距你{{ place.distanceText }} · 步行约 {{ place.walkMinutes }} 分钟</text>
          </view>
        </view>

        <view class="provider-head">
          <text class="provider-head__title">选择地图打开方式</text>
          <text class="provider-head__hint">外部链接 · 演示坐标</text>
        </view>
        <view class="provider-row" role="group" aria-label="地图导航服务">
          <button
            v-for="provider in NAVIGATION_PROVIDERS"
            :key="provider.id"
            class="provider-chip"
            :class="{ 'provider-chip--active': navigation.providerId === provider.id }"
            :aria-pressed="navigation.providerId === provider.id"
            @click="pickProvider(provider.id)"
          >
            <view class="provider-chip__dot" :style="{ backgroundColor: provider.accent }" />
            <view class="provider-chip__copy">
              <text class="provider-chip__name">{{ provider.name }}</text>
              <text class="provider-chip__en">{{ provider.en }}</text>
            </view>
            <view class="provider-chip__radio" />
          </button>
        </view>

        <view class="nav-actions">
          <button class="nav-go primary-button pressable" @click="goNavigation">
            <text>打开{{ selectedProvider.name }}导航</text>
            <text class="nav-go__arrow">↗</text>
          </button>
          <button class="nav-copy pressable" @click="copyAddress">
            <text>复制地址</text>
          </button>
        </view>

        <view class="nav-adapter-note">
          <view class="nav-adapter-note__spark">i</view>
          <text class="nav-adapter-note__text">
            导航服务当前为演示链接；校方地图 SDK 尚未接入，已通过 NavigationAdapter 预留替换位。
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.nav-layer {
  position: fixed;
  inset: 0;
  z-index: 160;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--scrim);
  animation: fade-in 0.18s ease both;
}

.nav-sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  max-height: 90dvh;
  overflow: hidden;
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: 28px 28px 0 0;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 -18px 60px rgba(8, 22, 16, 0.24);
  animation: sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.nav-sheet__grabber {
  position: absolute;
  top: 8px;
  left: 50%;
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--line-strong);
  transform: translateX(-50%);
}

.nav-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 24px 20px 12px 22px;
}

.nav-head__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nav-head__eyebrow {
  color: var(--accent-strong);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.16em;
  line-height: 1.4;
}

.nav-head__title {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.28;
}

.nav-close {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface-raised);
}

.nav-close__icon {
  width: 18px;
  height: 18px;
}

.nav-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 22px calc(18px + var(--safe-bottom));
}

.nav-map {
  position: relative;
  height: 144px;
  margin-bottom: 14px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: #e9efe3;
}

.nav-map__block {
  position: absolute;
  border-radius: 8px;
  background: rgba(255, 253, 248, 0.68);
  box-shadow: inset 0 0 0 1px rgba(27, 48, 40, 0.04);
}

.nav-map__block--a { top: 12px; left: 15px; width: 82px; height: 38px; }
.nav-map__block--b { top: 14px; right: 24px; width: 110px; height: 46px; }
.nav-map__block--c { bottom: 10px; right: 40px; width: 95px; height: 34px; }

.nav-map__road {
  position: absolute;
  height: 10px;
  background: #d7e0d0;
  transform: rotate(-9deg);
}

.nav-map__road--one { top: 58px; left: -20px; width: 125%; }
.nav-map__road--two { top: 75px; right: -20px; width: 82%; transform: rotate(23deg); }

.nav-map__route {
  position: absolute;
  top: 74px;
  left: 68px;
  width: 190px;
  height: 2px;
  background: repeating-linear-gradient(90deg, var(--forest) 0 7px, transparent 7px 12px);
  opacity: 0.65;
  transform: rotate(-13deg);
}

.nav-map__pin {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  box-shadow: 0 5px 12px rgba(26, 53, 42, 0.2);
}

.nav-map__pin--from {
  bottom: 42px;
  left: 48px;
  border: 2px solid var(--surface);
  background: var(--forest);
  color: var(--on-forest);
  font-size: 11px;
  font-weight: 800;
}

.nav-map__pin--to {
  top: 37px;
  right: 57px;
  width: 42px;
  height: 42px;
  background: var(--surface);
}

.nav-map__pin-icon { width: 21px; height: 21px; }

.nav-map__labels { position: absolute; inset: 0; pointer-events: none; }

.nav-map__tag {
  position: absolute;
  bottom: 10px;
  left: 12px;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.88);
  color: var(--ink-soft);
  font-size: 9px;
  font-weight: 600;
}

.nav-map__tag--end { right: 12px; left: auto; bottom: 14px; }

.nav-place {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  margin-bottom: 16px;
  padding: 12px 13px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface-raised);
}

.nav-place__mark {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 35px;
  height: 35px;
  border-radius: 11px;
  background: var(--gold-soft);
}

.nav-place__pin { width: 17px; height: 17px; }

.nav-place__copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.nav-place__name { font-size: 15px; font-weight: 800; line-height: 1.35; }
.nav-place__address { color: var(--muted); font-size: 11px; line-height: 1.45; }
.nav-place__meta { color: var(--forest-text); font-size: 11px; font-weight: 700; line-height: 1.45; }

.provider-head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 2px 8px; }
.provider-head__title { font-size: 13px; font-weight: 800; }
.provider-head__hint { color: var(--muted); font-size: 10px; }

.provider-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }

.provider-chip {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-height: 74px;
  padding: 10px 9px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: var(--surface-raised);
  text-align: left;
}

.provider-chip--active {
  border-color: var(--forest);
  background: var(--forest-soft);
  box-shadow: 0 6px 14px rgba(29, 75, 59, 0.09);
}

.provider-chip__dot { width: 9px; height: 9px; border-radius: 50%; }
.provider-chip__copy { display: flex; flex-direction: column; gap: 1px; }
.provider-chip__name { font-size: 12px; font-weight: 800; line-height: 1.4; }
.provider-chip__en { color: var(--muted); font-size: 8px; font-weight: 700; letter-spacing: 0.06em; }
.provider-chip__radio {
  position: absolute;
  top: 10px;
  right: 9px;
  width: 12px;
  height: 12px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
}
.provider-chip--active .provider-chip__radio { border-color: var(--forest); box-shadow: inset 0 0 0 3px var(--forest-soft); background: var(--forest); }

.nav-actions { display: flex; gap: 9px; align-items: stretch; }
.nav-go { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 50px; border-radius: 16px; font-size: 15px; font-weight: 800; }
.nav-go__arrow { font-size: 19px; line-height: 1; }
.nav-copy { flex: none; min-width: 86px; padding: 0 13px; border: 1px solid var(--line-strong); border-radius: 16px; color: var(--ink-soft); font-size: 12px; font-weight: 700; }

.nav-adapter-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 12px;
  padding: 10px 11px;
  border: 1px dashed var(--line-strong);
  border-radius: 13px;
  background: var(--bg-soft);
}
.nav-adapter-note__spark { flex: none; display: flex; align-items: center; justify-content: center; width: 17px; height: 17px; border-radius: 50%; background: var(--gold-soft); color: var(--sun); font-family: var(--font-display); font-size: 11px; font-weight: 800; }
.nav-adapter-note__text { color: var(--muted); font-size: 10.5px; line-height: 1.65; }

/* Apple-style surface pass */
.nav-sheet { border: 1px solid rgba(255, 255, 255, 0.75); background: #ffffff; box-shadow: 0 -12px 48px rgba(0, 0, 0, 0.12); }
.nav-sheet__grabber { background: rgba(0, 0, 0, 0.16); }
.nav-head { padding: 23px 20px 15px 22px; }
.nav-head__eyebrow { color: var(--muted); font-family: var(--font-display); font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
.nav-head__title { font-family: var(--font-display); font-size: 24px; font-weight: 750; letter-spacing: -0.03em; }
.nav-close { border: 0; background: var(--fill); }
.nav-close__icon { filter: grayscale(1) brightness(0.35); opacity: 0.7; }
.nav-map { border-color: transparent; border-radius: 20px; background: linear-gradient(135deg, #e8f1ed, #f1f6f3); }
.nav-map__block { background: rgba(255, 255, 255, 0.72); }
.nav-place { border: 0; border-radius: 18px; background: var(--fill); }
.nav-place__mark { background: var(--forest-soft); }
.nav-place__pin { filter: hue-rotate(85deg) saturate(0.8); }
.nav-place__meta { color: var(--forest); }
.provider-head__title { font-size: 15px; font-weight: 650; }
.provider-head__hint { font-size: 11px; }
.provider-chip { border-color: transparent; border-radius: 16px; background: var(--fill); }
.provider-chip--active { border-color: var(--forest); background: #ffffff; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06); }
.provider-chip__dot { display: none; }
.provider-chip__name { font-family: var(--font-display); font-size: 14px; font-weight: 650; }
.provider-chip__en { font-size: 9px; font-weight: 500; letter-spacing: 0.02em; }
.provider-chip__radio { top: 12px; right: 10px; border-color: rgba(0, 0, 0, 0.15); }
.provider-chip--active .provider-chip__radio { border-color: var(--forest); background: var(--forest); box-shadow: inset 0 0 0 3px #ffffff; }
.nav-go { min-height: 52px; border-radius: 999px; font-family: var(--font-display); font-size: 15px; font-weight: 650; background: var(--forest); }
.nav-copy { min-height: 52px; border: 0; border-radius: 999px; background: var(--fill); color: var(--ink); font-family: var(--font-display); font-size: 14px; font-weight: 550; }
.nav-adapter-note { border: 0; border-radius: 14px; background: var(--fill); }
.nav-adapter-note__spark { display: none; }
.nav-adapter-note__text { font-size: 11px; line-height: 1.6; }
</style>
