import numpy as np,cv2
from PIL import Image
n=1024;r=np.random.RandomState(4)
def sn(fx,fy,s):   # tiling value noise
    g=np.random.RandomState(s).rand(fy,fx).astype('f4');g=np.pad(g,((2,2),(2,2)),mode='wrap');u=(np.arange(n)+.5)*fx/n+1.5;v=(np.arange(n)+.5)*fy/n+1.5;X,Y=np.meshgrid(u.astype('f4'),v.astype('f4'));return cv2.remap(g,X,Y,cv2.INTER_CUBIC)
def fb(fx,fy,o,s,rid=0,g=.5):
    t=0;a=1;q=0
    for i in range(o): k=sn(fx<<i,fy<<i,s+i);k=1-abs(2*k-1) if rid else k;t=t+k*a;q+=a;a*=g
    return t/q
wx=(fb(4,4,4,1)-.5)*130;wy=(fb(4,4,4,9)-.5)*70;Y,X=np.mgrid[0:n,0:n].astype('f4')
def warp(a): return cv2.remap(a.astype('f4'),(X+wx.astype('f4'))%n,(Y+wy.astype('f4'))%n,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
strata=warp(fb(3,22,4,20,1,.6));crack=warp(fb(7,5,5,40,1,.55));block=warp(fb(12,16,3,60));fine=fb(48,64,4,80)
st=np.floor(strata*7)/7;st=st+np.clip((strata*7%1)*1.6,0,1)/7
h=.42*st+.30*crack**2.2*-1+.30*block+.14*fine;h=(h-h.min())/(h.max()-h.min());h=cv2.GaussianBlur(h.astype('f4'),(0,0),.8)
gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0);k=9;l=np.sqrt((gx*k)**2+(gy*k)**2+1)
Image.fromarray((np.clip(np.stack([-gx*k/l*.5+.5,-gy*k/l*.5+.5,h],-1),0,1)*255).astype('u1')).save('site/rock.jpg',quality=88,subsampling=0)
