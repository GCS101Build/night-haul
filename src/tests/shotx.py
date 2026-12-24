import sys,subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8123','--directory','../site'],stdout=-3,stderr=-3);time.sleep(1)
src=open('shot5base.py').read().split("    g=pg(1000,560)")[0];src=src.replace("g=b.new_page(viewport={'width':w,'height':h})","g=b.new_context(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600).new_page()")
exec(src.replace("with P() as p:","p=P().start()\nif 1:"))
W="!document.getElementById('go').disabled"
BOT=open('botv.js').read()
def draws(g,n=3,dt=.02): g.evaluate(f"()=>{{for(let i=0;i<{n};i++)__g.draw({dt})}}");time.sleep(.6)
try:
    ph='phone' in sys.argv
    g=pg(390,780) if ph else pg(1280,720);g.wait_for_function(W);g.evaluate("()=>document.querySelector('[data-m=van]').click()");draws(g,4)
    print(g.evaluate("""()=>{const G=__g,S=G.S,k=G.key,V=G.VN;const L=LAND.village.lamps;let m=99;for(const l of L)for(const n of V.R.flat())m=Math.min(m,Math.hypot(l[0]-n[0],l[2]-n[1]));G.reset({t:55});S;const s=G.S;s.on=true;const o=[L.length,'nearest lamp to road centre '+m.toFixed(1)];for(let i=0;i<120;i++)G.step(1/60);o.push('hands off 2s: '+(s.v*3.6).toFixed(1));k.u=1;const h=s.h;for(const t of[1,2,3])
 {for(let i=0;i<60;i++)G.step(1/60);o.push(t+'s: '+Math.round(s.v*3.6))}k.u=0;for(let i=0;i<90;i++)G.step(1/60);o.push('1.5s after letting go: '+Math.round(s.v*3.6));return JSON.stringify(o)}"""))
    g.click('#go') if g.evaluate("()=>!document.getElementById('menu').classList.contains('hide')") else 0
    g.evaluate("()=>{const G=__g,S=G.S,V=G.VN;G.reset({t:55});G.S.on=true;const s=G.S,L=V.R[1],p=L[70],q=L[73];s.x=p[0];s.z=p[1];s.y=G.gv(p[0],p[1]);s.h=s.ch=Math.atan2(q[0]-p[0],-(q[1]-p[1]));for(let i=0;i<20;i++)G.step(1/60)}")
    if ph:
        bx=g.locator('#bu').bounding_box();print('up button',bx);g.mouse.move(bx['x']+37,bx['y']+37);g.mouse.down();g.evaluate("()=>{for(let i=0;i<90;i++)__g.step(1/60)}");print('held 1.5s km/h',g.evaluate("()=>Math.round(__g.S.v*3.6)"));g.mouse.up();print('released',g.evaluate("()=>__g.key.u"))
    for _ in range(3): draws(g,8,.05)
    g.screenshot(path='v5.png' if ph else 'v4.png')
finally: srv.kill()
