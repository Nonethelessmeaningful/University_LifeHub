# 交我选 · 系统架构、数据模型与 API 契约

> 版本：0.3.0（MVP Demo · Apple HIG 极简视觉改版 + 校园点单闭环）  
> 对应产品：「交大生活汇（暂定）」前端原型——交我选。  
> **边界声明**：当前仓库已交付并验证的是 Uni-app 前端（H5 + 微信小程序编译产物），业务数据全部为本地 Mock。后端、数据库、支付、真实登录与「交我办」对接均属于下一阶段设计，本文相关的服务端内容为可执行的规划基线，不代表已上线。

## 1. 总体架构

### 1.1 当前实现（前端先行）

```mermaid
flowchart LR
  subgraph Client["Uni-app（Vue 3 + TypeScript）"]
    H5["H5（响应式 / 深色模式）"]
    MP["微信小程序"]
    Pages["pages: 首页 / 店铺点单 / 我的"]
    Components["components: 发现 / 点单 / 规格 / 结算 / 取餐码 / 账户"]
    Stores["Pinia<br/>campus · cart · navigation · auth · account · ui"]
    Mock["src/mock/campus-life.json<br/>+ 查询与距离计算"]
    H5 --- Pages
    MP --- Pages
    Pages --> Components
    Components --> Stores
    Stores --> Mock
  end
```

- **跨端层**：Uni-app CLI（Vite 5、Vue 3 `<script setup>`、TypeScript、Pinia、UnoCSS 0.65）。原生 <code>&lt;button&gt;</code>/<code>&lt;view&gt;</code>/<code>&lt;image&gt;</code> 跨端输出；主题基于 SCSS Design Tokens，v0.3.0 采用 Apple HIG 方向的系统字体、浅灰分组背景、白色圆角卡片、克制的红绿强调色和完整深色模式，UnoCSS 主要用于原子类能力扩展。
- **数据层**：`src/types/domain.ts` 是唯一领域模型；`src/mock/index.ts` 聚合 JSON 选择器；`src/stores/campus.ts` 负责关键字、排序、校区与出发点派生状态。
- **交互层**：`src/stores/ui.ts` 管理出发点选择、服务预告等公共浮层；**点单交易链路统一由 `src/stores/cart.ts` 驱动**（规格器 → 购物车浮层 → 结算确认 → 全屏取餐码）。`navigation.ts` 存储地图导航抽屉的 provider 与目标地点；`auth.ts` 仅提供带 `isDemo` 标记的演示身份态。
- **H5 增强**：`src/utils/h5-a11y.ts` 仅在 `#ifdef H5` 下为 `uni-button` 补齐 role、tabindex 与 Enter/Space 激活；`src/utils/modal-a11y.ts` 为底部抽屉、规格器、购物车、结算和全屏凭证统一管理初始焦点、Tab 循环、背景 `inert`、Escape 关闭与归还焦点；`App.vue` 同步锁定背景滚动。该逻辑会被小程序构建条件编译剔除。
- **验证层**：`scripts/apple-demo-qa.mjs`（`npm run qa:demo`）以 Playwright 驱动真实 Chrome 访问 `scripts/serve-h5.mjs` 提供的 H5 构建产物，用一套 **12 项检查**覆盖发现、餐厅点单、分类双向联动、导航外链、规格与金额、购物车、结算、全屏绿色取餐码、个人中心成功态与交我办徽标、收藏、订单历史、设置、卡券、浅/深色、320/768 宽度与 0 控制台/页面/HTTP 错误。截图保存于 `qa-output/apple-final/`，精选图同步到 `docs/screenshots/`。

### 1.2 计划中的服务端（尚未实现）

```mermaid
flowchart TB
  U["小程序 / H5 / 交我办内嵌 WebView"] -->|HTTPS JSON| GW["Nginx / Traefik<br/>TLS、限流、静态资源"]
  GW --> API["FastAPI 单体<br/>Pydantic v2 + SQLAlchemy 2.0 + Alembic"]
  API --> PG[("PostgreSQL 16<br/>主数据 / 交易 / 评价")]
  API -. 二期 .-> Redis[("Redis<br/>验证码、会话、幂等键、热缓存")]
  API -->|OIDC Authorization Code + PKCE| JA["学校 jAccount / 交我办<br/>以校方正式文档为准"]
  API --> Object["对象存储 / CDN<br/>店铺与评价图片"]
```

**选型理由**：FastAPI + PostgreSQL 足够轻量，Pydantic 可将契约变成可校验模型并自动生成 OpenAPI；单体模块化降低校园团队的部署与运维成本，后续再拆订单、搜索、通知服务。使用 Docker Compose 编排 `web / api / db`，数据库与对象存储不暴露公网。

建议服务端模块：`api`（路由与鉴权依赖）、`schemas`（请求/响应）、`domain`（价格、规格校验、状态机）、`repositories`（SQL）、`auth`（游客会话 / 微信 / jAccount）、`workers`（评价聚合等异步任务）。

## 2. Uni-app 页面结构与组件拆解

当前活动页面路由：`pages/index/index`（首页发现）、`pages/shop/detail`（独立店铺点单页）、`pages/my/index`（新版个人中心），以及 `pages/account/{history,favorites,benefits,settings}` 四个账户工具页。点单交易以路由内的**分层浮层 / 全屏成功层**展开：商品规格弹窗 → 购物车浮层 → 结算确认 → 全屏绿色取餐码。旧 `pages/profile/profile`、`ShopDetailSheet.vue`、`CheckoutPanel.vue` 仍保留在仓库中作历史参考，但已无入口、不参与当前主链路；下文的“本地实现”与第 4 节仍标注为规划契约的 PostgreSQL / API 严格区分。

### 2.1 首页：高颜值聚合瀑布流

入口：`src/pages/index/index.vue`。路由标题「交我选 · 校园生活指南」，自定义导航。

| 区块 | 组件 | 主要职责 / 数据 |
| --- | --- | --- |
| 顶栏 | `HomeHeader.vue` + `BrandMark.vue` | 品牌字标；闵行 / 徐汇胶囊切换；`aria-pressed`。 |
| Hero 品牌区 | `HeroBanner.vue` | Apple 风格无衬线粗标题「把校园，吃明白。」、绿色强调副句、精简的校区生活说明；文案随校区切换。 |
| 搜索 | `SearchBar.vue` | 搜索食堂、档口、菜品；热词快捷检索；清空按钮。 |
| 校园服务入口 | `QuickServices.vue` | 4 项服务预告（美食外卖 / 自习空间 / 校医院 / 文印洗护），点击打开 `ServiceSheet`。 |
| 发现区头与排序 | `SortBar.vue` | 「今天，吃点好的」；出发点条；综合推荐 / 离我最近 / 评分优先 / 折扣优先；结果摘要。 |
| 出发点选择 | `AreaPickerSheet.vue` | 闵行 7 个、徐汇 4 个校园地标；切换基准点并重新估算距离。 |
| 瀑布流 | 首页模板 + `ShopCard.vue` | `column-count: 2` 双列；按封面宽高比 `coverAspect` 设置图片高度，形成错落节奏；折扣标签、评分、月售、招牌、起价、距离。 |
| 空态 | `EmptyState.vue` | 无搜索结果插画、清空关键词、切换校区。 |
| 通用服务预告 | `ServiceSheet.vue` | 四项服务的定位、未来能力清单与「即将上线」说明。 |
| 底部导航 | `BottomNav.vue` | 首页 / 点单 / 我的三栏半透明固定栏；「我的」进入 `pages/my/index`，中央「点单」一键进入当前结果首店。 |

**主要状态流**：`SearchBar / HomeHeader / SortBar → campus store` → 派生 `campusShops → filteredShops → feed`。距离使用 `haversineMeters(origin, destination) * 1.18`，四舍五入到 10m 并设 40m 下限；校区与出发点写入 `uni` 本地存储。没有真实定位和定位权限申请。

### 2.2 店铺详情与点单页（独立路由）

入口：`src/pages/shop/detail.vue`，页面配置 `navigationStyle: custom`、`disableScroll: true`。通过 `onLoad` 读取 `id` 并调用 `cart.bindShop(shop.id)`；换店清空旧购物车。门店按 `campusId`、当前出发点计算距离与步数。路由页面不依赖全局 `ui.selectedShop`，刷新/直链也能恢复对应店铺。

| 区块 | 子组件 / 实现 | 状态与交互 |
| --- | --- | --- |
| 顶栏与封面 | 返回按钮、品牌小标、「演示点单」标签、店铺封面/折扣/评分月售人均 | 进入使用 `navigateTo`，返回首页时清理瞬态弹层；封面显示与演示声明齐全。 |
| 位置入口 | 地址 / 距离 / 步行分钟 + 「位置 · 去导航」 | 打开 `NavigationSheet`：三家地图单选、地址复制、主按钮打开外部地图；`navigation` store 用所属地标经纬度生成 `NavigationAdapter` URL。地图外链仅为演示坐标，未接 SDK / 未做真机外链网络验收。 |
| 左侧分类 | `shopMenuSections` 派生分组（`product.section`） | 选中品类固定，右侧点击或 `scroll-view` 的 `scroll-into-view` 滚动到对应商品分组；右侧滚动通过各锚点相对偏移更新当前分类（scroll-spy）。 |
| 右侧商品列表 | 滚动容器 + 分组标题 + 商品行 | 缩略图/卖点/划线价/现价/规格摘要/角标；无规格直接按默认加入；有规格打开 `ProductConfigurator`。数据少时仍保留「已经到底啦」占位和评价卡。 |
| 规格配置器 | `ProductConfigurator.vue` | 每个规格组单选；必选不可取消，可选再次点击取消；售罄禁用；份数 1–20；实时合计 = (基础价 + 已选加价) × 份数；`role=dialog` 与焦点管理。商品数据含甜度 / 冰度 / 杯型等组。当前 Mock 无 `soldOut` 样例，售罄 UI/逻辑保留为扩展状态。 |
| 购物车浮层 | `CartDrawer.vue` + `cart` store | 展示商品规格、分录数量步进、清空、合计；`openCheckout()` 关闭购物袋并打开确认层；空袋时关闭且不进入结算。加购成功后自动展开购物袋。 |
| 结算确认 | `OrderCheckout.vue` + `PickupSuccess.vue` | 行项目加减/移除（1–99）；支持堂食 / 到店自取 / 校园配送（来自 `shop.services`）；备餐时间估算、取餐时间、合计；优惠仅演示说明不参与计算。点击下单调用 `cart.submitOrder`，保存订单快照并弹出全屏凭证。 |
| 全屏取餐凭证 | `PickupSuccess.vue` | 深绿渐变整屏、米白票面、绿色取餐码 `MH-######` / `XH-######`、编号 `SJTU-…`、模拟核销格（SVG 图案，不可扫码）、取餐方式、截止时间、件数金额与明细；`留在店铺` / `继续逛逛`；可从「我的取餐码」重新打开。 |

**点单状态与持久化**：
- `useCartStore` 是唯一交易状态源：`shopId`, `lines`, `drawerOpen`, `checkoutOpen`, `configuringProductId`, `receipt`, `orders`；派生 `count`, `subtotalCents`, `awaitingCount`。
- `addItem` 依据商品定义验证必选/售罄并重算 `unitPriceCents`，同商品同规格序列合并、上限 99；行键 `${productId}::${selections.join('|')}`。`bindShop` 换店清空；离开页面清理瞬态浮层。
- `submitOrder` 生成本地订单（最多保留 12 条，写入 `uni.setStorageSync('jiaowoxuan:pickup-orders', …)`），清空当前购物车；`reopenReceipt` 展示历史凭证。无后端、无支付、不向档口发单；取餐码与核销图案均为随机/装饰性演示。

### 2.3 个人中心（身份展示与校方生态预留）

入口：`src/pages/my/index.vue`。自定义导航；展示性演示页，不请求校方认证。

| 区块 | 内容与交互 |
| --- | --- |
| 品牌页头 | 品牌标记 + 「MY CAMPUS LIFE」+ `DEMO · 演示账户` 胶囊。 |
| jAccount 演示成功卡 | 交大红渐变底 + 金色「认证成功」标记 + 圆形校印风格 Demo 图章（非官方校徽）；显示「嗨，交大生活家」「在校师生 / 闵行校区」等；点击可打开身份说明层；数据来自 `useAuthStore`，`isDemo=true`，未调用真实认证。 |
| 交我办微应用徽标 | 身份卡下方白底细绿边专属横幅：「交我办 · MINI APP」「交我办微应用接入认证中」「统一身份已就绪 · 等待微应用免登授权」「接入中」；点击打开微应用接入规划预览，仅预留展示位。 |
| 账户数据概览 | 待取餐（本地 `orders` 中待取餐数）、累计订单、可用卡券数；分别可打开取餐码 / 订单历史 / 卡券与发票。 |
| 我的工具 | 四宫格：我的订单（历史与售后）、卡券与发票（权益与抬头）、收藏与点赞、设置（语言与隐私），各自进入 `/pages/account/*`。 |
| 我的取餐码 | 最新凭证卡显示取餐号、店名、时间、件数、金额与「看码」；空态引导去点单；点击「看码」重开同一张 `PickupSuccess` 全屏层；「全部订单」进入历史页。 |
| 校方服务 | 4 个双列卡片（美食外卖 / 自习空间 / 校医院 / 文印洗护），均标「即将上线」，点击打开 `ServiceSheet`。 |
| 页头与页脚 | 品牌字标 + MY CAMPUS LIFE + 设置胶囊；完整深色模式；底部导航「我的」高亮。 |

**身份与持久化**：`auth.ts` 初始化为 `authenticated` 的演示会话，`refreshDemoSession()` 只刷新本地演示时间；H5 刷新后演示登录态、本地凭证、收藏、卡券与偏好可恢复。真实 jAccount OIDC / 「交我办」免登属于 M2，设计见 3.4。

### 2.4 v0.3.0 Apple HIG 视觉与账户工具扩展

- **设计落地**：`global.scss` 定义 Apple 风格 design tokens（`--bg`、`--surface`、`--ink`、`--muted`、`--forest`、`--line`、`--fill` 等）；浅色为 `#f5f5f7` 级分组表面、纯白卡片；深色为 `#000` 背景、`#1c1c1e` 表面，亮绿作可操作强调；字体栈使用系统字体。仅在 jAccount 演示卡使用交大红。
- **组件重做**：`BrandMark.vue` 改绿色几何交大生活汇风格标记；`HomeHeader.vue` 改分段控件；`HeroBanner.vue` / `SearchBar.vue` / `QuickServices.vue` / `SortBar.vue` / `ShopCard.vue` / `BottomNav.vue` 重排；`ShopCard.vue` 保留封面宽高比瀑布流与 `priceFromCents` 派生实价；`ProductConfigurator.vue` 保留原规格校验与事件契约，样式改 Apple 浅灰胶囊；`CartDrawer.vue` / `OrderCheckout.vue` / `PickupSuccess.vue` 改白底大圆角、黑字与深绿强调；`NavigationSheet.vue` 改 Apple 风底部抽屉和三地图选项卡。
- **账户工具页**：`history.vue` 支持全部 / 待取餐 / 已完成筛选与分组订单卡、打开历史取餐码；`favorites.vue` 支持收藏门店 / 点赞评价切换、移除收藏、去点单；`benefits.vue` 支持卡券 / 发票切换、可使用 / 已使用 / 已过期筛选；`settings.vue` 支持语言偏好、默认支付方式、校园卡偏好、隐私摘要、重置演示数据。数据由 `src/stores/account.ts` 管理并持久化。
- **定位导航**：`NavigationSheet` 展示路线示意、起终点、距离步行时间与三地图选择；`openExternalNavigation` 生成高德 / 百度 / 腾讯外链，`copyAddress` 复制地址；SDK 未接入，统一入口保留在 `NavigationAdapter`。
- **响应式**：`src/styles/global.scss` 在宽屏 H5 下将主页面内容约束为 480px 居中；`pages/my/index.vue` 对 ≤350px 小屏压缩认证标题区并允许交我办说明换行；`qa:demo` 覆盖 320/768 与浅/深色。
- **回归覆盖**：茶饮门店 `hale-lemon-tea` 招牌手打柠檬茶中杯 ¥9.9、大杯 +¥3；大杯三分糖去冰 × 2 = ¥25.8 由 `addItem` 重算并进入全屏 `MH-######` 取餐码。首页、菜品、折扣等均为 `src/mock/campus-life.json` 的本地数据，无真实远端请求；地图外链由演示坐标拼装，不采集设备定位。

## 3. MVP 数据模型（PostgreSQL 16，规划）

> 完整可审阅 DDL 见 [`schema.postgres.sql`](./schema.postgres.sql)。核心原则：**统一商户（Shop）+ 多业态标记 + JSONB 扩展属性 + 结构化 SKU/规格 + 订单快照**。

### 3.1 关系概览

```text
campuses 1──N areas 1──N shops
shops N──M categories（shop_categories）
shops 1──N shop_menu_sections 1──N products 1──N product_spec_groups 1──N product_spec_options
users 1──N orders 1──N order_items
order_idempotency_keys N──1 orders（每次有效幂等请求对应一单）
users 1──N reviews；shops 1──N reviews；orders 1──0..1 reviews
users 1──N user_identities；users 1──0..1 jaccount_bindings
```

### 3.2 核心表说明

| 表 | 关键字段 | 设计要点 |
| --- | --- | --- |
| `users` | `id uuid PK`, `display_name`, `phone_hash`, `phone_enc`, `user_role`, `status`, `deleted_at` | 只存账号主体；手机号仅存哈希 / 加密值；允许游客占位并软删除。 |
| `user_identities` | `user_id`, `provider`, `provider_subject`, `profile_claims jsonb`, `verified_at`, `UNIQUE(provider, provider_subject)` | 为微信 openid / 手机号 / jAccount 提供统一绑定模型，新增登录方式不改业务表。 |
| `jaccount_bindings` | `user_id PK`, `jaccount_subject UNIQUE`, `school_code`, `account_type`, `campus_code`, `department`, `student_no_hash`, `student_no_enc`, `real_name_enc`, `verified_at`, `revoked_at`, `claims jsonb` | 只存最小必要声明；默认校园身份 `stuj` 等字段需按校方授权范围白名单落库。**不存 access/refresh token 或授权码**。 |
| `campuses` / `areas` | `campus_id`, `slug UNIQUE`, `name`, `longitude`, `latitude`, `UNIQUE(id, campus_id)` | 两校区两套地标；`areas.slug` 是对外公开 id（如 `mh-dahuo`），复合唯一键供店铺做同校区约束。 |
| `categories` | `parent_id` 自关联, `code UNIQUE`, `name`, `business_scope text[]`, `sort_order`, `is_active` | 全站发现类目（如 `canteen`、`tea`），支持无限级分类；**不承担店内菜单分组**。 |
| `shops` | `campus_id`, `area_id NOT NULL`, `slug UNIQUE`, `business_type`, `status`, `cover_aspect`, `average_spend_cents`, `rating_avg`, `rating_count`, `monthly_sales`, `recommend_score`, `longitude/latitude`, `hours_text`, `tags text[]`, `cuisines text[]`, `search_keywords text[]`, `fulfillment_modes text[]`, `attributes jsonb`, `discount jsonb`, `is_simulated` | `(area_id, campus_id)` 复合外键保证地标同校区；通用字段做筛选 / 排序，业态特有字段进 `attributes`；金额整数分；`slug` 是公开 shopId。`average_spend_cents` 表示参考人均，**起价不落库**，由有效商品的最低 `price_cents` 查询派生，避免改价后冗余失真。 |
| `shop_categories` | 复合主键 `(shop_id, category_id)`, `is_primary` | 一店多类，不被单分类限制运营。 |
| `shop_menu_sections` | `shop_id`, `code UNIQUE`, `name`, `sort_order`, `is_active` | 店内点单分组（如「自选套餐」「人气招牌」）；`code` 是公开 id；与全站发现类目解耦。 |
| `products` | `shop_id`, `section_id`, `sku_code NOT NULL UNIQUE`, `name`, `item_type`, `price_cents`, `original_price_cents`, `badge`, `attributes jsonb`, `is_active`, `is_sold_out`, `sort_order` | `(section_id, shop_id)` 复合外键保证分组属于同店；`sku_code` 是公开 productId；`item_type` 区分菜品、打印服务、服务包等；历史订单保留名称快照。 |
| `product_spec_groups` / `product_spec_options` | 各自 `code UNIQUE` 公开 id；`is_required`, `min_select`, `max_select`, `name`, `price_delta_cents`, `is_available`, `sort_order` | 当前前端每组单选；模型预留范围选择。餐饮（份量、辣度、加料）、文印（单双面、彩印、胶装）共用；可选组播种时必须显式 `min_select=0`。 |
| `orders` | `order_no UNIQUE`, `user_id` 可空, `guest_session_hash`, `shop_id`, `business_type`, `status`, `fulfillment_type`, `currency`, `items_amount_cents`, `discount_amount_cents`, `delivery_fee_cents`, `payable_amount_cents`, `paid_amount_cents`, `is_simulated`, `pickup_code`, `contact_snapshot`, `fulfillment_snapshot`, `*_at` | `CHECK (user_id IS NOT NULL OR guest_session_hash IS NOT NULL)`；金额全部服务端重算；不再把幂等键直接塞进订单表。 |
| `order_idempotency_keys` | `(scope_type, scope_id, idempotency_key) PK`, `request_hash`, `order_id`, `expires_at` | 登录用户或游客会话各成作用域；保存规范化请求 SHA-256 与 24h 过期时间；同 key 同 hash 重放同一订单，不同 hash 冲突 409。 |
| `order_items` | `order_id`, `product_id` 可空, `product_name` 快照, `spec_snapshot jsonb`, `unit_price_cents`, `quantity`, `line_amount_cents` | `CHECK (line_amount_cents = unit_price_cents * quantity)`；商品 / 规格变价不影响历史。 |
| `reviews` | `user_id`, `shop_id`, `order_id UNIQUE` 可空, `rating 1..5`, `content`, `tags text[]`, `images jsonb`, `like_count`, `status`, `deleted_at` | 一单一评 + 软删除 + 审核状态；GIN 标签索引。 |

### 3.3 多业态落地示例

- **餐饮**：`business_type='dining'`，`fulfillment_modes='{dine_in,pickup,delivery}'`，`attributes={"cuisines":["自选"],"studentDiscount":true}`；`product.item_type='dish'`，规格组「套餐 / 主食」。
- **当前前端 Mock 的细分餐饮业态**：`tea`（茶饮）、`bakery`（烘焙）、`light_meal`（轻食）、`noodle`（粉面）、`cafe`（咖啡简餐）均已写入同一个 `business_type` CHECK 字典，不强行并入 `dining`；搜索 / 过滤使用同名值。
- **文印**：`business_type='printing'`，`fulfillment_modes='{pickup}'`，`attributes={"supportsColor":true,"paperSizes":["A4","A3"],"turnaroundMinutes":20}`；`product.item_type='print_service'`，规格组「单双面 / 彩印 / 装订」复用同一套 `product_spec_*`，无需新订单表。
- **自习空间**：`business_type='learning'`，`fulfillment_modes='{appointment}'`，`product.item_type='service_package'`（如 2 小时研讨间），`fulfillment_snapshot` 保存时段与座位；统一订单模型即可演示预约凭证。
- **扩展方式**：新业态优先新增枚举值与 JSON Schema 校验；若某业态出现独立账务 / 库存 / 预约资源，再新增专用扩展表，以 `order_id` 一对一挂接，不污染主流程。

### 3.4 jAccount 对接方案（预留，未调用真实接口）

1. 用户点击「jAccount」→ 前端跳转后端 `/auth/jaccount/start`（或交我办容器内免登）；后端生成 `state`、`nonce`、PKCE `code_verifier`，放服务端一次性会话。
2. 回调 `GET /auth/jaccount/callback?code=...&state=...`，校验 `state` 后**服务端**以授权码换取令牌。
3. 校方 JWK 验签 ID Token，并校验 `iss/aud/exp/iat/nonce`；取稳定 `sub`，按校方文档和用户授权范围读取学号、姓名、身份类别、院系等最小字段。
4. 在事务中 upsert `user_identities(provider='jaccount')` 与 `jaccount_bindings`，把当前游客 / 微信会话升级并合并绑定；写入 `verified_at`；撤销时写 `revoked_at`。
5. 前端仅拿到 HttpOnly、Secure、SameSite 会话 Cookie；访问令牌不下发浏览器、不落业务库；日志脱敏；学生号、姓名等敏感字段使用 KMS 信封加密并提供删除 / 撤回流程。

> 具体授权端点、scope、字段名与申请流程以校方信息化主管部门正式文档和审批为准；本 Demo 仅做产品入口与状态说明，不存在真实认证。

## 4. 核心业务 API 契约（计划）

### 4.1 约定

- Base URL：`/api/v1`；`Content-Type: application/json; charset=utf-8`。
- 成功：`{ "code": "OK", "message": "ok", "data": {…}, "requestId": "req_…" }`；失败：`{ "code": "SPEC_REQUIRED", "message": "…", "details": [{"field":"…","reason":"…"}], "requestId": "req_…" }`，HTTP 状态码同时表意。
- 金额全部为整数分（`…Cents`），距离米（`distanceMeters`），时间为 ISO 8601 含时区；camelCase 与前端领域类型一致。
- **对外 ID 约定**：API 的 `id` 一律是稳定、不可变的字符串公开码，不暴露内部 UUID / bigserial。校区用 `minhang|xuhui`，地标用 `areas.slug`，店铺用 `shops.slug`，发现类目用 `categories.code`，店内菜单分组用 `shop_menu_sections.code`，商品用 `products.sku_code`，规格组 / 选项用各自的 `code`；订单用 UUID `id` 与 `orderNo`。内部 UUID 只做外键；改名不改 ID。
- 浏览端点匿名可用；写端点未来使用服务器会话 / Bearer。**幂等作用域**：登录用户取 `users.id`；游客必须携带服务端签发的匿名会话 Cookie（服务端保存其哈希 `guest_session_hash`），不信任客户端自报的会话或角色。演示下单端点允许游客但必须限流、明确 `isSimulated=true`。
- 图片 URL 以线上 CDN 返回为准；下方示例取本地静态路径。

### 4.2 店铺列表（距离 + 综合排序）

`GET /api/v1/shops`

| Query 参数 | 类型 | 说明 |
| --- | --- | --- |
| `campusId` | string，必填 | `minhang` / `xuhui` |
| `keyword` | string，可选 | 去首尾空格、大小写与全半角归一；多词 AND；命中店名 / 副标题 / 地址 / 所在地标名 / 标签 / 菜系 / 搜索同义词 `searchKeywords` / 类目名 / 商品名与说明。首版使用 `ILIKE`（同义词 `text[]` 用数组匹配），规模增长后切 pg_trgm / `tsvector`。 |
| `categoryId` | string，可选 | 发现类目公开码 `categories.code`（如 `canteen`），不是内部 UUID |
| `businessType` | string，可选 | 统一字典中的任一值：`dining / tea / bakery / light_meal / noodle / cafe / printing / learning / healthcare / laundry / errand / retail / other` |
| `originLng`, `originLat` | number，成对、可选 | 出发点 GCJ-02/WGS84 规范由服务端统一；用于距离与 `nearby`；只传一个 → `400 ORIGIN_INCOMPLETE`；都不传时 `distanceMeters=null`。前端自选地标坐标即 WGS84 近似，Demo 不做真实定位。 |
| `originAreaId` | string，可选 | 所选校园地标公开 id `areas.slug`（如 `mh-dahuo`），仅用于回显与按地标筛选 / 标注；传了就校验存在且与经纬度同校区并回显 `origin`；不传则 `origin.areaId/areaName` 为 `null`。 |
| `sort` | enum，默认 `smart` | `smart` 综合推荐（`recommend_score`/评分/距离加权，同分按 rating、distance）；`nearby` 距离升序（需 origin）；`rating` 评分降序→评价数降序→距离升序；`discount` 折扣权重降序→距离升序。 |
| `page` / `pageSize` | int | 默认 1 / 10，`pageSize ≤ 50` |

**响应 `200`（节选，字段值示意）**

```json
{
  "code": "OK",
  "message": "ok",
  "data": {
    "items": [
      {
        "id": "mh-yican-selfselect",
        "name": "一餐二楼自选",
        "subtitle": "第一餐饮大楼 · 自选餐厅",
        "campusId": "minhang",
        "areaName": "闵行校区-第一餐饮大楼",
        "businessType": "dining",
        "categoryIds": ["canteen", "rice"],
        "coverUrl": "/static/images/yican-selfselect.jpg",
        "coverAlt": "一餐二楼自选套餐",
        "coverAspect": 1.5,
        "tags": ["自选", "家常味"],
        "fulfillmentModes": ["dine_in", "pickup"],
        "priceFromCents": 500,
        "averageSpendCents": 1580,
        "currency": "CNY",
        "rating": 4.9,
        "ratingCount": 2890,
        "monthlySales": 3300,
        "distanceMeters": 560,
        "walkMinutes": 8,
        "discount": {
          "kind": "percentage",
          "shortLabel": "午市 8.8 折",
          "studentOnly": true,
          "sortWeight": 88
        },
        "isSimulated": true
      }
    ],
    "pagination": { "page": 1, "pageSize": 10, "total": 7, "hasMore": false },
    "sort": "smart",
    "origin": { "areaId": "mh-dahuo", "areaName": "闵行校区-大活", "longitude": 121.4378, "latitude": 31.0248 }
  },
  "requestId": "req_demo_001"
}
```

- 空结果返回 `200` + `items: []`，不报错。
- `priceFromCents` 是该店有效在售商品的最低 `price_cents`（查询派生，不是 `shops` 的落库冗余列）；`averageSpendCents` 是参考人均。两者口径不同，前端已分别展示：卡片“¥5 起”对应前者，详情“参考人均 ¥15.8”对应后者。
- `nearby` 且未提供 origin → `400 ORIGIN_REQUIRED`；坐标仅传一半 → `400 ORIGIN_INCOMPLETE`；非法 sort/pagination/businessType/categoryId → `400 VALIDATION_ERROR`。
- 评分 / 销量统计为后台异步维护，列表仅读快照；门店暂停（`status != active`）默认不返回。

### 4.3 店铺详情与商品树

`GET /api/v1/shops/{shopId}?originLng={lng}&originLat={lat}`  
`origin` 可选但建议传入，用于返回同一口径的步行距离；坐标至少一项缺失 → `400 ORIGIN_INCOMPLETE`。

**响应 `200`（节选）**

```json
{
  "code": "OK",
  "message": "ok",
  "data": {
    "shop": {
      "id": "mh-yican-selfselect",
      "name": "一餐二楼自选",
      "subtitle": "第一餐饮大楼 · 自选餐厅",
      "businessType": "dining",
      "address": "闵行校区第一餐饮大楼二楼",
      "location": { "longitude": 121.432, "latitude": 31.034 },
      "distanceMeters": 560,
      "walkMinutes": 8,
      "hours": "午餐 11:00–13:00 · 晚餐 17:00–19:00",
      "rating": 4.9,
      "ratingCount": 2890,
      "monthlySales": 3300,
      "priceFromCents": 500,
      "averageSpendCents": 1580,
      "coverUrl": "/static/images/yican-selfselect.jpg",
      "coverAspect": 1.5,
      "quote": { "text": "两荤两素不到 20 元，月底也能好好吃饭。", "author": "电院 · 小周" },
      "fulfillmentModes": ["dine_in", "pickup"],
      "discount": {
        "kind": "percentage",
        "label": "交大专属 · 午市 8.8 折",
        "detail": "在校师生凭校园卡，工作日 11:00–13:00 自选套餐享 8.8 折（演示优惠，非真实活动）。",
        "studentOnly": true
      },
      "isSimulated": true
    },
    "menu": {
      "categories": [
        {
          "id": "self-select",
          "name": "自选套餐",
          "sortOrder": 1,
          "products": [
            {
              "id": "p-yican-set",
              "name": "自选套餐",
              "description": "每日现炒热菜，荤素自由搭配，套餐配米饭与例汤。",
              "itemType": "dish",
              "badge": "回头客首选",
              "priceCents": 1580,
              "originalPriceCents": 1800,
              "isSoldOut": false,
              "specGroups": [
                {
                  "id": "pkg-type",
                  "name": "套餐",
                  "isRequired": true,
                  "minSelect": 1,
                  "maxSelect": 1,
                  "options": [
                    { "id": "pkg-1v2", "name": "一荤两素", "priceDeltaCents": 0, "available": true },
                    { "id": "pkg-2v2", "name": "两荤两素", "priceDeltaCents": 400, "available": true },
                    { "id": "pkg-3v2", "name": "三荤两素", "priceDeltaCents": 900, "available": true }
                  ]
                },
                {
                  "id": "pkg-staple",
                  "name": "主食",
                  "isRequired": false,
                  "minSelect": 0,
                  "maxSelect": 1,
                  "options": [
                    { "id": "staple-rice", "name": "米饭", "priceDeltaCents": 0, "available": true },
                    { "id": "staple-extra-rice", "name": "加饭", "priceDeltaCents": 100, "available": true },
                    { "id": "staple-multigrain", "name": "杂粮饭", "priceDeltaCents": 150, "available": true }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    "reviewSummary": {
      "ratingAvg": 4.9,
      "total": 2890,
      "featured": [
        {
          "id": "review-01",
          "author": "陈同学",
          "identity": "大三 · 电院",
          "rating": 5,
          "content": "两荤两素分量很足，红烧肉和番茄炒蛋每次都会拿。错峰来不用排太久。",
          "tags": ["分量足", "家常味"],
          "likes": 128,
          "createdAt": "2026-12-18T12:00:00+08:00"
        }
      ]
    }
  },
  "requestId": "req_demo_002"
}
```

- 树的根为 `menu.categories`，来自 `shop_menu_sections`（店内菜单分组）；每个分组按 `sort_order` 排列商品；`specGroups` 再作为商品子节点。当前两层足够 MVP，未来可加 `children` 支持套餐子项 / 嵌套分类；前端当前消费的 `product.section` 迁移时对应这里的 `category.name`，并应改用稳定的 `category.id` 分组。`specGroups[].minSelect=0` 的可选组允许 `optionIds` 中不出现。
- 上例为节选，只列出自选套餐（¥15.8）；完整菜单还有单价更低的加菜，最低为 ¥5，因此 `priceFromCents=500` 与列表卡片“¥5 起”一致，而参考人均单独为 `averageSpendCents=1580`。
- 错误：仅传一个坐标 → `400 ORIGIN_INCOMPLETE`；店铺不存在 → `404 SHOP_NOT_FOUND`；已下架但历史可追溯可返回 `409 SHOP_UNAVAILABLE`（由产品策略决定）。
- 菜单缓存建议：店详 `Cache-Control: public, max-age=30, stale-while-revalidate=60`；价格校验以写接口实时读库为准。

### 4.4 模拟下单

`POST /api/v1/orders/simulate`  
Headers：`Content-Type: application/json`；`Idempotency-Key: <uuid>` 必填（重复点击 / 网络重试返回同一订单，24h 内同一 key + 不同载荷 → `409 IDEMPOTENCY_CONFLICT`）。

**请求体**

```json
{
  "shopId": "mh-yican-selfselect",
  "fulfillmentType": "pickup",
  "items": [
    {
      "productId": "p-yican-set",
      "quantity": 2,
      "optionIds": ["pkg-2v2", "staple-rice"]
    }
  ]
}
```

**服务端校验与定价**（不能信任客户端金额）

1. 门店 `active`；商品属于该店且 `is_active`、`!is_sold_out`；`quantity` 1–99，非空条目 ≤ 30 行。
2. 每个 `optionId` 必须属于该商品的一个规格组；按组计数满足 `min_select ≤ 数量 ≤ max_select`，重复选项拒绝，`available=false` 拒绝。
3. `unitPriceCents = product.price_cents + Σ option.price_delta_cents`；`lineAmountCents = unitPriceCents * quantity`；`itemsAmountCents = Σ lineAmountCents`。
4. MVP 模拟逻辑不计折扣 / 配送费（`0`），`payableAmountCents = itemsAmountCents + deliveryFeeCents - discountAmountCents`，最终 `totalCents = payableAmountCents`；`paidAmountCents=0`，`paymentRequiredCents=0`。真实优惠核销须后端按用户身份、时段、活动库存重新计算。
5. 事务内写 `orders`（`is_simulated=true`、`status='simulated'`、`order_no`、`pickup_code`）与 `order_items`（名称 / 规格快照）；生成成功的响应缓存用于幂等重放。当前 Demo 的 `useCartStore.submitOrder()` 只在浏览器本地生成演示凭证并写入本地存储（最多 12 条），不调用上述接口，也不替代服务端的价格校验、事务、库存或幂等实现。发起真实下单前须由服务端重新完成全部校验与定价。

**响应 `201 Created`（节选；字段值示意）**

```json
{
  "code": "OK",
  "message": "模拟下单成功",
  "data": {
    "id": "4c7a6b1e-…",
    "orderNo": "MH202612220001",
    "status": "simulated",
    "isSimulated": true,
    "paymentRequiredCents": 0,
    "shop": { "id": "mh-yican-selfselect", "name": "一餐二楼自选" },
    "fulfillmentType": "pickup",
    "items": [
      {
        "productId": "p-yican-set",
        "productName": "自选套餐",
        "unitPriceCents": 1980,
        "quantity": 2,
        "lineAmountCents": 3960,
        "specs": [
          { "group": "套餐", "option": "两荤两素", "priceDeltaCents": 400 },
          { "group": "主食", "option": "米饭", "priceDeltaCents": 0 }
        ]
      }
    ],
    "itemsAmountCents": 3960,
    "discountAmountCents": 0,
    "deliveryFeeCents": 0,
    "totalCents": 3960,
    "currency": "CNY",
    "pickupCode": "MH-6374",
    "estimatedReadyMinutes": 12,
    "createdAt": "2026-12-22T01:20:00+08:00"
  },
  "requestId": "req_demo_003"
}
```

**主要错误**

| HTTP | `code` | 触发 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` / `ORIGIN_INCOMPLETE` | 字段缺失、类型 / 范围非法；坐标只传一半 |
| 400 | `SPEC_REQUIRED` / `SPEC_LIMIT_EXCEEDED` / `OPTION_NOT_IN_PRODUCT` | 必选规格未选 / 超组上限 / 选项不属于商品 |
| 404 | `SHOP_NOT_FOUND` / `PRODUCT_NOT_FOUND` | 门店或商品不存在（或不在当前店） |
| 409 | `PRODUCT_SOLD_OUT` / `OPTION_UNAVAILABLE` / `IDEMPOTENCY_CONFLICT` | 售罄、规格不可用、幂等键被不同载荷复用 |
| 429 | `RATE_LIMITED` | 游客模拟下单超限；建议按 IP + 设备指纹计数 |
| 500 | `INTERNAL_ERROR` | 不泄露 SQL / 堆栈；用 `requestId` 关联日志 |

- 后续真实订单：增加 `POST /orders`、`POST /payments/wechat/prepay`、`POST /payments/callback`（验签、幂等、金额核对）、订单状态机事件表和退款流程；不在本轮演示范围。
- Mock 阶段字段映射：前端 `Shop.rating → rating`、`Shop.averageSpendCents → averageSpendCents`、`Shop.coverImage → coverUrl`、`Shop.coverAspect → coverAspect`、`Shop.services → fulfillmentModes`、`Product.specGroups[].options[].soldOut → available=false`、`Product.section → menu.categories[].name`。`Shop.priceFromCents` 不保存，改为按“有效在售商品最低 `priceCents`”计算（当前 Mock 在 `stores/campus.ts` 内派生；服务端接口直接返回派生结果）。**接入不是只换数据源**：还需新增 `src/services` 请求层与 DTO 适配，将前端的本地筛选 / 排序改为服务端查询参数，把菜单树映射回分组模型，用稳定的公开 `sku_code` / 规格组 `code` / 选项 `code` 作为购物袋行标识与下单参数，处理游客会话、幂等键和失败重试，并以契约测试验证前后端字段 / 语义一致；页面组件应尽量保持不变。

## 5. 安全、隐私与运营边界

- **演示数据声明**：店铺、销量、评价、折扣、距离、取餐码、核销图案、jAccount 成功卡与「交我办微应用接入认证中」徽标均为演示，不代表学校官方信息、真实认证或真实商户；无真实登录、支付、订单下发、定位采集。jAccount 卡片使用的徽章为风格化演示图形，非官方校徽；不调用校方网络接口。
- **个人信息最小化**：未接入真实学号 / 姓名 / 位置；规划中手机号哈希 / 加密，jAccount 仅白名单声明，学生号与姓名字段默认不收集，确有业务必要才加密收集。
- **越权防护**：用户只能读自己的订单；商户后台按 `shop_id` 赋权；模拟取餐码订单详情接口必须校验订单所有权（未来实现）。
- **支付与回调**：真实支付由校方认可的服务商处理，服务端验签、幂等、金额核对；永不信任前端金额。
- **内容审核**：评价 `pending → published/hidden`；敏感词、图片审核与举报留二期；软删除保留审计。
- **限流 / 防刷**：登录回调 state 一次性、模拟下单按游客设备限流、Cookie HttpOnly + Secure + SameSite；CSP 与 HTTPS。
- **素材授权**：界面演示照片来自 Pexels（仅原型演示，发布前应替换为自摄或取得明确授权）；图标来自 Lucide（ISC），生成脚本见 `scripts/generate-icons.mjs`。

## 6. 当前验证记录与未覆盖项

- `npm run type-check`：通过。
- `npm run build:h5`、`npm run build:mp-weixin`：均构建成功（仅 Sass legacy JS API 弃用提示；微信小程序仅验证编译产物，未在微信开发者工具或真机运行）。
- `npm run qa:demo`（v0.3.0，H5 390×844、2x DPR，`scripts/apple-demo-qa.mjs`）：**12 项检查通过**。覆盖 Apple 风格首页 7 店与无横向溢出、首页卡片进入独立详情、左类右品双向联动、导航抽屉与真实地图外链、规格/份数/实时价格、购物车与结算、全屏绿色交大校内取餐码、jAccount 演示成功态与交我办徽标、取餐码留存、收藏布局、订单历史/设置/卡券/收藏路由、店铺与个人中心的浅/深色、320/768 宽度适配（768 主壳 480px 居中）、0 控制台错误/页面错误/失败请求。截图为真实 Chrome 渲染，保存在 `qa-output/apple-final/`，最新精选图在 `docs/screenshots/`。
- **前置能力**：`h5-a11y` 按钮键盘语义、主题 page/`:root` 编译输出、规格引擎（必选/可选/取消/重置）继续复用；`modal-a11y` 支持购物车、结算与全屏凭证的焦点/锁定管理。旧版脚本已移除，v0.3 仍应另行补做完整人工键盘/读屏审计。
- **未验证 / 未实现**：真实 PostgreSQL DDL 执行、任何服务端接口与 HTTP 请求、真实登录 / 支付 / 优惠核销 / 设备定位、真实地图 SDK、真实 jAccount / 交我办接入；微信小程序真机或微信开发者工具验收（仅编译产出）；读屏软件全量人工审计；售罄选项真实点击（Mock 无 `soldOut` 样例）；Docker Compose 与云部署。DDL 为规划文件，接入后端时须在 PostgreSQL 16 上执行迁移与集成测试，并补契约 / 安全测试。外链导航在自动化中验证 URL 生成与打开动作，离线环境不验收目的地页面。
