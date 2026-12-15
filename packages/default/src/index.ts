import type { Control, Theme, ThemeAPI, View } from '@show-tell/core'
import { exposed, labelBounds, scrollPanel, surfaceOf } from './geometry.js'
import { lift, place } from './lift.js'
import { anchor } from './spotlight.js'
import { styles, reduced } from './styles.js'

type Surfaces = {
  [K in View['kind']]?: (view: Extract<View, { kind: K }>, api: ThemeAPI, signal: AbortSignal) => HTMLElement
}

const english = {
  help: 'Help',
  menu: 'How can I help?',
  inspect: "What's this?",
  pick: 'Pick a highlighted control',
  cancel: 'Cancel inquiry',
  close: 'Close',
  news: "What's new",
  show: 'Show me how',
  empty: 'No updates yet.',
  back: '← Back',
  waiting: 'Finding the next control…',
  unavailable: 'This step isn’t available here.',
  retry: 'Try again',
  backToHelp: 'Back to help',
  done: 'Done',
  next: 'Next',
  progress: (current: number, total: number) => `Step ${current} of ${total}`
}
const cues = {
  click: 'To continue, tap the glowing control',
  change: 'Select a new value',
  noMatches: 'No matching topics',
  step: (number: number) => `Step ${number}`
}
export type Messages = typeof english & Partial<typeof cues>
export interface ThemeOptions {
  messages?: Partial<Messages>
  searchLabel?: string
  name?: string
  css?: string
  duration?: number
  scale?: number
  margin?: number
  scene?: (
    stage: HTMLElement,
    signal: AbortSignal,
    context: { element: HTMLElement; origin: HTMLElement; inspect: boolean }
  ) => void
  surfaces?: Surfaces
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = '') {
  const el = document.createElement(tag)
  el.className = name
  el.textContent = text
  return el
}

function button(name: string, text: string, action: () => void, label?: string) {
  const el = node('button', name, text)
  el.type = 'button'
  if (label) el.setAttribute('aria-label', label)
  el.onclick = action
  return el
}

function icon(path: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('glyph')
  const line = document.createElementNS(svg.namespaceURI, 'path')
  line.setAttribute('d', path)
  svg.append(line)
  return svg
}

function key() {
  const glyph = node('span', 'key', '?')
  glyph.setAttribute('aria-hidden', 'true')
  return glyph
}

function panel(name: string, title: string, close: () => void, messages: Messages) {
  const container = node('section', 'panel ' + name)
  container.setAttribute('role', 'dialog')
  container.setAttribute('aria-label', title)
  const header = node('header')
  if (name !== 'tip') header.append(key(), node('h2', '', title))
  const dismiss = button('close', '', close, messages.close)
  dismiss.append(icon('M6 6l12 12M6 18L18 6'))
  header.append(dismiss)
  container.append(header)
  return container
}

function inquiry(api: ThemeAPI, controls: Control[], signal: AbortSignal, messages: Messages) {
  const layer = node('div', 'inquiry')
  const hint = node('div', 'panel hint')
  hint.append(node('span', '', messages.pick), button('close', '×', api.close, messages.cancel))
  const marks = controls.map(({ element, label }, i) => {
    const mark = button('mark', '', () => api.inspect(element), label)
    const rim = node('span', 'rim')
    rim.setAttribute('aria-hidden', 'true')
    mark.append(rim)
    mark.style.setProperty('--delay', i * 0.12 + 's')
    const activate = () => {
      layer.querySelector('.active')?.classList.remove('active')
      mark.classList.add('active')
    }
    mark.onpointerenter = activate
    mark.onfocus = () => {
      element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
      activate()
    }
    mark.onblur = mark.onpointerleave = () => mark.classList.remove('active')
    mark.onpointermove = (e) => {
      const x = Math.min(1, Math.max(0, e.offsetX / (mark.offsetWidth || 1)))
      const y = Math.min(1, Math.max(0, e.offsetY / (mark.offsetHeight || 1)))
      mark.style.setProperty('--mx', x * 100 + '%')
      mark.style.setProperty('--my', y * 100 + '%')
      mark.style.setProperty('--rx', (0.5 - y) * 22 + 'deg')
      mark.style.setProperty('--ry', (x - 0.5) * 27 + 'deg')
    }
    return { element, mark, rim }
  })

  let dirty = true
  let boxes: HTMLElement[] = []
  let last: DOMRect[] = []
  let frame: number
  const invalidate = () => {
    dirty = true
  }
  function position() {
    if (dirty) boxes = marks.map(({ element }) => surfaceOf(element))
    const bounds = boxes.map((box) => box.getBoundingClientRect())
    if (
      dirty ||
      bounds.some((rect, i) => {
        const old = last[i]
        return rect.x !== old.x || rect.y !== old.y || rect.width !== old.width || rect.height !== old.height
      })
    ) {
      dirty = false
      last = bounds
      const visible = boxes.map((box, i) => {
        const rect = bounds[i]
        if (rect.bottom <= 0 || rect.top >= innerHeight) return
        const label = labelBounds(box, rect)
        if (!exposed(box, label?.text ?? rect, api.host)) return
        return { rect, label: label?.frame, radius: getComputedStyle(box).borderRadius }
      })
      let next: HTMLElement = hint
      for (let i = marks.length - 1; i >= 0; i--) {
        const { mark, rim } = marks[i]
        const item = visible[i]
        if (!item) {
          mark.classList.remove('active')
          mark.remove()
          continue
        }
        if (!mark.parentNode) layer.insertBefore(mark, next)
        next = mark
        const { rect, label, radius } = item
        place(mark, rect)
        const extent = Math.max(rect.width, rect.height)
        mark.style.setProperty('--tilt', String(Math.min(1, (120 / extent) ** 2)))
        if (label) place(rim, new DOMRect(label.x - rect.x, label.y - rect.y, label.width, label.height))
        else rim.removeAttribute('style')
        rim.style.setProperty('--radius', label ? '7px' : radius === '0px' ? '10px' : radius)
      }
      const middle = visible.filter(
        (item) => item && item.rect.left < innerWidth / 2 + 160 && item.rect.right > innerWidth / 2 - 160
      )
      hint.classList.toggle(
        'top',
        middle.some((item) => item && item.rect.bottom > innerHeight - 85) &&
          !middle.some((item) => item && item.rect.top < 85)
      )
    }
    frame = requestAnimationFrame(position)
  }
  const observer = new MutationObserver(invalidate)
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    },
    { once: true }
  )
  for (const type of ['resize', 'scroll', 'transitionend', 'animationend'])
    window.addEventListener(type, invalidate, { capture: true, signal })
  layer.append(hint)
  position()
  layer.onwheel = (event) => scrollPanel(api.host, event)
  layer.onclick = (e) => {
    if (e.target === layer) api.close()
  }
  return layer
}

function surface(
  view: View,
  api: ThemeAPI,
  signal: AbortSignal,
  messages: Required<Messages>,
  surfaces?: Surfaces
) {
  switch (view.kind) {
    case 'closed':
      if (surfaces?.closed) return surfaces.closed(view, api, signal)

      return button('launcher' + (view.unread ? ' unread' : ''), '?', api.menu, messages.help)
    case 'menu': {
      if (surfaces?.menu) return surfaces.menu(view, api, signal)

      const menu = panel('menu', messages.menu, api.close, messages)
      if (view.canInspect) {
        const inspect = button('inspect', messages.inspect, api.inquire)
        inspect.insertAdjacentHTML(
          'afterbegin',
          '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M9 9l4 11 2-5 5-2Z"/></svg>'
        )
        menu.append(inspect)
      }
      const list = node('div', 'questions')
      for (const item of view.questions)
        list.append(button('question', item.question, () => api.start(item.id)))
      menu.append(list)
      const news = button('news' + (view.unread ? ' unread' : ''), messages.news, api.news)
      news.insertAdjacentHTML(
        'afterbegin',
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m10 4 2 7 7 2-7 2-2 7-2-7-7-2 7-2zm9-3v6m-3-3h6"/></svg>'
      )
      menu.append(news)
      return menu
    }
    case 'inquiry':
      if (surfaces?.inquiry) return surfaces.inquiry(view, api, signal)
      return inquiry(api, view.controls, signal, messages)
    case 'news': {
      if (surfaces?.news) return surfaces.news(view, api, signal)

      const news = panel('releases', messages.news, api.close, messages)
      for (const { title, body, date, tutorial } of view.releases) {
        const entry = node('article')
        if (date) entry.append(node('small', '', date))
        entry.append(node('h3', '', title), node('p', '', body))
        if (tutorial)
          entry.append(
            button(
              'primary',
              messages.show,
              typeof tutorial === 'string' ? () => api.start(tutorial) : api.inquire
            )
          )
        news.append(entry)
      }
      if (!view.releases.length) news.append(node('p', '', messages.empty))
      news.append(button('back', messages.back, api.menu))
      return news
    }
    case 'waiting':
    case 'unavailable': {
      if (view.kind === 'waiting' && surfaces?.waiting) return surfaces.waiting(view, api, signal)
      if (view.kind === 'unavailable' && surfaces?.unavailable) return surfaces.unavailable(view, api, signal)
      const waiting = view.kind === 'waiting'
      const message = panel('notice', view.question, api.close, messages)
      message.append(node('p', '', waiting ? messages.waiting : messages.unavailable))
      if (!waiting)
        message.append(
          button('primary', messages.retry, api.retry),
          button('back', messages.backToHelp, api.menu)
        )
      return message
    }
    case 'focus': {
      if (surfaces?.focus) return surfaces.focus(view, api, signal)

      const tip = panel('tip', view.control.label, api.close, messages)
      tip.dataset.advance = view.advance
      const header = tip.querySelector('header')!
      const home = button('home', '', api.menu, messages.backToHelp)
      home.title = messages.backToHelp
      home.append(key())
      const multi = view.total > 1
      const last = view.index === view.total - 1
      const status = node('div', 'status')
      if (multi) {
        const track = node('div', 'track')
        track.setAttribute('aria-hidden', 'true')
        for (let i = 0; i < view.total; i++)
          track.append(node('i', i < view.index ? 'past' : i === view.index ? 'current' : ''))
        const count = view.provisional
          ? messages.step(view.index + 1)
          : messages.progress(view.index + 1, view.total)
        if (view.provisional) track.classList.add('pending')
        status.append(node('small', '', count), track)
        if (view.question) status.title = view.question
      } else status.append(node('small', '', view.advance === 'inspect' ? messages.inspect : messages.help))
      header.prepend(home, status)
      const title =
        multi && view.question && view.control.label === view.control.question
          ? view.question
          : view.control.label
      tip.append(node('h2', '', title), node('p', '', view.control.explanation))
      const actions = node('div', 'actions')
      if (view.canGoBack) actions.append(button('previous', messages.back, api.previous))
      if (view.advance === 'next') {
        const next = button('primary', last ? messages.done : messages.next, api.next)
        next.append(icon(last ? 'M5 12l4 4L19 6' : 'M4 12h16m-7-7 7 7-7 7'))
        const action = view.nextAction
        if (action) {
          const update = () => {
            next.disabled = action.matches(':disabled,[aria-disabled=true]')
          }
          update()
          const observer = new MutationObserver(update)
          observer.observe(action, { attributeFilter: ['disabled', 'aria-disabled'] })
          for (
            let field = action.closest('fieldset');
            field;
            field = field.parentElement?.closest('fieldset') ?? null
          )
            observer.observe(field, { attributeFilter: ['disabled'] })
          signal.addEventListener('abort', () => observer.disconnect(), { once: true })
        }
        actions.append(next)
      } else if (view.advance !== 'inspect') {
        const cue = node('div', 'cue', messages[view.advance])
        cue.prepend(
          icon(view.advance === 'click' ? 'M8 8l5 13 2-6 6-2zM5 5 3 3m8 1V1M4 11H1' : 'M5 9l7 7 7-7')
        )
        actions.append(cue)
      }
      if (actions.childElementCount) tip.append(actions)
      return tip
    }
  }
}

function inPlace({ presentation, element }: Control) {
  if (presentation) return presentation === 'anchor'
  return !!(
    element.closest('table,[role=tablist],[role=menu],[role=listbox],[role=grid]') ||
    element.matches(
      'input,select,textarea,dialog,canvas,iframe,[popover],[contenteditable],[aria-haspopup],[aria-expanded],[role=combobox]'
    ) ||
    element.querySelector('button,a,input,select,textarea,canvas,iframe,[contenteditable],[role=combobox]')
  )
}

export function createTheme(options: ThemeOptions = {}): Theme {
  return (api) => {
    const zoom = api.host.parentElement?.currentCSSZoom || 1
    if (zoom !== 1) api.host.style.zoom = String(1 / zoom)
    const messages = { ...english, ...cues, ...options.messages }
    for (const event of ['pointerdown', 'mousedown', 'click'])
      api.host.addEventListener(event, (e) => e.stopPropagation(), { signal: api.signal })
    const root = api.host.attachShadow({ mode: 'open' })
    const style = node('style', '', styles + (options.css ?? '') + reduced)
    const live = node('span', 'announce')
    live.setAttribute('aria-atomic', 'true')
    live.setAttribute('aria-live', 'polite')
    root.append(style, live)
    let lifted: HTMLElement | null = null
    function syncLayer() {
      const host = api.host
      if (!host.isConnected || typeof host.showPopover !== 'function') return
      if (host.matches(':popover-open')) host.hidePopover()
      if (document.querySelector(':popover-open:not([data-show-tell-lift])')) {
        host.popover = 'manual'
        host.showPopover()
      } else host.removeAttribute('popover')
    }
    document.addEventListener(
      'toggle',
      (event) => {
        const el = event.target
        if (
          el instanceof HTMLElement &&
          el !== api.host &&
          !lifted?.matches(':popover-open') &&
          el.matches('[popover]:not([data-show-tell-lift])')
        )
          syncLayer()
      },
      { capture: true, signal: api.signal }
    )
    let opened = false
    let filter = ''
    let scroll = 0
    function render(view: View, signal: AbortSignal) {
      const previous = root.querySelector('.tip')?.getBoundingClientRect()
      const aperture = root.querySelector('.anchor')?.getBoundingClientRect()
      syncLayer()
      const el = surface(view, api, signal, messages, options.surfaces)
      if (
        view.kind === 'menu' &&
        options.searchLabel &&
        view.questions.length > 6 &&
        !options.surfaces?.menu
      ) {
        const search = node('input', 'search')
        search.type = 'search'
        search.placeholder = options.searchLabel
        search.setAttribute('aria-label', options.searchLabel)
        const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
        const items = el.querySelectorAll<HTMLElement>('.question')
        const field = node('label', 'field')
        field.append(icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6'), search)
        const list = el.querySelector<HTMLElement>('.questions')!
        const empty = node('p', 'empty', messages.noMatches)
        empty.setAttribute('role', 'status')
        list.before(field)
        list.append(empty)
        function apply() {
          filter = search.value
          const query = normalize(filter.trim())
          let count = 0
          items.forEach((item) => {
            item.hidden = !normalize(item.textContent ?? '').includes(query)
            if (!item.hidden) count++
          })
          empty.hidden = count > 0
        }
        search.value = filter
        search.oninput = apply
        apply()
        if (!empty.hidden && !root.activeElement?.matches('.search')) {
          search.value = ''
          apply()
        }
      }
      const oldList = root.querySelector('.questions')
      if (oldList) scroll = oldList.scrollTop
      const typing = root.activeElement?.matches('.search')
      const exiting = root.querySelector('.leaving')
      for (const child of Array.from(root.children)) {
        if (child !== style && child !== live) child.remove()
      }
      live.textContent = view.kind === 'focus' ? view.control.explanation : ''
      if (view.kind === 'closed') {
        filter = ''
        scroll = 0
        if (exiting) root.append(exiting)
        root.append(el)
        if (opened) el.focus({ preventScroll: true })
        return
      }
      opened = true
      const focused = view.kind === 'focus'
      const real = focused && view.advance !== 'inspect' ? view.control.element : null
      const anchored = focused && view.advance !== 'inspect' && inPlace(view.control)
      lifted = anchored ? null : real
      if (focused) {
        el.classList.add('tip')
        const veil = anchored
          ? anchor(root, view.control.element, el, options, signal, aperture)
          : lift(root, view.control.element, el, view.advance === 'inspect', options, signal)
        veil.onclick = api.close
        if (previous && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.style.animation = 'none'
          const next = el.getBoundingClientRect()
          const dx = previous.left - next.left,
            dy = previous.top - next.top
          const scale = Math.min(1, 150 / Math.max(1, Math.hypot(dx, dy)))
          el.animate(
            [
              { transform: `translate(${dx * scale}px,${dy * scale}px) scale(.95)`, opacity: 0.15 },
              { transform: 'none', opacity: 1 }
            ],
            { duration: 310, easing: 'cubic-bezier(.18,.85,.25,1)' }
          )
          veil.style.animation = 'none'
        }
      } else root.append(el)
      const list = el.querySelector('.questions')
      if (list) list.scrollTop = scroll
      const tabStops = () => {
        const selector = 'button,a[href],input,select,textarea,[tabindex],[contenteditable]'
        const items = Array.from(root.querySelectorAll<HTMLElement>(selector))
        if (real) items.unshift(real, ...real.querySelectorAll<HTMLElement>(selector))
        return items.filter(
          (item) =>
            item.tabIndex >= 0 &&
            !item.matches(':disabled') &&
            !item.closest('[inert]') &&
            item.getClientRects().length &&
            getComputedStyle(item).visibility === 'visible'
        )
      }
      const first = real
        ? tabStops()[0]
        : (el.querySelector<HTMLElement>('.inspect,.question,.primary,.mark') ??
          el.querySelector('button:not([hidden])'))
      const resume = typing ? el.querySelector<HTMLInputElement>('.search') : null
      const active = document.activeElement
      const current = active instanceof HTMLElement && real?.contains(active) ? active : null
      const reading =
        view.kind === 'focus' &&
        view.advance === 'next' &&
        anchored &&
        (!first?.matches('input,textarea,select,[contenteditable]') ||
          !!first.closest('[role=combobox],[aria-haspopup]:not([aria-haspopup=false])'))
      if (real) {
        el.addEventListener(
          'mousedown',
          (event) => {
            if (
              real.contains(document.activeElement) &&
              event.target instanceof Element &&
              event.target.closest('button')
            )
              event.preventDefault()
          },
          { signal }
        )
      }
      const focus =
        resume ?? current ?? ((reading && el.querySelector<HTMLElement>('.primary:enabled')) || first)
      focus?.focus({ preventScroll: true })
      if (resume) resume.setSelectionRange(resume.value.length, resume.value.length)
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Tab' || el.hidden) return
          const items = tabStops()
          if (!items.length) return
          const index = items.indexOf((root.activeElement ?? document.activeElement) as HTMLElement)
          event.preventDefault()
          items[(index + (event.shiftKey ? -1 : 1) + items.length) % items.length].focus()
        },
        { signal, capture: true }
      )
      if (view.kind === 'menu' || view.kind === 'news') {
        window.addEventListener(
          'pointerdown',
          (event) => {
            if (!event.composedPath().includes(api.host)) api.close()
          },
          { capture: true, signal }
        )
      }
    }
    return (view, signal) => {
      if (view.kind !== 'waiting' || options.surfaces?.waiting) return render(view, signal)
      const old = root.querySelector<HTMLElement>('.panel')
      if (old) old.inert = true
      const timer = setTimeout(() => render(view, signal), 160)
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    }
  }
}

export const original = createTheme()
