import sys,subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8123','--directory','../site'],stdout=-3,stderr=-3);time.sleep(1)
src=open('shot5base.py').read().split("    g=pg(1000,560)")[0];exec(src.replace("with P() as p:","p=P().start()\nif 1:"))
W="!document.getElementById('go').disabled"
BOT=open('botv.js').read()
def draws(g,n=3,dt=.02): g.evaluate(f"()=>{{for(let i=0;i<{n};i++)__g.draw({dt})}}");time.sleep(.6)
try:
    ph='phone' in sys.argv
    g=pg(390,780) if ph else pg(1280,720);g.wait_for_function(W);g.evaluate("()=>document.querySelector('[data-m=van]').click()");draws(g,4)
    if 'bot' in sys.argv:
        for lv in('steady','storm','savage'): print(lv,g.evaluate(BOT,[lv,3]))
    else:
        g.screenshot(path='v0.png');g.click('#go');print(g.evaluate("()=>{const S=__g.S,V=__g.VN;return JSON.stringify([S.x,S.z,S.y,S.left,V.cust.length,V.n.length,V.box.length,V.tr.length,V.tg])}"))
        n=1
        for sec in((3,9,17) if not ph else (6,)):
            print(g.evaluate(BOT.replace('/*UNTIL*/',f'if(S.time>{sec})break;').replace('G.reset({t:55});G.S.on=true;' if n>0 else '@@','G.S.on=true;'),['storm',1]))
            for _ in range(2): draws(g,8,.12)
            draws(g,1);g.screenshot(path=f'v{n}.png');n+=1
finally: srv.kill()
