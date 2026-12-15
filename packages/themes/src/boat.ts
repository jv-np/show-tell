import { theme } from './theme.js'

const boat = `
  <svg viewBox="0 0 300 240">
    <circle fill="#ffde86" cx="224" cy="52" r="29"/>
    <path stroke="#112e50" stroke-width="4" d="M144 8v147"/>
    <path fill="#ff5740" d="M146 8h45l-15 9 15 9h-45Z"/>
    <path fill="#fffce2" d="M139 16 41 141h98ZM149 34v107h109Q184 98 149 34"/>
    <path fill="#fa5848" d="M15 146h270l-47 42H60Z"/>
    <path fill="#102f4b" d="M33 163h234l-29 25H60Z"/>
    <path stroke="#9ae5f7" stroke-width="4" d="M22 188h252m-204 10h114m26 0h28"/>
  </svg>
`

export default theme({
  name: 'A tiny boat rides a river.',
  margin: 135,
  art: boat,
  enter: '50% { transform:translateY(-55px) rotate(-11deg) }',
  leave: '26% { transform:translateY(-13px) rotate(-5deg) }',
  css: `
    :host {
      --accent:#ff785a; --contrast:#102337; --ink:#102f4b; --sheet:#fffce2;
      --shadow:0 4px #102f4b; --corner:0px;
    }
    h2 { font:bold 21px Georgia }
    .veil { background:linear-gradient(#6fc4d9ed,#b9eef4ef 65%,#136898ec) }
    .art:before,.art:after {
      content:''; position:absolute; left:50%; translate:-50%; width:200vw;
      background:#136898; top:calc(100% + 24px); height:100vh;
    }
    .art:after {
      background:radial-gradient(ellipse 30px 8px at 50% 0,transparent 80%,#82e2ef 85% 95%,transparent 100%) 0 0/65px 22px;
      top:calc(100% + 58px); animation:current 4s linear infinite;
    }
    .art svg {
      position:absolute; left:50%; top:calc(100% - 145px); translate:-50%;
      width:300px; height:240px; animation:launch var(--duration) both,bob 3s var(--duration) ease-in-out infinite;
    }
    .rim { box-shadow:0 4px white,0 8px #137994 }
    .mark.active .rim { rotate:calc(-5deg * var(--tilt)); box-shadow:0 4px white,0 8px #137994,0 12px var(--accent) }
    @keyframes current { to { background-position:65px 0 } }
    @keyframes bob { 50% { translate:-50% -5px } }
    @keyframes launch { from { transform:translateX(450px) } 75% { transform:translateX(-10px) } }
  `
})
