import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface JAccountUser {
  displayName: string
  identityLabel: string
  campusLabel: string
  collegeLabel: string
  /** 演示用脱敏标识，不是实际学号。 */
  accountHint: string
}

/**
 * 汇报演示身份态：明确标记 demo，不接触或伪造成真实 jAccount 凭证。
 * 正式接入时在 loginWithJAccount() 内替换为 OAuth 授权码流程。
 */
export const useAuthStore = defineStore('auth', () => {
  const status = ref<'authenticated' | 'guest'>('authenticated')
  const isDemo = ref(true)
  const provider = ref<'jAccount'>('jAccount')
  const jAccountVerified = ref(true)
  const ssoStatus = ref<'pending_miniapp_auth'>('pending_miniapp_auth')
  const verifiedAt = ref(new Date().toISOString())
  const user = ref<JAccountUser>({
    displayName: '交大生活家',
    identityLabel: '在校师生',
    campusLabel: '闵行校区',
    collegeLabel: '上海交通大学',
    accountHint: 'jAccount · 2026',
  })

  function refreshDemoSession(): void {
    status.value = 'authenticated'
    jAccountVerified.value = true
    verifiedAt.value = new Date().toISOString()
  }

  return {
    status,
    isDemo,
    provider,
    jAccountVerified,
    ssoStatus,
    verifiedAt,
    user,
    refreshDemoSession,
  }
})
