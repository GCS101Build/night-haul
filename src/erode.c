#include <math.h>
#include <stdlib.h>
static unsigned s=12345;static float rn(){s^=s<<13;s^=s>>17;s^=s<<5;return (s&0xffffff)/16777216.f;}
void erode(float*h,float*flow,int n,int drops,float cell){
 for(int d=0;d<drops;d++){float x=rn()*(n-3)+1,y=rn()*(n-3)+1,dx=0,dy=0,v=1,w=1,sed=0;
  for(int i=0;i<90;i++){int a=x,b=y;if(a<1||b<1||a>=n-2||b>=n-2)break;float u=x-a,t=y-b;int k=b*n+a;
   float h0=h[k],h1=h[k+1],h2=h[k+n],h3=h[k+n+1];float gx=(h1-h0)*(1-t)+(h3-h2)*t,gy=(h2-h0)*(1-u)+(h3-h1)*u;
   float H=h0*(1-u)*(1-t)+h1*u*(1-t)+h2*(1-u)*t+h3*u*t;if(H<-2)break;
   dx=dx*.12f-gx*.88f;dy=dy*.12f-gy*.88f;float l=sqrtf(dx*dx+dy*dy);if(l<1e-5)break;dx/=l;dy/=l;
   float nx=x+dx,ny=y+dy;int c=nx,e=ny;if(c<1||e<1||c>=n-2||e>=n-2)break;float p=nx-c,q=ny-e;int m=e*n+c;
   float N=h[m]*(1-p)*(1-q)+h[m+1]*p*(1-q)+h[m+n]*(1-p)*q+h[m+n+1]*p*q,dh=N-H;
   float cap=fmaxf(-dh/cell,.015f)*v*w*7.f;
   if(sed>cap||dh>0){float dep=dh>0?fminf(dh,sed):(sed-cap)*.25f;sed-=dep;h[k]+=dep*(1-u)*(1-t);h[k+1]+=dep*u*(1-t);h[k+n]+=dep*(1-u)*t;h[k+n+1]+=dep*u*t;}
   else{float er=fminf((cap-sed)*.32f,-dh);sed+=er;for(int j=-1;j<=2;j++)for(int o=-1;o<=2;o++){float g=fmaxf(0,2.f-hypotf(o-u,j-t));h[k+j*n+o]-=er*g/7.6f;}}
   v=sqrtf(fmaxf(0,v*v-dh*.35f));if(v>6)v=6;w*=.982f;flow[k]+=w;x=nx;y=ny;}}
}
void thermal(float*h,int n,int it,float tal){for(int q=0;q<it;q++)for(int y=1;y<n-1;y++)for(int x=1;x<n-1;x++){int k=y*n+x;int o[4]={1,-1,n,-n};for(int j=0;j<4;j++){float d=h[k]-h[k+o[j]];if(d>tal){float m=(d-tal)*.22f;h[k]-=m;h[k+o[j]]+=m;}}}}
void light(float*h,float*ao,float*sun,int n,float cell,float lx,float ly,float lz){
 #pragma omp parallel for
 for(int y=0;y<n;y++)for(int x=0;x<n;x++){float h0=h[y*n+x]+.5f,occ=0;for(int a=0;a<12;a++){float an=a*.5236f,cx=cosf(an),cy=sinf(an),mx=0;for(float r=1.5f;r<70;r*=1.45f){int X=x+cx*r,Y=y+cy*r;if(X<0||Y<0||X>=n||Y>=n)break;float t=(h[Y*n+X]-h0)/(r*cell);if(t>mx)mx=t;}occ+=mx/sqrtf(1+mx*mx);}ao[y*n+x]=1-occ/12;
  float ll=hypotf(lx,lz),sl=ly/ll,s=1;for(float r=1.5f;r<260;r+=1+r*.02f){int X=x+lx/ll*r,Y=y+lz/ll*r;if(X<0||Y<0||X>=n||Y>=n)break;float over=h[Y*n+X]-(h0+sl*r*cell);float v=1-over/(r*cell*.06f+1.f);if(v<s)s=v;}sun[y*n+x]=s<0?0:s;}}
