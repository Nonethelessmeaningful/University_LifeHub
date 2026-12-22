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
 * uni-app 的模板会把 /static/** 原样写进 H5 JavaScript；设置 Vite base 后它们仍不会
 * 自动带项目子路径。仅在 Pages 构建时统一补上 /<repo>/，避免部署后图片、图标 404。
 */
function githubPagesStaticAssets(base: string): Plugin {
  const normalizedBase = `/${base.replace(/^\/+|\/+$/g, '')}/`
  return {
    name: 'github-pages-static-assets',
    apply: 'build',
    enforce: 'post',
    renderChunk(code) {
      if (!code.includes('/static/')) return null
      return {
        code: code.replace(/(["'\`])\/static\//g, `$1${normalizedBase}static/`),
        map: null,
      }
    },
  }
}

export default defineConfig({
  ...(pagesBase ? { base: pagesBase } : {}),
  plugins: [UnoCSS(), uni(), ...(pagesBase ? [githubPagesStaticAssets(pagesBase)] : [])],
})
