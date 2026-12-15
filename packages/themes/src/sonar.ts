import { theme } from './theme.js'

export default theme({
  name: 'Sonar',
  art: '<i></i>',
  enter: `
    18% { transform:translate(var(--dx),var(--dy)) scale(var(--ratio),.04) }
    60% { transform:scale(1.1,.06) }
    75% { transform:none; opacity:.2 }
  `,
  leave: '37% { transform:scale(1,.04) }',
  css: `
    :host {
      --accent:#60ffb3; --contrast:#09251d; --ink:#aaffd2; --sheet:#06271f;
      --shadow:0 0 18px #38f89e70; --corner:0px;
    }
    .panel,.launcher {
      font-family:monospace; border:1px solid var(--accent);
      background-image:repeating-linear-gradient(#70ffc709 0 1px,transparent 1px 4px);
    }
    h2 { text-transform:uppercase; font-size:17px; letter-spacing:1px }
    .veil {
      background:linear-gradient(#3ba48130 1px,transparent 1px) 0 0/26px 26px,
        linear-gradient(90deg,#3ba48130 1px,transparent 1px) 0 0/26px 26px,#001910ed;
    }
    .art:before,.art:after {
      content:''; position:absolute; top:50%; left:50%; translate:-50% -50%;
      width:max(260px,130%,calc(var(--h) + 40px)); aspect-ratio:1; border-radius:50%;
      background:repeating-radial-gradient(transparent 0 30px,#60ffb379 31px 32px);
    }
    .art:after { background:conic-gradient(transparent 68%,#60ffb391,transparent 100%); animation:sweep 3s linear infinite }
    .art i,.mark.active .rim:after {
      content:''; position:absolute; inset:-9px; background:
        linear-gradient(var(--accent),var(--accent)) 0 0/15px 3px,
        linear-gradient(var(--accent),var(--accent)) 100% 100%/15px 3px;
      background-repeat:no-repeat;
    }
    .rim { border-radius:0 }
    .mark.active .rim:before { content:''; position:absolute; inset:0; border-top:2px solid var(--accent); animation:scan 1s alternate infinite }
    @keyframes scan { to { translate:0 100% } }
    @keyframes sweep { to { rotate:360deg } }
  `
})
