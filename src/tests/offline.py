"""Loads the packaged app, cuts the network, reopens it and plays all three modes."""
import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8124','--directory','../..'],stdout=-3,stderr=-3);time.sleep(1);err=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);x=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True)
    g=x.new_page();g.set_default_timeout(200000);g.add_init_script('window.__stop=1');g.on('pageerror',lambda e:err.append(str(e)));g.on('requestfailed',lambda r:err.append('failed '+r.url));ext=[];g.on('request',lambda r:ext.append(r.url) if 'localhost' not in r.url and r.url.startswith('http') else 0)
    g.goto('http://localhost:8124/');g.wait_for_function("document.getElementById('off').textContent");print('online:',g.inner_text('#off'))
    srv.kill();srv.wait();x.set_offline(True);g.reload();g.wait_for_function("!document.getElementById('go').disabled");print('reopened with no network')
    g.wait_for_function("document.getElementById('off').textContent");g.evaluate("()=>{for(let i=0;i<4;i++)__g.draw(.1)}");time.sleep(1);g.screenshot(path='offline.png')
    for m in('fish','ferry','van'):
        g.evaluate(f"()=>document.querySelector('[data-m={m}]').click()");g.click('#go');print(m,g.evaluate("()=>{for(let i=0;i<150;i++)__g.step(.02);__g.draw(.02);const r=__g.S.time.toFixed(1);__g.end(true);return r}"))
    print('font',g.evaluate("()=>document.fonts.check(\"600 16px 'Saira Condensed'\")"),'external',ext,'errors',err)
sys.exit(bool(err or ext))
