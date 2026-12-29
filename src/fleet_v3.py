import re
src=open('boat.py').read()
i=src.index('# hull\n');j=src.index('# merge\n');head=src[:i];merge=src[j:]
merge='\n'.join(l for l in merge.split('\n') if not l.startswith('hull=[') and not l.startswith('bpy.ops.wm.save') and not l.startswith('open('))
merge=merge.replace('2.2)','AOD)').replace('/2.2)','/AOD)').replace('P*2000','P*SC')
HG='''
def pane(c,s,ax,sg):  # flat window: s=(w,h)
    x,y,z=c;d=.04*sg
    box((x+d,y,z) if ax=='x' else (x,y+d,z),(.08,s[0],s[1]) if ax=='x' else (s[0],.08,s[1]),GLASS,0)
def fl2(c,d,r=.16):
    c=V(c);d=V(d).normalized();tube(c-d*r,c+d*r*.8,r*.6,METAL,8,r);tube(c+d*r*.8,c+d*r,r*.9,LAMP,8)
'''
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
out=[]
