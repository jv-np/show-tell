import { theme } from './theme.js'

export default theme({
  name: 'Impact',
  art: '<i></i><b></b>',
  enter: `
    38% { transform:rotate(-12deg) scale(1.21,1.16) }
    57% { transform:rotate(4deg) scale(.9,.82) }
    78% { transform:rotate(-3deg) scale(1.06) }
  `,
  leave: '25% { transform:rotate(6deg) scale(1.08,.93) }',
  css: `
    :host {
      --accent:#ffe531; --contrast:#12101f; --sheet:#fffdf3; --ink:#141322;
      --shadow:5px 5px #141322; --corner:4px; --rim:#141322;
    }
    .panel,.launcher,.inspect,.primary { border:2px solid var(--ink); box-shadow:var(--shadow) }
    h2 { font:bold italic 23px/1 Impact,system-ui; text-transform:uppercase; letter-spacing:-1px }
    .question:hover { background:var(--accent) }
    .veil { background:radial-gradient(#12062c80 1.5px,transparent 2px) 0 0/7px 7px,#272146b3; backdrop-filter:grayscale(1) }
    .art { animation:burst var(--duration) both }
    .art i,.art b {
      position:absolute; inset:-70px -65px; background:#ff414c;
      clip-path:polygon(0 48%,24% 39%,6% 10%,36% 27%,28% 0,51% 23%,63% 4%,64% 27%,94% 6%,76% 39%,100% 35%,79% 56%,96% 78%,65% 69%,73% 100%,51% 76%,36% 98%,33% 70%,1% 94%,22% 61%);
    }
    .art b { background:var(--accent); scale:.84; rotate:5deg }
    .rim { box-shadow:3px 3px var(--accent),6px 6px var(--ink) }
    .mark.active .rim { rotate:calc(-4deg * var(--tilt)); box-shadow:5px 5px var(--accent),9px 9px #ff414c }
    .stage.pressed .art { rotate:8deg; scale:1.08 }
    @keyframes burst {
      0%,14% { transform:scale(0) rotate(-28deg) }
      42% { transform:scale(1.17) rotate(-5deg) }
    }
  `
})
