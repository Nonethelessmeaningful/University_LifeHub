/**
 * 统一轻提示，避免各页面直接耦合 uni.showToast 细节。
 * 在 H5 与微信小程序端均可用；文案保持简短。
 */
export function showToast(title: string, duration = 1800): void {
  uni.showToast({
    title,
    icon: 'none',
    duration,
    mask: false,
  })
}

/** 进入下一层操作时收起上一条轻提示，避免旧提示遮挡确认订单等内容。 */
export function hideToast(): void {
  uni.hideToast()
}
