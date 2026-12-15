import { theme } from './theme.js'

export default theme({
  name: 'The Black Hole',
  art: '<i></i><b></b>',
  enter: '53% { transform:rotate(165deg) scale(.01) }',
  leave: '34% { transform:rotate(-120deg) scale(.07) }',
  css: `
    :host {
      --accent:#ffae73; --contrast:#231122; --ink:#ffe1c0; --sheet:#1b1025;
      --corner:26px; --shadow:0 0 18px #ff814374;
    }
    .panel { border:1px solid #ff9567 }
    h2 { font-weight:400; letter-spacing:1px }
    .veil {
      background:radial-gradient(circle,#fff9 .8px,transparent 1.3px) 0 0/47px 53px,
        radial-gradient(circle,#ffc5aa 1px,transparent 1.2px) 0 0/89px 67px,#050611f2;
    }
    .art i,.art b {
      position:absolute; top:50%; left:50%; translate:-50% -50%;
      border-radius:50%; aspect-ratio:1; width:max(175px,112%,calc(var(--h) + 32px));
    }
    .art i {
      background:#03010a; animation:collapse 1s backwards;
      box-shadow:0 0 0 2px #fff4c9,0 0 8px 5px #ffb053,0 0 20px 11px #eb4826,0 0 38px 21px #fa3b824d,0 0 140px 83px #76235a7d;
    }
    .art b {
      width:max(430px,280%,calc(var(--h)*2.75));
      background:repeating-conic-gradient(#fff6ce,#ff7f2f 24deg,#b52a54 87deg,#fff6ce 120deg);
      mask:radial-gradient(transparent 42%,black 44% 48%,transparent 50%,black 51% 52%,transparent 54%,black 55% 59%,transparent 69%);
      transform:rotate(-15deg) scaleY(.22); animation:disk 3s linear infinite;
    }
    .rim { box-shadow:0 0 13px #ff763c }
    .mark.active .rim { border-radius:min(50%,36px); box-shadow:0 0 11px 5px #ff763c; scale:calc(1 - .07 * var(--tilt)) }
    @keyframes collapse { from { scale:.01 } 65% { scale:1.12 } }
    @keyframes disk {
      from { transform:rotate(-15deg) scaleY(.22) rotate(0deg) }
      to { transform:rotate(-15deg) scaleY(.22) rotate(360deg) }
    }
  `
})
