export interface GeoPoint {
  latitude: number
  longitude: number
}

const EARTH_RADIUS_METERS = 6_371_000

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/**
 * Haversine 球面距离。演示中按校园地标的近似经纬度估算直线距离，
 * 后续接入高德 / 腾讯地图时替换为 SDK 的步行路线距离即可。
 */
export function haversineMeters(from: GeoPoint, to: GeoPoint): number {
  const lat1 = toRadians(from.latitude)
  const lat2 = toRadians(to.latitude)
  const deltaLat = toRadians(to.latitude - from.latitude)
  const deltaLng = toRadians(to.longitude - from.longitude)

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2
  const centralAngle = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return EARTH_RADIUS_METERS * centralAngle
}

export function estimateWalkMinutes(meters: number): number {
  // 校园步行平均按 78 m/min 计算，保留最短 1 分钟。
  return Math.max(1, Math.ceil(meters / 78))
}
