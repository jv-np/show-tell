import { theme } from './theme.js'

export default theme({
  name: 'A machine that makes the clouds move.',
  art: '<i></i><b></b>',
  enter: `
    35% { transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5)) rotate(-22deg) }
    70% { transform:translateY(-19px) rotate(9deg) }
  `,
  leave: '32% { transform:translateY(8px) rotate(8deg) }',
  css: `
    :host {
      --accent:#ffdc67; --ink:#183e78; --contrast:#183e78; --sheet:white;
      --shadow:0 6px 0 #b8dff8,0 12px 21px #00478538; --corner:27px;
    }
    h2 { font:italic 700 22px Georgia }
    .veil {
      background:radial-gradient(circle at 78% 22%,#fffdd1 0 46px,#fff6bd60 47px 62px,transparent 63px),
        linear-gradient(#498ee6ed,#a9e6fff2);
    }
    .art i,.art b {
      position:absolute; bottom:-32px; left:calc(50% - 92px); width:135px; height:69px;
      border-radius:100px; background:#fff;
      box-shadow:43px -33px 0 7px white,85px -2px white,-37px 10px 0 -9px white,
        385px -67px white,452px -43px 0 15px white,-241px -93px white,-290px -74px 0 15px white;
      animation:breeze 10s ease-in-out infinite alternate;
    }
    .art b { bottom:58%; left:35%; opacity:.48; scale:1.5; animation-direction:alternate-reverse; animation-duration:17s }
    .socket { border:2px dashed #23518a }
    .stage .face { box-shadow:0 5px #de8b31,0 12px 18px #145ba955 }
    .rim { border:1px solid #183e78; box-shadow:0 4px #ffdc67 }
    .mark.active .rim { rotate:calc(5deg * var(--tilt)); border-radius:24px }
    @keyframes breeze { from { transform:translateX(-56px) } to { transform:translateX(54px) } }
  `
})
