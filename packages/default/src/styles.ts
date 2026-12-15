export const styles = `
:host{
  all:initial;position:fixed;inset:0;margin:0;padding:0;border:0;background:transparent;overflow:visible;width:auto;height:auto;z-index:2147483647;pointer-events:none;
  --accent:#663be6;--contrast:#fff;--sheet:#fff;--ink:#221942;--corner:22px;
  --tint:color-mix(in srgb,var(--accent) 9%,var(--sheet));
  --faint:color-mix(in srgb,var(--ink) 10%,transparent);
  --muted:color-mix(in srgb,var(--ink) 74%,var(--sheet));
  --depth:color-mix(in srgb,var(--accent),#23124c 44%);
  --shadow:0 26px 62px -12px #14083b4d,0 5px 14px #20134f18,0 0 0 1px #3d196010;
  --pad:max(16px,env(safe-area-inset-bottom));color:var(--ink);
  font:15px/1.45 system-ui,sans-serif;text-align:left;color-scheme:light;
}
:host::backdrop{background:none;pointer-events:none}
*{box-sizing:border-box}
[hidden]{display:none!important}
.announce{position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden}
button,input{color:inherit;font:inherit;pointer-events:auto}
button{cursor:pointer;border:0;padding:10px 12px;border-radius:12px;background:transparent;text-align:inherit;transition:background .16s,transform .18s,box-shadow .2s}
button:hover{background:var(--tint)}
button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
button:active{transform:scale(.97)}
.glyph,.inspect svg,.news svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round}
.launcher,.panel,.veil,.mark,.stage,.socket,.pointer{position:fixed}
.launcher,.primary,.key{
  color:var(--contrast);background:linear-gradient(160deg,#ffffff38,transparent 62%),var(--accent);
  box-shadow:inset 0 1px 2px #ffffff85,0 3px var(--depth),0 7px 14px color-mix(in srgb,var(--accent) 24%,transparent);
}
.launcher{right:22px;bottom:var(--pad);border-radius:50%;width:54px;height:54px;font:800 27px system-ui;text-align:center;padding:0;animation:pop .38s both}
.launcher:hover{background:var(--accent);transform:translateY(-4px) rotate(-9deg);box-shadow:0 6px var(--depth),0 14px 24px #4824bb42}
.launcher:focus-visible,.primary:focus-visible{outline:2px solid var(--contrast);outline-offset:-5px}
.unread:after{content:'';position:absolute;right:0;top:0;background:#ffb93e;border:2px solid var(--sheet);width:11px;height:11px;border-radius:50%}
.key{display:grid;place-items:center;position:relative;width:31px;height:30px;flex:none;rotate:-10deg;border-radius:10px;font:800 20px/1 system-ui;transition:rotate .25s}
.key:before,.key:after,.stage:not(.leaving) .spark,.anchor:before,.anchor:after{
  content:'';position:absolute;width:14px;height:16px;background:#ffcb50;
  clip-path:polygon(50% 0,62% 30%,72% 40%,100% 50%,71% 61%,61% 71%,50% 100%,38% 71%,29% 60%,0 50%,27% 40%,39% 29%);
}
.key:before{top:-6px;right:-8px}
.key:after{bottom:0;left:-6px;scale:.6}
.panel{
  pointer-events:auto;right:16px;bottom:calc(66px + var(--pad));width:min(362px,calc(100vw - 28px));max-height:calc(100dvh - var(--pad) - 86px);
  overflow:auto;overscroll-behavior:contain;background:var(--sheet);box-shadow:var(--shadow);border-radius:var(--corner);
  padding:20px;animation:open .24s cubic-bezier(.2,.8,.3,1);overflow-wrap:anywhere;
}
header{display:flex;align-items:center;gap:14px;margin-bottom:14px}
h2,h3,p{margin:0}
h2{font-size:20px;font-weight:740;letter-spacing:-.56px;line-height:1.24;text-wrap:balance}
.close{margin-left:auto;width:34px;height:34px;flex:none;display:grid;place-content:center;color:var(--muted);padding:0;border-radius:50%}
.close:hover{background:var(--faint);transform:rotate(8deg)}
.menu{bottom:clamp(14px,var(--pad),36px);max-height:min(680px,calc(100dvh - 62px));display:flex;flex-direction:column;overflow:hidden;padding:0;transform-origin:94% 100%}
.menu>header{margin:17px 14px 16px 21px}
.menu>header,.menu>.inspect,.menu>.field,.menu>.news{flex:none}
.question,.inspect,.news{display:flex;width:100%;align-items:center;gap:11px;font-size:14px;font-weight:550;line-height:1.4;min-height:44px}
.questions{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--faint) transparent;padding:4px 9px 8px;min-height:0;scroll-padding:5px}
.questions:empty{display:none}
.question{padding:11px 13px}
.question:after{content:'';width:6px;height:6px;flex:none;rotate:45deg;margin:0 5px 0 auto;border:solid currentColor;border-width:1.75px 1.75px 0 0;opacity:.46;transition:translate .18s}
.question:hover:after{opacity:1;translate:3px}
.inspect{width:auto;margin:0 14px 6px;min-height:50px;padding:12px 14px;border-radius:14px;font-weight:670;background:var(--tint)}
.inspect svg,.news svg,.field .glyph,.cue .glyph{color:color-mix(in srgb,var(--accent) 75%,var(--ink))}
.inspect:hover{background:color-mix(in srgb,var(--accent) 16%,var(--sheet))}
.inspect:hover svg{transform:translate(1px,2px) rotate(-8deg)}
.field{margin:5px 14px 7px;border-radius:12px;display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid color-mix(in srgb,var(--ink) 17%,transparent)}
.field:focus-within{outline:2px solid var(--accent);outline-offset:-1px}
.field .glyph{width:17px}
.search{background:transparent;width:100%;min-width:0;padding:9px 0;border:0;font-size:16px;outline:none}
.search::placeholder{color:var(--muted);font-size:14px}
.empty{padding:14px;text-align:center;font-size:14px;color:var(--muted)}
.news{position:relative;padding:14px 24px;min-height:52px;border-top:1px solid var(--faint);border-radius:0}
.news.unread:after{right:24px;top:calc(50% - 6px);width:8px;height:8px;background:var(--accent)}
.primary{display:flex;width:fit-content;align-items:center;justify-content:center;gap:9px;border-radius:14px;padding:10px 18px;font-weight:680;font-size:14px;margin:16px 0 3px auto;min-height:41px}
.primary:hover{background:var(--accent);transform:translateY(-2px)}
.primary:active{transform:translateY(2px);box-shadow:0 1px var(--depth)}
.primary .glyph{width:17px;height:17px;stroke-width:2.5}
.primary:hover .glyph{translate:2px}
article{padding:14px 2px;border-top:1px solid var(--faint)}
article p{margin:4px 0}
small{font-size:12px}
.veil{
  inset:0;background:radial-gradient(ellipse 420px 320px at var(--x) var(--y),color-mix(in srgb,var(--accent) 38%,transparent),transparent),#130e30ad;
  backdrop-filter:blur(5px) saturate(.74);pointer-events:auto;animation:appear .28s
}
.socket{border:1px solid #e7dcff;border-radius:12px;box-shadow:0 0 16px #956fff,inset 0 0 14px #9470ff;pointer-events:none}
.socket:not(.anchor){background:#21183c5c}
.socket:not(.anchor):after{content:'';position:absolute;inset:0;border-radius:inherit;border:2px solid #eee6ff;animation:ripple .73s ease-out both}
.spotlight{backdrop-filter:blur(2px) saturate(.67);background:radial-gradient(ellipse 500px 360px at var(--x) var(--y),#6c48fc47,transparent),#16113391}
.socket.anchor{
  border:2px solid white;border-radius:14px;box-shadow:0 0 0 2px #d6cbff,0 3px 0 2px #a28af7,0 6px 0 2px var(--depth),0 18px 36px #16094293,0 0 48px #926aff;
  transition:box-shadow .2s
}
.socket.anchor.lifting{background:linear-gradient(#19122ad9,#35265aac);backdrop-filter:blur(6px);box-shadow:0 0 16px var(--accent),inset 0 4px 14px #130e3080}
.anchor.lifting:before,.anchor.lifting:after{display:none}
.stage.docking{--pitch:0deg;--yaw:0deg;--roll:0deg}
.anchor:before,.anchor:after,.stage:not(.leaving) .spark{width:20px;height:23px;right:2px;top:-17px;animation:shine .65s .1s both}
.anchor:after,.stage:not(.leaving) .spark+.spark{right:-12px;top:0;scale:.54;background:#fff;animation-delay:.2s}
.pointer{width:17px;height:17px;translate:-50% -50%;rotate:45deg;border-radius:3px;pointer-events:none;background:var(--sheet);animation:appear .24s .2s backwards}
.stage{isolation:isolate;pointer-events:none;--roll:-3deg}
.face{
  position:absolute;inset:-4px;border-radius:var(--radius,14px);background:var(--sheet);
  box-shadow:0 0 0 2px white,0 2px 0 2px #d6cbff,0 5px 0 2px #a28af7,0 8px 0 1px #6442cb,0 20px 35px #16094293,0 0 52px #926aff;
  animation:lift var(--duration) both
}
.generated:before{content:var(--glyph)}
.stage.pressed .face{filter:brightness(.9)}
.stage.leaving .face{animation:land 280ms both}
.beam{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;animation:appear .5s}
.tip{right:auto;bottom:auto;width:min(346px,calc(100vw - 28px));padding:17px 21px 20px;animation:float-in .34s .09s cubic-bezier(.16,.9,.26,1.18) backwards}
.tip header{gap:12px;margin:-3px -7px 14px -3px}
.home{display:grid;place-items:center;padding:2px;width:37px;height:37px;flex:none}
.home:hover{background:none}
.home:hover .key{rotate:5deg}
.status{display:flex;align-items:center;gap:13px;min-width:0;flex:1}
.status small{color:var(--muted);font-weight:650;line-height:1.25}
.track{display:flex;gap:4px;flex:1;max-width:94px}
.track i{height:5px;min-width:0;flex:1;border-radius:4px;background:var(--faint)}
.track.pending{mask-image:linear-gradient(to right,black 60%,transparent)}
.track .past{background:color-mix(in srgb,var(--accent) 48%,var(--sheet))}
.track .current{background:var(--accent);flex:1.65;animation:grow .4s both;transform-origin:left}
.tip p{line-height:1.5;font-size:15px;margin:8px 0 0;color:var(--muted)}
.actions{display:flex;gap:14px;align-items:center;margin-top:16px}
.actions .primary{margin-top:0}
.actions .primary:disabled{background:var(--faint);color:var(--muted);cursor:not-allowed;transform:none;box-shadow:none}
.actions:has(.cue) .previous{margin-right:auto}
.actions:has(.previous) .cue{justify-content:flex-end}
.previous{color:var(--muted);font-size:14px;font-weight:630}
.actions:has(.cue){padding-top:12px;border-top:1px solid var(--faint);margin-top:14px}
.cue{display:flex;align-items:center;gap:8px;font-weight:650;font-size:13px;line-height:1.35}
.cue .glyph{animation:gesture 1.9s .65s ease-in-out infinite}
@media(max-height:460px){
  .menu{display:block;bottom:10px;max-height:calc(100dvh - 20px);overflow:auto}
  .menu>.inspect{width:calc(100% - 28px)}
  .questions{overflow:visible}
  .tip{padding:10px 14px}
  .tip header{margin-bottom:5px}
  .tip h2{font-size:17px}
  .tip p{font-size:14px}
  .tip .actions{margin-top:8px}
}
.tip.compact{padding:10px 13px}
.tip.compact header{margin:-4px -5px 4px 0}
.tip.compact .home{scale:.8}
.tip.compact .actions{margin:5px 0 0;position:sticky;bottom:-10px;background:var(--sheet);padding:3px 0}
.tip.strip{width:min(740px,calc(100vw - 24px));display:grid;grid-template-columns:auto auto 1fr auto auto;column-gap:10px;align-items:center;padding:8px 10px}
.tip.strip header{display:contents}
.tip.strip .home,.tip.strip .actions,.tip.strip .close{grid-row:1/3}
.tip.strip .status{grid-area:1/2}
.tip.strip .track{display:none}
.tip.strip h2{grid-area:1/3}
.tip.strip p{grid-area:2/2/3/4;line-height:1.35}
.tip.strip .actions{grid-column:4;position:static;flex-wrap:wrap;justify-content:end;margin:0}
.tip.strip .close{grid-column:5}
@media(max-width:539px){
  .tip.strip{grid-template-columns:auto auto 1fr auto auto;column-gap:6px}
  .tip.strip .home,.tip.strip .close{grid-row:1}
  .tip.strip h2{grid-column:3/5}
  .tip.strip p{grid-column:1/4}
  .tip.strip .actions{grid-area:2/4/3/6;max-width:120px;gap:6px}
  .tip.strip .primary{padding-inline:12px}
}
.tip.compact h2{font-size:16px}
.tip.compact p{font-size:14px;margin-top:4px;line-height:1.35}
@keyframes pop{from{opacity:0;scale:.5}72%{scale:1.09}to{scale:1}}
@keyframes ripple{from{opacity:.9}to{opacity:0;inset:-24px}}
@keyframes shine{0%{opacity:0;transform:scale(.2) rotate(-60deg)}62%{transform:scale(1.3) rotate(9deg)}100%{opacity:1;transform:scale(1)}}
@keyframes gesture{0%,45%,100%{translate:0 0}25%{translate:-2px -3px;rotate:-7deg}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes float-in{from{opacity:0;transform:perspective(600px) rotateX(-14deg) translateY(14px) scale(.96)}}
.inquiry{inset:0;position:fixed;pointer-events:auto;cursor:help}
button.mark{padding:0;border-radius:0;background:transparent;transform:none;transition:none;cursor:help;touch-action:pan-y}
.rim{position:absolute;inset:0;pointer-events:none;border-radius:var(--radius,12px);outline:2px solid var(--accent);opacity:.58;box-shadow:0 0 0 3px #977fff24;transition:opacity .14s,box-shadow .2s,translate .25s}
.mark:focus-visible .rim{opacity:1}
.rim:before{content:'';position:absolute;inset:-1px;box-shadow:0 0 0 1px var(--accent);border-radius:inherit;animation:ping 2s var(--delay) ease-out infinite}
.mark.active .rim{
  opacity:1;
  background:radial-gradient(circle 110px at var(--mx,50%) var(--my,50%),color-mix(in srgb,var(--accent) 10%,transparent),transparent),color-mix(in srgb,var(--accent) 5%,transparent);
  box-shadow:0 calc(3px + 3px * var(--tilt)) var(--accent),0 9px 20px color-mix(in srgb,var(--accent) 24%,transparent);
  transform:perspective(520px) rotateX(calc(var(--rx,8deg) * var(--tilt))) rotateY(calc(var(--ry,-7deg) * var(--tilt)));
  translate:0 calc(-3px * var(--tilt));
}
.mark.active .rim:before{animation:none;inset:0;box-shadow:none}
.mark.active .rim:after{content:'✦';position:absolute;right:clamp(-3px,100% - var(--mx,100%) - 10px,100% - 25px);top:-24px;font-size:21px;color:#ffde69;text-shadow:0 1px 4px #462a9f,-12px 1px var(--accent);animation:twinkle .68s ease-in-out infinite alternate}
.hint{z-index:2;right:50%;bottom:var(--pad);translate:50%;width:max-content;max-width:calc(100vw - 24px);padding:6px 8px 6px 16px;display:flex;align-items:center;gap:12px;font-size:14px}
.hint.top{top:12px;bottom:auto}
@keyframes twinkle{to{transform:rotate(35deg) scale(1.2)}}
@keyframes ping{0%{opacity:.85}58%,100%{opacity:0;inset:-5px}}
@keyframes open{from{opacity:0;transform:translateY(8px)}}
@keyframes appear{from{opacity:0}}
@keyframes lift{
  from{transform:translate(var(--dx),var(--dy)) scale(var(--ratio))}
  10%{transform:translate(var(--dx),var(--dy)) scale(calc(var(--ratio)*.92)) rotateX(-10deg)}
  48%{transform:var(--peak)}
  74%{transform:translateY(4px) rotateY(calc(12deg * var(--yawFactor))) rotateZ(calc(3deg * var(--swing))) scale(.95)}
  to{transform:perspective(var(--perspective)) rotateX(calc(var(--pitch,10deg) * var(--pitchFactor))) rotateY(calc(var(--yaw,-11deg) * var(--yawFactor))) rotateZ(calc(var(--roll) * var(--swing)))}
}
@keyframes land{from{transform:var(--depart)}to{transform:translate(var(--dx),var(--dy)) scale(var(--ratio));opacity:0}}
`

export const reduced = `
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
  .rim:before{box-shadow:none}
  .mark{--tilt:0!important;--mx:50%!important;--my:50%!important}
}
`
