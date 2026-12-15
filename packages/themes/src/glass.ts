import { theme } from './theme.js'

const lancet = `
  <path fill="#2563c3" d="M0 0-26-136Q0-147 26-136Z"/>
  <path fill="#52e1d6" d="M0-136Q-36-111 0-68 36-111 0-136Z"/>
  <path fill="#ed466a" d="M0-116Q-20-91 0-48 20-91 0-116Z"/>
  <circle cy="-125" r="6" fill="#ffdc88"/>
  <path fill="#ffae30" d="M0 0-11-56 0-83 11-56Z"/>
`

const rose = `
  <svg viewBox="-150 -150 300 300">
    <circle r="148" fill="#ffdc88"/>
    <circle r="142" fill="#191534"/>
    ${Array.from({ length: 16 }, (_, i) => `<g transform="rotate(${i * 22.5})">${lancet}</g>`).join('')}
  </svg>
`

export default theme({
  name: 'Rose window',
  art: rose,
  enter: '58% { transform:scale(1.12); filter:brightness(2) }',
  leave: '29% { transform:scale(.86); filter:brightness(2) }',
  css: `
    :host {
      --accent:#ffda80; --ink:#ffe6a7; --contrast:#142244; --sheet:#142244; --corner:32px;
      --shadow:0 0 0 3px #182443,0 0 0 4px #ffdc88,0 10px 25px #140e49aa;
    }
    .panel { border-radius:40px 40px 5px 5px; font-family:Georgia,serif; border:1px solid var(--ink) }
    h2 { font:normal 22px Georgia }
    .veil { background:#12152cee }
    .art:before,.art svg { position:absolute; top:50%; left:50%; translate:-50% -50% }
    .art:before {
      content:''; width:200vmax; height:200vmax;
      background:repeating-conic-gradient(from 9deg,#696dde21 0deg 10deg,transparent 10deg 20deg);
    }
    .art svg {
      width:clamp(290px,170%,470px); height:auto; stroke:#131434; stroke-width:2.2;
      animation:blossom 1.1s both; filter:drop-shadow(0 0 13px #ffc76d96);
    }
    .art svg g:nth-child(odd) { animation:shine 5s ease-in-out infinite alternate }
    .stage.pressed .art { rotate:11deg }
    .rim { box-shadow:0 0 0 4px #152449 }
    .mark.active .rim { box-shadow:0 0 7px 2px #fff5be,0 0 22px 8px #ffae35 }
    @keyframes blossom { from { transform:rotate(-90deg) scale(.04) } 70% { transform:rotate(4deg) scale(1.03) } }
    @keyframes shine { to { filter:brightness(1.35) } }
  `
})
