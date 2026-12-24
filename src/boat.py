import bpy, bmesh, math, random, base64, json
import numpy as np
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
HULL,WHITE,DECK,METAL,ROPE,GLASS,LAMP,ORANGE,RUST,TRIM,NET=range(11)
parts=[]
def add(verts,faces,mat,smooth=False): parts.append(([V(v) for v in verts],faces,mat,smooth))
def frombm(bm,mat,smooth,m=M()):
    bm.verts.index_update(); add([m@v.co for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],mat,smooth); bm.free()
def box(c,s,mat,bev=.03,rot=None,taper=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
        if taper and v.co.z>0: v.co.x*=taper[0]; v.co.y+=taper[1]*(1 if v.co.y>0 else 0)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=1,affect='EDGES')
    frombm(bm,mat,False,M.Translation(c)@(rot or M()))
def tube(a,b,r,mat,n=7,r2=None):
    a,b=V(a),V(b); d=b-a
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r2 or r,depth=d.length)
    frombm(bm,mat,True,M.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
def ball(c,r,mat,s=(1,1,1)):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=r)
    frombm(bm,mat,True,M.Translation(c)@M.Diagonal((*s,1)))
def torus(c,R,r,mat,rot=M(),n=18,k=7,cols=None):
    vs=[];fs=[];alt=[]
    for i in range(n):
        for j in range(k):
            a=i/n*2*math.pi;b=j/k*2*math.pi
            vs.append(M.Translation(c)@rot@V(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b))))
            f=[i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k]
            (alt if cols and (i*8//n)%2 else fs).append(f)
    add(vs,fs,mat,True)
    if alt: add(vs,alt,cols,True)
def sag(a,b,r,s,mat=ROPE,n=8):
    a,b=V(a),V(b);p=[a.lerp(b,i/n)-V((0,0,s*4*(i/n)*(1-i/n))) for i in range(n+1)]
    for i in range(n): tube(p[i],p[i+1],r,mat,4)
# hull
def beam(t): return 2.1+.4*math.sin(min(t/.5,1)*math.pi/2) if t<.55 else max(.03,2.5*(1-((t-.55)/.45)**2.4))
def rail(t): return 1.75+1.75*max(0,(t-.35)/.65)**1.8+.25*(1-min(t/.3,1))**2
def deckz(t): return rail(t)-.8
def Y(t): return -7.8+15.6*t
NT,NS=56,16
def hp(t,s,side,inset=0):
    k=-1.3+1.0*max(0,(t-.8)/.2)**2; z=k+(rail(t)-k)*s
    e=.32+.75*max(0,(t-.45)/.55)**1.3
    w=max(.0,beam(t)*(s**e)-inset)
    return (side*w,Y(t)+1.5*s*max(0,(t-.6)/.4)**3,z)
for side in(1,-1):
    vs=[hp(i/NT,j/NS,side) for i in range(NT+1) for j in range(NS+1)]
    q=lambda i,j:i*(NS+1)+j
    fs=[[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)] for i in range(NT) for j in range(NS)]
    add(vs,[f if side>0 else f[::-1] for f in fs],HULL,True)
    vi=[];fi=[]
    for i in range(NT+1):
        t=i/NT; x,y,z=hp(t,1,side); xi=side*max(0,abs(x)-.13); d=deckz(t)
        vi+=[(x+side*.05,y,z),(x+side*.05,y,z+.09),(xi-side*.04 if abs(xi)>.04 else 0,y,z+.09),(xi,y,z),(xi*.985,y,d)]
    def F(a,b): 
        r=[[i*5+a,(i+1)*5+a,(i+1)*5+b,i*5+b] for i in range(NT)]
        return r if side>0 else [f[::-1] for f in r]
    add(vi,F(0,1)+F(1,2)+F(2,3),TRIM); add(vi,F(3,4),WHITE)
    for i in range(3,NT-6,3):
        t=i/NT;x,y,z=hp(t,1,side); box((x-side*.2,y,z-.4),(.12,.07,.78),WHITE,0)
# deck + transom
vs=[];fs=[]
for i in range(NT+1):
    t=i/NT;x,y,z=hp(t,1,1);w=max(0,x-.12)
    vs+=[(w*(j/4-1),y,deckz(t)+.05*(1-(j/4-1)**2)) for j in range(9)]
for i in range(NT):
    for j in range(8): fs.append([i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j])
add(vs,fs,DECK,True)
L=[hp(0,j/NS,-1) for j in range(NS+1)];R=[hp(0,j/NS,1) for j in range(NS+1)]
add(L+R,[[j,NS+1+j,NS+2+j,j+1] for j in range(NS)],HULL)
box((0,-7.72,1.6),(4.1,.14,.85),WHITE,0); box((0,-7.76,2.04),(4.3,.26,.1),TRIM,.02)
# cabin
box((0,2.7,2.35),(3.3,4.2,2.3),WHITE,.05); box((0,2.65,3.53),(3.7,4.7,.12),TRIM,.03)
box((0,3.0,4.55),(2.8,2.7,1.95),WHITE,.05,taper=(.94,.3)); box((0,3.1,5.6),(3.3,3.5,.14),TRIM,.04)
def win(c,s,rot=M()):
    box(c,(s[0]+.12,s[1]+.12,s[2]) ,METAL,.02,rot); box(V(c)+rot@V((0,0,.03)),s,GLASS,0,rot)
rx=lambda a:M.Rotation(a,4,'X'); ry=lambda a:M.Rotation(a,4,'Y')
fr=rx(-math.pi/2)
for x in(-.9,0,.9): win((x,4.52,4.85),(.72,.75,.05),M.Rotation(-math.pi/2-.15,4,'X')if False else rx(-math.pi/2+.15))
for sd in(1,-1):
    for y in(2.3,3.2,4.0): win((sd*1.385,y,4.85),(.7,.62,.05),ry(sd*math.pi/2-sd*.045))
    for y in(1.5,2.6,3.7):
        torus((sd*1.67,y,2.75),.2,.045,METAL,ry(math.pi/2),14,5); bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=14,radius=.18); frombm(bm,GLASS,False,M.Translation((sd*1.66,y,2.75))@ry(sd*math.pi/2))
    torus((sd*1.44,1.45,4.0),.33,.085,ORANGE,ry(math.pi/2),24,8,cols=WHITE)
    tube((sd*1.85,.35,3.6),(sd*1.85,.35,4.45),.025,METAL); 
    for z in(4.05,4.45): tube((sd*1.75,.4,z),(sd*1.75,1.7,z),.022,METAL)
for x in(-.75,.75): win((x,1.62,4.85),(.6,.6,.05),rx(math.pi/2))
box((.55,.58,2.2),(.85,.06,1.75),RUST,.03); win((.55,.55,2.65),(.35,.35,.05),rx(math.pi/2)); ball((.88,.5,2.2),.05,METAL)
win((-.8,.58,2.5),(.7,.5,.05),rx(math.pi/2))
# floodlights, bridge gear
def flood(c,dirv):
    c=V(c);d=V(dirv).normalized();tube(c-d*.12,c+d*.1,.09,METAL,10,.17);tube(c+d*.1,c+d*.125,.15,LAMP,10)
for x in(-1.2,1.2): flood((x,1.2,5.75),(0,-1,-.7))
for x in(-1.4,1.4): flood((x,.45,3.45),(0,-1,-.8))
flood((-.7,4.7,5.85),(0,1,-.15)); flood((.7,4.7,5.85),(0,1,-.15))
tube((.9,2.4,5.6),(.9,2.4,6.3),.05,WHITE); box((.9,2.4,6.4),(1.5,.16,.14),WHITE,.04,M.Rotation(.5,4,'Z'))
ball((-.85,2.5,6.05),.38,WHITE,(1,1,.9)); tube((-.85,2.5,5.6),(-.85,2.5,5.9),.12,WHITE)
for x,h in((-1.3,2.6),(1.35,2.1)): tube((x,3.6,5.6),(x,3.45,5.6+h),.018,METAL,5,.008)
tube((-.55,1.55,3.5),(-.55,1.55,6.9),.17,RUST,10); tube((-.55,1.55,6.9),(-.55,1.3,7.2),.18,METAL,10)
# mast, boom, rigging
tube((0,.95,3.5),(0,.85,11),.13,RUST,9,.06); tube((-1,.88,8.6),(1,.88,8.6),.045,RUST); ball((0,.82,11.08),.1,LAMP)
tube((0,.8,8.95),(0,.62,8.95),.12,METAL,9);ball((0,.6,8.92),.1,LAMP)
tube((0,.75,4.3),(0,-5.4,8.2),.1,RUST,8,.06); tip=(0,-5.4,8.2)
box((0,-5.4,8.0),(.14,.22,.34),METAL,.03); tube((0,-5.4,7.9),(0,-5.4,3.6),.02,ROPE,4); torus((0,-5.4,3.5),.1,.03,METAL,ry(math.pi/2),10,5)
sag((0,.87,10.4),tip,.018,.12); sag((0,.87,8.8),(0,-3,6.7),.016,.05)
for sd in(1,-1):
    for y,z in((-.6,1.8),(.3,1.85)): sag((0,.87,9.6),(sd*2.35,y,z),.016,.05,n=5)
    sag(tip,(sd*1.9,-7.3,1.9),.015,.2)
    tube((sd*1.65,-7.2,1.2),(sd*1.35,-7.1,4.2),.09,RUST,8)
sag((0,.87,10.6),(0,9.0,3.6),.018,.35)
for i in range(9):
    p=V((0,.87,10.6)).lerp(V((0,9,3.6)),(i+1)/10); 
tube((-1.45,-7.1,4.2),(1.45,-7.1,4.2),.1,RUST,8)
for x in(-.7,.7): torus((x,-7.1,3.95),.16,.05,METAL,ry(math.pi/2),12,6)
# winch
for x in(-1.0,1.0): box((x,-1.0,1.65),(.14,1.0,1.25),RUST,.03)
tube((-1,-1,1.8),(1,-1,1.8),.33,NET,14)
for x in(-.93,0,.93): tube((x-.04,-1,1.8),(x+.04,-1,1.8),.52,METAL,18)
for i in range(13):
    if i!=6: torus((-.85+i*.142,-1,1.8),.35,.05,ROPE,ry(math.pi/2),14,5)
# pots
def pot(c,rz):
    m=M.Translation(c)@M.Rotation(rz,4,'Z')
    a,b,h=.55,.38,.42
    P=lambda x,y,z:m@V((x,y,z))
    for z in(0,h): 
        for s in(1,-1): tube(P(-a,s*b,z),P(a,s*b,z),.028,ORANGE if z else METAL,5);tube(P(s*a,-b,z),P(s*a,b,z),.028,ORANGE if z else METAL,5)
    for i in range(6):
        x=-a+i*2*a/5
        for s in(1,-1): tube(P(x,s*b,0),P(x,s*b,h),.012,NET,3)
        tube(P(x,-b,h),P(x,b,h),.012,NET,3)
    for i in range(4):
        y=-b+i*2*b/3
        for s in(1,-1): tube(P(s*a,y,0),P(s*a,y,h),.012,NET,3)
    for z in(.14,.28):
        for s in(1,-1): tube(P(-a,s*b,z),P(a,s*b,z),.01,NET,3)
for i,(x,y) in enumerate(((-1.45,-3.6),(-1.45,-4.6),(-1.4,-5.6))):
    for k in range(3 if i<2 else 2): pot((x+random.uniform(-.05,.05),y,1.02+k*.46),math.pi/2*0+random.uniform(-.08,.08))
for i,(x,y) in enumerate(((1.4,-3.4),(1.45,-4.4))): box((x,y,1.25),(.95,.7,.45),(ORANGE,TRIM)[i],.04)
box((1.42,-3.45,1.68),(.95,.7,.4),WHITE,.04)
for i in range(4): torus((.9,-6.1,1.06+i*.07),.42-.02*i,.045,ROPE,n=18,k=5)
for c in((-.3,-6.3,1.2),(.05,-6.65,1.18),(1.8,-5.4,1.2)): ball(c,.23,ORANGE)
box((0,-3.9,1.05),(1.3,1.6,.14),METAL,.03)
# foredeck
box((0,6.5,2.5),(.7,.9,.5),RUST,.05); tube((-.55,6.5,2.75),(.55,6.5,2.75),.2,METAL,12)
for sd in(1,-1):
    prev=None
    for i in range(38,NT+1,3):
        x,y,z=hp(i/NT,1,sd); x-=sd*.08*(abs(x)>.1); tube((x,y,z),(x,y,z+.75),.025,WHITE,5)
        if prev:
            for h in(.4,.75): tube((prev[0],prev[1],prev[2]+h),(x,y,z+h),.022,WHITE,5)
        prev=(x,y,z)
    for t in(.12,.28,.44,.58):
        x,y,z=hp(t,.82,sd); torus((x+sd*.1,y,z),.32,.12,ROPE,ry(math.pi/2),16,7); tube((x+sd*.06,y,z+.3),hp(t,1,sd),.02,ROPE,4)
    for t in(.05,.62,.8):
        x,y,z=hp(t,1,sd); tube((x-sd*.3,y,z-.75),(x-sd*.3,y,z+.12),.07,METAL,8)
# merge
bm=bmesh.new(); ml=bm.faces.layers.int.new('m')
for vs,fs,mat,sm in parts:
    bv=[bm.verts.new(v) for v in vs]
    for f in fs:
        try: g=bm.faces.new([bv[i] for i in f]); g[ml]=mat; g.smooth=sm
        except ValueError: pass
loose=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=loose,context='VERTS')
bmesh.ops.dissolve_degenerate(bm,dist=1e-4,edges=bm.edges[:])
for _ in range(3):
    e=[e for e in bm.edges if e.calc_length()>.6 and any(f[ml] in(WHITE,TRIM,METAL) and f.calc_area()>.12 for f in e.link_faces)]
    if e: bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
bmesh.ops.triangulate(bm,faces=bm.faces[:]); bm.normal_update(); bm.verts.index_update(); bm.verts.ensure_lookup_table()
tree=BVHTree.FromBMesh(bm)
dirs=[]
for i in range(40):
    z=1-(i+.5)/40; a=i*2.39996; r=math.sqrt(1-z*z); dirs.append(V((r*math.cos(a),r*math.sin(a),z)))
idx={};pos=[];nor=[];ao=[];mats=[];tri=[]
aoc={}
for f in bm.faces:
    for v in f.verts:
        n=v.normal if f.smooth else f.normal
        k=(v.index if v.index>=0 else id(v),f[ml],round(n.x,2),round(n.y,2),round(n.z,2))
        if k not in idx:
            o=v.co.lerp(f.calc_center_median(),.08)+n*.015; q=n.to_track_quat('Z','Y'); occ=0
            for d in dirs:
                h=tree.ray_cast(o,q@d,2.2)
                if h[0] is not None: occ+=(1-h[3]/2.2)**.6
            idx[k]=len(pos); pos.append((v.co.x,v.co.z,-v.co.y)); nor.append((n.x,n.z,-n.y)); ao.append(max(0,1-occ/40*1.25)); mats.append(f[ml])
        tri.append(idx[k])
P=np.array(pos,'f4');N=np.array(nor,'f4')
print(len(P),'verts',len(tri)//3,'tris',P.min(0),P.max(0))

b=(np.array(tri,'<u4').tobytes()+np.round(P*2000).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(np.array(ao)*255).astype('u1').tobytes()+np.array(mats,'u1').tobytes())
hull=[round(hp(i/16,1,1)[0]-.1,3) for i in range(17)]
open('site/trawler.js','w').write('// Trawler modelled in Blender by script. int16 pos/2000, uint32 index, int8 normal, uint8 AO, uint8 material\nwindow.TRAWLER={verts:%d,idx:%d,data:"%s"};\n'%(len(P),len(tri),base64.b64encode(b).decode()))
me=bpy.data.meshes.new('Trawler');bm.to_mesh(me);ob=bpy.data.objects.new('Trawler',me);bpy.context.scene.collection.objects.link(ob)
bpy.ops.wm.save_as_mainfile(filepath='trawler.blend')
