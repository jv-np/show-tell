import { theme } from './theme.js'

export default theme({
  name: 'The Black Box',
  art: '<i></i><b></b>',
  enter: '44% { transform:perspective(var(--perspective)) rotateY(-270deg) scale(.5) }',
  leave: '44% { transform:perspective(var(--perspective)) rotateY(90deg) scale(.7) }',
  css: `
    :host {
      --accent:white; --contrast:black; --ink:white; --sheet:black; --corner:0px;
      --shadow:4px 4px black,5px 5px white;
    }
    .veil { background:#030303f3; backdrop-filter:grayscale(1) }
    .art i,.art b {
      position:absolute; inset:-46px -56px; border-radius:50%;
      border:5px dotted white; rotate:-19deg; animation:orbit 7s linear infinite;
    }
    .art b { inset:-65px -34px; rotate:23deg; border:2px dotted white; animation-direction:reverse }
    .socket,.panel,.launcher { border:1px solid white; border-radius:0 }
    h2 { font:normal 26px/1 Georgia; letter-spacing:-1.2px }
    .stage .face,.mark.active .rim {
      box-shadow:-2px 2px black,-3px 3px white,-6px 6px black,-7px 7px white,-10px 10px black,-11px 11px white;
    }
    .rim { outline:2px solid white; border:1px solid black; border-radius:0 }
    .mark.active .rim { rotate:calc(-3deg * var(--tilt)) }
    .stage.pressed .art { rotate:21deg }
    @keyframes orbit { to { transform:rotateY(360deg) } }
  `
})
