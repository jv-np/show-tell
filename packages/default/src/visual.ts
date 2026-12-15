const properties = `
  display box-sizing width height margin padding vertical-align overflow opacity clip clip-path
  object-fit object-position
  border-top border-right border-bottom border-left border-radius box-shadow background-color color
  font-family font-size font-style font-weight font-stretch font-variant font-feature-settings font-variation-settings font-kerning line-height
  letter-spacing word-spacing white-space overflow-wrap word-break text-overflow text-transform text-align
  text-decoration text-shadow direction
  flex-flow flex order gap place-items place-content place-self
  grid-area grid-template-columns grid-template-rows grid-auto-flow
  fill fill-rule fill-opacity stroke stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-dasharray
`
  .trim()
  .split(/\s+/)

function surface(source: Element) {
  if (source instanceof SVGElement) {
    if (!source.matches('svg,g,path,circle,ellipse,rect,line,polyline,polygon')) return
    const svg = document.createElementNS('http://www.w3.org/2000/svg', source.localName)
    for (const { name, value } of source.attributes) {
      if (
        /^(viewBox|preserveAspectRatio|transform|d|points|width|height|r|rx|ry|cx|cy|[xy][12]?)$/.test(name)
      )
        svg.setAttribute(name, value)
    }
    return svg
  }
  if (source instanceof HTMLCanvasElement || source instanceof HTMLImageElement) {
    const canvas = document.createElement('canvas')
    const image = source instanceof HTMLImageElement
    canvas.width = image ? source.naturalWidth : source.width
    canvas.height = image ? source.naturalHeight : source.height
    if (canvas.width && canvas.height && (!image || source.complete))
      canvas.getContext('2d')?.drawImage(source, 0, 0)
    return canvas
  }
  return document.createElement(source instanceof HTMLBRElement ? 'br' : 'span')
}

function inputText(input: HTMLInputElement) {
  switch (input.type) {
    case 'checkbox':
      return input.indeterminate ? '⊟' : input.checked ? '☑' : '☐'
    case 'radio':
      return input.checked ? '◉' : '○'
    case 'password':
      return input.value ? '••••' : input.placeholder
    case 'hidden':
    case 'file':
      return ''
    default:
      return input.value || input.placeholder
  }
}

function style(copy: HTMLElement | SVGElement, css: CSSStyleDeclaration, root = false) {
  for (const prop of properties) {
    const value = css.getPropertyValue(prop)
    if (value && !value.includes('url(')) copy.style.setProperty(prop, value)
  }
  if (root) return
  if (css.position === 'absolute' || css.position === 'relative') {
    copy.style.position = css.position
    copy.style.inset = css.inset
  }
  copy.style.transform = css.transform
  copy.style.transformOrigin = css.transformOrigin
}

function generated(source: Element, side: '::before' | '::after', parent: HTMLElement | SVGElement) {
  const css = getComputedStyle(source, side)
  if (css.display === 'none' || css.visibility !== 'visible' || css.opacity === '0') return
  const text = css.content.match(/^("(?:[^"\\]|\\.)+")(?:\s*\/.*)?$/s)
  if (!text) return
  const glyph = document.createElement('span')
  style(glyph, css)
  glyph.className = 'generated'
  glyph.style.setProperty('--glyph', text[1])
  parent.append(glyph)
}

export function visualOf(element: HTMLElement): HTMLElement | SVGElement {
  function paint(source: Element): HTMLElement | SVGElement | undefined {
    if (source.matches('script,style,template,iframe,object,noscript,[hidden],input[type=hidden]')) return
    const css = getComputedStyle(source)
    if (
      css.display === 'none' ||
      css.visibility !== 'visible' ||
      css.opacity === '0' ||
      css.contentVisibility === 'hidden'
    )
      return
    const copy = surface(source)
    if (!copy) return
    style(copy, css, source === element)
    if (copy instanceof HTMLCanvasElement) return copy
    if (source instanceof HTMLInputElement || source instanceof HTMLSelectElement) {
      copy.style.display = css.display.startsWith('inline') ? 'inline-flex' : 'flex'
      copy.style.alignItems = 'center'
      copy.style.justifyContent = css.textAlign
      copy.style.overflow = 'hidden'
      copy.style.whiteSpace = 'pre'
      copy.textContent =
        source instanceof HTMLInputElement
          ? inputText(source)
          : Array.from(source.selectedOptions, (option) => option.label).join(', ')
    } else if (source instanceof HTMLTextAreaElement) copy.textContent = source.value || source.placeholder
    else {
      if (source instanceof HTMLElement) generated(source, '::before', copy)
      const closed = source instanceof HTMLDetailsElement && !source.open
      const children = closed ? source.querySelectorAll(':scope > summary:first-of-type') : source.childNodes
      for (const child of children) {
        if (child.nodeType === Node.TEXT_NODE) copy.append(child.textContent ?? '')
        else if (child instanceof Element) {
          const painted = paint(child)
          if (painted) copy.append(painted)
        }
      }
      if (source instanceof HTMLElement) generated(source, '::after', copy)
    }
    return copy
  }
  const visual = paint(element) ?? document.createElement('span')
  Object.assign(visual.style, {
    position: 'absolute',
    boxSizing: 'border-box',
    width: element.offsetWidth + 'px',
    height: element.offsetHeight + 'px',
    margin: '0',
    top: '50%',
    left: '50%',
    translate: '-50% -50%',
    scale: 'var(--magnification)',
    pointerEvents: 'none'
  })
  return visual
}
