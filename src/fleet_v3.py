import re
src=open('boat.py').read()
i=src.index('# hull\n');j=src.index('# merge\n');head=src[:i];merge=src[j:]
merge='\n'.join(l for l in merge.split('\n') if not l.startswith('hull=[') and not l.startswith('bpy.ops.wm.save') and not l.startswith('open('))
merge=merge.replace('2.2)','AOD)').replace('/2.2)','/AOD)').replace('P*2000','P*SC')
HG='''
def hullgen(L,B,keel,rail,deck,flare=.75,NT=44,NS=12,rake=.09,e0=.3):
    beam=lambda t:B*(.86+.14*math.sin(min(t/.4,1)*math.pi/2)) if t<.6 else max(.02,B*(1-((t-.6)/.4)**2.3))
    def hp(t,s,sd,ins=0):
        k=keel*(1-max(0,(t-.86)/.14)**2*.7);z=k+(rail(t)-k)*s;e=e0+flare*max(0,(t-.5)/.5)**1.3
        return (sd*max(0,beam(t)*s**e-ins),(t-.5)*L+rake*L*s*max(0,(t-.65)/.35)**3,z)
    for sd in(1,-1):
        vs=[hp(i/NT,j/NS,sd) for i in range(NT+1) for j in range(NS+1)];q=lambda i,j:i*(NS+1)+j
        fs=[[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)] for i in range(NT) for j in range(NS)]
        add(vs,[f if sd>0 else f[::-1] for f in fs],HULL,True)
        vi=[];w=B*.05
        for i in range(NT+1):
            t=i/NT;x,y,z=hp(t,1,sd);xi=sd*max(0,abs(x)-w);vi+=[(x,y,z),(x,y,z+w*.6),(xi,y,z+w*.6),(xi,y,deck(t))]
        for a,m in((0,TRIM),(1,TRIM),(2,WHITE)):
            f=[[i*4+a,(i+1)*4+a,(i+1)*4+a+1,i*4+a+1] for i in range(NT)];add(vi,f if sd>0 else [q[::-1] for q in f],m)
    vs=[];fs=[]
    for i in range(NT+1):
        t=i/NT;x,y,_=hp(t,1,1);vs+=[(x*(k/3-1),y,deck(t)) for k in range(7)]
    for i in range(NT):
        for k in range(6):fs.append([i*7+k,i*7+k+1,(i+1)*7+k+1,(i+1)*7+k])
    add(vs,fs,DECK,False)
    a=[hp(0,j/NS,-1) for j in range(NS+1)];b=[hp(0,j/NS,1) for j in range(NS+1)]
    add(a+b,[[j,NS+1+j,NS+2+j,j+1] for j in range(NS)],HULL)
    return hp
def pane(c,s,ax,sg):  # flat window: s=(w,h)
    x,y,z=c;d=.04*sg
    box((x+d,y,z) if ax=='x' else (x,y+d,z),(.08,s[0],s[1]) if ax=='x' else (s[0],.08,s[1]),GLASS,0)
def fl2(c,d,r=.16):
    c=V(c);d=V(d).normalized();tube(c-d*r,c+d*r*.8,r*.6,METAL,8,r);tube(c+d*r*.8,c+d*r,r*.9,LAMP,8)
'''
RESCUE='''
AOD=2.2;SC=2000
hp=hullgen(12.5,1.95,-.9,lambda t:1.05+.95*max(0,(t-.4)/.6)**1.7,lambda t:.75+.8*max(0,(t-.4)/.6)**1.7)
for sd in(1,-1):
    for i in range(1,40): 
        a=hp(i/44,.93,sd);b=hp((i+1)/44,.93,sd);tube((a[0]+sd*.05,a[1],a[2]),(b[0]+sd*.05,b[1],b[2]),.14,ROPE,7)
box((0,.4,1.7),(2.7,4.6,1.7),ORANGE,.18,taper=(.86,0));box((0,.7,2.85),(2.2,3.0,1.0),ORANGE,.14,taper=(.84,-.35));box((0,.6,3.4),(2.15,2.9,.1),WHITE,.03)
for sd in(1,-1):
    for y in(-.2,.6,1.4): pane((sd*1.02,y,2.9),(.62,.5),'x',sd)
    for y in(-.9,.3,1.5): pane((sd*1.26,y,1.95),(.4,.3),'x',sd)
    fl2((sd*.8,-.9,3.5),(0,-1,-.6));fl2((sd*.7,2.0,3.5),(0,1,-.15))
    prev=None
    for i in range(4,43,4):
        x,y,z=hp(i/44,1,sd);x-=sd*.1*(abs(x)>.2);p=V((x,y,z+.7));tube((x,y,z),p,.022,WHITE,5)
        if prev: tube(prev,p,.022,WHITE,5);tube(prev-V((0,0,.33)),p-V((0,0,.33)),.016,WHITE,5)
        prev=p
for x in(-.65,0,.65): pane((x,2.12,2.9),(.55,.5),'y',1);pane((x,-.8,2.9),(.5,.4),'y',-1)
tube((0,.2,3.4),(0,-.1,5.6),.07,WHITE);box((0,0,4.5),(1.7,.12,.1),WHITE,.02);box((0,.1,4.9),(1.1,.14,.13),WHITE,.03,M.Rotation(.4,4,'Z'));ball((0,-.1,5.7),.1,LAMP)
for x in(-1.0,.7): tube((x,-.4,3.4),(x*1.05,-1,6.2),.014,METAL,4)
box((0,-4.2,1.0),(1.8,1.5,.6),TRIM,.06);torus((0,-2.6,1.35),.33,.08,ORANGE,rx(math.pi/2) if 0 else M.Rotation(math.pi/2,4,'X'),20,7,cols=WHITE)
'''
FREIGHT='''
AOD=6;SC=400
hp=hullgen(66,5.6,-3.2,lambda t:4.4+(1.9 if t>.86 else 0)+1.2*max(0,(t-.8)/.2)**2,lambda t:3.5+(1.9 if t>.86 else 0)+1.0*max(0,(t-.8)/.2)**2,NT=60,NS=10,rake=.05,e0=.12)
box((0,-25.5,6.6),(9.6,9.5,6.2),WHITE,.12);box((0,-25,11.0),(9.0,7.6,2.7),WHITE,.12);box((0,-24.6,13.7),(8.2,5.6,2.6),WHITE,.1);box((0,-24.6,15.1),(12.2,4.6,.22),TRIM,.05);box((0,-24.6,12.45),(12.4,3.2,.5),WHITE,.05)
for i in range(7): pane((-3.4+i*1.13,-21.78,13.9),(.9,1.1),'y',1)
for sd in(1,-1):
    for i in range(4): pane((sd*4.12,-26.6+i*1.3,13.9),(1.0,1.0),'x',sd)
    for z in(5.6,7.8,11): 
        for i in range(5): pane((sd*(4.8 if z<10 else 4.5),-29+i*1.7,z),(.5,.6),'x',sd)
    fl2((sd*3.6,-21.6,15.6),(0,1,-.55),.35);fl2((sd*3,-29,12.8),(0,-1,-.7),.3)
for z in(5.6,7.8,11): 
    for x in(-3,-1.2,1.2,3): pane((x,-20.72 if z<10 else -21.18,z),(.6,.6),'y',1)
tube((0,-28.8,9.7),(0,-29.2,17),1.15,ORANGE,16);tube((0,-29.2,16.4),(0,-29.22,17.4),1.2,METAL,16)
tube((0,-24,15.1),(0,-24,20.5),.16,WHITE);box((0,-24,18.4),(3.4,.2,.2),WHITE,.03);ball((0,-24,20.6),.22,LAMP)
random.seed(9)
for r in range(6):
    for c in range(4):
        for k in range(random.choice((1,2,2,3))):
            y=-15.5+r*6.4;x=-3.75+c*2.5
            m=random.choice((ORANGE,TRIM,RUST,WHITE,HULLC,TRIM,RUST));box((x,y,4.95+k*2.6),(2.4,6.05,2.55),m,.05)
            for q in range(5):
                yy=y-2.5+q*1.25
                for sx in(1,-1): box((x+sx*1.215,yy,4.95+k*2.6),(.06,.22,2.2),m,0)
box((0,24.8,6.4),(3,2.4,1.3),RUST,.1);tube((0,27,5.8),(0,27,15),.2,WHITE,8,.1);ball((0,27,15.1),.22,LAMP)
for y in(-9,10): 
    tube((0,y-3.2 if y<0 else y-.4,4),(0,y-3.2 if y<0 else y-.4,14),.45,TRIM,10)
'''.replace('HULLC','NET')
LIGHT='''
AOD=5;SC=500
from mathutils import noise
ROCK=11
def rock(c,r,s,sub,seed):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in bm.verts:
        p=v.co.copy();n=noise.fractal(p*1.7+V((seed,0,0)),.9,2.1,5);c2=noise.cell(p*3.1+V((0,seed,0)))
        q=p*(1+.34*n+.13*c2);z=q.z*s[2]*r;st=1.1;z=z*.45+.55*(math.floor(z/st)+min(1,(z/st%1)*2.2))*st
        v.co=V((q.x*s[0]*r,q.y*s[1]*r,z))
    frombm(bm,ROCK,False,M.Translation(c))
rock((0,0,-1.5),17,(1.15,.95,.55),5,3.1)
for a,d,r in((.5,21,5),(1.7,19,4),(2.9,23,5.5),(4.0,20,3.6),(5.2,22,4.6)): rock((math.cos(a)*d,math.sin(a)*d,-1),r,(1.1,1,.7),3,a*7)
top=[v for p in parts for v in p[0] if v.x**2+v.y**2<9];zt=max(v.z for v in top);b=zt-1.6
print('rock top',zt)
n=28
def ring(z0,z1,r0,r1,m): tube((0,0,z0),(0,0,z1),r0,m,n,r1)
ring(b,b+1.4,3.1,2.9,RUST)
H=17;R=lambda u:2.5-.95*u
for i in range(6): ring(b+1.4+H*i/6,b+1.4+H*(i+1)/6,R(i/6),R((i+1)/6),ORANGE if i in(1,4) else WHITE)
z=b+1.4+H
ring(z,z+.35,1.7,2.4,METAL);ring(z+.35,z+.5,2.4,2.4,METAL);ring(z+.5,z+1.1,1.25,1.25,WHITE);ring(z+1.1,z+2.9,1.0,1.0,LAMP);ring(z+2.9,z+3.05,1.5,1.5,TRIM);ring(z+3.05,z+4.2,1.45,.12,TRIM);tube((0,0,z+4.2),(0,0,z+5.6),.05,METAL)
for i in range(16):
    a=i/16*2*math.pi;a2=(i+1)/16*2*math.pi;p=V((2.3*math.cos(a),2.3*math.sin(a),z+.5));q=V((2.3*math.cos(a2),2.3*math.sin(a2),z+.5))
    tube(p,p+V((0,0,1)),.03,METAL,4)
    for h in(.5,1): tube(p+V((0,0,h)),q+V((0,0,h)),.025,METAL,4)
    if i%2==0: tube((1.12*math.cos(a),1.12*math.sin(a),z+1.1),(1.12*math.cos(a),1.12*math.sin(a),z+2.9),.05,METAL,4)
for u,a in((.25,-1.2),(.5,.4),(.75,-1.2),(.3,2.4)):
    r=R(u);box((r*math.cos(a),r*math.sin(a),b+1.4+H*u),(.18,.55,.9),GLASS,0,M.Rotation(a,4,'Z'))
box((5.6,-1,zt-1.2),(5,3.6,3.4),WHITE,.05);
add([(2.9,-3.1,zt+.45),(8.3,-3.1,zt+.45),(8.3,1.1,zt+.45),(2.9,1.1,zt+.45),(2.9,-1,zt+2.1),(8.3,-1,zt+2.1)],[[0,1,5,4],[2,3,4,5],[1,2,5],[3,0,4],[3,2,1,0]],TRIM)
for x in(4.4,6.8): pane((x,-2.8,zt-.4),(.7,.9),'y',-1);pane((x,.8,zt-.4),(.7,.9),'y',1)
'''
FERRY='''
AOD=5;SC=500
hp=hullgen(44,6,-1.8,lambda t:2.6+.8*max(0,(t-.75)/.25)**2,lambda t:1.8+.6*max(0,(t-.75)/.25)**2,NT=44,NS=8,rake=.04,e0=.12)
for sd in(1,-1):
    box((sd*5.1,-1,4.0),(.9,30,4.2),WHITE,.08)
    for i in range(12): pane((sd*5.55,-14+i*2.3,4.6),(1.3,.8),'x',sd)
box((0,-1,6.4),(11.6,31,.4),TRIM,.05);box((0,-1,7.9),(9.6,20,2.7),WHITE,.12)
for sd in(1,-1):
    for i in range(12): pane((sd*4.8,-9.6+i*1.6,8.1),(1.25,1.1),'x',sd)
    fl2((sd*4,9.3,9.6),(0,1,-.4),.25);fl2((sd*4,-11.3,9.6),(0,-1,-.5),.25);box((sd*5.2,-6,7.3),(.9,4,1.1),ORANGE,.2)
box((0,-1,9.35),(10.4,21,.2),TRIM,.04);box((0,0,10.6),(7.4,5,2.3),WHITE,.1);box((0,0,11.85),(8,5.6,.2),TRIM,.04)
for i in range(6):
    for sg in(1,-1): pane((-3.1+i*1.24,sg*2.5,10.8),(1.05,1.1),'y',sg)
for sd in(1,-1):
    for i in range(3): pane((sd*3.7,-1.5+i*1.5,10.8),(1.2,1.1),'x',sd)
tube((0,-7,9.4),(0,-7.3,13),.9,ORANGE,14);tube((0,0,11.9),(0,0,16.5),.12,WHITE);ball((0,0,16.6),.2,LAMP)
random.seed(3)
for i in range(6):
    for x in(-3,0,3):
        if random.random()<.8: box((x,-15+i*5.2,2.6),(1.8,4.2,1.4),random.choice((ORANGE,WHITE,METAL,TRIM)),.25)
'''
out=[]
for name,code in(('rescue',RESCUE),('freighter',FREIGHT),('light',LIGHT),('ferry',FERRY)):
    g={};exec(head+HG+code+merge,g)
    P=g['P'];out.append('%s:{verts:%d,idx:%d,sc:%d,data:"%s"}'%(name,len(P),len(g['tri']),g['SC'],__import__('base64').b64encode(g['b']).decode()))
    print(name)
open('site/fleet.js','w').write('// Modelled in Blender by script. uint32 index, int16 pos/sc, int8 normal, uint8 AO, uint8 material\nwindow.FLEET={\n'+',\n'.join(out)+'};\n')
