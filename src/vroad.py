"""The fish van and the cars."""
from vkit import *
import vkit
def body(st,mat,arches,room,sec=None,cols=30,rows=44):
    """painted lower body: stations (y, half width, sill height, top height), front to back; returns side(y,z) giving the skin's x"""
    st=sorted(st);sec=sec or [(-.09,0),(-.03,.05),(0,.16),(.008,.42),(.012,.66),(-.006,.86),(-.035,.955),(-.10,1),(-.42,1.025),(-1,1.045)]
    cols=nn(cols,10);rows=nn(rows,14);full=lambda s:[(s[1]+a*(1 if a>-.4 else s[1]) if a>-.99 else 0,s[2]+(s[3]-s[2])*b) for a,b in sec];G=[]
    for i in range(rows+1):
        s=cr(st,(len(st)-1)*i/rows);S=full(s);half=[cr(S,(len(S)-1)*j/cols) for j in range(cols+1)];G.append([(float(x),float(s[0]),float(z)) for x,z in half])
    vs=[];W=2*cols+1
    for r in G: vs+=r+[(-x,y,z) for x,y,z in r[:-1]][::-1]
    f=[[i*W+j,(i+1)*W+j,(i+1)*W+j+1,i*W+j+1] for i in range(rows) for j in range(W-1)]+[[i*W+W-1,(i+1)*W+W-1,(i+1)*W,i*W] for i in range(rows)]+[[j for j in range(W)],[rows*W+j for j in range(W)][::-1]]
    cut(vs,f,mat,[(sg*a,sg*b,y,z,r) for y,z,r,a,b in arches for sg in(1,-1)],PLAST,room)
    A=np.array(G)
    def side(y,z):
        ys=A[:,0,1];i=int(np.clip(np.searchsorted(ys,y)-1,0,len(ys)-2));t=(y-ys[i])/(ys[i+1]-ys[i]);row=A[i]*(1-t)+A[i+1]*t;k=int(cols*.8);return float(np.interp(z,row[:k,2],row[:k,0]))
    return side
def seam(side,P,r=.0065,mat=PLAST,off=.0):
    """a panel gap that follows the curved skin"""
    Z=[]
    for (y,z),(y2,z2) in zip(P,P[1:]):
        n=max(2,int(math.hypot(y2-y,z2-z)/.09));Z+=[(y+(y2-y)*i/n,z+(z2-z)*i/n) for i in range(n)]
    Z.append(P[-1]);pipe([(side(y,z)+off,y,z) for y,z in Z],r,mat,5)
def lens(c,s,rot,led=3,mat=CHROME):
    m=T_(c)@rot;box(c,(s[0],s[1],.05),PLAST,.03,rot);box(m@V((0,0,.012)),(s[0]*.92,s[1]*.86,.05),mat,.025,rot)
    for i in range(led): p=m@V((s[0]*((i+.5)/led-.5)*.8,0,.035));ball(p,s[1]*.27,LAMP,(1,1,.5),10,rot)
    box(m@V((0,0,.045)),(s[0]*.96,s[1]*.92,.03),WIN,.012,rot)
def seat(x,y,z,w=.5):
    box((x,y,z),(w,.52,.16),SEAT,.06);box((x,y-.27,z+.36),(w,.15,.66),SEAT,.07,Rx(.16));box((x,y-.36,z+.79),(w*.55,.1,.2),SEAT,.045,Rx(.1));tube((x-.08,y-.34,z+.6),(x-.08,y-.35,z+.74),.01,CHROME,5);tube((x+.08,y-.34,z+.6),(x+.08,y-.35,z+.74),.01,CHROME,5)
def wheelhouse_wheel(c,r,rot): torus(c,r,.016,PLAST,rot,24,7);m=T_(c)@rot;ball(c,.05,PLAST,(1,1,.4),8,rot);[pipe([c,m@V((math.cos(a)*r,math.sin(a)*r,0))],.012,PLAST,5) for a in(.3,2.84,4.7)]
def truck():
    side=body([(-.12,.985,.42,1.31),(.0,.995,.40,1.33),(.6,1.0,.39,1.33),(1.2,1.0,.39,1.33),(1.75,.995,.39,1.31),(2.05,.985,.40,1.27),(2.38,.968,.42,1.22),(2.6,.94,.46,1.15),(2.70,.90,.50,1.07),(2.735,.83,.56,.98)],WHITE,[(1.72,.39,.475,.55,1.3)],(-.04,1.84,.66,.885,.84))
    A0,A1,C0,C1=(.895,1.80,1.31),(.755,1.05,2.13),(.93,-.05,1.31),(.80,.0,2.15)
    # greenhouse: pillars, roof, glass
    pane([(-.85,1.87,1.325),(.85,1.87,1.325),(.70,1.10,2.12),(-.70,1.10,2.12)],.035,.02,n=8)
    pane([(.62,-.085,1.42),(-.62,-.085,1.42),(-.58,-.05,2.06),(.58,-.05,2.06)],.01,.018)
    def half():
        pane([(.935,.06,1.345),(.905,1.60,1.345),(.772,1.0,2.075),(.822,.09,2.085)],.012,.015,n=7)
        pipe([(.90,1.93,1.27),(.885,1.80,1.34),(.80,1.38,1.80),(.75,1.09,2.10),(.755,.92,2.165)],.034,WHITE,9);pipe([(.93,-.075,1.28),(.88,-.06,1.72),(.80,-.03,2.13)],.042,WHITE,9);pipe([(.75,1.06,2.14),(.785,.6,2.19),(.80,.0,2.165)],.036,WHITE,9)
        pipe([(.915,1.36,1.35),(.79,.94,2.07)],.011,PLAST,5)  # quarter light
        pipe([(.80,1.0,2.185),(.835,.5,2.2),(.84,.0,2.18)],.012,PLAST,5)
        # door, handle, mouldings, filler, indicator, step
        seam(side,[(1.50,1.31),(1.52,.98),(1.36,.80),(1.18,.53),(.12,.50),(.05,.62),(.05,1.31)]);seam(side,[(2.55,1.05),(2.10,1.17),(1.62,1.21),(1.52,1.22)])
        box((side(.32,1.13)+.012,.32,1.13),(.05,.21,.045),PLAST,.02);box((side(.32,1.13)-.004,.32,1.13),(.03,.25,.08),PLAST,.03);tube((side(.17,1.12),.17,1.12),(side(.17,1.12)+.008,.17,1.12),.014,CHROME,8)
        for z in(.70,): pipe([(side(y,z)+.006,y,z) for y in(1.17,.9,.5,.1,-.08)],.026,PLAST,6)
        box((side(1.62,1.0)+.004,1.62,1.02),(.02,.11,.04),AMBER,.008);box((.93,.75,.40),(.16,1.05,.05),PLAST,.02)
        # wheel arch lip and liner
        torus((side(1.72,.86)+.002,1.72,.39),.482,.022,PLAST,Ry(math.pi/2)@Rz(0),26,7,arc=(math.pi*.5+.12-math.pi*.0,math.pi*1.5-.12) if 0 else (math.pi*.52,math.pi*1.48))
        # mirror
        pipe([(.90,1.50,1.40),(1.05,1.56,1.42),(1.13,1.58,1.50)],.018,PLAST,6);pipe([(.87,1.42,1.72),(1.03,1.52,1.74),(1.13,1.58,1.68)],.016,PLAST,6);box((1.17,1.58,1.60),(.17,.10,.34),PLAST,.04);box((1.17,1.526,1.62),(.135,.012,.25),CHROME,.004);box((1.17,1.635,1.70),(.12,.012,.03),AMBER,.004)
        # headlamp and fog lamp
        lens((.70,2.655,.925),(.34,.21),Rx(-math.pi/2+.28)@Rz(0)@Ry(.32));box((.885,2.47,.90),(.05,.10,.11),AMBER,.02,Rz(-.25));lens((.72,2.775,.53),(.17,.09),Rx(-math.pi/2),1)
        # wiper
        pipe([(.10 if 0 else .28,1.93,1.33),(.05,1.82,1.42),(-.28,1.80,1.445)],.009,PLAST,5)
    both(half)
    patch([(-.79,-.05,2.17),(.79,-.05,2.17),(.74,1.09,2.15),(-.74,1.09,2.15)],WHITE,.028,8,.03,GREY)
    for x in(-.45,0,.45): pipe([(x,.05,2.205),(x,.5,2.225),(x,.95,2.205)],.010,WHITE,5)
    # nose: grille, bumper, plate, bonnet line
    box((0,2.69,.885),(.98,.10,.17),PLAST,.03);[box((0,2.742,.83+i*.055),(.94,.02,.014),CHROME if i==1 else GREY,.004) for i in range(3)];box((0,2.735,.985),(1.45,.012,.012),PLAST,0)
    box((0,2.69,.555),(1.86,.26,.28),PLAST,.08,None,(1,.9),4);box((0,2.80,.60),(1.0,.04,.10),ROPE,.015);box((0,2.832,.55),(.54,.014,.12),TRIMW,.004);box((-.245,2.841,.55),(.045,.004,.112),NAVY,0)
    for i,x in enumerate((-.17,-.11,.0,.05,.10,.15,.20)): box((x,2.841,.55),(.028,.004,.072),ROPE,0)
    box((0,2.69,.36),(1.5,.2,.05),PLAST,.02)
    # inside
    box((0,1.52,1.20),(1.68,.60,.24),PLAST,.08);box((0,1.30,1.36),(.42,.16,.14),PLAST,.04);box((0,1.215,1.35),(.24,.012,.13),WARM,.004);box((0,.4,.72),(1.7,2.0,.05),PLAST,0);box((0,-.06,1.0),(1.75,.03,.7),PLAST,0)
    seat(-.45,.42,.92);seat(.48,.42,.92,.62);wheelhouse_wheel(V((-.45,1.02,1.40)),.19,Rx(-1.1));tube((-.45,1.02,1.40),(-.45,1.3,1.25),.03,PLAST,6)
    person({**SIT,'lha':(-.17,.56,.52),'rha':(.17,.56,.52)},(OIL,NAVY,None,SKIN),T_((-.45,.36,.86)),NAVY);torus((.62,1.36,1.37),.07,.012,ORANGE,Rx(.3),12,5)
    # chassis
    def under():
        box((.40,-.4,.60),(.07,4.8,.15),ROPE,.01);pipe([(.62,-.92,.50),(.62,-1.3,.40),(.62,-1.62,.36),(.62,-1.95,.41),(.62,-2.3,.53)],.028,ROPE,5);box((.94,-.88,.63),(.10,.62,.26),PLAST,.03)
        # rear mudguard, flap, light cluster
        vs=[];n=nn(16);[vs.extend([(x,-1.62+math.cos(a)*.46,.39+math.sin(a)*.44) for x in(.74,1.03)]) for a in[math.radians(8+164*i/n) for i in range(n+1)]];add(vs,[[i*2,i*2+1,i*2+3,i*2+2] for i in range(n)],PLAST);box((.885,-2.12,.33),(.29,.018,.34),ROPE,.006);box((.885,-2.131,.20),(.27,.006,.03),TRIMW,0)
        box((.76,-2.80,.63),(.46,.07,.15),PLAST,.02);box((.90,-2.838,.63),(.13,.02,.12),RED,.008);box((.765,-2.838,.63),(.11,.02,.12),AMBER,.008);box((.645,-2.838,.63),(.09,.02,.12),TRIMW,.008);box((1.045,-.62,.83),(.01,.09,.04),AMBER,.003);box((1.045,-2.4,.83),(.01,.09,.04),AMBER,.003)
        pipe([(.5,-2.85,.40),(1.0,-2.85,.40)],.035,GREY,8);tube((.6,-2.84,.42),(.6,-2.75,.6),.022,GREY,6)
    both(under);tube((-.8,-1.62,.39),(.8,-1.62,.39),.045,ROPE,8);ball((0,-1.62,.39),.13,ROPE,(1.1,1,1));tube((-.8,1.72,.39),(.8,1.72,.39),.04,ROPE,8);box((0,.7,.50),(.5,1.3,.22),ROPE,.05);pipe([(-.55,.6,.42),(-.55,-1.0,.42),(-.66,-1.2,.42),(-1.0,-1.24,.36)],.032,RUST,8)
    box((-.05,-2.852,.62),(.52,.012,.12),TRIMW,.004);[box((x,-2.86,.62),(.028,.004,.07),ROPE,0) for x in(-.2,-.14,-.03,.02,.07,.12)]
    # bed: planked floor, aluminium drop sides with grooves and latches
    box((0,-1.50,.80),(2.04,2.62,.05),DECK,.008);box((0,-1.50,.755),(2.08,2.66,.05),GREY,.01)
    for i in range(6): box((0,-.35-i*.46,.71),(2.0,.05,.06),GREY,.008)
    def bed():
        for z,h in((.915,.10),(1.10,.24),(1.285,.10)): box((1.028,-1.50,z),(.03,2.56,h-.008),ALU,.008)
        box((1.028,-1.50,1.345),(.04,2.6,.025),ALU,.01);box((1.028,-1.50,.855),(.04,2.6,.02),ALU,.008)
        for y in(-.20,-2.80): box((1.022,y,1.09),(.065,.065,.56),ALU,.014)
        for y in(-.30,-2.70): box((1.052,y,1.29),(.02,.05,.10),CHROME,.006);tube((1.06,y,1.25),(1.06,y,1.33),.01,CHROME,5)
        for y in(-.5,-1.17,-1.83,-2.5): tube((1.03,y-.05,.845),(1.03,y+.05,.845),.016,CHROME,6);torus((.985,y+.2,.835),.035,.007,CHROME,Ry(math.pi/2),10,5)
    both(bed)
    for z,h in((.915,.10),(1.10,.24),(1.285,.10)): box((0,-2.812,z),(1.98,.03,h-.008),ALU,.008)
    box((0,-2.812,1.345),(1.98,.04,.025),ALU,.01);[box((x,-2.835,1.0),(.05,.02,.24),CHROME,.006) for x in(-.7,0,.7)]
    # headboard with mesh, work lamps, beacon
    pipe([(-.98,-.20,.82),(-.98,-.20,2.28),(-.90,-.20,2.36),(.90,-.20,2.36),(.98,-.20,2.28),(.98,-.20,.82)],.028,GREY,9);tube((-.98,-.2,1.62),(.98,-.2,1.62),.02,GREY,8);box((0,-.20,1.16),(1.94,.02,.62),ALU,.006)
    for i in range(nn(20)): x=-.95+1.9*(i+.5)/nn(20);tube((x,-.2,1.62),(x,-.2,2.35),.005,GREY,4)
    for i in range(nn(7)): z=1.70+i*.65/nn(7);tube((-.97,-.2,z),(.97,-.2,z),.005,GREY,4)
    for x in(-.62,.62): lathe([(.001,-.05),(.05,-.045),(.085,0),(.085,.03),(.075,.03)],PLAST,T_((x,-.24,2.44))@Rx(math.pi/2+.5),14);tube(T_((x,-.24,2.44))@Rx(math.pi/2+.5)@V((0,0,.018)),T_((x,-.24,2.44))@Rx(math.pi/2+.5)@V((0,0,.026)),.074,LAMP,14)
    box((0,.75,2.245),(1.02,.2,.05),PLAST,.02);[box((x,.75,2.30),(.34,.19,.09),AMBER,.035) for x in(-.33,.33)];box((0,.75,2.30),(.28,.17,.08),GREY,.03)
    pipe([(.55,1.0,2.19),(.56,.85,2.5),(.6,.6,2.85)],.005,PLAST,4)
    # slush thrown up on the running gear
def car(kind,lo=False):
    """1: small hatchback, 2: estate"""
    if kind==1:
        w=.875;side=body([(-2.03,.76,.50,.86),(-1.99,.82,.44,.95),(-1.8,.862,.36,1.0),(-1.28,w,.34,1.02),(-.5,w,.33,1.0),(.6,w,.33,.985),(1.05,w,.34,.97),(1.5,.862,.36,.90),(1.85,.825,.40,.80),(2.03,.76,.46,.70),(2.08,.68,.52,.63)],ORANGE,[(y,.34,.40,.45,1.2) for y in(1.35,-1.32)],(-1.86,1.07,.44,.68,.74));zb,zr=.995,1.47
        ws=[(-.72,1.10,.99),(.72,1.10,.99),(.60,.42,1.44),(-.60,.42,1.44)];bk=[(.69,-1.90,1.02),(-.69,-1.90,1.02),(-.58,-1.40,1.42),(.58,-1.40,1.42)];sg=[(.80,-1.62,1.02),(.80,.92,1.0),(.665,.36,1.40),(.66,-1.30,1.41)];piles=(-.42,);ay=(1.35,-1.32)
    else:
        w=.925;side=body([(-2.32,.82,.50,.92),(-2.28,.88,.44,1.02),(-2.05,.915,.37,1.10),(-1.45,w,.35,1.12),(-.5,w,.34,1.10),(.7,w,.34,1.08),(1.25,w,.35,1.05),(1.7,.915,.37,.98),(2.05,.88,.41,.88),(2.24,.81,.48,.77),(2.30,.72,.54,.69)],ORANGE,[(y,.35,.42,.45,1.25) for y in(1.45,-1.45)],(-2.2,1.29,.46,.75,.79));zb,zr=1.09,1.66
        ws=[(-.77,1.32,1.07),(.77,1.32,1.07),(.65,.66,1.60),(-.65,.66,1.60)];bk=[(.74,-2.22,1.12),(-.74,-2.22,1.12),(-.64,-1.92,1.60),(.64,-1.92,1.60)];sg=[(.86,-2.02,1.12),(.86,1.12,1.09),(.715,.60,1.575),(.71,-1.84,1.585)];piles=(-.28,-1.30);ay=(1.45,-1.45)
    B,F=sg[0][1],sg[1][1];Bt,Ft=sg[3][1],sg[2][1]
    pane(ws,.03,.016,n=6);pane(bk,.025,.016);patch([(-ws[2][0]-.03,Bt-.02,zr-.05),(ws[2][0]+.03,Bt-.02,zr-.05),(ws[2][0]+.03,Ft+.04,zr-.05),(-ws[2][0]-.03,Ft+.04,zr-.05)],ORANGE,.035,8,.03,GREY)
    f,b=ay
    def half():
        pane(sg,.018,.012,n=8);x0,x1=sg[1][0],sg[2][0]
        pipe([(x0+.01,F+.18,zb-.05),(x0-.02,F+.05,zb+.03),((x0+x1)/2-.01,(F+Ft)/2+.05,(zb+zr)/2),(x1-.02,Ft+.04,zr-.06),(x1-.02,(Ft+Bt)/2,zr-.028),(x1-.025,Bt,zr-.05),((x0+x1)/2-.03,(B+Bt)/2-.07,(zb+zr)/2),(x0-.04,B-.10,zb+.02)],.036,ORANGE,8)
        for y in piles: tube((x0-.0,y,zb+.01),(x1+.018,y+.05,zr-.07),.028,PLAST,6)
        pipe([(x0+.03,F+.02,zb-.005),(x0+.034,0,zb+.012),(x0+.03,B-.05,zb+.012)],.009,CHROME,5)
        y0=f-.52;seam(side,[(y0,zb-.03),(y0+.02,.72),(y0-.04,.42),(piles[0]+.0,.40),(piles[0],zb-.03)]);seam(side,[(piles[0]-.0,.40),(b+.58,.40),(b+.46,.62),(b+.30,.86),(b+.28,zb-.03)]);seam(side,[(f+.62,.72),(f+.2,.90),(y0+.06,zb-.06)])
        for y in(piles[0]+.18,b+.52): box((side(y,zb-.13)+.012,y,zb-.13),(.03,.18,.032),CHROME if kind==2 else ORANGE,.012)
        pipe([(side(y,.40)+.004,y,.38) for y in(f-.48,0,b+.48)],.03,PLAST,6)
        for y in ay: torus((side(y,.74)+.0,y,.345),.405 if kind==1 else .425,.014,PLAST,Ry(math.pi/2),22,6,arc=(math.pi*.53,math.pi*1.47))
        box((x0+.13,F-.10,zb+.06),(.19,.11,.13),ORANGE,.045);box((x0+.14,F-.158,zb+.06),(.15,.008,.10),CHROME,.003);tube((x0,F-.08,zb),(x0+.08,F-.09,zb+.03),.018,PLAST,6)
        nose=st0=f+.60;lens((w-.26,f+.625 if kind==1 else f+.745,.70 if kind==1 else .775),(.32,.13),Rx(-math.pi/2+.5)@Ry(.42),2);box((w-.20,b-.62 if kind==1 else b-.80,.86 if kind==1 else 1.0),(.24,.09,.15 if kind==1 else .30),RED,.03,Rz(.22));box((w-.29,f+.70 if kind==1 else f+.82,.47),(.15,.05,.06),TRIMW,.02)
        if kind==2: pipe([(.60,.45,zr-.01),(.62,.30,zr+.03),(.62,-1.7,zr+.03),(.60,-1.85,zr-.01)],.014,ALU,6)
        pipe([(.30,F+.22,zb-.02),(.12,F+.12,zb+.04),(-.24,F+.10,zb+.05)],.007,PLAST,4)
    both(half);ny=f+.71 if kind==1 else f+.83;ry_=b-.70 if kind==1 else b-.86
    box((0,ny-.03,.47),(1.22,.12,.17),PLAST,.04);[box((0,ny+.028,.42+i*.05),(1.1,.012,.01),GREY,0) for i in range(3)];box((0,ny-.03,.62),(.62,.06,.05),PLAST,.02);box((0,ny+.0,.625),(.5,.02,.012),CHROME,.004);box((0,ny+.04,.50),(.50,.012,.105),TRIMW,.004)
    box((0,ry_+.05,.46),(1.4,.12,.18),PLAST,.05);box((0,ry_-.02,.80),(.50,.012,.105),TRIMW,.004);[box((x,s*(abs(y)+.008),z),(.03,.004,.06),ROPE,0) for x in(-.17,-.1,0,.06,.12,.18) for s,y,z in((1,ny+.04,.50),(-1,ry_-.02,.80))];tube((-.5,ry_+.1,.32),(-.5,ry_-.04,.32),.026,CHROME,8)
    # inside
    box((0,F-.16,zb-.03),(1.5,.45,.14),PLAST,.05);box((0,-.3,.42),(1.6,3.0,.05),PLAST,0)
    for x in(-.36,.36): seat(x,.12,.62,.48)
    seat(0,b+.45,.66,1.25);wheelhouse_wheel(V((-.36,.52,.98)),.17,Rx(-1.15));person(SIT,(NAVY if kind==1 else RUST,NAVY,None,SKIN),T_((-.36,.02,.54))@M.Scale(.86,4),RUST if kind==1 else None)
    # snow left on the roof and bonnet
    n=nn(12,5);R=[];x1=ws[2][0]-.04
    for k in(0,1):
        for i in range(n+1):
            for j in range(n+1): x=-x1+2*x1*i/n;y=Bt+.03+(Ft-Bt-.02)*j/n;e=min(i,n-i,j,n-j);h=.0 if e==0 else (.045+.03*noise.noise(V((x*3,y*3,kind))))*(min(1,e*.6)+.05);R.append((x+(.04*noise.noise(V((y*4,x,2))) if e==0 else 0),y+(.05*noise.noise(V((x*4,y,5))) if e==0 else 0),zr-.05+.035*4*(i/n*(1-i/n)+j/n*(1-j/n)-(i/n*(1-i/n)*j/n*(1-j/n)))+(h if k else -.01)))
    m=(n+1)**2;add(R[m:],[[i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1] for i in range(n) for j in range(n)],SNOW)
def crate():
    for s in(1,-1): box((s*.30,0,.17),(.025,.84,.34),ORANGE,.01);box((0,s*.41,.17),(.60,.025,.34),ORANGE,.01);box((s*.30,0,.335),(.045,.87,.025),ORANGE,.01);box((0,s*.41,.335),(.63,.045,.025),ORANGE,.01);box((s*.318,0,.27),(.012,.22,.05),PLAST,.004);[box((s*.316,y,.15),(.02,.02,.28),ORANGE,.004) for y in(-.3,-.15,0,.15,.3)];[box((x,s*.426,.15),(.02,.02,.28),ORANGE,.004) for x in(-.2,0,.2)]
    n=nn(14,6);random.seed(5);add([(-.29+.58*i/n,-.4+.8*j/n,.27+.035*noise.noise(V((i*1.3,j*1.3,1)))) for i in range(n+1) for j in range(n+1)],[[i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1] for i in range(n) for j in range(n)],SNOW)
    for x,y,r,s in((-.17,.03,.12,1),(-.02,-.05,-.1,-1),(.14,.04,.2,1)): fishy(T_((x,y,.315))@Rz(r+(math.pi if s<0 else 0)),.62)
def fishy(m,L):
    P=[(-.5,.002,.004),(-.46,.03,.075),(-.40,.045,.10),(-.22,.062,.135),(.0,.066,.14),(.2,.045,.10),(.34,.022,.055),(.42,.014,.05),(.5,.005,.11)];n=nn(10,6);vs=[m@V((math.sin(a)*h*.5*L*1.2,-y*L,math.cos(a)*w*L*.75)) for y,w,h in P for a in[i/n*6.28319 for i in range(n)]];add(vs,[[i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k] for i in range(len(P)-1) for k in range(n)],FISH);ball(m@V((.0,.42*L,.034*L)),.012,ROPE,(1,1,.5),6)
def lamp():
    """street lamp: galvanised pole with a bent arm (forward is +y), old-style head with a ribbed lens, winter on top of it"""
    box((0,0,.02),(.34,.34,.04),METAL,.008);[tube((x,y,.03),(x,y,.09),.018,GREY,6) for x in(-.13,.13) for y in(-.13,.13)]
    lathe([(.115,.03),(.112,.10),(.095,.16),(.093,1.25),(.082,1.32),(.055,5.55)],METAL,n=14)
    box((0,-.093,.78),(.11,.016,.42),GREY,.006);tube((.03,-.10,.93),(.03,-.112,.93),.012,PLAST,6);lathe([(.0835,2.30),(.088,2.31),(.088,2.44),(.0825,2.45)],TRIMW,n=14);[box((x,-.0865,2.375),(.014,.006,.07),ROPE,0) for x in(-.03,0,.03)]
    P=[(0,0,5.5),(0,.02,5.85),(0,.12,6.12),(0,.34,6.32),(0,.72,6.42),(0,1.62,6.47)];pipe([tuple(cr(P,i/12*5)) for i in range(13)],.042,METAL,9);torus((0,0,5.54),.055,.014,METAL,None,14,5)
    n0=mark();lathe([(.001,-.50),(.055,-.48),(.10,-.36),(.165,-.12),(.185,.10),(.15,.36),(.05,.46),(.001,.47)],GREY,FY_,16);f=parts[n0];parts[n0]=([V((p.x,p.y,p.z*(.62 if p.z>0 else .25))) for p in f[0]],f[1],f[2])
    lathe([(.15,.0),(.155,-.03),(.135,-.075),(.08,-.105),(.001,-.115)],LAMP,T_((0,.02,-.02))@M.Diagonal((1,1.9,1,1)),16);torus((0,.02,-.02),.16,.012,PLAST,M.Diagonal((1,1.9,1,1)),20,5)
    move(n0,T_((0,2.02,6.46))@Rx(.06))
    # snow lying on the head and arm, a few icicles, a drift round the foot
    n=nn(9,5)
    def cap(y0,y1,w,z,h):
        vs=[(w*(2*i/n-1)*(1-.5*abs(2*j/n-1)**3),y0+(y1-y0)*j/n,z(y0+(y1-y0)*j/n)+(h*(1-(2*i/n-1)**2)**.6*(1-abs(2*j/n-1)**4)*(1+.35*noise.noise(V((i*.5,j*.8,y0))))-.004)) for i in range(n+1) for j in range(n+1)];add(vs,[[i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1] for i in range(n) for j in range(n)],SNOW)
    cap(1.62,2.44,.15,lambda y:6.52,.10);cap(.30,1.60,.045,lambda y:6.36+.09*min(1,(y-.3)/.7),.06)
    for y,h in((1.70,.16),(1.78,.09),(2.36,.12),(.9,.10),(1.15,.17),(1.32,.07)): tube((.02,y,6.42),(.02,y,6.42-h),.012,35,4,.002)
    vs=[];m=nn(14,7)
    for r,z in((.10,.30),(.28,.20),(.52,.09),(.85,-.08)): vs+=[(math.cos(a)*r*(1+.22*noise.noise(V((math.cos(a),math.sin(a),r*3)))),math.sin(a)*r*(1+.22*noise.noise(V((math.sin(a),math.cos(a),r*2)))),z+.05*noise.noise(V((math.cos(a)*2,math.sin(a)*2,7)))) for a in[i/m*6.28319 for i in range(m)]]
    add(vs,[[k*m+i,k*m+(i+1)%m,(k+1)*m+(i+1)%m,(k+1)*m+i][::-1] for k in range(3) for i in range(m)],SNOW)
FY_=Rx(-math.pi/2)
