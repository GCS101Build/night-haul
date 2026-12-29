"""What if something goes wrong? Missing or damaged files, blocked storage, phone widths, and time to open. python3 check.py [folder]"""
import subprocess,time,sys,os
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else '../..';srv=subprocess.Popen(['python3','-m','http.server','8129','--directory',D],stdout=-3,stderr=-3);time.sleep(1);bad=[];U='http://localhost:8129/';READY="window.__g&&!document.getElementById('go').disabled"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page(w=402,h=812,sw='block',**k):
        x=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,service_workers=sw,**k);g=x.new_page();g.set_default_timeout(120000);g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));return x,g
    # a reopen from the saved copy on a slowed phone: first picture and words, then ready to play
    x,g=page(sw='allow');g.goto(U);g.wait_for_function("document.getElementById('off').textContent");c=x.new_cdp_session(g);c.send('Emulation.setCPUThrottlingRate',{'rate':2});g.goto(U,wait_until='commit');t=time.time();g.wait_for_selector('#ttl',state='visible');a=time.time()-t;g.wait_for_function(READY);print(f'reopen: words {a:.2f} s, ready {time.time()-t:.1f} s');x.close()
    if a>1: bad.append('slow to show')
    for n,how in(('models.bin','missing'),('models.bin','damaged'),('game.js','missing'),('town.webp','missing'),('trees.webp','missing'),('terrain.js','missing')):
        x,g=page();g.route(f'**/{n}*',lambda r:r.abort() if how=='missing' else r.fulfill(status=200,body=b'\x1f\x8bnonsense'));g.goto(U)
        try: g.wait_for_function("!document.getElementById('go').disabled",timeout=60000);s=g.inner_text('#go');ok=s in('Try again','Cast off')
        except Exception: s='stuck';ok=False
        print(n,how,'->',s,g.er[:1]);ok or bad.append(n+' '+how);x.close()
    x,g=page();g.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})");g.goto(U);g.wait_for_function(READY);print('storage blocked',g.er);bad+=g.er;x.close()
    for w,h in((360,640),(375,667),(390,844),(402,812),(430,932),(874,402)):
        x,g=page(w,h);g.add_init_script('window.__stop=1');g.goto(U);g.wait_for_function(READY);o=[]
        for m in('fish','ferry','van'):
            g.tap(f'[data-m={m}]');o+=g.evaluate("()=>[...document.querySelectorAll('#menu button,#menu h1,#menu p')].filter(e=>e.offsetParent).filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1}).map(e=>e.id||e.textContent)")
        g.tap('#go');g.evaluate("()=>{for(let i=0;i<20;i++)__g.step(.02);__g.draw(.02)}");o+=g.evaluate("()=>[...document.querySelectorAll('#hud button')].filter(e=>e.offsetParent).filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.bottom>innerHeight}).map(e=>e.id)");print(w,h,'off screen:',o,g.er);bad+=o+g.er;x.close()
finally: srv.kill()
print('FAILED' if bad else 'all fine',bad);sys.exit(bool(bad))
