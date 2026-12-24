"""Plays the fishing mode: python3 haul.py bot (all levels, goes home after N catches) or no argument for pictures."""
import sys,subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8123','--directory','../site'],stdout=-3,stderr=-3);time.sleep(1)
exec(open('shot5base.py').read().split("    g=pg(1000,560)")[0].replace("with P() as p:","p=P().start()\nif 1:"))
BOT=open('both.js').read();W="!document.getElementById('go').disabled"
try:
    if 'bot' in sys.argv:
        g=pg(400,300);g.wait_for_function(W);print(g.evaluate("()=>JSON.stringify([__g.HL.spots.length,__g.POTS])"))
        for lv in('steady','storm','savage'):
            for n in(4,7,10): print(lv,'home after',n,g.evaluate(BOT,[lv,n,4]))
    elif 'unit' in sys.argv:
        g=pg(400,300);g.wait_for_function(W)
        print('spins, boosting into the waves',g.evaluate("""()=>{const G=__g,o={};for(const lv of['steady','storm','savage']){G.lv=lv;G.reset({t:70});let S=G.S;S.on=true;const k=G.key,m={};let jumps=0,was=0,t=0;S.th=1;for(let i=0;i<5000;i++){if(S.on===false)break;S.left=60;S.dmg=5;S.boost=1;S.rT=99;S.ev=99;S.x=-100+Math.sin(i*.001)*50;if(i%700==0)S.z=-100;S.h+=(0-S.h)*.05;k.b=1;k.u=1;const j=S.jump&&S.air>0;if(j&&!was){jumps++}was=j;k.r=j&&Math.abs(S.tw)<5.4?1:0;G.step(.02);const x=document.getElementById('msg').textContent;if(/pin!|sideways/.test(x)&&x!=S.lx){m[x.slice(0,14)]=(m[x.slice(0,14)]||0)+1}S.lx=x}for(const q in k)k[q]=0;o[lv]={jumps,...m}}return JSON.stringify(o)}"""))
        T="""([mode])=>{const G=__g;G.lv='steady';G.reset({t:70});const S=G.S,K=G.HL.K,k=G.key;S.on=true;S.time=20;S.hold=3;S.val=600;S.x=-150;S.z=-250;S.ev=99;S.rT=99;G.FL.forEach(f=>f.off=true);G.CT.forEach(c=>c.off=true);G.step(.02);Object.assign(K,{hold:2,val:500,cd:0,mad:mode=='ram'?-5:0});const m=[];
          if(mode=='ram'){S.h=1;K.x=S.x+Math.sin(1)*45;K.z=S.z-Math.cos(1)*45;K.h=K.go=2.6;K.v=6;S.v=26;S.th=1}else{S.h=0;S.v=4;S.th=.1;K.x=S.x-50;K.z=S.z;K.h=K.go=Math.PI/2;K.v=22}
          for(let i=0;i<220;i++){if(mode=='ram'){K.th=9;S.h=S.h+((Math.atan2(K.x-S.x,-(K.z-S.z))-S.h))*.1;S.th=1}else{K.th=9;K.go=Math.atan2(S.x-K.x,-(S.z-K.z));K.mad=5;S.th=.1}G.step(.02);const x=document.getElementById('msg').textContent;if(x&&!m.includes(x))m.push(x)}return JSON.stringify([m,S.hold,Math.round(S.val),K.hold,K.val])}"""
        print('you ram him',g.evaluate(T,['ram']));print('he rams you',g.evaluate(T,['him']))
        print('sink with fish',g.evaluate("()=>{const G=__g;G.reset({t:70});const S=G.S;S.on=true;S.hold=5;S.val=1500;S.kr=200;S.dmg=100;const b=document.getElementById('kr').textContent;G.step(.02);return [b,document.getElementById('kr').textContent,document.getElementById('ttl').textContent,document.getElementById('txt').textContent]}"))
    else:
        def look(g,n,js,k=4):
            g.evaluate("()=>{const G=__g,S=G.S,K=G.HL.K;S.left=48;S.dmg=22;S.ev=99;S.rT=99;"+js+";G.FL.forEach(f=>{if(Math.hypot(f.x-S.x,f.z-S.z)<140)f.off=true,f.g.visible=false})}")
            for _ in range(k): g.evaluate("()=>{for(let i=0;i<4;i++){__g.step(.02);}for(let i=0;i<4;i++)__g.draw(.1)}")
            time.sleep(.5);g.screenshot(path=n)
        P="S.x=-150;S.z=-250;S.h=S.ch=1.2;S.v=16;S.th=.6;S.time=25;"
        g=pg(1280,720);g.wait_for_function(W);g.evaluate("()=>{for(let i=0;i<6;i++)__g.draw(.2)}");g.screenshot(path='/tmp/h0.png');g.click('#go');g.evaluate("()=>{for(let i=0;i<10;i++)__g.draw(.4)}")
        look(g,'/tmp/h1.png',P+"S.hold=4;S.val=1240;K.on=true;K.x=S.x+22;K.z=S.z-30;K.h=K.go=1;K.v=16;K.hold=2;K.val=530;K.y=0;K.th=9")
        look(g,'/tmp/h2.png',P+"S.e={k:'raft',x:S.x+24,z:S.z-32,t:18};S.v=6;S.th=.2")
        look(g,'/tmp/h3.png',P+"S.e={k:'gold',x:S.x+22,z:S.z-28,t:15};S.v=6;S.th=.2;S.white=12",3)
        g=pg(390,780);g.wait_for_function(W);g.evaluate("()=>{for(let i=0;i<6;i++)__g.draw(.2)}");g.screenshot(path='/tmp/h4.png');g.click('#go');g.evaluate("()=>{for(let i=0;i<10;i++)__g.draw(.4)}")
        look(g,'/tmp/h5.png',P+"S.hold=6;S.val=1980;S.y+=5;S.vy=5;S.tw=2.2;S.jump=1;S.air=.4;K.on=false",1)
finally: srv.kill()
