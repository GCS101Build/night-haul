"""Pauses, restarts and leaves a run in every mode, on a phone. Fails loudly if anything is left behind."""
import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8128','--directory','../..'],stdout=-3,stderr=-3);time.sleep(1);er=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);x=b.new_context(viewport={'width':402,'height':812},has_touch=True,is_mobile=True,service_workers='block');g=x.new_page();g.set_default_timeout(200000);g.on('pageerror',lambda e:er.append(str(e)));g.add_init_script('window.__stop=1');g.goto('http://localhost:8128/');g.wait_for_function("window.__g&&!document.getElementById('go').disabled")
    vis=lambda q:g.is_visible(q);st=lambda:g.evaluate("()=>{const S=__g.S;return [S.on,+S.time.toFixed(1),S.hold,S.val,Math.round(S.dmg)]}")
    run=lambda n:g.evaluate(f"()=>{{for(let i=0;i<{n};i++)__g.step(.02);__g.draw(.02)}}")
    for m in('fish','ferry','van'):
        g.evaluate(f"()=>document.querySelector('[data-m={m}]').click()");kr=g.inner_text('#kr');g.tap('#go');run(100)
        if m=='fish': g.evaluate("()=>{__g.S.hold=3;__g.S.val=640;__g.S.kr=300;__g.S.dmg=30}")
        if m=='ferry': g.evaluate("()=>{__g.S.val=900}")
        g.tap('#pz');assert vis('#pausd');assert m=='van' or g.inner_text('#pn');print(m,'paused:',g.inner_text('#pn') or '(no warning)');g.screenshot(path=f'/tmp/p_{m}.png')
        a=st();g.tap('#pr');assert not vis('#pausd') and st()==a,'carry on changed the run'
        g.tap('#pz');g.tap('#pa');s=st();assert s[0] and s[1]==0 and s[2]==0 and s[3]==0 and s[4]==0 and vis('#hud') and not vis('#menu'),('restart',s)
        run(60);g.tap('#pz');g.tap('#ph');s=st();assert not s[0] and vis('#menu') and not vis('#hud') and not vis('#pausd'),('home',s);assert g.inner_text('#ttl')=='Night Haul' and g.inner_text('#kr')==kr;print('  restart ok, home ok, button says',g.inner_text('#go'))
        g.tap('#go');run(40);assert st()[0];g.keyboard.press('Escape');assert vis('#pausd');g.tap('#ph')
    g.set_viewport_size({'width':874,'height':402});g.tap('#go');run(20);g.tap('#pz');time.sleep(.6);g.evaluate("()=>__g.draw(.02)");g.screenshot(path='/tmp/p_side.png')
    print('errors',er);sys.exit(bool(er))
finally: srv.kill()
