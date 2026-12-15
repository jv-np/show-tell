import { watchBounds, type Control, type Theme, type ThemeAPI, type View } from '@show-tell/core'
import { anchor, lift, place } from './lift.js'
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
export type Messages = typeof english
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

function panel(name: string, title: string, close: () => void, messages: Messages) {
  const container = node('section', 'panel ' + name)
  container.setAttribute('role', 'dialog')
  container.setAttribute('aria-label', title)
  const header = node('header')
  header.append(node('h2', '', title), button('close', '×', close, messages.close))
  container.append(header)
  return container
}

function inquiry(api: ThemeAPI, controls: Control[], signal: AbortSignal, messages: Messages) {
  const layer = node('div', 'inquiry')
  const hint = node('div', 'panel hint')
  hint.append(node('span', '', messages.pick), button('close', '×', api.close, messages.cancel))
  controls.forEach(({ element, label }, i) => {
    const mark = button('mark', '', () => api.inspect(element), label)
    mark.style.setProperty('--delay', i * 0.12 + 's')
    watchBounds(element, signal, (rect) => place(mark, rect))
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
      const r = element.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height
      mark.style.setProperty('--mx', x * 100 + '%')
      mark.style.setProperty('--my', y * 100 + '%')
      mark.style.setProperty('--rx', (0.5 - y) * 22 + 'deg')
      mark.style.setProperty('--ry', (x - 0.5) * 27 + 'deg')
    }
    layer.append(mark)
  })
  function position() {
    let bottomBusy = false
    controls.forEach(({ element }) => {
      const rect = element.getBoundingClientRect()

      if (rect.bottom > innerHeight - 85 && rect.top < innerHeight) bottomBusy = true
    })
    hint.classList.toggle('top', bottomBusy)
  }
  const ro = new ResizeObserver(position)
  controls.forEach((c) => ro.observe(c.element))
  signal.addEventListener('abort', () => ro.disconnect(), { once: true })
  window.addEventListener('scroll', position, { capture: true, signal })
  window.addEventListener('resize', position, { signal })
  position()
  layer.append(hint)
  layer.onclick = (e) => {
    if (e.target === layer) api.close()
  }
  return layer
}

function surface(view: View, api: ThemeAPI, signal: AbortSignal, messages: Messages, surfaces?: Surfaces) {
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
      for (const item of view.questions)
        menu.append(button('question', item.question, () => api.start(item.id)))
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
      if (view.total > 1) tip.append(node('small', '', messages.progress(view.index + 1, view.total)))
      tip.append(node('p', '', view.control.explanation))
      if (view.advance === 'next')
        tip.append(button('primary', view.index === view.total - 1 ? messages.done : messages.next, api.next))
      return tip
    }
  }
}

export function createTheme(options: ThemeOptions = {}): Theme {
  return (api) => {
    const messages = { ...english, ...options.messages }
    api.host.addEventListener('click', (event) => event.stopPropagation(), { signal: api.signal })
    const root = api.host.attachShadow({ mode: 'open' })
    const style = node('style', '', styles + (options.css ?? '') + reduced)
    const live = node('span', 'announce')
    live.setAttribute('role', 'status')
    live.setAttribute('aria-live', 'polite')
    root.append(style, live)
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
          el.matches('[popover]:not([data-show-tell-lift])')
        )
          syncLayer()
      },
      { capture: true, signal: api.signal }
    )
    let opened = false
    return (view, signal) => {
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
        search.oninput = () => {
          const query = normalize(search.value.trim())
          items.forEach((item) => (item.hidden = !normalize(item.textContent ?? '').includes(query)))
        }
        items[0]?.before(search)
      }
      const exiting = root.querySelector('.leaving')
      for (const child of Array.from(root.children)) {
        if (child !== style && child !== live) child.remove()
      }
      live.textContent = view.kind === 'focus' ? view.control.explanation : ''
      if (view.kind === 'closed') {
        if (exiting) root.append(exiting)
        root.append(el)
        if (opened) el.focus({ preventScroll: true })
        return
      }
      opened = true
      const focused = view.kind === 'focus'
      const real = focused && view.advance !== 'inspect' ? view.control.element : null
      if (focused) {
        el.classList.add('tip')
        if (view.control.presentation === 'anchor') {
          anchor(root, view.control.element, el, signal)
        } else {
          const veil = lift(root, view.control.element, el, view.advance === 'inspect', options, signal)
          veil.onclick = api.close
        }
      } else root.append(el)
      const tabStops = () => {
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]'
          )
        )
        if (real) {
          items.unshift(
            ...real.querySelectorAll<HTMLElement>(
              'button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]'
            )
          )
          if (real.tabIndex >= 0) items.unshift(real)
        }
        return items.filter((item) => item.getClientRects().length)
      }
      const first = real
        ? tabStops()[0]
        : (el.querySelector<HTMLElement>('.inspect,.question,.primary,.mark') ?? el.querySelector('button'))
      first?.focus({ preventScroll: true })
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Tab') return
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
  }
}

export const original = createTheme()
