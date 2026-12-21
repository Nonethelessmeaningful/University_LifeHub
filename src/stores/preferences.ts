import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AppLanguage, AppPreferences, PaymentMethod } from '@/types/account'

const STORAGE_KEY = 'jiaowoxuan:preferences'

const defaults = (): AppPreferences => ({
  language: 'zh-CN',
  paymentMethod: 'campus_card',
  campusCardFirst: true,
})

function restorePreferences(): AppPreferences {
  try {
    const saved = uni.getStorageSync(STORAGE_KEY) as Partial<AppPreferences> | string
    if (!saved || typeof saved !== 'object') return defaults()
    const language: AppLanguage = saved.language === 'en-US' ? 'en-US' : 'zh-CN'
    const paymentMethod: PaymentMethod = ['campus_card', 'wechat', 'alipay'].includes(
      String(saved.paymentMethod),
    )
      ? (saved.paymentMethod as PaymentMethod)
      : 'campus_card'
    return {
      language,
      paymentMethod,
      campusCardFirst: saved.campusCardFirst !== false,
    }
  } catch {
    return defaults()
  }
}

export const usePreferencesStore = defineStore('preferences', () => {
  const initial = restorePreferences()
  const language = ref<AppLanguage>(initial.language)
  const paymentMethod = ref<PaymentMethod>(initial.paymentMethod)
  const campusCardFirst = ref(initial.campusCardFirst)

  function persist(): void {
    try {
      uni.setStorageSync(STORAGE_KEY, {
        language: language.value,
        paymentMethod: paymentMethod.value,
        campusCardFirst: campusCardFirst.value,
      } satisfies AppPreferences)
    } catch {
      // 隐私模式或配额不足时，设置保存在当前会话内。
    }
  }

  function setLanguage(next: AppLanguage): void {
    language.value = next
    persist()
  }

  function setPaymentMethod(next: PaymentMethod): void {
    paymentMethod.value = next
    persist()
  }

  function setCampusCardFirst(next: boolean): void {
    campusCardFirst.value = next
    persist()
  }

  function resetPreferences(): void {
    const next = defaults()
    language.value = next.language
    paymentMethod.value = next.paymentMethod
    campusCardFirst.value = next.campusCardFirst
    persist()
  }

  return {
    language,
    paymentMethod,
    campusCardFirst,
    setLanguage,
    setPaymentMethod,
    setCampusCardFirst,
    resetPreferences,
  }
})
