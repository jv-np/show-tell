import type { ThemeOptions } from '@show-tell/default'

interface Scene {
  name: string
  art: string
  css: string
  enter: string
  leave: string
  duration?: number
  margin?: number
}

export function theme({ name, art, css, enter, leave, duration = 720, margin = 60 }: Scene): ThemeOptions {
  return {
    name,
    duration,
    margin,
    scene(stage) {
      stage.insertAdjacentHTML('afterbegin', `<div class="art" aria-hidden="true">${art}</div>`)
    },
    css: `
      .beam { display:none }
      .socket { outline:1px dashed var(--accent); border:none; box-shadow:0 0 10px var(--accent) }
      .panel button:focus-visible { outline:2px solid var(--ink) }
      .art {
        position:absolute; inset:0; pointer-events:none;
        animation:enter-art var(--duration) ease-out both;
      }
      .art * { box-sizing:border-box }
      .art svg { display:block }
      .stage .face {
        animation:enter-prize var(--duration) both;
        box-shadow:var(--shadow); outline:2px solid var(--rim,var(--accent));
      }
      .stage.leaving .face { animation:leave-prize 280ms both }
      .stage.leaving .art { animation:leave-art 280ms both }
      .stage.pressed .art { scale:.96 }
      .rim { outline:2px solid var(--rim,var(--accent)) }
      .mark.active .rim { box-shadow:var(--shadow); outline-width:3px }
      .mark.active .rim:after { animation:none }
      @keyframes enter-art { from { opacity:0; scale:.72 } }
      @keyframes leave-art { to { opacity:0; scale:.65 } }
      @keyframes enter-prize {
        from { transform:translate(var(--dx),var(--dy)) scale(var(--ratio)) }
        ${enter}
        to { transform:none }
      }
      @keyframes leave-prize {
        from { transform:none }
        ${leave}
        to { transform:translate(var(--dx),var(--dy)) scale(var(--ratio)) }
      }
      ${css}
    `
  }
}
