import numpy as np,ctypes,base64,json,math
from PIL import Image
from scipy import ndimage as nd
L=ctypes.CDLL('./erode.so');F=np.ctypeslib.ndpointer('f4');f=ctypes.c_float
rng=np.random.RandomState(11)
N=1024;CELL=4.0;CX,CZ=90,-480
def noise(n,fr,seed):
    r=np.random.RandomState(seed);g=r.rand(fr+3,fr+3);c=np.linspace(0,fr,n,endpoint=False)
    return nd.map_coordinates(g,np.meshgrid(c+1,c+1,indexing='ij'),order=3)
z,x=np.meshgrid(CZ+(np.arange(N)-N/2)*CELL,CX+(np.arange(N)-N/2)*CELL,indexing='ij')
def fbm(s,f0,o,g=.5): return sum(noise(N,f0*2**i,s+i)*g**i for i in range(o))/sum(g**i for i in range(o))
from PIL import ImageDraw
mk=Image.new('L',(N,N),0);dr=ImageDraw.Draw(mk)
for k,p in json.load(open('coast.json')): dr.polygon([((a-CX)/CELL+N/2,(b-CZ)/CELL+N/2) for a,b in p],fill=0 if k else 1)
mk=nd.gaussian_filter(np.array(mk).astype('f4'),1.6)>.5
d=(np.where(mk,nd.distance_transform_edt(mk),-nd.distance_transform_edt(~mk))*CELL+(fbm(5,60,4)-.5)*22).astype('f4')
d=nd.gaussian_filter(d,1.5)
# keep the traffic water clear
# ridged mountains with domain warp
wx,wz=(fbm(40,6,4)-.5)*260,(fbm(50,6,4)-.5)*260
def samp(a): return nd.map_coordinates(a,[np.arange(N)[:,None]+wz/CELL,np.arange(N)[None,:]+wx/CELL],order=1,mode='reflect')
r=0;a=1;w=1.;tot=0
for i,fr in enumerate((7,14,29,58,116)):
    n=samp(noise(N,fr,70+i));n=1-np.abs(2*np.clip(n,0,1)-1);n=n**1.6;r=r+n*a*w;w=np.clip(n*1.5,0,1);tot+=a;a*=.5
r/=tot
far=np.clip(d/620,0,1);rise=np.clip(d/330,0,1);rise=rise*rise*(3-2*rise)
north=np.clip((-z-900)/700,0,1)
PK=json.load(open('peaks.json'));VS=.7   # real summits; heights drawn at 0.7 game m per real m
wt=np.zeros((N,N));A=np.zeros((N,N));wn=(fbm(300,14,4)-.5)*110;wm=(fbm(310,14,4)-.5)*110
for n,H0,a,b in PK: q=1/(np.hypot(x-a,z-b)**2+150**2)**1.4;wt+=q;A+=q*H0*VS
A/=wt
crag=0;ca=1.;cw=1.;ct=0
for i,fr in enumerate((22,45,90,180,340)):
    q=samp(noise(N,fr,170+i));q=1-np.abs(2*np.clip(q,0,1)-1);q=q**1.9;crag=crag+q*ca*cw;cw=np.clip(q*1.7,.12,1);ct+=ca;ca*=.56
crag/=ct
h=np.where(d>0,2+d*.10+rise*A*np.clip(.13+.50*r+.42*crag,0,.88),np.maximum(d*.22,-16)-.5)
for k,(n,H0,a,b) in enumerate(PK):
    rs=np.random.RandomState(900+k);bend=(fbm(400+k%5,9,4)-.5)*150;qx,qz=x-a+wn*1.2+bend*np.clip(np.hypot(x-a,z-b)/260,0,1),z-b+wm*1.2-bend.T*np.clip(np.hypot(x-a,z-b)/260,0,1)
    R=190+H0*VS*.52;ds=np.hypot(qx,qz);top=np.zeros_like(h);m=3+rs.randint(0,2);a0=rs.rand()*6.28
    for q in range(m):   # aretes leaving the summit, each with its own fall and curve
        an=a0+q/m*6.283+rs.uniform(-.35,.35);ux,uz=math.cos(an),math.sin(an);al=qx*ux+qz*uz;ac=np.abs(-qx*uz+qz*ux);L_=R*rs.uniform(.75,1.35)
        along=np.where(al>0,np.clip(1-al/L_,0,1)**rs.uniform(.8,1.15),np.clip(1+al/(R*.42),0,1));top=np.maximum(top,H0*VS*(along-np.clip(ac/(R*.62),0,1)**1.2*(.42+.5*along)))
    top=np.clip(top,0,None)*(.80+.20*np.clip(1-ds/(R*.25),0,1)+.34*(crag-.32)*np.clip(ds/(R*.22),0,1));top=np.maximum(top,H0*VS*(1-np.sqrt(ds**2+14**2)/(R*.62)+14/(R*.62))*(ds<R*.5))*np.clip(d/140,0,1)**.8
    h=np.where(d>0,np.maximum(h,top+h*.10*(top>5)),h)
    if n=='Rotsethornet': rotset=np.where(ds<R*1.2,top,0)
lv=h/19+fbm(520,30,3)*3.2;stp=(np.floor(lv)+np.clip((lv%1)*1.9-.35,0,1)-lv)*19;h=np.where((d>90)&(h>45),h+stp*.34*np.clip((h-45)/60,0,1)*np.clip(fbm(530,26,3)*3-1,0,1),h)
# Volda sits on a gentle shelf on the east shore
vill=np.exp(-((z+430)/300)**4)*(x>0)
shelf=1.8+np.clip(d,0,260)*.13+np.clip(d-230,0,None)*.75+(fbm(90,20,3)-.5)*7*np.clip(d/60,0,1)
t=vill*np.clip(1-(d-190)/200,0,1);h=np.where(d>0,h*(1-t)+np.minimum(h,shelf)*t,h)
h=np.where(d>0,np.maximum(h,rotset),h)
t=t*np.clip(1-rotset/70,0,1)
h=h.astype('f4').copy(order='C');flow=np.zeros_like(h)
L.erode.argtypes=[F,F,ctypes.c_int,ctypes.c_int,f];L.thermal.argtypes=[F,ctypes.c_int,ctypes.c_int,f];L.light.argtypes=[F,F,F,ctypes.c_int,f,f,f,f]
keep=h.copy();L.erode(h,flow,N,230000,CELL);L.thermal(h,N,9,CELL*1.55)
h=np.where(t>.02,h*(1-t)+keep*t,h).astype('f4').copy()
sd=np.where(h>0,nd.distance_transform_edt(h>0),-nd.distance_transform_edt(h<=0))*CELL
print([(n,round(H0*VS),round(float(h[max(0,int((b-CZ)/CELL+N/2)-12):int((b-CZ)/CELL+N/2)+13,max(0,int((a-CX)/CELL+N/2)-12):int((a-CX)/CELL+N/2)+13].max()))) for n,H0,a,b in PK if abs(a-CX)<1980 and abs(b-CZ)<1980]);print('max',h.max(),'coast ok')
# --- village
hs=[];lamps=[]
def H(px,pz): return float(nd.map_coordinates(h,[[(pz-CZ)/CELL+N/2],[(px-CX)/CELL+N/2]],order=1)[0])
def S(px,pz): return float(nd.map_coordinates(sd,[[(pz-CZ)/CELL+N/2],[(px-CX)/CELL+N/2]],order=1)[0])
def shore(pz):
    px=60.
    while S(px,pz)<0 and px<1500: px+=2
    return px
Z=np.arange(-712,-138,4);SH=nd.gaussian_filter1d(np.array([shore(q) for q in Z],float),4)
def sh(q): return float(np.interp(q,Z,SH))
wob=lambda q,k: 5*math.sin(q*.021+k*2)+3*math.sin(q*.047+k)
RO=[30,82,136]
def rx(k,q): return sh(q)+RO[k]+wob(q,k)+(34*math.exp(-((q+430)/40)**2) if k==1 else 0)
road=[[(rx(k,q),float(q)) for q in np.arange(-700,-150,6)] for k in range(3)]
lanes=[[(sh(q0)+3,q0),(rx(0,q0+4),q0+4)]for q0 in(-612,-452,-300,-206)]+[[(rx(0,q0),q0),(rx(0,q0)+20,q0+16),(rx(1,q0+30)-14,q0+22),(rx(1,q0+30),q0+30)] for q0 in(-694,-640,-580,-520,-478,-385,-352,-300,-232)]+[[(rx(1,q0),q0),(rx(1,q0)+22,q0-12),(rx(2,q0-26),q0-26)] for q0 in(-655,-610,-560,-505,-440,-330,-236)]
drives=[];flat=lambda p: H(p[0],p[1])<33 and abs(H(p[0]+8,p[1])-H(p[0]-8,p[1]))<8
road=[[p for p in L_] for L_ in road];segs=[(a,b) for L_ in road for a,b in zip(L_,L_[1:]) if flat(a) and flat(b)];lanes=[L_ for L_ in lanes if all(flat(p) for p in L_)]
def near_lane(px,pz,m):
    for L_ in lanes:
        for (a,b),(c,e) in zip(L_,L_[1:]):
            vx,vz=c-a,e-b;u=min(1,max(0,((px-a)*vx+(pz-b)*vz)/(vx*vx+vz*vz+1e-6)))
            if math.hypot(px-a-u*vx,pz-b-u*vz)<m: return True
    return False
zz=-690.
while zz<-170:   # boathouses on the water
    g=(sh(zz+6)-sh(zz-6))/12;hs.append([round(shore(zz)-9,1),.4,round(zz,1),round(math.atan(g),2),2,int(rng.choice([0,1,2],p=[.62,.23,.15]))]);zz+=17*rng.uniform(.95,1.15)
for k in range(3):
    for side in(-1,1):
        zz=-692+rng.rand()*9
        while zz<-160:
            off=side*rng.uniform(13.5,16.5);px=rx(k,zz)+off;y=min(H(px+a,zz+b) for a in(-4,4) for b in(-4,4));cen=abs(zz+430)
            ok=(k>0 or side>0 or cen<230) and rng.rand()<.97-cen/900-k*.05 and not near_lane(px,zz,9.5) and not(abs(zz+430)<44 and 40<px-sh(zz)<118) and y<46 and H(px+7,zz)-H(px-7,zz)<8.5
            if ok:
                g=(rx(k,zz+6)-rx(k,zz-6))/12;ang=math.atan(g)+rng.uniform(-.04,.04)
                ty=int(rng.choice([0,1,3,4,5,6],p=[.24,.24,.03,.21,.17,.11])) if not(k==0 and cen<150) else int(rng.choice([0,3,5,6],p=[.25,.35,.25,.15]))
                col=int(rng.choice(7,p=[.13,.07,.03,.43,.15,.13,.06]))
                hs.append([round(px,1),round(y,2),round(zz,1),round(ang+(math.pi if side<0 and ty!=3 and rng.rand()<.35 else 0),2),ty,col]);drives.append(((px-side*4,zz+3.5),(px-off,zz+4.5)))
                zz+=rng.uniform(16.5,21) if ty!=3 else 25
            else: zz+=7
for k in range(3):
    for q in np.arange(-690,-160,29): lamps.append((rx(k,q)-4.2,q)) if flat((rx(k,q),q)) else None
for q in np.arange(-680,-180,30): lamps.append((shore(q)+3,q))
ch=(shore(-430)+72,-430);chy=H(*ch);print(len(hs),'houses',len(lamps),'lamps','church',ch,chy)
lamps=[l for l in lamps if H(*l)<38];hs=[q for q in hs if q[1]<48]
lampmap=np.zeros((N,N),'f4')
for px,pz in lamps:
    j,i=(px-CX)/CELL+N/2,(pz-CZ)/CELL+N/2;a,b=int(i),int(j);Y,X=np.mgrid[a-9:a+10,b-9:b+10];lampmap[a-9:a+10,b-9:b+10]+=1/(1+((Y-i)**2+(X-j)**2)*.55)**1.5
import cv2
MX,MZ=0,-912;tw=np.zeros((1024,1024,3),'u1')
P_=lambda L_: [np.round((np.array(L_)-[MX,MZ])*16).astype('i4').reshape(-1,1,2)]
chn=[np.zeros((1024,1024),'u1') for _ in range(3)]
for a,b in drives: cv2.polylines(chn[1],P_([a,b]),False,215,3,cv2.LINE_AA,4)
for L_ in segs: cv2.polylines(chn[0],P_(L_),False,255,6,cv2.LINE_AA,4)
for L_ in lanes: cv2.polylines(chn[0],P_(L_),False,255,5,cv2.LINE_AA,4)
lm=np.zeros((1024,1024),'f4');Y,X=np.mgrid[-30:31,-30:31]
for px,pz in lamps:
    a,b=int(pz-MZ),int(px-MX)
    if 31<a<992 and 31<b<992: lm[a-30:a+31,b-30:b+31]+=np.clip(1/(1+(Y**2+X**2)*.028)**1.6-.012,0,1)
chn[2]=np.clip(lm*255,0,255).astype('u1');Image.fromarray(np.stack(chn,-1)).save('site/town.jpg',quality=90,subsampling=0)
# --- bake at 2048
M=2048;h2=nd.zoom(h,2,order=3).astype('f4').copy();c2=CELL/2
h2+=((nd.zoom(noise(1024,340,7),2,order=1)-.5)*3.6*np.clip(nd.zoom(crag,2,order=1)*3-.3,0,1)*(nd.zoom(d,2,order=1)>60)*(1-nd.zoom(t,2,order=1))).astype('f4')
gz,gx=np.gradient(h2,c2);nl=np.sqrt(gx**2+gz**2+1);nx,ny,nz=-gx/nl,1/nl,-gz/nl
ao=np.zeros_like(h2);sun=np.zeros_like(h2);l=np.array([-.8,.40,.38]);l/=np.linalg.norm(l);L.light(h2,ao,sun,M,c2,*l)
curv=nd.gaussian_filter(h2,5)-h2
fl=nd.zoom(np.log1p(flow),2,order=1);fl/=np.percentile(fl,99.7);fl=np.clip(fl,0,1)
n5=nd.zoom(fbm(130,30,5,.6),2,order=1)
sn=np.clip((h2-62-(n5-.5)*95)/50,0,1)*np.clip((ny-.50+np.clip(curv*.10,-.14,.22)+(n5-.5)*.35)/.16,0,1)
sn=np.maximum(sn,np.clip((h2-45)/40,0,1)*np.clip((fl-.42)*3.2,0,1)*np.clip((ny-.4)/.15,0,1)*.9)
im=lambda *c:Image.fromarray(np.clip(np.stack(c,-1)*255,0,255).astype('u1'))
im(nx*.5+.5,nz*.5+.5,nd.zoom(np.clip(lampmap,0,1),2,order=1)).save('site/tnorm.jpg',quality=88,subsampling=0)
im(np.clip(ao,0,1)**1.3,sun,sn).save('site/tlight.jpg',quality=85,subsampling=0)
# --- trees
tr=[];g2=ny[::2,::2];dens=fbm(200,40,4);spec=fbm(210,55,3);RMX=np.array([rx(1,q) for q in range(-712,-138)])
I=rng.randint(4,N-4,1500000);J=rng.randint(4,N-4,1500000);hh=h[I,J]
k=(hh>3)&(hh<118)&(g2[I,J]>.44)&(sd[I,J]<460)&(dens[I,J]>.44+hh*.0011+np.clip(.62-g2[I,J],0,1)*.5);I,J,hh=I[k],J[k],hh[k]
inv=(t[I,J]>.05)&(hh<30)&(g2[I,J]>.86);keepk=np.where(inv&(sd[I,J]<172),rng.rand(len(I))<.10,rng.rand(len(I))<.62);I,J,hh=I[keepk],J[keepk],hh[keepk]
HP=[(q[0],q[2]) for q in hs];hx=np.array(HP)
for i,j,y in zip(I,J,hh):
    px,pz=CX+(j-N/2+rng.rand())*CELL,CZ+(i-N/2+rng.rand())*CELL
    if t[i,j]>.05 and sd[i,j]<190 and y<30 and g2[i,j]>.86:
        if np.hypot(hx[:,0]-px,hx[:,1]-pz).min()<8.5 or near_lane(px,pz,5) or any(abs(px-rx(q,pz))<6 and flat((px,pz)) for q in range(3)) or sd[i,j]<16: continue
        v=3 if rng.rand()<.6 else 0;w=rng.uniform(5,8.5)
    else:
        q=spec[i,j]+rng.uniform(-.09,.09);v=(3 if q<.40 or y>92 else 2 if q>.63 else (1 if y>52+rng.uniform(-18,18) else 0));w=rng.uniform(8,14.5)*(1-.32*min(1,y/118))*(.72 if v==3 else .88 if v==2 else 1)
    tr.append((px,H(px,pz)-.5,pz,w,v/100))
    if len(tr)>=27000: break
print(len(tr),'trees')
b64=lambda a:base64.b64encode(a.tobytes()).decode()
hq=h[::2,::2]
json_h=dict(houses=hs,lamps=[[round(a,1),round(H(a,b),2),round(b,1)] for a,b in lamps],church=[round(ch[0],1),round(chy,2),ch[1]])
runs=[]
for L_ in road:
    cur=[]
    for a,b in zip(L_,L_[1:]):
        if flat(a) and flat(b): cur=cur or [a];cur.append(b)
        else:
            if len(cur)>5: runs.append(cur)
            cur=[]
    if len(cur)>5: runs.append(cur)
json_h['roads']=[[[round(float(p[0]),1),round(float(p[1]),1)] for p in L_] for L_ in runs+lanes];json_h['nmain']=len(runs);print('ROADS',len(runs),len(lanes),[len(q) for q in runs])
open('site/terrain.js','w').write('// Volda fjord: eroded heightfield (int16 /40, 512x512, 8 m), shore distance (int8 *4 m, 512x512), trees, village layout\nwindow.LAND={n:512,cell:8,x0:%f,z0:%f,h:"%s",sd:"%s",trees:"%s",village:%s};\n'%(CX-N/2*CELL,CZ-N/2*CELL,b64(np.round(hq*40).astype('<i2')),b64(np.clip(np.round(sd[::2,::2]/4),-127,127).astype('i1')),b64(np.round(np.array(tr)*np.array([10,40,10,100,100])).astype('<i2')),json.dumps(json_h,separators=(',',':'),default=float)))
np.save('sd.npy',sd.astype('f4'))
# preview
col=np.stack([.09+.5*sn,.1+.52*sn,.11+.55*sn],-1);sh=np.clip(nx*l[0]+ny*l[1]+nz*l[2],0,1)*sun*1.5+.35*ao
im2=np.clip(col*sh[...,None]*1.9,0,1);im2[h2<0]=(.05,.15,.2);Image.fromarray((im2**.6*255).astype('u1')).resize((1000,1000)).save('terr.png');print('shore',[(q,round(shore(q))) for q in range(-720,-130,60)])
