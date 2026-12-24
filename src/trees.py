import bpy,math,random,numpy as np
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=False;sc.render.film_transparent=True;sc.render.resolution_x=256;sc.render.resolution_y=512;sc.view_settings.view_transform='Standard';sc.cycles.max_bounces=3
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.0
su=bpy.data.lights.new('s','SUN');su.energy=1.6;so=bpy.data.objects.new('s',su);so.rotation_euler=(math.radians(35),0,0);sc.collection.objects.link(so)
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=1.04;co=bpy.data.objects.new('c',c);co.location=(0,-5,.5);co.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(co);sc.camera=co
def M(n,col):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=.9;return m
mats=[M('needleA',(.085,.150,.070)),M('needleB',(.060,.115,.062)),M('needleC',(.120,.175,.085)),M('bark',(.13,.095,.07)),M('snow',(.78,.82,.88)),M('birch',(.52,.50,.46)),M('twig',(.16,.105,.095))]
class G:
    def __init__(s): s.v=[];s.f=[];s.m=[]
    def tri(s,a,b,c,m): n=len(s.v);s.v+=[a,b,c];s.f.append((n,n+1,n+2));s.m.append(m)
    def limb(s,a,b,r0,r1,m,k=5):
        d=(b-a).normalized();u=d.orthogonal().normalized();w=d.cross(u);n=len(s.v)
        for p,r in((a,r0),(b,r1)):
            for i in range(k): t=i/k*6.283;s.v.append(p+(u*math.cos(t)+w*math.sin(t))*r)
        for i in range(k): s.f.append((n+i,n+(i+1)%k,n+k+(i+1)%k,n+k+i));s.m.append(m)
    def out(s,path):
        me=bpy.data.meshes.new('t');me.from_pydata([tuple(p) for p in s.v],[],s.f)
        for m in mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m);ob=bpy.data.objects.new('t',me);sc.collection.objects.link(ob);sc.render.filepath=path;bpy.ops.render.render(write_still=True);bpy.data.objects.remove(ob)
R=random
def spray(g,p,q,n,ln,snow,hang=.6):
    d=q-p;side=d.cross(V((0,0,1))).normalized()
    for i in range(n):
        t=(i+R.random())/n;o=p.lerp(q,t);l=ln*(1.05-.55*t)*R.uniform(.7,1.25);s=1 if i%2 else -1
        e=o+(d.normalized()*.55+side*s*.75).normalized()*l+V((0,0,-l*hang*R.uniform(.3,1.1)));wv=V((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,1))).normalized()*l*.16
        g.tri(o-wv,o+wv,e,R.choice((0,0,1,2)))
        if R.random()<snow: up=V((0,0,.0045));g.tri(o-wv*1.3+up,o+wv*1.3+up,o.lerp(e,.75)+up,4)
def spruce(seed,rad,snow,whorls=36):
    R.seed(seed);g=G();g.limb(V((0,0,0)),V((0,0,.99)),.013,.001,3,7);lean=R.uniform(-.01,.01)
    for i in range(whorls):
        h=.05+.93*(i/whorls)**.93;L=rad*(1-h)**.82*(1.0 if h>.12 else .75)*R.uniform(.82,1.12)+.006;n=8 if h<.8 else 5;a0=R.random()*6.28
        for k in range(n):
            a=a0+k/n*6.283+R.uniform(-.25,.25);l=L*R.uniform(.72,1.15);dr=V((math.cos(a),math.sin(a),0));p=V((0,0,h));m=p+dr*l*.55+V((0,0,-l*.20*(1.3-h)));q=p+dr*l+V((0,0,-l*(.34*(1.2-h))+l*.05))
            g.limb(p,m,.0028,.0018,3,3);g.limb(m,q,.0018,.0006,3,3);nt=max(5,int(26*l/rad*1.15));spray(g,p.lerp(m,.15),m,nt//2,l*.30+.008,snow);spray(g,m,q,nt,l*.27+.008,snow)
            g.tri(q-dr*.012+V((0,0,.004)),q-dr*.012-V((0,0,.004)),q+dr*.012,2)
    return g
def pine(seed):
    R.seed(seed);g=G();top=V((.03,0,.9));mid=V((-.02,.01,.48));g.limb(V((0,0,0)),mid,.017,.012,3,8);g.limb(mid,top,.012,.004,3,7)
    for i in range(46):
        h=R.uniform(.40,.97);b=V((0,0,0)).lerp(mid,h/.48) if h<.48 else mid.lerp(top,(h-.48)/.42);a=R.random()*6.28;l=.185*(1.15-abs(h-.68)*1.7)*R.uniform(.6,1.1);q=b+V((math.cos(a)*l,math.sin(a)*l,l*R.uniform(.05,.45)));g.limb(b,q,.006,.002,3,4)
        for j in range(7):
            o=b.lerp(q,R.uniform(.45,1.05))+V((R.gauss(0,.022),R.gauss(0,.022),R.gauss(.012,.012)))
            for k in range(34):
                d=V((R.gauss(0,1),R.gauss(0,1),abs(R.gauss(0,.9))+.1)).normalized();w_=d.orthogonal().normalized()*.0045;s0=o+d*.006;g.tri(s0-w_,s0+w_,o+d*R.uniform(.022,.042),R.choice((0,1,2)))
            if R.random()<.35: g.tri(o+V((-.016,0,.02)),o+V((.016,.006,.021)),o+V((0,-.016,.027)),4)
    return g
def birch(seed):
    R.seed(seed);g=G()
    def grow(p,d,l,r,lev):
        n=4;q=p
        for i in range(n):
            d=(d+V((R.gauss(0,.13),R.gauss(0,.13),R.gauss(.03 if lev<3 else -.10,.07)))).normalized();e=q+d*l/n;r1=r*(1-.16);g.limb(q,e,r,r1,5 if lev<2 else 6,5 if lev<2 else 3);r=r1
            if lev<4:
                for _ in range((1 if i else 0)+(1 if R.random()<.75 else 0)+(1 if lev==3 else 0)):
                    a=R.random()*6.28;u=d.orthogonal().normalized();v=d.cross(u);s=(d*.75+(u*math.cos(a)+v*math.sin(a))*R.uniform(.45,.85)).normalized();grow(q.lerp(e,R.random()),s,l*R.uniform(.42,.62),r*.55,lev+1)
            q=e
    grow(V((0,0,0)),V((.02,0,1)),.60,.014,0);z=max(p.z for p in g.v);k=.97/z;g.v=[V((p.x*k,p.y*k,p.z*k)) for p in g.v];return g
for i,g in enumerate((spruce(3,.20,.05),spruce(8,.155,.42,40),pine(5),birch(11))): g.out(f'tree{i}.png');print('tree',i,len(g.f))
