python3 - <<'P'
s=open('g1.js').read()+open('g2.js').read().replace('/*G5*/',open('g5.js').read()).replace('/*G4*/',open('g4.js').read()).replace('/*G3*/',open('g3.js').read());s=s.replace('/*PLAN*/null',open('traffic5.json').read());open('site/game.js','w').write(s)
h=open('index_v3.html').read()
def q(a,b):
    global h;assert a in h,a;h=h.replace(a,b)
q('<script src="trawler.js"></script>\n<script src="fleet.js"></script>','<script src="terrain.js"></script>\n<script>window.FLEETP=fetch("models.bin").then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}).then(b=>{const n=new DataView(b).getUint32(0,true),o=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));o.bin=new Uint8Array(b,4+n);window.FLEET=o})</script>')
q('<small>Pots aboard</small>','<small>Buoys collected</small>');q('<div><small>Hull</small><b id="hull">100%</b>','<div><small>Boat damage</small><b id="hull">0%</b>')
q('<div class="vig"></div>','<div id="hurt"></div>');q('.vig{position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 50%,#050d0e99 115%)}','#hurt{position:fixed;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 140px 30px #c8280fcc}')
import re
h=re.sub(r'<p id="txt">.*?</p>','<p id="txt">Voldsfjorden, midnight, and the storm is right on top of you. Collect all eight buoys before the clock runs out. Hard landings and side-on waves break the boat, near misses earn seconds.</p>',h)
h=h.replace('haul eight pots','collect eight buoys')
q('<button id="snd">Sound on</button>','<div id="tr"><button id="snd">Sound on</button><button id="pz">Pause</button></div>\n <div id="names" aria-hidden="true"></div><div id="mk" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 22 3 7h18z"/></svg><span></span></div>')
q('#snd{position:absolute;','#tr{position:absolute;display:grid;justify-items:end;');q('pointer-events:auto;min-height:44px;padding:0 12px;text-shadow:0 1px 4px #000a}','pointer-events:auto}#tr button{min-height:44px;padding:0 12px;text-shadow:0 1px 4px #000a}\n#mk,#names div{position:absolute;left:0;top:0;text-align:center;text-shadow:0 1px 4px #000c;will-change:transform}#mk{color:#ff8a66;font-weight:700;font-size:19px;display:grid;justify-items:center}#mk svg{width:20px;fill:#ff6a4d;order:2}#mk span{order:1}#names div{font-size:17px;font-weight:600;transition:opacity .4s;opacity:0}#names small{display:block;font-size:14px;color:var(--dim)}\n#pausd{position:fixed;inset:0;display:grid;place-items:center;background:#061011a8;font-size:34px;font-weight:700;width:100%}')
q('.stat,#snd{margin-top:22px}','.stat,#tr{margin-top:22px}')
q('<style>\n#menu{','<button id="pausd" class="hide">Paused. Tap to carry on</button>\n<style>\n#shr{min-height:56px;padding:0 20px;font-weight:600;font-size:18px}\n#menu{')
q('<p id="keys">','<p id="keys">');q('disabled>Loading the boat</button>','disabled>Loading the boat</button><button id="shr" class="hide">Copy result</button>')
q('Space to boost. Drag','Space to boost, P to pause. Drag')
h=re.sub(r'<p id="txt">.*?</p>','<p id="txt">Voldsfjorden, midnight. Collect eight buoys before the clock runs out. Shave past boats for extra seconds, and hit the big waves bow first.</p>',h)
h=re.sub(r'\n  <div><small>Next buoy</small><b id="dist">0 m</b></div>','',h)
q('<div class="stat">','<b id="dist" class="hide"></b><div class="stat">')
q('.stat b{','#hud::before{content:"";position:absolute;left:0;top:0;bottom:0;width:230px;background:linear-gradient(90deg,#04101499,transparent)}#time{display:inline-block;transform-origin:0 50%;font-size:40px!important}.stat b{')
q('Shave past boats for extra seconds, and hit the big waves bow first.','Hit them dead on at full speed for a clean grab, shave past boats for extra seconds, and take the big waves bow first.')
for w in('Time left','Buoys collected','Boat damage','Speed'): q('<small>'+w,'<small data-en="'+w+'">'+w)
q('<span>Boost</span>','<span data-en="Boost">Boost</span>');q('id="snd">','id="snd" data-en="Sound on">');q('id="pz">','id="pz" data-en="Pause">');q('id="pausd" class="hide">','id="pausd" class="hide" data-en="Paused. Tap to carry on">')
for l,w in(('steady','Steady'),('storm','Storm'),('savage','Savage')): q('data-l="'+l+'">','data-l="'+l+'" data-en="'+w+'">')
q('<div id="menu">','<div id="menu"><button id="ln">Nynorsk</button>')
q('#shr{min-height','#ln{position:absolute;right:calc(20px + env(safe-area-inset-right));top:calc(16px + env(safe-area-inset-top));min-height:44px;padding:0 18px;border-radius:4px;background:#0b1a1ccc;font-weight:600}#shr{min-height')
q('data-en="Pause">Pause</button></div>','data-en="Pause">Pause</button><canvas id="map" aria-hidden="true"></canvas></div>');q('#mk,#names div{','#map{width:104px;height:104px;border-radius:4px;pointer-events:none;margin-right:8px}#mk,#names div{')
open('site/index.html','w').write(h)
P
rm -f site/fleet.js site/trawler.js; python3 - <<'P2'
h=open('site/index.html').read();i=h.index('<style>\n#hud{');j=h.index('<button id="pausd"');h=h[:i]+open('hud.html').read().replace('<span data-en="Boat damage">','<span id="dml" data-en="Boat damage">')+'\n'+h[j:]
h=h.replace('<div id="lv"','<div id="md" role="group" aria-label="Mode"><button data-m="fish" data-en="Fishing">Fishing</button><button data-m="ferry" data-en="Ferry captain">Ferry captain</button><button data-m="van" data-en="Fish van">Fish van</button></div>\n<div id="lv"').replace('<button id="go"','<div id="shop"><b id="kr">0 kr</b><div id="up"></div></div>\n<button id="go"')
h=h.replace('#lv{display:flex;','#lv,#md{display:flex;').replace('margin:0 0 16px}#lv button{','margin:0 0 10px}#lv button,#md button{').replace('#lv button[aria-pressed=true]{','#lv button[aria-pressed=true],#md button[aria-pressed=true]{')
h=h.replace('#menu h1{','#shop{display:flex;align-items:center;gap:12px;margin:2px 0 14px;max-width:100%}#kr{font-size:20px;white-space:nowrap}#up{display:flex;gap:8px}#up button{display:grid;justify-items:start;min-height:58px;padding:5px 12px;border-radius:4px;background:#0b1a1ccc;font-size:15px;line-height:1.2}#up i{font-style:normal;font-size:10px;letter-spacing:1px;color:var(--lamp)}#up button:disabled{opacity:.6;cursor:default}@media(max-width:600px){#shop{flex-wrap:wrap;gap:6px}#kr{width:100%}#up button{padding:5px 9px}}@media(hover:none){#keys{display:none}}@media(max-width:700px){#menu{background:linear-gradient(transparent 12%,#061011a6 42%,#061011d9)!important}}#menu{overflow:auto;background:linear-gradient(90deg,#061011d9,#06101199 32%,transparent 62%)}#menu h1{margin-top:auto!important;')
h=h.replace('<button id="ln">','<button id="dn">Sunset</button><button id="ln">').replace('#ln{position:absolute;','#dn{position:absolute;right:calc(134px + env(safe-area-inset-right));top:calc(16px + env(safe-area-inset-top));min-height:44px;padding:0 18px;border-radius:4px;background:#0b1a1ccc;font-weight:600}#ln{position:absolute;')
q=lambda a,b:h.replace(a,b) if a in h else 1/0
h=q('viewport-fit=cover">','viewport-fit=cover,minimum-scale=1,maximum-scale=1,user-scalable=no">')
h=q('html,body{height:100%}','html,body{height:100%;width:100%;overflow:hidden;touch-action:manipulation}#poster{position:fixed;inset:0 0 -70px;background:url(poster.webp) 50%/cover;transition:opacity .5s;pointer-events:none}@media(min-aspect-ratio:1/1){#poster{display:none}}')
h=q('<div id="hurt"></div>','<div id="poster"></div><div id="hurt"></div>')
h=q('<button id="pausd"','''<style>
/* shorter phones, and phones held sideways: everything stays on one screen */
@media(max-width:600px) and (max-height:760px){#menu h1{font-size:42px!important;padding-top:calc(76px + env(safe-area-inset-top))}#menu p#txt{font-size:16px!important;margin:6px 0 10px!important}#shop{margin:0 0 8px!important}#kr{width:auto!important}#shop{flex-wrap:nowrap!important}#up{gap:5px!important}#up button{min-height:50px!important}#go,#shr{min-height:48px!important}#lv button,#md button{padding:0 13px!important}}
@media(max-height:480px){#menu{padding-top:12px!important;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}#menu h1{font-size:34px!important}#menu p#txt{font-size:15px!important;line-height:1.3!important;margin:4px 0 8px!important;max-width:36em!important}#lv,#md,#shop{margin:0 0 6px!important}#lv button,#md button{min-height:38px!important}#up button{min-height:46px!important}#go,#shr{min-height:44px!important}#off{display:none}#dn,#ln{top:12px!important}}
</style>
<button id="pausd"''')
# GOTCHA: never use the black-translucent status bar. iOS then cuts the app off one status bar short (WebKit bug 301108)
# and no page code can reach the strip. The rule below only helps icons that were added while it was still in use.
h=q('<style>\n:root','''<style>
html{height:min(100vh,calc(100% + env(safe-area-inset-top)))!important;overflow:visible!important}body{height:100%;position:relative}#c,#poster,#hurt,#hud,#menu,#pausd{position:absolute!important;height:100%!important;bottom:auto!important}
:root''')
import re
h,n=re.subn(r'<button id="pausd"[^>]*>.*?</button>','''<div id="pausd" class="hide" role="dialog" aria-modal="true" aria-labelledby="pt"><div><h2 id="pt" data-en="Paused">Paused</h2><p id="pn"></p><button id="pr" data-en="Carry on">Carry on</button><button id="pa" data-en="Start again">Start again</button><button id="ph" data-en="Back to home">Back to home</button></div></div>
<style>#pausd{font-size:19px!important;font-weight:600!important;background:#061011c4!important}#pausd>div{display:grid;gap:12px;width:min(300px,82vw)}#pausd h2{font-size:52px;line-height:1;margin:0}#pausd p{margin:0 0 6px;font-weight:500;color:var(--dim)}#pausd p:empty{display:none}#pausd button{min-height:56px;border-radius:4px;background:#0f2325f0;font-size:20px;font-weight:700}#pausd #pr{background:var(--lamp);color:#1c1608}#pausd button:focus-visible{outline:3px solid #fff;outline-offset:3px}@media(max-height:480px){#pausd>div{grid-template-columns:repeat(3,1fr);width:min(620px,90vw)}#pausd h2,#pausd p{grid-column:1/-1}}</style>''',h);assert n==1
a='<script src="game.js"></script>';assert h.count(a)==1
h=h.replace(a,'''<script>FLEETP.then(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src="game.js";s.onload=ok;s.onerror=no;document.body.append(s)})).then(()=>{if(!window.__g)throw 0}).catch(()=>{const g=document.getElementById('go');g.disabled=false;g.textContent='Try again';g.onclick=()=>location.reload();document.getElementById('txt').textContent='The game did not load. Check your signal and try again.'})</script>''')
open('site/index.html','w').write(h)
P2
node --check site/game.js
