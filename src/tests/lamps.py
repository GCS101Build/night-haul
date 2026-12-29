"""Street lamps: heads hang over the road, posts stay off it, and a lamp you knock down goes dark until the next run. python3 lamps.py"""
import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8132','--directory','../..'],stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_context(viewport={'width':402,'height':812},service_workers='block').new_page();g.set_default_timeout(150000);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.add_init_script('window.__stop=1');g.goto('http://localhost:8132/');g.wait_for_function("window.__g&&!document.getElementById('go').disabled");g.click('[data-m=van]');g.click('#go')
    r=g.evaluate("""()=>{const G=__g,V=G.VN,q=LAND.village.lamps,D=(x,z)=>Math.min(...V.n.map(n=>Math.hypot(n.x-x,n.z-z)));const post=Math.min(...q.map(l=>D(l[0],l[2]))),head=q.filter(l=>D(l.H[0],l.H[2])<D(l[0],l[2])).length;
     let hit=-1;for(let i=0;i<q.length&&hit<0;i++){const l=q[i],S=G.S;for(const a of[0,1.57,3.14,4.7]){S.x=l[0]-Math.sin(a)*3;S.z=l[2]+Math.cos(a)*3;S.h=a;S.vx=Math.sin(a)*9;S.vz=-Math.cos(a)*9;S.y=G.gv(S.x,S.z);S.vy=0;G.key.u=1;for(let k=0;k<25;k++)G.step(.02);if(l.off){hit=i;break}}}
     G.draw(.02);G.key.u=0;const lit=hit>=0&&q[hit].off;G.reset();return{lamps:q.length,post,head,hit,lit,after:q.some(l=>l.off)}}""")
    print(r,er);sys.exit(not(r['hit']>=0 and r['lit'] and not r['after'] and r['post']>4.5 and r['head']==r['lamps'] and not er))
finally: srv.kill()
