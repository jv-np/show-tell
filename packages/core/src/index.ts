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

export function popupOpen(element: HTMLElement) {
  const popup =
    '[role=combobox][aria-expanded=true], [aria-haspopup]:not([aria-haspopup=false])[aria-expanded=true]'
  return element.matches(popup) || !!element.querySelector(popup)
}

function disabled(element: HTMLElement) {
  return element.matches(':disabled,[aria-disabled=true]')
}

function describe(element: HTMLElement, text?: string): Control {
  const label =
    element.getAttribute('aria-label') ||
    element.title ||
    element.innerText?.trim() ||
    element.dataset.question ||
    element.dataset.showTell ||
    ''
  const presentation = element.dataset.showTellPresentation
  return {
    element,
    label,
    id: element.dataset.showTell,
    question: element.dataset.question,
    presentation: presentation === 'anchor' || presentation === 'lift' ? presentation : undefined,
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
  let replayThrough = -1
  const history: { index: number; skipped: number; control: Control }[] = []
  const decisions = new Map<number, boolean>()
  let previous: HTMLElement | null = null
  let host: HTMLElement
  let read = ''
  if (storageKey) {
    try {
      read = localStorage.getItem(storageKey) || ''
    } catch {}
  }
  const unread = () => !!releases.length && read !== releases[0].id

  function clearHistory() {
    history.length = 0
    decisions.clear()
    replayThrough = -1
  }

  function present(next: View) {
    if (lifetime.signal.aborted) return
    if (next.kind !== 'focus' && next.kind !== 'waiting' && next.kind !== 'unavailable') clearHistory()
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

  function find(target: Target, discover = controls): Control | undefined {
    if (typeof target === 'function') {
      const el = target()
      return el && visible(el)
        ? (options.discover && discover().find((c) => c.element === el)) || describe(el)
        : undefined
    }
    if (options.discover) return discover().find((c) => c.id === target)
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
      if (!id || !question || entries.has(id) || disabled(element)) continue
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

  function targetFor(step: Step, discover = controls) {
    const control = find(step.target, discover)
    if (!control || control.element.matches('[aria-busy=true]')) return
    if (step.advance && step.advance !== 'next' && disabled(control.element)) return
    return control
  }

  function previousStep() {
    while (history.length) {
      const last = history.at(-1)!
      if (visible(last.control.element)) return last
      if (!tour?.steps[last.index].ifAvailable) decisions.set(last.index, true)
      history.pop()
    }
  }

  function goBack(): void {
    if (!tour || view.kind !== 'focus' || !view.canGoBack || advancing === display.signal) return
    const last = previousStep()
    if (!last) return refresh()
    history.pop()
    replayThrough = Math.max(replayThrough, index)
    index = last.index
    skipped = last.skipped
    focusStep(tour.steps[index], last.control)
  }

  const availability = new Map<number, boolean>()
  function progress(steps: readonly Step[], probe = false) {
    if (probe) availability.clear()
    let total = steps.length - skipped
    let provisional = false
    let current = steps[index]
    let elements: Control[] | undefined
    const discover = () => (elements ??= controls())
    for (let i = index + 1; i < steps.length; i++) {
      const next = steps[i]
      if ((current.advance ?? 'next') !== 'next' || next.prepare) {
        provisional ||= steps.slice(i).some((step) => !!step.skip || step.ifAvailable)
        break
      }
      if (next.skip && !decisions.has(i)) provisional = true
      if (decisions.get(i)) {
        total--
        continue
      }
      if (next.ifAvailable) {
        if (probe || typeof next.target === 'string') availability.set(i, !!targetFor(next, discover))
        if (availability.get(i) === false) {
          total--
          continue
        }
      }
      current = next
    }
    const next = steps[index + 1]
    const nextAction =
      (steps[index].advance ?? 'next') === 'next' &&
      next?.advance === 'click' &&
      typeof next.target === 'string' &&
      !next.ifAvailable &&
      !next.prepare &&
      !next.skip
        ? find(next.target, discover)?.element
        : undefined
    return { total, provisional, nextAction }
  }

  function focusStep(step: Step, control: Control) {
    if (!tour) return
    const el = control.element
    const advance = step.advance ?? 'next'
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    present({
      kind: 'focus',
      control: step.text ? { ...control, explanation: step.text } : control,
      question: tour.question,
      canGoBack: !!previousStep(),
      advance,
      index: index - skipped,
      ...progress(tour.steps, true)
    })
  }

  let ready = false
  let opening = false
  function resolveStep(step: Step, selected?: Control) {
    if (!tour || !ready || view.kind !== 'waiting') return
    const control = selected ?? targetFor(step)
    if (control) focusStep(step, control)
    else if (step.ifAvailable && !opening) {
      index++
      skipped++
      enter()
    }
  }

  function enter(afterAction = false) {
    if (!tour || lifetime.signal.aborted) return
    const { steps, question } = tour
    let selected: Control | undefined
    while (steps[index]) {
      const step = steps[index]
      if (step.skip && index > replayThrough) decisions.set(index, step.skip())
      if (!decisions.get(index)) {
        if (!step.ifAvailable || step.prepare || (afterAction && typeof step.target === 'string')) break
        selected = targetFor(step)
        if (selected) break
      }
      index++
      skipped++
    }
    const step = steps[index]
    if (!step) return close()
    if (step.prepare || step.advance === 'change') clearHistory()
    ready = false
    opening = afterAction && !!step.ifAvailable && !step.prepare && typeof step.target === 'string'
    present({ kind: 'waiting', question })
    const { signal } = display
    const fail = () => {
      if (!signal.aborted) present({ kind: 'unavailable', question })
    }
    const timer = opening
      ? setTimeout(
          () => {
            opening = false
            resolveStep(step)
          },
          Math.min(450, timeout)
        )
      : setTimeout(fail, timeout)
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    function prepared() {
      if (signal.aborted) return
      ready = true
      resolveStep(step, selected)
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
    clearHistory()
    tour = available(controls()).get(id)
    if (!tour)
      return present({ kind: 'unavailable', question: tutorials.find((t) => t.id === id)?.question ?? id })
    index = 0
    skipped = 0
    enter()
  }

  function advance() {
    if (!tour) return
    if (view.kind === 'focus' && view.advance === 'click') clearHistory()
    index++
    enter(view.kind === 'focus' && view.advance !== 'next')
  }

  let advancing: AbortSignal | undefined
  let activated: AbortSignal | undefined
  function refresh() {
    if (lifetime.signal.aborted) return
    if (view.kind === 'menu' || view.kind === 'inquiry') {
      const next = context(view.kind)
      if (!matches(view, next)) present(next)
    } else if (view.kind === 'waiting' && tour) resolveStep(tour.steps[index])
    else if (view.kind === 'focus' && advancing !== display.signal) {
      if (!visible(view.control.element)) {
        if (!tour) return close()
        if (activated === display.signal) {
          const step = tour.steps[index]
          const replacement = targetFor(step)
          if (replacement) return focusStep(step, replacement)
          if (view.index + 1 === view.total) return close()
        }
        enter()
      } else if (tour && view.advance === 'click') {
        const canGoBack = !!previousStep()
        if (disabled(view.control.element)) {
          if (canGoBack) return goBack()
          return enter()
        }
        if (canGoBack !== view.canGoBack) present({ ...view, canGoBack })
      } else if (tour && view.advance === 'next') {
        const { total, provisional, nextAction } = progress(tour.steps)
        const canGoBack = !!previousStep()
        if (
          total !== view.total ||
          provisional !== view.provisional ||
          canGoBack !== view.canGoBack ||
          nextAction !== view.nextAction
        )
          present({ ...view, total, provisional, canGoBack, nextAction })
      }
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
      previous: goBack,
      next: () => {
        if (view.kind !== 'focus' || view.advance !== 'next') return
        if (view.nextAction && disabled(view.nextAction)) return
        history.push({ index, skipped, control: view.control })
        advance()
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
        if (
          view.kind === 'focus' &&
          view.advance !== 'inspect' &&
          !event.composedPath().includes(host) &&
          popupOpen(view.control.element)
        )
          return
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
    if (view.kind !== 'focus' || !path.includes(view.control.element)) return
    const manual = view.advance === 'next' && (event.type === 'click' || event.type === 'change')
    if (!manual && (event.type !== view.advance || disabled(view.control.element))) return
    const { signal } = display
    if (advancing === signal) return
    if (manual) activated = signal
    advancing = signal
    requestAnimationFrame(() => {
      if (!signal.aborted)
        requestAnimationFrame(() => {
          if (signal.aborted) return
          advancing = undefined
          if (manual) refresh()
          else advance()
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
      clearHistory()
      observer.disconnect()
      display.abort()
      renderer.abort()
      host.remove()
    }
  }
}
