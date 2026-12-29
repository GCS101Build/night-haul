"""Houses, church, lighthouse, elk and other fixed things. The vehicles are in vehicles.py."""
exec(open('fleet_v3.py').read())
MORE='''
def railrun(pts,h=.8,r=.02,mat=WHITE,rows=(.42,.8)):
    prev=None
    for p in pts:
        p=V(p);tube(p,p+V((0,0,h)),r,mat,5)
        if prev:
            for k in rows: tube(prev+V((0,0,k)),p+V((0,0,k)),r*.85,mat,5)
        prev=p
'''
ids="CLAD,SLATE,TRIMW,STONE,SKIN,GREY,SNOW=12,13,14,15,16,17,18\nICE=35\n"+"""
def icicles(x,y0,y1,z,seed):
    q=random.Random(seed);y=y0
    while y<y1:
        c=.5+.5*math.sin(y*1.9+seed*3.1);h=.05+(.06+.62*c**3)*q.random();r=.012+h*.055;tube((x,y,z+.03),(x+q.uniform(-.01,.01),y,z-h),r,ICE,4,.002);y+=.07+.22*q.random()
"""
def HOUSE(w,l,h1,rise,porch=0,dorm=0,rows=1,cols=3,piles=0,base=.7):
    return f'''
AOD=3.5;SC=1000
W,L,H,R={w},{l},{h1},{rise}
b={base}
if {piles}:
    for x in(-W/2+.3,0,W/2-.3):
        for i in range(4): tube((x,-L/2+.4+i*(L-.8)/3,-4),(x,-L/2+.4+i*(L-.8)/3,b),.16,RUST,7)
    box((-W/2-1.4,0,b-.1),(3.0,L+2,.2),DECK,.02)
    for i in range(5): tube((-W/2-2.7,-L/2-.6+i*(L+1.2)/4,-4),(-W/2-2.7,-L/2-.6+i*(L+1.2)/4,b+.75),.12,RUST,7)
    railrun([(-W/2-2.8,-L/2-.6+i*(L+1.2)/6,b) for i in range(7)],.95,.035,TRIMW,(.5,.95))
else: box((0,0,b/2-1.6),(W+.1,L+.1,b+3.2),STONE,.03)
z=b+H
add([(-W/2,-L/2,b),(W/2,-L/2,b),(W/2,L/2,b),(-W/2,L/2,b),(-W/2,-L/2,z),(W/2,-L/2,z),(W/2,L/2,z),(-W/2,L/2,z),(0,-L/2,z+R),(0,L/2,z+R)],[[0,1,5,8,4],[2,3,7,9,6],[1,2,6,5],[3,0,4,7]],CLAD)
o=.45;sl=R/(W/2);t=.16
for s in(1,-1):
    add([(0,-L/2-o,z+R+.06),(0,L/2+o,z+R+.06),(s*(W/2+o),L/2+o,z-o*sl+.06),(s*(W/2+o),-L/2-o,z-o*sl+.06),(0,-L/2-o,z+R+.06+t),(0,L/2+o,z+R+.06+t),(s*(W/2+o),L/2+o,z-o*sl+.06+t),(s*(W/2+o),-L/2-o,z-o*sl+.06+t)],[[4,5,6,7][::-s],[0,1,2,3][::s]],SLATE)
    for e in(1,-1): 
        p=V((0,e*(L/2+o),z+R+.1));q=V((s*(W/2+o),e*(L/2+o),z-o*sl+.1));tube(p,q,.13,TRIMW,4)
    tube((s*(W/2+o),-L/2-o,z-o*sl+.08),(s*(W/2+o),L/2+o,z-o*sl+.08),.09,TRIMW,5);tube((s*(W/2+o+.10),-L/2-o,z-o*sl+.05),(s*(W/2+o+.10),L/2+o,z-o*sl+.05),.075,GREY,7);icicles(s*(W/2+o+.12),-L/2-o+.1,L/2+o-.1,z-o*sl-.01,s*5+int(L))
    for e in(1,-1): tube((s*(W/2+.07),e*(L/2-.2),z-.2),(s*(W/2+.07),e*(L/2-.2),b),.045,GREY,5)
    for e in(1,-1): box((s*W/2,e*L/2,b+H/2),(.2,.2,H),TRIMW,.02)
def wn(c,ax,sg,w=1.0,h=1.25):
    x,y,zz=c;R_=(M.Rotation(sg*math.pi/2,4,'Y') if ax=='x' else M.Rotation(-sg*math.pi/2,4,'X'))
    dim=(h,w) if ax=='x' else (w,h);q=lambda a,b,n:V(c)+R_@V((a,b,n))
    box(q(0,0,.0),(dim[0],dim[1],.06),GLASS,0,R_)
    for a_,b_,d1,d2 in((dim[0]/2,0,.13,dim[1]+.26),(-dim[0]/2,0,.13,dim[1]+.26),(0,dim[1]/2,dim[0],.13),(0,-dim[1]/2,dim[0],.13),(0,0,.05,dim[1]),(0,0,dim[0],.05)): box(q(a_,b_,.05),(d1,d2,.08),TRIMW,0,R_)
fl=[b+1.45+i*2.6 for i in range({rows})]
for zz in fl:
    for i in range({cols}):
        y=-L/2+L*(i+.5)/{cols}
        for s in(1,-1): 
            if not({porch} and s<0 and zz==fl[0] and i=={cols}//2): wn((s*W/2,y,zz),'x',s)
    for x in(-W*.24,W*.24):
        for s in(1,-1): wn((x,s*L/2,zz),'y',s)
if R>2:
    for s in(1,-1): wn((0,s*L/2,z+R*.32),'y',s,.9,1.1)
if {porch}:
    box((-W/2-.05,0,b+1.05),(.12,1.05,2.1),RUST,.02);box((-W/2-.9,0,b-.1),(1.8,2.4,.2),STONE,.02);box((-W/2-1.0,0,b+2.5),(2.0,2.6,.14),SLATE,.02)
    for s in(1,-1): tube((-W/2-1.75,s*1.1,b),(-W/2-1.75,s*1.1,b+2.5),.07,TRIMW,6)
    ball((-W/2-.35,.8,b+2.15),.13,LAMP)
if {dorm}:
    for y in((-L*.22,L*.22) if L>10 else (0,)):
        zz=z+R*.36;x0=-W/2*.62;box((x0,y,zz),(2.2,1.9,1.7),CLAD,0);wn((x0-1.1,y,zz+.05),'x',-1,1.0,1.0)
        for s in(1,-1): add([(x0-1.35,y,zz+1.55),(x0+2.2,y,zz+1.55),(x0+2.2,y+s*1.25,zz+.75),(x0-1.35,y+s*1.25,zz+.75)],[[0,1,2,3][::s]],SLATE)
        add([(x0-1.1,y-.95,zz+.85),(x0-1.1,y+.95,zz+.85),(x0-1.1,y,zz+1.5)],[[0,1,2]],CLAD)
if not {piles}: box((W*.14,L*.22,z+R+.3),(.75,.75,1.7),STONE,.03);box((W*.14,L*.22,z+R+1.2),(.9,.9,.14),STONE,.02)
'''
VILLA=r"""
AOD=3.2;SC=1000
random.seed(SEED)
def xf(n0,m):
    for i in range(n0,len(parts)): v,ff,a,s=parts[i];parts[i]=([m@p for p in v],ff,a,s)
def wn(c,ax,sg,w=1.0,h=1.25,bars=1):
    R_=(M.Rotation(sg*math.pi/2,4,'Y') if ax=='x' else M.Rotation(-sg*math.pi/2,4,'X'));D=(lambda a,b,z:(b,a,z)) if ax=='x' else (lambda a,b,z:(a,b,z))
    q=lambda a,b,n:V(c)+R_@V(D(a,b,n))
    box(q(0,0,.0),D(w,h,.05),GLASS,0,R_)
    L=[(w/2+.05,0,.12,h+.2),(-w/2-.05,0,.12,h+.2),(0,h/2+.06,w+.34,.14),(0,-h/2-.06,w+.34,.12)]+([(0,0,.05,h),(0,h*.18,w,.05)] if bars==1 else [(0,0,.05,h)] if bars==2 else [])
    if LOW: L=L[:4]
    for a,b,d1,d2 in L: box(q(a,b,.05),D(d1,d2,.09),TRIMW,0,R_)
    if LOW: return
    box(q(0,-h/2-.12,.10),D(w+.4,.05,.2),TRIMW,0,R_);box(q(0,-h/2-.075,.11),D(w+.3,.045,.15),SNOW,.015,R_)
def roof(L,z,W,R,o=.5,oe=.45,snow=1,cut=None):
    sl=R/(W/2);x1=W/2+o;t=.13;lx=math.hypot(1,sl)
    for s in(1,-1):
        P=[(0,-L/2-oe,z+R+.05),(0,L/2+oe,z+R+.05),(s*x1,L/2+oe,z-o*sl+.05),(s*x1,-L/2-oe,z-o*sl+.05)]
        add(P+[(a,b,c+t*lx) for a,b,c in P],[[4,5,6,7][::-s],[0,1,2,3][::s]],SLATE)
        for e in(1,-1):
            a=V((0,e*(L/2+oe),z+R+.02));b=V((s*x1,e*(L/2+oe),z-o*sl+.02));d=b-a;ang=math.atan2(d.z,d.x);box((a+b)/2,(d.length,.05,.24),TRIMW,0,M.Rotation(-ang,4,'Y'))
        if LOW: pass
        else: icicles(s*(x1+.07),-L/2-oe+.1,L/2+oe-.1,z-o*sl-.02,SEED+s*7+L);tube((s*(x1+.05),-L/2-oe,z-o*sl+.04),(s*(x1+.05),L/2+oe,z-o*sl+.04),.075,GREY,7)
        for e in(1,-1) if not LOW else (): tube((s*(W/2+.07),e*(L/2-.12),z-.25),(s*(W/2+.07),e*(L/2-.12),.4),.045,GREY,5)
        if snow:   # a thick, uneven blanket that has slid back from the eaves
            nx_,ny_=(3,5) if LOW else (9,18);vs=[];edge=[random.uniform(.80,.97) for _ in range(ny_+1)]
            for k in(0,1):
                for i in range(nx_+1):
                    for j in range(ny_+1):
                        u=i/nx_*edge[j];y=(-.5+j/ny_)*(L+2*oe-.16);x=s*u*x1;th=(.21+.06*noise.noise(V((x*.7,y*.7,SEED))))*min(1,(1-i/nx_)*5+.02)*min(1,min(j,ny_-j)*1.2+.10);vs.append((x,y,z+R-abs(x)*sl+.05+t*lx+(th if k else -.02)))
            m=(nx_+1)*(ny_+1);q=lambda k,i,j:k*m+i*(ny_+1)+j
            add(vs,[[q(1,i,j),q(1,i+1,j),q(1,i+1,j+1),q(1,i,j+1)][::s] for i in range(nx_) for j in range(ny_)]+[[q(1,nx_,j),q(0,nx_,j),q(0,nx_,j+1),q(1,nx_,j+1)][::s] for j in range(ny_)],SNOW,True)
    box((0,0,z+R+.05+t),(.26,L+2*oe,.09),SLATE,.02)
def block(L,b,H,W,R,snow=1,found=1):
    z=b+H;add([(-W/2,-L/2,b),(W/2,-L/2,b),(W/2,L/2,b),(-W/2,L/2,b),(-W/2,-L/2,z),(W/2,-L/2,z),(W/2,L/2,z),(-W/2,L/2,z),(0,-L/2,z+R),(0,L/2,z+R)],[[0,1,5,8,4],[2,3,7,9,6],[1,2,6,5],[3,0,4,7]],CLAD)
    if found: box((0,0,b/2-2.2),(W-.12,L-.12,b+4.4),STONE,0);box((0,0,b+.06),(W+.08,L+.08,.14),TRIMW,0)
    for s in(1,-1):
        for e in(1,-1): box((s*W/2,e*L/2,b+H/2),(.19,.19,H),TRIMW,0)
    roof(L,z,W,R,snow=snow)
def chimney(x,y,z,h=1.5):
    box((x,y,z),(.7,.7,h),BRICK,.02);box((x,y,z+h/2),(.88,.88,.12),GREY,.02);box((x,y,z+h/2+.13),(.84,.84,.16),SNOW,.05)
def door(x,y,b,w=1.0,sg=-1):
    box((x,y,b+1.08),(.10,w,2.12),DOORC,.02);box((x+sg*.05,y,b+1.62),(.05,w*.5,.6),GLASS,0)
    for s in(1,-1): box((x+sg*.03,y+s*(w/2+.08),b+1.1),(.12,.13,2.3),TRIMW,0)
    box((x+sg*.03,y,b+2.24),(.12,w+.34,.14),TRIMW,0);tube((x+sg*.12,y+w*.75,b+1.9),(x+sg*.22,y+w*.75,b+1.9),.05,METAL,6);ball((x+sg*.22,y+w*.75,b+1.86),.10,LAMP)
def steps(x,y,b,w=1.5):
    if LOW: return
    for i in range(int(b/.19)): box((x-.3-i*.28,y,b-.1-i*.19-.6),(.3,w,1.2),STONE,0)
def veranda(x,y0,y1,b,d=2.1,cover=0,h=2.5):
    box((x-d/2,(y0+y1)/2,b-.09),(d,y1-y0,.16),DECK,0);n=max(2,int((y1-y0)/1.9))
    for i in range(n+1):
        y=y0+(y1-y0)*i/n;box((x-d+.07,y,b/2-1.1),(.13,.13,b+2.2),TRIMW,0);box((x-d+.07,y,b+(h/2 if cover else .5)),(.12,.12,h if cover else 1.0),TRIMW,0)
    for zz in(.98,.14): box((x-d+.07,(y0+y1)/2,b+zz),(.07,y1-y0,.07),TRIMW,0)
    m=0 if LOW else int((y1-y0)/.17)
    for i in range(m): box((x-d+.07,y0+(i+.5)*(y1-y0)/m,b+.55),(.03,.045,.82),TRIMW,0)
    for y in(y0,y1): box((x-d/2,y,b+.98),(d,.07,.07),TRIMW,0);[box((x-d*(i+.5)/11,y,b+.55),(.045,.03,.82),TRIMW,0) for i in range(0 if LOW else 11)]
    if cover:
        add([(x,y0-.25,b+h+.55),(x,y1+.25,b+h+.55),(x-d-.3,y1+.25,b+h),(x-d-.3,y0-.25,b+h),(x,y0-.25,b+h+.7),(x,y1+.25,b+h+.7),(x-d-.3,y1+.25,b+h+.15),(x-d-.3,y0-.25,b+h+.15)],[[0,1,2,3],[7,6,5,4],[3,2,6,7],[0,3,7,4],[2,1,5,6]],SLATE)
        add([(x,y0-.2,b+h+.88),(x,y1+.2,b+h+.88),(x-d-.15,y1+.2,b+h+.36),(x-d-.15,y0-.2,b+h+.36),(x-d-.25,y1+.2,b+h+.17),(x-d-.25,y0-.2,b+h+.17)],[[3,2,1,0],[5,4,2,3]],SNOW,True)
from mathutils import noise
BRICK,DOORC=RUST,ORANGE
"""
def H5(k,low=0):
    V0=f"SEED={k+3}\nLOW={low}\n"+VILLA
    if k==0: # two storeys, covered veranda, cross gable towards the fjord
        return V0+"""
b=.95;W,L,H,R=7.4,10.2,5.2,3.5
block(L,b,H,W,R)
n0=len(parts);block(5.2,b,H,4.2,2.3);xf(n0,M.Translation((-2.1,1.6,0))@M.Rotation(math.pi/2,4,'Z'))
for z in(b+1.5,b+4.1):
    for y in(-3.7,-1.6): wn((-W/2,y,z),'x',-1,1.0,1.35)
    for y in(.75,2.45): wn((-4.7,y,z),'x',-1,1.0,1.4)
    for y in(-3.6,-1.2,1.2,3.6): wn((W/2,y,z),'x',1,.95,1.25)
    for x in(-1.8,1.8):
        for s in(1,-1): wn((x,s*L/2,z),'y',s,1.0,1.3)
for s in(1,-1): wn((0,s*L/2,b+H+1.2),'y',s,.9,1.1)
wn((-4.7,1.6,b+H+.75),'x',-1,.8,.9)
veranda(-W/2,-5.0,-.55,b,2.0,1);door(-W/2-.04,-.95 if 0 else -2.65,b);steps(-W/2-2.0,-2.65,b);chimney(.7,-2.2,b+H+R+.1)
"""
    if k==1: # storey and a half, steep roof, dormers, balcony
        return V0+"""
b=.8;W,L,H,R=8.0,11.4,2.9,4.4
block(L,b,H,W,R)
for y in(-4.2,-2.0,2.6,4.5): wn((-W/2,y,b+1.5),'x',-1,1.15,1.35)
for y in(-4.2,-1.5,1.5,4.2): wn((W/2,y,b+1.5),'x',1,1.0,1.2)
for s in(1,-1):
    for x in(-2.3,2.3): wn((x,s*L/2,b+1.5),'y',s,1.2,1.3)
    for x in(-.9,.9): wn((x,s*L/2,b+H+1.35),'y',s,1.0,1.35)
for y in(-3.1,3.1):
    n0=len(parts);block(3.2,b+H+.35,1.75,2.3,1.15,1,0);xf(n0,M.Translation((-2.25,y,0))@M.Rotation(math.pi/2,4,'Z'));wn((-3.85,y,b+H+1.35),'x',-1,1.25,1.2)
door(-W/2-.04,.35,b);veranda(-W/2,-1.0,1.8,b,1.7,1,2.4);steps(-W/2-1.7,.35,b);chimney(1.0,1.0,b+H+R-.2,1.9)
"""
    if k==4: # long, low house with big panes, deck and a garage
        return V0+"""
b=1.5;W,L,H,R=8.4,13.2,2.8,2.1
block(L,b,H,W,R)
for y,w in((-4.9,1.5),(-1.4,2.6),(1.8,2.6),(5.0,1.4)): wn((-W/2,y,b+1.5),'x',-1,w,1.5,2)
for y in(-4.5,-1.5,1.5,4.5): wn((W/2,y,b+1.6),'x',1,1.1,1.0,2)
for s in(1,-1):
    for x in(-2.4,1.8): wn((x,s*L/2,b+1.5),'y',s,1.5,1.2,2)
for y in(-4.4,-2.2): wn((-W/2+.06,y,.62),'x',-1,1.1,.6,2)
veranda(-W/2,-3.2,3.6,b,2.8);chimney(1.2,-1.0,b+H+R+.2,1.4)
n0=len(parts);block(6.2,.3,2.7,4.4,1.5);xf(n0,M.Translation((.4,L/2+2.7,0)));box((-1.85,L/2+2.7,1.5),(.1,2.9,2.3),TRIMW,.02)
for i in range(4): box((-1.91,L/2+2.7,.65+i*.56),(.04,2.8,.04),GREY,0)
"""
    if k==5: # tall white villa with a hipped look: three bays, ornate porch
        return V0+"""
b=1.0;W,L,H,R=8.6,11.0,5.8,3.4
block(L,b,H,W,R)
n0=len(parts);block(2.6,b,H+.4,4.6,2.6);xf(n0,M.Translation((-3.7,0,0))@M.Rotation(math.pi/2,4,'Z'))
for z in(b+1.65,b+4.5):
    for y in(-4.3,-2.9,2.9,4.3) if z<b+3 else (-3.6,3.6): wn((-W/2,y,z),'x',-1,.95,1.6)
    for y in(-4,-1.4,1.4,4): wn((W/2,y,z),'x',1,1.0,1.4)
    for x in(-2.6,0,2.6):
        for s in(1,-1): wn((x,s*L/2,z),'y',s,1.0,1.5)
for y in(-1.0,1.0): wn((-5.0,y,b+4.6),'x',-1,1.0,1.7)
wn((-5.0,0,b+H+1.35),'x',-1,1.0,1.2);door(-5.04,0,b,1.2);veranda(-5.0,-1.9,1.9,b,1.9,1,2.7);steps(-6.9,0,b,1.8)
for y in(-2.8,2.8): chimney(.5,y,b+H+R+.2,1.7)
for s in(1,-1):
    for x in(-.8,.8): wn((x,s*L/2,b+H+1.25),'y',s,.8,1.2)
"""
    if k==6: # small old house with an annexe and a woodshed
        return V0+"""
b=.55;W,L,H,R=6.2,8.0,3.1,3.3
block(L,b,H,W,R)
for y in(-2.6,2.6): wn((-W/2,y,b+1.5),'x',-1,1.0,1.25);wn((W/2,y,b+1.5),'x',1,1.0,1.2)
for s in(1,-1):
    for x in(-1.6,1.6): wn((x,s*L/2,b+1.5),'y',s,.95,1.2)
    wn((0,s*L/2,b+H+1.2),'y',s,.95,1.2)
door(-W/2-.04,0,b);n0=len(parts);block(1.9,b,2.4,2.2,.9);xf(n0,M.Translation((-W/2-.8,0,0))@M.Rotation(math.pi/2,4,'Z')) if 0 else None
veranda(-W/2,-1.2,1.2,b,1.4,1,2.35);chimney(.3,.6,b+H+R+.2,1.4)
n0=len(parts);block(4.2,.2,2.1,3.0,1.0);xf(n0,M.Translation((1.2,L/2+3.2,0)))
"""
CHURCH='''
AOD=5;SC=500
exec(HS)
def gab(cx,cy,W,L,b,H,R,ov=.5,ax=0):
    n0=len(parts)
    z=b+H
    add([(-W/2,-L/2,b-3),(W/2,-L/2,b-3),(W/2,L/2,b-3),(-W/2,L/2,b-3),(-W/2,-L/2,z),(W/2,-L/2,z),(W/2,L/2,z),(-W/2,L/2,z),(0,-L/2,z+R),(0,L/2,z+R)],[[0,1,5,8,4],[2,3,7,9,6],[1,2,6,5],[3,0,4,7]],CLAD)
    sl=R/(W/2)
    for s in(1,-1): add([(0,-L/2-ov,z+R+.2),(0,L/2+ov,z+R+.2),(s*(W/2+ov),L/2+ov,z-ov*sl+.2),(s*(W/2+ov),-L/2-ov,z-ov*sl+.2)],[[0,1,2,3][::-s]],SLATE)
    m=M.Translation((cx,cy,0))@M.Rotation(ax,4,'Z')
    for i in range(n0,len(parts)): v,f,a,s=parts[i];parts[i]=([m@p for p in v],f,a,s)
gab(9,0,12,24,0,8,7.5,ax=math.pi/2);gab(9,0,10,18,0,7.5,6.5);gab(23,0,8,8,0,6.5,5,ax=math.pi/2)
box((-6,0,9),(7.4,7.4,24),CLAD,.05)
for z in(5.5,12,18): box((-6,0,z),(7.7,7.7,.35),TRIMW,.03)
box((-6,0,21.2),(8.0,8.0,.6),TRIMW,.05)
def pyr(z0,z1,a,b,mat,n=8):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=a,radius2=b,depth=z1-z0);frombm(bm,mat,False,M.Translation((-6,0,(z0+z1)/2))@M.Rotation(math.pi/n,4,'Z'))
pyr(21.5,24.5,5.4,2.9,SLATE,4);pyr(24.5,27.5,2.7,2.7,CLAD);pyr(27.5,28,3.2,3.1,TRIMW);pyr(28,43,2.9,.06,SLATE);tube((-6,0,43),(-6,0,45.4),.07,METAL,6);tube((-6,-.6,44.7),(-6,.6,44.7),.06,METAL,6)
for s in(1,-1):
    for x in(1.5,6 if 0 else 4.2,13.8,17.5):
        box((x,s*6.02,4.6),(1.5,.12,4.2),GLASS,0);tube((x,s*6.0,6.7),(x,s*6.1,6.7),.75,GLASS,14)
        for a in(-.8,0,.8): box((x+a,s*6.08,4.9),(.12,.1,4.6),TRIMW,0)
    box((9,s*9.02,5),(1.8,.12,4.6),GLASS,0);tube((9,s*9.0,7.3),(9,s*9.1,7.3),.9,GLASS,14)
    for z in(14.6,): 
        for ax in(0,1): box((-6+(s*3.72 if ax else 0),0 if ax else s*3.72,z),((.1,1.5,2.6) if ax else (1.5,.1,2.6)),METAL,0)
tube((-9.72,0,17.9+1.8),(-9.8,0,17.9+1.8),1.15,TRIMW,20);tube((-9.74,0,1.7),(-9.8,0,1.7),0.01,RUST,5)
box((-9.74,0,2),(.15,2.2,4),RUST,.02);box((-10.3,0,.1),(2,3.6,.4),STONE,.03);ball((-10,1.6,3.8),.18,LAMP);ball((-10,-1.6,3.8),.18,LAMP)
'''
CONT='''
AOD=1.5;SC=2000
box((0,0,0),(2.4,6.05,2.55),CLAD,.06)
for sx in(1,-1):
    for i in range(20): box((sx*1.215,-2.8+i*.295,0),(.06,.13,2.2),CLAD,0)
    for y in(-2.95,2.95): box((sx*1.16,y,0),(.16,.18,2.62),GREY,.01)
    for z in(-1.24,1.24): box((sx*1.16,0,z),(.16,6.1,.14),GREY,.01)
for x in(-.55,-.2,.2,.55): tube((x,-3.08,-1.1),(x,-3.08,1.1),.03,METAL,5)
for i in range(18): box((0,-2.7+i*.32,1.27),(2.1,.14,.06),CLAD,0)
'''
def run(name,code,lod=0):
    m2=merge
    g={'HS':'pass'};exec(head+"\n"+ids+MORE+HG+code+m2,g);P=g['P'];r=[(name,len(P),len(g['tri']),g['SC'],g['b'])]
    if lod:
        import re
        # decimated copy for distance
        dec='''
bm=bmesh.new();ml=bm.faces.layers.int.new('m')
for vs,fs,mat,sm in parts:
    if mat in(ROPE,NET) and len(vs)<80: continue
    bv=[bm.verts.new(v) for v in vs]
    for f in fs:
        try: gg=bm.faces.new([bv[i] for i in f]);gg[ml]=mat;gg.smooth=sm
        except ValueError: pass
me=bpy.data.meshes.new('d');bm.to_mesh(me);ob=bpy.data.objects.new('d',me);bpy.context.scene.collection.objects.link(ob)
md=ob.modifiers.new('x','DECIMATE');md.ratio=%f
dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh();bm=bmesh.new();bm.from_mesh(e);ml=bm.faces.layers.int['m']
'''%lod
        i=m2.index("bmesh.ops.triangulate(");g={};exec(head+"\n"+ids+MORE+HG+code+dec+m2[i:],g);r.append((name+'_lo',len(g['P']),len(g['tri']),g['SC'],g['b']))
    return r
PR="""
SC=2000;AOD=1.2
def prism(pf,w,mat,bev=.05,tw=None,zt=None):
    # side profile (y,z) pushed out to +-w; points above zt lean in to +-tw
    bm=bmesh.new();n=len(pf);L_=[];R_=[]
    for y,z in pf:
        k=w if not tw or z<=zt else tw
        L_.append(bm.verts.new((-k,y,z)));R_.append(bm.verts.new((k,y,z)))
    bm.faces.new(L_);bm.faces.new(R_[::-1])
    for i in range(n): bm.faces.new([L_[i],L_[(i+1)%n],R_[(i+1)%n],R_[i]])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.6);frombm(bm,mat,False)
def pane4(p,mat=METAL): add([V(q) for q in p],[[0,1,2,3]],mat)
def arch(y,w,r=.47):
    for s in(1,-1): tube((s*(w-.16),y,.40),(s*(w+.03),y,.40),r,ROPE,20)
"""
ELK=PR+"""
ball((0,-.05,1.72),.55,RUST,(.62,1.75,.80));ball((0,.55,1.92),.50,RUST,(.62,.95,.92));tube((0,.85,1.95),(0,1.45,2.32),.26,RUST,10,.17);tube((0,1.38,2.36),(0,2.02,2.06),.17,RUST,10,.13);ball((0,2.02,2.03),.15,RUST,(.9,1.1,1.0));tube((0,1.32,2.12),(0,1.30,1.72),.06,RUST,6,.02)
for s in(1,-1):
    tube((s*.10,1.36,2.48),(s*.30,1.28,2.66),.06,RUST,6,.02);tube((s*.08,1.44,2.48),(s*.46,1.36,2.72),.035,DECK,6)
    add([(s*.42,1.62,2.66),(s*.60,1.02,2.70),(s*1.02,.98,2.98),(s*.98,1.58,2.92)],[[0,1,2,3]],DECK)
    for k in range(5): tube((s*(.62+k*.09),1.60-k*.13,2.80+k*.035),(s*(.72+k*.12),1.66-k*.14,3.10+k*.03),.03,DECK,5,.012)
    ball((s*.15,1.62,2.36),.03,ROPE)
"""
ELKLEG=PR+"""
tube((0,0,0),(0,.03,-.72),.13,RUST,8,.07);tube((0,.03,-.70),(0,0,-1.38),.065,DECK,8,.05);box((0,.03,-1.42),(.12,.18,.12),ROPE,.02)
"""
SNOWM=PR+"""
ball((0,0,.48),.56,SNOW,(1,1,.9));ball((0,0,1.18),.40,SNOW);ball((0,0,1.72),.27,SNOW);tube((0,.24,1.72),(0,.56,1.69),.05,ORANGE,7,.01)
for s in(1,-1): ball((s*.10,.24,1.80),.035,ROPE);tube((s*.34,0,1.28),(s*.85,.1,1.62),.025,DECK,5,.015)
for z in(1.05,1.2,1.35): ball((0,.385,z),.035,ROPE)
tube((0,0,1.92),(0,0,1.95),.28,ROPE,14);tube((0,0,1.94),(0,0,2.22),.18,ROPE,14);torus((0,0,1.52),.24,.06,ORANGE,M(),14,6)
"""
import base64
R=[]
R+=run('light',LIGHT)
R+=run('house0',H5(0));R+=run('house1',H5(1));R+=run('house2',HOUSE(7.6,10.5,3.4,3.3,rows=1,cols=3,piles=1,base=1.7));R+=run('house3',HOUSE(10.5,17,7.8,3.2,porch=1,rows=3,cols=6));R+=run('house4',H5(4));R+=run('house5',H5(5));R+=run('house6',H5(6))
for k in(0,1,4,5,6): R+=run('house%d_lo'%k,H5(k,1))
for n_,c_ in(('elk',ELK),('elkleg',ELKLEG),('snowman',SNOWM)): R+=run(n_,c_)
R+=run('church',CHURCH);R+=run('cont',CONT)
open('site/models.js','w').write('// Modelled in Blender by script. uint32 index, int16 pos/sc, int8 normal, uint8 AO, uint8 material\nwindow.FLEET={\n'+',\n'.join('%s:{verts:%d,idx:%d,sc:%d,data:"%s"}'%(n,v,t,sc,base64.b64encode(b).decode()) for n,v,t,sc,b in R)+'};\n')
for n,v,t,sc,b in R: print(n,v,'verts',t//3,'tris',len(b)//1024,'KB')
