"""Packs site/models.js (written by fleet4.py and vehicles.py) into site/models.bin, about a fifth of the size: differences between neighbours, byte planes, then gzip. geo() in g1.js unpacks it."""
import re,base64,gzip,json,struct,os
import numpy as np
def pack(src='site/models.js',dst='site/models.bin'):
    s=open(src).read();H={};B=[];o=0;pl=lambda a:b''.join(a.view('u1').reshape(-1,a.itemsize)[:,i].tobytes() for i in range(a.itemsize))
    for m in re.finditer(r'^(\w+):\{([^{}]*?)data:"([^"]*)"\}',s,re.M):
        b=base64.b64decode(m[3]);f=dict(re.findall(r'(\w+):(\d+)',m[2]));v,n=int(f['verts']),int(f['idx'])
        ix=np.frombuffer(b,'<u4',n).astype('i8');k=n*4;p=np.frombuffer(b,'<i2',v*3,k).reshape(-1,3);k+=v*6;no=np.frombuffer(b,'i1',v*3,k).reshape(-1,3);k+=v*3;r=np.frombuffer(b,'u1',v*2,k).reshape(2,-1)
        u,first,inv=np.unique(ix,return_index=True,return_inverse=True);order=np.argsort(first);rank=np.empty(len(u),'i8');rank[order]=np.arange(len(u));ix=rank[inv];q=u[order];p,no,r,v=p[q],no[q],r[:,q],len(q)   # points in order of first use
        d=np.maximum.accumulate(np.concatenate([[-1],ix]))[:-1]+1-ix;assert d.min()>=0,m[1];w=2 if d.max()<65536 else 4;z=pl(d.astype('<u%d'%w))
        for a in p.T: z+=pl(np.diff(a,prepend=np.int16(0)).astype('<i2'))
        for a in[*no.T,*r]: z+=np.diff(a.astype('i2'),prepend=0).astype('u1').tobytes()
        H[m[1]]=[v,n,int(f.get('gl',n)),int(f['sc']),w,o];o+=len(z);B.append(z)
    h=json.dumps(H,separators=(',',':')).encode();open(dst,'wb').write(gzip.compress(struct.pack('<I',len(h))+h+b''.join(B),9,mtime=0));print('models.bin',os.path.getsize(dst)//1024,'KB')
if __name__=='__main__': pack()
