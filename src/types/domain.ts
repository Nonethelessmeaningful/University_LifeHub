export type CampusId = 'minhang' | 'xuhui'

export type BusinessType = 'dining' | 'tea' | 'bakery' | 'light_meal' | 'noodle' | 'cafe'

export type FeedSort = 'smart' | 'nearby' | 'rating' | 'discount'

export type ServiceKey = 'food' | 'study' | 'clinic' | 'care'

export type ServiceIconKey = 'food' | 'study' | 'clinic' | 'print'

export type ServiceTone = 'tomato' | 'sky' | 'mint' | 'sun'

export type ShopService = 'dine_in' | 'pickup' | 'delivery'

export interface Campus {
  id: CampusId
  shortName: string
  name: string
  englishName: string
  address: string
  defaultAreaId: string
}

export interface CampusArea {
  id: string
  campusId: CampusId
  /** 例如：闵行校区-大活 */
  name: string
  shortName: string
  description: string
  longitude: number
  latitude: number
}

export interface Category {
  id: string
  name: string
}

export interface StudentDiscount {
  kind: 'percentage' | 'fixed' | 'bundle' | 'gift'
  /** 卡片上的短文案，例如：午市 8.8 折 */
  shortLabel: string
  /** 详情内的完整说明 */
  label: string
  detail: string
  /** “折扣优先”排序用；仅用于演示 */
  sortWeight: number
  studentOnly: boolean
}

export interface ShopQuote {
  text: string
  author: string
}

export interface Shop {
  id: string
  campusId: CampusId
  areaId: string
  name: string
  subtitle: string
  businessType: BusinessType
  categoryIds: string[]
  cuisines: string[]
  rating: number
  ratingCount: number
  monthlySales: number
  /** 参考人均（分）；仅用于详情事实栏，不等同于商品起价 */
  averageSpendCents: number
  coverImage: string
  /** 封面宽高比：width / height，用于跨端稳定的瀑布流占位 */
  coverAspect: number
  coverAlt: string
  tags: string[]
  discount: StudentDiscount
  searchTerms: string[]
  highlights: string[]
  address: string
  hours: string
  recommendScore: number
  quote: ShopQuote
  services: ShopService[]
}

export interface SpecOption {
  name: string
  priceDeltaCents: number
  soldOut?: boolean
}

export interface SpecGroup {
  name: string
  required: boolean
  options: SpecOption[]
}

export interface Product {
  id: string
  shopId: string
  section: string
  name: string
  description: string
  priceCents: number
  originalPriceCents?: number
  badge?: string
  specGroups: SpecGroup[]
}

export interface Review {
  id: string
  shopId: string
  author: string
  identity: string
  avatarInitial: string
  rating: number
  content: string
  tags: string[]
  createdAt: string
  likes: number
}

export interface ServiceNotice {
  key: ServiceKey
  label: string
  icon: ServiceIconKey
  tone: ServiceTone
  title: string
  notice: string
  description: string
  features: string[]
  footnote: string
}

export interface MockMeta {
  version: string
  dataNature: 'mock'
  updatedAt: string
  disclaimer: string
  priceUnit: 'CNY_CENT'
  coordinateNotice: string
}

export interface CampusLifeData {
  meta: MockMeta
  campuses: Campus[]
  areas: CampusArea[]
  categories: Category[]
  shops: Shop[]
  products: Product[]
  reviews: Review[]
  services: ServiceNotice[]
}

export interface ShopWithDistance extends Shop {
  /** 店内可选商品的最低起价（分），由商品数据计算，不持久化 */
  priceFromCents: number
  distanceMeters: number
  distanceText: string
  walkMinutes: number
  areaName: string
  products: Product[]
  featuredReview?: Review
}

export interface SortOption {
  value: FeedSort
  label: string
}
