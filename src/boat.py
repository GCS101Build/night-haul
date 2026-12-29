"""Shared helpers for fleet4.py: simple shapes, then merging and baked shade."""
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
