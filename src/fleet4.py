src=open('fleet_v3.py').read()
pre,post=src.split("out=[]\n");post=post
exec(pre)
FERRY_=FERRY
MORE='''
def crew(x,y,z,face=0,lean=0,c=ORANGE):
    m=M.Translation((x,y,z))@M.Rotation(face,4,'Z')@M.Rotation(lean,4,'X');P=lambda *a:m@V(a)
    for s in(1,-1):
        tube(P(s*.11,0,.02),P(s*.12,0,.18),.085,ROPE,7);tube(P(s*.12,0,.15),P(s*.1,0,.85),.1,c,8,.12)
        tube(P(s*.24,0,1.38),P(s*.33,.12,1.08),.075,c,7);tube(P(s*.33,.12,1.08),P(s*.22,.38,1.0),.065,c,7,.05);ball(P(s*.21,.42,1.0),.06,ROPE)
    tube(P(0,0,.8),P(0,0,1.2),.17,c,10,.2);tube(P(0,0,1.2),P(0,0,1.46),.2,c,10,.12);ball(P(0,0,1.62),.135,c);ball(P(0,.05,1.61),.105,SKIN)
def railrun(pts,h=.8,r=.02,mat=WHITE,rows=(.42,.8)):
    prev=None
    for p in pts:
        p=V(p);tube(p,p+V((0,0,h)),r,mat,5)
        if prev:
            for k in rows: tube(prev+V((0,0,k)),p+V((0,0,k)),r*.85,mat,5)
        prev=p
'''
ids="CLAD,SLATE,TRIMW,STONE,SKIN,GREY,SNOW=12,13,14,15,16,17,18\n"
T=open('boat.py').read()
a=T.index('# hull\n');b=T.index('# merge\n');body=T[a:b]
# rebuild the superstructure with finer parts
c0=body.index("# cabin\n");c1=body.index("# floodlights, bridge gear");
CAB='''
def frame(c,s,rot,mat=GLASS):
    m=M.Translation(c)@rot;w,h=s;t=.05
    box(V(c)+rot@V((0,0,.004)),(w,h,.03),mat,0,rot)
    for q,z in(((0,h/2,.03),(w+2*t,t,.05)),((0,-h/2,.03),(w+2*t,t,.05)),((w/2,0,.03),(t,h,.05)),((-w/2,0,.03),(t,h,.05))): box(V(c)+rot@V(q),z,TRIMW if mat==GLASS else METAL,.012,rot)
rx=lambda a:M.Rotation(a,4,'X');ry=lambda a:M.Rotation(a,4,'Y');win=lambda c,s,rot=M():frame(c,(s[0],s[1]),rot)
FR=rx(-math.pi/2);BK=rx(math.pi/2)@M.Rotation(math.pi,4,'Z')
def wall(poly,y0,y1): pass
# deckhouse, raked front, rounded edges
def house(x,y0,y1,z0,z1,rake,tum,mat,bev=.1):
    vs=[(sx*x*(tum if t else 1),(y0 if not f else y1-(rake if t else 0)),z1 if t else z0) for t in(0,1) for f in(0,1) for sx in(-1,1)]
    bm=bmesh.new();q=[bm.verts.new(v) for v in vs]
    for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): bm.faces.new([q[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=3,affect='EDGES',profile=.5);frombm(bm,mat,False)
house(1.66,.6,4.75,1.0,3.5,.25,.97,WHITE)
box((0,2.55,3.54),(3.62,4.6,.09),GREY,.035);box((0,2.55,3.47),(3.7,4.68,.05),TRIM,.02)
house(1.42,1.55,4.25,3.56,5.62,-.42,.95,WHITE,.09)
box((0,2.95,5.70),(3.25,3.75,.1),GREY,.045);box((0,2.95,5.63),(3.33,3.83,.05),TRIM,.02);box((0,4.72,5.58),(2.9,.42,.05),TRIM,.015,rx(-.25))
sl=math.atan(.42/2.06)
for x in(-.94,-.31,.31,.94):
    frame((x,4.25+.42*.63+.012,4.9),(.54,.78),rx(-math.pi/2-sl)); tube((x-.12,4.6,4.62),(x+.08,4.72,5.05),.012,ROPE,4)
for sd in(1,-1):
    for y,w in((1.98,.5),(2.68,.66),(3.5,.72)): frame((sd*(1.42-.05*1.42*.65+.012),y,4.9),(w if 0 else .7,w),ry(sd*math.pi/2-sd*.034)@M.Rotation(0,4,'Z'))
    for y in(1.55,2.55,3.55):
        torus((sd*1.655,y,2.62),.19,.04,TRIMW,ry(math.pi/2),18,6);bm=bmesh.new();bmesh.ops.create_circle(bm,cap_ends=True,segments=18,radius=.18);frombm(bm,GLASS,False,M.Translation((sd*1.645,y,2.62))@ry(sd*math.pi/2))
    torus((sd*1.52,1.3,4.15),.33,.08,ORANGE,ry(math.pi/2),24,8,cols=TRIMW)
    railrun([(sd*1.74,y,3.58) for y in(.35,.9,1.5,2.2,3.0,3.8,4.6)],.85)
    tube((sd*1.72,.75,1.9),(sd*1.72,4.3,1.95),.022,METAL,5);tube((sd*1.70,1.2,3.2),(sd*1.70,4.3,3.2),.03,METAL,5)
    ball((sd*1.6,4.2,3.95),.1,(LAMP if 0 else METAL));box((sd*1.62,4.2,3.8),(.16,.3,.28),METAL,.03)
    tube((sd*1.2,.66,3.35),(sd*1.2,.66,1.1),.03,METAL,5)
railrun([(x,.33,3.58) for x in(-1.74,-1.1,-.5)],.85);railrun([(x,.33,3.58) for x in(.5,1.1,1.74)],.85)
for x in(-.8,.8): frame((x,1.545,4.9),(.6,.68),BK)
box((.0,1.54,4.55),(.62,.05,1.75),GREY,.02)
box((.62,.585,2.1),(.8,.07,1.85),TRIMW,.03);box((.62,.55,2.08),(.66,.06,1.68),GREY,.04);frame((.62,.525,2.55),(.34,.4),BK);ball((.86,.5,2.05),.04,METAL)
frame((-.75,.59,2.6),(.72,.5),BK);box((-.75,.5,1.5),(.9,.3,.7),GREY,.04)
for i in range(8): tube((-1.45,.52,1.2+i*.3),(-1.12,.52,1.2+i*.3),.018,METAL,4)
for x in(-1.45,-1.12): tube((x,.52,1.1),(x,.52,4.3),.022,METAL,5)
tube((-.95,.6,4.1),(.35,.6,4.1),.27,TRIMW,16);[torus((x,.6,4.1),.275,.02,METAL,ry(math.pi/2),16,5) for x in(-.75,-.3,.15)]
'''
body=body[:c0]+CAB+body[c1:]
body=body.replace("ball((-.85,2.5,6.05),.38,WHITE,(1,1,.9))","ball((-.85,2.5,6.05),.36,TRIMW,(1,1,.95))")
DET='''
crew(-.35,-2.9,1.02,.4,-.12);crew(.75,-2.2,1.02,-1.9,-.18,TRIM if 0 else ORANGE);crew(.35,3.3,3.6,0,0,GREY)
random.seed(12)
from mathutils import noise
for cx,cy,r in((1.35,-5.6,.85),(1.0,-4.9,.6)):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)
    for v in bm.verts:
        p=v.co.copy();v.co=V((p.x*r,p.y*r*1.1,max(-.05,p.z)*r*.75))*(1+.28*noise.noise(p*2.2)+.10*noise.noise(p*7))
    frombm(bm,NET,True,M.Translation((cx,cy,1.0)))
for i in range(16): ball((1.3+random.uniform(-.7,.7),-5.4+random.uniform(-.8,.8),1.5+random.uniform(-.1,.2)),.075,ORANGE,(1,1,1.4))
for sd in(1,-1):
    prev=None
    for i in range(1,NT-1,2):   # rubbing strakes
        for s,rr in((.93,.055),(.72,.045)):
            p=hp(i/NT,s,sd);q=hp((i+2)/NT if i+2<=NT else 1,s,sd);tube((p[0]+sd*.02,p[1],p[2]),(q[0]+sd*.02,q[1],q[2]),rr,TRIMW if s>.9 else HULL,6)
    x,y,z=hp(.93,.62,sd);tube((x,y,z),(x+sd*.12,y+.05,z-.1),.12,METAL,10);tube((x+sd*.13,y+.05,z+.05),(x+sd*.16,y+.1,z-.75),.05,METAL,6);tube((x+sd*.16,y-.25,z-.7),(x+sd*.16,y+.45,z-.7),.05,METAL,6)
    for i in(8,16,24): x,y,z=hp(i/NT,1,sd);box((x+sd*.02,y,z-.72),(.05,.42,.09),METAL,.01)
for x in(-1.0,-.5,.5,1.0): tube((x,3.9,5.75),(x,3.9,5.95),.03,METAL,5)
box((.0,1.9,5.95),(.9,.7,.42),TRIMW,.06);tube((1.35,2.0,5.75),(1.35,2.0,6.15),.13,METAL,10,.2)
box((0,5.9,2.32),(1.1,.9,.35),TRIMW,.05)
'''
# the old rust-coloured mast reads better as painted steel
body=body.replace(".13,RUST,9,.06)",".13,TRIMW,10,.06)").replace(",.1,RUST,8,.06); tip",",.1,TRIMW,9,.06); tip").replace(".09,RUST,8)",".09,TRIM,9)").replace("(1.45,-7.1,4.2),.1,RUST,8)","(1.45,-7.1,4.2),.1,TRIM,9)")
body=body.replace("for i,(x,y) in enumerate(((1.4,-3.4),(1.45,-4.4)))","for i,(x,y) in enumerate(((1.4,-3.4),))")
body=body.replace("for c in((-.3,-6.3,1.2),(.05,-6.65,1.18),(1.8,-5.4,1.2))","for c in((-.3,-6.3,1.2),(.05,-6.65,1.18))")
BOAT="AOD=2.2;SC=2000\n"+body+DET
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
    tube((s*(W/2+o),-L/2-o,z-o*sl+.08),(s*(W/2+o),L/2+o,z-o*sl+.08),.09,TRIMW,5)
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
    box(q(0,0,-.03),D(w,h,.05),GLASS,0,R_)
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
        else: tube((s*(x1+.05),-L/2-oe,z-o*sl+.04),(s*(x1+.05),L/2+oe,z-o*sl+.04),.075,GREY,7)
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
TRUCK=PR+"""
W=1.02
prism([(2.72,.42),(2.76,.98),(2.62,1.22),(1.95,1.42),(1.28,2.24),(1.05,2.32),(-.02,2.34),(-.10,2.2),(-.12,.42)],W,WHITE,.06,.86,1.5)
pane4([(-.76,1.93,1.52),(.76,1.93,1.52),(.72,1.36,2.21),(-.72,1.36,2.21)]);pane4([(-.7,-.135,1.55),(.7,-.135,1.55),(.66,-.12,2.08),(-.66,-.12,2.08)])
for s in(1,-1):
    pane4([(s*.985,1.66,1.50),(s*.985,.12,1.50),(s*.885,.14,2.14),(s*.885,1.20,2.14)])
    box((s*1.02,.88,1.30),(.03,.18,.04),ROPE,.01);box((s*1.0,.1,1.0),(.05,.02,1.0),ROPE,0);box((s*1.0,1.68,1.0),(.05,.02,.9),ROPE,0)
    tube((s*.98,1.72,1.52),(s*1.18,1.78,1.62),.025,ROPE,5);box((s*1.22,1.78,1.70),(.14,.08,.26),ROPE,.03)
    ball((s*.74,2.72,.88),.13,LAMP);box((s*.74,2.70,.88),(.38,.12,.30),ROPE,.04);ball((s*.62,2.74,.56),.07,LAMP)
    box((s*.86,-2.83,.80),(.24,.05,.16),ORANGE,.02);box((s*.60,-2.83,.80),(.14,.05,.12),WHITE,.02)
box((0,2.78,.80),(.92,.05,.26),ROPE,.02);box((0,2.80,.50),(2.02,.14,.20),GREY,.04)
for k in range(3): box((0,2.815,.72+k*.08),(.9,.02,.025),METAL,0)
box((0,2.875,.50),(.52,.02,.12),WHITE,0)
arch(1.72,1.0);arch(-1.62,1.0)
box((0,-1.4,.62),(1.5,2.9,.20),ROPE,.03);box((0,-1.50,.80),(2.08,2.66,.10),DECK,.015)
for s in(1,-1):
    for z in(.94,1.10,1.26): box((s*1.02,-1.50,z),(.045,2.62,.13),TRIM,.01)
    for y in(-.24,-1.1,-1.95,-2.78): box((s*1.05,y,1.06),(.05,.08,.52),GREY,.01)
    box((s*.93,-1.62,.92),(.24,1.1,.10),TRIM,.03)
for z in(.94,1.10,1.26): box((0,-.2,z),(2.0,.045,.13),TRIM,.01)
box((0,-2.80,.93),(2.0,.05,.16),TRIM,.01)
for s in(1,-1): tube((s*.8,-.2,.8),(s*.8,-.2,2.5),.035,METAL,7);ball((s*.62,-.2,2.52),.10,LAMP)
tube((-.84,-.2,2.44),(.84,-.2,2.44),.035,METAL,7)
box((0,.75,2.40),(.8,.24,.12),ORANGE,.04);box((0,-2.88,.50),(1.9,.10,.14),GREY,.03)
for s in(1,-1): box((s*.75,-2.12,.36),(.34,.03,.36),ROPE,0)
"""
CAR1=PR+"""
prism([(2.08,.36),(2.12,.78),(1.95,.94),(1.0,1.03),(.35,1.50),(-1.25,1.52),(-1.98,1.0),(-2.05,.70),(-2.02,.36)],.89,ORANGE,.06,.70,1.06)
pane4([(-.68,.96,1.08),(.68,.96,1.08),(.63,.42,1.475),(-.63,.42,1.475)]);pane4([(-.66,-1.88,1.08),(.66,-1.88,1.08),(.62,-1.33,1.47),(-.62,-1.33,1.47)])
for s in(1,-1):
    pane4([(s*.855,.82,1.07),(s*.855,-1.72,1.07),(s*.725,-1.28,1.44),(s*.725,.36,1.44)]);box((s*.80,-.42,1.25),(.10,.07,.42),ORANGE,0)
    ball((s*.62,2.03,.72),.11,LAMP);box((s*.66,-2.03,.80),(.32,.06,.13),RUST,.02);box((s*.93,.78,1.08),(.16,.07,.12),ORANGE,.02)
    box((s*.885,-.42,.70),(.02,.02,.55),ROPE,0)
box((0,2.10,.50),(1.5,.08,.16),ROPE,.03);box((0,-2.06,.48),(1.6,.06,.18),ROPE,.03);box((0,-.45,1.55),(1.24,1.5,.09),SNOW,.04)
arch(1.32,.87,.42);arch(-1.28,.87,.42)
"""
CAR2=PR+"""
prism([(2.25,.40),(2.28,.95),(2.05,1.10),(1.35,1.16),(.75,1.72),(-2.15,1.76),(-2.30,1.05),(-2.28,.40)],.94,ORANGE,.06,.78,1.2)
pane4([(-.76,1.30,1.21),(.76,1.30,1.21),(.70,.82,1.69),(-.70,.82,1.69)]);pane4([(-.74,-2.29,1.2),(.74,-2.29,1.2),(.68,-2.19,1.68),(-.68,-2.19,1.68)])
for s in(1,-1):
    pane4([(s*.925,1.12,1.2),(s*.925,-2.10,1.2),(s*.80,-2.02,1.66),(s*.80,.70,1.66)])
    for y in(-.3,-1.35): box((s*.875,y,1.43),(.10,.08,.50),ORANGE,0)
    ball((s*.68,2.20,.86),.12,LAMP);box((s*.80,-2.28,1.0),(.16,.06,.40),RUST,.02);box((s*1.0,1.0,1.22),(.18,.08,.14),ORANGE,.02);tube((s*.62,.5,1.82),(s*.62,-1.9,1.84),.025,GREY,5)
box((0,2.26,.56),(1.7,.08,.2),ROPE,.03);box((0,-2.30,.52),(1.7,.06,.2),ROPE,.03);box((0,-.7,1.80),(1.3,2.3,.10),SNOW,.04)
arch(1.45,.92,.45);arch(-1.45,.92,.45)
"""
WHEEL=PR+"""
tube((-.13,0,0),(.13,0,0),.39,ROPE,22);torus((0,0,0),.33,.08,ROPE,M.Rotation(math.pi/2,4,'Y'),22,6)
for s in(1,-1):
    tube((s*.10,0,0),(s*.145,0,0),.23,GREY,18)
    for i in range(5): a=i*1.2566;box((s*.15,math.cos(a)*.13,math.sin(a)*.13),(.02,.06,.06),ROPE,0)
"""
CRATE=PR+"""
box((0,0,.17),(.62,.84,.34),ORANGE,.02);box((0,0,.345),(.54,.76,.03),SNOW,.01)
for s in(1,-1): box((s*.32,0,.22),(.02,.7,.05),RUST,0);box((0,s*.43,.22),(.5,.02,.05),RUST,0)
for x,y,r in((-.13,.05,.2),(.05,-.06,-.15),(.18,.08,.1)): ball((x,y,.38),.3,GREY,(.22,1.0,.16))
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
R+=run('boat',BOAT,.16);R+=run('freighter',FREIGHT,.22);R+=run('ferry',FERRY_,.3);R+=run('rescue',RESCUE.replace("prev=None","crew(sd*.5,-2.2 if sd>0 else -3.1,1.0,sd*.8,0);prev=None",1),.3);R+=run('light',LIGHT)
R+=run('house0',H5(0));R+=run('house1',H5(1));R+=run('house2',HOUSE(7.6,10.5,3.4,3.3,rows=1,cols=3,piles=1,base=1.7));R+=run('house3',HOUSE(10.5,17,7.8,3.2,porch=1,rows=3,cols=6));R+=run('house4',H5(4));R+=run('house5',H5(5));R+=run('house6',H5(6))
for k in(0,1,4,5,6): R+=run('house%d_lo'%k,H5(k,1))
for n_,c_ in(('truck',TRUCK),('car1',CAR1),('car2',CAR2),('wheel',WHEEL),('crate',CRATE),('elk',ELK),('elkleg',ELKLEG),('snowman',SNOWM)): R+=run(n_,c_)
R+=run('church',CHURCH);R+=run('cont',CONT)
open('site/models.js','w').write('// Modelled in Blender by script. uint32 index, int16 pos/sc, int8 normal, uint8 AO, uint8 material\nwindow.FLEET={\n'+',\n'.join('%s:{verts:%d,idx:%d,sc:%d,data:"%s"}'%(n,v,t,sc,base64.b64encode(b).decode()) for n,v,t,sc,b in R)+'};\n')
for n,v,t,sc,b in R: print(n,v,'verts',t//3,'tris',len(b)//1024,'KB')
