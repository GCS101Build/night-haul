"""The boats: fishing boat, Volda-Folkestad car ferry, rescue boat and freighter."""
from vkit import *
import vkit,vroad
from vkit import finish
W_=lambda a:math.radians(a)
def rplan(x,y0,y1,r=.12,n=4):
    """rectangle seen from above with rounded corners"""
    n=nn(n,1);o=[]
    for cx,cy,a in((x-r,y1-r,0),(-x+r,y1-r,90),(-x+r,y0+r,180),(x-r,y0+r,270)): o+=[(cx+r*math.cos(W_(a+90*i/n)),cy+r*math.sin(W_(a+90*i/n))) for i in range(n+1)]
    return o
def shell(p0,p1,z0,z1,mat):
    k=len(p0);add([(x,y,z0) for x,y in p0]+[(x,y,z1) for x,y in p1],[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)],mat)
def slab(p,z0,z1,mat,top=None,e=.025):
    """deck or roof with a soft edge"""
    k=len(p);cx=sum(a for a,b in p)/k;cy=sum(b for a,b in p)/k;s=lambda q,d:[(x-(1 if x>cx else -1)*d,y-(1 if y>cy else -1)*d) for x,y in q]
    shell(s(p,e),p,z0,z0+e,mat);shell(p,p,z0+e,z1-e,mat);shell(p,s(p,e),z1-e,z1,mat);a=s(p,e);add([(x,y,z1) for x,y in a],[list(range(k))],mat if top is None else top);add([(x,y,z0) for x,y in a],[list(range(k))[::-1]],mat)
def bar(a,b,w,mat): tube(a,b,w,mat,8)
def cabin(x,y0,y1,z0,zs,zh,z1,rake=.3,tum=.05,nf=3,ns=3,nb=2,mat=WHITE,post=.05,r=.14,lit=True,back=0,wmat=None):
    """walls with a band of real windows between the sill (zs) and the head (zh)"""
    X=lambda z:x*(1-tum*(z-z0)/(z1-z0));F=lambda z:y1+rake*(z-z0)/(z1-z0);B=lambda z:y0-back*(z-z0)/(z1-z0);P=lambda z,d=0:rplan(X(z)-d,B(z)+d,F(z)-d,r)
    shell(P(z0),P(zs),z0,zs,mat);shell(P(zh),P(z1),zh,z1,mat);pipe([(a,b,zs) for a,b in P(zs,.01)],post*.55,mat,6,True);pipe([(a,b,zh) for a,b in P(zh,.01)],post*.55,mat,6,True)
    e=r*.55
    for (p,q,n) in(((1,1),(-1,1),nf),((1,-1),(1,1),ns),((-1,1),(-1,-1),ns),((-1,-1),(1,-1),nb)):
        g=lambda c,z:V((c[0]*X(z),F(z) if c[1]>0 else B(z),z));A,B0,A1,B1=g(p,zs),g(q,zs),g(p,zh),g(q,zh);u=(B0-A).normalized()*e;A=A+u;A1=A1+u;B0=B0-u;B1=B1-u
        bar(A,A1,post*1.25,mat);bar(B0,B1,post*1.25,mat)
        if not n: add([A,B0,B1,A1],[[0,1,2,3]],mat);continue
        for i in range(n):
            a,b=i/n,(i+1)/n;L=lambda P,Q_,t:P.lerp(Q_,t);d=min(.4/n,post*.9/(B0-A).length);v=.04/(zh-zs)
            c=[L(L(A,B0,a+d),L(A1,B1,a+d),v),L(L(A,B0,b-d),L(A1,B1,b-d),v),L(L(A,B0,b-d),L(A1,B1,b-d),1-v),L(L(A,B0,a+d),L(A1,B1,a+d),1-v)];pane(c,0,post*.3,wmat,n=1)
            if i: bar(L(A,B0,a),L(A1,B1,a),post*.8,mat)
    if lit and Q>.5: add([(a,b,z1-.06) for a,b in P(z1,.06)],[list(range(len(P(z1))))[::-1]],WARM)
def glazed(c,w,h,rot,fr=.045,mat=TRIMW):
    """small window in a solid wall; rot turns +Z outwards"""
    m=T_(c)@rot;P=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)];r=min(w,h)*.2;o=[]
    for (a,b),q in zip(P,(180,270,0,90)): o+=[m@V((a-math.copysign(r,a)+r*math.cos(W_(q+90*i/3)),b-math.copysign(r,b)+r*math.sin(W_(q+90*i/3)),.012)) for i in range(4)]
    add(o,[list(range(len(o)))],GLASS);pipe(o,fr*.5,mat,6,True)
def port(c,r,rot):
    m=T_(c)@rot;n=nn(20,8);add([m@V((r*math.cos(i/n*6.28319),r*math.sin(i/n*6.28319),.01)) for i in range(n)],[list(range(n))],GLASS);torus(c,r,.03,CHROME,rot,20,8);[tube(m@V((math.cos(a)*(r+.03),math.sin(a)*(r+.03),0)),m@V((math.cos(a)*(r+.03),math.sin(a)*(r+.03),.05)),.014,CHROME,6) for a in(.5,2.6,4.7)]
OX=lambda s:Ry(s*math.pi/2);FY=Rx(-math.pi/2);BY=Rx(math.pi/2)
def door(c,rot,h=1.85,w=.72,mat=GREY):
    m=T_(c)@rot;box(m@V((0,0,.02)),(w+.12,h+.12,.05),TRIMW,.03,rot);box(m@V((0,0,.05)),(w,h,.05),mat,.05,rot);glazed(m@V((0,h*.24,.078)),w*.5,h*.22,rot,.03,CHROME);[tube(m@V((s*w*.42,v*h,.08)),m@V((s*w*.24,v*h,.10)),.016,CHROME,6) for s in(1,-1) for v in(-.32,0,.32)];tube(m@V((w*.34,-.1,.09)),m@V((w*.34,.1,.09)),.014,CHROME,6)
def lamp(c,d,r=.13):
    c=V(c);d=V(d).normalized();q=d.to_track_quat('Z','Y').to_matrix().to_4x4();lathe([(.001,-r*.9),(r*.55,-r*.85),(r*.95,-r*.1),(r,r*.35),(r*.88,r*.35)],PLAST,T_(c)@q,14);tube(c+d*r*.2,c+d*r*.3,r*.86,LAMP,14);tube(c-V((0,0,r)),c-V((0,0,r*1.9)),.018,METAL,6)
def buoyring(c,rot,R=.33): torus(c,R,.075,ORANGE,rot,28,9,TRIMW);torus(c,R+.085,.012,SNOW,rot,24,5)
def fender(c,rot,r=.33): m=T_(c)@rot;lathe([(r*.56,-.09),(r*.6,-.11),(r*.9,-.115),(r,-.07),(r,.07),(r*.9,.115),(r*.6,.11),(r*.56,.09),(r*.68,0),(r*.56,-.09)],TYRE,m,26)
def radar(c,w=1.5,a=.5): c=V(c);tube(c-V((0,0,.5)),c,.05,TRIMW,10);box(c+V((0,0,.02)),(.3,.34,.2),TRIMW,.05);box(c+V((0,0,.2)),(w,.12,.13),TRIMW,.05,Rz(a))
def dome(c,r=.3): c=V(c);tube(c-V((0,0,r*1.6)),c-V((0,0,r*.4)),r*.35,TRIMW,12);lathe([(r*.7,-r*.6),(r*.96,-r*.45),(r,0),(r*.9,r*.45),(r*.62,r*.8),(r*.3,r*.96),(.001,r)],TRIMW,T_(c),20)
def bollard(c,h=.42,r=.075):
    c=V(c)
    for s in(-.16,.16): tube(c+V((0,s,0)),c+V((0,s,h)),r,METAL,12);tube(c+V((0,s,h)),c+V((0,s,h+.03)),r*1.25,METAL,12)
    box(c+V((0,0,.02)),(.26,.6,.04),METAL,.01)
def coil(c,R=.4,n=5,r=.032):
    for i in range(n): torus((c[0]+random.uniform(-.02,.02),c[1]+random.uniform(-.02,.02),c[2]+i*r*1.7),R-random.uniform(0,.05),r,SNOW,Rx(random.uniform(-.03,.03)),26,6)
def text(s,size,fn,mat=TRIMW):
    """painted lettering; fn(u,v) places a point of the text on the vehicle"""
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.align_x='CENTER';c.resolution_u=3;c.offset=size*.012;o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();add([fn(v.co.x,v.co.y) for v in me.vertices],[list(p.vertices) for p in me.polygons],mat)
def heap(c,sx,sy,sz,mat,seed,n=26):
    n=nn(n,7);bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=n,y_segments=n,size=1)
    for v in bm.verts: p=v.co.copy();d=max(0,1-(p.x**2+p.y**2)**.9);v.co=V((p.x*sx,p.y*sy,sz*d**.55*(1+.35*noise.noise(V((p.x*2.2,p.y*2.2,seed)))+.16*noise.noise(V((p.x*8,p.y*8,seed)))+.07*noise.noise(V((p.x*19,p.y*19,seed))))))
    frombm(bm,mat,T_(c))
# ---------------------------------------------------------------- fishing boat
beam=lambda t:2.1+.4*math.sin(min(t/.5,1)*math.pi/2) if t<.55 else max(.03,2.5*(1-((t-.55)/.45)**2.4))
frail=lambda t:1.75+1.75*max(0,(t-.35)/.65)**1.8+.25*(1-min(t/.3,1))**2
fdeck=lambda t:frail(t)-.8
def hp(t,s,side,ins=0):
    k=-1.3+1.0*max(0,(t-.8)/.2)**2;z=k+(frail(t)-k)*s;return (side*max(0,beam(t)*(s**(.32+.75*max(0,(t-.45)/.55)**1.3))-ins),-7.8+15.6*t+1.5*s*max(0,(t-.6)/.4)**3,z)
def on_hull(f,y,z,sd,off=.012):
    """point of the skin at a given y and z"""
    t=(y+7.8)/15.6
    for _ in range(12):
        lo,hi=.02,1.0
        for _ in range(14):
            m=(lo+hi)/2
            if f(t,m,1)[2]<z: lo=m
            else: hi=m
        t-=(f(t,lo,1)[1]-y)/16
    return (sd*(f(t,lo,1)[0]+off),y,z)
def boat():
    NT,NS=nn(72,16),nn(20,6);random.seed(4)
    for sd in(1,-1):
        q=lambda i,j:i*(NS+1)+j;add([hp(i/NT,j/NS,sd) for i in range(NT+1) for j in range(NS+1)],[[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)][::sd] for i in range(NT) for j in range(NS)],HULL)
        vi=[]
        for i in range(NT+1):
            t=i/NT;x,y,z=hp(t,1,sd);xi=sd*max(0,abs(x)-.15);a=sd*min(1,abs(x)*4);vi+=[(x+a*.06,y,z-.03),(x+a*.065,y,z+.06),(x+a*.03,y,z+.10),(xi,y,z+.10),(xi-a*.03,y,z+.05),(xi,y,z-.02),(xi*.985,y,fdeck(t)-.02)]
        F=lambda a,b:[[i*7+a,(i+1)*7+a,(i+1)*7+b,i*7+b][::sd] for i in range(NT)]
        add(vi,sum([F(k,k+1) for k in range(5)],[]),DECK if 0 else TRIM);add(vi,F(5,6),WHITE)
        for i in range(2,40): t=i/44;x,y,z=hp(t,1,sd);box((x-sd*.21,y,z-.40),(.10,.055,.76),WHITE,.012)
        # rubbing strakes shod with steel, freeing ports, fenders on ropes
        for s,r_,m in((.925,.06,TRIMW),(.72,.05,HULL)): pipe([(hp(i/NT,s,sd)[0]+sd*.02,)+hp(i/NT,s,sd)[1:] for i in range(1,NT)],r_,m,8)
        pipe([(hp(i/NT,.925,sd)[0]+sd*.075,)+hp(i/NT,.925,sd)[1:] for i in range(1,NT)],.017,METAL,5)
        for y in(-6.2,-4.2,-2.2,-.2): x,_,z=on_hull(hp,y,1.03,sd,.02);box((x,y,1.03),(.05,.46,.13),PLAST,.03);pipe([(x+sd*.02,y-.24,.98),(x+sd*.02,y-.24,1.09),(x+sd*.02,y+.24,1.09),(x+sd*.02,y+.24,.98)],.012,METAL,5)
        for t in(.10,.25,.40,.55): x,y,z=hp(t,.80,sd);fender((x+sd*.12,y,z),OX(1));pipe([(x+sd*.16,y,z+.30),(hp(t,1,sd)[0]+sd*.08,y,frail(t)+.06),(hp(t,1,sd)[0]-sd*.18,y,frail(t)+.10)],.016,SNOW,5)
        for t in(.06,.60): x,y,z=hp(t,1,sd);bollard((x-sd*.38,y,fdeck(t)))
        x,y,z=hp(.915,.66,sd);tube((x-sd*.05,y,z),(x+sd*.07,y,z-.02),.13,METAL,16);pipe([(x+sd*.08,y,z),(x+sd*.12,y+.02,z-.62)],.04,METAL,8);pipe([(x+sd*.13,y-.27,z-.42),(x+sd*.13,y-.12,z-.66),(x+sd*.13,y+.16,z-.66),(x+sd*.13,y+.31,z-.42)],.045,METAL,8)
        # bow rail
        P=[];[P.append((hp(t,1,sd)[0]-sd*.08*(t<.97),hp(t,1,sd)[1],frail(t)+.09)) for t in[.66+.34*i/9 for i in range(10)]];rail(P,.72,.019,TRIMW,(.33,.64,.95),1.0)
    vs=[];K=nn(12,4)
    for i in range(NT+1): t=i/NT;x,y,z=hp(t,1,1);w=max(0,x-.12);vs+=[(w*(2*j/K-1),y,fdeck(t)+.05*(1-(2*j/K-1)**2)) for j in range(K+1)]
    add(vs,[[i*(K+1)+j,i*(K+1)+j+1,(i+1)*(K+1)+j+1,(i+1)*(K+1)+j] for i in range(NT) for j in range(K)],DECK)
    A=[hp(0,j/NS,-1) for j in range(NS+1)];B=[hp(0,j/NS,1) for j in range(NS+1)];add(A+B,[[j,NS+1+j,NS+2+j,j+1] for j in range(NS)],HULL);box((0,-7.72,1.6),(4.0,.10,.80),WHITE,.02);box((0,-7.77,2.06),(4.35,.30,.11),TRIM,.035)
    for s in(1,-1): box((s*1.2,-7.83,1.55),(.42,.03,.14),PLAST,.03)
    # deckhouse
    H0,H1=rplan(1.66,.6,4.75,.28),rplan(1.62,.62,4.5,.28);shell(H0,H1,2.0,3.46,WHITE);shell(rplan(1.66,.6,3.0,.28),rplan(1.66,.6,3.0,.28),.95,2.0,WHITE);slab(rplan(1.86,.22,4.98,.24),3.44,3.56,TRIM,GREY)
    for sd in(1,-1):
        for y in(1.55,2.6,3.65): port((sd*1.648,y,2.62),.175,OX(sd))
        pipe([(sd*1.72,.85,2.02),(sd*1.72,4.2,2.06)],.02,CHROME,7);[tube((sd*1.64,y,2.04),(sd*1.72,y,2.04),.013,CHROME,5) for y in(.9,2,3.1,4.15)]
        rail([(sd*1.74,.35,3.56),(sd*1.74,2.4,3.56),(sd*1.74,4.7,3.56)],.88,.019,TRIMW,post=.85);buoyring((sd*1.80,1.25,4.0),OX(1));pipe([(sd*1.60,.56,3.4),(sd*1.60,.56,1.1)],.028,TRIMW,7)
        box((sd*1.70,4.2,3.86),(.14,.30,.30),PLAST,.03);tube((sd*1.78,4.2,3.86),(sd*1.80,4.2,3.86),.09,RED if sd<0 else NET,12)
    for x0,x1 in((-1.74,-.55),(.25,1.74)): rail([(x0,.33,3.56),(x1,.33,3.56)],.88,.019,TRIMW,post=.6)
    door((.60,.60,1.98),BY);glazed((-.42,.60,2.6),.6,.46,BY);box((-.40,.44,1.42),(.95,.30,.74),GREY,.05);[tube((-.40+x,.28,1.55),(-.40+x,.29,1.75),.03,CHROME,8) for x in(-.3,0,.3)];box((.60,.52,3.2),(.5,.12,.10),PLAST,.03);tube((.45,.46,3.17),(.75,.46,3.17),.03,LAMP,8)
    for x in(-1.42,-1.10): pipe([(x,.42,1.05),(x,.42,3.6),(x,.42,4.3),(x,.62,4.42)],.02,TRIMW,7)
    for i in range(9): tube((-1.42,.42,1.2+i*.28),(-1.10,.42,1.2+i*.28),.014,TRIMW,6)
    # wheelhouse with a lit room, helm and skipper
    cabin(1.42,1.55,4.1,3.56,4.50,5.32,5.62,.42,.06,4,3,0,WHITE,.05,.16);slab(rplan(1.68,1.18,4.98,.2),5.62,5.74,TRIM,GREY);slab(rplan(1.5,1.4,4.75,.15),5.56,5.63,WHITE)
    glazed((-.75,1.545,4.92),.62,.60,BY);door((.45,1.55,4.52),BY,1.75,.66,GREY)
    box((0,2.8,3.60),(2.7,2.5,.04),PLAST,0);box((0,3.86,4.22),(2.4,.52,.62),TRIM,.05);box((0,3.72,4.56),(2.4,.42,.05),GREY,.02,Rx(-.25))
    for x,w in((-.95,.36),(-.50,.36),(.52,.42),(1.0,.36)): box((x,3.82,4.76),(w,.05,.28),PLAST,.015,Rx(-.15));box((x,3.792,4.758),(w*.88,.012,.235),NET if x<0 else WARM,.004,Rx(-.15));add([T_((x,3.78,4.758))@Rx(-.15)@V((a*w*.40,0,b*.10)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],[[0,1,2,3]],WARM)
    vroad.wheelhouse_wheel(V((0,3.44,4.56)),.24,Rx(-1.25));person({**STAND,'lha':(-.18,.42,1.02),'rha':(.18,.42,1.02),'lel':(-.28,.14,1.12),'rel':(.28,.14,1.12)},(NAVY,NAVY,None,SKIN),T_((0,2.98,3.61))@M.Scale(.97,4),RUST)
    box((.95,2.5,4.05),(.5,.5,.12),SEAT,.05);box((.95,2.26,4.42),(.5,.10,.62),SEAT,.05);tube((.95,2.5,3.6),(.95,2.5,4.0),.05,CHROME,8)
    for sd in(1,-1): pipe([(sd*1.50,1.7,5.50),(sd*1.52,4.3,5.50)],.017,CHROME,6);pipe([(sd*.35,4.62,5.28),(sd*.42,4.42,4.72)],.010,PLAST,5)
    # bridge roof
    for x in(-1.2,1.2): lamp((x,1.12,5.90),(0,-1,-.75),.14)
    for x in(-.7,.7): lamp((x,4.86,5.95),(0,1,-.18),.14)
    for x in(-1.55,1.55): lamp((x,.32,3.72),(0,-1,-.8),.10)
    radar((.85,2.5,6.24),1.5,.5);dome((-.85,2.6,6.28),.33);dome((-.2,3.6,6.05),.15);box((0,1.95,5.93),(.8,.6,.34),TRIMW,.07);tube((.2,4.2,5.75),(.2,4.2,5.95),.03,CHROME,8);lathe([(.03,0),(.05,.18),(.10,.30)],CHROME,T_((.2,4.2,5.98))@FY,14)
    for x,y,h in((-1.35,3.6,2.7),(1.4,3.5,2.3),(-1.35,1.6,1.7)): tube((x,y,5.72),(x,y,5.95),.022,PLAST,6);tube((x,y,5.95),(x,y-.12,5.72+h),.012,TRIMW,5,.005)
    # funnel with soot, mast, boom, rigging
    tube((-.62,1.05,3.55),(-.62,1.05,6.5),.16,TRIMW,16);tube((-.62,1.05,6.3),(-.62,1.05,6.95),.165,PLAST,16);pipe([(-.62,1.05,6.9),(-.62,1.0,7.1),(-.62,.82,7.24)],.13,PLAST,14);[torus((-.62,1.05,z),.165,.016,METAL,None,18,6) for z in(4.4,5.6)]
    tube((0,.95,3.5),(0,.85,11),.12,TRIMW,14,.055);tube((-1,.88,8.6),(1,.88,8.6),.035,TRIMW,8);ball((0,.82,11.08),.09,LAMP);tube((0,.82,10.98),(0,.82,11.03),.07,PLAST,10);tube((0,.8,8.95),(0,.62,8.95),.11,PLAST,12);ball((0,.6,8.93),.09,LAMP);[box((x,.88,8.72),(.14,.14,.22),PLAST,.03) for x in(-.9,.9)];box((0,.72,9.9),(.24,.10,.24),TRIMW,.03)
    [tube((-.09,.93-.013*z,3.9+z),(.09,.93-.013*z,3.9+z),.010,METAL,5) for z in[i*.32 for i in range(20)]]
    tube((0,.75,4.3),(0,-5.4,8.2),.095,TRIM,14,.06);tip=V((0,-5.4,8.2));box((0,.80,4.3),(.30,.24,.34),METAL,.04)
    for c,r_ in((tip-V((0,0,.28)),.13),(V((0,.72,8.75)),.10)): lathe([(r_*.3,-.05),(r_,-.05),(r_*.8,0),(r_,.05),(r_*.3,.05)],METAL,T_(c)@OX(1),18);box(c+V((0,0,.05)),(.035,r_*1.7,r_*2.6),PLAST,.01)
    for x in(-.035,.035): tube((x,-5.4,7.9),(x,-5.4,3.75),.010,METAL,5)
    pipe([(0,-5.4,3.72),(0,-5.4,3.55),(.07,-5.4,3.46),(.02,-5.4,3.38),(-.06,-5.4,3.44)],.026,CHROME,8);sag((0,.87,10.4),tip,.012,.10);sag((0,.87,8.8),(0,-3,6.7),.011,.04);sag((0,.87,10.6),(0,9.0,3.7),.012,.3)
    for sd in(1,-1):
        for y,z in((-.6,1.9),(.3,1.95)): sag((0,.87,9.6),(sd*2.38,y,z+.2),.012,.03,METAL,6);tube((sd*2.38,y,z-.05),(sd*2.36,y,z+.24),.028,CHROME,7)
        sag(tip,(sd*1.75,-7.2,3.9),.011,.15)
    # stern gantry and net drum
    pipe([(-1.75,-7.25,1.05),(-1.62,-7.2,3.6),(-1.35,-7.15,4.05),(1.35,-7.15,4.05),(1.62,-7.2,3.6),(1.75,-7.25,1.05)],.085,TRIM,12);pipe([(-1.66,-7.2,2.9),(1.66,-7.2,2.9)],.05,TRIM,10);[pipe([(s*1.62,-7.2,3.5),(s*1.70,-6.2,1.3)],.05,TRIM,10) for s in(1,-1)];[lathe([(.05,-.05),(.15,-.05),(.11,0),(.15,.05),(.05,.05)],METAL,T_((x,-7.15,3.82))@OX(1),16) for x in(-.7,.7)]
    # winch
    for x in(-1.02,1.02): box((x,-1.0,1.55),(.10,.95,1.05),TRIM,.05);tube((x*1.06,-1,1.8),(x*1.1,-1,1.8),.17,METAL,16)
    tube((-1,-1,1.8),(1,-1,1.8),.12,METAL,14);[lathe([(.12,-.02),(.52,-.02),(.535,0),(.52,.02),(.12,.02)],TRIM,T_((x,-1,1.8))@OX(1),32) for x in(-.90,0,.90)]
    for a in(-.45,.45): lathe([(.12,-.40)]+[(.36+(.02 if i%2 else 0),-.40+.8*i/24) for i in range(25)]+[(.12,.40)],METAL,T_((a,-1,1.8))@OX(1),24)
    box((0,-.45,1.3),(.7,.35,.5),GREY,.05);pipe([(.3,-.4,1.5),(.5,-.2,1.5),(.6,.3,1.2),(.6,.55,1.1)],.022,PLAST,6);pipe([(.2,-.4,1.5),(.42,-.1,1.6),(.5,.3,1.25),(.5,.55,1.15)],.022,PLAST,6)
    # traps on the port side, crates and nets to starboard
    def trap(c,rz):
        m=T_(c)@Rz(rz);a,b,h=.56,.38,.40;P=lambda x,y,z:m@V((x,y,z))
        for z in(0,h): pipe([P(-a,-b,z),P(a,-b,z),P(a,b,z),P(-a,b,z)],.019,ORANGE,6,True)
        for x,y in((-a,-b),(a,-b),(a,b),(-a,b),(0,b),(0,-b)): tube(P(x,y,0),P(x,y,h),.016,ORANGE,6)
        torus(P(0,0,h),.13,.014,PLAST,m.to_quaternion().to_matrix().to_4x4(),14,5)
        n=nn(9)
        for i in range(n+1):
            u=-a+2*a*i/n
            for s in(1,-1): tube(P(u,s*b,0),P(u,s*b,h),.0055,NET,3)
            tube(P(u,-b,h),P(u,b,h),.0055,NET,3)
        for i in range(1,5):
            for s in(1,-1): tube(P(-a,s*b,h*i/5),P(a,s*b,h*i/5),.0055,NET,3);tube(P(s*a,-b,h*i/5),P(s*a,b,h*i/5),.0055,NET,3)
        for i in range(1,6): tube(P(-a,-b+2*b*i/6,h),P(a,-b+2*b*i/6,h),.0055,NET,3)
    for i,(x,y) in enumerate(((-1.5,-3.5),(-1.5,-4.42),(-1.45,-5.34))):
        for k in range(3 if i<2 else 2): trap((x+random.uniform(-.05,.05),y,1.02+k*.425),random.uniform(-.08,.08))
    for x,y,z,a in((1.55,-3.0,1.0,.05),(1.52,-3.0,1.36,-.06),(1.50,-3.95,1.0,.1),(-.55,-4.1,1.0,1.5)): n0=mark();vroad.crate();move(n0,T_((x,y,z))@Rz(a)@M.Scale(1.05,4))
    box((.05,-3.3,1.22),(1.0,.72,.50),TRIMW,.07);box((.05,-3.3,1.49),(1.04,.76,.06),TRIMW,.025)
    heap((1.0,-5.55,.98),1.05,1.0,.95,NET,3.1,44)
    for i in range(22): a=i*2.4;r_=.45+.03*i%.55;p=(1.0+math.cos(a)*r_,-5.55+math.sin(a)*r_*.9);ball((p[0],p[1],.98+.95*max(0,1-((p[0]-1)**2+(p[1]+5.55)**2)**.9)**.55+.03),.065,OIL if i%3 else TRIMW,(1,1.5,1),9,Rz(a))
    coil((-.2,-6.4,1.03));coil((.0,6.2,2.45),.3,4);[ball(c,.21,ORANGE,(1,1,1.12),18) for c in((-1.0,-6.5,1.2),(-1.45,-6.75,1.18))];pipe([(-1.0,-6.5,1.42),(-.9,-6.3,1.1),(-.5,-6.2,1.02),(-.2,-6.1,1.04)],.014,SNOW,5)
    # line hauler on the rail
    box((2.08,-1.9,1.75),(.16,.3,.9),TRIM,.04);lathe([(.05,-.07),(.27,-.07),(.18,0),(.27,.07),(.05,.07)],CHROME,T_((2.12,-1.9,2.42))@FY,24);box((2.05,-1.72,2.42),(.2,.24,.26),TRIM,.05)
    # foredeck windlass, hatch, vents
    box((0,6.6,2.62),(.62,.7,.42),TRIM,.07);tube((-.5,6.6,2.88),(.5,6.6,2.88),.10,METAL,14);[lathe([(.10,-.10),(.21,-.10),(.15,0),(.21,.10),(.10,.10)],METAL,T_((x,6.6,2.88))@OX(1),20) for x in(-.42,.42)];box((0,5.55,2.30),(.95,.75,.24),TRIMW,.07);[box((x,5.2,2.38),(.12,.06,.05),CHROME,.01) for x in(-.3,.3)]
    for x in(-.95,.95): lathe([(.09,0),(.09,.38),(.17,.40),(.19,.46),(.12,.54),(.001,.56)],TRIMW,T_((x,5.3,2.12)),16)
    # crew in oilskins
    O=(OIL,OIL,PLAST,ORANGE);O2=(ORANGE,NAVY,PLAST,NET)
    person(pose(head=(0,.42,1.50),neck=(0,.32,1.36),hip=(0,0,.92),lsh=(-.19,.30,1.30),rsh=(.19,.30,1.30),lel=(-.26,.52,1.08),rel=(.26,.50,1.06),lha=(-.20,.76,1.02),rha=(.18,.74,.98),lkn=(-.15,.10,.50),rkn=(.15,-.02,.49),lft=(-.17,.10,.10),rft=(.17,-.18,.10)),O,T_((.62,-2.55,1.0))@Rz(-1.55),OIL)
    person(pose(lha=(-.30,.36,1.18),rha=(.12,.42,1.30),lel=(-.32,.10,1.12),rel=(.30,.18,1.14),head=(.02,.06,1.66)),O2,T_((-.62,-2.55,1.0))@Rz(.5),ORANGE)
    person(pose(head=(0,.30,1.56),neck=(0,.22,1.42),lsh=(-.19,.2,1.36),rsh=(.19,.2,1.36),lel=(-.25,.40,1.12),rel=(.25,.40,1.12),lha=(-.12,.55,.94),rha=(.12,.55,.94)),O,T_((-.45,-5.6,1.0))@Rz(1.45),OIL)
def boatname(a,b):
    for sd in(1,-1): text(a,.44,lambda u,v:(sd*(1.432-.04*(.3+v)),2.95+(u if sd>0 else -u),3.88+v),NAVY)   # on the wheelhouse side
    text(b,.42,lambda u,v:(u,-7.835,1.02+v));text('VOLDA',.22,lambda u,v:(u,-7.835,.70+v))
# ---------------------------------------------------------------- car ferry
def ferry():
    n,m=nn(60,14),nn(12,5);L=22;half=lambda y:6*(1-.34*(abs(y)/L)**4.2)
    top=lambda y:2.75+.55*(abs(y)/L)**5;keel=lambda y:-1.8+2.5*(abs(y)/L)**5
    def sk(y,s,sd): k=keel(y);e=.13+.75*(abs(y)/L)**4;return (sd*half(y)*max(.0,s)**e,y*(1-.05*(1-s)*(abs(y)/L)**6),k+(top(y)-k)*s)
    ys=[-L+2*L*i/n for i in range(n+1)]
    for sd in(1,-1):
        add([sk(y,j/m,sd) for y in ys for j in range(m+1)],[[i*(m+1)+j,(i+1)*(m+1)+j,(i+1)*(m+1)+j+1,i*(m+1)+j+1][::sd] for i in range(n) for j in range(m)],STEEL)
        pipe([(sk(y,.80,sd)[0]+sd*.05,y,sk(y,.80,sd)[2]) for y in ys[1:-1]],.17,PLAST,8);pipe([(sd*half(y),y,top(y)) for y in ys],.09,TRIMW,8)
        vi=[];[vi.extend([(sd*(half(y)-.12),y,top(y)),(sd*(half(y)-.12),y,1.9)]) for y in ys];add(vi,[[2*i,2*i+2,2*i+3,2*i+1] for i in range(n)],WHITE);[box((sd*(half(y)-.22),y,2.32),(.18,.09,.8),WHITE,.02) for y in[-20.5+1.37*i for i in range(31)] if abs(y)>9]
        for y in(-19.6,-15,15,19.6): bollard((sd*(half(y)-.75),y,1.9),.5,.10)
        [fender((sk(y,.62,sd)[0]+sd*.16,y,1.15),OX(1),.62) for y in(-13,-6.5,6.5,13)]
    for e in(1,-1):
        y=e*L;add([sk(y,j/m,s) for s in(-1,1) for j in range(m+1)],[[j,m+1+j,m+2+j,j+1][::-e] for j in range(m)],STEEL)
        # car ramp, raised, with its rams
        R=T_((0,e*21.6,2.05))@(Rx(1.02) if e>0 else Rz(math.pi)@Rx(1.02));box(R@V((0,1.7,0)),(6.3,3.5,.20),GREY,.04,R.to_quaternion().to_matrix().to_4x4());box(R@V((0,3.52,-.05)),(6.3,.28,.10),TRIMW,.03,R.to_quaternion().to_matrix().to_4x4());q=R.to_quaternion().to_matrix().to_4x4()
        for i in range(9): box(R@V((0,.3+i*.37,.115)),(5.9,.05,.035),METAL,0,q)
        for i in range(8): box(R@V((-2.8+i*.8,1.7,-.16)),(.10,3.3,.16),GREY,.01,q)
        for s in(1,-1): tube((s*3.35,e*19.6,2.5),R@V((s*3.2,2.1,0)),.10,GREY,10);tube(R@V((s*3.2,1.0,.1)),R@V((s*3.2,2.1,0)),.055,CHROME,8);box((s*3.55,e*20.2,3.0),(.5,1.5,2.2),WHITE,.08);lamp((s*3.55,e*20.6,4.3),(0,e,-.4),.17)
    P=[[],[]];[(P[0].append((-half(y)+.12,y,1.9)),P[1].append((half(y)-.12,y,1.9))) for y in ys];add(P[0]+P[1],[[i,n+1+i,n+2+i,i+1] for i in range(n)],DPAINT)
    for x in(-1.55,1.55): [box((x,y,1.912),(.10,1.5,.012),MARK,0) for y in[-20+2.6*i for i in range(16)]]
    # casing round the car deck, open arches
    A,B=-11.4,12.4;K=9;w=(B-A)/K
    for sd in(1,-1):
        X=sd*5.72
        for i in range(K+1): y=A+w*i;box((X,y,4.05),(.30,.62,4.4),WHITE,.10)
        box((X,(A+B)/2,5.85),(.30,B-A,.95),WHITE,.05);box((X,(A+B)/2,2.45),(.30,B-A,1.15),WHITE,.05)
        for i in range(K):
            y=A+w*(i+.5)
            for a,b in((1,1),(-1,1),(1,-1),(-1,-1)):   # rounded corners of the openings
                cy,cz=y+a*(w/2-.31),(5.375 if b>0 else 3.025);r_=.42;q=[(cy,cz)]+[(cy-a*r_*(1-math.sin(t)),cz-b*r_*(1-math.cos(t))) for t in[0,.39,.785,1.18,1.571]];v=[(X+s*.15,p,z) for s in(1,-1) for p,z in q];c=len(q);add(v,[list(range(c)),[c+k for k in range(c)][::-1]]+[[k,k+1,c+k+1,c+k] for k in range(1,c-1)],WHITE)
            for z in(3.35,3.68): tube((X,y-w/2,z),(X,y+w/2,z),.028,TRIMW,6)
        pipe([(X+sd*.17,A,2.98),(X+sd*.17,B,2.98)],.05,TRIM,6);box((X+sd*.155,(A+B)/2,5.85),(.012,B-A-.1,1.0),TRIM,0)
        for y in(-7,4): box((sd*5.0,y,3.9),(1.0,2.6,4.1),WHITE,.08);door((sd*4.49,y,3.0),OX(-sd),1.95,.8,TRIM)
    slab(rplan(6.0,A-.5,B+.5,.5),6.30,6.52,WHITE,DPAINT);[tube((x,y,6.27),(x,y+1.4,6.27),.05,LAMP,6) for x in(-3.1,0,3.1) for y in(-9,-4,1,6,10)]
    for x in(-3.1,3.1): [box((x,y,6.2),(.16,.5,.2),GREY,.02) for y in range(-10,12,3)]
    # lounge with panoramic windows, seats and passengers
    cabin(5.35,-7.2,10.6,6.52,7.30,8.70,9.10,0,.0,6,12,5,WHITE,.075,.55);box((0,1.7,6.56),(10.4,17.4,.05),SEAT,0)
    for x in(-3.9,-2.2,2.2,3.9):
        for i in range(11): y=-5.6+i*1.45;box((x,y,6.98),(1.35,.5,.14),NAVY,.05);box((x,y-.26,7.42),(1.35,.12,.80),NAVY,.05)
    box((0,1.5,7.7),(2.2,5.2,2.3),WARM,.05);box((0,-3.4,7.05),(1.8,1.2,1.0),RUST,.05)
    random.seed(8)
    for i in range(15):
        x=random.choice((-3.9,-2.2,2.2,3.9))+random.choice((-.33,.33));y=-5.6+random.randrange(11)*1.45;c=random.choice((NAVY,RUST,GREY,OIL,TRIMW,SEAT));tube((x,y,7.05),(x,y-.03,7.52),.19,c,9,.17);ball((x,y,7.78),.12,SKIN,(.9,1,1.15),10);ball((x,y-.03,7.83),.125,random.choice((ROPE,RUST,SEAT)),(.92,1,1),9)
    door((-3.0,-7.2,7.62),BY,1.95,.85,TRIM)
    slab(rplan(5.75,-8.0,11.2,.5),9.10,9.30,WHITE,DPAINT)
    # sun deck: rails, stairs, rafts, boat and davit
    R=[(5.6,-7.8,9.3),(5.6,11.0,9.3),(-5.6,11.0,9.3),(-5.6,-7.8,9.3),(5.6,-7.8,9.3)];rail(R,1.02,.026,TRIMW,post=1.55);R=[(5.85,A-.3,6.52),(-5.85,A-.3,6.52)];rail(R,1.02,.026,TRIMW,post=1.45);[rail([(s*5.85,A-.3,6.52),(s*5.85,-7.4,6.52)],1.02,.026,TRIMW,post=1.4) for s in(1,-1)];rail([(5.85,B+.3,6.52),(-5.85,B+.3,6.52)],1.02,.026,TRIMW,post=1.45)
    for i in range(12): box((3.0,-10.9+i*.29,6.65+i*.225),(.95,.27,.04),GREY,.01)
    for x in(2.52,3.48): pipe([(x,-11.0,6.55),(x,-7.6,9.25)],.05,TRIMW,6);pipe([(x,-11.0,7.5),(x,-7.7,10.2)],.025,TRIMW,6);[tube((x,-10.9+i*.83,6.62+i*.65),(x,-10.9+i*.83,7.6+i*.65),.02,TRIMW,5) for i in range(5)]
    for sd in(1,-1):
        for y in(6.6,8.4): tube((sd*5.0,y-.62,9.85),(sd*5.0,y+.62,9.85),.33,TRIMW,20);[torus((sd*5.0,y+a,9.85),.335,.022,METAL,BY,20,5) for a in(-.35,0,.35)];[box((sd*5.0,y+a,9.45),(.7,.08,.3),GREY,.02) for a in(-.4,.4)]
        for y in(-2.5,4.6): buoyring((sd*5.62,y,9.85),OX(1),.33)
        for y in(0,2.2): box((sd*4.4,y,9.72),(.45,1.7,.06),DECK,.02);box((sd*4.18,y,9.98),(.06,1.7,.40),DECK,.02,Ry(sd*-.2));[box((sd*4.4,y+a,9.5),(.4,.06,.4),GREY,.01) for a in(-.7,.7)]
    n0=mark();lathe([(.02,-2.0),(.42,-1.75),(.70,-1.0),(.76,.2),(.66,1.2),(.36,1.9),(.02,2.15)],ORANGE,FY@Rz(0),20);v,f,a=parts[n0];parts[n0]=([V((p.x,p.y,min(p.z,.25)*.8)) for p in v],f,a);pipe([(math.sin(t)*.74,.15+math.cos(t)*1.95,.22) for t in[i/20*6.283 for i in range(20)]],.13,PLAST,8,True);box((0,-.3,.45),(.55,.7,.5),PLAST,.08);box((0,-1.85,.35),(.32,.36,.7),PLAST,.08);move(n0,T_((4.6,-4.6,10.15)))
    pipe([(5.0,-6.9,9.3),(5.0,-6.9,11.6),(4.9,-6.2,12.0),(4.6,-4.8,12.1)],.11,WHITE,10);tube((4.6,-4.8,12.05),(4.6,-4.8,10.9),.015,METAL,5);[box((4.6,y,9.5),(1.1,.12,.5),GREY,.03) for y in(-5.8,-3.6)]
    # funnels port and starboard
    for sd in(1,-1):
        p0=rplan(.62,-5.6,-3.2,.42,6);sh=lambda p,x,dy=0:[(a+x,b+dy) for a,b in p];X=sd*2.6
        shell(sh(p0,X),sh(p0,X,-.35),9.3,12.3,WHITE);shell(sh(p0,X,-.17),sh(p0,X,-.23),10.75,11.35,TRIM) if 0 else None;c=[(a*1.02+X,(b+4.4)*1.02-4.4) for a,b in p0];shell([(a,b-.17) for a,b in c],[(a,b-.25) for a,b in c],10.8,11.5,ORANGE);slab([(a,b-.35) for a,b in c],12.25,12.42,PLAST)
        for x in(-.25,.25): pipe([(X+x,-4.7,12.3),(X+x,-4.8,12.8),(X+x,-5.05,13.0)],.13,PLAST,12)
        for i in range(7): box((X+sd*.63,-4.45,9.75+i*.13),(.03,1.3,.05),PLAST,0,Ry(sd*.5))
    # bridge: windows leaning out all round, lit, with a console at each end
    shell(rplan(2.9,-1.4,4.0,.4),rplan(2.9,-1.4,4.0,.4),9.3,10.2,WHITE);slab(rplan(4.3,-2.1,4.7,.5),10.15,10.32,WHITE,GREY);cabin(3.45,-1.5,4.1,10.32,11.0,12.15,12.45,.45,-.12,5,5,5,WHITE,.065,.35,back=.45);slab(rplan(4.2,-2.4,5.0,.55),12.45,12.68,WHITE,DPAINT);pipe([(a,b,12.56) for a,b in rplan(4.21,-2.41,5.01,.55)],.06,TRIM,6,True)
    box((0,1.3,10.36),(6.6,5.3,.04),SEAT,0)
    for e,y in((1,3.6),(-1,-1.0)): box((0,y,10.95),(4.4,.7,.9),GREY,.08);[box((x,y-e*.2,11.52),(.55,.06,.34),PLAST,.02) or box((x,y-e*.245,11.52),(.48,.02,.27),WARM,0) for x in(-1.3,-.65,.65,1.3)]
    person(pose(lha=(-.2,.42,1.05),rha=(.2,.42,1.05)),(NAVY,NAVY,None,SKIN),T_((-.3,2.7,10.38))@M.Scale(1.05,4),TRIMW);person(STAND,(TRIMW,NAVY,None,SKIN),T_((1.5,1.9,10.38))@Rz(.6)@M.Scale(1.05,4))
    rail([(a,b,12.68) for a,b in((3.7,-1.9),(3.7,4.5),(-3.7,4.5),(-3.7,-1.9),(3.7,-1.9))],.6,.02,TRIMW,(.5,.95),1.6)
    tube((0,0,12.6),(0,0,16.4),.14,WHITE,12,.08);ball((0,0,16.55),.16,LAMP);tube((-1.6,0,14.6),(1.6,0,14.6),.05,WHITE,8);[tube((x,0,14.6),(x,0,16.0-abs(x)*.4),.018,TRIMW,5) for x in(-1.5,-.8,.9,1.5)];pipe([(0,.1,12.7),(0,.9,12.7),(0,.1,14.2)],.05,WHITE,8);radar((0,.62,13.9),2.1,.7);radar((0,-.55,15.2),1.4,-.4);dome((2.4,3.0,13.35),.42);dome((-2.4,3.0,13.25),.34);dome((-2.6,-.6,13.0),.22)
    for x in(-1,1): lamp((x*4.0,9.8,9.72),(0,1,-.4),.2);lamp((x*4.0,-7.3,9.72),(0,-1,-.6),.2);lamp((x*3.2,4.7,12.95),(0,1,-.2),.16)
    # cars on the open deck
    random.seed(3);q0=vkit.Q;vkit.Q=min(q0,.34);far_=q0<.4
    for i in range(7):
        for x in(-3.2,0,3.2):
            y=-15.4+i*5.0
            if abs(y)<17 and random.random()<.85 and not(-9<y<-5 and x>2 and 0):
                n0=mark();(box((0,0,.72),(1.75,4.1,.62),ORANGE,0),box((0,-.35,1.25),(1.45,2.3,.5),GLASS,0)) if far_ else vroad.car(random.choice((1,2)));c=random.choice((ORANGE,TRIMW,METAL,TRIM,ROPE,NAVY,GREY,RUST));k=random.choice((1,1,-1));M_=T_((x+random.uniform(-.12,.12),y+random.uniform(-.2,.2),1.92))@(M() if k>0 else M())
                for j in range(n0,len(parts)):
                    v,f,a=parts[j]
                    if a==ORANGE: parts[j]=(v,f,c)
                    if a==SNOW and i>1: parts[j]=([V((0,0,-9))]*len(v),[],a)
                for wx in(-.8,.8):
                    for wy in(1.35,-1.35): tube((wx-.1,wy,.33),(wx+.1,wy,.33),.33,TYRE,12);tube((wx*1.13-.01,wy,.33),(wx*1.13+.01,wy,.33),.2,ALU,10)
                move(n0,M_)
    vkit.Q=q0
def ferryname(a,mat=TRIMW):
    for sd in(1,-1): text(a,.95,lambda u,v:(sd*5.915,.5+(u if sd>0 else -u),5.52+v),mat)
    text(a,.62,lambda u,v:(u,-7.24,8.83+v*.6),ROPE)
# ---------------------------------------------------------------- hull for the working boats
def hullgen(L,B,keel,rl,dk,flare=.75,NT=52,NS=14,rake=.09,e0=.3,mat=STEEL,cap=TRIM):
    NT,NS=nn(NT,12),nn(NS,4);bm_=lambda t:B*(.86+.14*math.sin(min(t/.4,1)*math.pi/2)) if t<.6 else max(.02,B*(1-((t-.6)/.4)**2.3))
    def h(t,s,sd): k=keel*(1-max(0,(t-.86)/.14)**2*.7);return (sd*bm_(t)*s**(e0+flare*max(0,(t-.5)/.5)**1.3),(t-.5)*L+rake*L*s*max(0,(t-.65)/.35)**3,k+(rl(t)-k)*s)
    for sd in(1,-1):
        add([h(i/NT,j/NS,sd) for i in range(NT+1) for j in range(NS+1)],[[i*(NS+1)+j,(i+1)*(NS+1)+j,(i+1)*(NS+1)+j+1,i*(NS+1)+j+1][::sd] for i in range(NT) for j in range(NS)],mat);vi=[];w=B*.05
        for i in range(NT+1): t=i/NT;x,y,z=h(t,1,sd);xi=sd*max(0,abs(x)-w);vi+=[(xi,y,z+w*.4),(xi,y,dk(t))]
        add(vi,[[2*i,2*i+2,2*i+3,2*i+1][::sd] for i in range(NT)],WHITE);pipe([(h(i/NT,1,sd)[0]-sd*w*.3,)+h(i/NT,1,sd)[1:] for i in range(NT+1)],w*.55,cap,8)
    vs=[];[vs.extend([(h(i/NT,1,1)[0]*(k/3-1),h(i/NT,1,1)[1],dk(i/NT)) for k in range(7)]) for i in range(NT+1)];add(vs,[[i*7+k,i*7+k+1,(i+1)*7+k+1,(i+1)*7+k] for i in range(NT) for k in range(6)],DPAINT)
    a=[h(0,j/NS,-1) for j in range(NS+1)];b=[h(0,j/NS,1) for j in range(NS+1)];add(a+b,[[j,NS+1+j,NS+2+j,j+1] for j in range(NS)],mat);return h
def rescue():
    h=hullgen(12.5,1.95,-.9,lambda t:1.05+.95*max(0,(t-.4)/.6)**1.7,lambda t:.75+.8*max(0,(t-.4)/.6)**1.7,cap=ORANGE);z0=.8
    for sd in(1,-1):
        P=[h(i/44,.95,sd) for i in range(0,45)];pipe([(x+sd*.07,y,z) for x,y,z in P],.17,PLAST,12);pipe([(x+sd*.235,y,z) for x,y,z in P],.022,TRIMW,5)
        rail([(h(t,1,sd)[0]-sd*.12*(t<.97),h(t,1,sd)[1],h(t,1,sd)[2]+.05) for t in[.1+.9*i/10 for i in range(11)]],.72,.019,CHROME,(.45,.95),1.1)
        for y in(-1.2,.2,1.5): glazed((sd*1.345,y,1.95),.6,.34,OX(sd),.05,PLAST)
        for t in(.08,.62): bollard((h(t,1,sd)[0]-sd*.35,h(t,1,sd)[1],z0),.3,.05)
        buoyring((sd*1.18,-1.35,2.75),OX(1),.28);lamp((sd*.8,-1.0,3.72),(0,-1,-.6),.12);lamp((sd*.72,2.15,3.72),(0,1,-.15),.12);box((sd*.85,.6,3.68),(.3,.12,.10),NAVY,.03)
    shell(rplan(1.36,-1.9,2.75,.35),rplan(1.30,-1.85,2.35,.35),.8,2.40,ORANGE);slab(rplan(1.33,-1.88,2.38,.35),2.36,2.46,ORANGE,GREY)
    cabin(1.18,-.95,1.95,2.46,2.72,3.30,3.52,-.42,.12,4,3,2,ORANGE,.055,.22);slab(rplan(1.22,-1.35,1.85,.25),3.50,3.62,TRIMW,TRIMW);box((0,.5,2.5),(2.0,2.6,.04),PLAST,0);box((0,1.35,2.72),(1.8,.45,.45),PLAST,.06);[box((x,1.3,2.98),(.42,.04,.22),WARM,.01,Rx(-.2)) for x in(-.5,.0,.5)]
    for x in(-.45,.45): box((x,.45,2.78),(.46,.46,.12),SEAT,.05);box((x,.22,3.05),(.46,.10,.5),SEAT,.05);person(SIT,(OIL,OIL,None,SKIN),T_((x,.38,2.66))@M.Scale(.88,4),TRIMW)
    tube((0,.1,3.6),(0,-.15,5.5),.06,TRIMW,12);box((0,0,4.5),(1.7,.10,.08),TRIMW,.03);radar((0,.12,4.95),1.15,.4);ball((0,-.15,5.6),.09,LAMP);dome((-.6,-.7,4.0),.2);[tube((x,-.5,3.6),(x*1.05,-.9,6.1),.012,TRIMW,5,.005) for x in(-.95,.75)];[ball((x,.3,3.75),.09,NAVY,(1,1,1.2),12) for x in(-.35,.35)]
    door((.45,-1.9,1.62),BY,1.4,.62,TRIMW);box((0,-4.3,1.05),(1.7,1.5,.5),ORANGE,.08);[box((x,-4.3,1.33),(.62,1.1,.05),GREY,.02) for x in(-.4,.4)];coil((-.7,-3.0,.82),.28,4);box((0,-5.7,1.7),(2.3,.10,.10),CHROME,.02);[tube((x,-5.7,.8),(x,-5.7,1.7),.05,CHROME,8) for x in(-1.1,1.1)]
    O=(OIL,OIL,PLAST,ORANGE);person(pose(lha=(-.42,.34,.98),lel=(-.34,.1,1.12)),O,T_((.62,-2.6,.8))@Rz(-.7),TRIMW);person(pose(rha=(.42,.30,1.02),rel=(.34,.1,1.14)),O,T_((-.6,-3.4,.8))@Rz(2.4),TRIMW)
def freighter():
    up=lambda t:1.9*min(1,max(0,(t-.85)/.02));h=hullgen(66,5.6,-3.2,lambda t:4.4+up(t)+1.2*max(0,(t-.8)/.2)**2,lambda t:3.5+up(t)+1.0*max(0,(t-.8)/.2)**2,rake=.05,e0=.12,NT=80);random.seed(9)
    for sd in(1,-1):
        rail([(h(t,1,sd)[0]-sd*.2,h(t,1,sd)[1],h(t,1,sd)[2]+.1) for t in[.88+.12*i/6 for i in range(7)]],1.0,.035,TRIMW,(.33,.64,.95),1.6,5);pipe([(h(i/60,.72,sd)[0]+sd*.06,)+h(i/60,.72,sd)[1:] for i in range(2,56)],.12,STEEL,6)
        x,y,z=h(.94,.72,sd);tube((x-sd*.1,y,z),(x+sd*.2,y,z),.4,METAL,16);box((x+sd*.32,y,z-.9),(.16,1.3,.4),METAL,.08);box((x+sd*.3,y,z-.4),(.16,.22,1.2),METAL,.05)
    for z,w,l0,l1,hh in((3.5,4.8,-30.3,-20.8,2.75),(6.25,4.8,-30.3,-20.8,2.75),(9.0,4.5,-29.2,-21.2,2.75),(11.75,4.2,-28.4,-21.4,.55)):
        shell(rplan(w,l0,l1,.3),rplan(w,l0,l1,.3),z,z+hh,WHITE);slab(rplan(w+.35,l0-.4,l1+.35,.3),z+hh-.08,z+hh+.10,WHITE,DPAINT)
        if hh>1:
            for sd in(1,-1): [glazed((sd*w,y,z+1.6),.6,.62,OX(sd),.09) for y in[l0+1.1+i*1.5 for i in range(int((l1-l0-1.2)/1.5)+1)]]
            [glazed((x,l1,z+1.6),.7,.66,FY,.09) for x in(-3.2,-1.6,0,1.6,3.2)];[glazed((x,l0,z+1.6),.6,.6,BY,.09) for x in(-3,3)];rail([(w+.25,l0-.3,z+hh+.1),(w+.25,l1+.2,z+hh+.1)],1.0,.03,TRIMW,post=1.7,n=5);rail([(-w-.25,l0-.3,z+hh+.1),(-w-.25,l1+.2,z+hh+.1)],1.0,.03,TRIMW,post=1.7,n=5);rail([(w+.25,l0-.3,z+hh+.1),(-w-.25,l0-.3,z+hh+.1)],1.0,.03,TRIMW,post=1.9,n=5)
    slab(rplan(6.1,-26.2,-22.6,.3),12.30,12.48,WHITE,GREY);cabin(4.0,-27.2,-21.7,12.4,13.35,14.65,15.05,.35,.02,8,5,3,WHITE,.09,.3,wmat=None);slab(rplan(4.4,-27.7,-20.8,.35),15.05,15.27,TRIM,TRIM);box((0,-22.4,13.1),(6.4,.8,1.2),GREY,.08);[box((x,-22.75,13.8),(.7,.06,.42),WARM,0) for x in(-2.2,-1.1,1.1,2.2)];person(STAND,(NAVY,NAVY,None,SKIN),T_((0,-23.6,12.5))@M.Scale(1.1,4));[lamp((s*3.6,-20.9,15.6),(0,1,-.5),.32) or lamp((s*3.2,-29.6,12.9),(0,-1,-.6),.28) for s in(1,-1)]
    p=rplan(1.3,-30.2,-27.6,.7,6);shell(p,[(a,b-.5) for a,b in p],11.8,16.6,ORANGE);shell([(a*1.02,b*1.0-.25) for a,b in p],[(a*1.02,b-.38) for a,b in p],14.2,15.4,TRIMW);slab([(a,b-.5) for a,b in p],16.5,16.8,PLAST);[tube((x,-29.3,16.6),(x,-29.5,17.7),.28,PLAST,12) for x in(-.5,.5)]
    tube((0,-24,15.2),(0,-24,20.4),.16,WHITE,12,.10);tube((-1.9,-24,18.4),(1.9,-24,18.4),.07,WHITE,8);ball((0,-24,20.6),.2,LAMP);radar((0,-23.6,17.2),3.2,.6);radar((0,-24.4,19.2),2.0,-.5);dome((2.6,-25,16.1),.55);dome((-2.6,-25,16.0),.42)
    for sd in(1,-1): lathe([(.05,-2.6),(.7,-2.3),(1.0,-1.2),(1.02,1.2),(.7,2.2),(.05,2.6)],ORANGE,T_((sd*5.3,-25.5,10.6))@FY,16);box((sd*5.3,-26.3,11.4),(1.0,1.3,.7),ORANGE,.15);[pipe([(sd*4.7,y,9.2),(sd*4.7,y,12.2),(sd*5.4,y,12.5)],.10,WHITE,8) for y in(-27.4,-23.6)]
    # hatch coamings and containers with pressed sides and door gear
    box((0,.9,3.95),(10.0,40.0,.9),GREY,.06)
    for r in range(6):
        for c in range(4):
            for k in range(random.choice((1,2,2,3))):
                x,y,z=-3.75+c*2.5,-15.5+r*6.4,5.72+k*2.62;mt=random.choice((ORANGE,TRIM,RUST,TRIMW,NAVY,TRIM,RUST,METAL,STONE));box((x,y,z),(2.36,5.98,2.50),mt,.02,seg=1)
                for sx in((1,-1) if c in(0,3) else ()):
                    if (sx>0)!=(c==3): continue
                    [box((x+sx*1.20,y-2.75+i*.306,z),(.05,.15,2.22),mt,0) for i in range(nn(19,1))]
                for s in(1,-1): [box((x+s*1.17,y+e*2.98,z),(.14,.14,2.60),mt,0) for e in(1,-1)];[box((x+s*1.17,y,z+e*1.25),(.13,6.0,.12),mt,0) for e in(1,-1)]
                for q in(-.75,-.28,.28,.75): tube((x+q,y-3.03,z-1.1),(x+q,y-3.03,z+1.1),.028,ALU,5)
                [box((x,y-2.6+i*.35,z+1.265),(2.1,.16,.05),mt,0) for i in range(nn(16,1))]
    for x in(-1.2,1.2): tube((x*1.0,26.0,6.4),(x*1.0+.9,26.0,6.4),.42,METAL,16)
    box((0,24.2,6.3),(2.6,1.8,1.2),GREY,.12);tube((0,27.4,5.8),(0,27.4,14.8),.2,WHITE,12,.10);ball((0,27.4,15.1),.2,LAMP);[bollard((s*2.6,25.0,5.5),.8,.18) for s in(1,-1)]
def far(fn,q):
    def f(): vkit.Q=q;fn();vkit.Q=1.0
    return f
import vkit as K_
def job(name,fn,**k): return lambda:(fn(),finish(name,**k))[1]
JOBS={'boat':job('boat',boat,SC=2000,AOD=2.0,cell=.45),'boat_lo':job('boat_lo',far(boat,.3),SC=2000,AOD=2,cell=0,rays=20),'ferry':job('ferry',ferry,SC=1000,AOD=3.2,cell=1.2),'ferry_lo':job('ferry_lo',far(ferry,.2),SC=1000,AOD=4,cell=0,rays=20),
 'rescue':job('rescue',rescue,SC=3000,AOD=1.6,cell=.5),'rescue_lo':job('rescue_lo',far(rescue,.3),SC=3000,AOD=2,cell=0,rays=20),'freighter':job('freighter',freighter,SC=800,AOD=5,cell=2),'freighter_lo':job('freighter_lo',far(freighter,.15),SC=800,AOD=6,cell=0,rays=16),
 'boatname':job('boatname',lambda:boatname('M-68-VD','NIGHT HAUL'),SC=2000,cell=0,rays=8),'karename':job('karename',lambda:boatname('M-13-VD','KÅRE'),SC=2000,cell=0,rays=8),
 'ferryname':job('ferryname',lambda:ferryname('FOLKESTAD'),SC=1000,cell=0,rays=8),'solveigname':job('solveigname',lambda:ferryname('SOLVEIG',NAVY),SC=1000,cell=0,rays=8)}
