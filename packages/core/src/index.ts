import type { Control, Options, ShowTell, Step, Target, Theme, ThemeAPI, Tutorial, View } from './types.js'
export { watchBounds } from './bounds.js'
export type * from './types.js'

function visible(element: HTMLElement) {
  return (
    element.isConnected &&
    !element.closest('[inert],[hidden],[aria-hidden="true"]') &&
    element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === 'visible'
  )
}

function describe(element: HTMLElement, text?: string): Control {
  const label =
    element.getAttribute('aria-label') ||
    element.title ||
    element.innerText?.trim() ||
    element.dataset.question ||
    element.dataset.showTell ||
    ''
  return {
    element,
    label,
    id: element.dataset.showTell,
    question: element.dataset.question,
    explanation: text ?? element.dataset.explain ?? ''
  }
}

function matches(a: View, b: View) {
  if (a.kind === 'menu' && b.kind === 'menu') {
    return a.canInspect === b.canInspect && JSON.stringify(a.questions) === JSON.stringify(b.questions)
  }
  if (a.kind !== 'inquiry' || b.kind !== 'inquiry') return false
  return (
    a.controls.length === b.controls.length &&
    a.controls.every((c, i) => {
      const next = b.controls[i]
      return c.element === next.element && c.label === next.label && c.explanation === next.explanation
    })
  )
}

export function createShowTell(options: Options): ShowTell {
  const { root = document.body, tutorials = [], releases = [], timeout = 5000, storageKey } = options
  const lifetime = new AbortController()
  let display = new AbortController()
  let renderer = new AbortController()
  let render: ReturnType<Theme>
  let view: View
  let tour: Tutorial | undefined
  let index = 0
  let skipped = 0
  let previous: HTMLElement | null = null
  let host: HTMLElement
  let read = ''
  if (storageKey) {
    try {
      read = localStorage.getItem(storageKey) || ''
    } catch {}
  }
  const unread = () => !!releases.length && read !== releases[0].id

  function present(next: View) {
    if (lifetime.signal.aborted) return
    if (next.kind !== 'closed' && view?.kind === 'closed') {
      const active = document.activeElement
      previous = active instanceof HTMLElement && active !== host ? active : null
    }
    display.abort()
    display = new AbortController()
    view = next
    render(view, display.signal)
  }

  function close() {
    if (view.kind === 'closed') return
    tour = undefined
    present({ kind: 'closed', unread: unread() })
    if (previous?.isConnected) previous.focus({ preventScroll: true })
    previous = null
  }

  function controls() {
    if (options.discover) return options.discover(root).filter((c) => visible(c.element))
    return [...root.querySelectorAll<HTMLElement>('[data-explain]')]
      .filter((el) => !host.contains(el) && visible(el) && el.dataset.explain?.trim())
      .map((el) => describe(el))
  }

  function find(target: Target): Control | undefined {
    if (typeof target === 'function') {
      const el = target()
      return el && visible(el)
        ? (options.discover && controls().find((c) => c.element === el)) || describe(el)
        : undefined
    }
    if (options.discover) return controls().find((c) => c.id === target)
    const el = [...root.querySelectorAll<HTMLElement>('[data-show-tell]')].find(
      (el) => el.dataset.showTell === target && visible(el)
    )
    return el ? describe(el) : undefined
  }

  function available(elements: readonly Control[]) {
    const entries = new Map<string, Tutorial>()
    for (const item of tutorials) {
      if (!item.when || item.when()) entries.set(item.id, item)
    }
    for (const control of elements) {
      const { element, question, steps } = control
      const id = control.id || question
      if (!id || !question || entries.has(id) || element.matches(':disabled,[aria-disabled=true]')) continue
      const target = control.id ?? (() => element)
      entries.set(id, { id, question, steps: steps ?? [{ target, advance: 'click' }] })
    }
    return entries
  }

  function context(kind: 'menu' | 'inquiry'): View {
    const elements = controls()
    if (kind === 'inquiry') return { kind, controls: elements }
    const questions = Array.from(available(elements).values(), ({ id, question }) => ({ id, question }))
    return { kind, questions, canInspect: elements.length > 0, unread: unread() }
  }

  function menu() {
    tour = undefined
    present(context('menu'))
  }

  function news() {
    read = releases[0]?.id ?? ''
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, read)
      } catch {}
    }
    present({ kind: 'news', releases })
  }

  function inspect(element: HTMLElement) {
    if (view.kind !== 'inquiry' || !visible(element)) return
    const control = view.controls.find((c) => c.element === element)
    if (control) present({ kind: 'focus', control, advance: 'inspect', index: 0, total: 1 })
  }

  let ready = false
  function resolveStep(step: Step) {
    if (!tour || !ready || view.kind !== 'waiting') return
    const control = find(step.target)
    if (!control) return
    const el = control.element
    const advance = step.advance ?? 'next'
    if (advance !== 'next' && el.matches(':disabled,[aria-disabled=true]')) return
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    present({
      kind: 'focus',
      control: step.text ? { ...control, explanation: step.text } : control,
      advance,
      index: index - skipped,
      total: tour.steps.length - skipped
    })
  }

  function enter() {
    if (!tour || lifetime.signal.aborted) return
    while (tour.steps[index]?.skip?.()) {
      index++
      skipped++
    }
    const step = tour.steps[index]
    if (!step) return close()
    const question = tour.question
    ready = false
    present({ kind: 'waiting', question })
    const { signal } = display
    const fail = () => {
      if (!signal.aborted) present({ kind: 'unavailable', question })
    }
    const timer = setTimeout(fail, timeout)
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    function prepared() {
      if (signal.aborted) return
      ready = true
      resolveStep(step)
    }
    try {
      const pending = step.prepare?.(signal)
      if (pending) pending.then(prepared, fail)
      else prepared()
    } catch {
      fail()
    }
  }

  function start(id: string) {
    tour = available(controls()).get(id)
    if (!tour)
      return present({ kind: 'unavailable', question: tutorials.find((t) => t.id === id)?.question ?? id })
    index = 0
    skipped = 0
    enter()
  }

  function advance() {
    if (!tour) return
    index++
    enter()
  }

  let advancing: AbortSignal | undefined
  function refresh() {
    if (lifetime.signal.aborted) return
    if (view.kind === 'menu' || view.kind === 'inquiry') {
      const next = context(view.kind)
      if (!matches(view, next)) present(next)
    } else if (view.kind === 'waiting' && tour) resolveStep(tour.steps[index])
    else if (view.kind === 'focus' && advancing !== display.signal && !visible(view.control.element)) {
      if (tour) enter()
      else close()
    }
  }

  function setTheme(theme: Theme) {
    if (lifetime.signal.aborted) return
    display.abort()
    renderer.abort()
    host?.remove()
    renderer = new AbortController()
    host = document.createElement('div')
    host.setAttribute('data-show-tell-ui', '')
    host.setAttribute('aria-live', 'off')
    document.body.append(host)
    const api: ThemeAPI = {
      host,
      signal: renderer.signal,
      menu,
      news,
      close,
      inspect,
      start,
      inquire: () => present(context('inquiry')),
      next: () => {
        if (view.kind === 'focus' && view.advance === 'next') advance()
      },
      retry: () => (tour ? enter() : menu())
    }
    render = theme(api)
    if (view?.kind === 'waiting') enter()
    else present(view ?? { kind: 'closed', unread: unread() })
  }

  setTheme(options.theme)
  const observer = new MutationObserver((changes) => {
    if (view.kind === 'closed' || view.kind === 'news') return
    if (changes.some((c) => !host.contains(c.target))) refresh()
  })
  observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
  const listen = { capture: true, signal: lifetime.signal }
  window.addEventListener('resize', refresh, listen)
  window.addEventListener(
    'keydown',
    (event) => {
      if (view.kind !== 'closed' && event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        close()
      }
    },
    listen
  )

  function guard(event: Event) {
    const path = event.composedPath()
    if (view.kind === 'closed' || path.includes(host)) return
    if (view.kind === 'inquiry' || (view.kind === 'focus' && view.advance === 'inspect')) {
      if (event.type === 'keydown' && (event as KeyboardEvent).key === 'Tab') return
      event.stopImmediatePropagation()
      if (event.cancelable && !event.type.startsWith('touch')) event.preventDefault()
      if (view.kind === 'inquiry' && event.type === 'click') {
        const match = view.controls.find((c) => path.includes(c.element))
        if (match) inspect(match.element)
      }
      return
    }
    if (view.kind !== 'focus' || event.type !== view.advance || !path.includes(view.control.element)) return
    const { signal } = display
    if (advancing === signal) return
    advancing = signal
    requestAnimationFrame(() => {
      if (!signal.aborted)
        requestAnimationFrame(() => {
          if (!signal.aborted) advance()
        })
    })
  }

  for (const type of [
    'pointerdown',
    'pointerup',
    'mousedown',
    'mouseup',
    'touchstart',
    'touchend',
    'click',
    'auxclick',
    'dblclick',
    'contextmenu',
    'keydown',
    'keyup',
    'submit',
    'change'
  ]) {
    window.addEventListener(type, guard, listen)
  }

  return {
    start,
    menu,
    close,
    refresh,
    setTheme,
    destroy() {
      lifetime.abort()
      observer.disconnect()
      display.abort()
      renderer.abort()
      host.remove()
    }
  }
}
