import { watchBounds } from '@show-tell/core'
import type { ThemeOptions } from './index.js'
import { createStage, place } from './lift.js'
import { surfaceOf } from './geometry.js'
import { visualOf } from './visual.js'

const clamp = (n: number, max: number) => Math.max(12, Math.min(n, max - 12))

function aperture(rect: DOMRect) {
  const x = rect.left,
    y = rect.top,
    w = rect.width,
    h = rect.height
  const r = Math.min(14, w / 2, h / 2)
  return `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z")`
}

export function anchor(
  root: ShadowRoot,
  element: HTMLElement,
  panel: HTMLElement,
  options: ThemeOptions,
  signal: AbortSignal,
  previous?: DOMRect
) {
  const veil = document.createElement('div')
  veil.className = 'veil spotlight'
  const frame = document.createElement('div')
  frame.className = 'socket anchor'
  const pointer = document.createElement('div')
  pointer.className = 'pointer'
  root.append(veil, frame, pointer, panel)
  const source = surfaceOf(element)
  const { stage, face, reduce, position } = createStage(source, options)
  function settle() {
    stage.remove()
    frame.classList.remove('lifting')
  }
  if (!reduce.matches) {
    stage.classList.add('docking')
    stage.inert = true
    face.append(visualOf(source))
    frame.classList.add('lifting')
    frame.after(stage)
    for (const event of ['pointerdown', 'keydown', 'input']) {
      element.addEventListener(event, settle, { capture: true, signal, once: true })
    }
  }
  function align() {
    const rect = source.getBoundingClientRect()
    const w = innerWidth,
      h = innerHeight
    const cx = rect.x + rect.width / 2,
      cy = rect.y + rect.height / 2
    const hole = new DOMRect(rect.x - 5, rect.y - 5, rect.width + 10, rect.height + 10)
    place(frame, hole)
    veil.style.clipPath = aperture(hole)
    veil.style.setProperty('--x', cx + 'px')
    veil.style.setProperty('--y', cy + 'px')

    const right = w - rect.right,
      below = h - rect.bottom
    const onRight = right >= rect.left - 1
    const side = onRight ? right : rect.left
    const beside = side >= 288
    panel.style.maxWidth = beside ? side - 36 + 'px' : ''
    const active = document.activeElement
    const focused =
      active && active !== element && element.contains(active) ? active.getBoundingClientRect() : null
    const vertical = Math.max(rect.top, below)
    const strip = !beside && vertical < 210 && panel.hasAttribute('data-advance')
    const wide = strip && w >= 540
    const crowded = !beside && vertical < (wide ? 100 : 136)
    const after = beside
      ? onRight
      : crowded && focused
        ? focused.top < h - focused.bottom
        : below >= rect.top - 1
    const room = beside ? h : after ? below : rect.top
    const gap = beside ? 24 : room < 260 ? 18 : 32
    const space = room - gap - 12
    panel.classList.toggle('compact', space < 232)
    panel.classList.toggle('strip', strip)
    panel.style.maxHeight = Math.max(wide ? 80 : crowded ? 150 : 104, Math.min(h * 0.68, space)) + 'px'
    const pw = panel.offsetWidth,
      ph = panel.offsetHeight
    pointer.style.display = space < 94 ? 'none' : ''
    const x = clamp(beside ? (after ? rect.right + gap : rect.left - pw - gap) : cx - pw / 2, w - pw)
    const y = clamp(beside ? cy - ph / 2 : after ? rect.bottom + gap : rect.top - ph - gap, h - ph)
    if (stage.isConnected) position(rect, rect, 1, new DOMRect(x, y, pw, ph))
    panel.style.left = x + 'px'
    panel.style.top = y + 'px'
    const offset = (mid: number, start: number, size: number) =>
      Math.min(start + size - 34, Math.max(mid, start + 34))
    pointer.style.left = (beside ? (after ? x : x + pw) : offset(cx, x, pw)) + 'px'
    pointer.style.top = (beside ? offset(cy, y, ph) : after ? y : y + ph) + 'px'
    if (previous && !reduce.matches) {
      const timing = { duration: 310, easing: 'cubic-bezier(.2,.75,.2,1)' }
      veil.animate([{ clipPath: aperture(previous) }, { clipPath: aperture(hole) }], timing)
      frame.animate(
        [
          {
            left: previous.x + 'px',
            top: previous.y + 'px',
            width: previous.width + 'px',
            height: previous.height + 'px'
          },
          {}
        ],
        timing
      )
    }
    previous = undefined
  }

  function popup() {
    const open =
      element.matches('[role=combobox][aria-expanded=true], [aria-haspopup][aria-expanded=true]') ||
      !!element.querySelector('[role=combobox][aria-expanded=true], [aria-haspopup][aria-expanded=true]')
    for (const surface of [panel, pointer, veil, frame]) surface.hidden = open
    if (open) settle()
    else align()
  }

  watchBounds(source, signal, align)
  element.addEventListener('focusin', align, { signal })
  const observer = new MutationObserver(popup)
  observer.observe(element, { attributes: true, attributeFilter: ['aria-expanded'], subtree: true })
  const resize = new ResizeObserver(align)
  resize.observe(panel)
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      resize.disconnect()
    },
    { once: true }
  )
  window.addEventListener('resize', align, { signal })
  popup()
  if (stage.isConnected) {
    options.scene?.(stage, signal, { element, origin: element, inspect: false })
    Promise.allSettled(face.getAnimations().map((animation) => animation.finished)).then(settle)
  }
  return veil
}
