import numpy as np,json
from scipy import ndimage as nd
rng=np.random.RandomState(5);sd=np.load('sd.npy');N=1024
def S(x,z): return nd.map_coordinates(sd,[(np.asarray(z)+480)/4+N/2,(np.asarray(x)-90)/4+N/2],order=1)
B=[[40,-190],[-180,-330],[-330,-560],[-640,-760],[-470,-960],[-190,-830],[130,-500],[260,-130]];LH=(170,70)
def snap(p):
    x,z=p
    for _ in range(80):
        if S([x],[z])[0]<-75: break
        gx=S([x+8],[z])[0]-S([x-8],[z])[0];gz=S([x],[z+8])[0]-S([x],[z-8])[0];l=np.hypot(gx,gz)+1e-6;x-=gx/l*4;z-=gz/l*4
    return [round(float(x)),round(float(z))]
B=[snap(p) for p in B];LH=tuple(snap(LH));print(B,LH)
print('buoys',[int(v) for v in S(*np.array(B).T)],'light',S([LH[0]],[LH[1]]))
L=dict(freighter=33,ferry=22,rescue=6.3,skiff=6.3,red=7.8,blue=7.8,white=7.8,yellow=7.8)
order=['rescue','ferry','red','freighter','skiff','white','blue','ferry','skiff','yellow','red','skiff','white','freighter','blue','skiff',
 'ferry','yellow','skiff','red','white','skiff','blue','ferry','freighter','skiff','yellow','red',
 'skiff','white','blue','skiff','ferry','yellow','skiff','red','freighter','skiff','white','blue']
sp=dict(freighter=9,ferry=13,rescue=12,skiff=21,red=10,blue=9,white=11,yellow=10)
A=np.linspace(0,2*np.pi,160,endpoint=False);T=np.arange(18,230,1.5);paths=[];out=[];BK={}
def P(b,t): return b[1]+b[3]*np.sin(b[6]+b[5]*t),b[2]+b[4]*np.cos(b[6]+b[5]*t+b[7])
nf=0
for i,k in enumerate(order):
    best=(1e9,None)
    for tr in range(420):
        e=0.
        if k=='ferry':
            A0,A1=((345,-440),(-190,0)) if order[:i].count('ferry')%2==0 else ((335,-500),(-1080,-890));f=rng.uniform(.80,.94)
            cx,cz=(A0[0]+A1[0])/2,(A0[1]+A1[1])/2;a=(A0[0]-A1[0])/2*f;bb=-(A0[1]-A1[1])/2*f*-1;e=-np.pi/2+rng.uniform(.06,.1)*rng.choice([-1,1])
        elif k=='freighter':
            A0,A1=(230,190),(-760,-1010);o=rng.uniform(-70,70);cx,cz=(A0[0]+A1[0])/2+o,(A0[1]+A1[1])/2-o;f=rng.uniform(.6,.95);a,bb=(A0[0]-A1[0])/2*f,(A0[1]-A1[1])/2*f;e=-np.pi/2+rng.uniform(.06,.14)*rng.choice([-1,1])
        else: a,bb=rng.uniform(60,330),rng.uniform(60,330);cx,cz=rng.uniform(-800,300),rng.uniform(-1000,150);e=rng.uniform(-1.3,0)
        if k=='rescue': cx,cz,a,bb,e=LH[0],LH[1],rng.uniform(75,130),rng.uniform(75,130),0.
        x,z=cx+a*np.sin(A),cz+bb*np.cos(A+e)
        if S(x,z).max()>-(L[k]*.5+9)-(14 if (x>40).any() and k!='ferry' else 0) or np.hypot(x-LH[0],z-LH[1]).min()<33+L[k]*.6: continue
        per=np.hypot(np.diff(x,append=x[0]),np.diff(z,append=z[0])).sum();w=sp[k]*rng.uniform(.85,1.2)*2*np.pi/per*rng.choice([-1,1])
        b=[k,cx,cz,a,bb,w,rng.uniform(0,6.28),float(e)];X,Z=P(b,T);c=0
        near=(T>=53)&(T<=64);c+=(np.hypot(X[near],Z[near])<55+L[k]).sum()*5
        for (X2,Z2,l2) in paths:
            q=np.hypot(X-X2,Z-Z2);m=(L[k]+l2)*.65+4;c+=np.clip((m-q)/m,0,1).sum()
        if c<best[0]: best=(c,b,X,Z)
        if c==0 and tr>8: break
    if best[1] is None: print('no route',k);best=(0,)+tuple(BK[k]) if k in BK else best
    if best[1] is None: continue
    c,b,X,Z=best;BK[k]=(b[:6]+[(b[6]+2.1)%6.28,b[7]],)+P(b[:6]+[(b[6]+2.1)%6.28,b[7]],T);paths.append((X,Z,L[k]));out.append([b[0]]+[round(float(v),1) for v in b[1:5]]+[round(float(b[5]),4),round(float(b[6]),2),round(b[7],3)])
    if c>0: print(i,k,round(c,2))
json.dump(dict(t=out,b=B,lh=LH),open('traffic5.json','w'))
