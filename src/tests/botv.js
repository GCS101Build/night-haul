([lv,runs])=>{const G=__g,V=G.VN,o=[];G.lv=lv;const W=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
for(let r=0;r<runs;r++){G.reset({t:55});G.S.on=true;const S=G.S,k=G.key;let log={},T=0;
 while(S.on&&T<400){/*UNTIL*/let n=0,d=1e9;V.n.forEach((q,i)=>{const e=Math.hypot(q.x-S.x,q.z-S.z);if(e<d){d=e;n=i}});
  let a=n;const pts=[];for(let i=0;i<9;i++){let b=a;for(const[j]of V.n[a].e)if(V.rd[j]<V.rd[b])b=j;if(b==a)break;a=b;pts.push(a)}
  const D=Math.hypot(V.tg[0]-S.x,V.tg[1]-S.z),ah=pts[Math.min(pts.length-1,Math.abs(S.v)>12?1:0)];let tx=V.tg[0],tz=V.tg[1];if(ah!=null&&D>13){tx=V.n[ah].x;tz=V.n[ah].z}
  const e=W(Math.atan2(tx-S.x,-(tz-S.z))-S.h);let turn=Math.abs(e);if(pts[4]!=null){const p=V.n[pts[3]],q=V.n[pts[4]];turn=Math.max(turn,.8*Math.abs(W(Math.atan2(q.x-p.x,-(q.z-p.z))-S.h)))}
  let want=turn>.9?5:turn>.5?8:turn>.25?13:25;if(D<60)want=Math.min(want,Math.max(2,D*.42));
  k.l=e<-.07?1:0;k.r=e>.07?1:0;k.u=S.v<want?1:0;k.d=S.v>want+1.5?1:0;k.b=want>20&&S.boost>.3&&S.v>14?1:0;
  if(S.v<1&&k.u){S.stk=(S.stk||0)+1;if(S.stk>60){k.u=0;k.d=1;k.l=1-k.l;k.r=1-k.l;if(S.stk>120)S.stk=0}}
  G.step(1/60);T+=1/60;const m=document.getElementById('msg').textContent;if(m)log[m]=(log[m]||0)+1}
 for(const q in k)k[q]=0;o.push([S.cr,Math.round(S.time),Math.round(S.par),'left'+Math.round(S.left),'dmg'+Math.round(S.dmg),'lost'+S.lost,'near'+S.near,'beat'+S.beat,'stole'+S.stole,'ram'+S.ram,S.kr,Object.keys(log).map(m=>m.slice(0,26)).join('|')])}
return JSON.stringify(o).replace(/\],\[/g,'],\n[')}
