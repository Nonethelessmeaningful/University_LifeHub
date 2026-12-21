import type {
  Campus,
  CampusArea,
  CampusId,
  CampusLifeData,
  Product,
  Review,
  ServiceNotice,
  Shop,
} from '@/types/domain'
import rawData from './campus-life.json'

/**
 * 所有演示数据集中在本目录。
 * 后续接入真实后端时，仅需将页面消费的 mock 选择器替换为 API 请求。
 */
export const campusLifeData = rawData as unknown as CampusLifeData

export const campuses: Campus[] = campusLifeData.campuses
export const areas: CampusArea[] = campusLifeData.areas
export const shops: Shop[] = campusLifeData.shops
export const products: Product[] = campusLifeData.products
export const reviews: Review[] = campusLifeData.reviews
export const serviceNotices: ServiceNotice[] = campusLifeData.services

export function getCampusById(campusId: CampusId): Campus {
  return campuses.find((campus) => campus.id === campusId) ?? campuses[0]
}

export function getAreaById(areaId: string): CampusArea | undefined {
  return areas.find((area) => area.id === areaId)
}

export function getProductsByShop(shopId: string): Product[] {
  return products.filter((product) => product.shopId === shopId)
}

export function getReviewsByShop(shopId: string): Review[] {
  return reviews
    .filter((review) => review.shopId === shopId)
    .sort((a, b) => b.likes - a.likes)
}

export function getServiceNotice(key: ServiceNotice['key']): ServiceNotice | undefined {
  return serviceNotices.find((service) => service.key === key)
}

export function getCategoryNames(categoryIds: string[]): string[] {
  return categoryIds
    .map((id) => campusLifeData.categories.find((category) => category.id === id)?.name)
    .filter((name): name is string => Boolean(name))
}
