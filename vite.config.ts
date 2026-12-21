import { defineConfig } from 'vite'
import UnoCSS from 'unocss/vite'
import uniModule from '@dcloudio/vite-plugin-uni'

// 包以 ESM 方式加载时，CJS 导出的 uni 插件位于 default.default；兼容两种加载形态。
const uni =
  (uniModule as unknown as { default?: typeof uniModule }).default ?? uniModule

// UnoCSS 负责原子类，页面骨架与主题样式以 src/styles/global.scss 中的 design tokens 为准。
export default defineConfig({
  plugins: [UnoCSS(), uni()],
})
