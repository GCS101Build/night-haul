"""Modelling kit for the vehicles: curved lofts, glass, people, soft edges and baked shade. Used by vehicles.py (needs Blender's Python module)."""
import bpy,bmesh,math,random,base64
import numpy as np
from mathutils import Vector as V,Matrix as M,noise
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
HULL,WHITE,DECK,METAL,ROPE,GLASS,LAMP,ORANGE,RUST,TRIM,NET,_,CLAD,SLATE,TRIMW,STONE,SKIN,GREY,SNOW,CHROME,WIN,TYRE,PLAST,OIL,FISH,RED,ALU,SEAT,AMBER,NAVY,WARM,MARK,DPAINT,STEEL=range(34)
parts=[];Q=1.0  # Q: detail level, lower for copies seen from far away
Rx=lambda a:M.Rotation(a,4,'X');Ry=lambda a:M.Rotation(a,4,'Y');Rz=lambda a:M.Rotation(a,4,'Z');T_=M.Translation
nn=lambda n,lo=3:max(lo,round(n*Q))
def add(v,f,mat): parts.append(([V(p) for p in v],[list(q) for q in f],mat))
def frombm(bm,mat,m=M()):
    bm.verts.index_update();add([m@v.co for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],mat);bm.free()
def mark(): return len(parts)
def move(n0,m,mirror=False):
    """move everything added since n0; or add a mirrored copy of it"""
    if mirror: parts.extend([([V((-p.x,p.y,p.z)) for p in v],[q[::-1] for q in f],a) for v,f,a in parts[n0:]])
    else:
        for i in range(n0,len(parts)): v,f,a=parts[i];parts[i]=([m@p for p in v],f,a)
def both(fn):
    n=mark();fn();move(n,None,True)
def box(c,s,mat,bev=.02,rot=None,taper=None,seg=2):
    if Q<.4 and max(s)<.3: return
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        up=v.co.z>0;v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
        if taper and up: v.co.x*=taper[0];v.co.y*=taper[1]
    if bev and Q>.5: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(s)*.45),segments=seg,affect='EDGES',profile=.5)
    frombm(bm,mat,T_(c)@(rot or M()))
def tube(a,b,r,mat,n=8,r2=None):
    a,b=V(a),V(b);d=b-a
    if d.length<1e-6 or Q<.4 and r<.05: return
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=r>.02,segments=nn(n),radius1=r,radius2=r if r2 is None else r2,depth=d.length);frombm(bm,mat,T_((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
def pipe(P,r,mat,n=6,closed=False):
    """one continuous bent tube through the points"""
    if Q<.4 and r<.05: return
    P=[V(p) for p in P];m=len(P);n=nn(n);vs=[];up=V((0,0,1));last=None
    for i,p in enumerate(P):
        a=P[(i-1)%m] if closed or i else p;b=P[(i+1)%m] if closed or i<m-1 else p;t=(b-a).normalized()
        if last is None: u=t.cross(up);u=u if u.length>.05 else t.cross(V((1,0,0)))
        else: u=last-t*last.dot(t)
        u.normalize();last=u;w=t.cross(u);vs+=[p+(u*math.cos(k/n*6.28319)+w*math.sin(k/n*6.28319))*r for k in range(n)]
    f=[[i*n+k,i*n+(k+1)%n,((i+1)%m)*n+(k+1)%n,((i+1)%m)*n+k] for i in range(m if closed else m-1) for k in range(n)]
    if not closed: f+=[list(range(n))[::-1],[(m-1)*n+k for k in range(n)]]
    add(vs,f,mat)
def ball(c,r,mat,s=(1,1,1),n=14,rot=None):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=nn(n,6),v_segments=nn(n*.65,4),radius=r);frombm(bm,mat,T_(c)@(rot or M())@M.Diagonal((*s,1)))
def torus(c,R,r,mat,rot=None,n=24,k=8,cols=None,arc=None):
    if Q<.4 and r<.05: return
    n=nn(n,8);k=nn(k,4);m=T_(c)@(rot or M());a0,a1=arc or (0,2*math.pi);vs=[m@V(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b))) for a in[a0+(a1-a0)*i/n for i in range(n+(1 if arc else 0))] for b in[j/k*2*math.pi for j in range(k)]];A=[];B=[]
    for i in range(n):
        for j in range(k): (B if cols is not None and(i*8//n)%2 else A).append([i*k+j,((i+1)%(len(vs)//k))*k+j,((i+1)%(len(vs)//k))*k+(j+1)%k,i*k+(j+1)%k])
    add(vs,A,mat)
    if B: add(vs,B,cols)
def lathe(prof,mat,m=M(),n=28):
    """prof: (radius, height) about Z"""
    n=nn(n,8);k=len(prof);vs=[m@V((r*math.cos(i/n*6.28319),r*math.sin(i/n*6.28319),h)) for i in range(n) for r,h in prof];add(vs,[[i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1] for i in range(n) for j in range(k-1)],mat)
def sag(a,b,r,s,mat=ROPE,n=8,k=5):
    a,b=V(a),V(b);n=nn(n);pipe([a.lerp(b,i/n)-V((0,0,s*4*(i/n)*(1-i/n))) for i in range(n+1)],r,mat,k)
def cr(P,u):
    """smooth curve through rows of numbers, u in 0..len-1"""
    P=np.asarray(P,float);i=int(min(max(u,0),len(P)-1.0001));t=u-i;p=lambda k:P[min(max(k,0),len(P)-1)];a,b,c,d=p(i-1),p(i),p(i+1),p(i+2);return .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def patch(p,mat,bulge=0,n=6,th=0,back=None):
    """curved panel from four corners (bl,br,tr,tl), pushed out by bulge"""
    a,b,c,d=[V(q) for q in p];N=(b-a).cross(d-a).normalized();n=nn(n,2);g=lambda u,v:(a.lerp(b,u)).lerp(d.lerp(c,u),v)+N*bulge*4*(u*(1-u)+v*(1-v)-.25*(u*(1-u)*v*(1-v))*4)
    vs=[g(i/n,j/n) for i in range(n+1) for j in range(n+1)];f=[[i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1] for i in range(n) for j in range(n)];add(vs,f,mat)
    if th: add([v-N*th for v in vs],[q[::-1] for q in f],back if back is not None else mat)
    edge=[g(i/n,0) for i in range(n)]+[g(1,i/n) for i in range(n)]+[g(1-i/n,1) for i in range(n)]+[g(0,1-i/n) for i in range(n)]
    if th: m=len(edge);add(edge+[e-N*th for e in edge],[[i,m+i,m+(i+1)%m,(i+1)%m] for i in range(m)],mat)
    return edge
def pane(p,bulge=0,seal=.014,mat=None,smat=PLAST,n=6):
    """a window: glass with its rubber seal"""
    e=patch(p,(WIN if Q>.5 else GLASS) if mat is None else mat,bulge,n)
    if seal: pipe(e,seal,smat,6,True)
def cut(vs,fs,mat,holes,cmat=PLAST,room=None):
    """cut wheel arches (start x, end x, y, z, radius) and an open-topped room (y0, y1, z, half width at each end) out of a closed shape"""
    def ob(v,f,k):
        me=bpy.data.meshes.new('m');me.from_pydata([tuple(p) for p in v],[],f);o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o)
        for q in range(2): me.materials.append(bpy.data.materials.get('k%d'%q) or bpy.data.materials.new('k%d'%q))
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
        for q in me.polygons: q.material_index=k
        return o
    o=ob(vs,fs,0)
    C=[]
    for (x0,x1,y,z,r) in holes: n=32;C.append(([(x,y+r*math.cos(i/n*6.28319),z+r*math.sin(i/n*6.28319)) for x in(x0,x1) for i in range(n)],[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]))
    if room: y0,y1,z,w0,w1=room;C.append(([(-w0,y0,z),(w0,y0,z),(w1,y1,z),(-w1,y1,z),(-w0,y0,3),(w0,y0,3),(w1,y1,3),(-w1,y1,3)],[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]))
    for v,f in C:
        c=ob(v,f,1);md=o.modifiers.new('b','BOOLEAN');md.object=c;md.operation='DIFFERENCE';md.solver='EXACT'
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();P=[V(v.co) for v in e.vertices]
    for k,m in((0,mat),(1,cmat)): add(P,[list(q.vertices) for q in e.polygons if q.material_index==k],m)
def person(joints,cols,at=M(),hat=None):
    """a figure in thick work clothes. joints: head,neck,hip, then l/r shoulder,elbow,hand,hip,knee,foot"""
    if Q<.5: return tube(at@V(joints['hip']),at@V(joints['head']),.2,cols[0],5,.1)
    j={k:V(v) for k,v in joints.items()};C=[]
    top,leg,boot,glove=cols
    def cap(a,b,r1,r2,m): C.append((V(a),V(b),r1,r2,m))
    ch=j['neck'].lerp(j['hip'],.35);cap(j['neck']-V((0,0,.08)),ch,.15,.19,top);cap(ch,j['hip'],.19,.17,top)
    for s in'lr':
        cap(j['neck']-V((0,0,.06)),j[s+'sh'],.11,.095,top);cap(j[s+'sh'],j[s+'el'],.088,.07,top);cap(j[s+'el'],j[s+'ha'],.07,.052,top);d=(j[s+'ha']-j[s+'el']).normalized();cap(j[s+'ha'],j[s+'ha']+d*.09,.048,.04,glove)
        cap(j[s+'hp'],j[s+'kn'],.115,.085,leg);cap(j[s+'kn'],j[s+'ft'],.082,.07,leg if boot is None else boot);cap(j[s+'ft']-V((0,.03,.02)),j[s+'ft']+V((0,.17,-.03)),.06,.05,PLAST)
    cap(j['neck']-V((0,0,.05)),j['head'],.06,.07,SKIN);cap(j['head'],j['head']+V((0,.012,-.05)),.105,.085,SKIN)
    if hat is not None: cap(j['head']+V((0,-.035,.045)),j['head']+V((0,-.055,-.03)),.116,.108,hat)
    vs=[];fs=[]
    for a,b,r1,r2,m in C:
        d=(b-a);q=(d if d.length>1e-4 else V((0,0,1))).to_track_quat('Z','Y');n=12;k0=len(vs);rows=[]
        for c,r,A in((a,r1,(-90,-60,-30,0)),(b,r2,(0,30,60,90))):
            for g in A: g=math.radians(g);rows.append((c,r*math.cos(g)+1e-4,r*math.sin(g)))
        for c,r,h in rows: vs+=[c+q@V((r*math.cos(i/n*6.28319),r*math.sin(i/n*6.28319),h)) for i in range(n)]
        fs+=[[k0+w*n+i,k0+w*n+(i+1)%n,k0+(w+1)*n+(i+1)%n,k0+(w+1)*n+i] for w in range(len(rows)-1) for i in range(n)]+[[k0+i for i in range(n)][::-1],[k0+(len(rows)-1)*n+i for i in range(n)]]
    me=bpy.data.meshes.new('p');me.from_pydata([tuple(v) for v in vs],[],fs);o=bpy.data.objects.new('p',me);bpy.context.scene.collection.objects.link(o)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.024;s=o.modifiers.new('s','SMOOTH');s.iterations=3;s.factor=.5;d=o.modifiers.new('d','DECIMATE');d.ratio=.16*max(Q,.25)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();P=[V(v.co) for v in e.vertices];by={}
    def near(p):
        w=9;mm=0
        for a,b,r1,r2,m in C:
            d=b-a;t=min(1,max(0,(p-a).dot(d)/max(1e-6,d.dot(d))));k=(p-a-d*t).length-(r1+(r2-r1)*t)
            if k<w-1e-4: w=k;mm=m
        return mm
    for q in e.polygons: by.setdefault(near(V(q.center)),[]).append(list(q.vertices))
    F=lambda p:p+V([noise.noise(p*9)*.008]*3)
    for m,f in by.items(): add([at@F(p) for p in P],f,m)
    # nose and eyes are enough of a face at this size; reflective bands on arms and legs
    h=j['head'];ball(at@(h+V((0,.112,-.03))),.018,SKIN,(.8,1,1.3),8)
    for s in(1,-1): ball(at@(h+V((s*.036,.098,.002))),.011,ROPE,(1,.6,1),6)
    if top in(OIL,ORANGE) and at.to_scale().z>.9:
        for s in'lr':
            for a,b,t,r in((s+'el',s+'ha',.35,.073),(s+'kn',s+'ft',-.35,.10)):
                p=j[a].lerp(j[b],t) if t>0 else j[a].lerp(j[s+'hp'],-t);d=(j[b]-j[a]) if t>0 else (j[s+'hp']-j[a]);R=at@T_(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4();lathe([(r,-.025),(r+.004,-.02),(r+.004,.02),(r,.025)],TRIMW,R,12)
STAND=dict(head=(0,.03,1.66),neck=(0,0,1.48),hip=(0,0,.95),lsh=(-.19,0,1.42),rsh=(.19,0,1.42),lel=(-.27,.03,1.14),rel=(.27,.03,1.14),lha=(-.24,.2,.95),rha=(.24,.2,.95),lhp=(-.1,0,.92),rhp=(.1,0,.92),lkn=(-.13,.03,.5),rkn=(.13,.03,.5),lft=(-.14,0,.08),rft=(.14,0,.08))
def pose(**k): return {**STAND,**k}
SIT=pose(head=(0,.05,.86),neck=(0,0,.68),hip=(0,.0,.14),lsh=(-.2,.01,.62),rsh=(.2,.01,.62),lel=(-.26,.2,.42),rel=(.26,.2,.42),lha=(-.16,.44,.5),rha=(.16,.44,.5),lhp=(-.1,.05,.12),rhp=(.1,.05,.12),lkn=(-.13,.46,.14),rkn=(.13,.46,.14),lft=(-.13,.58,-.24),rft=(.13,.58,-.24))
def rail(P,h=.95,r=.02,mat=TRIMW,rows=(.33,.64,.95),post=1.4,n=6):
    """guard rail with stanchions along a line"""
    P=[V(p) for p in P]
    for k in rows: pipe([p+V((0,0,k*h/.95)) for p in P],r*(1.15 if k==rows[-1] else .7),mat,n)
    for a,b in zip(P,P[1:]):
        m=max(1,round((b-a).length/post))
        for i in range(m): p=a.lerp(b,i/m);tube(p,p+V((0,0,h)),r,mat,n)
    tube(P[-1],P[-1]+V((0,0,h)),r,mat,n)
def wheelmodel(alloy=False,R=.39,w=.125,tread=.016):
    m=Ry(math.pi/2)
    lathe([(R-.13,-w+.015),(R-.12,-w),(R-.05,-w-.006),(R-.018,-w+.02),(R,-w+.045),(R,w-.045),(R-.018,w-.02),(R-.05,w+.006),(R-.12,w),(R-.13,w-.015)],TYRE,m,40)
    for i in range(nn(44)):  # tread blocks, staggered
        a=i/nn(44)*6.28319
        for x,o in((-.075,0),(-.026,.5),(.026,0),(.075,.5)):
            b=a+o*6.28319/44;box((x,math.cos(b)*(R+.002),math.sin(b)*(R+.002)),(.04,.036,tread),TYRE,0,Rx(b-math.pi/2) if 0 else Rx(b+math.pi/2))
    for s in(1,-1):
        k=m if s>0 else Ry(-math.pi/2);C=ALU if alloy else GREY
        lathe([(R-.125,w-.005),(R-.135,w+.004),(R-.150,w-.01),(R-.155,w-.05)],C,k,36)
        if alloy:
            lathe([(R-.155,w-.075),(.03,w-.07)],PLAST,k,20)
            for i in range(5):
                a=i*1.25664
                for d in(-.13,.13): u=a+d;pipe([k@V((math.cos(a+d*.5)*.05,math.sin(a+d*.5)*.05,w-.02)),k@V((math.cos(u)*.14,math.sin(u)*.14,w-.012)),k@V((math.cos(u)*(R-.14),math.sin(u)*(R-.14),w-.012))],.02,C,6)
            lathe([(.075,w-.03),(.07,w-.005),(.03,w+.004),(0.001,w+.004)],C,k,18)
        else:
            lathe([(R-.155,w-.05),(.19,w-.055),(.165,w-.02),(.11,w-.02),(.095,w-.045),(.075,w-.045),(.07,w-.01),(.04,w),(.001,w)],C,k,28)
            for i in range(8): a=i*.7854;q=k@V((math.cos(a)*.205,math.sin(a)*.205,w-.052));ball(q,.026,PLAST,(.25,1,1),8)
            for i in range(5): a=i*1.2566;q=k@V((math.cos(a)*.135,math.sin(a)*.135,w-.02));tube(q,q+V((s*.018,0,0)),.013,CHROME,6)
def finish(name,SC=2000,AOD=1.5,cell=.5,rays=56,ang=42):
    """soft-edge normals, baked shade, and the compact form the game reads; glass goes last"""
    global parts
    pos=[];nor=[];ao=[];mats=[];tri=[];gtri=[];BV=[];BF=[];ca=math.cos(math.radians(ang));polys=[]
    for vs,fs,mat in parts:
        bm=bmesh.new();bv=[bm.verts.new(v) for v in vs]
        for f in fs:
            try: bm.faces.new([bv[i] for i in f])
            except ValueError: pass
        bmesh.ops.dissolve_degenerate(bm,dist=1e-5,edges=bm.edges[:])
        if cell and mat not in(ROPE,NET,WIN,PLAST,CHROME,TYRE):
            for _ in range(4):
                e=[e for e in bm.edges if e.calc_length()>cell and any(f.calc_area()>cell*cell*.12 for f in e.link_faces)]
                if not e: break
                bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.normal_update();bm.verts.index_update()
        if mat!=WIN: k=len(BV);BV+=[tuple(v.co) for v in bm.verts];BF+=[[k+v.index for v in f.verts] for f in bm.faces]
        polys.append((bm,mat))
    tree=BVHTree.FromPolygons(BV,BF);D=[]
    for i in range(rays): z=math.sqrt(1-(i+.5)/rays);a=i*2.39996;r=math.sqrt(1-z*z);D.append(V((r*math.cos(a),r*math.sin(a),z)))
    for bm,mat in polys:
        idx={}
        for f in bm.faces:
            fn=f.normal;out=gtri if mat==WIN else tri
            if f.calc_area()<1e-9: continue
            for v in f.verts:
                n=V((0,0,0))
                for g in v.link_faces:
                    if g.normal.dot(fn)>ca: n+=g.normal*g.calc_area()
                n=n.normalized() if n.length>1e-12 else fn;k=(v.index,round(n.x,1),round(n.y,1),round(n.z,1))
                if k not in idx:
                    idx[k]=len(pos);pos.append((v.co.x,v.co.z,-v.co.y));nor.append((n.x,n.z,-n.y));mats.append(mat);o=0
                    if mat not in(WIN,LAMP):
                        p=v.co.lerp(f.calc_center_median(),.06)+n*AOD*.004;q=n.to_track_quat('Z','Y')
                        for d in D:
                            h=tree.ray_cast(p,q@d,AOD)
                            if h[0] is not None: o+=(1-h[3]/AOD)**.7
                    ao.append(max(0,1-o/rays*1.1))
                out.append(idx[k])
        bm.free()
    P=np.array(pos,'f4');N=np.array(nor,'f4');assert abs(P).max()*SC<32767,(name,abs(P).max())
    b=np.array(tri+gtri,'<u4').tobytes()+np.round(P*SC).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(np.array(ao)*255).astype('u1').tobytes()+np.array(mats,'u1').tobytes()
    print(name,len(P),'verts',(len(tri)+len(gtri))//3,'tris',len(b)//1024,'KB',flush=True);parts.clear();bpy.ops.wm.read_factory_settings(use_empty=True)
    return name,'{verts:%d,idx:%d,gl:%d,sc:%d,data:"%s"}'%(len(P),len(tri)+len(gtri),len(tri),SC,base64.b64encode(b).decode())
