/**
 * Uni-app 在 H5 端把 <button> 渲染为 <uni-button> 自定义元素。
 * 补齐按钮语义与键盘操作，让这套界面在浏览器 / 嵌入 H5 场景下也可用键盘访问。
 * 仅由 main.ts 的 H5 条件编译块引入，不影响小程序原生按钮。
 */
const BUTTON_SELECTOR = 'uni-button'

function syncButton(element: Element): void {
  if (element.localName !== BUTTON_SELECTOR) return

  if (!element.hasAttribute('role')) element.setAttribute('role', 'button')

  const disabled = element.hasAttribute('disabled')
  const ariaDisabled = disabled ? 'true' : 'false'
  const tabIndex = disabled ? '-1' : '0'
  if (element.getAttribute('aria-disabled') !== ariaDisabled) {
    element.setAttribute('aria-disabled', ariaDisabled)
  }
  if (element.getAttribute('tabindex') !== tabIndex) element.setAttribute('tabindex', tabIndex)
}

export function installH5ButtonA11y(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const syncTree = (root: ParentNode): void => {
    if (root instanceof Element) syncButton(root)
    root.querySelectorAll(BUTTON_SELECTOR).forEach(syncButton)
  }

  syncTree(document)

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        syncButton(record.target as Element)
        continue
      }
      record.addedNodes.forEach((node) => {
        if (node instanceof Element) syncTree(node)
      })
    }
  })
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['disabled'],
  })

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const target = event.target
    if (!(target instanceof Element)) return
    const button = target.closest(BUTTON_SELECTOR)
    if (!button || button.hasAttribute('disabled')) return

    event.preventDefault()
    if (!event.repeat) (button as HTMLElement).click()
  })
}
