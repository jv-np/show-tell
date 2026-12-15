import { theme } from './theme.js'

const catchAndLift = `
  0%,36% { transform:translate(var(--dx),var(--dy)) scale(var(--ratio)) }
  70% { transform:translateY(-10px) rotate(-4deg) }
  85% { transform:translateY(2px) rotate(1.6deg) }
  100% { transform:none }
`

const land = '62% { transform:translate(var(--dx),var(--dy)) scale(var(--ratio)) }'

export default theme({
  name: 'Claw machine',
  margin: 84,
  duration: 1060,
  art: '<div class="winch"><i></i><i></i></div>',
  enter: catchAndLift,
  leave: land,
  css: `
    :host {
      --accent:#ffdd48; --ink:#381858; --contrast:#381858; --sheet:#fff4fb;
      --shadow:0 4px #b1488e,0 7px #401853; --corner:15px; --rim:#381858;
    }
    h2 { font-weight:950; color:#bc216e }
    .panel,.launcher { border:2px solid var(--ink); box-shadow:var(--shadow) }
    .veil {
      background:radial-gradient(circle,#fffc 1px,transparent 2px) 0 0/31px 31px,
        linear-gradient(#66149beb,#fd65afeb);
    }
    .veil:after {
      content:''; position:absolute; inset:auto 0 0; height:38px;
      background:radial-gradient(circle,#fff 0 4px,#ffda3c 5px 10px,#a72e71 11px 13px,transparent 14px) 0 0/42px 36px,#f53d80;
      animation:marquee .6s steps(2) infinite;
    }
    .art { animation:haul var(--duration) both }
    .stage.leaving .art { animation:lower 280ms both }
    .stage.pressed .art { scale:1; translate:0 3px }
    .winch { position:absolute; inset:-37px -13px -8px; animation:descend var(--duration) both }
    .winch:before,.winch:after {
      content:''; position:absolute; left:50%; translate:-50%; z-index:1;
    }
    .winch:before {
      width:8px; height:200vh; bottom:100%;
      background:repeating-linear-gradient(45deg,#452454 0 4px,#2b1535 4px 8px);
    }
    .winch:after,.mark.active .rim:after {
      top:0; width:23px; height:23px; border-radius:50%;
      background:radial-gradient(circle,#fff9b3 0 23%,#351453 25% 40%,#ff5494 42%);
      box-shadow:0 0 0 3px #351453;
    }
    .winch i {
      position:absolute; inset:7px 50% 0 0; transform-origin:100% 0;
      border:10px solid #a4f8f1; border-right:0; border-radius:23px 0 0 18px;
      filter:drop-shadow(0 2px #351453) drop-shadow(0 -2px #351453) drop-shadow(-2px 0 #351453);
      clip-path:polygon(-12% -10%,105% -10%,105% 50%,28px 50%,28px 112%,-12% 112%);
      animation:pinch var(--duration) both;
    }
    .winch i+i { scale:-1 1 }
    .stage.leaving .winch { animation:retract 280ms both }
    .stage.leaving .winch i { animation:release 280ms both }
    .rim { outline:3px dotted #fc468e; box-shadow:0 0 0 4px #ffdd48 }
    .mark:not(.active) .rim:after {
      content:''; position:absolute; inset:-5px; padding:4px; border-radius:inherit;
      background:radial-gradient(white 0 2px,#ff9f1f 2px 4px,transparent 4px) 0 0/16px 16px;
      mask:linear-gradient(black 0 0) content-box,linear-gradient(black 0 0); mask-composite:exclude;
      animation:chase .8s linear infinite;
    }
    @keyframes chase { to { background-position:16px 0 } }
    .mark.active .rim:before {
      content:''; position:absolute; inset:-18px -12px 0; border:5px solid #76f6f0;
      border-bottom:0; border-radius:22px 22px 0 0; filter:drop-shadow(0 -2px #351453);
      animation:aim .35s backwards;
    }
    .mark.active .rim:after { content:''; position:absolute; left:50%; translate:-50%; top:-27px; animation:aim .35s backwards }
    @keyframes marquee { to { background-position:42px 0 } }
    @keyframes aim { from { transform:translateY(-18px) scaleX(calc(1 + .2 * var(--tilt))) } }
    @keyframes haul { ${catchAndLift} }
    @keyframes lower { ${land} to { transform:translate(var(--dx),var(--dy)) scale(var(--ratio)) } }
    @keyframes descend { from { transform:translateY(-260px) } 24%,100% { transform:none } }
    @keyframes pinch { 0%,22% { transform:rotate(24deg) } 36%,100% { transform:none } }
    @keyframes release { 0%,62% { transform:none } 83%,100% { transform:rotate(24deg) } }
    @keyframes retract { 0%,78% { transform:none } to { transform:translateY(-110px); opacity:0 } }
  `
})
