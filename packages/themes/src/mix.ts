import { theme } from './theme.js'

export default theme({
  name: 'Mixtape',
  art: '<div class="tape"><i></i><i></i></div>',
  enter: '55% { transform:translateY(-20px) perspective(var(--perspective)) rotateX(85deg) }',
  leave: '42% { transform:perspective(var(--perspective)) rotateX(-78deg) }',
  margin: 125,
  css: `
    :host {
      --accent:#fc764d; --ink:#272023; --contrast:#272023; --sheet:#ffefd2;
      --corner:5px; --shadow:3px 4px #211c1c;
    }
    h2 { font:900 italic 21px system-ui; letter-spacing:-1px }
    .panel {
      background:linear-gradient(90deg,#e65033 33%,#f5ac3c 33% 66%,#21a497 66%) top/100% 8px no-repeat,var(--sheet);
    }
    .veil { background:repeating-linear-gradient(165deg,#342b39df 0 42px,#762f45 42px 55px,#dc573d 55px 68px,#f7ae43 68px 81px,#249788 81px 94px,#342b39df 94px 210px) }
    .tape {
      display:flex; align-items:flex-end; justify-content:space-around; position:absolute;
      width:max(268px,calc(100% + 62px)); top:-19px; bottom:-110px; left:50%;
      translate:-50%; padding:0 0 37px;
      background:linear-gradient(to top,#2a252b 0 22px,#ffeac5 22px 37px,#319999 37px 48px,
        #eea939 48px 59px,#ef6341 59px 70px,#ffeac5 70px);
      border:10px solid #211f29; border-radius:11px;
      box-shadow:0 7px #100e16,0 20px 22px #190f2b99; animation:slide var(--duration) both;
    }
    .tape:before,.tape:after { content:''; position:absolute; left:50%; translate:-50% }
    .tape:before { width:194px; height:44px; bottom:32px; border-radius:26px; background:#181923 }
    .tape:after { width:48px; height:20px; bottom:44px; border-radius:3px; background:repeating-linear-gradient(90deg,#edc798 0 2px,transparent 2px 6px),#594451 }
    .tape i {
      width:34px; height:34px; position:absolute; left:calc(50% - 80px); border-radius:50%; animation:wind 2s linear infinite;
      background:radial-gradient(circle,#211e24 30%,transparent 31% 49%,#fff2cb 50%),
        repeating-conic-gradient(#fff2cb 0deg 22deg,#211e24 22deg 60deg);
    }
    .tape i+i { left:auto; right:calc(50% - 80px) }
    .stage.pressed i { animation-play-state:paused }
    .rim { box-shadow:0 3px #f8b144,0 6px #35b3a7 }
    .mark.active .rim { transform:skew(calc(-7deg * var(--tilt))); box-shadow:0 5px #f8b144,0 10px #35b3a7 }
    @media (max-height:720px) {
      .tape { bottom:-82px; background-position:0 15px }
      .tape i { translate:0 15px }
      .tape:before,.tape:after { translate:-50% 15px }
    }
    @keyframes slide { from { transform:translateX(-330px) rotate(-19deg) } 70% { transform:translateX(9px) rotate(3deg) } }
    @keyframes wind { to { rotate:360deg } }
  `
})
