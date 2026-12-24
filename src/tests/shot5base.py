from playwright.sync_api import sync_playwright as P
js=open('../../lib/three.min.js').read()
RUN="([n,th])=>{const G=__g;for(let i=0;i<n;i++){if(G.S.on){G.S.th=th}G.step(1/50);if(i>n-200&&i%25==0)G.draw(.5)}for(let i=0;i<2;i++)G.draw(.3);const gl=document.getElementById('c').getContext('webgl2');gl.readPixels(0,0,1,1,6408,5121,new Uint8Array(4));const S=G.S;return [S.x|0,S.z|0,S.hull|0,+S.v.toFixed(1),+S.ro.toFixed(2)]}"
with P() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def pg(w,h):

        g=b.new_page(viewport={'width':w,'height':h});g.set_default_timeout(150000)
        g.on('console',lambda m:print(m.type,m.text[:900]) if m.type in('error','warning') and 'ReadPixels' not in m.text and 'deprecated' not in m.text and 'ERR_FAILED' not in m.text else 0);g.on('pageerror',lambda e:print('ERR',e))
        g.route('**/three.min.js',lambda r:r.fulfill(body=js,content_type='text/javascript'));g.route('**/fonts.g*/**',lambda r:r.abort())
        g.add_init_script('window.__stop=1');g.goto('http://localhost:8123/index.html');return g
    g=pg(1000,560);print(g.evaluate(RUN,[150,.3]));g.screenshot(path='a0.png');g.click('#go')
    print(g.evaluate(RUN,[260,1]));g.screenshot(path='a1.png')
    near="([i,d,s])=>{const G=__g,o=G.FL[i],S=G.S;S.x=o.x-o.f[0]*d-o.f[1]*s;S.z=o.z-o.f[1]*d+o.f[0]*s;S.h=S.ch=Math.atan2(o.f[0],-o.f[1])+.35;S.hull=60;S.th=.5;S.v=8}"
    g.evaluate(near,[0,45,-40]);print(g.evaluate(RUN,[60,.5]));g.screenshot(path='a2.png')
    g.evaluate(near,[1,22,-10]);print(g.evaluate(RUN,[25,.7]));g.screenshot(path='a3.png')
    g.evaluate("()=>{const G=__g,S=G.S;S.x=G.LH.x-20;S.z=G.LH.z+105;S.h=S.ch=.1;S.v=10}");print(g.evaluate(RUN,[60,.6]));g.screenshot(path='a4.png')
    g=pg(390,780);g.click('#go');print(g.evaluate(RUN,[300,1]));g.screenshot(path='p1.png')
    print('BOT',g.evaluate('''()=>{const G=__g,P=[[80,-190],[-110,-370],[40,-560],[250,-520],[270,-230]],o=[],w2=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
     for(const careful of[0,1])for(const t0 of[55,55.01,20,90,130]){G.reset({t:t0});G.S.on=true;const S=G.S,k=G.key;let T=0,mn=100,mv=0,air=0;
      while(S.on&&T<400){const n=P.map((p,i)=>[Math.hypot(p[0]-S.x,p[1]-S.z),i]).filter(a=>!S.got.includes(a[1])).sort((a,b)=>a[0]-b[0])[0];if(!n)break;
       let e=w2(Math.atan2(P[n[1]][0]-S.x,-(P[n[1]][1]-S.z))-S.h);
       const lx=G.LH.x-S.x,lz=G.LH.z-S.z,ld=Math.hypot(lx,lz),la=w2(Math.atan2(lx,-lz)-S.h);if(careful&&ld<90&&Math.abs(la)<.6)e=la>0?-.8:.8;
       k.l=e<-.08?1:0;k.r=e>.08?1:0;const want=n[0]<22?.15:n[0]<60?.4:careful?.8:1;k.u=S.th<want-.04?1:0;k.d=S.th>want+.04?1:0;G.step(1/60);T+=1/60;mn=Math.min(mn,S.hull);mv=Math.max(mv,S.v);if(S.air>.05)air+=1/60}
      o.push([careful,t0,Math.round(T),S.got.length,Math.round(S.hull),Math.round(mn),+mv.toFixed(1),Math.round(air)])}
     return JSON.stringify(o)}'''))
