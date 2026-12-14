import { watchBounds } from '@show-tell/core'
import type { ThemeOptions } from './index.js'

const px = (n: number) => n + 'px'
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

export function place(el: HTMLElement, rect: DOMRect) {
  Object.assign(el.style, {
    left: px(rect.x),
    top: px(rect.y),
    width: px(rect.width),
    height: px(rect.height)
  })
}

let sequence = 0
function promote(el: HTMLElement, inspect: boolean) {
  const before = el.getBoundingClientRect()
  const css = getComputedStyle(el)
  const slot = document.createElement('span')
  slot.setAttribute('aria-hidden', 'true')
  const rect = { width: px(Math.ceil(before.width)), height: px(Math.ceil(before.height)) }
  Object.assign(slot.style, rect, {
    display: css.display === 'inline' ? 'inline-block' : css.display,
    visibility: 'hidden',
    pointerEvents: 'none',
    boxSizing: 'border-box',
    margin: css.margin,
    gridArea: css.gridArea,
    order: css.order,
    flex: css.flex,
    alignSelf: css.alignSelf,
    verticalAlign: css.verticalAlign,
    position: css.position,
    inset: css.inset
  })
  const patch: Record<string, string> = {
    ...rect,
    position: 'fixed',
    inset: 'auto',
    margin: '0',
    'box-sizing': 'border-box',
    display: css.display,
    overflow: css.overflow,
    'background-color': css.backgroundColor,
    color: css.color,
    border: css.border,
    padding: css.padding,
    'z-index': '2147483647',
    'pointer-events': inspect ? 'none' : 'auto',
    transition: 'none',
    'transform-origin': 'center',
    translate: 'none',
    rotate: 'none',
    scale: 'none',
    'max-width': 'none',
    'max-height': 'none',
    top: '0',
    left: '0',
    transform: 'none'
  }
  const marker = 'data-show-tell-lift'
  const id = String(++sequence)
  const tag = document.createElement('style')
  tag.textContent = `[${marker}="${id}"] {}`
  document.head.append(tag)
  const rule = (tag.sheet!.cssRules[0] as CSSStyleRule).style
  el.setAttribute(marker, id)
  const layer =
    typeof el.showPopover === 'function' && !el.hasAttribute('popover') && !(el instanceof HTMLDialogElement)
  el.before(slot)
  if (layer) {
    el.popover = 'manual'
    el.showPopover()
  }
  for (const [key, value] of Object.entries(patch)) rule.setProperty(key, value, 'important')
  return {
    slot,
    rule,
    restore() {
      if (layer) {
        if (el.matches(':popover-open')) el.hidePopover()
        el.removeAttribute('popover')
      }
      el.removeAttribute(marker)
      tag.remove()
      slot.remove()
    }
  }
}

export function lift(
  root: ShadowRoot,
  el: HTMLElement,
  panel: HTMLElement,
  inspect: boolean,
  options: ThemeOptions,
  signal: AbortSignal
) {
  const veil = document.createElement('div')
  veil.className = 'veil'
  const socket = document.createElement('div')
  socket.className = 'socket'
  const stage = document.createElement('div')
  stage.className = 'stage'
  stage.setAttribute('aria-hidden', 'true')
  const face = document.createElement('div')
  face.className = 'face'
  stage.append(face)
  const beam = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  beam.classList.add('beam')
  beam.innerHTML =
    '<defs><linearGradient id="light" x2="0" y2="1"><stop stop-color="#c1aaff" stop-opacity=".04"/><stop offset="1" stop-color="#bca3ff" stop-opacity=".55"/></linearGradient></defs><path fill="url(#light)"/>'
  const path = beam.querySelector('path')!
  root.append(veil, socket, stage, panel)
  if (!options.scene) veil.append(beam)
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  const duration = options.duration ?? 780
  stage.style.setProperty('--duration', duration + 'ms')
  if (getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') {
    let parent = el.parentElement
    while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)')
      parent = parent.parentElement
    face.style.backgroundColor = parent ? getComputedStyle(parent).backgroundColor : 'Canvas'
  }
  const { slot, rule, restore } = promote(el, inspect)
  let scale = 1
  function layout() {
    const rect = slot.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const w = innerWidth,
      h = innerHeight
    const margin = Math.min(options.margin ?? 56, h * 0.2)
    panel.style.maxHeight = px(Math.max(90, h * 0.46))
    const ph = panel.offsetHeight,
      pw = panel.offsetWidth
    const ew = el.offsetWidth,
      eh = el.offsetHeight
    scale = Math.min(
      options.scale ?? 1.55,
      (w - 52) / ew,
      Math.max(50, h - ph - margin - 60) / eh,
      Math.max(240, ew) / ew
    )
    const width = ew * scale,
      height = eh * scale
    const ox = rect.left + rect.width / 2,
      oy = rect.top + rect.height / 2
    const x = clamp(
      ox,
      Math.min(w / 2, Math.max(158, width / 2 + 24)),
      Math.max(w / 2, w - Math.max(158, width / 2 + 24))
    )
    const above = oy >= h * 0.45
    const gap = margin + 12 + height / 2
    const edge = height / 2 + Math.min(margin, Math.max(12, (h - ph - gap - height / 2) / 2))
    const y = above ? clamp(oy - 115, ph + gap + 12, h - edge) : clamp(oy + 115, edge, h - ph - gap - 12)
    panel.style.left = px(clamp(x - pw / 2, 12, w - pw - 12))
    panel.style.top = px(above ? y - gap - ph : y + gap)
    place(socket, rect)
    place(stage, new DOMRect(x - width / 2, y - height / 2, width, height))
    veil.style.setProperty('--x', px(x))
    veil.style.setProperty('--y', px(y))
    for (const [k, v] of Object.entries({
      dx: px(ox - x),
      dy: px(oy - y),
      w: px(width),
      h: px(height),
      ratio: String(1 / scale)
    }))
      stage.style.setProperty('--' + k, v)
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius)
    stage.style.setProperty('--radius', px(radius * scale + 5))
    path.setAttribute('d', `M${rect.left} ${oy}H${rect.right}L${x + width / 2} ${y}H${x - width / 2}Z`)
    rule.setProperty('left', px(x - ew / 2), 'important')
    rule.setProperty('top', px(y - eh / 2), 'important')
    sync()
  }
  function sync() {
    const transform = getComputedStyle(face).transform
    const value = (transform === 'none' ? '' : transform + ' ') + `scale(${scale})`
    if (rule.transform !== value) rule.setProperty('transform', value, 'important')
  }
  watchBounds(slot, signal, layout)
  options.scene?.(stage, signal, { element: el, origin: slot, inspect })
  const ro = new ResizeObserver(layout)
  ro.observe(panel)
  const events = { signal }
  window.addEventListener('resize', layout, events)
  window.addEventListener(
    'pointermove',
    (event) => {
      if (reduce.matches || event.pointerType === 'touch') return
      stage.style.setProperty('--yaw', (event.clientX / innerWidth) * 28 - 14 + 'deg')
      stage.style.setProperty('--pitch', 18 - (event.clientY / innerHeight) * 18 + 'deg')
      sync()
    },
    events
  )
  el.addEventListener('pointerdown', () => stage.classList.add('pressed'), events)
  window.addEventListener('pointerup', () => stage.classList.remove('pressed'), events)
  let frame = 0
  const start = performance.now()
  function follow() {
    sync()
    if (!reduce.matches && performance.now() - start < duration + 60) frame = requestAnimationFrame(follow)
  }
  follow()
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      if (!reduce.matches && el.isConnected) {
        const copy = document.createElement('span')
        const css = getComputedStyle(el)
        Object.assign(copy.style, {
          position: 'absolute',
          inset: '4px',
          display: 'grid',
          placeItems: 'center',
          color: css.color,
          background: css.backgroundColor,
          borderRadius: css.borderRadius,
          font: css.font,
          fontSize: px(parseFloat(css.fontSize) * scale),
          overflow: 'hidden',
          whiteSpace: 'nowrap'
        })
        copy.textContent = el.innerText.trim() || el.getAttribute('aria-label')
        face.append(copy)
      }
      restore()
      if (reduce.matches || !el.isConnected) return
      stage.classList.add('leaving')
      stage.style.pointerEvents = 'none'
      setTimeout(() => stage.remove(), 280)
    },
    { once: true }
  )
  return veil
}
