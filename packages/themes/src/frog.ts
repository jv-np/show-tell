import { theme } from './theme.js'

export default theme({
  name: 'a giant green frog',
  margin: 148,
  duration: 860,
  art: '<div class="frog"><i></i><i></i><b></b></div>',
  enter: `
    32% { transform:translate(var(--dx),var(--dy)) scale(var(--ratio),calc(var(--ratio)*.6)) }
    64% { transform:translateY(-19px) scale(.88,1.16) }
    79% { transform:translateY(5px) scale(1.06,.94) }
  `,
  leave: '30% { transform:translateY(7px) scale(1.1,.82) }',
  css: `
    :host {
      --accent:#b6f954; --ink:#132e2a; --sheet:#f6ffdf; --contrast:#132e2a;
      --shadow:0 5px #132e2a; --corner:28px;
    }
    .panel,.launcher { border:2px solid var(--ink) }
    h2 { font-weight:850 }
    .veil {
      background:radial-gradient(ellipse 105px 30px at 82% 93%,#409e71 98%,transparent),
        radial-gradient(ellipse 250px 80px at 30% 102%,#357659 98%,transparent),#073d39dc;
    }
    .art { animation:surface .4s backwards }
    .frog {
      position:absolute; top:calc(100% + 38px); left:50%; translate:-50%;
      display:flex; justify-content:space-between; padding:0 35px;
      width:258px; height:105px; border-radius:55% 55% 40% 40%;
      background:radial-gradient(ellipse 72px 7px at 50% 42%,#112c29 98%,transparent),
        radial-gradient(ellipse 15px 8px at 12% 40%,#ff9c77 98%,transparent),
        radial-gradient(ellipse 15px 8px at 88% 40%,#ff9c77 98%,transparent),
        radial-gradient(ellipse 100px 50px at 50% 100%,#e2f7a2 98%,transparent),#80d747;
      box-shadow:0 0 0 4px #143734,0 18px 0 6px #257a5b;
    }
    .frog b {
      position:absolute; width:40px; height:87px; bottom:61px; left:calc(50% - 20px);
      background:#ff7687; border-radius:10px 10px 50% 50%; box-shadow:inset -6px 0 #d94b70;
      transform-origin:bottom; animation:tongue var(--duration) both;
    }
    .frog i {
      width:37px; height:37px; translate:0 -16px; border-radius:50%;
      background:radial-gradient(circle at 54% 31%,white 0 4px,transparent 5px),
        radial-gradient(circle at 50% 43%,#142e29 0 11px,#fffce2 12px);
      box-shadow:0 0 0 8px #80d747,0 0 0 11px #143734; animation:blink 4s infinite;
    }
    .stage.leaving .frog b { animation:gulp .25s both }
    .stage.pressed .frog i { scale:1 .4 }
    .rim { border-radius:24px }
    .mark.active .rim { scale:calc(1 + .04 * var(--tilt)) calc(1 - .05 * var(--tilt)); box-shadow:0 4px #ff7687,0 7px #132e2a }
    @media (max-height:720px) {
      .frog { scale:.74; transform-origin:50% 0; top:calc(100% + 24px) }
    }
    @keyframes surface { from { transform:translateY(165px); opacity:0 } }
    @keyframes tongue { 0%,30% { transform:scaleY(0) } 65% { transform:scaleY(1.26) } }
    @keyframes gulp { to { transform:scaleY(0) } }
    @keyframes blink { 0%,88%,96%,100% { transform:scaleY(1) } 92% { transform:scaleY(.08) } }
  `
})
