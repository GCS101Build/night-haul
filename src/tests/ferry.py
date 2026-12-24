"""Plays the ferry: python3 ferry.py. A gentle and a pushy captain, every level, finishing after 4 or 8 crossings."""
import subprocess,time,sys
srv=subprocess.Popen(['python3','-m','http.server','8126','--directory','../site'],stdout=-3,stderr=-3);time.sleep(1)
exec(open('shot5base.py').read().split("    g=pg(1000,560)")[0].replace("with P() as p:","p=P().start()\nif 1:").replace('8123','8126'))
try:
    g=pg(400,300);g.on('pageerror',lambda e:print('ERROR',e));g.wait_for_function("!document.getElementById('go').disabled")
    for lv in('steady','storm','savage'):
        for n,top in((4,.75),(8,1)): print(lv,'finish after',n,'throttle',top,g.evaluate(open('botf.js').read(),[lv,n,4,top]),flush=True)
finally: srv.kill()
