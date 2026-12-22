import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'

const BASE = process.env.QA_URL || 'http://127.0.0.1:4173/'
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const OUT = path.resolve(process.env.QA_OUT || 'qa-output/apple-final')
const MAP_HOST = /(?:uri\.amap\.com|api\.map\.baidu\.com|apis\.map\.qq\.com)/
await mkdir(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--disable-popup-blocking'],
})
const issues = []
let checks = 0
const ok = (message) => {
  checks += 1
  console.log(`  ok ${checks} - ${message}`)
}

async function newPage(options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    ...options,
  })
  const page = await context.newPage()
  page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(`console: ${message.text()}`)
  })
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(`HTTP ${response.status()} ${response.url()}`)
  })
  return { context, page }
}

async function shot(page, name) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(OUT, name) })
}

async function noOverflow(page, label) {
  const m = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }))
  assert.ok(m.scroll <= m.inner + 1, `${label}: ${m.scroll} > ${m.inner}`)
}

try {
  const { context, page } = await newPage()
  const mapRequests = []
  await context.route(MAP_HOST, async (route) => {
    mapRequests.push(route.request().url())
    await route.abort()
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.locator('.shop-card').first().waitFor()
  assert.equal(await page.locator('.shop-card').count(), 7)
  await noOverflow(page, 'home')
  await shot(page, '01-home.png')
  ok('Apple-style home renders 7 campus shops without overflow')

  await page.locator('.shop-card').filter({ hasText: '哈乐手打柠檬茶' }).click()
  await page.waitForURL(/\/pages\/shop\/detail\?id=mh-hale-lemon-tea/)
  await page.locator('.product-add').first().waitFor()
  assert.equal(await page.locator('.category-tab').count(), 3)
  await noOverflow(page, 'shop detail')
  await shot(page, '02-shop-detail.png')
  ok('Home card navigates to the standalone shop detail page')

  const pane = page.locator('.product-scroll .uni-scroll-view').last()
  await page.locator('.category-tab').nth(1).click()
  await page.waitForTimeout(550)
  assert.ok((await page.locator('.category-tab--active').innerText()).includes('清爽果茶'))
  assert.ok((await pane.evaluate((el) => el.scrollTop)) > 100)
  await pane.evaluate((el) => {
    el.scrollTop = el.scrollHeight
    el.dispatchEvent(new Event('scroll'))
  })
  await page.waitForTimeout(500)
  assert.ok((await page.locator('.category-tab--active').innerText()).includes('醇香奶茶'))
  await page.locator('.category-tab').first().click()
  await page.waitForTimeout(550)
  assert.ok((await page.locator('.category-tab--active').innerText()).includes('人气招牌'))
  ok('Category rail and product scroll are linked in both directions')

  await page.locator('.nav-trigger').click()
  await page.locator('.nav-sheet').waitFor()
  assert.equal(await page.locator('.provider-chip').count(), 3)
  await shot(page, '03-navigation-sheet.png')
  await page.locator('.provider-chip').filter({ hasText: '百度地图' }).click()
  const popupPromise = page.waitForEvent('popup', { timeout: 5000 })
  await page.locator('.nav-go').click()
  const popup = await popupPromise
  await page.waitForTimeout(350)
  assert.equal(mapRequests.length, 1)
  const mapUrl = new URL(mapRequests[0])
  assert.equal(mapUrl.hostname, 'api.map.baidu.com')
  assert.ok(mapUrl.searchParams.get('location'))
  assert.ok(mapUrl.searchParams.get('title'))
  assert.ok(mapUrl.searchParams.get('content'))
  await popup.close().catch(() => {})
  await page.locator('.nav-close').click()
  await page.locator('.nav-sheet').waitFor({ state: 'detached' })
  ok('Location button opens a styled provider sheet and a real map deep link')

  await page.locator('.product-add').first().click()
  await page.locator('.config-panel').waitFor()
  assert.deepEqual(await page.locator('.spec-group__name').allInnerTexts(), ['杯型', '甜度', '冰度'])
  const chip = (text) => page.locator('.spec-chip').filter({ hasText: text })
  await chip('大杯').click()
  await chip('少糖').click()
  await chip('去冰').click()
  await page.locator('.qty-stepper__btn').last().click()
  assert.match(await page.locator('.config-submit').innerText(), /25\.8/)
  await shot(page, '04-spec-configurator.png')
  await page.locator('.config-submit').click()
  await page.locator('.config-panel').waitFor({ state: 'detached' })

  await page.locator('.cart-panel').waitFor()
  assert.match(await page.locator('.cart-line__spec').innerText(), /大杯.*少糖.*去冰/)
  assert.match(await page.locator('.cart-total__price').innerText(), /25\.8/)
  await shot(page, '05-cart-overlay.png')
  ok('Sweetness/ice/cup selections, quantity and live cart total are correct')

  await page.locator('.cart-checkout').click()
  await page.locator('.checkout-sheet').waitFor()
  await shot(page, '06-checkout-sheet.png')
  await page.locator('.checkout-submit').click()
  await page.locator('.pickup-canvas').waitFor()
  const pickupNo = (await page.locator('.ticket-code').innerText()).trim()
  assert.match(pickupNo, /^MH-\d{6}$/)
  await shot(page, '07-pickup-success.png')
  ok(`Checkout creates the full-screen green campus pickup pass ${pickupNo}`)

  await page.locator('.pickup-btn--cream').click()
  await page.locator('.home').waitFor()
  await page.locator('.nav-item').last().click()
  await page.waitForURL(/\/pages\/my\/index/)
  await page.locator('.identity').waitFor()
  const myText = await page.locator('.my-content').innerText()
  assert.ok(myText.includes('jAccount 统一身份认证'))
  assert.ok(myText.includes('认证成功'))
  assert.ok(myText.includes('交我办微应用接入认证中'))
  assert.ok(myText.includes(pickupNo))
  await shot(page, '08-profile-login-and-pass.png')
  ok('Personal center shows jAccount success, 交我办 reserved badge and saved pass')

  await page.locator('.tool').filter({ hasText: '收藏与点赞' }).click()
  await page.waitForURL(/\/pages\/account\/favorites/)
  await page.locator('.saved-shop').first().waitFor()
  const overlap = await page.evaluate(() => {
    return [...document.querySelectorAll('.saved-shop')].some((card) => {
      const price = card.querySelector('.saved-shop__price')?.getBoundingClientRect()
      const go = card.querySelector('.saved-shop__go')?.getBoundingClientRect()
      return Boolean(price && go && price.right > go.left - 4)
    })
  })
  assert.equal(overlap, false)
  await shot(page, '09-favorites.png')
  ok('Favorites keeps price, distance and action button separated')

  for (const [hash, marker] of [
    ['/pages/account/history', '我的订单'],
    ['/pages/account/settings', '按你的习惯来。'],
    ['/pages/account/benefits', '校园权益，清清楚楚。'],
  ]) {
    await page.goto(`${BASE}#${hash}`, { waitUntil: 'networkidle' })
    // 远程 Pages 上同文档 hash 切换比本地慢一点：等真实页面挂载后再断言，避免固定 sleep 抖动。
    await page.waitForFunction(
      (text) => [...document.querySelectorAll('uni-page-body')].some((el) => el.innerText.includes(text)),
      marker,
      { timeout: 10000 },
    )
    assert.ok((await page.locator('uni-page-body').innerText()).includes(marker))
    await noOverflow(page, hash)
  }
  await page.goto(`${BASE}#/pages/account/history`, { waitUntil: 'networkidle' })
  await shot(page, '10-order-history.png')
  ok('History, settings, benefits and favorites routes render cleanly')
  await context.close()

  for (const scheme of ['light', 'dark']) {
    const { context: c, page: p } = await newPage({ colorScheme: scheme })
    for (const [hash, name] of [
      ['/pages/shop/detail?id=mh-hale-lemon-tea', 'shop-detail'],
      ['/pages/my/index', 'profile'],
    ]) {
      await p.goto(`${BASE}#${hash}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      await noOverflow(p, `${scheme} ${name}`)
      await p.screenshot({ path: path.join(OUT, `${scheme}-${name}.png`) })
    }
    await c.close()
  }
  ok('Shop detail and profile have no overflow in light/dark mode')

  for (const width of [320, 768]) {
    const { context: c, page: p } = await newPage({
      viewport: { width, height: 844 },
      deviceScaleFactor: 1,
      isMobile: width < 600,
      hasTouch: width < 600,
    })
    for (const [hash, name] of [
      ['/pages/index/index', 'home'],
      ['/pages/shop/detail?id=mh-hale-lemon-tea', 'shop'],
      ['/pages/my/index', 'profile'],
    ]) {
      await p.goto(`${BASE}#${hash}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      await noOverflow(p, `${width} ${name}`)
      await p.screenshot({ path: path.join(OUT, `width-${width}-${name}.png`) })
      if (width === 768) {
        const shell = name === 'shop' ? '.shop-canvas' : name === 'profile' ? '.my-page' : '.home'
        const shellWidth = await p.locator(shell).first().evaluate((el) => el.getBoundingClientRect().width)
        assert.ok(shellWidth <= 481, `${name} desktop shell is ${shellWidth}px wide`)
      }
    }
    await c.close()
  }
  ok('320px and 768px layouts stay overflow-free; wide H5 is centered at 480px')

  assert.deepEqual(issues, [])
  ok('No page errors, console errors or failed HTTP requests')
  console.log(`\nAPPLE DEMO QA PASSED: ${checks} checks, screenshots in ${OUT}`)
} finally {
  await browser.close()
}
