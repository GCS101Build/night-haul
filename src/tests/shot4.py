import sys
src=open('shot2.py').read().split("    g=pg(1000,560)")[0]
exec(src.replace("with P() as p:","p=P().start()\nif 1:"))
def shot(g,n,f,js=None,th=.6):
    if js:g.evaluate("()=>{const G=__g,S=G.S;S.hull=80;S.left=60;"+js+"}")
    print(n,g.evaluate(RUN,[f,th]));g.screenshot(path=n+'.png')
if 'bot' not in sys.argv:
    g=pg(1000,560);shot(g,'a0',60);g.click('#go');shot(g,'a1',200,None,1)
    shot(g,'a2',40,"S.x=230;S.z=-250;S.h=S.ch=1.2;S.v=8")
    shot(g,'a3',30,"const o=G.FL[6];S.x=o.x-o.f[0]*10+30;S.z=o.z+75;S.h=S.ch=-.3;S.v=12")
    shot(g,'a4',30,"const o=G.orcas[0];S.x=o.position.x+10;S.z=o.position.z+45;S.h=S.ch=-.2;S.v=8")
    g=pg(390,780);shot(g,'p0',40);g.click('#go');shot(g,'p1',120,None,1)
g=pg(400,300)
print('BOT',g.evaluate('''()=>{const G=__g,o=[],w2=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 for(const l of['steady','storm','savage'])for(const skill of[0,1])for(const t0 of[55,85,120,170]){G.lv=l;G.reset({t:t0});G.S.on=true;const S=G.S,k=G.key;let T=0;for(const q in k)k[q]=0;
  while(S.on&&T<400){const n=G.POTS.slice(0,8).map((p,i)=>[Math.hypot(p[0]-S.x,p[1]-S.z),i]).filter(a=>!S.got.includes(a[1])).sort((a,b)=>a[0]-b[0])[0];if(!n)break;
   let ta=Math.atan2(G.POTS[n[1]][0]-S.x,-(G.POTS[n[1]][1]-S.z)),bestA=ta;
   if(skill){let bc=1e9;for(let a=-1.6;a<=1.6;a+=.16){const h=ta+a;let c=Math.abs(a)*1.2+Math.abs(w2(h-S.h))*.3;for(let s=.5;s<4;s+=.5){const v=Math.max(S.v,6),x=S.x+Math.sin(h)*v*s,z=S.z-Math.cos(h)*v*s;if(Math.hypot(x-G.LH.x,z-G.LH.z)<37)c+=6/s;if(G.land(x,z)>-16)c+=5/s;
     for(const f of G.FL){if(f.off)continue;const dx=x-f.x-f.f[0]*f.v*s,dz=z-f.z-f.f[1]*f.v*s,al=dx*f.f[0]+dz*f.f[1],la=-dx*f.f[1]+dz*f.f[0];if(Math.abs(al)<f.L+7&&Math.abs(la)<f.B+7)c+=5/s}}if(c<bc){bc=c;bestA=h}}}
   const e=w2(bestA-S.h);k.l=e<-.08?1:0;k.r=e>.08?1:0;const want=n[0]<26?.12:n[0]<70?.4:1;k.u=S.th<want-.04?1:0;k.d=S.th>want+.04?1:0;k.b=skill&&n[0]>120&&Math.abs(e)<.3?1:0;G.step(1/60);T+=1/60}
  o.push([l,skill,t0,'T'+Math.round(T),S.got.length+'/8','hull'+Math.round(S.hull),'left'+Math.round(S.left),'nm'+S.near].join(' '))}
 return '\\n'+o.join('\\n')}'''))
