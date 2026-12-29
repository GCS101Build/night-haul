"""The van always starts at night; the boats keep the player's own choice. python3 night.py"""
import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8134','--directory','../..'],stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_context(viewport={'width':402,'height':812},service_workers='block').new_page();g.set_default_timeout(150000);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.add_init_script('window.__stop=1')
    def load(): g.goto('http://localhost:8134/');g.wait_for_function("window.__g&&!document.getElementById('go').disabled")
    L=lambda:g.inner_text('#dn').strip()   # the button names what a tap switches TO
    m=lambda k:g.click(f'[data-m={k}]');o=[];load();o.append(L());m('van');o.append(L());g.click('#dn');o.append(L());m('fish');o.append(L());m('van');o.append(L());load();o.append(L());m('ferry');g.click('#dn');o.append(L());m('van');m('ferry');o.append(L());print(o,er)  # a fresh open starts on Fishing
    sys.exit(o!=['Night','Sunset','Night','Night','Sunset','Night','Sunset','Sunset'] or bool(er))
finally: srv.kill()
