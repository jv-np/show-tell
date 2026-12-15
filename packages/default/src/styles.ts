export const styles = `
:host{
  all:initial;position:fixed;margin:0;padding:0;border:0;background:transparent;overflow:visible;width:auto;height:auto;inset:0;z-index:2147483647;pointer-events:none;
  --accent:#6141df;--contrast:white;--sheet:#fff;--ink:#211e2d;--corner:20px;
  --shadow:0 14px 58px #15102733,0 2px 9px #15102717;
  --pad:max(16px,env(safe-area-inset-bottom));color:var(--ink);
  font:15px/1.45 system-ui,sans-serif;text-align:left;color-scheme:light;
}
:host::backdrop{background:none;pointer-events:none}
*{box-sizing:border-box}
[hidden]{display:none!important}
.search{width:100%;margin:6px 0;padding:10px 12px;border-radius:11px;font:inherit;color:inherit;background:var(--sheet);border:1px solid #9699a977;outline-color:var(--accent)}
.announce{position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden}
button{color:inherit;cursor:pointer;font:inherit;border:0;padding:10px 12px;border-radius:12px;background:transparent;text-align:inherit;pointer-events:auto;transition:background .18s,transform .18s}
button:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
button:active{transform:scale(.96)}
.launcher,.panel,.veil,.mark,.stage,.socket{position:fixed}
.launcher{right:20px;bottom:var(--pad);border-radius:50%;width:54px;height:54px;font:700 26px system-ui;text-align:center;box-shadow:0 7px 22px #281c6b50,inset 0 1px #ffffff54}
.launcher,.primary{background:var(--accent);color:var(--contrast)}
.launcher:hover,.primary:hover{background:var(--accent);transform:translateY(-2px);filter:brightness(1.09)}
.unread:after{content:"";position:absolute;right:1px;top:0;background:#ff7155;border:2px solid var(--sheet);width:10px;height:10px;border-radius:50%}
.panel{pointer-events:auto;right:16px;bottom:calc(66px + var(--pad));width:min(352px,calc(100vw - 32px));max-height:calc(100dvh - var(--pad) - 86px);overflow:auto;overscroll-behavior:contain;background:var(--sheet);box-shadow:var(--shadow);border-radius:var(--corner);padding:16px;animation:open .22s ease-out;overflow-wrap:anywhere}
header{display:flex;align-items:center;gap:8px;margin-bottom:6px}
h2,h3,p{margin:0}
h2{font-size:19px;letter-spacing:-.5px;line-height:1.24}
.close{margin-left:auto;width:38px;height:38px;flex:none;display:grid;place-content:center;font-size:20px}
.question,.inspect,.news{display:flex;width:100%;align-items:center;gap:10px;font-size:14px;font-weight:560;min-height:45px}
.question:after{content:'›';margin-left:auto;font:20px/1 system-ui;opacity:.65}
.inspect{background:color-mix(in srgb,var(--accent) 13%,var(--sheet));margin:4px 0}
.inspect svg,.news svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.news{position:relative;margin-top:6px;border-top:1px solid #92909a44;border-radius:0}
.news.unread:after{right:12px;top:16px}
.primary{font-weight:650;margin-top:14px}
article{padding:14px 2px;border-top:1px solid #92909a44}
small{font-size:12px;opacity:.75}
article p,.tip p{margin:4px 0}
.veil{inset:0;background:radial-gradient(circle at var(--x) var(--y),#684ad570,transparent 44%),#101024ab;backdrop-filter:blur(4px);pointer-events:auto;animation:appear .28s}
.socket{border:1px solid #d4caff;border-radius:11px;box-shadow:0 0 13px #9e7dff,inset 0 0 12px #9275ff}
.socket.anchor{box-shadow:0 0 0 3px var(--accent),0 0 0 7px color-mix(in srgb,var(--accent) 22%,transparent);pointer-events:none;animation:open .23s ease-out}
.stage{perspective:900px;isolation:isolate;pointer-events:none}
.face{position:absolute;inset:-4px;border-radius:var(--radius,14px);background:var(--sheet);box-shadow:0 0 0 2px #ebe6ff,0 4px 0 2px #9578f6,0 7px 0 1px #5432c4,0 18px 32px #16094293,0 0 40px #926aff;animation:lift var(--duration) both}
.stage.pressed .face{filter:brightness(.92)}
.stage.leaving .face{animation:land 280ms both}
.beam{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
.tip{right:auto;bottom:auto;animation:open .25s .18s backwards}
.inquiry{inset:0;position:fixed;pointer-events:auto;cursor:help}
.mark{border-radius:12px;outline:2px solid var(--accent);background:transparent;box-shadow:0 0 0 4px #977fff30;cursor:help;transition:box-shadow .2s,transform .25s;touch-action:pan-y}
.mark:before{content:'';position:absolute;inset:-3px;box-shadow:0 0 0 2px var(--accent);border-radius:inherit;animation:ping 2s var(--delay) ease-out infinite}
.mark.active{background:radial-gradient(circle at var(--mx,50%) var(--my,50%),#ffffff72,transparent 55%),color-mix(in srgb,var(--accent) 17%,transparent);box-shadow:0 6px var(--accent),0 14px 26px #4323ba66;transform:perspective(350px) rotateX(var(--rx,8deg)) rotateY(var(--ry,-7deg)) translateY(-3px);z-index:1}
.mark.active:before{animation:none;inset:-4px -3px -9px;box-shadow:none}
.mark.active:after{content:'✦';position:absolute;right:-3px;top:-25px;font-size:21px;color:#ffde69;text-shadow:0 1px 4px #462a9f,-12px 1px var(--accent);animation:twinkle .68s ease-in-out infinite alternate}
.hint{right:50%;bottom:var(--pad);translate:50%;width:max-content;max-width:calc(100vw - 24px);padding:6px 8px 6px 16px;display:flex;align-items:center;gap:12px;font-size:14px}
.hint.top{top:12px;bottom:auto}
@keyframes twinkle{to{transform:rotate(35deg) scale(1.2)}}
@keyframes ping{0%{opacity:.85}58%,100%{opacity:0;inset:-10px}}
@keyframes open{from{opacity:0;transform:translateY(8px)}}
@keyframes appear{from{opacity:0}}
@keyframes lift{
  from{transform:translate(var(--dx),var(--dy)) scale(var(--ratio))}
  10%{transform:translate(var(--dx),var(--dy)) scale(calc(var(--ratio)*.92)) rotateX(-10deg)}
  48%{transform:perspective(500px) translateY(-14px) rotateX(39deg) rotateY(-33deg) rotateZ(-11deg) scale(1.18)}
  74%{transform:translateY(4px) rotateY(12deg) rotateZ(3deg) scale(.95)}
  to{transform:perspective(600px) rotateX(var(--pitch,10deg)) rotateY(var(--yaw,-11deg)) rotateZ(-3deg)}
}
@keyframes land{from{transform:var(--depart)}to{transform:translate(var(--dx),var(--dy)) scale(var(--ratio));opacity:0}}
`

export const reduced = `
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
  .mark.active{transform:none!important}
}
`
