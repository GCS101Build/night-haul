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
