import { theme } from './theme.js'

const kitten = `
  <svg viewBox="0 0 300 240">
    <path fill="#392136" d="M44 240Q39 155 81 105Q51 82 73 10Q76 0 116 33Q150 25 184 33Q228 0 228 12Q249 80 219 105Q261 155 256 240Z"/>
    <path fill="#f69f9d" d="M83 23 103 39 82 49ZM217 23 197 39 218 49Z"/>
    <g class="eyes" fill="#ffda53"><circle cx="112" cy="66" r="15"/><circle cx="188" cy="66" r="15"/>
      <g fill="#241528"><circle cx="114" cy="68" r="10"/><circle cx="186" cy="68" r="10"/></g>
      <g fill="white"><circle cx="117" cy="64" r="4"/><circle cx="189" cy="64" r="4"/></g>
    </g>
    <path fill="#ffb6bb" d="M143 79q7-5 14 0l-7 7Z"/>
    <path stroke="#fff5ed" stroke-width="3" d="M150 86q-8 13-16 4m16-4q8 13 16 4M94 90 47 83m47 13-44 9m156-15 47-7m-47 13 44 9"/>
  </svg>
  <i></i><i></i>
  <svg class="heart" viewBox="120 163 60 60">
    <path fill="#ffde49" d="M150 221 123 195C107 173 138 160 150 181C162 160 193 173 177 195Z"/>
  </svg>
`

export default theme({
  name: 'The Cat with the Yellow Heart',
  art: kitten,
  margin: 112,
  enter: '58% { transform:translateY(-17px) rotate(-8deg) scale(1.08) }',
  leave: '30% { transform:rotate(6deg) scale(.92) }',
  css: `
    :host {
      --accent:#ffde49; --ink:#392136; --contrast:#392136; --sheet:#fff5ed;
      --shadow:0 5px #5c344f; --corner:24px;
    }
    .panel { border:2px solid var(--ink) }
    .veil { background:radial-gradient(#fff5ed77 2px,transparent 3px) 0 0/22px 22px,linear-gradient(#80456beb,#f3a195f5) }
    .art svg { position:absolute; left:50%; translate:-50%; top:-110px; width:300px; height:240px; border-radius:38% }
    .art:before {
      content:''; position:absolute; inset:0 -12px -80px; border-radius:45px 45px 50% 50%; background:#392136;
    }
    .art .eyes { transform-origin:150px 66px; animation:blink 3s infinite }
    .art .heart { width:42px; height:42px; top:calc(100% + 15px); animation:beat 1.5s infinite }
    .art i {
      position:absolute; top:50%; translate:0 -50%; width:43px; height:49px;
      border-radius:50%; background:#fff5ed; border:2px solid var(--ink);
      right:calc(100% - 13px); animation:hold var(--duration) backwards;
    }
    .art i+i { left:calc(100% - 13px); right:auto; --reach:40px }
    .art i:before {
      content:''; position:absolute; left:13px; top:7px; width:3px; height:11px;
      border-radius:5px; box-shadow:7px 0 #e7a0a0; background:#e7a0a0;
    }
    .stage.pressed .eyes { scale:1 .45 }
    .stage.pressed .heart { scale:1.4 }
    .rim { box-shadow:0 3px var(--ink) }
    .mark.active .rim:after {
      content:'♥'; position:absolute; right:-6px; top:-17px; font-size:24px;
      color:var(--accent); text-shadow:0 2px var(--ink); animation:beat .9s infinite;
    }
    @keyframes hold { 0%,40% { transform:translateX(var(--reach,-40px)); opacity:0 } }
    @keyframes beat { 0%,34%,100% { scale:1 } 10%,24% { scale:1.2 } }
    @keyframes blink { 0%,88%,96%,100% { transform:scaleY(1) } 92% { transform:scaleY(.08) } }
  `
})
