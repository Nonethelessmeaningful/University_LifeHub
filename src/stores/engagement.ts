import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AfterSaleReason, AfterSaleTicket, UserComment } from '@/types/account'

const FAVORITES_KEY = 'jiaowoxuan:favorite-shops'
const LIKES_KEY = 'jiaowoxuan:liked-reviews'
const COMMENTS_KEY = 'jiaowoxuan:user-comments'
const AFTER_SALE_KEY = 'jiaowoxuan:after-sale-tickets'

const seedComments: UserComment[] = [
  {
    id: 'user-comment-seed-yican',
    orderId: 'seed-order-yican',
    shopId: 'mh-yican-selfselect',
    shopName: '一餐二楼自选',
    rating: 5,
    content: '红烧肉软糯入味，番茄炒蛋很下饭。错峰来几乎不用等，是最近的高频食堂。',
    tags: ['分量足', '家常味'],
    createdAt: '2026-12-20T04:55:00.000Z',
    likes: 12,
  },
]

function readArray<T>(key: string, fallback: T[]): T[] {
  try {
    const saved = uni.getStorageSync(key)
    return Array.isArray(saved) ? (saved as T[]) : fallback
  } catch {
    return fallback
  }
}

function writeArray<T>(key: string, value: T[]): void {
  try {
    uni.setStorageSync(key, value)
  } catch {
    // 存储不可用时仅保留在当前会话。
  }
}

export const useEngagementStore = defineStore('engagement', () => {
  const favoriteShopIds = ref<string[]>(readArray(FAVORITES_KEY, ['mh-yulan-bakery', 'mh-hale-lemon-tea']))
  const likedReviewIds = ref<string[]>(readArray(LIKES_KEY, []))
  const comments = ref<UserComment[]>(
    readArray(COMMENTS_KEY, seedComments.map((comment) => ({ ...comment, tags: [...comment.tags] }))),
  )
  const afterSaleTickets = ref<AfterSaleTicket[]>(readArray(AFTER_SALE_KEY, []))

  function isFavorite(shopId: string): boolean {
    return favoriteShopIds.value.includes(shopId)
  }

  /** 返回切换后的收藏状态。 */
  function toggleFavorite(shopId: string): boolean {
    if (isFavorite(shopId)) {
      favoriteShopIds.value = favoriteShopIds.value.filter((id) => id !== shopId)
      writeArray(FAVORITES_KEY, favoriteShopIds.value)
      return false
    }
    favoriteShopIds.value = [shopId, ...favoriteShopIds.value]
    writeArray(FAVORITES_KEY, favoriteShopIds.value)
    return true
  }

  function isReviewLiked(reviewId: string): boolean {
    return likedReviewIds.value.includes(reviewId)
  }

  /** 返回切换后的点赞状态。 */
  function toggleReviewLike(reviewId: string): boolean {
    if (isReviewLiked(reviewId)) {
      likedReviewIds.value = likedReviewIds.value.filter((id) => id !== reviewId)
      writeArray(LIKES_KEY, likedReviewIds.value)
      return false
    }
    likedReviewIds.value = [...likedReviewIds.value, reviewId]
    writeArray(LIKES_KEY, likedReviewIds.value)
    return true
  }

  function commentForOrder(orderId: string): UserComment | undefined {
    return comments.value.find((comment) => comment.orderId === orderId)
  }

  function commentsForShop(shopId: string): UserComment[] {
    return comments.value.filter((comment) => comment.shopId === shopId)
  }

  function submitComment(input: {
    orderId: string
    shopId: string
    shopName: string
    rating: number
    content: string
    tags: string[]
  }): UserComment | null {
    const content = input.content.trim()
    if (!input.orderId || !content || commentForOrder(input.orderId)) return null
    const comment: UserComment = {
      id: `user-comment-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderId: input.orderId,
      shopId: input.shopId,
      shopName: input.shopName,
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      content: content.slice(0, 240),
      tags: [...new Set(input.tags)].slice(0, 4),
      createdAt: new Date().toISOString(),
      likes: 0,
    }
    comments.value = [comment, ...comments.value].slice(0, 60)
    writeArray(COMMENTS_KEY, comments.value)
    return comment
  }

  function afterSaleForOrder(orderId: string): AfterSaleTicket | undefined {
    return afterSaleTickets.value.find((ticket) => ticket.orderId === orderId)
  }

  function createAfterSale(input: { orderId: string; reason: AfterSaleReason; note: string }): AfterSaleTicket | null {
    if (!input.orderId || afterSaleForOrder(input.orderId)) return null
    const ticket: AfterSaleTicket = {
      id: `after-sale-${Date.now()}`,
      orderId: input.orderId,
      reason: input.reason,
      note: input.note.trim().slice(0, 200),
      status: 'received',
      createdAt: new Date().toISOString(),
    }
    afterSaleTickets.value = [ticket, ...afterSaleTickets.value].slice(0, 40)
    writeArray(AFTER_SALE_KEY, afterSaleTickets.value)
    return ticket
  }

  function resetEngagement(): void {
    favoriteShopIds.value = ['mh-yulan-bakery', 'mh-hale-lemon-tea']
    likedReviewIds.value = []
    comments.value = seedComments.map((comment) => ({ ...comment, tags: [...comment.tags] }))
    afterSaleTickets.value = []
    for (const key of [FAVORITES_KEY, LIKES_KEY, COMMENTS_KEY, AFTER_SALE_KEY]) {
      try {
        uni.removeStorageSync(key)
      } catch {
        // 忽略存储不可用；内存状态已恢复。
      }
    }
  }

  return {
    favoriteShopIds,
    likedReviewIds,
    comments,
    afterSaleTickets,
    isFavorite,
    toggleFavorite,
    isReviewLiked,
    toggleReviewLike,
    commentForOrder,
    commentsForShop,
    submitComment,
    afterSaleForOrder,
    createAfterSale,
    resetEngagement,
  }
})
