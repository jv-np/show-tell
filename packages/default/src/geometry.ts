export function surfaceOf(element: HTMLElement) {
  const child = element.firstElementChild
  if (
    child instanceof HTMLElement &&
    !child.nextElementSibling &&
    getComputedStyle(element).display === 'inline' &&
    !Array.from(element.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
    ) &&
    child.offsetHeight > element.offsetHeight
  )
    return child
  return element
}

export function labelBounds(element: HTMLElement, rect: DOMRect) {
  if (
    element.childElementCount ||
    !element.textContent?.trim() ||
    element.matches('button,input,textarea,select,[role=button],[contenteditable]')
  )
    return
  const css = getComputedStyle(element)
  if (
    css.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
    css.backgroundImage !== 'none' ||
    css.borderWidth !== '0px' ||
    css.padding !== '0px'
  )
    return
  const range = document.createRange()
  range.selectNodeContents(element)
  const lines = range.getClientRects()
  const text = lines[0]
  if (lines.length !== 1 || !text.width || text.width > rect.width + 1) return
  return {
    text,
    frame: new DOMRect(text.x - 6, text.y - 5, Math.ceil(text.width) + 12, Math.ceil(text.height) + 10)
  }
}

function beneath(host: HTMLElement, x: number, y: number) {
  return document.elementsFromPoint(x, y).find((node) => node !== host)
}

export function scrollPanel(host: HTMLElement, event: WheelEvent) {
  if (event.ctrlKey || event.defaultPrevented || !event.cancelable) return
  const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)
  const delta = horizontal ? event.deltaX || event.deltaY : event.deltaY
  let panel: Element | null | undefined = beneath(host, event.clientX, event.clientY)
  while (panel && panel !== document.scrollingElement) {
    const extent = horizontal ? panel.clientWidth : panel.clientHeight
    const overflow = (horizontal ? panel.scrollWidth : panel.scrollHeight) - extent
    const offset = horizontal ? panel.scrollLeft : panel.scrollTop
    if (overflow > 0 && (delta < 0 ? offset > 0 : offset < overflow)) {
      const css = getComputedStyle(panel)
      if (/^(auto|scroll|overlay)$/.test(horizontal ? css.overflowX : css.overflowY)) {
        const unit =
          event.deltaMode === 1 ? parseFloat(css.lineHeight) || 16 : event.deltaMode === 2 ? extent : 1
        event.preventDefault()
        panel.scrollBy({
          left: (event.deltaX || (event.shiftKey ? event.deltaY : 0)) * unit,
          top: event.shiftKey ? 0 : event.deltaY * unit,
          behavior: 'instant'
        })
        return
      }
    }
    panel = panel.parentElement
  }
}

export function exposed(element: HTMLElement, rect: DOMRect, host: HTMLElement) {
  if (
    !rect.width ||
    !rect.height ||
    rect.right <= 0 ||
    rect.bottom <= 0 ||
    rect.left >= innerWidth ||
    rect.top >= innerHeight
  )
    return false
  if (element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) return false
  const x = Math.max(0, rect.left),
    y = Math.max(0, rect.top)
  const width = Math.min(rect.right, innerWidth) - x
  const height = Math.min(rect.bottom, innerHeight) - y
  if (width < Math.min(rect.width, innerWidth) / 2 || height < Math.min(rect.height, innerHeight) / 2)
    return false
  const sample = (u: number, v: number) => {
    const top = beneath(host, x + width * u, y + height * v)
    return (
      top &&
      (element.contains(top) || (top.contains(element) && getComputedStyle(element).pointerEvents === 'none'))
    )
  }
  return sample(0.5, 0.5) && sample(0.5, 0.1) && sample(0.5, 0.9) && (sample(0.1, 0.5) || sample(0.9, 0.5))
}
