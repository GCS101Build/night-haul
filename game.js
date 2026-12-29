{
const $=i=>document.getElementById(i), T=THREE, {sin,cos,sqrt,abs,min,max,PI,exp,hypot,atan2,random}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t, sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, small=innerWidth<800;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
let dpr=min(devicePixelRatio||1,1.75);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.3,6000);
const bytes=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return u};
// some iPhones report a Home Screen app as shorter than the screen: draw the picture to the real edge
let scrH=innerHeight;const realH=()=>Math.round(document.documentElement.getBoundingClientRect().height)||innerHeight;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;

/* ================= the fjord: heights and distance to shore ================= */
const LN=LAND.n,LC=LAND.cell,X0=LAND.x0,Z0=LAND.z0,HT=new Int16Array(bytes(LAND.h).buffer),SD=new Int8Array(bytes(LAND.sd).buffer);
const bil=(A,x,z)=>{x=clamp((x-X0)/LC,0,LN-1.01);z=clamp((z-Z0)/LC,0,LN-1.01);const a=x|0,b=z|0,u=x-a,v=z-b,k=b*LN+a;return mix(mix(A[k],A[k+1],u),mix(A[k+LN],A[k+LN+1],u),v)};
const ground=(x,z)=>bil(HT,x,z)/40, land=(x,z)=>bil(SD,x,z)*4;       // land(): metres inland, negative on water

/* ================= levels ================= */
const LV={steady:{n:16,c:5,t:75,p:13,d:0.75,amp:.72,chop:.8},storm:{n:28,c:12,t:51,p:10,d:0.7,amp:.95,chop:1},savage:{n:40,c:20,t:54,p:9,d:0.65,amp:1.28,chop:1.5}};
let lv='storm',best={};try{best=JSON.parse(localStorage.nightHaul4||'{}');if(LV[best.lv])lv=best.lv}catch{}

/* ================= sea: one wave table drives the picture and the physics ================= */
const WV=[[.10,96,2.35,0],[-.32,59,1.5,0],[.48,37,.92,0],[-.7,23.5,.5,1],[.95,14.8,.31,1],[-1.2,9.4,.18,1],[.25,6.3,.11,1],[1.6,4.4,.065,1]].map(([a,l,A,s])=>{const k=2*PI/l;return{x:sin(a),z:cos(a),k,A,s,w:sqrt(9.81*k)*.95}});
const SWELL=.02,WA=[1,1,.8];
const setQ=()=>{let q=0;for(const w of WV)q+=w.k*w.A*WA[w.s];WA[2]=min(.86,.93/q)};setQ();
const shoal=(x,z)=>.22+.78*sst(0,120,-land(x,z));
function disp(x,z,t,n){let X=0,Y=0,Z=0;for(let i=0;i<n;i++){const w=WV[i],p=w.k*(w.x*x+w.z*z)-w.w*t,a=w.A*WA[w.s],c=cos(p)*WA[2]*a;X+=w.x*c;Z+=w.z*c;Y+=a*sin(p)}return[X,Y,Z]}
const RG={f:-9e9,a:0,w:21,on:0};   // the rogue wave: one travelling wall of water
function seaY(x,z,t,n=8){const s=shoal(x,z);let u=x,v=z,d;for(let i=0;i<3;i++){d=disp(u,v,t,n);u=x-d[0]*s;v=z-d[2]*s}const q=(z-RG.f)/RG.w;return(d[1]+(q*q<9?RG.a*exp(-q*q):0))*s}
const glW=f=>WV.map(w=>`${f}(vec2(${w.x.toFixed(5)},${w.z.toFixed(5)}),${w.k.toFixed(6)},${w.A.toFixed(4)}*wa.${w.s?'y':'x'},${w.w.toFixed(5)});`).join('');

const V3=T.Vector3,U={rds:{value:null},t:{value:0},dy:{value:0},gd:{value:new V3(-.482,0,-.876)},rtx:{value:null},rvp:{value:new T.Matrix4()},rk:{value:1},mir:{value:0},fg:{value:0},flash:{value:0},bd:{value:new V3(0,.3,-1)},bp:{value:new V3()},cam:{value:new V3()},wa:{value:new V3(1,1,.8)},rg:{value:new V3(-9e6,0,21)},boatInv:{value:new T.Matrix4()},lampA:{value:new V3()},lampB:{value:new V3()},
 beamP:{value:new V3()},beamD:{value:new V3()},foam:{value:null},foamC:{value:new T.Vector2()},det:{value:null},cl:{value:null},sdf:{value:null},tn:{value:null},van:{value:0},tl:{value:null},rok:{value:null},twn:{value:null},atl:{value:null},
 li:{value:Array.from({length:12},()=>new T.Vector4())},lc:{value:Array.from({length:12},()=>new V3(1,.22,.12))},lhP:{value:new V3()},lhD:{value:new T.Vector2(1,0)}};
const FS=190;

function tex(n,f){const d=new Uint8Array(n*n*4);f(d);const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
U.det.value=tex(512,d=>{const n=512,h=new Float32Array(n*n),S=new Float32Array(n);for(let i=0;i<n;i++)S[i]=sin(i/n*2*PI);
 for(let i=0;i<64;i++){const m=2+rnd()*rnd()*44,a=(rnd()-.5)*2.5,kx=Math.round(sin(a)*m),kz=Math.round(cos(a)*m),L=hypot(kx,kz)||1,ph=rnd()*n|0,A=1/L**1.05;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const s=S[(kx*x+kz*y+ph&511)];h[y*n+x]+=A*(.6*(1-1.7*abs(s))+.55*s)}}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const g=(a,b)=>h[(b&511)*n+(a&511)],i=(y*n+x)*4;d[i]=clamp(128+(g(x+1,y)-g(x-1,y))*330,0,255);d[i+1]=clamp(128+(g(x,y+1)-g(x,y-1))*330,0,255);d[i+2]=clamp(128+h[y*n+x]*62,0,255);d[i+3]=255}});
// r: soft cloud noise, g: billowy noise, b: cellular (foam lace), a: fine noise
U.cl.value=tex(256,d=>{const n=256,ch=[0,1,2].map(()=>new Float32Array(n*n));
 const oct=(h,f0,o,g,bil)=>{let amp=.5;for(let q=0,f=f0;q<o;q++,f*=2,amp*=g){const G=Array.from({length:f*f},rnd);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x/n*f,Y=y/n*f,a=X|0,b=Y|0,s=v=>v*v*(3-2*v),u=s(X-a),v=s(Y-b),k=(i,j)=>G[(j%f)*f+i%f];let e=mix(mix(k(a,b),k(a+1,b),u),mix(k(a,b+1),k(a+1,b+1),u),v);if(bil)e=abs(2*e-1);h[y*n+x]+=amp*e}}};
 oct(ch[0],4,6,.53);oct(ch[1],5,5,.55,1);oct(ch[2],24,3,.6);
 const P=[];for(let j=0;j<14;j++)for(let i=0;i<14;i++)P.push([(i+rnd())/14,(j+rnd())/14]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x/n,Y=y/n,gi=X*14|0,gj=Y*14|0;let a=9,b=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=P[((gj+j+14)%14)*14+(gi+i+14)%14];let dx=abs(p[0]-X),dy=abs(p[1]-Y);dx=min(dx,1-dx);dy=min(dy,1-dy);const e=hypot(dx,dy)*14;if(e<a){b=a;a=e}else if(e<b)b=e}
  const i=y*n+x;d[i*4]=clamp(ch[0][i]*255,0,255);d[i*4+1]=clamp(ch[1][i]*330,0,255);d[i*4+2]=clamp((1-sst(.0,.42,b-a))*255,0,255);d[i*4+3]=clamp(ch[2][i]*300,0,255)}});
{const q=new Uint8Array(LN*LN);for(let i=0;i<q.length;i++)q[i]=SD[i]+128;const t=new T.DataTexture(q,LN,LN,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.sdf.value=t}

/* ================= sky, aurora, storm light ================= */
const GSKY=`uniform float flash,t,fg,dy;uniform vec3 gd;uniform sampler2D cl;uniform vec3 bd;
#define GL gd
vec3 skyBase(vec3 d){float h=max(d.y,0.);float g=dot(normalize(d.xz+1e-5),GL.xz)*.5+.5;
 vec3 hor=mix(mix(vec3(.052,.082,.105),vec3(.36,.41,.4),pow(g,4.)),mix(vec3(.23,.25,.36),vec3(1.9,.82,.32),pow(g,3.2)),dy);vec3 c=mix(hor,mix(vec3(.02,.036,.052),mix(vec3(.05,.10,.21),vec3(.30,.24,.30),g*g),dy),smoothstep(0.,mix(.42,.55,dy),h));
 float b=max(dot(d,bd),0.);return c+flash*(vec3(.17,.21,.3)+vec3(.95,1.05,1.35)*pow(b,7.)*.9);}
vec3 fogc(vec3 d){return skyBase(normalize(vec3(d.x,.05+max(d.y,0.)*.4,d.z)))*.92;}
vec3 atm(vec3 c,vec3 w,vec3 cam){vec3 v=w-cam;float ds=length(v);v/=ds;float hf=exp(-max(w.y,0.)*.013);float f=1.-exp(-mix(1.,.55,dy)*pow(ds*.00062,1.35)*(.35+1.1*hf));
 f=max(f,1.-exp(-ds*ds*fg*fg*exp(-max(w.y,0.)*.004)));vec3 fc=fogc(v);fc=mix(fc,fc*.75+vec3(.05,.062,.07),min(1.,fg*160.));return mix(c,fc,clamp(f,0.,.985));}`;
const WGL=`uniform vec3 wa,rg;uniform sampler2D sdf;float sdist(vec2 p){return (texture2D(sdf,(p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${(LN*LC).toFixed(1)}).r*255.-128.)*4.;}`;
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`varying vec3 d;${GSKY}
 void main(){vec3 v=normalize(d);vec3 c=skyBase(v);
  if(v.y>0.){vec2 p=v.xz/(v.y+.14);float a0=atan(v.x,-v.z);
   vec3 au=vec3(0.);for(int i=0;i<4;i++){float f=float(i);float ce=.27+.085*f+.09*sin(a0*2.1+f*2.+t*.045)+.04*sin(a0*7.-t*.13+f*3.);float k=v.y-ce;
    float ray=texture2D(cl,vec2(a0*1.9+f*.3+t*.004,.1*f)).r*texture2D(cl,vec2(a0*5.5-t*.011,.5+f*.2)).a*2.6;au+=mix(vec3(.04,.95,.42),vec3(.42,.16,.8),smoothstep(.02,.3,k))*smoothstep(-.03,.012,k)*exp(-max(k,0.)*(7.5-f))*ray*(.55-.09*f);}
   float a=texture2D(cl,p*.047+vec2(t*.0012,t*.0018)).r,b=texture2D(cl,p*.13+vec2(-t*.002,t*.0034)+a*.3).r,e=texture2D(cl,p*.31+b*.25+t*.004).g;
   float m=smoothstep(.40,.62,a*.6+b*.36+e*.10);float g=pow(dot(normalize(v.xz),GL.xz)*.5+.5,3.);
   c+=(1.-dy)*au*(.05+1.05*(1.-m))*smoothstep(2.7,.8,abs(a0+.05));
   float lb=max(dot(v,bd),0.);vec3 lit=mix(mix(vec3(.06,.09,.115),vec3(.38,.42,.41),g),mix(vec3(.36,.27,.36),vec3(2.3,.92,.36),g),dy)*(.35+1.1*b),dk=mix(vec3(.011,.018,.025)+vec3(.03,.045,.06)*e,vec3(.09,.085,.13)+vec3(.16,.09,.09)*e,dy);
   vec3 cc=mix(lit,dk,smoothstep(.45,.72,b*.7+a*.4));cc+=flash*vec3(.75,.85,1.15)*(.12+2.6*pow(lb,9.))*(.25+1.3*b*e+.6*b);
   float cov=m*smoothstep(.02,.16,v.y)*mix(.96,.8,dy);
   vec3 md=normalize(vec3(gd.x,mix(.36,.13,dy),gd.z));float ma=acos(clamp(dot(v,md),-1.,1.));float disc=smoothstep(.0215,.0195,ma);
   float mar=texture2D(cl,(v.xz-md.xz)*9.+.3).r;vec3 mc=mix(vec3(2.6,2.75,2.7)*(.55+.75*smoothstep(.35,.6,mar)),vec3(30.,16.,6.),dy);
   vec3 halo=mix(vec3(.32,.38,.4)*exp(-ma*13.)+vec3(.10,.13,.15)*exp(-ma*4.),vec3(2.4,1.,.35)*exp(-ma*8.)+vec3(.8,.3,.1)*exp(-ma*2.6),dy);
   cc+=halo*(.5+b);c+=halo;c=mix(c+mc*disc*.0,cc,cov);c+=mc*disc*(1.-cov*.72);}
  {vec3 fc=fogc(v)*.75+vec3(.05,.062,.07);c=mix(c,fc,clamp(fg*150.,0.,.97)*smoothstep(.95,.12,v.y));}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
const sky=new T.Mesh(new T.SphereGeometry(10,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-1;
let bakeEnv;
{const s2=new T.Scene();s2.add(new T.Mesh(sky.geometry,skyM));const p=new T.PMREMGenerator(R);const tm=R.toneMapping;bakeEnv=()=>{const o=scene.environment;scene.environment=p.fromScene(s2,0,.1,100).texture;o?.dispose()};bakeEnv();R.toneMapping=tm}
scene.add(sky);scene.fog=new T.FogExp2(0x34434b,.0008);

/* ================= foam map: wakes, splashes and wash that linger on the water ================= */
const mkRT=()=>new T.WebGLRenderTarget(768,768,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
let fA=mkRT(),fB=mkRT();const NW=8;
const FU={p:{value:null},sh:{value:new T.Vector2()},b:{value:new T.Vector4()},s:{value:0},dt:{value:0},cl:U.cl,o:{value:new T.Vector2()},im:{value:[0,1,2].map(()=>new T.Vector4(0,0,9,0))},ob:{value:Array.from({length:NW},()=>new T.Vector4())},oz:{value:Array.from({length:NW},()=>new V3())}};
const fScene=new T.Scene(),fCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
fScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:FU,depthTest:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 u;uniform sampler2D p,cl;uniform vec2 sh,o;uniform vec4 b,im[3],ob[${NW}];uniform vec3 oz[${NW}];uniform float s,dt;
 void main(){vec2 q=u+sh;float e=1./768.;float v=texture2D(p,q).r;float bl=(texture2D(p,q+vec2(e,0)).r+texture2D(p,q-vec2(e,0)).r+texture2D(p,q+vec2(0,e)).r+texture2D(p,q-vec2(0,e)).r)*.25;
  v=mix(v,bl,min(1.,dt*1.2));if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)v=0.;v=max(0.,v*exp(-dt*.15)-dt*.012);
  vec2 w=(u-.5)*${FS}.;vec2 l=vec2(dot(w,vec2(b.w,-b.z)),dot(w,vec2(b.z,b.w)));vec4 N=texture2D(cl,(w+o)*.06);float ns=N.r*.8+N.g*.8;
  float hw=2.6*(1.-pow(clamp((l.y+1.)/9.8,0.,1.),2.4)),side=abs(l.x)-hw,in1=step(-8.2,l.y)*step(l.y,8.8);
  float ring=in1*smoothstep(1.6,.0,abs(side))*(.12+s*(.35+.65*smoothstep(-4.,7.,l.y)));
  float prop=smoothstep(2.3,.2,abs(l.x))*smoothstep(-13.,-9.,l.y)*step(l.y,-7.)*s*1.4;
  float arm=smoothstep(1.3,.0,abs(abs(l.x)-(2.4+max(0.,2.-l.y)*.34)))*smoothstep(-16.,-4.,l.y)*step(l.y,4.)*max(0.,s-.35)*1.1;
  float ad=(ring+prop+arm)*ns;
  for(int i=0;i<3;i++){float a=im[i].z;if(a<1.1){vec2 k=w-im[i].xy;vec2 m=vec2(dot(k,vec2(b.w,-b.z)),dot(k,b.zw)*.62);float r=length(m),R1=2.5+13.*sqrt(a);ad+=im[i].w*(smoothstep(3.2,0.,abs(r-R1))*(1.2-a)+smoothstep(R1,R1*.2,r)*.5*step(a,.5))*(.4+ns);}}
  for(int i=0;i<${NW};i++)if(oz[i].z>0.){vec2 k=w-ob[i].xy;vec2 m=vec2(dot(k,vec2(ob[i].w,-ob[i].z)),dot(k,ob[i].zw));float L=oz[i].x,B=oz[i].y;float h2=B*(1.-pow(clamp(m.y/L,0.,1.),2.4));
   ad+=oz[i].z*ns*(step(-L,m.y)*step(m.y,L*1.05)*smoothstep(1.2+B*.15,0.,abs(abs(m.x)-h2))*.75+smoothstep(B,.2,abs(m.x))*smoothstep(-L-5.,-L-1.,m.y)*step(m.y,-L+1.)*1.2);}
  gl_FragColor=vec4(max(v,min(1.35,ad)),0.,0.,1.);}`})));

/* ================= sea surface ================= */
const NG=small?230:300,sg0=new T.BufferGeometry();{const p=new Float32Array((NG+1)**2*3),ix=[],f=u=>u*105+u**5*2300;
 for(let j=0;j<=NG;j++)for(let i=0;i<=NG;i++){const k=(j*(NG+1)+i)*3;p[k]=f(i/NG*2-1);p[k+2]=f(j/NG*2-1)}
 for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const a=j*(NG+1)+i,c=a+NG+1;ix.push(a,c,a+1,a+1,c,c+1)}sg0.setAttribute('position',new T.BufferAttribute(p,3));sg0.setIndex(ix)}
const sea=new T.Mesh(sg0,new T.ShaderMaterial({uniforms:U,vertexShader:`uniform float t;varying vec3 wp;varying vec2 r;varying float sh;${WGL}
 vec3 o;void W(vec2 d,float k,float A,float w){float p=k*dot(d,r)-w*t;o.xz+=d*wa.z*A*cos(p);o.y+=A*sin(p);}
 void main(){r=(modelMatrix*vec4(position,1.)).xz;float s=-sdist(r);sh=.22+.78*smoothstep(0.,120.,s);o=vec3(0.);${glW('W')}float rq=(r.y+o.z*sh-rg.x)/rg.z;o.y+=rg.y*exp(-rq*rq);o*=sh;wp=vec3(r.x+o.x,o.y,r.y+o.z);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;varying vec2 r;varying float sh;${GSKY}${WGL}
 uniform vec3 cam,lampA,lampB,beamP,beamD,bp;uniform sampler2D rtx;uniform mat4 rvp;uniform float rk;uniform mat4 boatInv;uniform sampler2D foam,det;uniform vec2 foamC;uniform vec4 li[12];uniform vec3 lc[12],lhP;uniform vec2 lhD;
 vec3 N0;float J;
 void W(vec2 d,float k,float A,float w){A*=sh;float p=k*dot(d,r)-w*t,c=cos(p),s=sin(p);N0.xz-=d*k*A*c;N0.y-=wa.z*k*A*s;J-=wa.z*k*A*s;}
 float bx(vec3 o,vec3 d,vec3 c,vec3 h){vec3 m=(c-o)/d,k=abs(h/d);vec3 a=m-k,b=m+k;float n=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);return f<0.||n>f?0.:smoothstep(0.,1.2,f-n);}
 vec3 lamp(vec3 P,vec3 N,vec3 V,vec3 lp,vec3 col,float pw){vec3 L=lp-P;float d2=dot(L,L);L*=inversesqrt(d2);vec3 H=normalize(L+V);return col*pw/(1.+d2)*(max(dot(N,L),0.)*vec3(.03,.06,.06)+pow(max(dot(N,H),0.),110.)*1.7);}
 void main(){vec3 b=(boatInv*vec4(wp,1.)).xyz;float f=-b.z;
  float hw=2.42*(1.-pow(clamp((f+.8)/9.,0.,1.),2.4))*smoothstep(-7.75,-7.6,f)*pow(clamp((b.y+1.3)/3.1,0.,1.),.32+.75*pow(clamp((f-.8)/8.6,0.,1.),1.3));
  if(abs(b.x)<hw-.14&&b.y>-.9&&b.y<4.5&&f<8.2)discard;
  N0=vec3(0.,1.,0.);J=1.;${glW('W')}float rq=(wp.z-rg.x)/rg.z,re=exp(-rq*rq)*sh;N0.z+=2.*rq/rg.z*rg.y*re;J-=smoothstep(.72,1.,re)*min(rg.y*.13,.8);
  float dist=length(cam-wp);vec3 V=(cam-wp)/dist;vec2 q=wp.xz;float fd=1./(1.+dist*.007);
  vec3 a1=texture2D(det,q*.031+vec2(.012,-.03)*t*.8).xyz,a2=texture2D(det,mat2(.8,.6,-.6,.8)*q*.083+vec2(-.02,-.05)*t).xyz,a3=texture2D(det,mat2(.6,-.8,.8,.6)*q*.0093+vec2(0.,-.008)*t).xyz,a4=texture2D(det,q*.24+vec2(.03,-.09)*t).xyz;
  // cat's paws: gusts darken and roughen patches of water
  float gust=smoothstep(.35,.7,texture2D(cl,q*.0032+vec2(.004,-.02)*t).r);
  vec2 dn=((a1.xy-.5)*.8+(a2.xy-.5)*.62*fd+(a4.xy-.5)*.35*fd*fd)*(.65+.7*gust)*(.7+.35*wa.y)+(a3.xy-.5)*.5;
  vec3 N=normalize(vec3(N0.x-dn.x,N0.y,N0.z-dn.y));float nv=dot(N,V);if(nv<.03){N=normalize(N+V*(.03-nv));nv=.03;}
  float F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.55),smoothstep(20.,350.,dist));
  vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y);vec3 rc=skyBase(Rf);rc*=.55+.9*texture2D(cl,Rf.xz/(Rf.y+.3)*.09).r;
  // mountains close in the horizon, so low reflections are dark rock and snow
  float mt=smoothstep(.55,.12,Rf.y+a3.x*.2-.1);rc=mix(rc,vec3(.02,.032,.042)+vec3(.05,.06,.07)*smoothstep(.45,.6,a3.z)+flash*.12,mt*.62)+vec3(.0,.045,.02)*smoothstep(.3,.7,Rf.y);
  // true reflections: follow the reflected ray and look it up in the mirrored render of the fjord
  if(rk>0.){vec4 rp=rvp*vec4(wp+Rf*mix(140.,650.,smoothstep(30.,500.,dist)),1.);vec2 ru=rp.xy/rp.w*.5+.5;vec2 re2=smoothstep(vec2(0.),vec2(.06),ru)*smoothstep(vec2(1.),vec2(.94),ru);float rw=rk*step(0.,rp.w)*re2.x*re2.y;
   if(rw>.001){vec2 bl2=vec2(.0012,.004)*(1.+2.*gust);vec3 r3=texture2D(rtx,ru).rgb*.4+(texture2D(rtx,ru+bl2).rgb+texture2D(rtx,ru-bl2).rgb+texture2D(rtx,ru+bl2*vec2(-1.,2.)).rgb)*.2;rc=mix(rc,min(r3,vec3(9.)),rw);}}
  if(dist<100.){vec3 rd=normalize((boatInv*vec4(Rf,0.)).xyz)+1e-4;rc=mix(rc,vec3(.02,.028,.03),bx(b,rd,vec3(0.,.4,0.),vec3(2.3,1.5,7.6))*.9);rc=mix(rc,vec3(.42,.26,.12),bx(b,rd,vec3(0.,3.3,-2.7),vec3(1.6,2.2,2.))*.8);}
  float th=max(0.,wp.y*.17+.1)*smoothstep(1.,.55,N.y);float bk=pow(max(dot(-V.xz,GL.xz),0.)*.7+.3,2.);
  vec3 body=vec3(.0035,.0115,.0165)*(1.+dy*2.2)+vec3(.012,.085,.078)*th*(.35+bk)*(2.2+3.*dy)+flash*vec3(.012,.035,.045)*(1.+th*3.);
  vec3 c=mix(body,rc,F);
  // moon glitter
  c+=mix(vec3(1.,1.1,1.1),vec3(9.,4.2,1.5),dy)*pow(max(dot(N,normalize(V+normalize(vec3(gd.x,mix(.36,.13,dy),gd.z)))),0.),240.)*1.3;
  // foam: soft patches at three sizes, bent out of shape, with bubbles eaten out of the thin parts
  vec4 c3=texture2D(cl,vec2(dot(q,vec2(.88,-.47))*.034,dot(q,vec2(.47,.88))*.0062)+t*.002);vec2 wq=q+(texture2D(cl,q*.021+t*.003).rg-.5)*9.+(a1.xy-.5)*2.2;
  vec4 c1=texture2D(cl,wq*.047),c2=texture2D(cl,mat2(.77,.64,-.64,.77)*wq*.149+.3),c4=texture2D(cl,mat2(.45,-.89,.89,.45)*q*.43+a2.xy*.05),c5=texture2D(cl,q*1.31+a4.xy*.06);
  float near=smoothstep(60.,12.,dist),fx=clamp(((c1.r*.42+c2.r*.36+c4.r*.22)-.30)*2.5,0.,1.);fx=mix(fx,fx*(.62+.75*c4.a),.6);fx-=near*.10*(c5.g*.7+c5.b*.3)*c4.g*2.;
  #define FOAM(d,s) smoothstep(1.-(d),1.-(d)+s,fx+.02)
  float br=smoothstep(.56,.14,J+(c1.r-.5)*.75);float cr=FOAM(br*1.05,.30)*smoothstep(0.,.25,br);
  float st=smoothstep(.56,.74,c3.r)*FOAM(.34+.12*wa.y*gust,.35)*(.35+.3*wa.y)*(.4+gust*.6);
  float s0=-sdist(q);if(s0<-5.)discard;float surf=smoothstep(26.,2.,s0+(c1.r-.5)*22.+sin(t*.9+q.y*.05)*4.)*(.15+.85*FOAM(.62,.4));
  float wk=0.;vec2 fu=(q-foamC)/${FS}.+.5;if(fu.x>0.&&fu.y>0.&&fu.x<1.&&fu.y<1.){vec2 ed=smoothstep(.5,.42,abs(fu-.5));wk=texture2D(foam,fu).r*ed.x*ed.y;}
  float wf=FOAM(clamp(wk*1.05,0.,1.1),.34)*smoothstep(.02,.25,wk);float fo=clamp(cr*.95+st+wf+surf*.7,0.,1.);
  // air beaten into the water turns it pale green round the foam
  float aer=clamp(wk*.75+br*.45+surf*.4,0.,1.)*(.6+.6*c1.r);c=mix(c,(mix(vec3(.035,.09,.092),vec3(.12,.19,.18),dy)+vec3(.02,.07,.06)*bk)*(.7+.5*max(0.,N.y))+rc*F*.6,aer*mix(.30,.62,bk));
  vec3 LA=vec3(1.,.72,.42),L=lamp(wp,N,V,lampA,LA,130.)+lamp(wp,N,V,lampB,LA,60.);
  vec3 bl=wp-beamP;float bd2=length(bl);bl/=bd2;float cone=smoothstep(.9,.985,dot(bl,beamD))*120./(60.+bd2*bd2*.3)*smoothstep(3.,9.,bd2);
  L+=cone*LA*(vec3(.02,.05,.05)+pow(max(dot(N,normalize(V-bl)),0.),40.)*.9);
  for(int i=0;i<12;i++)if(li[i].w>0.)L+=lamp(wp,N,V,li[i].xyz,lc[i],li[i].w*26.);
  if(flash>.01){vec3 bv=normalize(bp-wp);L+=flash*vec3(.8,.9,1.2)*(pow(max(dot(N,normalize(V+bv)),0.),60.)*1.5+max(dot(N,bv),0.)*vec3(.02,.05,.06));}
  vec2 lw=wp.xz-lhP.xz;float lr=length(lw);float lb=smoothstep(.985,.9995,abs(dot(lw/lr,lhD)))*exp(-lr*.003)*smoothstep(10.,40.,lr);
  L+=lb*vec3(1.,.9,.68)*(.04+.35*pow(max(0.,dot(N,normalize(V+normalize(lhP-wp)))),24.));
  vec3 dA=lampA-wp;float fa=70./(12.+dot(dA,dA))*max(0.,normalize(dA).y+.15);
  vec3 fl=mix(vec3(.17,.215,.24),vec3(.62,.50,.50),dy)*(.55+.6*max(0.,dot(N,normalize(vec3(-.5,.7,-.5)))))+flash*vec3(.5,.58,.75);
  c=mix(c+L,fl*(.52+.5*fx+.35*c4.r*near+.12*c5.r*near)+LA*(fa*.3+cone*.36)+vec3(1.,.9,.68)*lb*.25,fo);
  gl_FragColor=vec4(atm(c,wp,cam),1.);}`}));
sea.frustumCulled=false;scene.add(sea);

/* ================= Blender models ================= */
const SMAT=new T.MeshStandardMaterial();
function geo(D,C){const[n,N,gl,sc,w,o]=D,B=FLEET.bin;let k=o;   // unpacks what pack.py wrote
 const ix=new Uint32Array(N),P=new Float32Array(n*3),Z=new Float32Array(n*3),R=[new Uint8Array(n),new Uint8Array(n)];
 for(let i=0,h=-1;i<N;i++){let d=B[k+i]|B[k+N+i]<<8;if(w>2)d|=B[k+2*N+i]<<16|B[k+3*N+i]<<24;const v=ix[i]=h+1-d;if(v>h)h=v}k+=N*w;
 for(let c=0;c<3;c++){for(let i=0,a=0;i<n;i++){a=(a+(B[k+i]|B[k+n+i]<<8))<<16>>16;P[i*3+c]=a/sc}k+=2*n}
 for(let c=0;c<3;c++){for(let i=0,a=0;i<n;i++){a=(a+B[k+i])<<24>>24;Z[i*3+c]=a/127}k+=n}
 for(let c=0;c<2;c++){for(let i=0,a=0;i<n;i++)R[c][i]=a=(a+B[k+i])&255;k+=n}
 const ao=R[0],mt=R[1],q=new T.BufferGeometry();q.setIndex(new T.BufferAttribute(ix,1));q.setAttribute('position',new T.BufferAttribute(P,3));q.setAttribute('normal',new T.BufferAttribute(Z,3));
 const co=new Float32Array(n*3),am=new Float32Array(n*2);for(let i=0;i<n;i++){co.set(C[mt[i]]||[1,0,1],i*3);am[i*2]=ao[i]/255;am[i*2+1]=mt[i]}q.setAttribute('color',new T.BufferAttribute(co,3));q.setAttribute('am',new T.BufferAttribute(am,2));if(gl<N){const w=q.gl=new T.BufferGeometry();for(const k in q.attributes)w.setAttribute(k,q.attributes[k]);w.setIndex(new T.BufferAttribute(ix.slice(gl),1));q.setIndex(new T.BufferAttribute(ix.slice(0,gl),1))}return q}
const model=(g,m)=>{const o=new T.Mesh(g,m);if(g.gl){const w=new T.Mesh(g.gl,glassM);w.renderOrder=2;o.add(w)}return o};
const pal=o=>[o.hull||[.03,.075,.085],[.6,.6,.56],[.17,.125,.085],[.075,.085,.09],[.028,.027,.026],[1,.72,.38],[1,.85,.6],o.accent||[.72,.13,.025],[.24,.12,.065],o.trim||[.05,.14,.13],[.05,.12,.09],[.085,.087,.085],[.8,.8,.8],[.045,.05,.055],[.68,.68,.63],[.13,.13,.128],[.45,.24,.16],[.2,.22,.23],[.66,.72,.80],
 // 19 on: chrome, window, tyre, black plastic, oilskins, fish, red lens, aluminium, seats, amber lens, work clothes, lit interior, white marking, deck paint, steel hull, wet road, ice
 [.78,.79,.8],[.02,.03,.03],[.022,.022,.023],[.026,.027,.029],o.oil||[.80,.33,.02],[.36,.40,.43],[.42,.012,.01],[.52,.54,.55],[.05,.055,.065],[.75,.24,.02],[.022,.035,.07],[.62,.46,.30],[.75,.75,.72],o.deck||[.06,.15,.10],o.hull||[.03,.075,.085],[.04,.043,.048],[.34,.44,.52]];
function mat(o={}){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.0,side:T.DoubleSide,fog:false,envMapIntensity:o.env??1.5});
 const mu={wl:{value:o.wl??.12},lp:{value:new V3(...(o.lamp||[0,0,0]))},ls:{value:o.ls||0},rust:{value:o.rust??1},scl:{value:o.tex||1},dmg:o.dmg||{value:0},veh:{value:o.veh||0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{fg:U.fg,dy:U.dy,gd:U.gd,cl:U.cl,flash:U.flash,t:U.t,bd:U.bd,tl:U.tl,van:U.van,li:U.li,lc:U.lc},mu);
  s.vertexShader=`attribute vec2 am;varying vec2 vm;varying vec3 op,on,wv,vic,ov;varying float vs;
#ifdef USE_INSTANCING
attribute vec4 ic;
#endif
`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vm=am;op=position;on=normal;mat4 imx=mat4(1.);vic=vec3(.6);vs=0.;
#ifdef USE_INSTANCING
imx=instanceMatrix;vic=ic.rgb;vs=ic.a;
#endif
wv=(modelMatrix*imx*vec4(position,1.)).xyz-cameraPosition;ov=transpose(mat3(modelMatrix*imx))*wv;`);
  s.fragmentShader=`varying vec2 vm;varying vec3 op,on,wv,vic,ov;varying float vs;uniform vec3 lp;uniform float wl,ls,rust,scl,dmg,veh,van;uniform vec4 li[12];uniform vec3 lc[12];float wet,bmp,wear,mud;
${GSKY}
vec4 tri(float s){s*=scl;vec3 w=abs(on);w/=w.x+w.y+w.z;return texture2D(cl,op.zy*s+vs)*w.x+texture2D(cl,op.xz*s+vs)*w.y+texture2D(cl,op.xy*s+vs)*w.z;}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.989,78.233)))*43758.545);}
// a room behind each window: follow the eye's ray to the walls, floor, ceiling and furniture
vec3 room(float vq,float far_){bool sx=abs(on.x)>.5;vec3 D=normalize(ov);float w=sx?3.4:4.2,u=(sx?op.z+1.7:op.x)/w,v=(op.y-.75)/2.6,du=sx?D.z:D.x,dn=max(-dot(D,on),.06),sd=sx?on.x*3.:on.z*7.;
 vec2 id=vec2(floor(u)+sd,floor(v));float r=hs(id+vq),r2=hs(id*1.7+vq+3.1),lit=step(.36,r),fu=fract(u)*w,fv=fract(v)*2.6;
 float tu=(du>0.?w-fu:-fu)/(abs(du)<1e-3?1e-3:du),tv=(D.y>0.?2.6-fv:-fv)/(abs(D.y)<1e-3?1e-3:D.y),tn=2.9/dn,tt=min(tu,min(tv,tn));vec3 P=vec3(fu+du*tt,fv+D.y*tt,dn*tt);
 vec3 wall=r2<.3?vec3(.62,.54,.40):r2<.55?vec3(.38,.46,.42):r2<.8?vec3(.66,.60,.52):vec3(.46,.30,.22),c=wall;
 if(tt==tv)c=D.y>0.?vec3(.85,.80,.70):vec3(.26,.15,.08)*(.7+.5*fract(P.x*5.));
 else if(tt==tn){vec2 a=abs(P.xy-vec2(w*(.3+.4*r2),1.65));c=max(a.x-.42,a.y-.30)<0.?(max(a.x-.36,a.y-.24)<0.?vec3(.12,.2,.28)+.3*hs(floor(P.xy*7.)):vec3(.1)):c;if(abs(P.x-w*(.85-.6*r2))<.42&&P.y<2.)c*=.45;}
 else c*=.75;
 float t1=(1.1+r2)/dn;if(t1<tt){vec2 q=vec2(fu+du*t1,fv+D.y*t1);float x=q.x-w*(.2+.5*r);float f=step(q.y,.78+.10*step(.55,abs(x)))*step(abs(x),.95);f=max(f,step(length((q-vec2(w*r2,1.05))*vec2(1.3,1.)),.34)*step(.5,r));c=mix(c,mix(vec3(.10,.07,.06),vec3(.07,.12,.08),step(.9,q.y)),f);}
 vec3 L=vec3(w*.5,2.2,1.5)-P;float g=1.1/(.45+dot(L,L)*.42);
 if(r2>.62&&r2<.86){float f=.75+.25*sin((sx?op.z:op.x)*46.+sin(op.y*2.)*2.);c=mix(c*g,vec3(.62,.52,.38)*f,.78);g=1.;}   // drawn curtains
 return mix(c*g*mix(vec3(.012,.016,.022),vec3(1.25,.74,.34),lit),mix(vec3(.006,.008,.011),vec3(.95,.55,.25),lit),far_);}
`+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   float id=floor(vm.y+.5),a=vm.x,vq=floor(vs*997.+.5)*.137;vec4 T1=tri(.16),T2=tri(.7);float n1=T1.r,n2=T2.r,dr=texture2D(cl,vec2((op.z+op.x)*.9*scl+vs,op.y*.06*scl)).r;bmp=0.;vec3 k=diffuseColor.rgb;float wd=length(wv),dt_=smoothstep(130.,25.,wd);
   wear=mud=0.;if(veh>0.){float cv=length(fwidth(on))/max(length(fwidth(op)),1e-5);wear=smoothstep(9.,26.,cv)*smoothstep(.50,.66,n2*.6+n1*.4)*dt_;}
   if(id==33.){float y=op.y+(n2-.5)*.06;vec2 pl=abs(fract(vec2(op.z*.42+.5*step(.5,fract(op.y*.5)),op.y*1.0))-.5);float sm=smoothstep(.488,.5,pl.x)+smoothstep(.478,.5,pl.y);bmp=(.012*sm+.02*n1)*dt_;k*=1.-.12*sm*dt_;
     float st=texture2D(cl,vec2(op.z*.9,op.y*.05)).r;k=mix(k,k*.6+vec3(.10,.105,.10),smoothstep(.52,.78,st)*.45);
     if(y<wl)k=vec3(.16,.03,.022)*(.7+.6*n2);else if(y<wl+.16/scl)k=vec3(.5,.5,.46);k=mix(k,vec3(.05,.065,.045),smoothstep(wl+.7,wl-.2,op.y+n1*.7)*.55);}
   if(id==32.)k*=.62+.7*n2*T1.g*1.4;
   if(id==21.)k=mix(k,vec3(.20,.195,.185),smoothstep(.42,.75,n1*.5+n2*.6)*.35);
   if(id==26.)k*=.72+.4*n2;
   if(id==24.){float b=smoothstep(-.25,.75,on.y);k=mix(vec3(.55,.57,.56),mix(vec3(.05,.09,.11),vec3(.16,.21,.23),n2),b);}
   if(id==23.||id==29.||id==27.){k*=.6+.75*n2;if(id==23.){float cz=texture2D(cl,vec2((op.x+op.z)*1.7,op.y*1.1)).r;k*=.62+.6*cz;bmp=.03*cz;}}
   if(id<.5){float y=op.y+(n2-.5)*.05;if(y<wl)k=vec3(.17,.035,.024);else if(y<wl+.16/scl)k=vec3(.5,.5,.46);
     float g=abs(fract(op.y*4.2*scl)-.5)*2.;bmp=-.010*smoothstep(.86,1.,g)*dt_;k*=1.-.35*smoothstep(.88,1.,g)*dt_;
     k=mix(k,vec3(.05,.065,.045),smoothstep(wl+.55,wl-.2,op.y+n1*.6)*.45);}
   if(id==2.){float g=fract(op.x*5.),e=smoothstep(0.,.07,g)*smoothstep(1.,.93,g);k*=.35+.65*e;k*=.55+.9*texture2D(cl,vec2(floor(op.x*5.)*.37+op.x*.3,op.z*.05)).r;bmp=.006*e*dt_;}
   if(id==11.){float up=on.y,w=smoothstep(4.2,1.4,op.y+n1*2.5);float cr=T2.g;k=mix(vec3(.05,.053,.055),vec3(.17,.17,.165),n1*.5+T2.a*.4)*(.55+.7*cr);k=mix(k,vec3(.045,.06,.028)*(.5+n2),smoothstep(.55,.85,up)*smoothstep(4.,7.,op.y));k=mix(k,vec3(.012,.014,.013),w*.88);bmp=.25*cr+.1*T2.a;}
   if(id==12.&&vs<0.){vec2 bq=vec2((abs(on.x)>.5?op.z:op.x)*1.1+floor(op.y*1.7)*.5,op.y*1.7);k=vic*(.55+.55*hs(floor(bq)))*(.8+.3*n2);vec2 e=abs(fract(bq)-.5);k*=1.-.45*smoothstep(.43,.49,max(e.x*.97,e.y))*dt_;bmp=.03*smoothstep(.49,.42,max(e.x,e.y))*dt_;}
   else if(id==12.){float al=abs(on.x)>.5?op.z:op.x,bi=floor(op.y*5.2),g=fract(op.y*5.2),jn=al*.23+hs(vec2(bi,vq))*9.,hb=hs(vec2(bi,floor(jn)+vq)),gr=texture2D(cl,vec2(al*.22+hb*5.,op.y*3.1)).r;
     k=vic*(.80+.4*n2)*mix(1.,(.92+.22*hb)*(.88+.28*gr),dt_);bmp=(.018*g+.004*gr)*dt_;float jl=abs(fract(jn)-.5);float fw=fwidth(op.y)*5.2;k*=1.-dt_*max(.5*(1.-smoothstep(.02,.09+fw*1.6,min(g,1.-g))),.5*smoothstep(.4975,.5,jl));
     // paint worn to grey wood on some houses, dirt running down from the eaves and sills, damp green feet
     float wn=smoothstep(.76,.90,n1*.55+gr*.40+n2*.25+.08*hs(vec2(vq,2.)))*step(.55,hs(vec2(vq,5.)))*dt_;k=mix(k,vec3(.21,.195,.175)*(.6+.7*gr),wn*.85);
     k*=1.-.24*smoothstep(.5,.72,dr)*(.5+.5*n2);k*=mix(.62,1.,smoothstep(.0,1.6,op.y+n1));k=mix(k,k*vec3(.7,.85,.6),smoothstep(2.2,.7,op.y+n2)*.6);}
   if(id==13.){float r=op.y*4.6;float c=hs(floor(vec2(op.z*2.6+floor(r)*.5,r))+vq);k=vec3(.05,.055,.062)*(.6+.8*c);float g=fract(r);k*=.6+.4*smoothstep(0.,.15,g);bmp=.02*g*dt_;float sn=smoothstep(.5,.62,T1.r*.7+n2*.4+vs*.1);k=mix(k,vec3(.5,.55,.6)*(.8+.3*n2),sn);if(sn>.5)bmp=.02*n2;}
   if(id==15.){k*=(.62+.5*T2.a)*(.75+.45*n1);k*=1.-.12*smoothstep(.5,.75,dr);bmp=.005*T2.a+.004*n2;}
   if(id==35.)k*=.8+.4*n2;
   if(id==34.){float x=abs(a-.5)*6.6+(n2-.5)*.4,tk=max(smoothstep(.5,.15,abs(x-.95)),smoothstep(.5,.15,abs(x-2.5))),gr=texture2D(cl,op.xz*2.9).g,sl=smoothstep(.50,.68,n1*.35+n2*.45+gr*.2+.22*smoothstep(2.6,3.3,x))*(1.-.95*tk);
     k=mix(vec3(.040,.043,.048)*(.55+.9*gr)*(1.-.45*tk),vec3(.33,.36,.41)*(.7+.5*gr),sl*.75);bmp=(.003*gr+.02*sl)*dt_;mud=sl;}
   if(id==14.||id==17.||id==1.)k*=.8+.3*n2;
   if(id==18.){k*=.9+.16*n2;bmp=.02*n2*dt_;}
   if(id==10.){k*=.35+1.3*T2.a;bmp=.03*texture2D(cl,op.xz*2.3).b;}
   if(id<2.||id==9.||id==17.||id==33.||id==14.&&ls>0.){float ru=smoothstep(.62,.84,n1*.42+dr*.42+(1.-a)*.2)*rust*.8;ru=max(ru,dmg*smoothstep(.62-.25*dmg,.7,T1.g*.6+n2*.5));k=mix(k,vec3(.16,.055,.02)*(.45+n2),ru*.8);k=mix(k,vec3(.012),dmg*smoothstep(.55,.75,T1.r*.7+T1.g*.45)*.85);}
   else if(id==3.||id==8.)k*=.55+.9*n2;
   if(id<5.||id>6.&&id!=34.)k*=mix(.18,1.,a);if(veh>0.){float pt=id<2.||id==7.||id==9.||id==14.||id==17.||id==33.?1.:0.;k=mix(k,mix(vec3(.13,.06,.035),vec3(.30,.31,.31),step(.5,T1.a)),wear*pt*min(1.,rust*1.6));
     k*=mix(1.,.55+.45*smoothstep(.0,.55,a),pt);  // grime settles in the corners
     if(veh>1.5&&(pt>0.||id==26.||id==22.||id==20.)){mud=clamp((1.-smoothstep(.15,1.0,op.y-(n1-.5)*.8-(dr-.5)*.5))*(.75+.6*n2)+.12*n1,0.,.9);k=mix(k,vec3(.105,.092,.08)*(.7+.6*n2),mud);wet=0.;}
     else if(pt>0.){float s=smoothstep(.55,.85,dr*.75+n1*.25)*abs(on.y-1.)*.35;k=mix(k,vec3(.42,.43,.42),s*.45);}}
   wet=n1;diffuseColor.rgb=k;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=id==35.?.06:id==34.?.16+.6*mud+.2*smoothstep(.5,.3,wet):id==19.?.1:id==26.?.34+.25*wet:id==21.||id==27.||id==29.?.86:id==22.?.52:id==23.?.36:id==24.||id==25.||id==28.?.2:id==30.?.7:id==32.?mix(.18,.6,smoothstep(.35,.6,wet)):veh>1.5&&(id==1.||id==7.)?.12+.22*smoothstep(.45,.7,wet)+.5*smoothstep(.3,.9,mud):id==18.?.75:id==11.||id==15.?.62:id==12.?.7:id==13.?.42:id==10.||id==4.?.8:id==5.?.08:id==2.?mix(.12,.5,smoothstep(.4,.6,wet)):mix(.16,.6,smoothstep(.35,.62,wet));`)
  .replace('#include <metalnessmap_fragment>',`float metalnessFactor=id==19.?1.:id==26.?.85:id==3.?.55:id==24.?.35:max(metalness,wear*.3);`)
  .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
   if(veh>0.&&(id<2.||id==7.||id==9.||id==33.||id==14.))material.specularColor=vec3(veh>1.5?.13:.07);if(id==5.&&vs>0.||id==35.)material.specularColor=vec3(.10);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(bmp!=0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dd=dot(sx,R1);vec3 gg=sign(dd)*(dFdx(bmp)*R1+dFdy(bmp)*R2);normal=normalize(abs(dd)*normal-gg);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(id==5.&&vs>0.){diffuseColor.rgb=vec3(.01);totalEmissiveRadiance=room(vq,smoothstep(45.,110.,wd));}
   else if(id==5.){diffuseColor.rgb=vec3(.01);float on_=vs<0.?1.:vs>0.?step(.34,hs(vec2(floor((abs(on.x)>.5?op.z:op.x+40.)*.5+20.3),floor(op.y*.37))+vq)):1.;
    float gr=vs>0.?.55+.5*n1:.35+.9*smoothstep(-.4,.5,fract(op.y*.9+.1)-.3+n2*.3);totalEmissiveRadiance=mix(vec3(1.,.5,.17),vec3(1.,.74,.42),n1)*gr*(vs>0.?1.5:1.35)*on_+vec3(.012,.016,.02)*(1.-on_);}
   if(id==6.)totalEmissiveRadiance=vec3(1.,.8,.52)*10.;if(id==30.)totalEmissiveRadiance=diffuseColor.rgb*vec3(1.5,1.12,.72)*(.35+.65*a);if(id==27.&&veh>0.&&veh<1.5)totalEmissiveRadiance=diffuseColor.rgb*vec3(1.2,.8,.5);if(id==25.||id==28.)totalEmissiveRadiance=diffuseColor.rgb*.35;`)
  .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*flash*vec3(.8,.92,1.2)*(.35+1.5*max(0.,dot(inverseTransformDirection(normal,viewMatrix),bd)))*a;
   if(van>.5&&wd<130.){vec3 P=wv+cameraPosition,Nw=inverseTransformDirection(normal,viewMatrix),Vw=-wv/wd;float gs=roughnessFactor<.45?1.-roughnessFactor*2.:0.;
    for(int i=0;i<5;i++){vec3 L=li[i].xyz-P;float d2=dot(L,L);L*=inversesqrt(d2);if(li[i].w<=0.||L.y<.2||d2>600.)continue;float e=li[i].w*pow(L.y,2.2)*78./(9.+d2);outgoingLight+=lc[i]*e*(diffuseColor.rgb*(.12+.88*max(0.,dot(Nw,L)))*a*.9+gs*.20*pow(max(0.,dot(Nw,normalize(L+Vw))),70.));}}
   if(ls>0.){vec3 L=lp-op;float d2=dot(L,L);outgoingLight+=diffuseColor.rgb*vec3(1.,.7,.4)*ls*max(0.,dot(normalize(on),L*inversesqrt(d2))*.8+.2)/(1.+d2)*a;}
   #ifdef VLIT
   {vec2 q=(wv.xz+cameraPosition.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/4096.;outgoingLight+=diffuseColor.rgb*vec3(1.,.62,.28)*(vs<0.?.75*exp(-max(op.y-1.,0.)*.035):.55*exp(-max(op.y-1.,0.)*.28))*(.6+.4*n2);}
   #endif
   {float hold=id==5.||id==6.?.45:1.;vec3 c0=outgoingLight;outgoingLight=mix(c0,atm(c0,wv+cameraPosition,cameraPosition),hold);}
   #include <opaque_fragment>`).replace('uniform vec3 lp;',(o.vlit?'\n#define VLIT\n':'')+'uniform sampler2D tl;uniform vec3 lp;')};
 m.customProgramCacheKey=()=>'m'+(o.vlit?1:0);return m}
const glassM=new T.MeshStandardMaterial({color:0x0a1212,roughness:.04,metalness:0,envMapIntensity:2.2,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});
glassM.onBeforeCompile=s=>{s.uniforms.cl=U.cl;s.vertexShader='varying vec3 op;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nop=position;');s.fragmentShader='varying vec3 op;uniform sampler2D cl;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float fz=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);float dm=texture2D(cl,op.zy*.5+op.x).r,al=.20+.55*fz+.16*smoothstep(.5,.8,dm);gl_FragColor=vec4(outgoingLight*(1.+3.*fz)+vec3(.012,.014,.014)*dm,al);`).replace('#include <premultiplied_alpha_fragment>','')};
glassM.blending=T.CustomBlending;glassM.blendSrc=T.OneFactor;glassM.blendDst=T.OneMinusSrcAlphaFactor;
const DMG={value:0},boat=new T.Group();scene.add(boat);{const g=geo(FLEET.boat,pal({})),m=model(g,mat({dmg:DMG,rust:.75,veh:1}));m.castShadow=m.receiveShadow=true;boat.add(m);m.add(new T.Mesh(geo(FLEET.boatname,pal({})),m.material))}
const hemi=new T.HemisphereLight(0x8fb0c4,0x0d1a20,.55);scene.add(hemi);
const moon=new T.DirectionalLight(0xc4d6e6,1.5);moon.position.set(-80,40,38);scene.add(moon);
const rim=new T.DirectionalLight(0xc8d4cc,1.1);rim.position.set(-48,30,-88);scene.add(rim);
const boltL=new T.DirectionalLight(0xc8d8ff,0);scene.add(boltL);
const warm=0xffb468,fl=new T.SpotLight(warm,150,26,.95,.6,1.7);fl.position.set(0,6.9,-.1);fl.target.position.set(0,.6,4.6);fl.castShadow=true;fl.shadow.mapSize.set(2048,2048);fl.shadow.bias=-.0015;fl.shadow.normalBias=.03;fl.shadow.camera.near=.6;boat.add(fl,fl.target);
const fore=new T.SpotLight(warm,60,16,.8,.7,1.6);fore.position.set(0,6.2,-5);fore.target.position.set(0,2.4,-9);boat.add(fore,fore.target);
const gl=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.08,'#fffc');q.addColorStop(.25,'#fff3');q.addColorStop(.6,'#ffffff0c');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const glow=(p,s,c,o,par=boat)=>{const m=new T.Sprite(new T.SpriteMaterial({map:gl,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o,fog:false}));m.position.set(...p);m.scale.setScalar(s);par.add(m);return m};
for(const x of[-1.2,1.2])glow([x,5.65,-1.0],1.3,0xffb060,.45);for(const x of[-.7,.7])glow([x,5.85,-4.95],1.5,0xffc880,.5);glow([0,11.1,-.8],1.6,0xffe0b0,.55);
function shaft(len,r0,r1,pw,col){const q=new T.CylinderGeometry(r1,r0,len,40,1,true);q.translate(0,len/2,0);q.rotateX(-PI/2);
 return new T.Mesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(col)},p:{value:pw},L:{value:len},cl:U.cl,t:U.t},
 vertexShader:`varying vec3 n,v;varying float z;void main(){z=-position.z;vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec3 n,v;varying float z;uniform vec3 c;uniform float p,L,t;uniform sampler2D cl;void main(){float f=max(abs(dot(normalize(n),normalize(v))),1e-4);float u=z/L;float a=pow(f,1.7)*pow(max(0.,1.-u),1.8)*smoothstep(0.,.02,u);a*=.5+.9*texture2D(cl,gl_FragCoord.xy*.0016+vec2(t*.05,t*.23)).r;gl_FragColor=vec4(c*a*p*smoothstep(1.,7.,length(v)),1.);}`}))}
{const b=shaft(48,.3,9,.12,0xffd090);b.position.set(0,5.85,-5);b.rotation.x=-.17;boat.add(b)}

/* Norwegian flag, 22:16 */
const flagG=new T.PlaneGeometry(22,16,18,8);flagG.translate(11,0,0);const flagM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`uniform float t;varying vec2 q;varying float s;varying vec3 w;void main(){vec3 p=position;q=vec2(p.x,p.y+8.);float a=p.x/22.;float k=p.x*.42-t*10.5+modelMatrix[3].x;p.z+=sin(k)*2.*a+sin(k*.47+p.y*.12)*1.7*a;p.y-=a*a*1.6;s=cos(k)*a;w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec2 q;varying float s;varying vec3 w;uniform vec3 cam;${GSKY}void main(){float x=abs(q.x-8.),y=abs(q.y-8.);float d=min(x,y);vec3 c=d<1.?vec3(.0,.03,.14):d<2.?vec3(.56):vec3(.44,.01,.022);float wv=fract(sin(dot(floor(q*9.),vec2(12.98,78.2)))*437.);c*=.9+.12*wv;gl_FragColor=vec4(atm(c*(.55+dy*.75+.38*s+flash),w,cam),1.);}`});
const poleM=new T.MeshStandardMaterial({color:0xcfcabb,roughness:.5});
function flag(par,x,y,z,h,w,ry){const p=new T.Mesh(new T.CylinderGeometry(h*.01,h*.014,h,6),poleM);p.position.set(x,y+h/2,z);const f=new T.Mesh(flagG,flagM);f.scale.setScalar(w/22);f.position.set(x,y+h-w*.4,z);f.rotation.y=ry;par.add(p,f)}
flag(boat,1.95,2,7.55,3.2,1.9,-PI/2);
/* ================= language: English or Nynorsk ================= */
let nn=false;try{nn=localStorage.nightHaulNN=='1'}catch{}
const NN={'Salmon farm adrift! Skim the ring, mind the net':'Lakseoppdrett på drift! Stryk langs ringen, men pass deg for nota','You hit the salmon farm':'Du trefte oppdrettsanlegget','Net in the propeller! Boost to tear free':'Not i propellen! Bruk turbo for å kome laus','Free of the net':'Laus frå nota','Skimmed the salmon farm! +4 seconds and boost':'Tett på oppdrettsanlegget! +4 sekund og turbo','Hard landing':'Hard landing','Heavy landing! Ease off before the crest':'Kraftig landing! Slakk av før bølgjetoppen','Big wave over the bow':'Stor bølgje over baugen','Side-on! Turn the bow into the waves':'Bølgjene kjem frå sida! Snu baugen mot dei','Rogue wave from the north! Hit it bow first':'Monsterbølgje frå nord! Møt henne med baugen','Cleared the rogue! +4 seconds and boost':'Over monsterbølgja! +4 sekund og turbo','Nesten! Near miss, +2 seconds':'Nesten! +2 sekund','Rescue crew patching you up':'Redningsskøyta lappar deg saman','Salmon run! +3 seconds and boost':'Laksestim! +3 sekund og turbo','Hit it dead on, or slow down beside it':'Treff bøya midt på, eller brems ned ved sida av','Line it up for a clean grab':'Sikt deg inn på bøya','She won\u2019t stop for you':'Ho stoppar ikkje for deg','Mind the paintwork':'Pass på lakken','Container! Watch the water ahead':'Konteinar! Følg med på sjøen','Rocks! Steer clear of the light':'Skjer! Hald deg unna fyret','Shallow water! Back out into the fjord':'Grunt her! Kom deg ut på fjorden att','Hold the up arrow to speed up. Follow the red beam':'Hald inne pil opp for fart. Følg den raude strålen','W to speed up, A and D to steer. Follow the red beam':'W for fart, A og D for å styre. Følg den raude strålen',
 'Night Haul':'Nattfangst','Sunset':'Solnedgang','Night':'Natt','Time left':'Tid att','Buoys collected':'Bøyer henta','Boat damage':'Skade på båten','Speed':'Fart','Boost':'Turbo','Sound on':'Lyd på','Sound off':'Lyd av','Pause':'Pause','Resume':'Hald fram','Paused. Tap to carry on':'Pause. Trykk for å halde fram','Steady':'Roleg','Storm':'Storm','Savage':'Vill','Cast off':'Kast loss','Carry on':'Hald fram','Go again':'Ein gong til','Copy result':'Kopier resultatet','Copied':'Kopiert','Could not copy':'Fekk ikkje kopiert','Buoy':'Bøye','Customer':'Kunde','Fish van':'Fiskebil','Truck damage':'Skade på bilen','Start the engine':'Start bilen','Crates on board':'Kasser om bord','Hold the up arrow to drive, down to brake or slide':'Hald pil opp for å køyre, pil ned for å bremse eller sladde','W to drive, S in a turn to slide. Follow the road arrows':'W for å køyre, S i svingen for å sladde. Følg pilene i vegen','Mind the houses':'Pass på husa','Timber!':'Pass på treet!','Sorry, neighbour!':'Orsak, nabo!','That was a street lamp':'Det var ei gatelykt','Snowman! +50 kr':'Snømann! +50 kr','Elk on the road!':'Elg i vegen!','You bumped the elk. It is not impressed':'Du dulta borti elgen. Han er ikkje imponert','Dodged the elk! +100 kr':'Unna elgen! +100 kr','Crate back on board':'Kassa er om bord att','The crates are sliding!':'Kassane sklir!','Stop here to deliver':'Stopp her for å levere','Out of fish! Back to the quay for more':'Tomt for fisk! Tilbake til kaia','Straight in the fjord! One crate lost':'Rett i fjorden! Ei kasse gjekk tapt','Crate overboard! Drive over it to get it back':'Kasse av planet! Køyr over henne for å få henne att','Nesten! Near miss, +40 kr':'Nesten! +40 kr','Quay':'Kai','Fishing':'Fiske','Ferry captain':'Ferjekaptein','Seasick passengers':'Sjøsjuke passasjerar','Engine':'Motor','Hull':'Skrog','Full':'Maks','Docking':'Legg til kai','Fog bank rolling in. Watch for lights':'Skodda sig inn. Sjå etter lys','Slow down to dock':'Slakk av og legg til kai','All aboard! Take them to Folkestad':'Alle om bord! Neste stopp: Folkestad','Easy, there are people on board':'Roleg, du har folk om bord','Waves':'Bølgjer','Repair':'Hjelp','Gold':'Gull','Silver':'Sølv','Bronze':'Bronse','gold':'gull','silver':'sølv','bronze':'bronse'};
NN['Paused']='Pause';NN['Carry on']='Hald fram';NN['Start again']='Start på nytt';NN['Back to home']='Tilbake til start';const NRX=[];const tr=x=>{if(!nn)return x;if(NN[x]!=null)return NN[x];for(const[a,b]of NRX)x=x.replace(a,b);return x.replace(/^Next stop: (.+)$/,(m,p)=>'Neste stopp: '+p).replace(/^(\d) crates overboard!.*/,'$1 kasser av planet! Køyr over dei for å få dei att').replace(/^Air time (\S+) s!/,'$1 s i lufta!').replace(/^Nice slide!/,'Fin sladd!').replace(/^Loaded up\. \+(\d+) seconds/,'Lasta. +$1 sekund').replace(/^Slid right up to the door! \+(\d+) seconds/,'Sladda rett til døra! +$1 sekund').replace(/^Fresh fish delivered! \+(\d+) seconds/,'Fersk fisk levert! +$1 sekund').replace(/^Nesten! (\d) in a row, \+(\d+) kr/,'Nesten! $1 på rad, +$2 kr').replace(/^Collecting /,'Hentar ').replace(/^Docking /,'Legg til kai ').replace(/^Docked at (\S+)! \+(\d+) seconds/,'Framme på $1! +$2 sekund').replace(/^Nesten! (\d) in a row, \+(\d) seconds/,'Nesten! $1 på rad, +$2 sekund').replace(/^Clean grab at speed! \+(\d+) seconds/,'Reint grep i full fart! +$1 sekund').replace(/^Bra! Buoy collected, \+(\d+) seconds/,'Bra! Bøya er henta, +$1 sekund')};
const INTRO={en:'Haul fish while the storm builds. Every catch pays more but slows you down. Land it in Volda, or risk one more. Sink and you lose the lot.',nn:'Hent fisk medan stormen veks. Kvar fangst betaler meir, men gjer deg tregare. Land han i Volda, eller ta sjansen på ein til. Søkk du, mistar du alt.'};
const INTROV={en:'Deliver fresh fish to six addresses around Volda before it goes off. Slides fill your boost, but slide too hard and crates fly off the back. Watch for ice, traffic, elk and Kåre, who wants your orders. Ram him and his fish is yours.',nn:'Lever fersk fisk til seks adresser i Volda før han blir dårleg. Sladdar fyller turboen, men sladdar du for hardt, flyg kassane av planet. Pass deg for is, trafikk, elg og Kåre, som vil ha ordrane dine. Renn på han, så er fisken hans din.'};
const INTROF={en:'You\u2019re the captain of the Volda\u2013Folkestad ferry. Every crossing pays more, in worse weather. Finish for the night at any quay to keep the fares, or risk one more. Take the waves gently: if everyone gets seasick, you lose the lot. And don\u2019t let Solveig beat you to the queue.',nn:'Du er kaptein på ferja Volda\u2013Folkestad. Kvar overfart betaler meir, men vêret blir verre. Avslutt kvelden ved kaia for å behalde billettpengane, eller ta sjansen på ein til. Ta bølgjene roleg: blir alle sjøsjuke, mistar du alt. Og ikkje la Solveig kome først til køen.'};
const FACT=[['Voldsfjorden is 697 metres deep, the deepest fjord in Sunnmøre.','Voldsfjorden er 697 meter djup, den djupaste fjorden på Sunnmøre.'],['Volda\u2019s church is nicknamed Sunnmørskatedralen, the cathedral of Sunnmøre.','Voldskyrkja blir kalla Sunnmørskatedralen.'],['Rotsethornet rises 649 metres, straight up from the centre of Volda.','Rotsethornet ruvar 649 meter over havet, midt i Volda sentrum.'],['The ferry from Volda to Folkestad takes about 13 minutes. You just did a lot more damage in less.','Ferja frå Volda til Folkestad bruker om lag 13 minutt. Du gjorde meir skade på kortare tid.']];
function lang(){$('snd').setAttribute('aria-label',tr(mute?'Sound off':'Sound on'));$('pz').setAttribute('aria-label',tr('Pause'));document.documentElement.lang=nn?'nn':'en';for(const e of document.querySelectorAll('[data-en]'))e.textContent=tr(e.dataset.en);$('ln').textContent=nn?'English':'Nynorsk';if(!S.over){$('ttl').textContent=tr('Night Haul');$('txt').textContent=(gm=='van'?INTROV:gm=='ferry'?INTROF:INTRO)[nn?'nn':'en']}$('keys').textContent=nn?'Piltastar eller WASD for å styre, mellomrom for turbo, P for pause. Dra for å sjå deg rundt.':'Arrow keys or WASD to steer and set speed, Space to boost, P to pause. Drag to look around.';showBest()}

const quayX=(()=>{const X=[],ex=z=>{let x=50;while(land(x,z)<0&&x<900)x+=1;return x};for(let z=-732;z<=-128;z+=6)X.push(ex(z));const Y=X.map((_,i)=>{let a=0,n=0;for(let k=-3;k<=3;k++)if(X[i+k]!=null){a+=X[i+k];n++}return a/n-5});return z=>{const u=clamp((z+732)/6,0,Y.length-1.01),i=u|0;return mix(Y[i],Y[i+1],u-i)}})();
let moored=[],patchMat,lampM,lampP,lampC;const COL=[],colAdd=(m,L,t)=>{m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,p=t=='c'?.2:.5;for(const h of L)COL.push({x:h[0],z:h[2],h:h[3],t,a:b.min.x+p,b:b.max.x-p,c:b.min.z+p,d:b.max.z-p})};
/* ================= mountains, forest, village ================= */
const loadT=(u,k)=>new T.TextureLoader().load(u,t=>{t.flipY=false;t.anisotropy=8;t.needsUpdate=true});
U.tn.value=loadT('tnorm.webp?v=ff7ba528c9');U.tl.value=loadT('tlight.webp?v=ad615c97e0');for(const[k,f]of[['rok','rock.webp?v=396f8e93fb'],['twn','town.webp?v=1638b8fe98'],['atl','trees.webp?v=786d7dffb0']])U[k].value=loadT(f);for(const k of['tn','tl','rok','twn','atl'])U[k].value.flipY=false;U.rok.value.wrapS=U.rok.value.wrapT=T.RepeatWrapping;
{const n=small?300:420,q=new T.PlaneGeometry(4080,4080,n,n);q.rotateX(-PI/2);const p=q.attributes.position,e=u=>.42*u+.58*u*u*u;
 for(let i=0;i<p.count;i++){const x=90+e(p.getX(i)/2040)*2040,z=-480+e(p.getZ(i)/2040)*2040;let y=ground(x,z);if(x>40&&z>-740&&z<-120&&land(x,z)<-1.5)y=min(y,-5);p.setXYZ(i,x,y,z)}
 const TM=d=>new T.ShaderMaterial({uniforms:U,defines:d,vertexShader:`varying vec3 w,vN;void main(){w=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 w,vN;uniform float mir,van;uniform vec3 beamP,beamD;uniform sampler2D tn,tl,rok,twn,rds;uniform vec4 li[12];uniform vec3 lc[12];uniform vec3 cam;${GSKY}
 void main(){if(mir>.5&&w.y<.2)discard;
#ifndef PATCH
if(van>.5&&w.x>103.&&w.x<597.&&w.z>-727.&&w.z<-133.)discard;
#endif
vec2 q=(w.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/4096.;vec3 A=texture2D(tn,q).rgb,B=texture2D(tl,q).rgb;vec3 N;N.xz=A.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));

#ifdef PATCH
N=normalize(mix(N,vN,.8));
#endif
  float sl=N.y,ds=length(w-cam),nr=smoothstep(700.,60.,ds);vec3 b=abs(N);b/=b.x+b.y+b.z;
  #define TX(s) (texture2D(cl,w.zy*s)*b.x+texture2D(cl,w.xz*s)*b.y+texture2D(cl,w.xy*s)*b.z)
  vec4 n1=TX(.0051),n2=TX(.023),n3=TX(.11);N=normalize(N+(vec3(n2.g,0.,n2.a)-.45)*.5+(vec3(n3.g,0.,n3.a)-.45)*.5*nr);
  vec3 ww=w+vec3(0.,(n1.r-.5)*26.,0.),rh=vec3(0.);float RB=0.;for(int i=0;i<2;i++){float s=i==0?.0085:.047,k=i==0?1.:nr;vec3 a=texture2D(rok,ww.zy*s*vec2(.7,1.)).rgb,d=texture2D(rok,ww.xy*s*vec2(.7,1.)+.37).rgb,e=texture2D(rok,ww.xz*s*.7).rgb;
   rh+=k*(vec3(0.,a.g-.5,a.r-.5)*b.x+vec3(d.r-.5,d.g-.5,0.)*b.z+vec3(e.r-.5,0.,e.g-.5)*b.y*.6);RB+=(i==0?.55:.45)*mix(.5,a.b*b.x+d.b*b.z+e.b*b.y,k);}
  float cliff=smoothstep(.93,.70,sl);N=normalize(N+rh*(.35+1.5*cliff));
  float strat=texture2D(cl,vec2(w.y*.021+n1.r*.6,.3)).a;vec3 rock=mix(vec3(.026,.030,.035),vec3(.155,.150,.142),smoothstep(.2,.85,RB)*.75+strat*.2)*(.35+1.25*RB)*(.7+.5*n2.g);
  vec3 veg=mix(vec3(.018,.027,.014),vec3(.055,.052,.026),n2.a)*(.5+n3.r);float vm=smoothstep(.52,.72,sl+(n2.r-.5)*.4)*smoothstep(150.,70.,w.y+n1.r*60.)*(1.-.6*cliff);
  vec3 c=mix(rock,veg,vm);c=mix(c,vec3(.03,.032,.033)*(.5+n3.r),smoothstep(5.,1.5,w.y+n2.r*2.));
  float sn=smoothstep(.36,.6,B.b+(n2.r-.5)*.40+(n3.a-.5)*.22*nr+(RB-.5)*.7*cliff+(N.y-sl)*.5);
  sn=max(sn,.8*smoothstep(.40,.62,n2.r*.62+n3.a*.42)*smoothstep(.80,.93,N.y)*smoothstep(1.6,4.,w.y));
  vec2 tq=vec2(w.x-${'0.'},w.z+912.)/1024.;vec3 W_=tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.?texture2D(twn,tq).rgb:vec3(0.);
  c=mix(c,vec3(.10,.10,.105)*(.6+.8*n3.r),W_.g*.8);sn*=1.-.75*W_.g;
float wetR=0.;
#ifdef PATCH
  float dc=texture2D(rds,(w.xz-vec2(100.,-730.))/vec2(500.,600.)).r*12.;
  {float e=texture2D(cl,w.xz*.31).r,e2=texture2D(cl,w.zx*.9+.3).g,rd=smoothstep(.42,.60,W_.r+(e-.5)*.22);sn=max(sn,smoothstep(.12,.34,n2.r*.35+e*.4+n3.a*.25)*smoothstep(.5,.7,N.y)*smoothstep(1.2,2.2,w.y));sn=max(sn,.95*smoothstep(.12,.4,W_.r));c=mix(c,vec3(.032,.035,.040)*(.6+.8*e2),rd);float j=(e-.5)*.5,tk=smoothstep(.42,.16,abs(dc+j-.95))+smoothstep(.42,.16,abs(dc+j-2.6)),pd=smoothstep(.52,.66,n2.g*.5+n3.a*.3+e*.25);
   // slush between the wheel tracks, packed snow by the edge, puddles and dark wet tarmac where tyres run
   float slu=smoothstep(.49,.70,e*.5+n3.r*.35+e2*.2+.13*smoothstep(1.2,.0,dc)+.30*smoothstep(3.0,3.9,dc))*(1.-.93*clamp(tk,0.,1.))*(1.-.8*pd);
   c=mix(c,c*.55,rd*max(clamp(tk,0.,1.),pd));sn=mix(sn*.93,.58*slu,rd);wetR=rd*(1.-.85*slu)*(.35+.65*max(clamp(tk,0.,1.),pd));
   // ploughed banks: dirty where they meet the road, lumpy on top
   float bk=smoothstep(3.7,4.7,dc)*smoothstep(8.5,6.2,dc)*(1.-rd);N=normalize(N+bk*(vec3(n3.g,0.,n3.a)-.45)*1.1+bk*(vec3(e,0.,e2)-.5)*.8);c=mix(c,vec3(.10,.095,.09),bk*.6);sn=mix(sn,mix(.55,1.,smoothstep(4.4,5.6,dc+(e-.5)*1.6)),bk);
   N=normalize(mix(N,vec3(vN.x,1.,vN.z),wetR*.75));}
#else
  c=mix(c,mix(vec3(.035,.037,.04),vec3(.30,.33,.37),smoothstep(.45,.6,n3.r*.7+n2.g*.3)*.7),W_.r);sn*=1.-W_.r;
#endif
c=mix(c,vec3(.6,.67,.76)*(.78+.2*n2.r+.12*n3.g),sn);
  float d1=max(0.,dot(N,normalize(vec3(-.8,.40,.38))))*B.g,d2=max(0.,dot(N,normalize(vec3(-.48,.25,-.84))));
  vec3 lgt=mix(vec3(.62,.75,.9)*1.25,vec3(3.5,1.42,.62),dy)*d1+(1.-dy)*vec3(.3,.34,.33)*d2*.35+mix(vec3(.085,.12,.16),vec3(.26,.30,.46),dy)*(.35+.75*sl)*B.r+(1.-dy)*vec3(.02,.10,.05)*sl*B.r*.7+flash*vec3(.75,.88,1.15)*(.12+1.6*pow(max(0.,dot(N,normalize(bd+vec3(0.,.35,0.)))),1.5))*B.r;
  vec3 alb=c;c=c*lgt+c*vec3(1.,.55,.22)*(A.b*4.5+W_.b*5.)*(van>.5?.06:1.)+vec3(1.,.55,.22)*A.b*.02;if(van>.5){for(int i=0;i<7;i++){vec3 L=li[i].xyz-w;float d2=dot(L,L),dn=L.y*inversesqrt(d2);if(li[i].w>0.&&dn>.25&&d2<700.)c+=alb*lc[i]*li[i].w*pow(dn,2.6)*(.35+.65*max(0.,dot(N,L*inversesqrt(d2))))*mix(vec3(82.),vec3(165.,115.,70.),dy)/(9.+d2);}vec3 h=w-beamP;float hd=length(h);h/=hd;c+=alb*vec3(1.,.84,.56)*smoothstep(.78,.985,dot(h,beamD))*34./(12.+hd*hd*.10)*smoothstep(0.,2.,hd);}
#ifdef PATCH
  if(wetR>.02&&van>.5){vec3 V=normalize(w-cam),M=normalize(N+(vec3(n3.g,0.,n3.a)-.45)*.07),r=reflect(V,M);r.y=abs(r.y);float fr=.03+.75*pow(1.-max(0.,dot(-V,M)),4.);c+=wetR*fr*fogc(normalize(vec3(r.x,max(r.y,.12),r.z)))*1.1;
   for(int i=0;i<12;i++){vec3 L=li[i].xyz-w;float d=length(L);vec3 h=normalize(L/d-V);h=normalize(vec3(h.x*.55,h.y,h.z*.55));c+=wetR*lc[i]*li[i].w*pow(max(0.,dot(h,normalize(mix(M,vec3(0.,1.,0.),.5)))),420.)*(1.6*smoothstep(75.,20.,d));}}
#endif
  c=atm(c,w,cam);
  // torn cloud drifting across the faces
  vec3 v=normalize(w-cam);float ck=smoothstep(.5,.72,texture2D(cl,vec2((w.x-w.z)*.0009+t*.0017,w.y*.0031)).r*.7+texture2D(cl,vec2((w.x-w.z)*.0031-t*.003,w.y*.009)).r*.32)*smoothstep(95.,170.,w.y)*smoothstep(430.,240.,w.y)*smoothstep(250.,600.,ds);
  c=mix(c,fogc(v)*1.05,ck*.62);gl_FragColor=vec4(c,1.);}`}),m=new T.Mesh(q,TM({}));patchMat=TM({PATCH:1});m.frustumCulled=false;scene.add(m)}
{const tr=new Int16Array(bytes(LAND.trees).buffer),n=tr.length/5,N=small?min(n,19000):n,st=n/N;
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const I=new Float32Array(N*4),K=new Float32Array(N);for(let k=0;k<N;k++){const i=(k*st|0)*5;I.set([tr[i]/10,tr[i+1]/40,tr[i+2]/10,tr[i+3]/100],k*4);K[k]=tr[i+4]}g.setAttribute('I',new T.InstancedBufferAttribute(I,4));g.setAttribute('K',new T.InstancedBufferAttribute(K,1));g.instanceCount=N;
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,alphaToCoverage:true,uniforms:U,vertexShader:`attribute vec4 I;attribute float K;varying vec3 w,ax,fc;varying vec2 q;varying vec4 k;uniform float t;uniform vec3 cam;uniform sampler2D tl;
 void main(){float r=fract(sin(dot(I.xz,vec2(12.98,78.23)))*43758.5),r2=fract(r*57.3);vec3 d=cam-I.xyz;d.y=0.;fc=normalize(d+vec3(.001,0.,0.));ax=vec3(fc.z,0.,-fc.x);if(r2>.5)ax=-ax;
 float H=I.w*1.35;w=I.xyz+ax*position.x*H*.25*(.9+.35*r)+vec3(0.,position.y*H,0.);w+=ax*sin(t*1.6+I.x+r*6.)*.022*H*position.y*position.y;
 q=vec2((position.x*.485+.5+K)*.25,1.-position.y);k=vec4(r,K,texture2D(tl,(I.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/4096.).rg);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec3 w,ax,fc;varying vec2 q;varying vec4 k;uniform float mir;uniform vec3 cam;uniform sampler2D atl;${GSKY}
 void main(){if(mir>.5&&w.y<.2)discard;vec4 A=texture2D(atl,q);float ds=length(w-cam);A.a*=1.+.9*smoothstep(80.,700.,ds);if(A.a<.36)discard;
  vec3 a=A.rgb*A.rgb*(A.rgb*.3+.7);a*=.75+.5*k.x;a*=mix(vec3(1.),vec3(1.18,1.03,.78),fract(k.x*7.));
  float x=(fract(q.x*4.)-.5)*2.6,y=1.-q.y;vec3 N=normalize(ax*clamp(x,-1.,1.)+fc*.65+vec3(0.,.35,0.));
  float sh=mix(.25,1.,k.a),ao=mix(.38,1.05,smoothstep(0.,.75,y))*(.55+.45*k.z);
  vec3 li=mix(vec3(.62,.75,.9)*1.25,vec3(3.5,1.42,.62),dy)*sh*max(0.,dot(N,normalize(vec3(-.8,.40,.38)))*.85+.15)+mix(vec3(.085,.12,.16),vec3(.26,.30,.46),dy)*1.15+(1.-dy)*vec3(.02,.08,.05)+flash*vec3(.75,.88,1.15)*(.2+1.2*max(0.,dot(N,bd)));
  gl_FragColor=vec4(atm(a*li*ao*1.25,w,cam),clamp((A.a-.36)*2.2+.35,0.,1.));}`}));m.frustumCulled=false;scene.add(m)}
// near houses get the full model, distant ones a light copy
const LOD=[];function lod(){for(const o of LOD){let a=0,b=0;const m=o.a,l=o.b;for(const h of o.L){const n=hypot(h[0]-S.x,h[2]-S.z)<(S.vm?o.V:o.R),k=n?m:l,i=n?a++:b++;k.instanceMatrix.array.set(h.M,i*16);k.geometry.attributes.ic.array.set(h.C,i*4)}m.count=a;l.count=b;for(const k of[m,l]){k.instanceMatrix.needsUpdate=true;k.geometry.attributes.ic.needsUpdate=true}}}
const houses=(i,L)=>{if(!L.length)return;const o={vlit:1,accent:[.05,.12,.14],rust:0},D=FLEET['house'+i+'_lo'],a=inst(FLEET['house'+i],L,o);if(L[0][0]>0)colAdd(a,L,i);if(!D)return;const b=inst(D,L,o);L.forEach((h,k)=>{h.M=a.instanceMatrix.array.slice(k*16,k*16+16);h.C=a.geometry.attributes.ic.array.slice(k*4,k*4+4)});LOD.push({a,b,L,R:small?110:190,V:small?55:95})};
const inst=(D,list,o)=>{const g=geo(D,pal(o||{})),m=new T.InstancedMesh(g,mat({env:.7,vlit:o?.vlit,rust:.3,...o}),list.length),ic=new Float32Array(list.length*4),O=new T.Object3D();list.forEach((h,i)=>{O.position.set(h[0],h[1],h[2]);O.rotation.set(0,h[3],0);O.updateMatrix();m.setMatrixAt(i,O.matrix);ic.set([...h[5],h[6]],i*4)});g.setAttribute('ic',new T.InstancedBufferAttribute(ic,4));m.frustumCulled=false;scene.add(m);return m};
{const PC=[[.27,.035,.022],[.34,.05,.03],[.2,.028,.02],[.66,.66,.61],[.55,.33,.08],[.62,.58,.46],[.12,.19,.24]],by=[[],[],[],[],[],[],[]];LAND.village.houses.forEach((h,i)=>{if(h[4]==2&&(h[2]>-516&&h[2]<-446||h[2]>-392&&h[2]<-318))return;by[h[4]].push([h[4]==2?quayX(h[2])-6.6:h[0],h[1]-(h[4]==2?.3:.5),h[2],h[3],0,PC[h[5]].map(v=>v*(.82+rnd()*.36)),.05+rnd()*.95]);if(i%7==2&&h[4]!=2)flag(scene,h[0]-7.5,h[1]-.5,h[2]+4,9,4.4,1.9)});
 // keep the houses off the streets
 {const SZ={0:[5.6,5.4],1:[5.6,6],3:[6.3,8.9],4:[5.7,9.8],5:[6.5,5.8],6:[5,8]},PT=[];for(const L of LAND.village.roads)for(let i=0;i<L.length-1;i++)for(let k=0;k<1;k+=.25)PT.push([mix(L[i][0],L[i+1][0],k),mix(L[i][1],L[i+1][1],k)]);for(let z=-716;z<-146;z+=4)PT.push([quayX(z)+7,z]);const kept=[];
  by.forEach((l,t)=>{if(t==2)return;by[t]=l.filter(h=>{const[a,b]=SZ[t],c=cos(h[3]),s=sin(h[3]);let bad=1;for(let it=0;it<14&&bad;it++){bad=0;for(const p of PT){const dx=p[0]-h[0],dz=p[1]-h[2];if(dx*dx+dz*dz>240)continue;const u=c*dx-s*dz,v=s*dx+c*dz,ou=a+3.3-abs(u),ov=b+3.3-abs(v);if(ou<=.05||ov<=.05)continue;bad=1;let mu=0,mv=0;if(ou<ov)mu=u>0?-ou:ou;else mv=v>0?-ov:ov;h[0]+=c*mu+s*mv;h[2]+=-s*mu+c*mv}}
   const ch=LAND.village.church;if(bad||hypot(h[0]-ch[0],h[2]-ch[2])<25||kept.some(k=>hypot(k[0]-h[0],k[1]-h[2])<(k[2]+a+b)*.62))return false;let y=99;for(const q of[-1,1])for(const w of[-1,1])y=min(y,ground(h[0]+(c*q*a+s*w*b)*.8,h[2]+(-s*q*a+c*w*b)*.8));if(y<.6)return false;h[1]=y-.4;kept.push([h[0],h[2],a+b]);return true})})}
 by.forEach((l,i)=>houses(i,l));const c=LAND.village.church;colAdd(inst(FLEET.church,[[c[0],c[1]-.4,c[2],0,0,[.52,.51,.47],-.4]],{vlit:1}),[[c[0],0,c[2],0]],'c');flag(scene,c[0]-19,c[1]-2,c[2]+9,14,7,1.9);
 // street lamps
 // lamp posts belong on the verge: push each one clear of every street, or drop it
 {const PT=[];for(const R of LAND.village.roads)for(let i=0;i<R.length-1;i++)for(let k=0;k<=1;k+=.04)PT.push([mix(R[i][0],R[i+1][0],k),mix(R[i][1],R[i+1][1],k)]);
  LAND.village.lamps=LAND.village.lamps.filter(l=>{const u=l[0]-quayX(l[2]);if(u<13){l[0]=quayX(l[2])+1.1;l[1]=2.2;l.h=PI/2;return !PT.some(p=>hypot(p[0]-l[0],p[1]-l[2])<5)}
   let ok=0;for(let it=0;it<30&&!ok;it++){ok=1;let b=null,d=5.3;for(const p of PT){const e=hypot(l[0]-p[0],l[2]-p[1]);if(e<d){d=e;b=p}}if(b){ok=0;const e=d||1;l[0]+=(l[0]-b[0])/e*(5.4-d)+(d?0:.5);l[2]+=(l[2]-b[1])/e*(5.4-d)}}
   if(!ok||l[0]-quayX(l[2])<11.5)return false;for(const h of COL){const dx=l[0]-h.x,dz=l[2]-h.z,c=cos(h.h),s=sin(h.h),x=c*dx-s*dz,z=s*dx+c*dz;if(x>h.a-.6&&x<h.b+.6&&z>h.c-.6&&z<h.d+.6)return false}l[1]=ground(l[0],l[2]);{let b=PT[0],d=1e9;for(const p of PT){const e=hypot(l[0]-p[0],l[2]-p[1]);if(e<d){d=e;b=p}}l.h=atan2(b[0]-l[0],-(b[1]-l[2]))}return true})}
 const L=LAND.village.lamps,pp=[];L.forEach((l,i)=>{l.y=max(.5,l[1]);l.H=[l[0]+sin(l.h)*2.04,l.y+6.34,l[2]-cos(l.h)*2.04];l.k=i%11==4;pp.push(...l.H)});lampM=inst(FLEET.lamp,L.map((l,i)=>[l[0],l.y,l[2],-l.h,0,[.5,.5,.5],.1+(i*.37)%.8]),{rust:.5,env:1.3});
 // the cone of light under each head, thickened by the snow drifting through it
 {const q=new T.CylinderGeometry(.14,3.5,6.3,72,1,true);q.translate(0,-3.15,0);const m=lampC=new T.InstancedMesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:U,vertexShader:`varying vec3 n,v,w;varying float z;void main(){z=-position.y/6.3;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;vec4 m=viewMatrix*p;v=m.xyz;n=mat3(viewMatrix)*normal;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec3 n,v,w;varying float z;uniform float t,dy,fg;uniform sampler2D cl;void main(){float f=max(abs(dot(normalize(n),normalize(v))),1e-4),d=length(v),s=texture2D(cl,vec2((w.x+w.z)*.11+t*.03,w.y*.09+t*.11)).r;float a=pow(f,2.4)*pow(1.-z*.93,1.5)*(.35+1.1*s)*smoothstep(1.5,7.,d)*smoothstep(150.,60.,d)*(.85-.35*dy+fg*30.);gl_FragColor=vec4(vec3(1.,.64,.29)*a*.42,1.);}`}),L.length),O=new T.Object3D();L.forEach((l,i)=>{O.position.set(...l.H);O.updateMatrix();m.setMatrixAt(i,O.matrix)});m.frustumCulled=false;scene.add(m)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));const P=lampP=new T.Points(g,new T.PointsMaterial({map:gl,size:4.6,color:new T.Color(2.6,1.55,.66),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));scene.add(P)}

{const c=LAND.village.church,x=c[0]-27,z=c[2]+19,y=ground(x,z)-.3,g=new T.Group(),m=new T.MeshStandardMaterial({color:0x0f2a18,roughness:.9});for(let i=0;i<5;i++){const k=new T.Mesh(new T.ConeGeometry(3.6-i*.62,4,12),m);k.position.y=2.6+i*2.3;g.add(k)}g.position.set(x,y,z);scene.add(g);
 const p=[];for(let i=0;i<150;i++){const h=i/150,a=i*2.39,r=3.7*(1-h)+.1;p.push(cos(a)*r,1.2+h*12.6,sin(a)*r)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));g.add(new T.Points(q,new T.PointsMaterial({map:gl,size:1.5,color:new T.Color(4,2.4,1),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})));glow([0,14.6,0],7,0xffe0a0,1,g)}

const westX=z=>{let x=z<-500?-900:0;while(land(x,z)<0&&x>-1900)x-=3;return x},VS=[['Folkestad',40,'Volda\u2013Folkestad'],['Lauvstad',-915,'Volda\u2013Lauvstad']].map(([n,z0,f],q)=>{const L=[],lp=[],PC=[[.27,.035,.022],[.66,.66,.61],[.6,.6,.55],[.55,.33,.08],[.34,.05,.03]];
 for(let i=0;i<26;i++){const z=z0+(i%13-6)*17+rnd()*5,x=westX(z)-(i<13?9:34)-rnd()*7,y=ground(x,z);if(y<17)L.push([x,y-.4,z,PI+(rnd()-.5)*.3,0,PC[rnd()*5|0],.1+rnd()*.9]);if(i%2==0){const X=westX(z)-2;lp.push(X,ground(X,z)+6,z)}}
 [0,1,4,6].forEach((k,j)=>houses(k,L.filter((_,i)=>i%4==j)));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lp,3));scene.add(new T.Points(g,new T.PointsMaterial({map:gl,size:8,color:new T.Color(2.4,1.35,.5),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})));
 return{n,x:westX(z0)-15,z:z0,f}});
{const p=[];for(let i=0;i<46;i++){const k=i/45,x=mix(LAND.village.church[0]+70,728,k)+sin(k*34)*16*(1-k),z=mix(-400,-149,k)+sin(k*21)*34*(1-k);p.push(x,ground(x,z)+2.2,z)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));scene.add(new T.Points(g,new T.PointsMaterial({map:gl,size:7,color:new T.Color(2.6,2.6,2.9),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})))}

{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.5*abs(sin(x*5.1+y*3.7)*cos(z*4.3+x*2.1));p.setXYZ(i,x*k*1.25,y*k*.8,z*k)}g.computeVertexNormals();
 const L=[];for(let z=-1700;z<1200;z+=6)for(let x=-1450;x<1150;x+=6){const a=land(x,z);if(abs(a)<5&&rnd()<.7&&!(x>40&&z>-722&&z<-138))L.push([x+(rnd()-.5)*5,z+(rnd()-.5)*5])}
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x4a4d4e,roughness:.55,flatShading:true,envMapIntensity:.7}),L.length),O=new T.Object3D(),c=new T.Color();L.forEach(([x,z],i)=>{const s=1.5+rnd()*rnd()*3.4;O.position.set(x,.25+rnd()*.5,z);O.rotation.set(rnd()*.5,rnd()*6.3,rnd()*.5);O.scale.set(s,s*(.7+rnd()*.4),s);O.updateMatrix();m.setMatrixAt(i,O.matrix);const k=.45+rnd()*.7;m.setColorAt(i,c.setRGB(k,k,k*1.03))});m.frustumCulled=false;scene.add(m)}

/* ================= Volda waterfront: quay wall, road, ferry landing, marina ================= */
{const ex=z=>{let x=50;while(land(x,z)<0&&x<900)x+=1;return x},Zs=[],Xs=[];for(let z=-732;z<=-128;z+=6){Zs.push(z);Xs.push(ex(z))}
 const X=Xs.map((_,i)=>{let a=0,n=0;for(let k=-3;k<=3;k++)if(Xs[i+k]!=null){a+=Xs[i+k];n++}return a/n-5}),at=z=>{const u=clamp((z+732)/6,0,X.length-1.01),i=u|0;return mix(X[i],X[i+1],u-i)};
 const P=[],C=[],A=[],quad=(a,b,c,d,id,k)=>{[a,b,c,a,c,d].forEach((p,i)=>{P.push(...p);C.push(k,k,k*1.02);A.push(id==34&&(i<2||i==3)?0:1,id)})},top=2.15;
 for(let i=0;i<Zs.length-1;i++){const z=Zs[i],w=Zs[i+1],a=X[i],b=X[i+1],g=(x,q)=>max(top+.05,ground(x,q)+.12);
  quad([a,-4,z],[b,-4,w],[b,top,w],[a,top,z],12,1);                                   // stone face
  quad([a-.25,top,z],[b-.25,top,w],[b-.25,top+.32,w],[a-.25,top+.32,z],15,.3);quad([a-.25,top+.32,z],[b-.25,top+.32,w],[b+.6,top+.32,w],[a+.6,top+.32,z],15,.34);quad([a+.6,top+.32,z],[b+.6,top+.32,w],[b+.6,top,w],[a+.6,top,z],15,.3); // coping
  quad([a+.6,top,z],[b+.6,top,w],[b+3.4,top+.03,w],[a+3.4,top+.03,z],15,.24);          // pavement
  quad([a+3.4,top+.03,z],[b+3.4,top+.03,w],[b+10,g(b+10,w),w],[a+10,g(a+10,z),z],34,.075); // road; the first number runs 0 to 1 across it, for the wheel tracks
  quad([a+10,g(a+10,z),z],[b+10,g(b+10,w),w],[b+13,ground(b+13,w)-.2,w],[a+13,ground(a+13,z)-.2,z],15,.2)}
 const bx=(x0,x1,y0,y1,z0,z1,id,k)=>{const v=(i,j,l)=>[i?x1:x0,j?y1:y0,l?z1:z0];quad(v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),id,k);quad(v(1,0,1),v(1,0,0),v(1,1,0),v(1,1,1),id,k);quad(v(0,1,0),v(0,1,1),v(1,1,1),v(1,1,0),id,k);quad(v(0,0,0),v(0,1,0),v(1,1,0),v(1,0,0),id,k);quad(v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),id,k)};
 // timber fenders and bollards
 for(let z=-726;z<-134;z+=7){const x=at(z);bx(x-.42,x-.05,-1.2,top+.1,z-.2,z+.2,15,.05);if(Math.round(z)%2)bx(x+.05,x+.4,top+.3,top+.85,z+3.2,z+3.55,15,.03)}
 // ferry landing
 const fz=-481,fx=at(fz);bx(fx-15,fx+6,-5,top,fz-11,fz+11,15,.27);bx(fx-22,fx-15,1.1,1.5,fz-5,fz+5,15,.09);for(const q of[-5.6,5.6]){bx(fx-16,fx-15,-5,8.2,fz+q-.5,fz+q+.5,15,.5);bx(fx-23,fx-22,-5,3.4,fz+q*1.7-.6,fz+q*1.7+.6,15,.06)}bx(fx-16,fx-15,7.4,8.4,fz-6,fz+6,15,.5);bx(fx-2,fx+4,top,top+3.4,fz+6.2,fz+10.4,15,.62);
 // marina: floating pontoons
 for(const q of[-375,-347]){const x=at(q);bx(x-19,x+.5,.15,.75,q-1.1,q+1.1,15,.3);for(let k=0;k<4;k++)bx(x-18+k*5.4,x-17.7+k*5.4,-4,2.8,q+1.1,q+1.4,15,.05)}
 const g=new T.BufferGeometry(),n=P.length/3;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('am',new T.Float32BufferAttribute(A,2));g.computeVertexNormals();g.setAttribute('ic',new T.InstancedBufferAttribute(new Float32Array([.3,.31,.32,-.4]),4));
 const m=new T.InstancedMesh(g,mat({env:.8,rust:0}),1);m.setMatrixAt(0,new T.Matrix4());m.frustumCulled=false;scene.add(m);
 // moored boats
 const M1=[],cs=[[.62,.62,.58],[.03,.1,.22],[.3,.04,.03],[.5,.5,.46]];for(const[i,o]of cs.entries()){const P2=pal({hull:o,accent:[.7,.7,.66],trim:[.05,.1,.16]}),q=new T.Mesh(geo(FLEET.rescue_lo,P2),mat({wl:.05,rust:.1,lamp:[0,4.6,2.8],ls:5}));[[-375,-1],[-375,1],[-347,-1],[-347,1]].forEach(([z,s],k)=>{if((k+i)%5==4)return;const c=q.clone();c.scale.setScalar(.62);c.position.set(at(z)-3.6-i*4.4,.1,z+s*5.2);c.rotation.y=s>0?0:PI;scene.add(c);M1.push(c)})}
 moored=M1;
 // place sign over the ferry ramp
 const cv=document.createElement('canvas');cv.width=512;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#f4f4f0';x.fillRect(0,0,512,128);x.strokeStyle='#111';x.lineWidth=8;x.strokeRect(10,10,492,108);x.fillStyle='#111';x.font="700 78px Arial,sans-serif";x.textAlign='center';x.fillText('Volda',256,92);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const sg=new T.Mesh(new T.PlaneGeometry(9,2.25),new T.MeshBasicMaterial({map:tx,color:0xb8b8b0}));sg.position.set(fx-16.1,9.6,fz);sg.rotation.y=-PI/2;scene.add(sg);
 for(const q of[-6,6])glow([fx-15.5,8.8,fz+q],7,0xffd9a0,.8,scene);for(const q of[-375,-347])for(let k=0;k<4;k++)glow([at(q)-17.8+k*5.4,2.9,q+1.2],2.4,0xffd9a0,.7,scene)}

/* ================= lighthouse ================= */
const PLAN={"t": [["rescue", 170.0, 70.0, 108.6, 117.1, 0.1096, 6.22, 0.0], ["ferry", 77.5, -220.0, 230.7, -189.8, -0.0695, 2.58, -1.663], ["red", -161.0, -456.2, 326.4, 89.0, 0.0418, 2.41, -0.452], ["freighter", -267.3, -407.7, 321.3, 389.5, 0.0309, 3.87, -1.637], ["skiff", -218.1, -599.9, 201.5, 62.1, -0.1454, 2.95, -0.995], ["white", 132.1, -341.3, 231.0, 115.1, -0.0686, 5.64, -1.092], ["blue", -578.1, -958.5, 238.9, 322.9, -0.034, 3.11, -1.123], ["ferry", -372.5, -695.0, 601.3, 165.7, -0.0381, 4.01, -1.631], ["skiff", 206.5, -11.8, 69.5, 172.3, 0.1722, 4.16, -1.238], ["yellow", 42.5, -532.0, 294.0, 91.5, -0.0524, 1.39, -1.256], ["red", -745.6, -953.3, 314.6, 137.9, 0.0509, 1.08, -0.484], ["skiff", -191.0, -421.2, 75.9, 118.6, 0.2016, 1.02, -1.04], ["white", -32.9, -644.8, 88.7, 175.3, -0.0918, 1.24, -0.204], ["freighter", -296.9, -378.1, 418.2, 506.9, 0.0193, 5.66, -1.702], ["blue", 244.5, -105.8, 121.3, 171.0, -0.0748, 5.12, -0.613], ["skiff", 254.1, -13.9, 79.4, 155.8, -0.2111, 2.77, -0.937], ["ferry", 77.5, -220.0, 245.0, -201.5, -0.0676, 5.61, -1.655], ["yellow", -255.9, -667.8, 320.0, 95.6, -0.0402, 3.86, -0.786], ["skiff", -750.3, -916.4, 102.6, 94.8, 0.2414, 1.56, -0.462], ["red", -57.6, -457.4, 295.8, 265.1, 0.0366, 4.6, -0.753], ["white", -799.5, -636.3, 92.7, 96.0, -0.1012, 1.76, -0.46], ["skiff", -129.0, -365.0, 63.9, 121.4, 0.2002, 3.86, -1.131], ["blue", -542.1, -833.2, 181.3, 146.4, 0.0563, 5.57, -1.287], ["ferry", -372.5, -695.0, 598.6, 165.0, -0.0366, 0.09, -1.648], ["freighter", -322.0, -353.0, 305.6, 370.4, 0.0332, 1.08, -1.495], ["skiff", 280.1, 96.1, 69.8, 116.7, 0.2448, 0.7, -0.359], ["yellow", -636.8, -741.2, 131.0, 260.1, 0.0457, 0.61, -0.008], ["red", 21.5, -465.3, 64.6, 313.4, -0.0541, 5.19, -0.622], ["skiff", -785.9, -727.4, 116.1, 163.3, 0.1672, 4.83, -0.791], ["white", -164.7, -755.8, 187.2, 110.9, -0.0681, 1.68, -0.171], ["blue", 52.7, -405.4, 295.1, 137.7, -0.0389, 3.99, -0.479], ["skiff", -683.3, -984.3, 274.7, 80.3, 0.1218, 1.38, -0.612], ["ferry", 77.5, -220.0, 242.0, -199.0, 0.0697, 1.75, -1.484], ["yellow", -306.2, -861.6, 292.4, 277.2, -0.0369, 5.71, -1.154], ["skiff", 113.3, -584.8, 62.6, 151.8, -0.1823, 1.27, -1.233], ["red", 238.3, -95.2, 157.1, 122.4, 0.0689, 0.83, -0.288], ["freighter", -309.0, -366.0, 328.3, 397.9, 0.0268, 4.2, -1.506], ["skiff", -408.1, -806.5, 264.3, 299.1, -0.0922, 3.01, -1.129], ["white", -143.3, -408.7, 208.3, 179.0, 0.0527, 3.87, -0.825], ["blue", -447.0, -908.2, 301.7, 144.0, -0.0393, 4.25, -0.719]], "b": [[40, -190], [-180, -330], [-330, -560], [-640, -760], [-470, -960], [-190, -830], [130, -500], [260, -130]], "lh": [170, 70]};
const LH={x:PLAN.lh[0],z:PLAN.lh[1],r:27},lh=new T.Group();lh.position.set(LH.x,0,LH.z);scene.add(lh);lh.add(new T.Mesh(geo(FLEET.light,pal({accent:[.45,.04,.025],trim:[.09,.1,.1]})),mat({lamp:[4,16,3],ls:22,rust:.5,tex:.6,env:.6})));
const lampG=new T.Group();lampG.position.y=29.6;lh.add(lampG);for(const a of[0,PI]){const b=shaft(420,.9,17,.34,0xffeac0);b.rotation.y=a;lampG.add(b)}
const lg=glow([0,29.6,0],16,0xfff0d0,.9,lh);U.lhP.value.set(LH.x,29.6,LH.z);

/* ================= traffic ================= */
const TW={L:7.8,B:2.5,dy:.12,li:[[0,5.7,1.2],[0,11,-.8]],pw:3.4,d:'boat',flag:1},tl_={lamp:[0,6.6,1.6],ls:18};
const V={freighter:{o:{hull:[.02,.045,.1],accent:[.5,.1,.03],trim:[.1,.18,.22],lamp:[0,17,20],ls:200,wl:.7,tex:.35,rust:1},d:'freighter',L:33,B:5.8,dy:-.4,li:[[3.6,15.3,21.2],[0,20.6,24]],pw:5},
 ferry:{o:{hull:[.02,.1,.07],accent:[.55,.1,.03],trim:[.05,.2,.13],lamp:[0,13,-12],ls:90,wl:.35,tex:.5,rust:.3},d:'ferry',L:22,B:6.2,dy:-.2,li:[[0,9.6,-9.6],[0,16.6,0]],pw:5},
 rescue:{o:{hull:[.015,.03,.09],accent:[.85,.17,.015],trim:[.1,.12,.14],lamp:[0,4.6,2.8],ls:12,wl:.05,rust:.15},d:'rescue',L:6.3,B:2,dy:.05,li:[[0,3.5,-2.3]],pw:3},
 skiff:{o:{hull:[.3,.3,.28],accent:[.03,.12,.28],trim:[.35,.03,.02],lamp:[0,4.6,2.8],ls:12,wl:.05,rust:.1},d:'rescue',L:6.3,B:2,dy:.05,li:[[0,3.5,-2.3]],pw:3},
 red:{...TW,o:{hull:[.2,.025,.016],trim:[.4,.38,.33],...tl_}},blue:{...TW,o:{hull:[.02,.065,.16],trim:[.45,.25,.04],...tl_}},white:{...TW,o:{hull:[.5,.5,.47],trim:[.03,.09,.2],...tl_}},yellow:{...TW,o:{hull:[.45,.25,.03],trim:[.05,.06,.07],...tl_}}};
{const K=['skiff','red','skiff','white','freighter','skiff','blue','yellow','skiff','red','skiff','white','freighter','skiff'];K.forEach((k,i)=>{const u=.16+.7*((i*.618)%1),cx=mix(300,-170,u),cz=mix(-450,20,u);let L=300;const big=k=='freighter',ok=()=>{for(let q=-1;q<=1;q+=.05)if(land(cx+q*L,cz+q*L)>-(big?48:26)||hypot(cx+q*L-LH.x,cz+q*L-LH.z)<48)return false;return true};while(L>40&&!ok())L-=10;const v=big?10:k=='skiff'?20:13;PLAN.t.push([k,cx,cz,L,L,(i%2?1:-1)*v/(L*1.1),(i*2.4)%6.28,-PI/2+.09])})}
const proto={},FL=PLAN.t.map(([k,cx,cz,a,b,w,p,e],i)=>{const v=V[k];if(!proto[k]){const m=mat({env:1.3,veh:1,...v.o}),P=pal(v.o);proto[k]=[model(geo(FLEET[v.d],P),m),model(geo(FLEET[v.d+'_lo'],P),m)]}
 const f={n:k,e:e||0,c:[cx,cz],a,b,w,p,i,...v,nm:0,x:1e6,z:1e6,v:0,f:[0,1],g:new T.Group(),ox:0,oz:0,hi:proto[k][0].clone(),lo:proto[k][1].clone()};f.g.rotation.order='YXZ';f.g.add(f.hi,f.lo);for(const l of f.li)glow(l,f.L>20?4:2.2,0xffcf90,.7,f.g);if(v.flag)flag(f.g,1.95,2,7.55,3.2,1.9,-PI/2);else if(f.L>20)flag(f.g,0,k=='ferry'?3:5,f.L*.97,5,4.2,-PI/2);scene.add(f.g);return f});
const resc=FL.find(f=>f.n=='rescue');
function sail(f,t,dt){const q=f.p+f.w*t,big=f.L>20;
 if(f.n=='skiff'&&S.on&&!S.vm){const dx=S.x-f.x,dz=S.z-f.z,d=hypot(dx,dz);const R=S.fm?190:130,k=S.fm?11:7;if(d<R&&d>12&&hypot(f.ox,f.oz)<(S.fm?62:38)){f.ox+=dx/d*dt*k;f.oz+=dz/d*dt*k}} // small boats cut across you
 f.x=f.c[0]+f.a*sin(q)+f.ox;f.z=f.c[1]+f.b*cos(q+f.e)+f.oz;const dx=f.a*f.w*cos(q),dz=-f.b*f.w*sin(q+f.e),v=hypot(dx,dz);f.v=v;f.f=[dx/v,dz/v];f.ox*=1-dt*.18;f.oz*=1-dt*.18;
 const F=f.f,L=f.L*.75,B=f.B*.9,s=(a,b)=>seaY(f.x+F[0]*a-F[1]*b,f.z+F[1]*a+F[0]*b,t,5),b=s(L,0),a=s(-L,0),p=s(0,-B),r=s(0,B),k=min(1,dt*(big?.9:3.4));
 const y=(a+b+p+r)/4*(big?.45:1)+f.dy,pi=Math.atan((b-a)/(2*L))*(big?.7:.9),ro=Math.atan((p-r)/(2*B))*(big?.14:.75);if(f.y==null){f.y=y;f.pi=pi;f.ro=ro}f.y+=(y-f.y)*k;f.pi+=(pi-f.pi)*k;f.ro+=(-ro-f.ro)*k;
 f.g.position.set(f.x,f.y,f.z);f.g.rotation.set(f.pi,-atan2(F[0],-F[1]),-f.ro)}

/* containers washed off the freighters */
const CT=[],CC=[[.42,.06,.03],[.03,.12,.3],[.05,.24,.14],[.5,.26,.03],[.35,.35,.33]];{let g=0;while(CT.length<20&&g++<4000){const x=-750+rnd()*1150,z=-1050+rnd()*1350;if(land(x,z)<-40&&hypot(x-LH.x,z-LH.z)>70&&hypot(x,z)>90&&PLAN.b.every(p=>hypot(x-p[0],z-p[1])>40)&&CT.every(c=>hypot(x-c.x,z-c.z)>70))CT.push({x,z,bx:x,bz:z,r:rnd()*6.28,vx:0,vz:0,sink:0})}}
const ctM=inst(FLEET.cont,CT.map((c,i)=>[c.x,0,c.z,c.r,0,CC[i%5],0]),{env:1.1,rust:.8}),O3=new T.Object3D();O3.rotation.order='YXZ';

/* salmon */
const SH=PLAN.b.slice(0,6).map((p,i)=>{const n=PLAN.b[(i+1)%8];return{x:mix(p[0],n[0],.5),z:mix(p[1],n[1],.5),off:0}}).filter(s=>land(s.x,s.z)<-30&&hypot(s.x-LH.x,s.z-LH.z)>60);
/* ================= runaway salmon farm ================= */
// drifts on a straight line through the buoy field, clear of land, light and buoys
const FARM=(()=>{const R=15,Q=PLAN.b.slice(0,8),mx_=Q.reduce((a,p)=>a+p[0]/8,0),mz_=Q.reduce((a,p)=>a+p[1]/8,0);let best=null;
 for(let a=0;a<6.28;a+=.13)for(let o=-150;o<=150;o+=10){const dx=sin(a),dz=-cos(a),cx=mx_-dz*o,cz=mz_+dx*o;let m=1e9;
  for(let s=-150;s<=150;s+=10){const x=cx+dx*s,z=cz+dz*s;m=min(m,-land(x,z)-34,hypot(x-LH.x,z-LH.z)-62);for(const p of Q)m=min(m,(hypot(x-p[0],z-p[1])-33)*2)}
  m=min(m,hypot(cx-dx*150,cz-dz*150)-70);const sc=min(m,16)-abs(o)*.05;if(m>0&&(!best||sc>best.sc))best={sc,x0:cx-dx*150,z0:cz-dz*150,dx,dz}}
 return best&&{...best,R,x:best.x0,z:best.z0,nm:0,snag:0,cd:0,said:0}})();
const farmAt=T0=>{const s=min(300,max(0,T0-4)*2.3);FARM.x=FARM.x0+FARM.dx*s+sin(T0*.21)*4*FARM.dz;FARM.z=FARM.z0+FARM.dz*s-sin(T0*.21)*4*FARM.dx};
const farmG=new T.Group();let farmDraw=()=>{};
if(FARM){scene.add(farmG);const N=48,P=[],C=[],M=[],ix=[],R=FARM.R;   // M: angle, radius, height; lifted to the water every frame
 const ring=(r,h,t,c,seg)=>{const b=M.length;for(let i=0;i<=N;i++)for(let k=0;k<seg;k++){const a=k/seg*2*PI;M.push([i/N*2*PI,r+cos(a)*t,h+sin(a)*t]);C.push(...(c(i)))}for(let i=0;i<N;i++)for(let k=0;k<seg;k++){const p=b+i*seg+k,q=b+i*seg+(k+1)%seg;ix.push(p,q,p+seg,q,q+seg,p+seg)}};
 const bl=[.022,.024,.026],yl=[.75,.42,.03],or=[.75,.13,.02];ring(R,.12,.48,i=>i%8<1?yl:bl,10);ring(R-1.35,.12,.48,()=>bl,10);ring(R-.9,1.75,.11,()=>bl,6);
 const post=(a,r0,h0,r1,h1,w,c)=>{const b=M.length;for(const[rr,h]of[[r0,h0],[r1,h1]])for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){M.push([a+u*w/R,rr+v*w,h]);C.push(...c)}for(let k=0;k<4;k++){const p=b+k,q=b+(k+1)%4;ix.push(p,q,p+4,q,q+4,p+4)}};
 for(let i=0;i<24;i++){const a=(i+.5)/24*2*PI;post(a,R-.7,.3,R-.9,1.75,.1,bl);post(a,R+.3,.55,R-1.6,.55,.22,[.09,.095,.1])}
 for(let i=0;i<12;i++)post(i/12*2*PI+.1,R+.75,-.35,R+.75,.75,.42,or);
 const mk2=(c,ix2,mat)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(new Float32Array(c*3),3));if(ix2)q.setIndex(ix2);const m=ix2?new T.Mesh(q,mat):new T.LineSegments(q,mat);m.frustumCulled=false;farmG.add(m);return m};
 const body=mk2(M.length,ix,new T.MeshStandardMaterial({vertexColors:true,roughness:.32,side:T.DoubleSide,envMapIntensity:1.6}));body.geometry.setAttribute('color',new T.Float32BufferAttribute(C,3));
 // sagging bird net on a centre pole
 const L=[],pt=(a,k)=>[a,(R-.9)*(1-k),1.75+3.6*k-1.7*sin(k*PI)*(.8+.2*cos(a*3))];for(let i=0;i<36;i++)for(let k=0;k<6;k++)L.push(pt(i/36*2*PI,k/6),pt(i/36*2*PI,(k+1)/6));for(let k=1;k<6;k++)for(let i=0;i<36;i++)L.push(pt(i/36*2*PI,k/6),pt((i+1)/36*2*PI,k/6));
 const net=mk2(L.length,null,new T.LineBasicMaterial({color:0x9fb0a4,transparent:true,opacity:.42}));
 // torn net trailing up-drift, with its floats
 const nw=9,nl=20,TN=[],ti=[];for(let j=0;j<=nl;j++)for(let i=0;i<=nw;i++)TN.push([(i/nw-.5)*(15-j*.22)+sin(j*.7)*.8,R+j*1.25-.4]);for(let j=0;j<nl;j++)for(let i=0;i<nw;i++){const p=j*(nw+1)+i;ti.push(p,p+1,p+nw+1,p+1,p+nw+2,p+nw+1)}
 const cv=document.createElement('canvas');cv.width=cv.height=64;{const x=cv.getContext('2d');x.strokeStyle='#fff';x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(64,64);x.moveTo(64,0);x.lineTo(0,64);x.stroke()}const nt=new T.CanvasTexture(cv);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.anisotropy=8;
 const tail=mk2(TN.length,ti,new T.MeshStandardMaterial({color:0x2f6b4c,alphaMap:nt,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide,roughness:.7}));tail.geometry.setAttribute('uv',new T.Float32BufferAttribute(TN.flatMap(p=>[p[0]*.9,p[1]*.9]),2));tail.geometry.setAttribute('normal',new T.Float32BufferAttribute(TN.flatMap(()=>[0,1,0]),3));
 const FT=TN.map((p,i)=>i).filter(i=>{const c=i%(nw+1),j=i/(nw+1)|0;return j%2==1&&(c==0||c==nw)||j==nl&&c%2==0}),fm=new T.InstancedMesh(new T.SphereGeometry(.42,10,8),new T.MeshStandardMaterial({color:0xd8480f,roughness:.4}),FT.length),O=new T.Object3D();fm.frustumCulled=false;farmG.add(fm);
 const lamps=[0,1,2,3].map(()=>glow([0,0,0],5,0xffc23a,1,farmG)),Y=new Float32Array(N+1);
 farmDraw=t=>{farmG.visible=!S.fm&&!S.vm;if(S.fm||S.vm)return;farmAt(S.time);const bx=FARM.x,bz=FARM.z;if(hypot(bx-cam.position.x,bz-cam.position.z)>800){farmG.visible=false;return}
  const c0=seaY(bx,bz,t,5);for(let i=0;i<N;i++)Y[i]=mix(c0,seaY(bx+cos(i/N*2*PI)*R,bz+sin(i/N*2*PI)*R,t,6),.88);Y[N]=Y[0];
  const lift=a=>{const u=((a/(2*PI))%1+1)%1*N,i=u|0;return mix(Y[i],Y[i+1],u-i)},put=(m,l,f)=>{const p=m.geometry.attributes.position;for(let i=0;i<l.length;i++){const[a,r2,h]=l[i];p.setXYZ(i,bx+cos(a)*r2,h+f(a,r2),bz+sin(a)*r2)}p.needsUpdate=true};
  put(body,M,lift);body.geometry.computeVertexNormals();put(net,L,(a,q)=>mix(c0,lift(a),clamp(q/R,0,1)));
  const p=tail.geometry.attributes.position;TN.forEach(([u,v],i)=>{const x=bx-FARM.dx*v-FARM.dz*u,z=bz-FARM.dz*v+FARM.dx*u;p.setXYZ(i,x,seaY(x,z,t,6)+.16+.06*sin(t*2+v),z)});p.needsUpdate=true;
  FT.forEach((k,i)=>{O.position.set(p.getX(k),p.getY(k)+.12,p.getZ(k));O.updateMatrix();fm.setMatrixAt(i,O.matrix)});fm.instanceMatrix.needsUpdate=true;
  lamps.forEach((l,i)=>{const a=i*PI/2+.4;l.position.set(bx+cos(a)*(R-.9),lift(a)+2.3,bz+sin(a)*(R-.9));l.material.opacity=(t*.8+i*.25)%1<.3?1:.12})};
 for(const[u,v]of[[0,0],[0,0],[8,6],[-10,4]])SH.push({farm:1,u,v,x:0,z:0,off:0})}
const FN=SH.length*11,fish=(()=>{const c=new T.SphereGeometry(1,18,12),p=c.attributes.position,col=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),tp=z>.0?1-.78*z:1-.25*z*z;p.setXYZ(i,x*.17*tp,y*.3*tp,z*1.05);const k=sst(-.25,.35,y);col.push(mix(.75,.05,k),mix(.78,.1,k),mix(.8,.13,k))}
 const pos=[...p.array],ix=[...c.index.array],v=(...a)=>{const o=pos.length/3;for(const q of a){pos.push(...q);col.push(.1,.14,.16)}ix.push(o,o+1,o+2)};v([0,0,.95],[0,.42,1.45],[0,.02,1.22]);v([0,0,.95],[0,.02,1.22],[0,-.42,1.45]);v([0,.24,-.2],[0,.55,.22],[0,.2,.35]);v([0,-.2,.25],[0,-.45,.55],[0,-.13,.6]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.35,side:T.DoubleSide,envMapIntensity:2.5}),FN);m.frustumCulled=false;scene.add(m);return m})();

/* buoys */
const mk=(q,c,e)=>new T.Mesh(q,new T.MeshStandardMaterial({color:c,roughness:.35,emissive:e||0}));
const POTS=PLAN.b,buoys=[];for(let i=0;i<8;i++){const b=new T.Group(),f=mk(new T.LatheGeometry([[0,-.9],[.55,-.7],[.95,-.1],[.95,.25],[.5,.7],[.16,1.3],[.12,2.6],[0,2.6]].map(p=>new T.Vector2(...p)),24),0xb0240c),w=mk(new T.CylinderGeometry(.965,.965,.2,24),0xd8d4c4),l=mk(new T.SphereGeometry(.17,12,8),0xff5030,0xff3010);w.position.y=.08;l.position.y=2.75;for(let k=0;k<3;k++){const c=mk(new T.CylinderGeometry(.02,.02,1.5,4),0x888888);c.position.set(cos(k*2.1)*.22,2,sin(k*2.1)*.22);b.add(c)}
 b.add(f,w,l);b.g=glow([0,2.75,0],5,0xff5a30,1,b);b.l=l;scene.add(b);buoys.push(b)}

/* marker over the next buoy, and place names */
const pillar=new T.Mesh(new T.CylinderGeometry(.7,1.3,90,16,1,true).translate(0,45,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:U.t,dy:U.dy},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 u;varying vec3 n,v;uniform float t,dy;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(mix(vec3(1.,.2,.08),vec3(3.6,.25,.12),dy)*f*f*pow(max(0.,1.-u.y),1.6)*(.75+.25*sin(t*4.)),1.);}'}));scene.add(pillar);
const PL=[['Rotsethornet','649 m',728,440,-149],['Voldskyrkja','\u00ABSunnmørskatedralen\u00BB',LAND.village.church[0],LAND.village.church[1]+50,LAND.village.church[2]],...VS.map(v=>[v.n,'',v.x,34,v.z]),['Volda\u2013Folkestad','',0,0,0,1],['Sandhornet','1065 m',-832,746,1388],['Snøhornet','1024 m',-2255,717,-298],['Koppefjellet','940 m',2060,658,209],['Storetuva','826 m',-157,578,1147],['Melshornet','807 m',1301,565,-1359],['Hornet','695 m',1406,486,370],['Helgehornet','626 m',-538,438,-1787],['Lidaveten','592 m',-914,414,-2584],['Veten','577 m',-664,404,-254],['Kyrshovudet','573 m',-823,401,679],['Tua','482 m',-2033,337,-1844],['Heiane','412 m',-1881,288,-1523]];$('names').innerHTML=PL.map(p=>`<div>${p[0]}${p[1]?`<small>${p[1]}</small>`:''}</div>`).join('');const pv=new V3();
const mm=$('map'),mx=mm.getContext('2d'),mb=document.createElement('canvas');mb.width=mb.height=256;{const x=mb.getContext('2d'),d=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const a=SD[j*2*LN+i*2],k=(j*256+i)*4,w=(u,v)=>SD[clamp(j+v,0,255)*2*LN+clamp(i+u,0,255)*2]>0,e=a<=0&&(w(1,0)||w(-1,0)||w(0,1)||w(0,-1)||w(2,0)||w(0,2));d.data.set(e?[238,243,238,240]:a>0?[0,0,0,0]:[6,22,28,205],k)}x.putImageData(d,0,0)}
const mp=(x,z)=>[(x-X0)/4096*120,(z-Z0)/4096*120];
function map(){const q=2;if(mm.width!=240)mm.width=mm.height=240;mx.setTransform(q,0,0,q,0,0);mx.clearRect(0,0,120,120);mx.drawImage(mb,0,0,120,120);const dot=(x,z,c,r)=>{const[a,b]=mp(x,z);mx.fillStyle=c;mx.beginPath();mx.arc(a,b,r,0,7);mx.fill()};const[n]=next();POTS.forEach((p,i)=>{if(S.fm?i==n:i<8&&!S.got.includes(i))dot(p[0],p[1],'#ff6a4d',i==n?3:1.5)});if(S.fm)FE.map(dot);if(!S.fm&&!S.vm)HL.map(dot);else dot(400,-430,'#ffd28a',2);if(FARM&&!S.fm){const[a,b]=mp(FARM.x,FARM.z);mx.strokeStyle='#ffb3a0';mx.lineWidth=1.4;mx.beginPath();mx.arc(a,b,3.2,0,7);mx.stroke()}
 const[a,b]=mp(S.x,S.z);mx.save();mx.translate(a,b);mx.rotate(S.h);mx.fillStyle='#fff';mx.beginPath();mx.moveTo(0,-5);mx.lineTo(3.2,4);mx.lineTo(-3.2,4);mx.fill();mx.restore()}
function markers(){const w=innerWidth,h=scrH,[b,d]=next(),m=$('mk');pillar.visible=S.on&&b>=0;if(b>=0){const p=POTS[b],y=b<8?buoys[b].position.y:S.vm?VN.tgY-1:0;pillar.position.set(p[0],y,p[1]);pillar.scale.set(1+d*.004,1,1+d*.004);pv.set(p[0],y+(S.vm?5:6),p[1]).project(cam);const bh=pv.z>1;let x=(bh?-pv.x:pv.x)*.5+.5,yy=-pv.y*.5+.5;const side=bh||x<.06||x>.94;if(side){x=(bh?pv.x<0:x>.5)?.9:.1;yy=scrH>w?.52:.5}m.style.transform=`translate(${clamp(x*w,h<480?290:72,w-(h<480?200:72))}px,${max(w<600?402:0,clamp(yy,h<480?.5:.2,.7)*h)}px) translate(-50%,-100%)`;m.firstChild.style.transform=side?`rotate(${x>.5?-90:90}deg)`:'';m.lastChild.textContent=Math.round(d)+' m'+(b<8?' \u00B7 '+KRF(HL.val(b))+' kr':S.fm&&S.am>0?` \u00B7 ${Math.ceil(S.am)} s`:'')}
 HL.tag(w,h);{const F=FL.filter(f=>f.n=='ferry'&&!f.off).sort((a,b)=>hypot(a.x-S.x,a.z-S.z)-hypot(b.x-S.x,b.z-S.z))[0],P=PL[4];if(F){P[2]=F.x;P[3]=F.y+22;P[4]=F.z;const v=VS[F.c[1]>-500?0:1];if($('names').children[4].textContent!=v.f)$('names').children[4].textContent=v.f}}
 let bi=-1,bx=.62;PL.forEach((p,i)=>{if(i&&i<5)return;pv.set(p[2],p[3],p[4]).project(cam);const far=hypot(S.x-p[2],S.z-p[4]);if(pv.z<1&&far<2100&&far>200&&abs(pv.x)<bx){bx=abs(pv.x);bi=i}});
 [...$('names').children].forEach((e,i)=>{const p=PL[i];pv.set(p[2],p[3],p[4]).project(cam);const on=pv.z<1&&abs(pv.x)<.8&&pv.y>-.2&&hypot(S.x-p[2],S.z-p[4])<(i==4?210:i==0||i>4?2100:i==1?380:750)&&(i&&i<5||i==bi&&hypot(S.x-PL[1][2],S.z-PL[1][4])>=380)&&mT<.2;e.style.opacity=on?.85:0;if(on)e.style.transform=`translate(${(pv.x*.5+.5)*w}px,${max(h*.215,(-pv.y*.5+.5)*h)}px) translate(-50%,-110%)`})}

/* ================= rain ================= */
const NR=small?2200:4200,rg=new T.BufferGeometry();{const p=new Float32Array(NR*6),e=new Float32Array(NR*2);for(let i=0;i<NR;i++){const x=rnd()*60,y=rnd()*34,z=rnd()*60;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}rg.setAttribute('position',new T.BufferAttribute(p,3));rg.setAttribute('e',new T.BufferAttribute(e,1))}
const rain=new T.LineSegments(rg,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute float e;uniform float t,van;uniform vec3 cam,lampA,beamP,beamD;uniform vec4 li[12];varying vec4 c;uniform float flash;void main(){vec3 v=van>.5?vec3(2.5+sin(position.x),-3.6,3.):vec3(7.,-27.,13.),s=vec3(60.,34.,60.);vec3 p=mod(position+v*t-cam+s*.5,s)-s*.5+cam;p-=v*e*.03;float d=distance(p,cam);float a=(van>.5?2.6:1.)*(1.-e*.8)*smoothstep(32.,12.,d)*smoothstep(1.5,5.,d);vec3 l=lampA-p;c=vec4(vec3(.22,.29,.33)+vec3(1.,.65,.3)*9./(8.+dot(l,l))+flash*.8,a*.3);{vec3 h=p-beamP;float hd=length(h);float k=smoothstep(van>.5?.80:.93,.99,dot(h/hd,beamD))*smoothstep(1.,3.,hd)*(van>.5?26.:60.)/(14.+hd*hd*(van>.5?.12:.05));c.rgb+=vec3(1.,.82,.55)*k;c.a=min(1.,c.a*(1.+k*2.2));}if(van>.5)for(int i=0;i<6;i++){vec3 L=li[i].xyz-p;float hd=length(L),k=li[i].w*smoothstep(.80,.93,L.y/hd)*30./(8.+hd*hd);c.rgb+=vec3(1.,.66,.32)*k*.55;c.a=min(1.,c.a*(1.+k*.8));}gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec4 c;void main(){gl_FragColor=c;}`}));rain.frustumCulled=false;scene.add(rain);

/* ================= water impacts: torn sheets, clumps, droplets, mist ================= */
const NP=small?2600:4200,sp={p:new Float32Array(NP*3),v:new Float32Array(NP*3),l:new Float32Array(NP),d:new Float32Array(NP),k:new Float32Array(NP*3),i:0},pg=new T.BufferGeometry();
pg.setAttribute('position',new T.BufferAttribute(sp.p,3));pg.setAttribute('l',new T.BufferAttribute(sp.l,1));pg.setAttribute('k',new T.BufferAttribute(sp.k,3));
const PU={dy:U.dy,cl:U.cl,h:{value:800},lampA:U.lampA,flash:U.flash};
const spray=new T.Points(pg,new T.ShaderMaterial({uniforms:PU,transparent:true,depthWrite:false,vertexShader:`attribute float l;attribute vec3 k;varying vec3 c;varying float a,ty,r;uniform float h,flash,dy;uniform vec3 lampA;void main(){ty=k.x;r=k.z;a=clamp(l,0.,1.);vec4 m=viewMatrix*vec4(position,1.);gl_Position=l>0.?projectionMatrix*m:vec4(2.,2.,2.,1.);
  float gr=ty<.5?1.+2.6*(1.-a):ty<1.5?1.+.9*(1.-a):ty<2.5?1.:1.+3.*(1.-a);gl_PointSize=min(400.,h*k.y*gr/-m.z);a*=smoothstep(7.,19.,-m.z);vec3 L=lampA-position;if(ty>3.5)a=clamp(l,0.,1.)*smoothstep(3.,8.,-m.z)*smoothstep(1.,.85,l);c=ty>2.5&&ty<3.5?vec3(.02,.022,.025):mix(vec3(.19,.245,.28),vec3(.62,.48,.46),dy)+vec3(1.,.62,.3)*13./(16.+dot(L,L))+flash*vec3(.6,.7,.9);}`,
 fragmentShader:`uniform sampler2D cl;varying vec3 c;varying float a,ty,r;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float s=sin(r*6.28),o=cos(r*6.28);vec2 u=mat2(o,s,-s,o)*q;vec4 n=texture2D(cl,u*(ty<.5||ty>2.5?.22:.4)+r*7.);float e;
  if(ty<.5)e=smoothstep(1.,.1,d)*(.1+1.*n.r)*.07;else if(ty<1.5)e=smoothstep(.3,.62,n.a*.55+n.g*.7+.35-d*.75+(a-.8)*.4)*.24*(.55+.45*smoothstep(1.,.2,d));else if(ty<2.5)e=smoothstep(1.,.5,d)*.8;else if(ty<3.5)e=smoothstep(1.,.2,d)*(.2+n.r)*.5;else e=smoothstep(1.,.1,d)*(.15+n.r)*.13;
  gl_FragColor=vec4(c*(.75+.5*n.r),e*min(1.,a*1.6));if(gl_FragColor.a<.01)discard;}`}));spray.frustumCulled=false;scene.add(spray);
const emit=(x,y,z,vx,vy,vz,ty,sz,lf)=>{const j=sp.i=(sp.i+1)%NP;sp.p.set([x,y,z],j*3);sp.v.set([vx,vy,vz],j*3);sp.l[j]=1;sp.d[j]=1/lf;sp.k.set([ty,sz,random()],j*3)};
function splash(n,pw,aft=false){const f=S.f,r=S.r;for(let i=0;i<n;i++){const s=random()<.5?-1:1,al=aft?-8-random()*2:1+random()*7.4,w=(1-(clamp((al-.8)/9,0,1))**2.4)*2.4*s,x=S.x+f[0]*al+r[0]*w,z=S.z+f[1]*al+r[1]*w,q=random(),ty=q<.25?0:q<.62?1:2,o=(1.5+random()*5.5)*pw*s*(aft?.35:1),up=(2+random()*7.5)*pw*(ty==2?1.25:1),k=S.v*(.35+random()*.4);
 emit(x,S.wl+random()*.4,z,r[0]*o+f[0]*k,up,r[1]*o+f[1]*k,ty,ty==0?1.3+random()*1.5*pw:ty==1?.5+random()*1.2*pw:.05+random()*.09,ty==0?1.5+random():.9+random()*.9)}}
const puff=(m,x,y,z,vx,vy,vz,sz,lf)=>{v0.set(x,y,z).applyMatrix4(m);emit(v0.x,v0.y,v0.z,vx,vy,vz,4,sz,lf)};
function air(dt,t){if(S.vm)return;const f=S.f,w=S.v*.55;
 for(let i=0;i<5;i++){const a=S.h+(random()-.5)*2.6,d=12+random()*62,x=S.x+sin(a)*d,z=S.z-cos(a)*d,y=seaY(x,z,t);if(y>1.1&&y>seaY(x+2.6,z+4,t)+.25&&y>=seaY(x-2.6,z-4,t)-.1&&land(x,z)<-4)for(let k=0;k<3;k++)emit(x+(random()-.5)*2.5,y+.25,z+(random()-.5)*2.5,3.5+random()*3,.9+random()*1.3,6+random()*5,k?0:2,k?1.5+random()*1.6:.06,k?1.5:.8)}
 const M=boat.matrixWorld;if(random()<dt*16){if(S.fm)for(const q of[-1.35,1.35])puff(M,q,6.9,2.6,2+f[0]*w,1.3,3+f[1]*w,.7,2.2);else puff(M,-.62,7.35,-.85,2+f[0]*w,1.6,3+f[1]*w,.45,1.9)}
 if(!S.fm&&random()<dt*2.4){const q=[[.75,2.75,2.5],[-.7,2.75,2.45],[-.55,2.65,5.55]][random()*3|0];for(let k=0;k<2;k++)puff(M,...q,1.2+f[0]*S.v,.25,1.8+f[1]*S.v,.16,.8)}}
const SG=new T.PlaneGeometry(1,1,40,16),sheets=[];for(let i=0;i<6;i++){const u={age:{value:9},P:{value:new V3()},f:{value:new T.Vector2()},sd:{value:i%2?1:-1},pw:{value:1},vf:{value:0},dy:U.dy,cl:U.cl,lampA:U.lampA,flash:U.flash,sd2:{value:i*.37}};
 const m=new T.Mesh(SG,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`uniform float age,sd,pw,vf,sd2;uniform vec3 P;uniform vec2 f;uniform sampler2D cl;varying vec2 q;varying vec3 w;void main(){q=uv;float al=mix(-6.5,8.3,uv.x);float n=texture2D(cl,vec2(uv.x*.8+sd2,sd2)).r,n2=texture2D(cl,vec2(uv.x*2.3+sd2,sd2*3.)).a;float hw=2.45*(1.-pow(clamp((al+1.)/9.6,0.,1.),2.4));float pr=smoothstep(0.,.18,uv.x)*smoothstep(1.,.86,uv.x)*(.45+1.*n+.35*n2)*(.55+.6*uv.x);
  float a=age*1.,v=uv.y;vec2 r=vec2(-f.y,f.x);float out_=(2.+6.8*v*pr)*pw*a+.35;float up=(1.5+10.5*v)*pr*pw*a-6.2*a*a;w=vec3(P.x,P.y,P.z);w.xz+=f*(al+vf*a*.55)+r*sd*(hw+out_);w.y+=max(up,-1.5)+v*.3;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec2 q;varying vec3 w;uniform float age,flash,sd2,dy;uniform vec3 lampA;uniform sampler2D cl;void main(){vec2 u=vec2(q.x*2.6+sd2,q.y*1.1-age*.45);vec4 a=texture2D(cl,u),b=texture2D(cl,u*2.7+.3),c2=texture2D(cl,u*6.);float n=a.g*.65+b.g*.4+c2.a*.35;float th=mix(.18,1.15,age/1.35)+q.y*.38-.1;float al=smoothstep(th,th+.28,n+.25)*smoothstep(0.,.06,q.y+.03)*smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x);
  vec3 L=lampA-w;vec3 c=mix(vec3(.05,.12,.135),mix(vec3(.30,.37,.41),vec3(.85,.62,.55),dy),smoothstep(.35,.95,n))+vec3(1.,.6,.28)*11./(14.+dot(L,L))*(.4+n)+flash*vec3(.6,.7,.95);gl_FragColor=vec4(c,al*.42*smoothstep(8.,20.,distance(w,cameraPosition)));if(al<.01)discard;}`}));m.frustumCulled=false;m.visible=false;scene.add(m);sheets.push(u);u.m=m}
let fogK=0,ptsM=null,shI=0,imI=0,slow=0,wetL=0,shake=0;
function impact(pw){for(let k=0;k<2;k++){const u=sheets[shI=(shI+1)%6];u.age.value=0;u.P.value.set(S.x,S.wl-.1,S.z);u.f.value.set(S.f[0],S.f[1]);u.pw.value=pw;u.vf.value=S.v;u.m.visible=true}
 splash((small?170:300)*pw|0,pw);const v=FU.im.value[imI=(imI+1)%3];v.set(0,0,0,min(.75,pw*.6));v.wx=S.x;v.wz=S.z;shake=max(shake,pw*.8);wetL=min(.5,wetL+max(0,pw-.8)*.5);burst('hit',1.5*pw,1.3);burst('boom',2.6*pw,.7);if(!calm&&pw>.95)slow=.16}

/* ================= lightning ================= */
const BN=520,bG=new T.BufferGeometry(),bA={p:new Float32Array(BN*12),d:new Float32Array(BN*12),s:new Float32Array(BN*8)};{const ix=[];for(let i=0;i<BN;i++)ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);bG.setIndex(ix)}bG.setAttribute('position',new T.BufferAttribute(bA.p,3));bG.setAttribute('d',new T.BufferAttribute(bA.d,3));bG.setAttribute('s',new T.BufferAttribute(bA.s,2));
const bU={I:{value:0},cam:U.cam},bolt=new T.Mesh(bG,new T.ShaderMaterial({uniforms:bU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`attribute vec3 d;attribute vec2 s;uniform vec3 cam;varying float x,b;void main(){vec3 v=position-cam;float ds=length(v);vec3 q=normalize(cross(d,v));x=sign(s.x);b=min(1.,abs(s.x));gl_Position=projectionMatrix*viewMatrix*vec4(position+q*s.x*(.6+ds*.0022),1.);}`,fragmentShader:`varying float x,b;uniform float I;void main(){float e=1.-abs(x);gl_FragColor=vec4((vec3(.5,.65,1.3)*e+vec3(5.,5.5,7.)*smoothstep(.45,.9,e))*I*b,1.);}`}));bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);
let bt=9,nf=4;
function strike(){const az=S.ch+(random()-.5)*1.15,ds=380+random()*750,x=cam.position.x+sin(az)*ds,z=cam.position.z-cos(az)*ds,gy=max(0,ground(x,z));let n=0;const tp=[x+(random()-.5)*160,gy+380+random()*120,z+(random()-.5)*160];
 const seg=(a,b,w)=>{if(n>=BN)return;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];[[a,-w],[a,w],[b,-w],[b,w]].forEach(([q,s],i)=>{bA.p.set(q,(n*4+i)*3);bA.d.set(d,(n*4+i)*3);bA.s.set([s,0],(n*4+i)*2)});n++};
 const run=(a,b,w,dp,j)=>{if(dp==0){seg(a,b,w);return}const k=random()*.3+.35,m=[mix(a[0],b[0],k)+(random()-.5)*j,mix(a[1],b[1],k)+(random()-.5)*j*.35,mix(a[2],b[2],k)+(random()-.5)*j];run(a,m,w,dp-1,j*.54);run(m,b,w,dp-1,j*.54);if(dp>2&&w>.3&&random()<.62){const L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*.75;run(m,[m[0]+(random()-.5)*L*1.3,m[1]-L*(.35+random()*.5),m[2]+(random()-.5)*L*1.3],w*.42,dp-2,j*.5)}};
 run(tp,[x,gy,z],1.15,6,105);bA.p.fill(0,n*12);bG.setDrawRange(0,n*6);for(const a of Object.values(bG.attributes))a.needsUpdate=true;bt=0;U.bp.value.set(x,gy+190,z);boltL.position.set(x-S.x,gy+190,z-S.z);const v=U.bd.value.set(x-cam.position.x,gy+200,z-cam.position.z).normalize();
 const dl=ds/900;burst('crack',2.2*(1.3-ds/1300),.5,dl);burst('thu',4.5,5.5,dl+.05);if(ds<600)shake=max(shake,.35)}

let gm=best.gm=='ferry'?'ferry':'fish';best.up=best.up||{e:0,h:0,b:0};best.kr=best.kr||0;
const trawlerBits=boat.children.filter(c=>c.isMesh||c.isSprite),pf=new T.Group();{const m=proto.ferry[0].clone();pf.add(m);m.add(new T.Mesh(geo(FLEET.ferryname,pal(V.ferry.o)),m.material));pf.scale.setScalar(.52);flag(pf,0,3,21,6,5,-PI/2);for(const x of[-4,4])glow([x,9.7,-9.8],5,0xffd9a0,.6,pf);boat.add(pf)}
const quay=(x,z)=>{for(let i=0;i<200&&land(x,z)>-44;i++){const a=land(x+8,z)-land(x-8,z),b=land(x,z+8)-land(x,z-8),l=hypot(a,b)||1;x-=a/l;z-=b/l}return[x,z]};
POTS.push(quay(335,-478),quay(VS[0].x+20,VS[0].z));const QN=['Volda','Folkestad'];

/* ================= state ================= */
let S,HL=null,FE=null,KV=null;function reset(o){S={t:55,x:0,z:0,h:.25,v:0,th:0,ru:0,y:0,vy:0,pi:0,vp:0,ro:0,vr:0,dmg:0,got:[],haul:0,hold:0,val:0,late:0,tw:0,jump:0,on:false,over:false,f:[0,-1],r:[1,0],hit:0,bump:0,air:0,time:0,ch:.25,left:LV[lv].t,boost:.5,bo:0,near:0,horn:0,wl:0,fishN:0,kr:0,cr:0,fm:gm=='ferry',vm:gm=='van',chain:0,cT:0,top:0,rT:20,rAir:0,...o};S.y=seaY(S.x,S.z,S.t);S.ch=S.h;for(const f of FL){f.y=null;f.ox=f.oz=f.nm=0}for(const c of CT){c.x=c.bx;c.z=c.bz;c.vx=c.vz=c.sink=0}for(const s of SH)s.off=0;if(FARM){FARM.nm=FARM.snag=FARM.said=FARM.sk=0;FARM.cd=0}RG.a=RG.on=0;RG.f=-9e6;fClear=true;if(S.vm)resetV();else if(S.fm)FE?.reset();else HL?.reset()}
let fClear=true;const freshT=()=>{for(let i=0;i<60;i++){const t=20+random()*160;if(FL.every(f=>[0,2,4,6,8].every(k=>{const q=f.p+f.w*(t+k);return hypot(f.c[0]+f.a*sin(q),f.c[1]+f.b*cos(q+f.e))>50+f.L})))return t}return 55};reset();
const next=()=>{if(S.vm)return[10,hypot(VN.tg[0]-S.x,VN.tg[1]-S.z)];if(S.fm){const i=S.cr%2?8:9,p=POTS[i];return[i,hypot(p[0]-S.x,p[1]-S.z)]}return HL.next()};
const key={},kmap={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'d',s:'d',' ':'b',Shift:'b'},kk=e=>kmap[e.key.length==1?e.key.toLowerCase():e.key];
let paused=false;const pause=v=>{if(!S.on)v=false;paused=v;$('pz').setAttribute('aria-label',tr(v?'Resume':'Pause'));$('pausd').classList.toggle('hide',!v);if(v){$('pn').textContent=S.vm||!S.val?'':S.fm?(nn?`Du har ${KRF(S.val)} kr i billettar. Dreg du heim no, mistar du dei.`:`You have ${KRF(S.val)} kr in fares. Leave now and you lose them.`):nn?`Du har ${KRF(S.val)} kr i fisk om bord. Dreg du heim no, mistar du han.`:`You have ${KRF(S.val)} kr of fish aboard. Leave now and you lose it.`;$('pr').focus({preventScroll:true})}for(const k in key)key[k]=0;if(au)v?au.c.suspend():au.c.resume()};
addEventListener('keydown',e=>{if((e.key=='Escape'||e.key.toLowerCase()=='p')&&S.on&&!e.repeat)return pause(!paused);if(e.key=='Enter'&&FE?.atQuay()&&!e.repeat){e.preventDefault();return $('fin').click()}if(e.key=='Enter'&&!S.on&&!$('go').disabled&&!e.repeat){e.preventDefault();return $('go').click()}const k=kk(e);if(k&&S.on){key[k]=1;e.preventDefault()}});addEventListener('keyup',e=>{const k=kk(e);if(k)key[k]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
for(const[i,k]of[['bl','l'],['br','r'],['bu','u'],['bd','d'],['bb','b']]){const b=$(i),off=()=>{key[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}key[k]=1;b.classList.add('on')});for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,off);b.addEventListener('contextmenu',e=>e.preventDefault())}
let yaw=0,pit=0,drag=null,idle=9;const cv=$('c');cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(drag){yaw-=(e.clientX-drag[0])*.006;pit=clamp(pit+(e.clientY-drag[1])*.004,-.22,.8);drag=[e.clientX,e.clientY];idle=0}});for(const v of['pointerup','pointercancel'])cv.addEventListener(v,()=>drag=null);

/* ================= sound ================= */
let au=null,mute=false;
function sound(){if(au){au.c.resume();return}try{const c=new(window.AudioContext||webkitAudioContext)(),n=c.sampleRate*4,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.03*(random()*2-1))/1.03;d[i]=l*4}
 const m=c.createGain();m.gain.value=mute?0:.5;const cp=c.createDynamicsCompressor();m.connect(cp);cp.connect(c.destination);const ch=(ty,f,q,g,src)=>{const F=c.createBiquadFilter();F.type=ty;F.frequency.value=f;F.Q.value=q;const G=c.createGain();G.gain.value=g;src.connect(F);F.connect(G);G.connect(m);return{F,G}},noise=()=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.start(0,random()*3);return s};
 const e=c.createOscillator();e.type='sawtooth';e.frequency.value=32;e.start();au={c,m,wind:ch('bandpass',420,1.2,.5,noise()),sea:ch('lowpass',380,.4,.7,noise()),rain:ch('highpass',2600,.3,.5,noise()),eng:ch('lowpass',150,1,.28,e),e,thu:ch('lowpass',110,.5,0,noise()),hit:ch('lowpass',900,.4,0,noise()),boom:ch('lowpass',75,1.5,0,noise()),crack:ch('highpass',900,.3,0,noise())}}catch{}}
const burst=(n,g,d,w=0)=>{if(!au)return;const G=au[n].G.gain,q=au.c.currentTime+w;G.cancelScheduledValues(q);G.setValueAtTime(.0001,q);G.linearRampToValueAtTime(g,q+.03);G.exponentialRampToValueAtTime(.0001,q+d)};
let mN=0,mI=0;const env=(o,g,q,d)=>{const G=au.c.createGain();G.gain.setValueAtTime(g,q);G.gain.exponentialRampToValueAtTime(.0008,q+d);o.connect(G);G.connect(au.m);return G},tone=(ty,f,g,q,d,cut)=>{const o=au.c.createOscillator();o.type=ty;o.frequency.setValueAtTime(f,q);let n=o;if(cut){n=au.c.createBiquadFilter();n.frequency.value=cut;o.connect(n)}env(n,g,q,d);o.start(q);o.stop(q+d);return o};
const ding=g=>{if(au)[587,880,g?1175:0].forEach((f,i)=>f&&tone('triangle',f,.22,au.c.currentTime+i*.08,.5))};
function music(){if(!au||mute||!S.on)return;const c=au.c,hot=S.left<15,st=60/(hot?140:122)/4,E=clamp(abs(S.v)/30,0,1);if(mN<c.currentTime)mN=c.currentTime+.05;
 while(mN<c.currentTime+.18){const i=mI++%64,q=mN,b=[73.4,73.4,58.3,65.4][i>>4];
  if(i%4==0){const o=tone('sine',130,.55,q,.22);o.frequency.exponentialRampToValueAtTime(42,q+.12)}
  if(i%4!=0)tone('sawtooth',b*(i%8==6?2:1),.10+.07*E,q,st*1.1,260+700*E+(S.bo?700:0));
  if(E>.45&&i%2==0)tone('square',b*[4,6,4.8,8][i/2%4|0],.018+.02*E,q,.12,2400);
  if(hot&&i%8==0)tone('square',880,.07,q,.07);mN+=st}}
const horn=p=>{if(!au||mute)return;const q=au.c.currentTime,G=au.c.createGain();G.connect(au.m);G.gain.setValueAtTime(.0001,q);G.gain.linearRampToValueAtTime(.16,q+.12);G.gain.setValueAtTime(.16,q+1.3);G.gain.exponentialRampToValueAtTime(.0001,q+2);for(const f of[92,117,139]){const o=au.c.createOscillator(),F=au.c.createBiquadFilter();o.type='sawtooth';o.frequency.value=f*p;F.frequency.value=520;o.connect(F);F.connect(G);o.start(q);o.stop(q+2.1)}};
$('pz').onclick=()=>{pause(!paused);$('pz').blur()};$('pr').onclick=()=>pause(false);
// leave the run without finishing it: nothing from it is kept
const drop=()=>{pause(false);S.on=false;S.over=false;slow=0;shake=0;mT=0;$('msg').textContent='';$('hurt').style.opacity=0;reset({t:S.t});fClear=true;if(VN.ready)VN.c=null};
$('pa').onclick=()=>{drop();$('go').onclick()};
$('ph').onclick=()=>{drop();$('hud').classList.add('hide');$('menu').classList.remove('hide');$('menu').scrollTop=0;$('shr').classList.add('hide');showBest();lang();$('go').textContent=tr(S.vm?'Start the engine':'Cast off');$('go').focus({preventScroll:true})};
$('snd').onclick=()=>{mute=!mute;if(au)au.m.gain.value=mute?0:.5;$('snd').classList.toggle('off',mute);$('snd').setAttribute('aria-label',tr(mute?'Sound off':'Sound on'))};

/* ================= HUD ================= */
let mT=0;const say=(s,bad,d=2.5)=>{$('msg').textContent=tr(s);$('msg').className=bad?'bad':'';mT=d};
const hurt=(n,s)=>{if(S.fm){n*=.85;if(s)s='Easy, there are people on board'}S.dmg+=n*LV[lv].d*(1-.1*best.up.h);$('hurt').style.opacity=min(.9,.25+n*.05);if(s)say(s,1,1.5)};
const cc=$('comp'),cx=cc.getContext('2d');
function compass(){const w=cc.clientWidth,h=58,q=min(devicePixelRatio||1,2);if(cc.width!=(w*q|0)){cc.width=w*q;cc.height=h*q}cx.setTransform(q,0,0,q,0,0);cx.clearRect(0,0,w,h);
 const sc=w/(PI*.9),wr=a=>((a+PI)%(2*PI)+2*PI)%(2*PI)-PI;cx.textAlign='center';cx.shadowColor='#000a';cx.shadowBlur=4;
 for(let i=0;i<48;i++){const o=wr(i*PI/24-S.h)*sc;if(abs(o)>w/2)continue;cx.globalAlpha=1-(abs(o)/(w/2))**3;cx.fillStyle='#eef3ee';if(i%6==0){cx.font="700 19px 'Saira Condensed',sans-serif";cx.fillText((nn?['N','NA','A','SA','S','SV','V','NV']:['N','NE','E','SE','S','SW','W','NW'])[i/6],w/2+o,20)}else cx.fillRect(w/2+o-.75,i%3?12:8,1.5,i%3?6:10)}
 cx.globalAlpha=1;cx.fillRect(w/2-1,24,2,8);const px=a=>clamp(wr(a-S.h)*sc,-w/2+38,w/2-38),mark=(a,c,s)=>{s=tr(s);const o=px(a);cx.fillStyle=c;cx.beginPath();cx.moveTo(w/2+o,28);cx.lineTo(w/2+o-6,37);cx.lineTo(w/2+o+6,37);cx.fill();cx.font="600 15px 'Saira Condensed',sans-serif";cx.fillText(s,w/2+o,52)};
 const[b]=next(),B=b<0?null:atan2(POTS[b][0]-S.x,-(POTS[b][1]-S.z));if(B!=null)mark(B,'#ff8a66',S.vm?(VN.job=='quay'?'Quay':'Customer'):S.fm?'Quay':b==8?'Volda':'Buoy');if(S.fm)FE.marks(mark,px,B);else if(!S.vm)HL.marks(mark,px,B);}
const fmt=T=>`${T/60|0}:${String(T%60|0).padStart(2,'0')}`;
function hud(){{const n=S.fm||S.vm?S.cr:S.hold,N=S.vm?6:S.fm?8:10,p=$('pots');if(p.dataset.n!=n+'/'+N){p.dataset.n=n+'/'+N;p.innerHTML=Array.from({length:N},(_,i)=>`<i${i<n?' class="y"':''}></i>`).join('');p.setAttribute('aria-label',n+(nn?' av ':' of ')+N)}}const D=clamp(Math.round(S.dmg),0,100);$('hull').textContent=D+'%';const b=$('bar').firstChild;b.style.width=D+'%';b.style.background=D>60?'var(--red)':'var(--lamp)';$('time').textContent=fmt(max(0,Math.ceil(S.left)));$('time').style.color=S.left<15?'var(--red)':'';$('time').style.transform=S.left<15&&!calm?`scale(${1.12+.16*(S.left%1)})`:'';$('bb').style.setProperty('--f',S.boost*360+'deg');$('spd').textContent=S.vm?Math.round(abs(S.v)*2.237)+' mph':Math.round(abs(S.v)*1.94)+' kn';$('crt').classList.remove('hide');$('crt').lastChild.textContent=S.vm?S.cN:KRF(S.val)+' kr'}
const bk=()=>'v_'+lv;
const save=()=>{try{localStorage.nightHaul4=JSON.stringify({...best,lv})}catch{}};
const UP=[['e','Engine'],['h','Hull'],['b','Boost']],cost=l=>[400,800,1400,2200,3200][l];
function shop(){$('kr').textContent=best.kr.toLocaleString('en-GB')+' kr';$('up').innerHTML=UP.map(([k,n])=>{const l=best.up[k],m=l>4;return`<button data-u="${k}" ${m||best.kr<cost(l)?'disabled':''}><b>${tr(n)}</b><i>${'\u25CF'.repeat(l)+'\u25CB'.repeat(5-l)}</i><span>${m?tr('Full'):cost(l).toLocaleString('en-GB')+' kr'}</span></button>`}).join('')}
$('up').onclick=e=>{const k=e.target.closest('button')?.dataset.u;if(k&&best.up[k]<5&&best.kr>=cost(best.up[k])){best.kr-=cost(best.up[k]);best.up[k]++;save();shop()}};
$('md').onclick=e=>{const m=e.target.dataset?.m;if(m&&m!=gm){gm=m;best.gm=m;save();fClear=true;setVan(gm=='van');veve=false;mood();reset();VN.c=null;camP=null;S.over=false;$('go').disabled||($('go').textContent=tr(S.vm?'Start the engine':'Cast off'));$('shr').classList.add('hide');lang()}};
function showBest(){shop();for(const b of document.querySelectorAll('#md button'))b.setAttribute('aria-pressed',b.dataset.m==gm);$('dml').dataset.en=gm=='van'?'Truck damage':gm=='ferry'?'Seasick passengers':'Boat damage';$('dml').textContent=tr($('dml').dataset.en);{const e=$('crt').firstChild;e.dataset.en=gm=='van'?'Crates on board':gm=='ferry'?'Fares':'Haul';e.textContent=tr(e.dataset.en)}$('best').textContent=gm=='van'?(best[bk()]?`${nn?'Rekorden din':'Your best'}: ${best[bk()].toLocaleString('en-GB')} kr`:''):gm=='ferry'?FE?best['fe_'+lv]?`${nn?'Rekorden din':'Best night'}: ${KRF(best['fe_'+lv])} kr, ${tr(cmed(best['fe_'+lv]).toLowerCase())}`:`${tr('Gold')}: ${KRF(FMED[lv][0])} kr`:'':HL?best['h_'+lv]?`${nn?'Rekorden din':'Best haul'}: ${KRF(best['h_'+lv])} kr, ${tr(hmed(best['h_'+lv]).toLowerCase())}`:`${tr('Gold')}: ${KRF(HMED[lv][0])} kr`:'';for(const b of document.querySelectorAll('#lv button'))b.setAttribute('aria-pressed',b.dataset.l==lv);for(const f of FL){f.off=gm=='ferry'?f.n=='ferry'||(f.i<40?f.i>={steady:20,storm:32,savage:40}[lv]:f.i-40>={steady:5,storm:10,savage:14}[lv]):f.i>=Math.min(40,LV[lv].n);f.g.visible=!f.off}CT.forEach((c,i)=>c.off=i>=(gm=='ferry'?{steady:8,storm:16,savage:20}[lv]:LV[lv].c))}
$('lv').onclick=e=>{const l=e.target.dataset?.l;if(l){lv=l;if(S.vm){if(!S.over)reset()}else if(!S.over)S.left=LV[lv].t;save();showBest()}};showBest();WA[0]=LV[lv].amp;WA[1]=LV[lv].chop;setQ();
let FN2=0;
const end=(win,late)=>S.vm?endV(win,late):S.fm?FE.end(win,late):HL.end(win,late);
$('go').onclick=()=>{if(S.over)reset({t:freshT()});else if(gm=='ferry')reset({t:S.t});if(S.fm){const p=POTS[8];S.x=p[0]-14;S.z=p[1]+12;S.h=S.ch=atan2(POTS[9][0]-S.x,-(POTS[9][1]-S.z));S.left={steady:68,storm:60,savage:54}[lv];S.y=seaY(S.x,S.z,S.t);fClear=true}if(S.vm&&S.time>0)resetV();S.on=true;S.th=max(S.th,.45);yaw=pit=0;$('menu').classList.add('hide');$('hud').classList.remove('hide');sound();say(S.vm?(small?'Hold the up arrow to drive, down to brake or slide':'W to drive, S in a turn to slide. Follow the road arrows'):S.fm?'All aboard! Take them to Folkestad':small?'Hold the up arrow to speed up. Follow the red beam':'W to speed up, A and D to steer. Follow the red beam',0,5);$('go').blur()};

/* ================= simulation step ================= */
function step(dt){S.t+=dt;const t=S.t,L=LV[lv];{const a=min(1,dt*.8);const G=S.on&&!S.vm?(S.fm?FE:HL).grow():1;WA[0]+=(L.amp*G-WA[0])*a;WA[1]+=(L.chop*G-WA[1])*a;setQ()}
 if(S.vm)return stepV(dt,t);
 if(S.on){S.th=clamp(S.th+((key.u||0)-(key.d||0))*dt*1.5,-.3,1);S.ru+=(((key.r||0)-(key.l||0))-S.ru)*min(1,dt*4)}else{S.th=S.over?0:.3;S.ru=0}
 S.bo=S.on&&key.b&&S.boost>0?1:max(0,S.bo-dt*2);if(S.bo==1)S.boost=max(0,S.boost-dt*.36*(1-.12*best.up.b));
 const fi=S.on&&!S.fm,top=(S.fm?25:31*HL.top()*(1-.32*S.dmg/100))*(1+.05*best.up.e)*(1+(S.fm?.42:.62)*S.bo);S.v+=(S.th*top-S.v)*dt*(S.th*top<S.v?.58:.7+1.5*S.bo);S.h+=S.ru*dt*(S.fm?.72:1)*(.2+.62*clamp(abs(S.v)/8,0,1))*(S.v<-.3?-1:1)*(S.jump?.25:1);
 const f=S.f=[sin(S.h),-cos(S.h)],r=S.r=[cos(S.h),sin(S.h)],at=(a,b)=>seaY(S.x+f[0]*a+r[0]*b,S.z+f[1]*a+r[1]*b,t),B=at(6.4,0),A=at(-6.4,0),P=at(0,-2.6),Q=at(0,2.6),C=at(0,0);S.wl=C;
 const ty=(B+A+P+Q+C*2)/6+.12-(S.fm?0:HL.sink()),tp=Math.atan((B-A)/12.8),tr=Math.atan((P-Q)/5.2);S.v-=sin(S.pi)*dt*2;S.x+=(f[0]*S.v+sin(SWELL)*.35)*dt;S.z+=(f[1]*S.v+cos(SWELL)*.35)*dt;
 const up=S.y-ty;S.hit-=dt;
 if(up>.55){if(fi){if(!S.air)HL.lift();HL.air(dt)}S.vy-=12*dt;S.air+=dt;if(S.on&&S.air>.35)S.boost=min(1,S.boost+dt*.15);S.vp+=(-.16-S.pi)*dt*1.6}
 else{const hv=-S.vy,ok=fi&&S.air>0&&HL.land(S.air);if(S.air>.3&&hv>2.5){const pw=clamp(.45+S.air*.45+hv*.05,.6,1.6);impact(pw);if(S.on&&hv>8.5&&!ok){const h=min(5.0,1+(hv-8.5)*0.8);hurt(h,h>5?'Heavy landing! Ease off before the crest':'Hard landing')}}S.air=0;S.vy+=(-up*16-S.vy*4.6)*dt;S.vp+=((tp*.92-S.pi)*11-S.vp*3.2)*dt}
 S.vy=clamp(S.vy,-14,8.5);S.y+=S.vy*dt;S.pi+=S.vp*dt;S.vr+=((-tr*1.15*(up>.55?.2:1)+S.ru*S.v*.0095-S.ro)*7.5-S.vr*2.3)*dt;S.ro+=S.vr*dt;
 const bury=at(7.5,0)-(S.y+sin(S.pi)*7.5);
 if(up<.5&&bury>.35&&S.hit<0&&S.v>3){const pw=clamp(bury*.42+S.v*.026,.4,1.25);S.hit=1.0;if(pw>.85)impact(pw*.85);else{splash(90*pw|0,pw);burst('hit',.7*pw,.8)}if(S.on&&bury>1.9&&S.v>17)hurt(min(4,(bury-1)*1.1),'Big wave over the bow')}
 else if(up<.6&&S.v>3){if(random()<dt*S.v*2.8)splash(5,.3+S.v*.017);if(random()<dt*S.v*1.6)splash(3,.45+S.bo*.35,true)}
 if(S.on){S.time+=dt;S.cT-=dt;S.rT-=dt;
  if(S.rT<0&&!RG.on){RG.on=1;RG.f=S.z-330;S.rAir=0;say('Rogue wave from the north! Hit it bow first',1,3.2);burst('thu',3,5);horn(.7)}
  if(RG.on){RG.f+=21*dt;const w={steady:4.2,storm:6,savage:7.6}[lv];RG.a=RG.f<S.z+60?min(w,RG.a+dt*3):RG.a-dt*3;if(abs(RG.f-S.z)<70)S.rAir=max(S.rAir,S.air);if(RG.on==1&&RG.f>S.z+50){RG.on=2;if(S.rAir>.7){S.left+=4;S.boost=min(1,S.boost+.5);say('Cleared the rogue! +4 seconds and boost',0,2)}}if(RG.a<=0){RG.on=RG.a=0;RG.f=-9e6;S.rT=34}}
S.bump-=dt;S.horn-=dt;S.left-=dt;if((S.fm?FE:HL).step(dt,t))return;
  if(abs(S.ro)>.4&&abs(tr)>.28){S.dmg+=dt*(abs(S.ro)-.3)*11.0*L.d*(1-.1*best.up.h);if(mT<1)say('Side-on! Turn the bow into the waves',1,1.4)}
  const crash=(n,s)=>{if(S.bump<0){S.bump=1.4;hurt(n,s);impact(1);burst('crack',.8,.25);shake=1}};
  for(const o of FL){if(o.off)continue;o.nm-=dt;const dx=S.x-o.x,dz=S.z-o.z,far=hypot(dx,dz),big=o.L>20;if(big&&far<(S.fm?230:130)&&S.horn<=0){S.horn=9;horn(o.n=='ferry'?1.35:1)}if(far>o.L+22)continue;const F=o.f;let hitN=0,gap=99;
   for(const a of[-6,0,6]){const px=dx+f[0]*a,pz=dz+f[1]*a,l=px*F[0]+pz*F[1],q=-px*F[1]+pz*F[0],w=o.B+2.2-abs(q);if(abs(l)<o.L)gap=min(gap,-w);if(abs(l)<o.L+1.5&&w>0){hitN=1;const s=q<0?-1:1,k=min(w,1.2),me=big?1:.6;S.x-=F[1]*s*k*me;S.z+=F[0]*s*k*me;if(!big){o.ox-=-F[1]*s*k*.6;o.oz-=F[0]*s*k*.6}}}
   if(hitN){S.v*=1-min(1,dt*2.5);o.nm=5;crash((5+abs(S.v)*.55)*(big?1.25:1),big?'She won\u2019t stop for you':'Mind the paintwork')}
   else if(!S.fm&&gap<8&&abs(S.v)>13&&o.nm<0&&o.n!='rescue'){o.nm=5;S.near++;S.kr+=40*S.chain+40;S.chain=S.cT>0?min(5,S.chain+1):1;S.cT=9;S.top=max(S.top,S.chain);S.left+=1+S.chain;S.boost=min(1,S.boost+.17);if(!calm)slow=.14;say(S.chain>1?`Nesten! ${S.chain} in a row, +${1+S.chain} seconds`:'Nesten! Near miss, +2 seconds',0,1.6)}
   else if(!S.fm&&o.n=='rescue'&&S.dmg>2&&far<32){S.dmg=max(0,S.dmg-dt*13);if(mT<.4)say('Rescue crew patching you up',0,.6)}}
  for(const c of CT){if(c.off||c.sink>0)continue;const d=hypot(S.x+f[0]*4-c.x,S.z+f[1]*4-c.z);if(min(d,hypot(S.x-c.x,S.z-c.z))<5){c.sink=.01;c.vx=f[0]*S.v*.7;c.vz=f[1]*S.v*.7;S.v*=.65;crash(9,'Container! Watch the water ahead')}}
  if(FARM&&!S.fm){const F=FARM,R=F.R;F.nm-=dt;F.cd-=dt;farmAt(S.time);if(!F.said&&S.time>9&&mT<=0){F.said=1;say('Salmon farm adrift! Skim the ring, mind the net',0,3.4)}
   let gap=99,hitF=0;for(const a of[-6,0,6]){const px=S.x+f[0]*a-F.x,pz=S.z+f[1]*a-F.z,d=hypot(px,pz)||1,w=R+3-d;gap=min(gap,-w);if(w>0){S.x+=px/d*min(w,1.5);S.z+=pz/d*min(w,1.5);hitF=1}}
   if(hitF){F.sk=0;S.v*=1-min(1,dt*2.5);F.nm=5;crash(5+abs(S.v)*.5,'You hit the salmon farm')}
   const qx=S.x-f[0]*5-F.x,qz=S.z-f[1]*5-F.z,bk_=-(qx*F.dx+qz*F.dz),sd=abs(-qx*F.dz+qz*F.dx),inN=bk_>R-2&&bk_<R+25&&sd<7.5;
   if(inN&&F.snag<=0&&F.cd<0&&S.air<.2){F.snag=3.6;F.sk=0;F.nm=5;burst('crack',.5,.3);shake=.5;say('Net in the propeller! Boost to tear free',1,2.4)}
   if(F.snag>0){F.snag-=dt*(S.bo?2.6:1);S.v*=1-min(1,dt*1.7);if(random()<dt*30)splash(3,.4);if(F.snag<=0){F.cd=5;say('Free of the net',0,1.3)}}
   else if(gap<9&&F.nm<0){if(abs(S.v)>13)F.sk=1}
   else if(F.sk&&gap>=9){F.sk=0;F.nm=9;S.near++;S.kr+=120;S.left+=4;S.fishN++;S.boost=min(1,S.boost+.3);if(!calm)slow=.18;splash(60,.8);say('Skimmed the salmon farm! +4 seconds and boost',0,2)}
   for(const o of FL){if(o.off)continue;const px=o.x-F.x,pz=o.z-F.z,d=hypot(px,pz)||1,w=R+6+o.L*.8-d;if(w>0){const k=min(1,w*.2)*dt*16;o.ox+=px/d*k;o.oz+=pz/d*k}}
   for(const c of CT){const px=c.x-F.x,pz=c.z-F.z,d=hypot(px,pz)||1,w=R+4-d;if(w>0){c.x+=px/d*min(w,.2);c.z+=pz/d*min(w,.2)}}}
  for(const s of SH)if(!s.farm&&s.off<=0&&hypot(S.x-s.x,S.z-s.z)<17){s.off=30;S.left+=3;S.fishN++;S.boost=min(1,S.boost+.22);say('Salmon run! +3 seconds and boost',0,1.8)}
  {const dx=S.x-LH.x,dz=S.z-LH.z,d=hypot(dx,dz),m=LH.r+5;if(d<m){S.x=LH.x+dx/d*m;S.z=LH.z+dz/d*m;S.v*=1-min(1,dt*3);crash(7+abs(S.v)*.6,'Rocks! Steer clear of the light')}
   const h=p=>{let m=max(-1750-p[1],p[1]-1250,-1500-p[0]);for(const a of[-7,0,8]){const x=p[0]+f[0]*a,z=p[1]+f[1]*a;m=max(m,land(x,z)+(x>40&&z>-730&&z<-130?27:8))}return m},q=h([S.x,S.z]);if(q>0){const gx=h([S.x+6,S.z])-h([S.x-6,S.z]),gz=h([S.x,S.z+6])-h([S.x,S.z-6]),g=hypot(gx,gz)||1;S.x-=gx/g*min(q,3);S.z-=gz/g*min(q,3);S.v*=1-min(1,dt*2.5);{const a=atan2(-gx,gz),e=((a-S.h+PI)%(2*PI)+2*PI)%(2*PI)-PI;S.h+=clamp(e,-1,1)*dt*1.1}crash(4+abs(S.v)*.4,'Shallow water! Back out into the fjord')}}
  const[b,d]=next();if(S.fm){if(d<34){if(abs(S.v)<8){S.haul+=dt;say('Docking '+'\u25AE'.repeat(min(6,1+S.haul*4|0)).padEnd(6,'\u25AF'),0,.4);if(S.haul>1.4){FE.dock();if(!S.on)return}}else if(mT<.5)say('Slow down to dock',0,.6)}else S.haul=0}
  else if(b>=0&&b<8&&d<27){const grab=d<9.5&&abs(S.v)>=10;if(grab)S.haul=2;if(abs(S.v)<10||grab){S.haul+=dt;say('Collecting '+'\u25AE'.repeat(min(6,1+S.haul*4.5|0)).padEnd(6,'\u25AF'),0,.4);if(S.haul>1.2){S.dmg=max(0,S.dmg-5);S.haul=0;HL.grab(b,grab)}}else if(mT<.5)say('Hit it dead on, or slow down beside it',0,.6)}else{S.haul=0;if(b>=0&&b<8&&d<120&&S.v>14&&mT<=0)say('Line it up for a clean grab',0,1)}
  if(S.dmg>=100)end(false)}
 mT-=dt;if(mT<0&&$('msg').textContent)say('',0,0);
 for(const o of FL)if(!o.off)sail(o,t,dt);for(const s of SH)s.off-=dt;
 if(!S.fm&&S.dmg>50&&random()<dt*(S.dmg-40)*.5)emit(S.x-f[0]*1.5-r[0]*.55,S.y+7.2,S.z-f[1]*1.5-r[1]*.55,1.5+f[0]*S.v*.3,2.4,2+f[1]*S.v*.3,3,1.5+random(),2.4);
 const p=sp.p,v=sp.v;for(let i=0;i<NP;i++)if(sp.l[i]>0){sp.l[i]-=dt*sp.d[i];const k=sp.k[i*3],g=k==3?-.4:k==0?2.6:k==1?8.5:10.5,dr=k==0?1.7:k==3?.5:.45;v[i*3+1]-=g*dt;v[i*3]+=(-v[i*3]*dr+(k==0?2.2:.5))*dt;v[i*3+2]+=(-v[i*3+2]*dr+(k==0?4:1))*dt;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt}}

/* ================= evening or night ================= */
// sunset or night: the boats remember the last choice, the van always starts at night
let eve=best.eve!==false,veve=false;function mood(){eve=gm=='van'?veve:best.eve!==false;U.dy.value=eve?1:0;U.gd.value.set(...(eve?[-.903,0,.429]:[-.482,0,-.876]));hemi.intensity=eve?1.25:.55;hemi.color.set(eve?0xa9b4d8:0x8fb0c4);moon.intensity=eve?4.2:1.5;moon.color.set(eve?0xff9a55:0xc4d6e6);rim.intensity=eve?.35:1.1;R.toneMappingExposure=eve?.95:1.25;bakeEnv();$('dn').textContent=tr(eve?'Night':'Sunset')}
$('dn').onclick=()=>{if(gm=='van')veve=!veve;else{best.eve=!eve;save()}mood()};

/* ================= mirrored render for the water ================= */
const rCam=new T.PerspectiveCamera();rCam.matrixWorldAutoUpdate=false;let rRT=null;const mirR=new T.Matrix4().makeScale(1,-1,1),mirU=new T.Matrix4().makeScale(1,-1,1);
let lodN=0;function mirror(){if(!U.rk.value)return;const w=max(2,mainRT.width*(small?.35:.5)|0),h=max(2,mainRT.height*(small?.35:.5)|0);if(!rRT||rRT.width!=w||rRT.height!=h){rRT?.dispose();rRT=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter})}
 cam.updateMatrixWorld();rCam.matrixWorld.copy(cam.matrixWorld).premultiply(mirR).multiply(mirU);rCam.matrixWorldInverse.copy(rCam.matrixWorld).invert();rCam.projectionMatrix.copy(cam.projectionMatrix);rCam.projectionMatrix.elements[9]*=-1;rCam.projectionMatrixInverse.copy(rCam.projectionMatrix).invert();
 const hide=[...(S.vm?[VN.ar,VN.tk,VN.sh]:[]),sea,rain,spray,boat,bolt,pillar,...HL.beams,ctM,fish,...sheets.map(u=>u.m)],was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const near=FL.filter(o=>o.hi.visible&&!o.off);for(const o of near){o.hi.visible=false;o.lo.visible=true}U.cam.value.set(cam.position.x,-cam.position.y,cam.position.z);U.mir.value=1;const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;
 R.setRenderTarget(rRT);R.render(scene,rCam);R.setRenderTarget(null);R.shadowMap.autoUpdate=sh;hide.forEach((o,i)=>o.visible=was[i]);for(const o of near){o.hi.visible=true;o.lo.visible=false}U.cam.value.copy(cam.position);U.mir.value=0;U.rtx.value=rRT.texture;U.rvp.value.multiplyMatrices(rCam.projectionMatrix,rCam.matrixWorldInverse)}
let intro=calm?1:0;

/* ================= draw ================= */
let camP=null,mode=0,fx=0,fz=0;const v0=new V3(),look=new V3();
function draw(dt){const t=S.t;U.t.value=t;U.wa.value.set(...WA);{const vis={steady:300,storm:185,savage:125}[lv],bank=.5+.5*sin(t*.19)*sin(t*.071+1.3);const w=gm=='ferry'?max(1/(vis*FE.vis()*(1.45-.75*bank)),HL.fog()):gm=='fish'&&HL?HL.fog():0;fogK+=(w-fogK)*min(1,dt*.7);U.fg.value=fogK;scene.fog.density=.0008+fogK*.85;{const k=min(1,fogK*160);scene.fog.color.setRGB(mix(.034,.086,k),mix(.056,.119,k),mix(.07,.142,k))}const q=1-min(.85,fogK*110);if(!ptsM){ptsM=[];scene.traverse(o=>{if(o.isPoints&&o.material.isPointsMaterial)ptsM.push(o.material)})}for(const m of ptsM)m.opacity=q;
  for(const o of FL)if(!o.off)for(const c of o.g.children)if(c.isSprite)c.material.opacity=.7*(.12+.88*exp(-((hypot(o.x-cam.position.x,o.z-cam.position.z)*fogK*.62)**2)));if(S.on&&S.fm&&bank>.8&&!S.fogS){S.fogS=1;say('Fog bank rolling in. Watch for lights',0,2.6)}else if(bank<.4)S.fogS=0}moored.forEach((c,i)=>{c.position.y=seaY(c.position.x,c.position.z,t,4)*.7+.05;c.rotation.z=sin(t*1.1+i)*.05});U.rg.value.set(RG.f,RG.a,RG.w);for(const c of trawlerBits)c.visible=!S.fm;pf.visible=S.fm;DMG.value=clamp((S.dmg-15)/85,0,1);
 nf-=dt;if(nf<0&&camP){strike();nf=(lv=='savage'?3.5:5.5)+random()*7}bt+=dt;{const e=x=>x<0?0:exp(-x*15);const F=calm?.35*exp(-bt*2.5):e(bt)+.9*e(bt-.17)+.28*exp(-bt*2.6);U.flash.value=F<.004?0:F*.5;boltL.intensity=F*3.4;bU.I.value=calm?F*2:(e(bt*.55)+e((bt-.17)*.6));bolt.visible=bt<.75}
 boat.position.set(S.x,S.y,S.z);boat.rotation.order='YXZ';boat.rotation.set(S.pi,-S.h-S.tw,-S.ro);boat.updateMatrixWorld(true);const M=boat.matrixWorld;
 U.boatInv.value.copy(M).invert();U.lampA.value.set(0,7,2).applyMatrix4(M);U.lampB.value.set(0,8.5,-.5).applyMatrix4(M);U.beamP.value.set(0,5.9,-5).applyMatrix4(M);U.beamD.value.set(0,-.17,-1).normalize().transformDirection(M);if(S.vm)drawV(dt,t);sea.position.set(S.x,0,S.z);
 HL.draw(t);FE.draw(t);if(dt>0&&!calm)air(dt,t);const LI=[];buoys.forEach((b,i)=>{const[x,z]=POTS[i],on=!S.fm&&!S.vm&&!S.got.includes(i);b.visible=on;const y=seaY(x,z,t),k=(t*.7+i*.31)%1<.45?1:.22;b.position.set(x,y,z);b.rotation.set((seaY(x,z+1.5,t)-y)*.45,0,-(seaY(x+1.5,z,t)-y)*.45);const d=hypot(x-cam.position.x,z-cam.position.z);b.g.scale.setScalar(4+d*.045);b.g.material.opacity=k*clamp(1.25-d/1200,.3,1);b.l.material.emissiveIntensity=k*6;if(on)LI.push([d,x,y+2.75,z,k,1,.22,.12])});
 for(const o of FL)if(!o.off){const d=hypot(o.x-cam.position.x,o.z-cam.position.z);o.hi.visible=d<(o.L>20?130:62);o.lo.visible=!o.hi.visible;if(d<500)for(let j=0;j<(o.L>20?2:1);j++){v0.set(...o.li[j]).applyMatrix4(o.g.matrixWorld);LI.push([v0.distanceTo(cam.position),v0.x,v0.y,v0.z,o.pw,1,.7,.4])}}
 if(S.vm)for(const q of LAND.village.lamps){const d=hypot(q[0]-cam.position.x,q[2]-cam.position.z);if(d<110&&!q.off)LI.push([d,...q.H,q.k&&sin(t*31)*sin(t*7.3)>.35?.35:1,1,.62,.28])}lampC.visible=!!S.vm;
 LI.sort((a,b)=>a[0]-b[0]);for(let i=0;i<12;i++){const l=LI[i];if(l){U.li.value[i].set(l[1],l[2],l[3],l[4]);U.lc.value[i].set(l[5],l[6],l[7])}else U.li.value[i].w=0}
 {const a=t*.55;lampG.rotation.y=-a;U.lhD.value.set(sin(a),-cos(a));const x=cam.position.x-LH.x,z=cam.position.z-LH.z,d=hypot(x,z),al=abs(x*sin(a)-z*cos(a))/d;lg.scale.setScalar(12+d*.04+70*max(0,(al-.985)/.015))}
 CT.forEach((c,i)=>{if(c.sink>0)c.sink+=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.vx*=1-dt;c.vz*=1-dt;const y=seaY(c.x,c.z,t,6);O3.position.set(c.x,y-.1-max(0,c.sink-1.5)*.9+(c.sink>0?sin(min(c.sink,1)*PI)*1.6:0),c.z);O3.rotation.set((seaY(c.x,c.z+3,t,6)-y)*-.25+.1+c.sink*.5,c.r+t*.03,.16*sin(t*.8+i)+c.sink*.3);O3.scale.setScalar(c.off||c.sink>7?.0001:1);O3.updateMatrix();ctM.setMatrixAt(i,O3.matrix)});ctM.instanceMatrix.needsUpdate=true;
 farmDraw(t);for(const s of SH)if(s.farm){s.off=S.fm||S.vm?9:0;s.x=FARM.x+s.u;s.z=FARM.z+s.v}for(let i=0;i<FN;i++){const s=SH[i/11|0],h=(i*7919%97)/97,T0=2.1+h*1.2,q=((t+h*9)%T0)/1.05,cy=Math.floor((t+h*9)/T0),rA=(cy*2.39+i)%6.28,rr=3+((cy*31+i*17)%11),dir=(i*1.7+cy)%6.28,x0=s.x+cos(rA)*rr,z0=s.z+sin(rA)*rr;if(q<1&&s.off<=0){const x=x0+sin(dir)*(q-.5)*5,z=z0+cos(dir)*(q-.5)*5,H=1.7+h*1.3,y=seaY(x,z,t,5)-.5+4*H*q*(1-q);O3.position.set(x,y,z);O3.rotation.set(-Math.atan((1-2*q)*4*H/5)*-1,dir+PI,sin(t*14+i)*.25);O3.scale.setScalar(1.15);const near=hypot(x-S.x,z-S.z)<90;if(near&&(q<.06||q>.94)&&dt>0)for(let k=0;k<2;k++)emit(x,y+.5,z,(random()-.5)*3,2.5+random()*2,(random()-.5)*3,k?1:2,k?.4:.07,.7)}else O3.scale.setScalar(.0001);O3.updateMatrix();fish.setMatrixAt(i,O3.matrix)}fish.instanceMatrix.needsUpdate=true;
 for(const u of sheets)if(u.m.visible){u.age.value+=dt;if(u.age.value>1.4)u.m.visible=false}
 if(fClear){for(const q of[fA,fB]){R.setRenderTarget(q);R.setClearColor(0,1);R.clear()}fClear=false;fx=S.x;fz=S.z}
 for(const v of FU.im.value){v.z+=dt;if(v.wx!=null){v.x=v.wx-S.x;v.y=v.wz-S.z}}
 {const nr=FL.filter(o=>!o.off).sort((a,b)=>hypot(a.x-S.x,a.z-S.z)-hypot(b.x-S.x,b.z-S.z));for(let i=0;i<NW;i++){const o=nr[i];if(o){FU.ob.value[i].set(o.x-S.x,o.z-S.z,o.f[0],o.f[1]);FU.oz.value[i].set(o.L,o.B,clamp(o.v/8,.3,1.1))}else FU.oz.value[i].z=0}}
 FU.p.value=fA.texture;FU.sh.value.set((S.x-fx)/FS,(S.z-fz)/FS);FU.b.value.set(0,0,S.f[0],S.f[1]);FU.o.value.set(S.x,S.z);FU.s.value=S.vm||S.air>.15?0:clamp(abs(S.v)/9,0,1.2);FU.dt.value=dt;R.setRenderTarget(fB);R.render(fScene,fCam);R.setRenderTarget(null);[fA,fB]=[fB,fA];fx=S.x;fz=S.z;U.foam.value=fA.texture;U.foamC.value.set(S.x,S.z);
 idle+=dt;if(S.on&&idle>3.5&&!drag){yaw*=1-min(1,dt*1.2);pit*=1-min(1,dt*1.2)}
 const tall=scrH>innerWidth;mode+=((S.on?1:0)-mode)*min(1,dt*1.4);const s0=clamp(S.v/30,0,1)*mode,a0=2.45+(calm?0:sin(t*.06)*.25),ang=(S.ch+=(S.h-S.ch)*min(1,dt*3.2))+mix(a0,.24,mode)+yaw,D=mix(tall?25:20,tall?26:21,mode)-s0*2.5+(S.fm?7:0),H=mix(7.6,tall?9.4:9,mode)+(S.fm?2.5:0)+pit*17;
 const X=S.x-sin(ang)*D,Z=S.z+cos(ang)*D,Y=(()=>{let y=max(S.y*.6+H,seaY(X,Z,t)+3);for(const k of[.25,.45,.65]){const q=seaY(mix(X,S.x,k),mix(Z,S.z,k),t)+1.1;y=max(y,(q-(S.y+4)*k)/(1-k))}return min(y,S.y+24)})();if(!camP)camP=new V3(X,Y,Z);camP.x=X;camP.z=Z;camP.y+=(Y-camP.y)*min(1,dt*3.2);cam.position.copy(camP);
 shake=max(0,shake-dt*1.9);if(!calm&&shake>0){const k=shake*shake*.55;cam.position.x+=sin(t*61)*k;cam.position.y+=sin(t*73+1)*k}
 look.set(S.x+S.f[0]*mode*5,S.y*.62+mix(tall?.8:3.2,tall?4.4:5.3,mode),S.z+S.f[1]*mode*5);if(intro<1){if(S.on||S.over)intro=min(1,intro+dt*.9);else intro=min(1,intro+dt/11);const k=1-sst(0,1,intro),K=k*k*(3-2*k);cam.position.lerp(v0.set(-330,215,330).lerp(new V3(-120,85,90),1-k),K);look.lerp(v0.set(640,150,-330),K);U.cam.value.copy(cam.position)}
 if(S.vm){vanCam(dt,t,tall);U.cam.value.copy(cam.position)}cam.up.set(sin(S.ro*-.10*mode),1,0);cam.lookAt(look);{const w=innerWidth,h=scrH,k=1-mode,fv=(tall?62:47)+s0*15+S.bo*15;cam.fov+=(fv-cam.fov)*min(1,dt*3);if(k>.004)cam.setViewOffset(w,h,tall?0:-w*.2*k,tall?h*.1*k:0,w,h);else if(cam.view)cam.clearViewOffset();cam.updateProjectionMatrix()}
 U.cam.value.copy(cam.position);for(const a of Object.values(pg.attributes))a.needsUpdate=true;$('hurt').style.opacity=max(0,$('hurt').style.opacity-dt*1.3);
 if(au){au.e.frequency.value=S.vm?38+abs(S.v)%9*5+abs(S.v)*1.6+S.bo*12:26+abs(S.v)*1.5+S.bo*14+(S.air>.2?16:0);au.wind.F.frequency.value=380+180*sin(t*.31)+S.v*9;au.wind.G.gain.value=.4+.25*sin(t*.23)+S.v*.008}
 wetL=max(0,wetL-dt*.38);if(!(lodN++%25))lod();mirror();cU.wet.value=max(wetL,S.on?(S.vm?.14:lv=='savage'?.34:lv=='storm'?.22:.10):0);cU.sp.value=calm?0:S.bo*.6+max(0,s0-.7)*.5;post();markers();music();if(S.on){hud();compass();S.vm?mapV():map()}}

/* ================= bloom, wet lens, speed blur, grade ================= */
let mainRT,BL=[];const qs=new T.Scene(),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const Q=(f,un,x)=>new T.ShaderMaterial({uniforms:un,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false,...x});
const dU={a:{value:null},e:{value:new T.Vector2()},f:{value:0}},dM=Q(`uniform sampler2D a;uniform vec2 e;uniform float f;vec3 g(vec2 o){vec3 c=min(max(texture2D(a,u+o*e).rgb,0.),vec3(16.));if(f>.5){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-.8)/max(m,1e-3);c/=1.+m*.1;}return c;}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1))+g(vec2(0)))*.2,1.);}`,dU);
const uU={a:{value:null},e:{value:new T.Vector2()}},uM=Q(`uniform sampler2D a;uniform vec2 e;vec3 g(float x,float y){return texture2D(a,u+vec2(x,y)*e).rgb;}void main(){gl_FragColor=vec4((g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.)+2.*(g(-1.,0.)+g(1.,0.)+g(0.,1.)+g(0.,-1.))+4.*g(0.,0.))/16.,1.);}`,uU,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});
const cU={a:{value:null},b:{value:null},t:U.t,wet:{value:0},sp:{value:0},as:{value:1}},cM=Q(`uniform sampler2D a,b;uniform float t,wet,sp,as;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
// lens drops: beads that dry up and are replaced, and a few that run; kept to the edges so the way ahead stays clear
 vec3 bead(vec2 q,float n,float k){vec2 g=q*n,i=floor(g),f=fract(g)-.5;float r=h(i),T=t*.16+r*7.,s=h(i+floor(T)*1.37),a=fract(T);f-=(vec2(h(i+3.+s),h(i+7.+s))-.5)*.45;float R1=(.10+.20*h(i+11.+s))*(1.-a*.6),d=length(f*vec2(1.,.80+.3*s))*(1.+.22*sin(atan(f.y,f.x)*(2.+floor(s*9.)*.5)+r*6.));return step(s,k)*smoothstep(0.,.04,a)*vec3(f/R1,1.)*smoothstep(R1,R1*.6,d);}
 vec3 run(vec2 q,float k){vec2 g=q*vec2(9.,2.6);float c=floor(g.x),r=h(vec2(c,3.));g.y+=t*(.10+.35*r*r)+r*9.;vec2 i=vec2(c,floor(g.y)),f=fract(g)-.5;float s=h(i+.7);f.x-=(s-.5)*.5+sin(g.y*5.+r*6.)*.06;vec2 m=vec2(f.x,(f.y+.28)*3.4);float d=length(m),on=step(s,k);
  vec3 o=on*vec3(m/.15,1.)*smoothstep(.15,.12,d);float tr=on*smoothstep(.05,.02,abs(f.x))*step(-.28,f.y)*smoothstep(.45,-.2,f.y);return o+vec3(f.x*5.,0.,.3)*tr*(1.-o.z);}
 void main(){vec2 q=u*vec2(as,1.);vec3 w=vec3(0.);if(wet>.01){float ed=smoothstep(.26,.62,length((u-vec2(.5,.45))*vec2(1.,.8)))+max(0.,wet-.35);w=bead(q,11.,wet*.12*ed);if(w.z<.1)w=bead(q*1.7+4.,16.,wet*.26*ed);if(w.z<.1)w=run(q,wet*.55*ed);}
 vec2 p=clamp(u-w.xy*.055*w.z,.002,.998);vec3 c=texture2D(a,p).rgb;if(w.z>.05)c=mix(c,(texture2D(a,p+vec2(.004,.006)).rgb+texture2D(b,p).rgb*.5+c)*.42,.6*w.z)*(1.-.16*smoothstep(.6,1.,length(w.xy))*w.z)+vec3(.5)*smoothstep(.45,.15,length(w.xy-vec2(-.4,.45)))*w.z*.10*(1.+dot(c,vec3(.3)));
 if(sp>.01){vec2 d=(p-vec2(.5,.52));float k=dot(d,d)*sp*.16;for(int i=1;i<6;i++)c+=texture2D(a,p-d*k*float(i)).rgb;c/=6.;}
 c+=texture2D(b,p).rgb*.17;float l=dot(c,vec3(.2,.7,.1));c=mix(vec3(l),c,1.13);c=mix(c*vec3(.88,1.,1.12),c*vec3(1.05,1.,.94),smoothstep(.02,.6,l));c*=1.-.42*smoothstep(.25,.95,length((u-.5)*vec2(1.05,1.)));
 gl_FragColor=vec4(max(c,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.02;}`,cU);
function pass(m,rt){qm.material=m;R.setRenderTarget(rt);R.render(qs,fCam)}
function post(){R.setRenderTarget(mainRT);R.render(scene,cam);R.autoClear=false;let p=mainRT;BL.forEach((b,i)=>{dU.a.value=p.texture;dU.e.value.set(1/p.width,1/p.height);dU.f.value=i?0:1;pass(dM,b);p=b});for(let i=BL.length-1;i>0;i--){uU.a.value=BL[i].texture;uU.e.value.set(1/BL[i].width,1/BL[i].height);pass(uM,BL[i-1])}cU.a.value=mainRT.texture;cU.b.value=BL[0].texture;pass(cM,null);R.autoClear=true}
let aa=4;let sW=0,sH=0;function size(){const w=innerWidth,h=scrH=realH();sW=innerWidth;sH=innerHeight;$('c').style.height=h+'px';R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cU.as.value=w/h;cam.updateProjectionMatrix();PU.h.value=h*dpr;mainRT?.dispose();BL.forEach(b=>b.dispose());let W=w*dpr|0,H=h*dpr|0;const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};mainRT=new T.WebGLRenderTarget(W,H,{...o,samples:aa});BL=[];for(let i=0;i<6;i++){W=max(2,W>>1);H=max(2,H>>1);BL.push(new T.WebGLRenderTarget(W,H,{...o,depthBuffer:false}))}}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));for(const e of['gesturestart','dblclick'])addEventListener(e,q=>q.preventDefault(),{passive:false});setInterval(()=>{if(innerWidth!=sW||innerHeight!=sH)size()},400);size();
let last=0,acc=0,fr=0,was=0,keep=0;
function loop(n){if(window.__stop)return;requestAnimationFrame(loop);const d=(n-last)/1000;last=n;if(document.hidden||d<=0||paused)return;let dt=min(d,.05);if(slow>0){slow-=dt;dt*=.35}for(let k=0,m=dt>.02?3:2;k<m;k++)step(dt/m);draw(dt);
 if(d<.2){acc+=d;if(++fr==40){const a=acc/40;if(!keep){if(was&&a>was.a*.88){dpr=was.d;aa=4;U.rk.value=1;keep=1;size()}else if(a>.022&&dpr>1){was={a,d:dpr};dpr=max(1,dpr*.8);if(dpr<=1.05)U.rk.value=0;size()}else was=0}fr=acc=0}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.on)pause(true);if(au&&!paused)document.hidden?au.c.suspend():au.c.resume()});

/* ================= fishing: one more haul, wave tricks, Kåre and surprise events ================= */
// HL is declared in g2.js; reset() and step() call into it only in the fishing mode
const HMED={steady:[2200,1100],storm:[2000,1100],savage:[2300,1200]},hmed=v=>v>=HMED[lv][0]?'Gold':v>=HMED[lv][1]?'Silver':'Bronze',KRF=v=>Math.round(v).toLocaleString('en-GB');
HL=(()=>{const Q=POTS[8],CAP=10,wr=a=>((a+PI)%(2*PI)+2*PI)%(2*PI)-PI,dq=(x,z)=>hypot(x-Q[0],z-Q[1]);
 const farmD=(x,z)=>{if(!FARM)return 99;const u=clamp((x-FARM.x0)*FARM.dx+(z-FARM.z0)*FARM.dz,0,300);return hypot(x-FARM.x0-FARM.dx*u,z-FARM.z0-FARM.dz*u)};
 const open=(x,z)=>land(x,z)<-42&&hypot(x-LH.x,z-LH.z)>75;
 const spots=[];for(let x=-680;x<=330;x+=32)for(let z=-1040;z<=140;z+=32)if(open(x,z)&&farmD(x,z)>36&&dq(x,z)>170&&dq(x,z)<1150)spots.push([x,z]);
 const live=()=>POTS.slice(0,8).filter((p,i)=>!S.got.includes(i));
 const pick=(lo,hi,ox,oz)=>{let b=spots[0],m=-1;for(let k=0;k<60;k++){const s=spots[random()*spots.length|0],d=hypot(s[0]-ox,s[1]-oz);if(d<lo||d>hi)continue;let n=1e9;for(const p of live())n=min(n,hypot(p[0]-s[0],p[1]-s[1]));if(n>m){m=n;b=s}if(n>150)break}return b};
 const base=i=>50+.28*dq(...POTS[i]),val=i=>Math.round(base(i)*(1+.1*S.hold)*(S.white>0?2:1)/10)*10;
 // beams: amber for the quay, green for whatever has just turned up
 const beam=c=>{const m=pillar.material.clone();m.uniforms=pillar.material.uniforms;m.fragmentShader=m.fragmentShader.replace('mix(vec3(1.,.2,.08),vec3(3.6,.25,.12),dy)',c);const o=new T.Mesh(pillar.geometry,m);o.visible=false;scene.add(o);return o},bQ=beam('mix(vec3(.9,.55,.12),vec3(2.4,1.3,.2),dy)'),bE=beam('mix(vec3(.15,.9,.4),vec3(.2,2.4,.8),dy)');
 const raft=new T.Group();{const a=mk(new T.TorusGeometry(1.5,.42,12,28).rotateX(PI/2),0xd8480f),b=mk(new T.ConeGeometry(1.5,1.5,6,1,true),0xe06a18);b.position.y=.95;b.material.side=T.DoubleSide;const c=mk(new T.CylinderGeometry(1.4,1.4,.12,20),0x20262a);raft.add(a,b,c);raft.l=glow([0,2.2,0],9,0xff3a20,1,raft);scene.add(raft)}
 const gold=buoys[0].clone();{const m=new T.MeshStandardMaterial({color:0xffb21a,roughness:.2,metalness:.6,emissive:0x7a4300});gold.traverse(o=>{if(o.isMesh)o.material=m});gold.children.filter(o=>o.isSprite).forEach(o=>gold.remove(o));glow([0,2.8,0],11,0xffc040,.9,gold);gold.scale.setScalar(1.35);scene.add(gold)}
 // Kåre: a black trawler after the same fish
 const K={g:new T.Group(),L:V.red.L,B:V.red.B};{const o={...V.red.o,hull:[.012,.012,.015],accent:[.55,.02,.015],trim:[.25,.02,.015]},m=mat({env:1.3,veh:1,...o});K.g.rotation.order='YXZ';K.g.add(model(geo(FLEET[V.red.d],pal(o)),m),new T.Mesh(geo(FLEET.karename,pal(o)),m));for(const l of V.red.li)glow(l,3.2,0xff5a30,.9,K.g);scene.add(K.g)}
 const tg=document.createElement('div');tg.style.cssText='position:absolute;left:0;top:0;font-size:16px;font-weight:700;color:#fff;background:#0c0d10d9;border-bottom:3px solid #e03a2a;border-radius:4px;padding:0 8px;white-space:nowrap;display:none';tg.setAttribute('aria-hidden','true');$('hud').append(tg);
 // shared by Kåre and the rival ferry: pick a heading, ride the waves, push apart on contact
 const nav=(K,g)=>{const a0=atan2(g[0]-K.x,-(g[1]-K.z));let bc=1e9;for(let a=-1.8;a<=1.81;a+=.3){const h=a0+a;let c=abs(a)+abs(wr(h-K.h))*.25;for(let s=.7;s<4;s+=.8){const x=K.x+sin(h)*K.v*s-0,z=K.z-cos(h)*K.v*s;if(land(x,z)>-20)c+=6/s;if(hypot(x-LH.x,z-LH.z)<42)c+=6/s;if(FARM&&!S.fm&&hypot(x-FARM.x,z-FARM.z)<27)c+=6/s;for(const f of FL){if(f.off)continue;const X=x-f.x-f.f[0]*f.v*s,Z=z-f.z-f.f[1]*f.v*s;if(abs(X)<44&&abs(Z)<44&&abs(X*f.f[0]+Z*f.f[1])<f.L+8&&abs(-X*f.f[1]+Z*f.f[0])<f.B+7)c+=4/s}}if(c<bc){bc=c;K.go=h}}};
 const ride=(K,dt,t,dy)=>{const f=K.f,s=(a,b)=>seaY(K.x+f[0]*a-f[1]*b,K.z+f[1]*a+f[0]*b,t,5),b=s(K.L*.75,0),a=s(-K.L*.75,0),p=s(0,-K.B),r=s(0,K.B),k=min(1,dt*3.4),y=(a+b+p+r)/4+dy;K.y+=(y-K.y)*k;K.pi+=(Math.atan((b-a)/(1.5*K.L))*.9-K.pi)*k;K.ro+=(-Math.atan((p-r)/(2*K.B))*.75-K.ro)*k};
 const touch=K=>{const f=K.f;let w=0,sx=0,sz=0;for(const a of[-6,0,6]){const px=S.x+S.f[0]*a-K.x,pz=S.z+S.f[1]*a-K.z,l=px*f[0]+pz*f[1],q=-px*f[1]+pz*f[0],k=K.B+2.1-abs(q);if(abs(l)<K.L+1&&k>w){w=k;const s=q<0?-1:1;sx=-f[1]*s;sz=f[0]*s}};if(w>0){const k=min(w,1.2);S.x+=sx*k*.5;S.z+=sz*k*.5;K.x-=sx*k*.5;K.z-=sz*k*.5}return w>0};
 const SPD={steady:15.5,storm:18,savage:21};
 function kStep(dt,t){K.on=S.time>10;if(!K.on)return;K.cd-=dt;K.mad-=dt;const dx=S.x-K.x,dz=S.z-K.z,D=hypot(dx,dz);
  if((K.th-=dt)<0){K.th=.3;let g;if(K.mad>0&&S.hold)g=[S.x+S.f[0]*S.v*.6,S.z+S.f[1]*S.v*.6];else{if(K.mad<-16&&S.hold>=3&&D<140&&K.hold<4){K.mad=7;if(mT<=0)say('Kåre is coming for your fish! Outrun him or ram him',1,2.2);horn(.8)}
     if(K.hold>=4)g=POTS[9];else{let m=1e9;K.b=-1;POTS.forEach((p,i)=>{if(i>7||S.got.includes(i))return;const d=hypot(p[0]-K.x,p[1]-K.z);if(d<m){m=d;K.b=i;g=p}})}}
   nav(K,g||POTS[9]);
   if(K.b>=0&&K.mad<=0&&K.hold<4){const p=POTS[K.b],d=hypot(p[0]-K.x,p[1]-K.z);if(d<11){const v=val(K.b);K.hold++;K.val+=v;take(K.b);if(D<420)say(`Kåre got there first! ${KRF(v)} kr gone`,1,1.8)}}
   if(K.hold>=4&&hypot(POTS[9][0]-K.x,POTS[9][1]-K.z)<45){K.hold=K.val=0}}
  const e=wr(K.go-K.h);K.h+=clamp(e,-1,1)*dt*.95;K.v+=(SPD[lv]*(K.mad>0?1.18:1)*(1-.3*min(1,abs(e)))-K.v)*dt*.9;const f=K.f=[sin(K.h),-cos(K.h)];K.x+=f[0]*K.v*dt;K.z+=f[1]*K.v*dt;
  if(D<K.L+9){if(touch(K)){if(K.cd<0){K.cd=3.5;const n=D||1,pv=-(S.f[0]*dx+S.f[1]*dz)/n*S.v,kv=(f[0]*dx+f[1]*dz)/n*K.v;shake=1;burst('crack',.8,.25);impact(.9);
     if(pv>=kv){S.v*=.6;K.v*=.3;K.mad=-4;K.cd=5;if(K.hold&&S.hold<CAP){const v=Math.round(K.val/K.hold/10)*10;K.hold--;K.val-=v;S.hold++;S.val+=v;ding(1);hurt(2);say(`You rammed Kåre and took his catch! +${KRF(v)} kr`,0,2.2)}else{hurt(3);say('Kåre shakes his fist at you',0,1.6)}}
     else{K.mad=-2;hurt(5);if(S.hold){const v=Math.round(S.val/S.hold);S.hold--;S.val-=v;if(!S.hold)S.val=0;splash(80,.8);say(`Kåre rammed you! ${KRF(v)} kr of fish overboard`,1,2.4)}else say('Kåre rammed you!',1,1.6)}}}}
  ride(K,dt,t,V.red.dy)}
 function take(i){S.got.push(i);S.re.push([i,9])}
 function grab(i,clean){const v=Math.round(val(i)*(clean?1.25:1)/10)*10,s=Math.max(3,Math.round((LV[lv].p+(clean?3:0))*(1-.07*S.hold)));take(i);S.hold++;S.val+=v;S.left=S.late?0:S.left+s;ding(clean);S.boost=min(1,S.boost+(clean?.34:.2));if(clean){S.grabs=(S.grabs||0)+1;if(!calm)slow=.2;splash(120,1)}
  say(S.hold>=CAP?'Hold full! Run for Volda':S.late?`Fish aboard, ${KRF(v)} kr`:clean?`Clean grab! ${KRF(v)} kr of fish, +${s} seconds`:`Fish aboard, ${KRF(v)} kr, +${s} seconds`,0,2.2)}
 // surprise events, one at a time and never the same twice running
 function event(){const L=['raft','gold','white'].filter(k=>k!=S.le),k=S.le=L[random()*L.length|0];if(k=='white'){S.white=15;say('Whiteout! Fish is worth double until it clears',1,3);return}
  for(let i=0;i<40;i++){const a=S.h+(random()-.5)*2.4,d=150+random()*110,x=S.x+sin(a)*d,z=S.z-cos(a)*d;if(!open(x,z)||farmD(x,z)<30)continue;S.e={k,x,z,t:k=='raft'?24:20};say(k=='raft'?'Mayday! Reach the life raft in 24 seconds':'Golden buoy! It sinks in 20 seconds',0,3);horn(1.6);return}}
 function eStep(dt){if(S.white>0&&(S.white-=dt)<=0)say('The snow is clearing',0,1.4);const e=S.e;if(!e){if(S.white<=0&&(S.ev-=dt)<0){S.ev=24+random()*12;event()}return}
  e.t-=dt;const d=hypot(e.x-S.x,e.z-S.z);if(e.t<=0){say(e.k=='raft'?'Another crew picked them up':'The golden buoy has sunk',0,1.6);S.e=null;return}
  if(e.k=='raft'){if(d<19){if(abs(S.v)<15){S.kr+=400;S.dmg=max(0,S.dmg-15);if(!S.late)S.left+=6;S.saved++;ding(1);horn(1.35);S.e=null;say('Crew saved! +400 kr, and they patched your boat',0,2.4)}else if(mT<.5)say('Ease off to pick them up',0,.6)}}
  else if(d<11){if(S.hold>=CAP)return;const v=Math.round(480*(1+.1*S.hold)/10)*10;S.hold++;S.val+=v;ding(1);splash(160,1.1);if(!calm)slow=.25;S.boost=1;S.e=null;say(`Golden catch! ${KRF(v)} kr and full boost`,0,2.4)}}
 return{nav,ride,touch,wr,next(){if(S.hold>=CAP)return[8,dq(S.x,S.z)];let b=-1,d=1e9;POTS.forEach((p,i)=>{if(i<8&&!S.got.includes(i)){const e=hypot(p[0]-S.x,p[1]-S.z);if(e<d){d=e;b=i}}});return b<0?[8,dq(S.x,S.z)]:[b,d]},
  val,grab,K,spots,CAP,fog:()=>S.white>0?1/95:0,top:()=>1-.027*S.hold,sink:()=>.045*S.hold,grow:()=>1+.022*S.hold+(S.late?.22:0),
  reset(){Object.assign(S,{hold:0,val:0,late:0,re:[],e:null,ev:26,white:0,le:'',saved:0,tw:0,jump:0,tc:0,tcT:0,spins:0,dock:0});S.got=[0,1,2,3,4,5,6,7];const R=[[90,190],[150,280],[200,420],[250,700],[250,700],[300,1200],[300,1200],[300,1200]];R.forEach(([a,b],i)=>{POTS[i]=pick(a,b,0,0).slice();S.got.splice(S.got.indexOf(i),1)});
   const s=pick(260,460,0,0);Object.assign(K,{x:s[0],z:s[1],h:random()*6,v:8,hold:0,val:0,cd:0,mad:-8,th:0,go:0,b:-1,y:0,pi:0,ro:0,f:[0,-1],on:false})},
  // a boosted crest throws the boat clear; steer in the air to spin
  lift(){S.jump=S.bo>=1&&S.vy>.4?1:0;if(S.jump)S.vy=min(8.5,S.vy+3)},
  air(dt){if(!S.jump)return;const q=(key.r||0)-(key.l||0);if(q&&S.air>.12)S.tw+=q*dt*9.5;else{const d=Math.round(S.tw/(2*PI))*2*PI-S.tw;S.tw+=clamp(d,-dt*6,dt*6)}},
  land(air){if(!S.on)return false;const n=abs(Math.round(S.tw/(2*PI))),off=abs(S.tw)-n*2*PI,j=S.jump;S.jump=0;S.tw=wr(S.tw);if(n&&abs(off)<1.1){S.tc=S.tcT>0?min(5,S.tc+1):1;S.tcT=11;const k=Math.round((n*140+air*50)*S.tc/10)*10;S.spins+=n;S.kr+=k;if(!S.late)S.left+=2*n;S.boost=min(1,S.boost+.3*n);ding(1);splash(140,1);say((n>1?'Double spin!':'Full spin!')+(S.tc>1?` ${S.tc} in a row,`:'')+` +${KRF(k)} kr`,0,1.9);return true}
   if(abs(off)>1.1){S.tc=0;hurt(3,'Landed sideways! Let go to straighten up');return true}if(j&&air>.8){const k=Math.round(air*5)*10;S.kr+=k;S.boost=min(1,S.boost+.1);if(mT<.5)say(`Big air! +${k} kr`,0,1.2);return true}return false},
  step(dt,t){S.tcT-=dt;if(S.air<=0)S.tw*=1-min(1,dt*7);for(const r of S.re)r[1]-=dt;while(S.re.length&&S.re[0][1]<=0){const i=S.re.shift()[0];POTS[i]=pick(200,900,S.x,S.z).slice();S.got.splice(S.got.indexOf(i),1)}
   if(S.left<=0){if(!S.hold){end(false,1);return true}S.left=0;if(!S.late){say('The storm is on you! Run for Volda',1,3.5);burst('thu',3,5);horn(.7)}S.late+=dt;S.dmg+=dt*(.55+.03*S.late)*LV[lv].d}
   kStep(dt,t);eStep(dt);
   if(S.hold){const d=dq(S.x,S.z);if(d<38){if(abs(S.v)<9){S.dock+=dt;say('Landing '+'\u25AE'.repeat(min(6,1+S.dock*5|0)).padEnd(6,'\u25AF'),0,.4);if(S.dock>1.1){horn(1.35);end(true);return true}}else if(mT<.5)say('Slow down to land your haul',0,.6)}else S.dock=0;if(S.hold==1&&!S.tip1&&mT<=0){S.tip1=1;say('Boost off a wave crest, then steer in the air to spin',0,3.4)}if(S.hold==3&&!S.tip&&mT<=0){S.tip=1;say('Land it at the amber beam in Volda, or risk one more',0,3.4)}}return false},
  marks(mark,px,B){const L=B==null?[]:[px(B)],add=(x,z,c,s)=>{const a=atan2(x-S.x,-(z-S.z)),o=px(a),k=L.every(q=>abs(q-o)>52);L.push(o);mark(a,c,k?s:'')};if(S.e)add(S.e.x,S.e.z,'#7df0a8',S.e.k=='raft'?'Mayday':'Gold');if(S.hold&&S.hold<CAP)add(Q[0],Q[1],'#ffd28a','Volda');if(S.dmg>45&&!resc.off)add(resc.x,resc.z,'#ffae6a','Repair');add(S.x-sin(SWELL)*99,S.z-cos(SWELL)*99,'#a9d5d2','Waves')},
  map(dot){if(S.hold)dot(Q[0],Q[1],'#ffd28a',3);if(K.on)dot(K.x,K.z,'#ff2a2a',2.6);if(S.e)dot(S.e.x,S.e.z,'#7df0a8',3)},
  tag(w,h){const e=tg,q=S.on&&(S.fm?FE.tag():S.vm?KV.tag():K.on&&{x:K.x,y:K.y+11,z:K.z,s:'Kåre'+(K.hold?` \u00B7 ${KRF(K.val)} kr`:'')});let on=false;if(q){pv.set(q.x,q.y,q.z).project(cam);on=pv.z<1&&abs(pv.x)<.95&&hypot(q.x-S.x,q.z-S.z)<(S.vm?170:420);if(on){e.textContent=q.s;e.style.transform=`translate(${clamp((pv.x*.5+.5)*w,64,w-64)}px,${max(w<600?376:h*.31,(-pv.y*.5+.5)*h)}px) translate(-50%,-100%)`}}e.style.display=on?'':'none'},
  beams:[bQ,bE],
  draw(t){const f=!S.fm&&!S.vm,b=(m,x,z)=>{const d=hypot(x-S.x,z-S.z);m.position.set(x,0,z);m.scale.set(1+d*.004,1,1+d*.004)};bQ.visible=f&&S.on&&S.hold>0&&S.hold<CAP;if(bQ.visible)b(bQ,Q[0],Q[1]);const e=!S.vm&&S.on&&S.e;bE.visible=!!e;raft.visible=!!e&&e.k=='raft';gold.visible=!!e&&e.k=='gold';if(e){b(bE,e.x,e.z);const o=e.k=='raft'?raft:gold,y=seaY(e.x,e.z,t);o.position.set(e.x,y+.15-(e.k=='gold'&&e.t<3?(3-e.t)*.8:0),e.z);o.rotation.set((seaY(e.x,e.z+1.5,t)-y)*.5,t*.3,-(seaY(e.x+1.5,e.z,t)-y)*.5);raft.l.material.opacity=(t*1.6)%1<.5?1:.2}
   K.g.visible=f&&!!K.on;if(K.g.visible){K.g.position.set(K.x,K.y,K.z);K.g.rotation.set(K.pi,-K.h,-K.ro)}},
  end(win,late){const md=hmed(S.val),v=S.val,n=S.hold,D=clamp(Math.round(S.dmg),0,99),sp=S.spins;if(win){S.kr+=v;if(!(best['h_'+lv]>=v)){best['h_'+lv]=v;S.rec=1}}S.kr=Math.round(S.kr*{steady:1,storm:1.5,savage:2}[lv]*.8);best.kr+=S.kr;save();showBest();S.on=false;S.over=true;$('hud').classList.add('hide');$('menu').classList.remove('hide');$('menu').scrollTop=0;
   $('ttl').textContent=win?(nn?tr(md)+'! Skål!':md+' haul. Sk\u00E5l!'):late?(nn?'Stormen vann':'The storm won'):(nn?'Ho går ned':'She\u2019s going down');
   $('txt').textContent=nn?(win?`Du landa ${n} fangst${n==1?'':'ar'} verd ${KRF(v)} kr med ${D} % skade${sp?` og ${sp} heile rundar i lufta`:''}.${S.rec?' Ny rekord på dette nivået!':''}`:late?'Tida gjekk ut med tomt lasterom.':`Båten gjekk ned med ${KRF(v)} kr i fisk om bord. Neste gong: snu heim litt før.`):(win?`You landed ${n} catch${n==1?'':'es'} worth ${KRF(v)} kr with ${D}% damage${sp?` and ${sp} full spin${sp==1?'':'s'}`:''}.${S.rec?' That\u2019s your best haul on this level.':''}${md=='Gold'?'':` ${md=='Silver'?'Gold':'Silver'} is ${KRF(HMED[lv][md=='Silver'?0:1])} kr.`}`:late?'Time ran out with an empty hold. Go for the nearest buoy first.':`She went down with ${KRF(v)} kr of fish aboard. ${v>HMED[lv][1]?'One buoy too many.':'Take the big waves bow first, and head home sooner.'}`);
   $('txt').textContent+=(nn?` Du tente ${KRF(S.kr)} kr.`:` You earned ${KRF(S.kr)} kr.`);$('go').textContent=tr('Go again');$('shr').classList.toggle('hide',!win);$('shr').textContent=tr('Copy result');$('shr').onclick=()=>navigator.clipboard?.writeText(nn?`Nattfangst i Volda: ${KRF(v)} kr i fisk landa. Slå den!`:`Night Haul, ${lv}: ${KRF(v)} kr of fish landed in one trip. Beat that.`).then(()=>$('shr').textContent=tr('Copied'),()=>$('shr').textContent=tr('Could not copy'));for(const k in key)key[k]=0}}})();
Object.assign(NN,{'Haul':'Fangst','Mayday':'Naud','Gold':'Gull','Volda':'Volda','Kåre is coming for your fish! Outrun him or ram him':'Kåre er ute etter fisken din! Stikk av eller renn på han','Kåre shakes his fist at you':'Kåre knyter neven mot deg','Kåre rammed you!':'Kåre rente på deg!','Hold full! Run for Volda':'Fullt lasterom! Kom deg til Volda','Whiteout! Fish is worth double until it clears':'Snøkav! Fisken er verd det dobbelte til det klarnar','Mayday! Reach the life raft in 24 seconds':'Mayday! Nå redningsflåten innan 24 sekund','Golden buoy! It sinks in 20 seconds':'Gullbøye! Ho søkk om 20 sekund','The snow is clearing':'Det klarnar','Another crew picked them up':'Eit anna mannskap plukka dei opp','The golden buoy has sunk':'Gullbøya har sokke','Crew saved! +400 kr, and they patched your boat':'Mannskapet er berga! +400 kr, og dei lappa båten','Ease off to pick them up':'Slakk av for å ta dei om bord','Landed sideways! Let go to straighten up':'Landa på skeive! Slepp for å rette opp','The storm is on you! Run for Volda':'Stormen er her! Kom deg til Volda','Slow down to land your haul':'Slakk av for å lande fangsten','Boost off a wave crest, then steer in the air to spin':'Bruk turbo på bølgjetoppen, og styr i lufta for å snurre','Land it at the amber beam in Volda, or risk one more':'Land fangsten ved den gule strålen i Volda, eller ta sjansen på ein til'});
NRX.push([/^Kåre got there first! (.+) gone/,'Kåre kom først! $1 tapt'],[/^You rammed Kåre and took his catch!/,'Du rente på Kåre og tok fangsten hans!'],[/^Kåre rammed you! (.+) of fish overboard/,'Kåre rente på deg! $1 i fisk over bord'],[/^Clean grab! (.+) of fish, \+(\d+) seconds/,'Reint grep! $1 i fisk, +$2 sekund'],[/^Fish aboard, (.+), \+(\d+) seconds/,'Fisk om bord, $1, +$2 sekund'],[/^Fish aboard, /,'Fisk om bord, '],[/^Golden catch! (.+) and full boost/,'Gullfangst! $1 og full turbo'],[/^Double spin!/,'Dobbel runde!'],[/^Full spin!/,'Heil runde!'],[/(\d) in a row,/,'$1 på rad,'],[/^Big air!/,'Høgt hopp!'],[/^Landing /,'Landar ']);
if(gm=='fish')HL.reset();showBest();


/* ================= fish van: driving in Volda ================= */
const VN={ready:false,g:new T.Group(),tg:[0,0],tgY:0};VN.g.visible=false;scene.add(VN.g);POTS[10]=VN.tg;
const VX0=100,VZ0=-730,VW=251,VH=301,LV2={steady:{f:2.1,cars:8,grip:1.25,d:.7},storm:{f:1.8,cars:12,grip:1,d:1},savage:{f:1.62,cars:16,grip:.8,d:1.3}};
const qTop=(u,z)=>u<3.4?2.17:mix(2.18,max(2.2,ground(quayX(z)+10,z)+.12),min(1,(u-3.4)/6.6));
function gv(x,z){ // height under a wheel; -9 is open water
 const u=x-quayX(z);if(z>-732&&z<-128&&u<10){if(u<-.2)return z>-492&&z<-470&&u>-15?2.17:-9;return qTop(u,z)}
 const i=(x-VX0)/2,j=(z-VZ0)/2;if(i<0||j<0||i>=VW-1||j>=VH-1)return ground(x,z);const a=i|0,b=j|0,p=i-a,q=j-b,k=b*VW+a,Y=VN.Y;return mix(mix(Y[k],Y[k+1],p),mix(Y[k+VW],Y[k+VW+1],p),q)}
const dmAt=(x,z)=>{const i=Math.round((x-VX0)/2),j=Math.round((z-VZ0)/2);return i<0||j<0||i>=VW||j>=VH?99:VN.D[j*VW+i]};
function vanInit(){if(VN.ready)return;VN.ready=true;const vil=LAND.village;
 const rs=L=>{const o=[];let c=0;for(let i=0;i<L.length-1;i++){const[a,b]=L[i],[x,z]=L[i+1],d=hypot(x-a,z-b);while(c<d){o.push([mix(a,x,c/d),mix(b,z,c/d)]);c+=3}c-=d}o.push([...L[L.length-1]]);return o};
 const R=vil.roads.map(rs),nM=vil.nmain,av=(L,n)=>L.map((_,i)=>{let s=0,k=0;for(let j=-n;j<=n;j++){const p=L[i+j];if(p){s+=ground(p[0],p[1]);k++}}return s/k});
 const H=R.map((L,i)=>av(L,i<nM?6:3));
 for(let i=nM;i<R.length;i++){const L=R[i],h=H[i],n=L.length-1,near=p=>{const u=p[0]-quayX(p[1]);if(u<12)return qTop(u,p[1]);let d=1e9,y=0;for(let r=0;r<nM;r++)R[r].forEach((q,k)=>{const e=hypot(q[0]-p[0],q[1]-p[1]);if(e<d){d=e;y=H[r][k]}});return y},a=near(L[0])-h[0],b=near(L[n])-h[n];for(let k=0;k<=n;k++)h[k]+=mix(a,b,k/n)}
 const N=VW*VH,Y=VN.Y=new Float32Array(N),D=VN.D=new Float32Array(N).fill(99),S1=new Float64Array(N),W1=new Float64Array(N);
 R.forEach((L,r)=>L.forEach(([x,z],k)=>{const a=(x-VX0)/2,b=(z-VZ0)/2;for(let j=max(0,Math.ceil(b-7));j<=min(VH-1,b+7);j++)for(let i=max(0,Math.ceil(a-7));i<=min(VW-1,a+7);i++){const d=hypot(i-a,j-b)*2,w=1/(d*d+.6)**3,q=j*VW+i;S1[q]+=w*H[r][k];W1[q]+=w;if(d<D[q])D[q]=d}}));
 const ramps=VN.ramps=[[0,.2],[0,.58],[0,.86],[1,.38],[2,.62]].map(([r,f])=>{const L=R[r],i=L.length*f|0,a=L[i-1],b=L[i+1],l=hypot(b[0]-a[0],b[1]-a[1]);return[...L[i],(b[0]-a[0])/l,(b[1]-a[1])/l]});
 for(let j=0;j<VH;j++)for(let i=0;i<VW;i++){const q=j*VW+i,x=VX0+i*2,z=VZ0+j*2,d=D[q],g=ground(x,z);let y=d<12?mix(g,S1[q]/W1[q],sst(11.5,4.9,d))+.62*sst(4.2,5.8,d)*sst(9.5,6.5,d):g;
  for(const[a,b,c,e]of ramps){const al=(x-a)*c+(z-b)*e,ac=abs((x-a)*-e+(z-b)*c);if(abs(al)<6.5&&ac<3.4)y+=1.45*(1-abs(al)/6.5)*min(1,3.4-ac)}
  const u=x-quayX(z);if(u<15&&z>-732&&z<-128)y=mix(y,qTop(min(u,10),z),sst(15,10,u));Y[q]=y}
 // distance to the middle of the road, once a metre, for wheel tracks, slush and snowbanks
 {const w=500,h=600,B=new Uint8Array(w*h).fill(255);R.forEach(L=>{for(let k=1;k<L.length;k++){const[a,b]=L[k-1],[c,d]=L[k],X=c-a,Z=d-b,l=X*X+Z*Z||1;for(let j=max(0,min(b,d)-VZ0-12|0);j<min(h,max(b,d)-VZ0+12);j++)for(let i=max(0,min(a,c)-VX0-12|0);i<min(w,max(a,c)-VX0+12);i++){const x=VX0+i+.5-a,z=VZ0+j+.5-b,u=clamp((x*X+z*Z)/l,0,1),q=min(255,hypot(x-X*u,z-Z*u)/12*255);if(q<B[j*w+i])B[j*w+i]=q}}});const t=new T.DataTexture(B,w,h,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.rds.value=t}
 {const P=new Float32Array(N*3),ix=[];for(let j=0;j<VH;j++)for(let i=0;i<VW;i++){const q=j*VW+i,x=VX0+i*2,z=VZ0+j*2,u=x-quayX(z);P.set([x,u<1.4?-5:u<10.6?Y[q]-.5:Y[q],z],q*3);if(i<VW-1&&j<VH-1)ix.push(q,q+VW,q+1,q+1,q+VW,q+VW+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();VN.town=new T.Mesh(g,patchMat);VN.town.frustumCulled=false;scene.add(VN.town)}
 // things to bump into
 VN.box=COL.map(c=>({...c,r:hypot(max(-c.a,c.b),max(-c.c,c.d)),cs:cos(c.h),sn:sin(c.h)}));VN.box.push((x=>({x,z:-472.7,h:0,cs:1,sn:0,t:'c',a:-3,b:3,c:-2.1,d:2.1,r:4}))(quayX(-481)+1));VN.tr=[];{const t=new Int16Array(bytes(LAND.trees).buffer);for(let i=0;i<t.length;i+=5){const x=t[i]/10,z=t[i+2]/10;if(x>VX0&&x<600&&z>VZ0&&z<-130&&dmAt(x,z)<17&&dmAt(x,z)>4.5)VN.tr.push([x,z,.55])}}{const c=vil.church;VN.tr.push([c[0]-27,c[2]+19,3.2])}
 // route graph
 const G=VN.n=[];const add=(L,r)=>{let p=-1;L.forEach((q,i)=>{if(i%2&&i<L.length-1)return;const k=G.length;G.push({x:q[0],z:q[1],r,e:[]});if(p>=0){const d=hypot(G[p].x-q[0],G[p].z-q[1]);G[p].e.push([k,d]);G[k].e.push([p,d])}p=k})};R.forEach(add);{const q=[];for(let z=-716;z<=-146;z+=3)q.push([quayX(z)+6.7,z]);add(q,99)}
 for(let i=0;i<G.length;i++)for(let j=0;j<i;j++)if(G[i].r!=G[j].r){const d=hypot(G[i].x-G[j].x,G[i].z-G[j].z);if(d<7.5){G[i].e.push([j,d]);G[j].e.push([i,d])}}
 VN.R=R;VN.H=H;VN.main=[0,1,2].filter(i=>i<nM);
 const base=VN.route(nearN(quayX(-452)+6.7,-452));VN.cust=VN.box.filter(b=>b.t!=2&&b.t!='c').map(b=>{let k=-1,d=1e9;G.forEach((n,i)=>{const e=hypot(n.x-b.x,n.z-b.z);if(e<d&&base[i]<1e8){d=e;k=i}});return{n:k,d,x:b.x,z:b.z}}).filter(c=>c.d<19);
 // signs: a town centre needs somewhere to buy a bun
 {const nm=[['HØGSKULEN I VOLDA','the college','høgskulen','#1c4a7c'],['VOLDA SJUKEHUS','the hospital','sjukehuset','#174f86'],['HOTELL','the hotel','hotellet','#5a1a18'],['BAKERI','the bakery','bakeriet','#7a3a10'],['KAFÉ','the café','kafeen','#23452f'],['APOTEK','the chemist','apoteket','#0f5a34'],['BOKHANDEL','the bookshop','bokhandelen','#3a2456'],['KINO','the cinema','kinoen','#6a1020'],['STUDENTHUS','the student house','studenthuset','#1e1e22'],['BLOMAR','the florist','blomsterbutikken','#3f6b2a'],['PIZZERIA','the pizzeria','pizzeriaen','#7a1a12'],['FRISØR','the hairdresser','frisøren','#20343c']],
  L=VN.cust.map(c=>({c,b:VN.box.find(b=>b.x==c.x&&b.z==c.z)})).filter(o=>o.b.z>-640&&o.b.z<-230).sort((p,q)=>(q.b.t==3)-(p.b.t==3)||abs(p.b.z+430)-abs(q.b.z+430));VN.signs=[];
  nm.forEach((n,i)=>{const o=L[i];if(!o)return;const{c,b}=o,N=VN.n[c.n],dx=N.x-b.x,dz=N.z-b.z,u=b.cs*dx-b.sn*dz,v=b.sn*dx+b.cs*dz,sx=abs(u)/(b.b-b.a)>abs(v)/(b.d-b.c),lx=sx?(u>0?b.b+.3:b.a-.3):(b.a+b.b)/2,lz=sx?(b.c+b.d)/2:(v>0?b.d+.3:b.c-.3),x=b.x+b.cs*lx+b.sn*lz,z=b.z-b.sn*lx+b.cs*lz,big=n[0].length>12;c.en=n[1];c.nn=n[2];
   const cv=document.createElement('canvas');cv.width=1024;cv.height=160;const k=cv.getContext('2d');k.fillStyle=n[3];k.fillRect(0,0,1024,160);k.fillStyle='#fff6e2';k.font="700 112px 'Saira Condensed',Arial,sans-serif";k.textAlign='center';k.fillText(n[0],512,120,960);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
   const dk=new T.MeshBasicMaterial({color:0x15181a}),lt=new T.MeshBasicMaterial({map:t});lt.color.setScalar(1.3);const m=new T.Mesh(new T.BoxGeometry(big?7.4:5,big?1.16:.86,.16),[dk,dk,dk,dk,lt,dk]);m.position.set(x,gv(x,z)+(b.t==3?4.1:3.5),z);m.rotation.y=b.h+(sx?(u>0?PI/2:-PI/2):(v>0?0:PI));scene.add(m);VN.signs.push(m)})}
 // truck
 const tm=mat({wl:-9,rust:.18,env:1.6,veh:2}),tg=model(geo(FLEET.truck,pal({accent:[.75,.10,.02],trim:[.03,.13,.24]})),tm);VN.g.add(tg);
 const wg=geo(FLEET.wheel,pal({}));VN.w=[[-.9,.39,-1.72],[.9,.39,-1.72],[-.9,.39,1.62],[.9,.39,1.62]].map(p=>{const m=new T.Mesh(wg,tm);m.position.set(...p);m.rotation.order='YXZ';VN.g.add(m);return m});
 {const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#fff';x.font="800 74px 'Saira Condensed',Arial,sans-serif";x.textAlign='center';x.fillText('VOLDA FISK',256,74);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;for(const s of[1,-1]){const m=new T.Mesh(new T.PlaneGeometry(2.1,.4),new T.MeshBasicMaterial({map:t,transparent:true,color:0xb0b4b4}));m.position.set(s*1.052,1.1,1.5);m.rotation.y=s*PI/2;VN.g.add(m)}}
 const cg=geo(FLEET.crate,pal({accent:[.8,.16,.02]})),cm=mat({wl:-9,rust:0,veh:1});VN.slot=[[-.68,.86,.72],[0,.86,.72],[.68,.86,.72],[-.68,.86,1.68],[0,.86,1.68],[.68,.86,1.68],[-.34,1.21,.75],[.36,1.21,.78]];VN.cr=VN.slot.map(p=>{const m=new T.Mesh(cg,cm);m.position.set(...p);VN.g.add(m);return m});VN.fly=Array.from({length:10},()=>{const m=new T.Mesh(cg,cm);m.visible=false;scene.add(m);return{m,on:0}});
 const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'#000c');g.addColorStop(.6,'#0007');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const shade=(w,l)=>{const m=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-PI/2;const g=new T.Group();g.rotation.order='YXZ';g.add(m);scene.add(g);return g};VN.shade=shade;VN.sh=shade(3.1,7);
 VN.tail=[-.86,.86].map(x=>glow([x,.8,2.95],1.1,0xff2010,.7,VN.g));for(const x of[-.74,.74])glow([x,.88,-2.85],1.5,0xffe6b0,.8,VN.g);
 // traffic
 const cc4=[[.42,.05,.03],[.05,.10,.22],[.55,.56,.55],[.03,.035,.04],[.12,.2,.16]],wg2=geo(FLEET.wheel2,pal({})),vm=mat({wl:-9,rust:.12,env:1.6,veh:2}),cgs=cc4.map((c,i)=>['','_lo'].map(l=>geo(FLEET[(i%2?'car2':'car1')+l],pal({accent:c})))),wg3=geo(FLEET.wheel2_lo,pal({}));
 VN.cars=Array.from({length:16},(_,i)=>{const g=new T.Group();g.rotation.order='YXZ';const hi=[model(cgs[i%5][0],vm)],lo=[model(cgs[i%5][1],vm)];for(const[x,z]of[[-.8,-1.35],[.8,-1.35],[-.8,1.32],[.8,1.32]]){for(const[q,L]of[[wg2,hi],[wg3,lo]]){const w=new T.Mesh(q,vm);w.scale.set(.9,.88,.88);w.position.set(x,.34,z);L.push(w)}}g.add(...hi,...lo);for(const x of[-.62,.62]){glow([x,.75,-2.2],1.5,0xffe6b0,.8,g);glow([x,.8,2.25],.9,0xff2010,.6,g)}scene.add(g);return{g,hi,lo,sh:shade(2.7,5.6),i}});
 // elk and snowmen
 {const g=VN.elk=new T.Group(),m=mat({wl:-9,rust:0,env:.6}),p=pal({});p[8]=[.035,.022,.016];p[2]=[.13,.105,.08];g.add(new T.Mesh(geo(FLEET.elk,p),m));const l=geo(FLEET.elkleg,p);VN.leg=[[-.2,1.45,-.6],[.2,1.45,-.6],[-.2,1.45,.65],[.2,1.45,.65]].map(q=>{const k=new T.Mesh(l,m);k.position.set(...q);g.add(k);return k});g.visible=false;scene.add(g);VN.elkS=shade(2,3.6)}
 {const g=geo(FLEET.snowman,pal({accent:[.7,.12,.02]})),m=mat({wl:-9,rust:0});VN.sn=Array.from({length:14},()=>{const o=new T.Mesh(g,m);scene.add(o);return{m:o,x:0,z:0,on:1}})}
 // direction arrows on the road, tyre marks
 {const s=new T.Shape();s.moveTo(0,1.1);s.lineTo(1.25,-.25);s.lineTo(1.25,-1);s.lineTo(0,.3);s.lineTo(-1.25,-1);s.lineTo(-1.25,-.25);const g=new T.ShapeGeometry(s);g.rotateX(-PI/2);VN.ar=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:new T.Color(1.9,.55,.22),transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),9);VN.ar.frustumCulled=false;scene.add(VN.ar)}
 {const n=VN.TN=900,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*12),3));const ix=[];for(let i=0;i<n;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);g.setIndex(ix);VN.tk=new T.Mesh(g,new T.MeshBasicMaterial({color:0x0b0d10,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));VN.tk.frustumCulled=false;VN.ti=0;VN.tl=[];scene.add(VN.tk)}
 VN.objs=[VN.g,VN.town,VN.sh,VN.elkS,VN.ar,VN.tk,...VN.cars.flatMap(c=>[c.g,c.sh]),...VN.sn.map(s=>s.m)];KV.init();
 // every lamp leans over the street that is actually driven
 LAND.village.lamps.forEach((l,i)=>{let b,d=1e9;for(const n of VN.n){const e=hypot(n.x-l[0],n.z-l[2]);if(e<d){d=e;b=n}}l.h=atan2(b.x-l[0],-(b.z-l[2]));l.H=[l[0]+sin(l.h)*2.04,l.H[1],l[2]-cos(l.h)*2.04];lampP.geometry.attributes.position.setXYZ(i,...l.H);lampSet(i,0)})}
const nearN=(x,z)=>{let k=0,d=1e9;VN.n.forEach((n,i)=>{const e=hypot(n.x-x,n.z-z);if(e<d){d=e;k=i}});return k};
VN.route=k=>{const n=VN.n.length,D=new Float32Array(n).fill(1e9),dn=new Uint8Array(n);D[k]=0;for(;;){let b=-1,m=1e8;for(let i=0;i<n;i++)if(!dn[i]&&D[i]<m){m=D[i];b=i}if(b<0)break;dn[b]=1;for(const[j,w]of VN.n[b].e)if(m+w<D[j])D[j]=m+w}return D};
// swap the scene between boat and truck
function setVan(on){if(on)vanInit();if(!VN.ready)return;U.van.value=on?1:0;for(const o of VN.objs)o.visible=on;boat.visible=!on;const p=on?VN.g:boat;p.add(fl,fl.target,fore,fore.target);
 if(on){fl.position.set(0,1.1,-2.9);fl.target.position.set(0,.55,-14);fl.distance=46;fl.angle=.62;fl.intensity=420;fore.position.set(0,2.6,.3);fore.target.position.set(0,.4,2.4);fore.intensity=14}
 else{fl.position.set(0,6.9,-.1);fl.target.position.set(0,.6,4.6);fl.distance=26;fl.angle=.95;fl.intensity=150;fore.position.set(0,6.2,-5);fore.target.position.set(0,2.4,-9);fore.intensity=60;for(const f of VN.fly)f.m.visible=false;VN.elk.visible=false}}
function target(first,st){const from=nearN(S.x,S.z);if(S.cN<1){VN.job='quay';VN.tn=nearN(quayX(-452)+6.7,-452);VN.tg[0]=quayX(-452)+6.7;VN.tg[1]=-452}
 else{const D=VN.route(from);let L=VN.cust.filter(c=>!S.done.includes(c.x)&&D[c.n]>110&&D[c.n]<330);if(!L.length)L=VN.cust.filter(c=>D[c.n]>60&&D[c.n]<1e8);const c=L[random()*L.length|0];S.done.push(c.x);VN.sd=0;VN.cu=c;VN.job='c';VN.tn=c.n;const n=VN.n[c.n],d=hypot(c.x-n.x,c.z-n.z)||1;VN.tg[0]=n.x+(c.x-n.x)/d*2;VN.tg[1]=n.z+(c.z-n.z)/d*2}
 VN.tgY=gv(VN.tg[0],VN.tg[1]);VN.rd=VN.route(VN.tn);const leg=VN.rd[from];S.par+=leg/15+3;const add=Math.round((leg/15*LV2[lv].f+(first?22:5))*(st?.65:1));S.left+=add;S.leg=0;KV.order(leg);return add}
function resetV(){vanInit();S.cN=8;S.done=[];S.par=0;S.left=0;S.vx=S.vz=0;S.sp=0;S.dr=0;S.drT=9;S.wet=0;S.elk=16+random()*8;S.lost=0;S.sm=0;S.x=quayX(-452)+6.7;S.z=-452;S.y=gv(S.x,S.z);VN.ty=S.y;S.pi=S.ro=0;VN.tl=[];VN.tk.geometry.attributes.position.array.fill(0);VN.tk.geometry.attributes.position.needsUpdate=true;KV.reset();
 target(1);{let k=nearN(S.x,S.z),b=k;for(const[j]of VN.n[k].e)if(VN.rd[j]<VN.rd[b])b=j;S.h=S.ch=atan2(VN.n[b].x-S.x,-(VN.n[b].z-S.z))}
 for(const f of VN.fly){f.on=0;f.m.visible=false}VN.elk.visible=false;VN.ek=null;
 VN.cars.forEach((c,i)=>{const r=VN.main[i%VN.main.length],L=VN.R[r];Object.assign(c,{r,s:random()*(L.length-2)+.5,dir:i%2?1:-1,v:7,sv:6.5+random()*3,hit:0,vx:0,vz:0,w:0,nm:0,hk:0,off:i>=LV2[lv].cars});const p=lane(c);c.x=p[0];c.z=p[1];c.h=p[2];c.y=gv(c.x,c.z)});
 VN.sn.forEach((s,i)=>{for(let g=0;g<30;g++){const L=VN.R[random()*VN.R.length|0],k=1+random()*(L.length-2)|0,q=random()<.5?-1:1,a=L[k-1],b=L[k+1],l=hypot(b[0]-a[0],b[1]-a[1])||1;s.x=L[k][0]-(b[1]-a[1])/l*q*5.6;s.z=L[k][1]+(b[0]-a[0])/l*q*5.6;if(dmAt(s.x,s.z)>3.6&&hypot(s.x-S.x,s.z-S.z)>25&&!inBox(s.x,s.z,1))break}s.on=1;s.m.position.set(s.x,gv(s.x,s.z)-.05,s.z);s.m.rotation.y=random()*6.3;s.m.scale.setScalar(.9+random()*.25);s.m.visible=true});
 if(VN.kn)for(const i of VN.kn)lampSet(i,0);VN.kn=[]}
const lane=c=>{const L=VN.R[c.r],i=clamp(c.s|0,0,L.length-2),k=c.s-i,a=L[i],b=L[i+1],l=hypot(b[0]-a[0],b[1]-a[1])||1,fx=(b[0]-a[0])/l*c.dir,fz=(b[1]-a[1])/l*c.dir;return[mix(a[0],b[0],k)-fz*1.75,mix(a[1],b[1],k)+fx*1.75,atan2(fx,-fz)]};
const inBox=(x,z,p)=>{for(const b of VN.box){const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>(b.r+p)**2)continue;const u=b.cs*dx-b.sn*dz,v=b.sn*dx+b.cs*dz;if(u>b.a-p&&u<b.b+p&&v>b.c-p&&v<b.d+p)return b}return null};
const lampSet=(i,d)=>{const l=LAND.village.lamps[i],m=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(new V3(0,1,0),-l.h),p=lampP.geometry.attributes.position;l.off=!!d;if(d)q.premultiply(new T.Quaternion().setFromAxisAngle(new V3(-cos(d),0,-sin(d)),1.5));
 lampM.setMatrixAt(i,m.compose(new V3(l[0],l.y+(d?.12:0),l[2]),q,new V3(1,1,1)));lampM.instanceMatrix.needsUpdate=true;lampC.setMatrixAt(i,m.makeTranslation(l.H[0],d?-60:l.H[1],l.H[2]));lampC.instanceMatrix.needsUpdate=true;p.setY(i,d?-60:l.H[1]);p.needsUpdate=true};
const wrA=a=>((a+PI)%(2*PI)+2*PI)%(2*PI)-PI;
function spill(n=1,s){let k=0;while(n-->0&&S.cN>0){S.cN--;S.lost++;k++;const o=VN.fly.find(q=>!q.on)||VN.fly[0],r=S.r||[1,0];o.on=1;o.k=0;o.t=0;o.x=S.x-S.f[0]*1.6;o.z=S.z-S.f[1]*1.6;o.y=S.y+1.5;o.vx=S.vx*.75+(random()-.5)*4;o.vz=S.vz*.75+(random()-.5)*4;o.vy=4+random()*3;o.a=random()*6;o.w=(random()-.5)*12;o.m.visible=true}if(k){burst('crack',.4,.2);say(s||(k>1?`${k} crates overboard! Drive over them to get them back`:'Crate overboard! Drive over it to get it back'),1,2.2)}}
function thump(im,s){if(im<3.5||S.bump>0)return;S.bump=.7;shake=min(1,im/12);burst('hit',min(.9,im*.07),.4);if(im>6)burst('crack',.5,.2);if(!S.on)return;S.dmg+=(im-2.5)*.8*LV2[lv].d*(1-.1*best.up.h);$('hurt').style.opacity=min(.7,im*.04);if(im>10)spill(im>18?2:1);else if(s)say(s,1,1.3)}
function stepV(dt,t){const L=LV2[lv];S.bump-=dt;for(const o of FL)if(!o.off)sail(o,t,dt);
 const f=S.f=[sin(S.h),-cos(S.h)],r=S.r=[cos(S.h),sin(S.h)],on=S.on;let u=on?key.u||0:0,d=on?key.d||0:0;if(!d)S.rv=0;
 S.ru+=((on?(key.r||0)-(key.l||0):0)-S.ru)*min(1,dt*7);S.bo=on&&key.b&&S.boost>0?1:max(0,S.bo-dt*3);if(S.bo==1)S.boost=max(0,S.boost-dt*.34*(1-.12*best.up.b));
 let v=S.vx*f[0]+S.vz*f[1],l=S.vx*r[0]+S.vz*r[1];const air=S.air>.06,dm=dmAt(S.x,S.z),qy=S.x-quayX(S.z)<10.5,deep=dm>5.2&&!qy,top=(31+12*S.bo)*(1+.04*best.up.e)*(1-.25*S.dmg/100)*(deep?.55:1);
 if(!air){if(u||S.bo)v+=v<top?min(top-v,dt*(7.2+7*S.bo)*(1-.4*max(0,v)/top)):(top-v)*dt*.5;else v*=1-min(1,dt*.75);if(d){if(v>.6)v-=min(v,dt*(abs(S.ru)>.3?8:15));else{S.rv=(S.rv||0)+dt;if(v>0)v=0;if(S.rv>.45)v+=(-5-v)*dt*.9}}
  S.h+=S.ru*dt*2.25*v/(4.5+abs(v))*(d&&v>6?1.45:1);const hb=d&&v>5&&abs(S.ru)>.3,g=(hb?.75:deep?2.4:3.1)*L.grip,k=1-exp(-dt*g),dl=l*k;l-=dl;v+=abs(dl)*.42*(d?.2:1)}
 S.vx=f[0]*v+r[0]*l;S.vz=f[1]*v+r[1]*l;S.v=v;S.vl=l;S.x+=S.vx*dt;S.z+=S.vz*dt;
 // houses, church, trees
 for(const a of[-1.7,0,1.75]){let px=S.x+f[0]*a,pz=S.z+f[1]*a;for(const b of VN.box){const dx=px-b.x,dz=pz-b.z;if(dx*dx+dz*dz>(b.r+1.2)**2)continue;const x=b.cs*dx-b.sn*dz,z=b.sn*dx+b.cs*dz,o=[x-b.a+1.1,b.b+1.1-x,z-b.c+1.1,b.d+1.1-z],m=min(...o);if(m<=0)continue;const i=o.indexOf(m),nx=i==0?-1:i==1?1:0,nz=i==2?-1:i==3?1:0;push(b.cs*nx+b.sn*nz,-b.sn*nx+b.cs*nz,m,'Mind the houses')}
  for(const[x,z,q]of VN.tr){const dx=px-x,dz=pz-z,e=q+1.05;if(abs(dx)>e||abs(dz)>e)continue;const h=hypot(dx,dz);if(h<e)push(dx/(h||1),dz/(h||1),e-h,'Timber!')}}
 function push(nx,nz,m,s){S.x+=nx*m;S.z+=nz*m;const vn=S.vx*nx+S.vz*nz;if(vn<0){S.vx-=nx*vn*1.3;S.vz-=nz*vn*1.3;thump(-vn,s);for(let i=0;i<6;i++)emit(S.x-nx,S.y+1,S.z-nz,(random()-.5)*5,2+random()*3,(random()-.5)*5,1,.35,.7)}}
 // ground, jumps, water
 const W=[[-1.7,-.9],[-1.7,.9],[1.7,-.9],[1.7,.9]].map(([a,b])=>gv(S.x+f[0]*a+r[0]*b,S.z+f[1]*a+r[1]*b)),gy=gv(S.x,S.z);
 if(gy<-5){S.vy-=14*dt;S.y+=S.vy*dt;S.air+=dt;if(S.y<seaY(S.x,S.z,t,5)-.4){for(let i=0;i<70;i++)emit(S.x+(random()-.5)*4,.5,S.z+(random()-.5)*4,(random()-.5)*6,5+random()*7,(random()-.5)*6,1,.5,1.2);burst('hit',1,1);if(on)spill(1,'Straight in the fjord! One crate lost');const n=VN.n[nearN(S.x,S.z)];S.x=n.x;S.z=n.z;S.y=gv(n.x,n.z);S.vx=S.vz=S.vy=0;S.air=0;shake=1;S.dmg+=on?6:0;VN.tl=[]}}
 else{const gh=max(gy,(W[0]+W[1]+W[2]+W[3])/4);S.vy-=13*dt;S.y+=S.vy*dt;if(S.y<=gh){const im=-S.vy+(gh-VN.ty)/dt;if(S.air>.3){if(on){const A=S.air;if(A>.55){S.boost=min(1,S.boost+.2);S.kr+=Math.round(A*60);say(`Air time ${A.toFixed(1)} s! +${Math.round(A*60)} kr`,0,1.4)}if(im>9.5)S.sp+=.55}burst('hit',.5,.3);shake=max(shake,.35);for(let i=0;i<14;i++)emit(S.x+(random()-.5)*2,S.y+.2,S.z+(random()-.5)*2,(random()-.5)*5,1+random()*2,(random()-.5)*5,1,.35,.7)}S.y=gh;S.vy=clamp((gh-VN.ty)/dt,-6,6);S.air=0}else if(S.y-gh<.12&&S.vy<1){S.y=gh;S.vy=clamp((gh-VN.ty)/dt,-6,3);S.air=0}else S.air+=dt;VN.ty=gh;
  if(S.air<.06){const tp=Math.atan2((W[2]+W[3]-W[0]-W[1])/2,3.4),tr=Math.atan2((W[0]+W[2]-W[1]-W[3])/2,1.8);if(abs(tp)<.7)S.pi+=(tp-S.pi+(d&&v>3?-.03:u?.012:0))*min(1,dt*12);if(abs(tr)<.7)S.ro+=(-tr*-1*-1-l*.012-S.ro)*min(1,dt*9)}else S.pi+=(-.12-S.pi)*dt*.8}
 // tyre marks and snow
 VN.md=(VN.md||0)+dt;if(VN.md>.045){VN.md=0;const act=S.air<.05&&abs(v)+abs(l)>1.5,p=VN.tk.geometry.attributes.position;[-.9,.9].forEach((b,i)=>{const x=S.x-f[0]*1.6+r[0]*b,z=S.z-f[1]*1.6+r[1]*b,w=[x-r[0]*.13-0,gv(x,z)+.05,z-r[1]*.13,x+r[0]*.13,gv(x,z)+.05,z+r[1]*.13],q=VN.tl[i];if(act&&q&&hypot(q[0]-w[0],q[2]-w[2])<4){p.array.set([...q,...w],VN.ti*12);VN.ti=(VN.ti+1)%VN.TN}VN.tl[i]=act?w:null});p.needsUpdate=true}
 if(S.air<.05&&random()<dt*(abs(l)*7+(deep?abs(v)*2:abs(v)*.35)))for(const b of[-.9,.9])emit(S.x-f[0]*1.7+r[0]*b,S.y+.15,S.z-f[1]*1.7+r[1]*b,S.vx*.35+(random()-.5)*2.5,1+random()*2,S.vz*.35+(random()-.5)*2.5,1,.3,.7);
 // traffic
 for(const c of VN.cars){if(c.off)continue;c.nm-=dt;c.hk-=dt;if(c.hit>0){c.hit-=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;const k=1-min(1,dt*1.3);c.vx*=k;c.vz*=k;c.w*=k;c.h+=c.w*dt;if(gv(c.x,c.z)<-5||inBox(c.x,c.z,1)){c.x-=c.vx*dt*1.5;c.z-=c.vz*dt*1.5;c.vx*=-.3;c.vz*=-.3}}
  else{const cf=[sin(c.h),-cos(c.h)],bl=(x,z,q)=>{const dx=x-c.x,dz=z-c.z,a=dx*cf[0]+dz*cf[1];return a>0&&a<q&&abs(-dx*cf[1]+dz*cf[0])<2.1},vb=bl(S.x,S.z,10),st=vb||VN.ek&&bl(VN.ek.x,VN.ek.z,14)||VN.cars.some(o=>o!=c&&!o.off&&bl(o.x,o.z,8)&&abs(wrA(o.h-c.h))<1.6);if(vb&&c.hk<0&&on){c.hk=4;horn(2.6)}
   c.v+=((st?0:c.sv)-c.v)*min(1,dt*2.6);const n=VN.R[c.r].length-1.01;c.s+=c.dir*c.v*dt/3;if(c.s<.01||c.s>n){c.s=clamp(c.s,.01,n);c.dir*=-1}const p=lane(c),k=min(1,dt*3.2);c.x+=(p[0]-c.x)*k;c.z+=(p[1]-c.z)*k;c.h+=wrA(p[2]-c.h)*min(1,dt*3)}
  c.y=max(-3,gv(c.x,c.z));const far=hypot(c.x-S.x,c.z-S.z);if(far<9){let m=9,nx=0,nz=0;const cf=[sin(c.h),-cos(c.h)];for(const a of[-1.7,0,1.7])for(const b of[-1.25,0,1.25]){const dx=S.x+f[0]*a-c.x-cf[0]*b,dz=S.z+f[1]*a-c.z-cf[1]*b,h=hypot(dx,dz);if(h<m){m=h;nx=dx/(h||1);nz=dz/(h||1)}}
   const cv_=c.hit>0?[c.vx,c.vz]:[cf[0]*c.v,cf[1]*c.v];if(m<2.0&&S.y-c.y<1.5){const w=2.0-m;S.x+=nx*w*.5;S.z+=nz*w*.5;c.x-=nx*w*.5;c.z-=nz*w*.5;const vn=(S.vx-cv_[0])*nx+(S.vz-cv_[1])*nz;if(vn<0){S.vx-=nx*vn*.75;S.vz-=nz*vn*.75;c.vx=cv_[0]+nx*vn*.85;c.vz=cv_[1]+nz*vn*.85;c.w=(random()-.5)*min(8,-vn*.6);c.hit=2.6;c.nm=4;c.v=0;thump(-vn,'Sorry, neighbour!')}}
   else if(on&&m<3.1&&abs(v)>12&&c.nm<0&&c.hit<=0){c.nm=5;S.near++;S.chain=S.cT>0?min(5,S.chain+1):1;S.cT=8;S.top=max(S.top,S.chain);S.kr+=40*S.chain;S.left+=1;S.boost=min(1,S.boost+.14);say(S.chain>1?`Nesten! ${S.chain} in a row, +${40*S.chain} kr`:'Nesten! Near miss, +40 kr',0,1.3)}}}
 LAND.village.lamps.forEach((q,i)=>{if(abs(q[0]-S.x)<3&&abs(q[2]-S.z)<3&&!VN.kn.includes(i)&&hypot(q[0]-S.x-f[0]*1.4,q[2]-S.z-f[1]*1.4)<1.35&&hypot(S.vx,S.vz)>4){VN.kn.push(i);lampSet(i,atan2(S.vx,-S.vz)||.01);S.vx*=.82;S.vz*=.82;burst('crack',.7,.25);shake=.4;if(on){S.dmg+=2*L.d;say('That was a street lamp',1,1.2)}}});
 for(const s of VN.sn)if(s.on&&abs(s.x-S.x)<3&&abs(s.z-S.z)<3&&hypot(s.x-S.x-f[0]*1.3,s.z-S.z-f[1]*1.3)<1.7&&S.y-s.m.position.y<1.6){s.on=0;s.m.visible=false;for(let i=0;i<46;i++)emit(s.x+(random()-.5),s.m.position.y+random()*1.8,s.z+(random()-.5),S.vx*.5+(random()-.5)*6,2+random()*5,S.vz*.5+(random()-.5)*6,1,.45,1);burst('hit',.5,.25);if(on){S.sm++;S.kr+=50;S.boost=min(1,S.boost+.1);say('Snowman! +50 kr',0,1.1)}}
 // an elk now and then
 if(on&&!VN.ek&&(S.elk-=dt)<0&&v>9){const x=S.x+S.vx*2.6,z=S.z+S.vz*2.6;if(dmAt(x,z)<4){const q=random()<.5?-1:1,X=x+r[0]*q*9,Z=z+r[1]*q*9;if(!inBox(X,Z,1.5)&&gv(X,Z)>0){VN.ek={x:X,z:Z,h:atan2(-r[0]*q,r[1]*q),t:0,v:3.6,nm:0};say('Elk on the road!',1,1.8)}}S.elk=VN.ek?26+random()*14:1.5}
 if(VN.ek){const e=VN.ek;e.t+=dt;const nx=e.x+sin(e.h)*e.v*dt,nz=e.z-cos(e.h)*e.v*dt;if(inBox(nx,nz,1)||gv(nx,nz)<-5)e.h+=1.2*dt*4;else{e.x=nx;e.z=nz}const dx=S.x+f[0]*1-e.x,dz=S.z+f[1]*1-e.z,h=hypot(dx,dz);if(h<2.3&&!e.nm){e.nm=1;const im=hypot(S.vx,S.vz);S.vx*=.25;S.vz*=.25;S.bump=0;thump(max(4,im*.8),'You bumped the elk. It is not impressed');e.v=7;e.h=atan2(-dx,dz)}else if(h<5&&v>11&&!e.nm){e.nm=1;S.kr+=100;S.boost=min(1,S.boost+.2);say('Dodged the elk! +100 kr',0,1.6)}if(e.t>14||h>130)VN.ek=null}
 KV.step(dt);
 // exhaust hanging in the cold, and road spray off the back wheels
 if(!calm){if(random()<dt*(abs(v)<3?20:9))emit(S.x-f[0]*1.3-r[0]*1.05,S.y+.32,S.z-f[1]*1.3-r[1]*1.05,S.vx*.5-r[0]*.8+.4,.35+random()*.4,S.vz*.5-r[1]*.8+.5,4,.26,1.3);
  if(v>7&&S.air<.05)for(const b of[-.9,.9])if(random()<dt*v*1.5)emit(S.x-f[0]*2+r[0]*b,S.y+.25,S.z-f[1]*2+r[1]*b,S.vx*.55+(random()-.5),.7+random(),S.vz*.55+(random()-.5),4,.3+v*.012,.9);
  for(const c of VN.cars)if(!c.off&&random()<dt*7&&hypot(c.x-S.x,c.z-S.z)<48)emit(c.x-sin(c.h)*2.1,(c.y||gv(c.x,c.z))+.35,c.z+cos(c.h)*2.1,.4,.4,.5,4,.26,1.2);if(KV.R.on&&random()<dt*9&&hypot(KV.R.x-S.x,KV.R.z-S.z)<60)emit(KV.R.x-sin(KV.R.h)*2.2,KV.R.y+.35,KV.R.z+cos(KV.R.h)*2.2,.4,.4,.5,4,.3,1.2)}
 // loose crates
 for(const o of VN.fly)if(o.on){o.t+=dt;o.vy-=13*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const g=max(gv(o.x,o.z),-1);if(o.y<g){o.y=g;o.vy=o.vy<-2?-o.vy*.35:0;const k=1-min(1,dt*3);o.vx*=k;o.vz*=k;o.w*=k}o.a+=o.w*dt;if(o.t>(o.k?.5:1)&&on&&(o.k||S.cN<8)&&hypot(o.x-S.x,o.z-S.z)<2.9){o.on=0;o.m.visible=false;S.cN=min(8,S.cN+1);if(o.k)S.kr+=120;else S.lost--;ding();say(o.k?'Kåre\u2019s fish is yours! +120 kr':'Crate back on board',0,1.2);if(VN.job=='quay'&&S.cN>0)target()}}
 if(on){S.time+=dt;S.cT-=dt;S.leg+=dt;S.left-=dt;if(S.left<=0)return end(false,1);if(S.dmg>=100)return end(false);
  // sliding: pays, but shakes the load loose
  const sl=abs(l);S.sp=max(0,S.sp+(max(0,sl-7.5)*.17-.4)*dt);if(S.sp>.55&&mT<.3)say('The crates are sliding!',1,.6);if(S.sp>1){S.sp=.35;spill()}
  if(sl>3.6&&v>5&&S.air<.05){S.dr+=dt;S.drT=0;S.boost=min(1,S.boost+dt*.24)}else{S.drT+=dt;if(S.drT>.25&&S.dr>0){if(S.dr>.75){const k=Math.round(S.dr*70);S.kr+=k;S.sl_=S.time;if(mT<.5)say(`Nice slide! +${k} kr`,0,1.2)}S.dr=0}}
  const D=hypot(VN.tg[0]-S.x,VN.tg[1]-S.z),sp=hypot(S.vx,S.vz);if(D<8.5){if(sp<4.2){S.haul+=dt;if(S.haul>.22){S.haul=0;if(VN.job=='quay'){S.cN=4;const a=target();ding();say(`Loaded up. +${a} seconds`,0,2)}else{const q=S.leg<VN.legPar;S.cN--;S.cr++;S.vx=S.vz=0;S.rv=-.6;const st=S.sl_&&S.time-S.sl_<1.6||S.dr>.4,bt=KV.R.race,tip=150+(st?80:0)+(bt?100:0);S.kr+=tip;if(bt)S.beat++;ding(1);if(S.cr>5)return end(true);const a=target()+(st?3:0);if(st)S.left+=3;S.boost=min(1,S.boost+.25);say(S.cN<1?'Out of fish! Back to the quay for more':bt?`You beat Kåre! +100 kr, +${a} seconds`:st?`Slid right up to the door! +${a} seconds`:`Fresh fish delivered! +${a} seconds`,0,2.2)}}}else{S.haul=0;if(mT<.4)say('Stop here to deliver',0,.5)}}else if(VN.job=='c'&&!VN.sd&&mT<=0&&S.leg>2&&(VN.cu.en||KV.R.race)){VN.sd=1;const p=nn?VN.cu.nn:VN.cu.en;KV.R.race?say(p?'Kåre wants it too! Beat him to '+p:'Kåre wants this order too! Beat him there',1,2.6):say('Next stop: '+p,0,2)}}
 mT-=dt;if(mT<0&&$('msg').textContent)say('',0,0)}
function drawV(dt,t){KV.draw(dt);const f=S.f;VN.g.position.set(S.x,S.y,S.z);VN.g.rotation.order='YXZ';VN.g.rotation.set(S.pi,-S.h,-S.ro);VN.g.updateMatrixWorld(true);VN.w.forEach((w,i)=>{w.rotation.x-=S.v/.39*dt;if(i<2)w.rotation.y=-S.ru*.45});VN.cr.forEach((c,i)=>{c.visible=i<S.cN;const p=VN.slot[i];c.position.x=p[0]+clamp(-(S.vl||0)*.012,-.12,.12)*(S.sp>.3?1.6:1);c.rotation.y=S.sp*.2*sin(t*17+i)});
 for(const l of VN.tail)l.scale.setScalar(key.d&&S.on?2.6:1.2);VN.sh.position.set(S.x,max(-1,VN.ty)+.07,S.z);VN.sh.rotation.set(S.pi,-S.h,-S.ro);
 U.beamP.value.set(0,1.0,-2.6).applyMatrix4(VN.g.matrixWorld);U.beamD.value.set(0,-.07,-1).normalize().transformDirection(VN.g.matrixWorld);U.lampA.value.set(S.x,S.y+2,S.z);U.lampB.value.copy(U.lampA.value);
 for(const c of VN.cars){const v=!c.off&&hypot(c.x-S.x,c.z-S.z)<260;c.g.visible=c.sh.visible=v;if(!v)continue;{const n=hypot(c.x-cam.position.x,c.z-cam.position.z)<34;for(const o of c.hi)o.visible=n;for(const o of c.lo)o.visible=!n}const a=[sin(c.h),-cos(c.h)],p=Math.atan2(gv(c.x+a[0]*1.3,c.z+a[1]*1.3)-gv(c.x-a[0]*1.3,c.z-a[1]*1.3),2.6),q=Math.atan2(gv(c.x+a[1]*-.8,c.z+a[0]*.8)-gv(c.x+a[1]*.8,c.z-a[0]*.8),1.6);c.g.position.set(c.x,c.y,c.z);c.g.rotation.set(clamp(p,-.5,.5),-c.h,clamp(q,-.4,.4));c.sh.position.set(c.x,c.y+.06,c.z);c.sh.rotation.copy(c.g.rotation)}
 for(const o of VN.fly)if(o.on){o.m.position.set(o.x,o.y+.03,o.z);o.m.rotation.set(o.vy?o.a*.6:0,o.a,0)}
 {const e=VN.ek;VN.elk.visible=VN.elkS.visible=!!e;if(e){const y=max(gv(e.x,e.z),0);VN.elk.position.set(e.x,y+.04*abs(sin(e.t*7)),e.z);VN.elk.rotation.y=-e.h;VN.elkS.position.set(e.x,y+.06,e.z);VN.elkS.rotation.y=-e.h;VN.leg.forEach((l,i)=>l.rotation.x=sin(e.t*(e.v>5?12:7)+(i==0||i==3?0:PI))*.45)}}
 // arrows along the best route
 {let k=nearN(S.x+f[0]*3,S.z+f[1]*3),n=0;const O=O3;O.scale.setScalar(1);for(let g=0;g<11&&n<9;g++){let b=k;for(const[j]of VN.n[k].e)if(VN.rd[j]<VN.rd[b])b=j;if(b==k)break;const A=VN.n[k],B=VN.n[b];if(g>0||hypot(A.x-S.x,A.z-S.z)>4){const x=(A.x+B.x)/2,z=(A.z+B.z)/2,h=atan2(B.x-A.x,-(B.z-A.z)),y=gv(x,z),s=.75+.25*max(0,sin(t*6-n*.9));O.position.set(x,y+.1,z);O.rotation.set(Math.atan2(gv(x+sin(h),z-cos(h))-gv(x-sin(h),z+cos(h)),2),-h,0);O.scale.setScalar(s);O.updateMatrix();VN.ar.setMatrixAt(n++,O.matrix)}k=b}VN.ar.count=S.on?n:0;VN.ar.instanceMatrix.needsUpdate=true}}
let vcD=9;
function vanCam(dt,t,tall){const a=S.ch+(1-mode)*(2.5+(calm?0:sin(t*.12)*.5))+yaw,D0=mix(tall?13:11,tall?10.5:8.6,mode)+clamp(S.v/30,0,1)*1.2,H=mix(4.2,tall?4.6:3.5,mode)+pit*9;let D=D0;for(let k=1;k<=9;k++){const q=D0*k/9;if(inBox(S.x-sin(a)*q,S.z+cos(a)*q,.35)){D=max(3.6,q-1.2);break}}vcD+=(D-vcD)*min(1,dt*(D<vcD?9:2.5));
 const X=S.x-sin(a)*vcD,Z=S.z+cos(a)*vcD,Y=max(S.y+H+(D0-vcD)*.35,max(gv(X,Z),0)+1.6);if(!VN.c)VN.c=new V3(X,Y,Z);VN.c.set(X,VN.c.y+(Y-VN.c.y)*min(1,dt*6),Z);cam.position.copy(VN.c);if(!calm&&shake>0){const k=shake*shake*.22;cam.position.x+=sin(t*61)*k;cam.position.y+=sin(t*73+1)*k}
 look.set(S.x+S.f[0]*mode*5,S.y+mix(tall?1:1.6,tall?1.6:1.9,mode),S.z+S.f[1]*mode*5)}
function mapV(){if(mm.width!=240)mm.width=mm.height=240;mx.setTransform(2,0,0,2,0,0);mx.clearRect(0,0,120,120);mx.fillStyle='#061c1ccd';mx.beginPath();mx.arc(60,60,59,0,7);mx.fill();mx.save();mx.clip();mx.translate(60,72);mx.rotate(-S.ch);const k=.36;mx.scale(k,k);mx.translate(-S.x,-S.z);mx.lineCap=mx.lineJoin='round';mx.lineWidth=9;mx.strokeStyle='#dfe8e4b0';const L=(p)=>{mx.beginPath();p.forEach((q,i)=>i?mx.lineTo(q[0],q[1]):mx.moveTo(q[0],q[1]));mx.stroke()};VN.R.forEach(L);const Q=[];for(let z=-716;z<=-146;z+=15)Q.push([quayX(z)+6.7,z]);L(Q);mx.strokeStyle='#4aa3b8';mx.lineWidth=4;L(Q.map(q=>[q[0]-9,q[1]]));
 {let n=nearN(S.x,S.z);const p=[[S.x,S.z]];for(let g=0;g<200;g++){let b=n;for(const[j]of VN.n[n].e)if(VN.rd[j]<VN.rd[b])b=j;p.push([VN.n[n].x,VN.n[n].z]);if(b==n)break;n=b}mx.strokeStyle='#ff7a4d';mx.lineWidth=9;L(p)}
 const dot=(x,z,c,r)=>{mx.fillStyle=c;mx.beginPath();mx.arc(x,z,r,0,7);mx.fill()};for(const c of VN.cars)if(!c.off)dot(c.x,c.z,'#9fb4ff',7);for(const o of VN.fly)if(o.on)dot(o.x,o.z,'#ffd28a',8);KV.map(dot);dot(VN.tg[0],VN.tg[1],'#ff6a4d',14);mx.restore();mx.save();mx.translate(60,72);mx.rotate(S.h-S.ch);mx.fillStyle='#fff';mx.beginPath();mx.moveTo(0,-6);mx.lineTo(4,5);mx.lineTo(-4,5);mx.fill();mx.restore()}
const vMed=()=>{const q=S.time/S.par;return q<1.4?'Gold':q<1.7?'Silver':'Bronze'};
function endV(win,late){const md=vMed();if(win)S.kr+={Gold:900,Silver:500,Bronze:250}[md];S.kr=Math.round(S.kr*{steady:1,storm:1.5,savage:2}[lv]);best.kr+=S.kr;if(win&&!(best[bk()]>=S.kr)){best[bk()]=S.kr;S.rec=1}save();showBest();S.on=false;S.over=true;$('hud').classList.add('hide');$('menu').classList.remove('hide');$('menu').scrollTop=0;const n=S.cr;
 $('ttl').textContent=win?(nn?`${tr(md)}! Alt levert`:`${md}. All delivered`):late?(nn?'Fisken vart dårleg':'The fish went off'):(nn?'Bilen er ferdig':'The truck\u2019s had it');
 $('txt').textContent=nn?(win?`Seks leveringar på ${fmt(S.time)}, ${S.lost} kasse${S.lost==1?'':'r'} mista og ${S.near} nestenulykke${S.near==1?'':'r'}.`:late?`Du rakk ${n} av 6 leveringar. Bruk turbo på dei rette strekka og følg pilene.`:`Bilen gav opp etter ${n} av 6 leveringar. Brems før svingane.`)+` Du tente ${S.kr} kr.`:(win?`Six deliveries in ${fmt(S.time)}, with ${S.lost} crate${S.lost==1?'':'s'} lost, ${S.near} near miss${S.near==1?'':'es'} and ${S.sm} flattened snowm${S.sm==1?'a':'e'}n.${S.beat?` You beat Kåre to ${S.beat} order${S.beat==1?'':'s'}.`:''}${S.rec?' That\u2019s your best on this level.':''}`:late?`You made ${n} of 6 deliveries. Boost on the straights and follow the arrows.`:`The truck gave up after ${n} of 6 deliveries. Brake before the corners.`)+` You earned ${S.kr} kr.`;
 $('go').textContent=tr('Go again');$('shr').classList.add('hide');for(const k in key)key[k]=0}

/* ================= ferry nights: one more crossing, surprise events and Solveig's rival ferry ================= */
// FE and KV are declared in g2.js, which calls into them only in their own mode
const FMED={steady:[2800,1300],storm:[2600,1200],savage:[2000,900]},cmed=v=>v>=FMED[lv][0]?'Gold':v>=FMED[lv][1]?'Silver':'Bronze';
FE=(()=>{const CAP=8,goal=n=>n%2?POTS[8]:POTS[9],SPD={steady:16,storm:19,savage:20},ADD={steady:46,storm:41,savage:40},GR={steady:.08,storm:.075,savage:.035};
 // her berth: open water beside each quay, off the line between them
 const berth=(q,o)=>{const a0=atan2(o[0]-q[0],-(o[1]-q[1]));let b=q,m=-1e9;for(let a=-1.8;a<=1.81;a+=.1){if(abs(a)<.8)continue;const x=q[0]+sin(a0+a)*46,z=q[1]-cos(a0+a)*46,s=min(-land(x,z),46)-abs(abs(a)-1.3)*8;if(s>m){m=s;b=[x,z]}}return b},BE=[berth(POTS[9],POTS[8]),berth(POTS[8],POTS[9])];
 const R={g:new T.Group(),L:11.5,B:3.3,ready:0};
 function init(){if(R.ready)return;R.ready=1;const o={...V.ferry.o,hull:[.02,.035,.12],accent:[.6,.36,.03],trim:[.5,.5,.46]},m=model(geo(FLEET.ferry,pal(o)),mat({env:1.3,veh:1,...o}));m.add(new T.Mesh(geo(FLEET.solveigname,pal(o)),m.material));R.g.rotation.order='YXZ';m.scale.setScalar(.52);R.g.add(m);for(const x of[-2,2])glow([x,5,-5],3.4,0xffcf70,.9,R.g);R.blue=glow([0,11.5,-7],13,0x3a78ff,1,pf);scene.add(R.g)}
 const later=(s,d,bad)=>S.q.push([s,d,bad]);
 function rival(dt,t){R.cd-=dt;const wait=R.leg>S.cr,g=BE[R.leg%2],q=goal(R.leg),dq=hypot(R.x-q[0],R.z-q[1]),dg=hypot(R.x-g[0],R.z-g[1]);
  if((R.th-=dt)<0){R.th=.3;HL.nav(R,g)}const e=HL.wr(R.go-R.h),sp=wait?0:(SPD[lv]+.4*S.cr)*(R.leg<S.cr?1.15:1)*(1-.35*min(1,abs(e)))*clamp(dg/70,.4,1);
  if(!wait)R.h+=clamp(e,-1,1)*dt*.6;R.v+=(sp-R.v)*dt*(wait?1.4:.5);const f=R.f=[sin(R.h),-cos(R.h)];R.x+=f[0]*R.v*dt;R.z+=f[1]*R.v*dt;
  if(!wait&&(dg<16||dq<34)){R.leg++;if(R.leg>S.cr){S.hn=1;horn(.9);say('Solveig got there first and took half the queue',1,2.6)}}
  if(HL.touch(R)&&R.cd<0){R.cd=4;shake=1;burst('crack',.8,.25);impact(.9);horn(.9);S.v*=.6;R.v*=.4;hurt(5);say('Mind Solveig! Your passengers felt that',1,1.8)}
  HL.ride(R,dt,t,V.ferry.dy*.5)}
 function event(){const L=['amb','raft','white',S.cr>1?'':'amb'].filter(k=>k!=S.le),k=S.le=L[random()*L.length|0],q=goal(S.cr);S.evk='';
  if(k=='amb'){S.am=Math.round(hypot(q[0]-S.x,q[1]-S.z)/{steady:16,storm:17.5,savage:19}[lv]+13);later(`Ambulance aboard! Reach ${QN[S.cr%2?0:1]} in ${S.am} seconds`,2.3)}else if(k){S.evk=k;S.ev=k=='raft'?6:5}}
 function eStep(dt){if(S.am>0&&(S.am-=dt)<=0){S.am=0;say('Too late. The helicopter took the patient',1,2.2)}
  if(S.white>0)S.white-=dt;
  if(S.evk&&(S.ev-=dt)<0){const k=S.evk;S.evk='';if(k=='white'){S.white=40;S.dbl=1;say('Whiteout! This crossing pays double',1,3)}
   else{const q=goal(S.cr);for(let i=0;i<60;i++){const u=.45+random()*.25,x=mix(S.x,q[0],u)+(random()-.5)*190,z=mix(S.z,q[1],u)+(random()-.5)*190;if(land(x,z)>-42||hypot(x-LH.x,z-LH.z)<75||hypot(x-S.x,z-S.z)<110)continue;S.e={k:'raft',x,z,t:26};say('Mayday! Reach the life raft in 26 seconds',0,3);horn(1.6);break}}}
  const e=S.e;if(e){e.t-=dt;if(e.t<=0){S.e=null;say('Another crew picked them up',0,1.6)}else if(hypot(e.x-S.x,e.z-S.z)<23){if(abs(S.v)<15){S.e=null;S.kr+=400;S.left+=8;S.saved++;ding(1);horn(1.35);say('Crew saved! +400 kr and 8 seconds',0,2.4)}else if(mT<.5)say('Ease off to pick them up',0,.6)}}}
 const atQuay=()=>S.on&&S.fm&&S.cr>0&&S.cr<CAP&&!paused&&hypot(goal(S.cr-1)[0]-S.x,goal(S.cr-1)[1]-S.z)<75,fin=$('fin');
 fin.onclick=()=>{if(atQuay()){horn(1.35);end(true)}fin.blur()};
 return{R,CAP,BE,goal,atQuay,grow:()=>1+GR[lv]*S.cr+(S.white>0?.06:0),vis:()=>1-.05*S.cr,
  reset(){init();Object.assign(S,{val:0,q:[],e:null,evk:'',ev:0,white:0,dbl:0,am:0,half:0,hn:0,saved:0,amb:0,beat:0,le:''});const b=BE[0];Object.assign(R,{x:b[0],z:b[1],leg:1,v:0,cd:0,th:0,y:0,pi:0,ro:0,f:[0,-1],h:atan2(BE[1][0]-b[0],-(BE[1][1]-b[1]))});R.go=R.h},
  step(dt,t){if(S.left<=0){end(false,1);return true}rival(dt,t);eStep(dt);const q=S.q[0];if(q&&(q[1]-=dt)<=0){S.q.shift();say(q[0],q[2],2.8)}return false},
  dock(){S.cr++;S.haul=0;const won=S.cr>1&&R.leg<S.cr,amb=S.am>0;let f=220*(1+.25*(S.cr-1))*(1-S.dmg/130)*(S.half?.5:1)*(S.dbl?2:1);if(won){f+=120;S.beat++}if(amb){f+=450;S.amb++}f=Math.round(f/10)*10;S.val+=f;
   const add=Math.round(ADD[lv]*(1-.04*(S.cr-1)));S.left+=add;S.boost=min(1,S.boost+.28);S.dmg=max(0,S.dmg-5);S.half=S.hn;S.hn=S.dbl=S.am=S.white=0;S.e=null;S.evk='';S.q=[];ding(1);horn(1.35);if(S.cr>=CAP)return end(true);
   say(amb?`Patient delivered! +${KRF(f)} kr`:won?`You beat Solveig! +${KRF(f)} kr`:S.half?`Docked. +${KRF(f)} kr, but Solveig took half the next lot`:`Docked at ${QN[S.cr%2?1:0]}! +${KRF(f)} kr, +${add} seconds`,0,2.3);event();if(S.cr==1&&!S.tip){S.tip=1;later('Finish for the night, or risk one more crossing',2.6)}},
  marks(mark,px,B){const L=[px(B)],add=(x,z,c,s)=>{const o=px(atan2(x-S.x,-(z-S.z))),k=L.every(q=>abs(q-o)>52);L.push(o);mark(atan2(x-S.x,-(z-S.z)),c,k?s:'')};if(S.e)add(S.e.x,S.e.z,'#7df0a8','Mayday');add(S.x-sin(SWELL)*99,S.z-cos(SWELL)*99,'#a9d5d2','Waves')},
  map(dot){dot(R.x,R.z,'#ffd34d',2.6);if(S.e)dot(S.e.x,S.e.z,'#7df0a8',3)},
  tag:()=>({x:R.x,y:R.y+13,z:R.z,s:'Solveig'}),
  draw(t){const on=S.fm&&R.ready;R.g.visible=!!on;const b=atQuay();fin.classList.toggle('hide',!b);if(b)fin.lastChild.textContent=KRF(S.val)+' kr';if(!on)return;R.g.position.set(R.x,R.y,R.z);R.g.rotation.set(R.pi,-R.h,-R.ro);R.blue.material.opacity=S.am>0?((t*2.4)%1<.5?1:.08):0},
  end(win,late){const v=S.val,md=cmed(v),n=S.cr,D=clamp(Math.round(S.dmg),0,100);if(win){S.kr+=v;if(!(best['fe_'+lv]>=v)){best['fe_'+lv]=v;S.rec=1}}S.kr=Math.round(S.kr*{steady:1,storm:1.5,savage:2}[lv]*.8);best.kr+=S.kr;save();showBest();S.on=false;S.over=true;fin.classList.add('hide');$('hud').classList.add('hide');$('menu').classList.remove('hide');$('menu').scrollTop=0;
   {const a=POTS[8],b=POTS[9];S.x=mix(a[0],b[0],.32);S.z=mix(a[1],b[1],.32);S.v=0;S.y=seaY(S.x,S.z,S.t);fClear=true}
   $('ttl').textContent=win?(nn?`${tr(md)}! Alle i land`:`${md}. All ashore`):late?(nn?'For seint ute':'Behind schedule'):(nn?'Mytteri om bord':'Mutiny on board');
   const x=[],y=[];if(S.beat){x.push(`beat Solveig ${S.beat==1?'once':S.beat==2?'twice':S.beat+' times'}`);y.push(`slo Solveig ${S.beat} gong${S.beat==1?'':'er'}`)}if(S.amb){x.push(`got ${S.amb==1?'an ambulance':S.amb+' ambulances'} across`);y.push(`fekk ${S.amb} ambulanse${S.amb==1?'':'r'} over`)}if(S.saved){x.push('rescued a crew');y.push('berga eit mannskap')}
   const J=(a,w)=>a.length?(a.length>1?a.slice(0,-1).join(', ')+w+a[a.length-1]:a[0]):'',next=md=='Gold'?'':md=='Silver'?FMED[lv][0]:FMED[lv][1];
   $('txt').textContent=nn?(win?`${n} overfart${n==1?'':'ar'} og ${KRF(v)} kr i billettar.${x.length?` Du ${J(y,' og ')}.`:''}${S.rec?' Ny rekord på dette nivået!':''}`:late?`Tida gjekk ut etter ${n} overfart${n==1?'':'ar'}, og ${KRF(v)} kr måtte betalast tilbake.`:`Alle vart sjøsjuke, og ${KRF(v)} kr måtte betalast tilbake. Slakk av før bølgjetoppane.`):(win?`${n} crossing${n==1?'':'s'} and ${KRF(v)} kr in fares, with ${D}% of passengers seasick.${x.length?` You ${J(x,' and ')}.`:''}${S.rec?' That\u2019s your best night on this level.':''}${next?` ${md=='Silver'?'Gold':'Silver'} is ${KRF(next)} kr.`:''}`:late?`Time ran out after ${n} crossing${n==1?'':'s'}, so ${KRF(v)} kr of fares went back to the passengers.`:`Everyone was seasick, so ${KRF(v)} kr of fares went back to the passengers. Ease off before the crests.`);
   $('txt').textContent+=(nn?` Du tente ${KRF(S.kr)} kr.`:` You earned ${KRF(S.kr)} kr.`)+(win?' '+FACT[FN2++%FACT.length][nn?1:0]:'');$('go').textContent=tr('Go again');$('shr').classList.toggle('hide',!win);$('shr').textContent=tr('Copy result');$('shr').onclick=()=>navigator.clipboard?.writeText(nn?`Ferjekaptein i Volda: ${n} overfartar og ${KRF(v)} kr. Slå den!`:`Night Haul ferry, ${lv}: ${n} crossings and ${KRF(v)} kr in fares. Beat that.`).then(()=>$('shr').textContent=tr('Copied'),()=>$('shr').textContent=tr('Could not copy'));for(const k in key)key[k]=0}}})();

/* ================= Kåre's van: he races you to the orders ================= */
KV=(()=>{const R={on:0,race:0,n:3},PACE={steady:1.85,storm:1.6,savage:1.75};let g,sh,w,cr;
 function init(){g=new T.Group();g.rotation.order='YXZ';const m=mat({wl:-9,rust:.3,env:1.6,veh:2});g.add(model(geo(FLEET.truck,pal({accent:[.012,.012,.016],trim:[.5,.02,.015]})),m));w=VN.w.map(o=>{const c=o.clone();g.add(c);return c});cr=VN.cr.slice(0,3).map((o,i)=>{const c=o.clone();c.position.set(...VN.slot[i]);g.add(c);return c});
  const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#ff5040';x.font="800 74px 'Saira Condensed',Arial,sans-serif";x.textAlign='center';x.fillText('KÅRE FISK',256,74);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;for(const s of[1,-1]){const p=new T.Mesh(new T.PlaneGeometry(2.1,.4),new T.MeshBasicMaterial({map:t,transparent:true}));p.position.set(s*1.052,1.1,1.5);p.rotation.y=s*PI/2;g.add(p)}
  for(const a of[-.86,.86])glow([a,.8,2.95],1.1,0xff2010,.8,g);for(const a of[-.74,.74])glow([a,.88,-2.85],1.6,0xffd0a0,.9,g);scene.add(g);sh=VN.shade(3.1,7);VN.objs.push(g,sh)}
 const nxt=k=>{let b=k;for(const[j]of VN.n[k].e)if(VN.rd[j]<VN.rd[b])b=j;return b},len=(a,b)=>hypot(VN.n[a].x-VN.n[b].x,VN.n[a].z-VN.n[b].z)||.01,dir=(a,b)=>atan2(VN.n[b].x-VN.n[a].x,-(VN.n[b].z-VN.n[a].z));
 function order(leg){R.race=0;if(VN.job!='c'||S.cr<1)return;if(S.rest){S.rest=0;return}
  if(!R.on){let L=VN.n.map((n,i)=>i).filter(i=>{const q=VN.rd[i];return q>leg*.65&&q<leg*1.5&&hypot(VN.n[i].x-S.x,VN.n[i].z-S.z)>85});if(!L.length)L=VN.n.map((n,i)=>i).filter(i=>VN.rd[i]<1e8&&hypot(VN.n[i].x-S.x,VN.n[i].z-S.z)>110);if(!L.length)return;const k=L[random()*L.length|0],b=nxt(k);Object.assign(R,{on:1,a:k,b,p:0,v:0,o:1.75,hit:0,cd:0,x:VN.n[k].x,z:VN.n[k].z,h:b==k?0:dir(k,b)})}
  const T0=(leg/15+3)*PACE[lv],q=VN.rd[R.b];R.sp=clamp(q/T0*1.12,8.5,19);R.wait=max(0,T0-q/R.sp*1.12);R.race=1;R.n=3}
 function arrive(){if(!R.race)return;R.race=0;S.stole++;S.haul=0;S.rest=1;const a=target(0,1);horn(2);say(`Kåre got there first! New order, +${a} seconds`,1,2.4)}
 function step(dt){if(!R.on)return;R.cd-=dt;const f=S.f;
  if(R.hit>0){R.hit-=dt;R.x+=R.vx*dt;R.z+=R.vz*dt;const k=1-min(1,dt*1.6);R.vx*=k;R.vz*=k;R.w*=k;R.h+=R.w*dt;if(gv(R.x,R.z)<-5||inBox(R.x,R.z,1.2)){R.x-=R.vx*dt*1.5;R.z-=R.vz*dt*1.5;R.vx*=-.3;R.vz*=-.3}}
  else{if(R.race)R.wait-=dt;const go=VN.rd[R.b]<1e8&&(R.race?R.wait<=0:VN.job=='quay'),c2=nxt(R.b),tn=R.a==R.b?0:abs(wrA(dir(R.b,c2==R.b?R.b:c2)-dir(R.a,R.b))),F=[sin(R.h),-cos(R.h)];
   let side=1.75,slow_=1;for(const c of VN.cars){if(c.off)continue;const dx=c.x-R.x,dz=c.z-R.z,a=dx*F[0]+dz*F[1];if(a>-3&&a<17&&abs(-dx*F[1]+dz*F[0])<4.5){const same=abs(wrA(c.h-R.h))<1.2;if(same||c.hit>0)side=-1.9;else{side=2.5;slow_=.8}}}
   {const dx=S.x-R.x,dz=S.z-R.z,a=dx*F[0]+dz*F[1],q=-dx*F[1]+dz*F[0];if(a>1&&a<13&&abs(q)<3)side=q>0?-2.2:2.4}
   R.o+=(side-R.o)*min(1,dt*2.4);R.v+=((go?R.sp*slow_*(c2!=R.b&&tn>.5?.6:1):0)-R.v)*min(1,dt*1.8);R.p+=R.v*dt;
   for(let i=0;i<4&&(R.a==R.b||R.p>=len(R.a,R.b));i++){if(R.a!=R.b)R.p-=len(R.a,R.b);const b=nxt(R.b);R.a=R.b;R.b=b;if(b==R.a){R.p=0;if(go){arrive()}break}}
   if(R.a!=R.b){const A=VN.n[R.a],B=VN.n[R.b],u=R.p/len(R.a,R.b),h=dir(R.a,R.b),k=min(1,dt*4),X=mix(A.x,B.x,u)+cos(h)*R.o,Z=mix(A.z,B.z,u)+sin(h)*R.o;R.x+=(X-R.x)*k;R.z+=(Z-R.z)*k;if(R.v>1)R.h+=wrA(h-R.h)*min(1,dt*5)}}
  if(hypot(R.x-S.x,R.z-S.z)<9&&abs(S.y-R.y)<1.6){let m=9,nx=0,nz=0;const F=[sin(R.h),-cos(R.h)];for(const a of[-1.7,0,1.7])for(const b of[-1.7,0,1.7]){const dx=S.x+f[0]*a-R.x-F[0]*b,dz=S.z+f[1]*a-R.z-F[1]*b,h=hypot(dx,dz);if(h<m){m=h;nx=dx/(h||1);nz=dz/(h||1)}}
   if(m<2.15){const q=(2.15-m)*.5;S.x+=nx*q;S.z+=nz*q;R.x-=nx*q;R.z-=nz*q;const V_=R.hit>0?[R.vx,R.vz]:[F[0]*R.v,F[1]*R.v],pv=-(S.vx*nx+S.vz*nz),kv=V_[0]*nx+V_[1]*nz,vn=pv+kv;
    if(vn>0){S.vx+=nx*vn*.55;S.vz+=nz*vn*.55;R.vx=V_[0]-nx*vn*.9;R.vz=V_[1]-nz*vn*.9}
    if(vn>4&&R.cd<0&&S.on){R.cd=2.2;shake=min(1,vn/12);burst('hit',.8,.4);burst('crack',.6,.2);for(let i=0;i<14;i++)emit(S.x-nx,S.y+1,S.z-nz,(random()-.5)*6,2+random()*3,(random()-.5)*6,1,.35,.7);S.dmg+=min(5,vn*.3)*LV2[lv].d*(1-.1*best.up.h);
     if(pv>=kv){R.hit=1.7;R.v=0;R.w=(random()-.5)*7;S.boost=min(1,S.boost+.15);if(R.n>0){R.n--;const o=VN.fly.find(q=>!q.on)||VN.fly[0];Object.assign(o,{on:1,k:1,t:0,x:R.x,z:R.z,y:R.y+1.5,vx:R.vx*.6+(random()-.5)*4,vz:R.vz*.6+(random()-.5)*4,vy:5,a:0,w:(random()-.5)*10});o.m.visible=true;S.ram++;if(R.n<1&&R.race){R.race=0;say('Kåre is out of fish! The order is yours',0,2.2)}else say('You rammed Kåre! Grab his crate',0,1.8)}else say('Kåre shakes his fist at you',0,1.4)}
     else spill(1,'Kåre rammed you! Crate overboard')}}}
  R.y=max(-1,gv(R.x,R.z))}
 return{R,init,order,step,reset(){R.on=R.race=0;R.n=3;S.stole=S.ram=S.beat=S.rest=0},tag:()=>R.on&&{x:R.x,y:R.y+3.4,z:R.z,s:'Kåre'},map(dot){if(R.on)dot(R.x,R.z,'#ff2a2a',10)},
  draw(dt){const v=!!R.on&&hypot(R.x-S.x,R.z-S.z)<280;g.visible=sh.visible=v;if(!v)return;const a=[sin(R.h),-cos(R.h)],p=Math.atan2(gv(R.x+a[0]*1.6,R.z+a[1]*1.6)-gv(R.x-a[0]*1.6,R.z-a[1]*1.6),3.2),q=Math.atan2(gv(R.x+a[1]*-.9,R.z+a[0]*.9)-gv(R.x+a[1]*.9,R.z-a[0]*.9),1.8);g.position.set(R.x,R.y,R.z);g.rotation.set(clamp(p,-.5,.5),-R.h,clamp(q,-.4,.4));sh.position.set(R.x,R.y+.06,R.z);sh.rotation.copy(g.rotation);for(const o of w)o.rotation.x-=R.v/.39*dt;cr.forEach((c,i)=>c.visible=i<R.n)}}})();
Object.assign(NN,{'Fares':'Billettar','Finish for the night':'Avslutt kvelden','Solveig got there first and took half the queue':'Solveig kom først og tok halve køen','Mind Solveig! Your passengers felt that':'Pass på Solveig! Det merka passasjerane','Too late. The helicopter took the patient':'For seint. Helikopteret tok pasienten','Whiteout! This crossing pays double':'Snøkav! Denne overfarten betaler dobbelt','Mayday! Reach the life raft in 26 seconds':'Mayday! Nå redningsflåten innan 26 sekund','Crew saved! +400 kr and 8 seconds':'Mannskapet er berga! +400 kr og 8 sekund','Finish for the night, or risk one more crossing':'Avslutt kvelden, eller ta sjansen på ein overfart til','Kåre is out of fish! The order is yours':'Kåre er tom for fisk! Ordren er din','You rammed Kåre! Grab his crate':'Du rente på Kåre! Ta kassa hans','Kåre rammed you! Crate overboard':'Kåre rente på deg! Kasse av planet','Kåre\u2019s fish is yours! +120 kr':'Fisken til Kåre er din! +120 kr','Kåre wants this order too! Beat him there':'Kåre er ute etter same ordre! Kom først'});
NRX.push([/^Ambulance aboard! Reach (.+) in (\d+) seconds/,'Ambulanse om bord! Nå $1 på $2 sekund'],[/^Patient delivered!/,'Pasienten er framme!'],[/^You beat Solveig!/,'Du slo Solveig!'],[/^Docked\. (.+), but Solveig took half the next lot/,'Framme. $1, men Solveig tok halve neste lass'],[/^Docked at (\S+)! (.+), \+(\d+) seconds/,'Framme på $1! $2, +$3 sekund'],[/^Kåre got there first! New order, \+(\d+) seconds/,'Kåre kom først! Ny ordre, +$1 sekund'],[/^You beat Kåre! \+100 kr, \+(\d+) seconds/,'Du slo Kåre! +100 kr, +$1 sekund'],[/^Kåre wants it too! Beat him to (.+)$/,'Kåre vil òg dit! Kom først til $1']);
if(gm=='ferry')reset();showBest();
mood();$('ln').onclick=()=>{nn=!nn;try{localStorage.nightHaulNN=nn?'1':'0'}catch{}lang();mood();$('go').disabled||($('go').textContent=tr(S.over?'Go again':S.vm?'Start the engine':'Cast off'))};
function start(d){lang();if(d&&d.on)reset({...d,on:false});window.__g={HL,FE,KV,FARM,VN,setVan,gv,set gm(m){gm=m},end,POTS,land,CT,SH,strike,impact,RG,set lv(l){lv=l;WA[0]=LV[l].amp;WA[1]=LV[l].chop;setQ();showBest()},FL,LH,cam,get S(){return S},step,draw,key,reset};let ready;{const go=()=>{$('go').disabled=false;$('go').textContent=tr(d&&d.on?'Carry on':'Cast off')},t0=performance.now(),w=()=>U.tn.value.image&&U.tl.value.image||performance.now()-t0>9000?go():setTimeout(w,50);ready=w}step(.016);const first=()=>{if(first.d)return;first.d=1;draw(.016);const p=$('poster');if(p){p.style.opacity=0;setTimeout(()=>p.remove(),600)}ready();requestAnimationFrame(loop)};R.debug.checkShaderErrors=false;R.setRenderTarget(mainRT);const cp=R.compileAsync?R.compileAsync(scene,cam):Promise.resolve();R.setRenderTarget(null);cp.then(first,first);setTimeout(first,7000)}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({on:S.on&&!S.fm&&!S.vm,left:S.left,time:S.time,boost:S.boost,near:S.near,x:S.x,z:S.z,h:S.h,dmg:S.dmg,got:S.got,t:S.t}));hot?.ready?hot.ready(start):start(hot?.data??{});
}
