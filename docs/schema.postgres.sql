-- 交我选 / 交大生活汇 · PostgreSQL 16 规划 DDL
-- 状态：后端与数据库尚未在本 MVP 中实现；本文件是下一阶段的服务端蓝图，不是运行时依赖。
-- 约定：金额一律使用整数「分」，避免浮点误差；业务主键使用 UUID；时间使用 timestamptz。
-- 生产环境请通过迁移工具（Alembic / Flyway 等）执行，不要手工修改线上表。

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- 1. 校园基础域：校区与出发点
-- ---------------------------------------------------------------------------
CREATE TABLE campuses (
  id            varchar(24) PRIMARY KEY,              -- minhang / xuhui
  name          varchar(80) NOT NULL,
  address       varchar(200),
  sort_order    smallint NOT NULL DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE areas (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id     varchar(24) NOT NULL REFERENCES campuses(id),
  slug          varchar(60) NOT NULL,                 -- 对外公开 id，如 mh-dahuo；全库唯一
  name          varchar(100) NOT NULL,
  description   varchar(200),
  longitude     numeric(9, 6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  latitude      numeric(9, 6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  sort_order    smallint NOT NULL DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campus_id, slug),
  UNIQUE (slug),
  UNIQUE (id, campus_id)                              -- 供 shops 复合外键保证同校区
);

-- ---------------------------------------------------------------------------
-- 2. 用户与身份域
--    users 只保存账号主体；认证方式放入 user_identities，方便先游客、后微信、
--    再绑定 jAccount，而不需要改造订单 / 评价表。
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name  varchar(60) NOT NULL,
  avatar_url    text,
  phone_hash    char(64),                              -- SHA-256(规范化手机号)；不存明文
  phone_enc     bytea,                                 -- 如需触达，使用 KMS 信封加密
  user_role     varchar(16) NOT NULL DEFAULT 'guest'
                CHECK (user_role IN ('guest', 'student', 'faculty', 'staff', 'alumni', 'admin')),
  status        varchar(16) NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz
);

CREATE TABLE user_identities (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider          varchar(24) NOT NULL
                    CHECK (provider IN ('wechat', 'phone', 'jaccount', 'sjtu_email')),
  provider_subject  varchar(191) NOT NULL,              -- 例如 OIDC sub / openid
  profile_claims    jsonb NOT NULL DEFAULT '{}'::jsonb
                    CHECK (jsonb_typeof(profile_claims) = 'object'),
  is_primary        boolean NOT NULL DEFAULT false,
  verified_at       timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_subject)
);

-- 校方身份扩展：仅在服务端完成 OIDC 授权码换码并验签后写入。
-- 不持久化 access_token / refresh_token / 授权码；它们放在服务端会话或密钥服务中。
CREATE TABLE jaccount_bindings (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  jaccount_subject  varchar(191) NOT NULL UNIQUE,      -- 以校方实际返回的稳定 subject 为准
  school_code       varchar(24) NOT NULL DEFAULT 'SJTU',
  account_type      varchar(24),                       -- student / faculty / staff / alumni，以正式映射为准
  campus_code       varchar(24),                       -- 闵行 / 徐汇等；用于默认筛选
  department        varchar(120),                       -- 如「电子信息与电气工程学院」
  student_no_hash   char(64),                          -- HMAC-SHA-256，供去重 / 查找
  student_no_enc    bytea,                             -- 可选的 KMS 信封加密
  real_name_enc     bytea,                             -- 可选；若业务不需要则不要收集
  claims            jsonb NOT NULL DEFAULT '{}'::jsonb
                    CHECK (jsonb_typeof(claims) = 'object'), -- 仅白名单非敏感声明
  verified_at       timestamptz NOT NULL,
  last_sync_at      timestamptz,
  revoked_at        timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. 商户与目录域
--    统一 Shop 承载不同业态；通用列做检索 / 排序，业态特有字段放 attributes。
-- ---------------------------------------------------------------------------
CREATE TABLE categories (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id       uuid REFERENCES categories(id) ON DELETE RESTRICT,
  code            varchar(60) NOT NULL UNIQUE,         -- food / drink / bakery / print / study ...
  name            varchar(60) NOT NULL,
  business_scope  text[] NOT NULL DEFAULT '{}',        -- 空数组表示通用；可包含 dining / printing 等
  icon_key        varchar(60),
  sort_order      integer NOT NULL DEFAULT 0,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE TABLE shops (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id           varchar(24) NOT NULL REFERENCES campuses(id),
  area_id             uuid NOT NULL,
  slug                varchar(80) NOT NULL UNIQUE,    -- 对外公开 id，如 mh-yican-selfselect
  name                varchar(100) NOT NULL,
  subtitle            varchar(160),
  business_type       varchar(24) NOT NULL DEFAULT 'dining'
                      CHECK (business_type IN (
                        'dining', 'tea', 'bakery', 'light_meal', 'noodle', 'cafe',
                        'printing', 'learning', 'healthcare', 'laundry', 'errand', 'retail', 'other'
                      )),                                   -- 前 6 项与当前前端 BusinessType 对齐
  status              varchar(16) NOT NULL DEFAULT 'active'
                      CHECK (status IN ('draft', 'active', 'paused', 'closed')),
  description         text,
  cover_url           text,
  cover_alt           varchar(200),
  cover_aspect        numeric(5, 2) NOT NULL DEFAULT 1.5 CHECK (cover_aspect BETWEEN 0.4 AND 3),
  average_spend_cents integer NOT NULL DEFAULT 0 CHECK (average_spend_cents >= 0),
                      -- 参考人均（分），仅作消费预期；不等于起价
  -- 起价不落库：由有效商品的 MIN(products.price_cents) 查询派生，避免改价后冗余失真。
  currency            char(3) NOT NULL DEFAULT 'CNY',
  rating_avg          numeric(3, 2) NOT NULL DEFAULT 0 CHECK (rating_avg BETWEEN 0 AND 5),
  rating_count        integer NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  monthly_sales       integer NOT NULL DEFAULT 0 CHECK (monthly_sales >= 0),
  recommend_score     numeric(10, 3) NOT NULL DEFAULT 0,
  longitude           numeric(9, 6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  latitude            numeric(9, 6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  address             varchar(240),
  hours_text          varchar(240) NOT NULL DEFAULT '', -- 与前端 Shop.hours / API hours 对齐；结构化排班二期
  tags                text[] NOT NULL DEFAULT '{}',
  cuisines            text[] NOT NULL DEFAULT '{}',
  search_keywords     text[] NOT NULL DEFAULT '{}',    -- 同义搜索词，如 夜宵 / 咖啡简餐
  fulfillment_modes   text[] NOT NULL DEFAULT '{}',   -- dine_in / pickup / delivery / appointment / walk_in
  attributes          jsonb NOT NULL DEFAULT '{}'::jsonb
                      CHECK (jsonb_typeof(attributes) = 'object'),
  discount            jsonb NOT NULL DEFAULT '{}'::jsonb
                      CHECK (jsonb_typeof(discount) = 'object'),
  is_simulated        boolean NOT NULL DEFAULT true,  -- 演示数据标记；真实商户改为 false
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz,
  CONSTRAINT fk_shops_area_campus
    FOREIGN KEY (area_id, campus_id) REFERENCES areas (id, campus_id) ON DELETE RESTRICT
);

-- 一家店可以同时属于「食堂」「自选」「轻食」等多个类目，避免单选分类限制运营。
CREATE TABLE shop_categories (
  shop_id       uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  category_id   uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  is_primary    boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (shop_id, category_id)
);

-- 菜单分组属于单店（如「自选套餐」「人气招牌」），与全站发现类目分开建模。
CREATE TABLE shop_menu_sections (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  code          varchar(80) NOT NULL UNIQUE,           -- 公开 id，如 self-select
  name          varchar(60) NOT NULL,
  sort_order    integer NOT NULL DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, shop_id)
);

CREATE TABLE products (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id               uuid NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  section_id            uuid NOT NULL,                 -- 点单页的店内菜单分组
  sku_code              varchar(80) NOT NULL UNIQUE,   -- 对外公开 id（productId），如 p-yican-set
  name                  varchar(100) NOT NULL,
  description           varchar(500),
  item_type             varchar(24) NOT NULL DEFAULT 'standard'
                        CHECK (item_type IN ('dish', 'drink', 'print_service', 'service_package', 'standard')),
  price_cents           integer NOT NULL CHECK (price_cents >= 0),    -- 基础价，规格加价另计
  original_price_cents  integer CHECK (original_price_cents IS NULL OR original_price_cents >= price_cents),
  badge                 varchar(40),
  unit_label            varchar(24),
  attributes            jsonb NOT NULL DEFAULT '{}'::jsonb
                        CHECK (jsonb_typeof(attributes) = 'object'),
  sort_order            integer NOT NULL DEFAULT 0,
  is_active             boolean NOT NULL DEFAULT true,
  is_sold_out           boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz,
  CONSTRAINT fk_products_section_shop
    FOREIGN KEY (section_id, shop_id) REFERENCES shop_menu_sections (id, shop_id) ON DELETE RESTRICT
);

CREATE TABLE product_spec_groups (
  id            bigserial PRIMARY KEY,
  product_id    uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  code          varchar(80) NOT NULL UNIQUE,            -- 对外公开 id，如 pkg-type / pkg-staple
  name          varchar(60) NOT NULL,                 -- 套餐 / 主食 / 份量 / 单双面 / 纸张 ...
  is_required   boolean NOT NULL DEFAULT true,
  min_select    smallint NOT NULL DEFAULT 1 CHECK (min_select >= 0),
  max_select    smallint NOT NULL DEFAULT 1 CHECK (max_select >= 1),
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, name),
  CHECK (min_select <= max_select),
  CHECK (NOT is_required OR min_select >= 1)
);

CREATE TABLE product_spec_options (
  id                bigserial PRIMARY KEY,
  group_id          bigint NOT NULL REFERENCES product_spec_groups(id) ON DELETE CASCADE,
  code              varchar(80) NOT NULL UNIQUE,        -- 对外公开 id，如 pkg-2v2 / staple-rice
  name              varchar(60) NOT NULL,
  price_delta_cents integer NOT NULL DEFAULT 0 CHECK (price_delta_cents >= 0),
  is_available      boolean NOT NULL DEFAULT true,
  sort_order        integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, name)
);

-- ---------------------------------------------------------------------------
-- 4. 交易域：下单时写入商品、规格与履约快照；历史订单不随菜单改名 / 改价而漂移。
-- ---------------------------------------------------------------------------
CREATE TABLE orders (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no              varchar(32) NOT NULL UNIQUE,
  user_id               uuid REFERENCES users(id),     -- MVP 可空：游客演示
  shop_id               uuid NOT NULL REFERENCES shops(id),
  business_type         varchar(24) NOT NULL,          -- 下单时的业态快照
  status                varchar(24) NOT NULL DEFAULT 'simulated'
                        CHECK (status IN ('simulated', 'pending_payment', 'paid', 'accepted', 'preparing', 'ready', 'delivering', 'completed', 'cancelled', 'refunded')),
  fulfillment_type      varchar(24) NOT NULL DEFAULT 'pickup'
                        CHECK (fulfillment_type IN ('dine_in', 'pickup', 'delivery', 'appointment', 'walk_in')),
  currency              char(3) NOT NULL DEFAULT 'CNY',
  items_amount_cents    integer NOT NULL CHECK (items_amount_cents >= 0),
  discount_amount_cents integer NOT NULL DEFAULT 0 CHECK (discount_amount_cents >= 0),
  delivery_fee_cents    integer NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  payable_amount_cents  integer NOT NULL CHECK (payable_amount_cents >= 0),
  paid_amount_cents     integer NOT NULL DEFAULT 0 CHECK (paid_amount_cents >= 0),
  is_simulated          boolean NOT NULL DEFAULT false,
  pickup_code           varchar(24),                   -- Demo 取餐码；真实业务建议短时有效且仅订单本人可见
  contact_snapshot      jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(contact_snapshot) = 'object'),
  fulfillment_snapshot  jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(fulfillment_snapshot) = 'object'),
  remark                varchar(500),
  guest_session_hash    char(64),                      -- 服务端签发的游客会话哈希；与 user_id 至少一项非空
  placed_at             timestamptz,
  completed_at          timestamptz,
  cancelled_at          timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR guest_session_hash IS NOT NULL)
);

-- 幂等记录独立于订单：scope 为登录用户或游客会话；保留窗口由 expires_at 控制。
-- canonical request 的 SHA-256 存入 request_hash；同 key 不同 hash 返回 409。
CREATE TABLE order_idempotency_keys (
  scope_type       varchar(8) NOT NULL CHECK (scope_type IN ('user', 'guest')),
  scope_id         varchar(100) NOT NULL,             -- users.id::text 或 64 位十六进制 guest_session_hash
  idempotency_key  varchar(100) NOT NULL,
  request_hash     char(64) NOT NULL,
  order_id         uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  expires_at       timestamptz NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope_type, scope_id, idempotency_key)
);

CREATE TABLE order_items (
  id                bigserial PRIMARY KEY,
  order_id          uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name      varchar(100) NOT NULL,             -- 下单时名称快照
  spec_snapshot     jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(spec_snapshot) = 'array'),
  unit_price_cents  integer NOT NULL CHECK (unit_price_cents >= 0),
  quantity          smallint NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  line_amount_cents integer NOT NULL CHECK (line_amount_cents = unit_price_cents * quantity),
  sort_order        smallint NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 5. 评价域
-- ---------------------------------------------------------------------------
CREATE TABLE reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id),
  shop_id     uuid NOT NULL REFERENCES shops(id),
  order_id    uuid UNIQUE REFERENCES orders(id),        -- 一单一评；未消费订单的纯评价可留空
  rating      smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content     text NOT NULL DEFAULT '' CHECK (char_length(content) <= 2000),
  tags        text[] NOT NULL DEFAULT '{}',
  images      jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(images) = 'array'),
  like_count  integer NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  status      varchar(16) NOT NULL DEFAULT 'published'
              CHECK (status IN ('pending', 'published', 'hidden', 'rejected')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

-- ---------------------------------------------------------------------------
-- 6. 查询索引（首版按核心读路径设计，后续依据查询计划调整）
-- ---------------------------------------------------------------------------
CREATE INDEX idx_areas_campus ON areas (campus_id, sort_order);
CREATE INDEX idx_user_identities_user ON user_identities (user_id);
CREATE INDEX idx_jaccount_student_hash ON jaccount_bindings (student_no_hash) WHERE student_no_hash IS NOT NULL;
CREATE INDEX idx_categories_parent ON categories (parent_id, sort_order);
CREATE INDEX idx_shops_campus_status ON shops (campus_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_shops_business_type ON shops (business_type, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_shops_area ON shops (area_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_shops_recommend ON shops (recommend_score DESC, rating_avg DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX idx_shops_search_keywords_gin ON shops USING gin (search_keywords);
CREATE INDEX idx_shop_categories_category ON shop_categories (category_id, shop_id);
CREATE INDEX idx_menu_sections_shop ON shop_menu_sections (shop_id, sort_order) WHERE is_active;
CREATE INDEX idx_products_shop_active ON products (shop_id, section_id, sort_order) WHERE is_active AND deleted_at IS NULL;
CREATE INDEX idx_spec_groups_product ON product_spec_groups (product_id, sort_order);
CREATE INDEX idx_spec_options_group ON product_spec_options (group_id, sort_order);
CREATE INDEX idx_orders_user_created ON orders (user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX idx_orders_shop_status ON orders (shop_id, status, created_at DESC);
CREATE INDEX idx_order_idempotency_expires ON order_idempotency_keys (expires_at);
CREATE INDEX idx_order_items_order ON order_items (order_id, sort_order);
CREATE INDEX idx_reviews_shop_published ON reviews (shop_id, created_at DESC) WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX idx_reviews_user_created ON reviews (user_id, created_at DESC);
CREATE INDEX idx_reviews_tags_gin ON reviews USING gin (tags);

-- ---------------------------------------------------------------------------
-- 7. updated_at 自动维护
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_campuses_touch BEFORE UPDATE ON campuses FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_areas_touch BEFORE UPDATE ON areas FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_users_touch BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_user_identities_touch BEFORE UPDATE ON user_identities FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_jaccount_bindings_touch BEFORE UPDATE ON jaccount_bindings FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_categories_touch BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_shops_touch BEFORE UPDATE ON shops FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_menu_sections_touch BEFORE UPDATE ON shop_menu_sections FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_products_touch BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_spec_groups_touch BEFORE UPDATE ON product_spec_groups FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_spec_options_touch BEFORE UPDATE ON product_spec_options FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_orders_touch BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_reviews_touch BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

COMMIT;

-- 说明：
-- 1) 若启用 PostGIS，可额外增加 geography(Point,4326) 列和 GiST 索引做半径筛选；
--    小规模首版用经纬度 + 应用层 Haversine、配合校区 / 商圈过滤已足够。
-- 2) 发现类目用 categories + shop_categories；店内点单分组用 shop_menu_sections，两者不要混用。
-- 3) 套餐内固定子项、库存、优惠券、支付流水、配送轨迹暂不进入本轮 MVP；订单快照已为扩展留口。
-- 4) rating_avg / rating_count / like_count 等冗余统计应由事务内更新，或用异步投影最终一致。
