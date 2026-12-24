import sys,subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8123','--directory','../site'],stdout=-3,stderr=-3);time.sleep(1)
src=open('shot5base.py').read().split("    g=pg(1000,560)")[0];exec(src.replace("with P() as p:","p=P().start()\nif 1:").replace("G.S.th=th}","G.S.th=th;G.S.left=60}"))
try:
    def shot(g,n,f,js=None,th=.6,after=''):
        if js:g.evaluate("()=>{const G=__g,S=G.S;S.dmg=10;S.left=60;"+js+"}")
        print(n,g.evaluate(RUN.replace("const gl=",after+";const gl=").replace("S.hull","S.dmg"),[f,th]));g.screenshot(path=n+'.png')
    if 'bot' not in sys.argv:
        g=pg(1000,560);time.sleep(3);shot(g,'a0',60);g.click('#go');shot(g,'a1',150,None,1)
        shot(g,'a2',30,"S.x=130;S.z=-400;S.h=S.ch=1.6;S.v=8")
        shot(g,'a3',20,"S.x=-60;S.z=-300;S.h=S.ch=-.2;S.v=20",1,"G.impact(1.4);for(let i=0;i<9;i++)G.step(.03);G.draw(.27);")
        shot(g,'a4',20,"S.x=60;S.z=-60;S.h=S.ch=0;S.v=18;S.rT=0",.8,"for(let i=0;i<500&&G.RG.f<G.S.z-46;i++){G.S.left=60;G.step(.02)}for(let i=0;i<5;i++)G.draw(.05);")
        g=pg(390,780);time.sleep(2);g.click('#go');shot(g,'p1',100,None,1)
    g=pg(400,300);bot=open('shot4.py').read().split("print('BOT',")[1]
    exec("print('BOT',"+bot.replace("S.hull","S.dmg").replace("'hull'","'dmg'").replace("[55,85,120,170]","[55,120]").replace("1/60","1/50").replace("n[0]<26?.12:n[0]<70?.4:1","n[0]<30?.12:n[0]<120?.28:skill?.8:1").replace("for(const f of G.FL){","for(const k2 of G.CT)if(!k2.off&&k2.sink<=0&&Math.hypot(x-k2.x,z-k2.z)<10)c1();{const F=G.FARM,qx=x-F.x,qz=z-F.z;if(Math.hypot(qx,qz)<25||(-(qx*F.dx+qz*F.dz)>10&&-(qx*F.dx+qz*F.dz)<44&&Math.abs(-qx*F.dz+qz*F.dx)<11))c1()}for(const f of G.FL){").replace("c1()","c+=5/s"))
finally: srv.kill()
