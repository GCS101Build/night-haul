"""Takes the picture shown while the game starts (site/poster.webp). Run after build_game.sh if the start scene changes."""
import subprocess,time,io
from PIL import Image
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8127','--directory','..'],stdout=-3,stderr=-3);time.sleep(1)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);x=b.new_context(viewport={'width':402,'height':874},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block');g=x.new_page();g.set_default_timeout(200000);g.add_init_script('window.__stop=1');g.goto('http://localhost:8127/');g.wait_for_function("!document.getElementById('go').disabled")
        time.sleep(1);g.evaluate("()=>{for(let i=0;i<2;i++)__g.draw(.016)}");g.add_style_tag(content='body>*:not(canvas){display:none!important}');Image.open(io.BytesIO(g.screenshot())).convert('RGB').save('site/poster.webp',quality=72,method=6)
finally: srv.kill()
