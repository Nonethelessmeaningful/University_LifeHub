/**
 * H5 端的模态浮层栈：焦点转移、Tab 循环、背景 inert、Esc 关闭与焦点归还。
 * 通过条件编译仅进入 H5 产物；小程序使用原生页面与按钮语义。
 */
interface ModalEntry {
  panel: HTMLElement
  layer: HTMLElement
  previousFocus: HTMLElement | null
  onEscape: () => void
}

interface MarkedElement {
  element: HTMLElement
  wasInert: boolean
  previousAriaHidden: string | null
}

export interface ModalRegistration {
  close: () => void
}

const FOCUSABLE_SELECTOR = [
  'uni-button',
  'button',
  '[role="button"]',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[tabindex]',
].join(',')

const stack: ModalEntry[] = []
let markedElements: MarkedElement[] = []

function resolveElement(elementRef: unknown): HTMLElement | null {
  // Uni-app H5 的 <view ref> 拿到的是 Vue 组件实例，DOM 节点在其 $el 上。
  const candidate =
    elementRef && typeof elementRef === 'object' && '$el' in elementRef
      ? (elementRef as { $el?: unknown }).$el
      : elementRef
  return candidate instanceof HTMLElement ? candidate : null
}

/** 供面板内部视图切换后，把焦点带回仍处于最上层的模态容器。 */
export function focusModalPanel(panelRef: unknown): void {
  const top = stack[stack.length - 1]
  const panel = resolveElement(panelRef)
  if (top && panel && top.panel === panel) panel.focus({ preventScroll: true })
}

function isFocusable(element: HTMLElement): boolean {
  if (element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true') return false
  if (element.getAttribute('aria-hidden') === 'true' || element.tabIndex < 0) return false
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0
}

function getFocusable(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isFocusable)
}

function restoreInert(): void {
  for (const item of markedElements) {
    item.element.inert = item.wasInert
    if (item.previousAriaHidden === null) item.element.removeAttribute('aria-hidden')
    else item.element.setAttribute('aria-hidden', item.previousAriaHidden)
  }
  markedElements = []
}

function markBackground(element: HTMLElement): void {
  if (element.hasAttribute('inert')) return
  markedElements.push({
    element,
    wasInert: element.inert,
    previousAriaHidden: element.getAttribute('aria-hidden'),
  })
  element.inert = true
  element.setAttribute('aria-hidden', 'true')
}

/** 只保留通往最上层弹层的祖先链，其余旁支全部从可交互/可访问树中隔离。 */
function syncInert(): void {
  restoreInert()
  const top = stack[stack.length - 1]
  if (!top) return

  let current: HTMLElement | null = top.layer
  while (current && current !== document.body && current.parentElement) {
    for (const sibling of Array.from(current.parentElement.children)) {
      if (sibling === current || !(sibling instanceof HTMLElement)) continue
      const tag = sibling.tagName
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE') continue
      markBackground(sibling)
    }
    current = current.parentElement
  }
}

function handleKeydown(event: KeyboardEvent): void {
  const top = stack[stack.length - 1]
  if (!top) return

  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    top.onEscape()
    return
  }
  if (event.key !== 'Tab') return

  const focusable = getFocusable(top.panel)
  if (!focusable.length) {
    event.preventDefault()
    top.panel.focus({ preventScroll: true })
    return
  }

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  const outside = !(active instanceof Node) || !top.panel.contains(active)

  if (event.shiftKey && (outside || active === first || active === top.panel)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (outside || active === last || active === top.panel)) {
    event.preventDefault()
    first.focus()
  }
}

export function openModal(
  panelRef: unknown,
  onEscape: () => void,
): ModalRegistration | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null
  const panel = resolveElement(panelRef)
  if (!panel) return null
  const layer = panel.parentElement
  if (!(layer instanceof HTMLElement)) return null

  const active = document.activeElement
  const entry: ModalEntry = {
    panel,
    layer,
    previousFocus: active instanceof HTMLElement ? active : null,
    onEscape,
  }
  if (!stack.length) document.addEventListener('keydown', handleKeydown, true)
  stack.push(entry)
  if (panel.tabIndex < 0) panel.tabIndex = -1
  syncInert()

  window.requestAnimationFrame(() => {
    if (stack[stack.length - 1] === entry) panel.focus({ preventScroll: true })
  })

  let closed = false
  return {
    close: () => {
      if (closed) return
      closed = true
      const index = stack.indexOf(entry)
      if (index >= 0) stack.splice(index, 1)
      syncInert()
      if (!stack.length) document.removeEventListener('keydown', handleKeydown, true)

      const previous = entry.previousFocus
      if (previous && previous.isConnected && !previous.closest('[inert]')) {
        previous.focus({ preventScroll: true })
      } else if (stack.length) {
        const nextTop = stack[stack.length - 1]
        nextTop.panel.focus({ preventScroll: true })
      }
    },
  }
}
