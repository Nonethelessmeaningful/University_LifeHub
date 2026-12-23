# 交我选 · 交大生活汇（暂定）

> **把校园，吃明白。**  
> 面向上海交大校园生活的 Uni-app MVP Demo。v0.3.0 完成 Apple HIG 极简视觉改版，并打通「首页发现 → 店铺点单 → 分类联动 → 规格配置 → 购物车 → 确认结算 → 全屏绿色取餐码 → 个人中心取餐码留存」核心演示闭环。

> **演示声明**：这是前端先行、本地高保真 Mock 的可运行原型，不是已上线的校园服务。门店、价格、销量、评分、优惠、取餐码均为演示数据；jAccount 成功态和「交我办微应用接入认证中」仅为界面演示与规划入口，不代表学校官方认证、授权或背书。未接入真实支付、定位、校方接口或后端数据库。

## 在线预览

**GitHub Pages（H5 静态演示）**：<https://nonethelessmeaningful.github.io/University_LifeHub/>

直接点开即可体验；手机浏览器与桌面浏览器均可访问。GitHub Pages 托管的是 Uni-app 构建出的 H5 版本，不是微信小程序；所有数据仍是浏览器本地的演示数据，不会上传到后端。

- 部署方式：GitHub Actions 工作流 [.github/workflows/deploy-pages.yml](./.github/workflows/deploy-pages.yml) 在每次推送到 `main` 后自动 `npm ci`、构建 H5 并发布 `dist/build/h5`。
- 子路径处理：Pages 项目站点位于 `/University_LifeHub/`；`GITHUB_PAGES_BASE` 仅在 Pages 构建时注入 Vite base，同时还原 uni-app 编译器预先拼接的模板图标路径，统一由运行时补全 base，避免出现 `/<repo>/<repo>/static/` 双前缀。
- 本地验收命令见下方「快速开始」与「自动化验收」，默认地址仍为 `http://127.0.0.1:4173/`。

## 立项汇报演示稿

基于「百廿红」模板、Apple 极简浅色语言与 `apple-design` 规范制作的 21 页汇报稿，含五个板块：**产品现状与人群、未来路线与三方价值、十种校园场景、先例与差异（对比页留白）、首轮资金与校方企业对接**。

- [可编辑 PPTX](./docs/presentation/交我选_百廿红_立项汇报.pptx) · [PDF 放映备份](./docs/presentation/交我选_百廿红_立项汇报.pdf) · [离线 HTML 预览](./docs/presentation/交我选_百廿红_立项汇报.html)
- [演示讲稿与操作指南](./docs/presentation/演示讲稿与操作指南.md)：可直接照着讲的分段时间、Q&A 与演示路线。
- [dsh-ppt 可编辑工程](./docs/presentation/交我选_百廿红_立项汇报.json)；每页附演讲备注，21 页均有淡入切换。设计上保留交大红、校徽与墨线底纹，正文用暖纸白、留白和统一网格，产品截图采用 H5 实机画面。

## 一眼看全貌

| 首页 · 简洁发现 | 店铺点单 · 左类右品 | 规格配置 · 杯型/甜度/冰度 | 购物车 · 底部浮层 |
| --- | --- | --- | --- |
| <img src="./docs/screenshots/01-home.png" width="190" alt="Apple 风格首页" /> | <img src="./docs/screenshots/02-shop-detail.png" width="190" alt="店铺详情与点单页" /> | <img src="./docs/screenshots/04-spec-configurator.png" width="190" alt="规格配置弹窗" /> | <img src="./docs/screenshots/05-cart-overlay.png" width="190" alt="购物车浮层" /> |
| **确认取餐信息** | **全屏绿色交大校内取餐码** | **个人中心 · jAccount 成功态** | **我的取餐码 / 交我办预留徽标** |
| <img src="./docs/screenshots/06-checkout-sheet.png" width="190" alt="模拟结算确认" /> | <img src="./docs/screenshots/07-pickup-success.png" width="190" alt="全屏绿色取餐凭证" /> | <img src="./docs/screenshots/08-profile-login-and-pass.png" width="190" alt="jAccount 演示成功卡与交我办认证中徽标" /> | <img src="./docs/screenshots/dark-profile.png" width="190" alt="深色个人中心" /> |

更多实机截图见 [演示截图目录](./docs/screenshots)：包含导航抽屉、收藏、订单历史、深色模式，以及 320 / 768 宽度回归图。

## v0.3.0 演示闭环

### 1. 首页 · 轻量发现
- 两校区切换（闵行 7 家、徐汇 5 家），搜索热词、空态引导、四种排序（综合 / 距离 / 评分 / 折扣）；出发点决定步行距离估算。
- 白色留白、黑灰文字层级、单一深绿强调色与圆角卡片；瀑布流按封面宽高比错落排布。
- 点击任意店铺进入独立路由 `/pages/shop/detail?id=<shopId>`；底部 Tab 统一为 首页 / 点单 / 我的。

### 2. 店铺详情与点单 · `src/pages/shop/detail.vue`
- 顶部品牌字标、店铺状态与导航胶囊；封面、评分月售、步行分钟、优惠徽标。
- **左分类右商品联动**：左侧分类切换时右侧 `scroll-view` 平滑定位，右侧滚动反向更新激活分类。
- 商品行含图片、卖点、规格摘要、划线价、实价与加号；茶饮提供 **杯型 / 甜度 / 冰度** 规格选择，支持必选 / 可选、售罄禁用、份数 1–20、实时加价。
- `ProductConfigurator` 规格弹层、`CartDrawer` Apple 风格购物车浮层、`OrderCheckout` 结算确认层依次接管；`PickupSuccess` 提交订单后切换为整屏绿色凭证。

### 3. 模拟结算与全屏取餐码
- 结算页可选择堂食 / 到店自取 / 校园配送，实时数量加减、移除、商品小计、备餐时间与合计。
- 点击「确认下单 · 生成取餐码」后生成以 `MH-` / `XH-` 开头的 6 位校园取餐号（如 `MH-198199`），展示米白票面、模拟核销图案、取餐时间、店铺与商品明细；不扣款、不向档口发单。
- 凭证写入本地 Pinia 持久状态，可从「我的取餐码」回看重开；支持「留在店铺」「继续逛逛」。

### 4. 个人中心与校方生态入口 · `src/pages/my/index.vue`
- **jAccount 演示成功卡**：交大红底、金色成功印记、圆形校印风格 Demo 图章（非官方校徽）、认证成功标识、演示声明与会话时间。
- 醒目「**交我办微应用接入认证中**」专属徽标，体现后续成为校方微应用的入口潜力；点击可查看接入规划。
- 账户数据概览（待取餐 / 累计订单 / 可用卡券）、我的工具（订单、卡券、收藏、设置）、我的取餐码与四项即将上线的校方服务。

### 5. 账户工具页
- `/pages/account/history`：订单历史与筛选，可打开历史取餐码。
- `/pages/account/favorites`：收藏门店 / 点赞评价，收藏卡操作区不与距离重叠。
- `/pages/account/benefits`：演示卡券与发票入口。
- `/pages/account/settings`：语言、默认支付方式、校园卡偏好、隐私摘要与重置演示数据。

### 6. 定位与导航 · 可交互外链预留
- 详情页地址 / 导航按钮打开 Apple 风格底部导航抽屉：展示校园示意路线、起点地标、距离与步行时间。
- 支持高德 / 百度 / 腾讯地图单选打开真实外链，及复制地址；地图链接由地标演示坐标经 `NavigationAdapter` 生成，不采集设备定位。
- 校方地图 SDK 尚未接入；预留替换点位于 `src/stores/navigation.ts` 与 `src/utils/navigation.ts`。

## 设计与技术

| 层 | 实现 |
| --- | --- |
| 跨端 | Uni-app（`@dcloudio/uni-app` 3.0.0-5030920261208003）+ Vue 3 `<script setup>` + TypeScript + Pinia 2.3 |
| 视觉 | Apple HIG 方向：系统字体、浅灰分组表面、白色卡片、圆角胶囊、细分隔线、克制的红/绿强调；完整深色模式；移动端优先、宽屏 H5 480px 居中 |
| 动效与适配 | 按压反馈、弹层入场、焦点样式、H5 键盘按钮语义与焦点管理；小程序条件编译隔离 |
| 数据 | 本地 JSON：2 校区、11 地标、7 类目、12 店铺、28 商品、13 评价、4 服务预告 |
| 金额 | 全链路整数「分」，规格加价在 store 内按商品定义重算，金额不信任 UI 输入 |
| 构建验证 | Vite 5.2.8 + uni 插件；`vue-tsc --noEmit`；Playwright 驱动真实 Chrome 对 H5 产物做端到端验收 |

### 状态管理（Pinia）

| Store | 文件 | 职责 |
| --- | --- | --- |
| `useCampusStore` | `src/stores/campus.ts` | 校区、出发点、关键词、排序；派生门店列表、距离；派生 `priceFromCents` 与 `featuredReview` |
| `useCartStore` | `src/stores/cart.ts` | 交易唯一状态源：绑定店铺、加购合并、规格重算、购物车/结算流、生成并持久化取餐凭证 |
| `useNavigationStore` | `src/stores/navigation.ts` | 地图 provider、目的地与抽屉状态，调用 `NavigationAdapter` 生成链接 |
| `useAuthStore` | `src/stores/auth.ts` | 仅演示身份态：`isDemo=true`、`jAccountVerified=true`、`ssoStatus='pending_miniapp_auth'`、演示会话刷新 |
| `useAccountStore` | `src/stores/account.ts` | 收藏、点赞、卡券/发票、偏好设置等本地演示数据及重置 |
| `useUiStore` | `src/stores/ui.ts` | 出发点选择、校方服务预告等公共浮层 |

**演示建议（约 3 分钟）**：首页点「哈乐手打柠檬茶」→ 左栏切「清爽果茶」看联动 → 回「人气招牌」点招牌柠檬茶「+」→ 选 **大杯 / 三分糖 / 去冰 / ×2** → 加入购物袋，实付 **¥25.8** → 去结算 → 选择取餐方式 → 确认下单 → 全屏绿色取餐码 → 继续逛逛或留在店铺 → 底部「我的」查看 jAccount 成功卡、交我办徽标与取餐码钱包 → 点「看码」回看。

## 快速开始

要求：Node.js ≥ 20（已验证 24.20）、npm；自动化验收需本机 Chrome（可用 `CHROME_PATH` 覆盖）。

```bash
npm install            # 依据 package-lock.json 安装
npm run dev:h5         # H5 开发服务器
npm run build:h5       # 构建 H5 至 dist/build/h5
npm run preview:h5     # 本地预览 http://127.0.0.1:4173/
npm run build:mp-weixin # 构建微信小程序至 dist/build/mp-weixin
npm run type-check     # vue-tsc 类型检查
```

### 自动化验收（先启动 preview）

```bash
npm run qa:demo
```

`scripts/apple-demo-qa.mjs` 使用 `playwright-core` 驱动 Chrome，在 390×844（2x DPR）真机视口走通主链路并截图，覆盖 **12 项检查**：

1. 首页 7 店与首屏无横向溢出；2. 首页卡片跳转独立详情；3. 左类右品双向联动；4. 导航抽屉 + 高德/百度/腾讯选项与真实地图外链；5. 杯型/甜度/冰度、份数、实时合计；6. 结算生成全屏绿色取餐码；7. 我的页 jAccount 成功态 + 交我办认证中徽标 + 凭证留存；8. 收藏卡片操作区不重叠；9. 历史/设置/卡券/收藏路由无报错；10. 店铺与个人中心浅/深色无横向溢出；11. 320 / 768 宽度适配且 768 主壳居中 480px；12. 无 pageerror / console error / 失败 HTTP。

- 可选环境变量：`QA_URL`（默认 `http://127.0.0.1:4173/`）、`QA_OUT`（默认 `qa-output/apple-final`）、`CHROME_PATH`。
- 截图输出在 `qa-output/apple-final/`（被 `.gitignore` 忽略），精选项已同步至 `docs/screenshots/`。
- 微信小程序仅验证编译产出，未在微信开发者工具或真机验收；外部地图需在真实设备联网打开。未做完整人工读屏审计。

## 目录速览

```text
src/
├─ pages/
│  ├─ index/index.vue          # 首页发现
│  ├─ shop/detail.vue          # 左类右品点单主页面
│  ├─ my/index.vue             # 新版个人中心
│  ├─ account/                 # 历史/收藏/卡券/设置
│  └─ profile/profile.vue      # v0.1 旧版（无入口，保留兼容）
├─ components/                 # 首页、弹层、规格、购物车、结算、取餐码、底部导航
├─ stores/                     # Pinia：campus / cart / navigation / auth / account / ui
├─ types/                      # domain.ts / cart.ts / account.ts / auth.ts
├─ mock/                       # campus-life.json 与查询函数
├─ utils/                      # 金额、反馈、导航适配、H5 无障碍辅助
├─ styles/global.scss          # v0.3 Apple HIG design tokens 与通用样式
└─ static/                     # 本演示用照片/图标
docs/
├─ architecture.md             # 架构、规划 PostgreSQL 模型与 API 契约
├─ schema.postgres.sql         # 下一阶段规划 DDL（未执行、未接入）
├─ pitch-brief.md              # 立项汇报一页纸与 5 分钟演示脚本
└─ screenshots/                # 最新 H5 实机渲染截图
scripts/apple-demo-qa.mjs      # 12 项主链路、回归与响应式验收
scripts/serve-h5.mjs           # 本地 dist 预览服务器
```

## 演示边界与下一步

- **已真实验证**：TypeScript 检查、H5 生产构建、H5 主链路的真实 Chrome 自动化回归与截图。
- **仅原型**：真实校方认证/免登、校徽授权、真实商户内容、支付、定位、核销、消息通知、后端接口与 PostgreSQL 数据库。
- **上生产前**：替换 Pexels 演示图为自摄/授权素材，核验并动态更新菜单与权益，去除虚构销量与评价；接真实 jAccount / 交我办时使用服务端 OIDC + PKCE，最小必要获取字段，令牌不下发前端。
- **下一阶段建议**：先按立项要求完成 3–5 家商户受控试点与后端 M1（FastAPI + PostgreSQL），再做支付、履约与校方微应用接入评审。

设计参考：Apple Human Interface Guidelines（通过本地 `apple-design` 技能落地）。演示照片来自 Pexels；图标来自 Lucide。详细契约与风险边界见 [架构文档](./docs/architecture.md) 与 [立项汇报一页纸](./docs/pitch-brief.md)。
