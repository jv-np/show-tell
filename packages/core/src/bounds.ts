export function watchBounds(element: Element, signal: AbortSignal, update: (bounds: DOMRect) => void) {
  let last: DOMRect | undefined
  let frame: number
  function measure() {
    if (signal.aborted) return
    const next = element.getBoundingClientRect()
    if (
      !last ||
      next.x !== last.x ||
      next.y !== last.y ||
      next.width !== last.width ||
      next.height !== last.height
    ) {
      last = next
      update(next)
    }
    if (!signal.aborted) frame = requestAnimationFrame(measure)
  }
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
  measure()
}
