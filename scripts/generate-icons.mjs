/**
 * 从 Lucide（ISC License）线性图标生成 4x PNG 小图标。
 * Uni-app 在微信小程序端对 SVG 的支持不一致，PNG 是最稳妥的跨端选择。
 */
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lucideDir = path.join(root, 'node_modules', 'lucide-static', 'icons')
const outDir = path.join(root, 'src', 'static', 'icons')
const size = 96

const colors = {
  ink: '#263A32',
  muted: '#766C5D',
  cream: '#FFF8EA',
  gold: '#E8B37A',
  star: '#D58A28',
  food: '#A64430',
  study: '#315D8B',
  clinic: '#1F6F59',
  print: '#85591F',
  forest: '#1F4738',
  tabMuted: '#786F62',
}

/** [lucide 名称, 输出名称, 颜色 key, 是否填充] */
const icons = [
  ['search', 'search', 'ink'],
  ['map-pin', 'pin-gold', 'gold'],
  ['map-pin', 'pin-ink', 'ink'],
  ['chevron-down', 'chevron-down-cream', 'cream'],
  ['chevron-down', 'chevron-down-ink', 'muted'],
  ['chevron-right', 'chevron-right-muted', 'muted'],
  ['x', 'close', 'ink'],
  ['star', 'star', 'star', true],
  ['sparkles', 'sparkles-gold', 'gold'],
  ['check', 'check-forest', 'forest'],
  ['clock', 'clock-muted', 'muted'],
  ['utensils', 'service-food', 'food'],
  ['book-open', 'service-study', 'study'],
  ['stethoscope', 'service-clinic', 'clinic'],
  ['printer', 'service-print', 'print'],
  ['home', 'tab-home', 'tabMuted'],
  ['home', 'tab-home-active', 'forest'],
  ['compass', 'tab-explore', 'tabMuted'],
  ['compass', 'tab-explore-active', 'forest'],
  ['user-round', 'tab-me', 'tabMuted'],
  ['user-round', 'tab-me-active', 'forest'],
  ['shopping-bag', 'shopping-bag-cream', 'cream'],
  ['arrow-up-right', 'arrow-up-right-ink', 'ink'],
]

await mkdir(outDir, { recursive: true })

for (const [source, target, colorKey, filled = false] of icons) {
  const color = colors[colorKey]
  let svg = await readFile(path.join(lucideDir, `${source}.svg`), 'utf8')
  svg = svg
    .replace('width="24"', `width="${size}"`)
    .replace('height="24"', `height="${size}"`)
    .replaceAll('currentColor', color)
  if (filled) svg = svg.replace('fill="none"', `fill="${color}"`)

  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `${target}.png`))
}

console.log(`[icons] generated ${icons.length} PNG icons → src/static/icons`)
