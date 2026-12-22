import { defineConfig, type Plugin } from 'vite'
import UnoCSS from 'unocss/vite'
import uniModule from '@dcloudio/vite-plugin-uni'

// 包以 ESM 方式加载时，CJS 导出的 uni 插件位于 default.default；兼容两种加载形态。
const uni =
  (uniModule as unknown as { default?: typeof uniModule }).default ?? uniModule

// UnoCSS 负责原子类，页面骨架与主题样式以 src/styles/global.scss 中的 design tokens 为准。
// GitHub Pages 项目站点部署在 /<repo>/ 子路径，由工作流显式传入 GITHUB_PAGES_BASE；
// 本地开发和原有预览命令不设置该变量，保持原行为。
const pagesBase = process.env.GITHUB_PAGES_BASE

/**
 * uni-app H5 的运行时会给 /static/** 自动拼 base，但编译模板中的纯字符串图标路径时
 * 又会先拼一次 base。页面部署在 /<repo>/ 时因此出现 /<repo>/<repo>/static 双前缀。
 * 仅在 Pages 构建时把编译器预拼的字符串还原为 /static/**，统一交给运行时处理；
 * 本地默认构建不走该插件，保持原有行为。
 */
function normalizeUniSubpathStaticAssets(base: string): Plugin {
  const normalizedBase = `/${base.replace(/^\/+|\/+$/g, '')}/`
  return {
    name: 'normalize-uni-subpath-static-assets',
    apply: 'build',
    enforce: 'post',
    renderChunk(code) {
      const compiledPrefix = `${normalizedBase}static/`
      if (!code.includes(compiledPrefix)) return null
      let nextCode = code
      for (const quote of ['"', "'", '`']) {
        nextCode = nextCode.split(`${quote}${compiledPrefix}`).join(`${quote}/static/`)
      }
      return nextCode === code ? null : { code: nextCode, map: null }
    },
  }
}

export default defineConfig({
  ...(pagesBase ? { base: pagesBase } : {}),
  plugins: [UnoCSS(), uni(), ...(pagesBase ? [normalizeUniSubpathStaticAssets(pagesBase)] : [])],
})
