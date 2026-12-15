import { watchBounds } from '@show-tell/core'
import { surfaceOf, labelBounds } from './geometry.js'
import { visualOf } from './visual.js'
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

function pinSize(el: HTMLElement, size: { width: string; height: string }) {
  const { style } = el
  const original = el.getAttribute('style')
  const constraints = {
    'box-sizing': 'border-box',
    'min-width': size.width,
    'max-width': size.width,
    'min-height': size.height,
    'max-height': size.height
  }
  const restore = Object.entries(constraints).map(([key, value]) => {
    const previous = style.getPropertyValue(key)
    const priority = style.getPropertyPriority(key)
    style.setProperty(key, value, 'important')
    const pinned = style.getPropertyValue(key)
    return () => {
      if (style.getPropertyValue(key) === pinned && style.getPropertyPriority(key) === 'important')
        style.setProperty(key, previous, priority)
    }
  })
  const applied = el.getAttribute('style')
  return () => {
    if (el.getAttribute('style') !== applied) {
      for (const reset of restore) reset()
    } else if (original === null) el.removeAttribute('style')
    else el.setAttribute('style', original)
  }
}

let sequence = 0
function promote(el: HTMLElement) {
  const { width, height } = el.getBoundingClientRect()
  const zoom = el.currentCSSZoom || 1
  const sizeAt = (scale: number) => ({ width: px(width / scale), height: px(height / scale) })
  const size = sizeAt(zoom)
  const css = getComputedStyle(el)
  const slot = document.createElement('span')
  slot.setAttribute('aria-hidden', 'true')
  Object.assign(slot.style, sizeAt(el.parentElement?.currentCSSZoom || 1), {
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
    ...size,
    position: 'fixed',
    inset: 'auto',
    margin: '0',
    display: css.display,
    overflow: css.overflow,
    'background-color': css.backgroundColor,
    color: css.color,
    border: css.border,
    padding: css.padding,
    'z-index': '2147483647',
    'pointer-events': 'auto',
    transition: 'none',
    'transform-origin': 'center',
    translate: 'none',
    rotate: 'none',
    scale: 'none',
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
  const releaseSize = pinSize(el, size)
  return {
    slot,
    rule,
    width,
    height,
    zoom,
    restore() {
      if (layer) {
        if (el.matches(':popover-open')) el.hidePopover()
        el.removeAttribute('popover')
      }
      releaseSize()
      el.removeAttribute(marker)
      tag.remove()
      slot.remove()
    }
  }
}

function fitPeak(rect: DOMRect, card: DOMRect, rotation: string, rise: number, zoom: number) {
  const matrix = new DOMMatrix(rotation)
  const dx = rect.width / 2 + 4,
    dy = rect.height / 2 + 4
  const corners = [-dx, dx].flatMap((x) => [-dy, dy].map((y) => matrix.transformPoint({ x, y })))
  function axis(key: 'x' | 'y', start: number, end: number) {
    const points = corners.map((p) => p[key] / p.w)
    const min = Math.min(...points),
      max = Math.max(...points)
    const center = rect[key] + (key === 'x' ? rect.width : rect.height) / 2
    const near = start + 10 - center,
      far = end - 10 - center
    return {
      fit: Math.max(1, far - near) / (max - min),
      offset: (shift: number, scale: number) => px(clamp(shift, near - min * scale, far - max * scale))
    }
  }
  const x = axis(
    'x',
    card.right <= rect.left ? card.right : 0,
    card.left >= rect.right ? card.left : innerWidth
  )
  const y = axis(
    'y',
    card.bottom <= rect.top ? card.bottom : 0,
    card.top >= rect.bottom ? card.top : innerHeight
  )
  const scale = Math.min(zoom, x.fit, y.fit)
  return `translate(${x.offset(0, scale)},${y.offset(-rise, scale)}) scale(${scale}) ${rotation}`
}

export function createStage(el: HTMLElement, options: ThemeOptions) {
  const stage = document.createElement('div')
  stage.className = 'stage'
  stage.setAttribute('aria-hidden', 'true')
  const face = document.createElement('div')
  face.className = 'face'
  stage.append(face)
  if (!options.scene) {
    const spark = document.createElement('i')
    spark.className = 'spark'
    stage.append(spark, spark.cloneNode())
  }
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  const duration = options.duration ?? 780
  stage.style.setProperty('--duration', duration + 'ms')
  if (getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') {
    const layers: string[] = []
    face.style.backgroundColor = 'Canvas'
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const color = getComputedStyle(parent).backgroundColor
      if (color.startsWith('rgb(')) {
        face.style.backgroundColor = color
        break
      }
      if (color !== 'rgba(0, 0, 0, 0)') layers.push(`linear-gradient(${color},${color})`)
    }
    face.style.backgroundImage = layers.join(',')
  }
  function position(origin: DOMRect, destination: DOMRect, scale: number, card: DOMRect) {
    const { width, height } = destination
    const extent = Math.max(width, height)
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius)
    const perspective = px(Math.max(620, extent * 3))
    const pitchFactor = Math.min(1, 230 / height)
    const yawFactor = Math.min(1, 230 / width)
    const swing = Math.min(1, 180 / extent)
    const rotation = `perspective(${perspective}) rotateX(${39 * pitchFactor}deg) rotateY(${-33 * yawFactor}deg) rotateZ(${-11 * swing}deg)`
    place(stage, destination)
    for (const [k, v] of Object.entries({
      dx: px(origin.x + origin.width / 2 - destination.x - width / 2),
      dy: px(origin.y + origin.height / 2 - destination.y - height / 2),
      w: px(width),
      h: px(height),
      radius: px(radius * scale + 5),
      ratio: String(1 / scale),
      magnification: String(scale),
      perspective,
      pitchFactor: String(pitchFactor),
      yawFactor: String(yawFactor),
      swing: String(swing),
      peak: fitPeak(
        destination,
        card,
        rotation,
        stage.classList.contains('docking') ? 48 : 14,
        1 + 0.16 * swing
      )
    }))
      stage.style.setProperty('--' + k, v)
  }
  return { stage, face, reduce, position }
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
  const source = inspect ? surfaceOf(el) : el
  const { stage, face, reduce, position } = createStage(source, options)
  const beam = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  beam.classList.add('beam')
  beam.innerHTML =
    '<defs><linearGradient id="light" x2="0" y2="1"><stop stop-color="#c1aaff" stop-opacity=".04"/><stop offset="1" stop-color="#bca3ff" stop-opacity=".55"/></linearGradient></defs><path fill="url(#light)"/>'
  const path = beam.querySelector('path')!
  root.append(veil, socket, stage, panel)
  if (!options.scene) veil.append(beam)
  const promoted = inspect ? null : promote(el)
  const slot = promoted?.slot ?? source
  const rule = promoted?.rule
  const zoom = promoted?.zoom ?? 1
  stage.inert = inspect
  let scale = 1
  let paintedWidth = 0,
    paintedHeight = 0
  function layout() {
    const box = slot.getBoundingClientRect()
    const label = inspect ? labelBounds(source, box)?.frame : undefined
    const rect = label ?? box
    if (!rect.width || !rect.height) return
    const w = innerWidth,
      h = innerHeight
    const margin = Math.min(options.margin ?? 56, h * 0.2)
    panel.style.maxHeight = px(Math.max(90, h * 0.46))
    const ph = panel.offsetHeight,
      pw = panel.offsetWidth
    const ew = promoted?.width ?? (label ? rect.width : source.offsetWidth || rect.width),
      eh = promoted?.height ?? (label ? rect.height : source.offsetHeight || rect.height)
    if (inspect && (paintedWidth !== ew || paintedHeight !== eh)) {
      const visual = visualOf(source)
      if (label)
        Object.assign(visual.style, {
          width: px(ew),
          height: px(eh),
          display: 'grid',
          placeItems: 'center',
          whiteSpace: 'nowrap'
        })
      face.replaceChildren(visual)
      paintedWidth = ew
      paintedHeight = eh
    }
    scale = Math.min(
      options.scale ?? 1.55,
      Math.max(1, w - 64) / ew,
      Math.max(40, h - ph - 2 * margin - 32) / eh,
      1 + 86 / Math.max(ew, eh)
    )
    const width = ew * scale,
      height = eh * scale
    const ox = rect.left + rect.width / 2,
      oy = rect.top + rect.height / 2
    const x = clamp(
      ox + Math.max(-132, Math.min(132, (w / 2 - ox) * 0.32)),
      Math.min(w / 2, Math.max(158, width / 2 + 24)),
      Math.max(w / 2, w - Math.max(158, width / 2 + 24))
    )
    const above = oy >= h / 2
    const padding = Math.min(margin, Math.max(0, (h - ph - height - 44) / 2))
    const gap = padding + 14 + height / 2
    const edge = height / 2 + padding + 12
    const distance = Math.max(118, (height + rect.height) / 2 + 42)
    let y = above
      ? clamp(oy - distance, ph + gap + 12, h - edge)
      : clamp(oy + distance, edge, h - ph - gap - 12)
    let panelY = above ? y - gap - ph : y + gap
    const clearance = (height + rect.height) / 2 + 22
    if (Math.abs(y - oy) < clearance && !options.scene) {
      const fitsAbove = oy - rect.height / 2 - ph >= 34 && oy + clearance <= h - edge
      const fitsBelow = oy + rect.height / 2 + ph + 34 <= h && oy - clearance >= edge
      if (fitsAbove && (above || !fitsBelow)) {
        panelY = oy - rect.height / 2 - ph - 24
        y = Math.min(oy + distance, h - edge)
      } else if (fitsBelow) {
        panelY = oy + rect.height / 2 + 24
        y = Math.max(oy - distance, edge)
      }
    }
    const card = new DOMRect(clamp(x - pw / 2, 12, w - pw - 12), clamp(panelY, 12, h - ph - 12), pw, ph)
    panel.style.left = px(card.x)
    panel.style.top = px(card.y)
    place(socket, rect)
    socket.style.setProperty('--swing', String(Math.min(1, 180 / Math.max(rect.width, rect.height))))
    position(rect, new DOMRect(x - width / 2, y - height / 2, width, height), scale, card)
    veil.style.setProperty('--x', px(x))
    veil.style.setProperty('--y', px(y))
    path.setAttribute('d', `M${rect.left} ${oy}H${rect.right}L${x + width / 2} ${y}H${x - width / 2}Z`)
    rule?.setProperty('left', px((x - ew / 2) / zoom), 'important')
    rule?.setProperty('top', px((y - eh / 2) / zoom), 'important')
    sync()
  }
  function sync() {
    if (!rule) return
    const transform = getComputedStyle(face).transform
    const motion = transform === 'none' ? '' : transform
    const value = `scale(${1 / zoom}) ${motion} scale(${scale * zoom})`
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
  if (promoted && panel.dataset.advance === 'click') {
    el.addEventListener(
      'click',
      () => {
        // A click can unmount its own control before the next step has a target.
        face.replaceChildren(visualOf(el))
      },
      { capture: true, signal, once: true }
    )
  }
  el.addEventListener('pointerdown', () => stage.classList.add('pressed'), events)
  window.addEventListener('pointerup', () => stage.classList.remove('pressed'), events)
  let frame = 0
  if (promoted && !reduce.matches) {
    const motion = face
      .getAnimations()
      .find(
        (animation) =>
          animation.effect instanceof KeyframeEffect &&
          animation.effect.getKeyframes().some((key) => key.transform)
      )
    const end = motion?.effect?.getComputedTiming().endTime
    if (motion && typeof end === 'number' && Number.isFinite(end)) {
      // Sample both layers on the same frame, even when the compositor runs ahead.
      motion.pause()
      const start = performance.now()
      const follow = (now: number) => {
        if (now - start < end) {
          motion.currentTime = Math.max(0, now - start)
          frame = requestAnimationFrame(follow)
        } else motion.finish()
        sync()
      }
      follow(start)
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      if (!reduce.matches && el.isConnected) {
        stage.inert = true
        stage.style.setProperty('--depart', getComputedStyle(face).transform)
        if (promoted) face.replaceChildren(visualOf(el))
      }
      promoted?.restore()
      if (reduce.matches || !el.isConnected) return
      stage.classList.add('leaving')
      stage.style.pointerEvents = 'none'
      setTimeout(() => stage.remove(), 280)
    },
    { once: true }
  )
  return veil
}
