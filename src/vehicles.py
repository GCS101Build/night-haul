"""Builds the vehicles into site/models.js, next to the houses from fleet4.py: python3 vehicles.py [name ...]"""
import re,sys,vkit
from vkit import finish,wheelmodel
import vroad
def low(f,q): vkit.Q=q;f();vkit.Q=1.0
JOBS={'truck':lambda:(vroad.truck(),finish('truck',4000,1.1,.3))[1],'car1':lambda:(vroad.car(1),finish('car1',4000,1.0,.35))[1],'car2':lambda:(vroad.car(2),finish('car2',4000,1.0,.35))[1],
 'wheel':lambda:(wheelmodel(),finish('wheel',8000,.3,0))[1],'wheel2':lambda:(wheelmodel(True,tread=.007),finish('wheel2',8000,.3,0))[1],'car1_lo':lambda:(low(lambda:vroad.car(1),.3),finish('car1_lo',4000,1,0,16))[1],'car2_lo':lambda:(low(lambda:vroad.car(2),.3),finish('car2_lo',4000,1,0,16))[1],'wheel2_lo':lambda:(low(lambda:(vkit.tube((-.12,0,0),(.12,0,0),.39,vkit.TYRE,40),vkit.tube((-.128,0,0),(.128,0,0),.23,vkit.ALU,30)),.35),finish('wheel2_lo',8000,.3,0,8))[1],'lamp':lambda:(low(vroad.lamp,.7),finish('lamp',4000,.8,0))[1],'crate':lambda:(vroad.crate(),finish('crate',8000,.4,0))[1]}
import vsea;JOBS.update(vsea.JOBS)
if __name__=='__main__':
    p='site/models.js';s=open(p).read()
    for k in sys.argv[1:] or JOBS:
        n,d=JOBS[k]();i=re.search(r'^%s:\{.*\},?$'%n,s,re.M);t=n+':'+d
        if i: s=s[:i.start()]+t+(',' if s[i.end()-1]==',' else '')+s[i.end():]
        else: s=s.replace('window.FLEET={\n','window.FLEET={\n'+t+',\n')
        open(p,'w').write(s)
    print(len(s)//1024,'KB in all')
