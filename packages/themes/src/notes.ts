import { theme } from './theme.js'

export default theme({
  name: 'Field notes',
  art: '<i></i>',
  enter: `
    30% { transform:translate(calc(var(--dx)*.7),calc(var(--dy)*.7)) perspective(var(--perspective)) rotateX(-69deg) rotate(-18deg) }
    70% { transform:translateY(-12px) rotate(9deg) }
  `,
  leave: '48% { transform:translate(calc(var(--dx)*.4),calc(var(--dy)*.4)) rotate(-9deg) skew(4deg) }',
  css: `
    :host {
      --accent:#ffca66; --contrast:#342513; --sheet:#fff9de; --ink:#303552;
      --corner:3px; --shadow:1px 5px 9px #31200c54; --rim:#d9771b;
    }
    .panel {
      font-family:Georgia,serif;
      background:repeating-linear-gradient(transparent 0 23px,#556fa91c 23px 24px),var(--sheet);
      border:0; rotate:-1deg;
    }
    .panel:before,.art i {
      content:''; position:absolute; left:32%; top:-7px; width:36%; height:19px;
      rotate:4deg; background:repeating-linear-gradient(45deg,#de825985 0 4px,#f8ae8277 4px 8px);
    }
    h2 { font:italic bold 22px Georgia }
    .veil { background:#301e129c; backdrop-filter:sepia(.75) blur(2px) }
    .art:before,.mark.active .rim:after {
      content:''; position:absolute; inset:-19px -29px; border:4px solid #ffc860;
      border-radius:50%; rotate:-6deg; box-shadow:3px -3px 0 #ffc860;
      animation:underline .42s .3s backwards;
    }
    .art i { top:-17px; width:clamp(48px,50%,105px) }
    .rim { border-radius:0; outline:0; box-shadow:0 4px var(--accent) }
    .mark.active .rim:after { inset:-8px; border-width:2px; border-radius:min(50%,42px); rotate:calc(-6deg * var(--tilt)); animation-delay:0s }
    .socket:not(.anchor) { rotate:calc(-3deg * var(--swing,1)) }
    @keyframes underline { from { clip-path:inset(0 100% 0 0) } to { clip-path:inset(0) } }
  `
})
