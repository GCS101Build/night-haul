"""How winnable is the van on Savage? python3 savage.py [runs] : robot runs, and what ended each"""
import sys
sys.argv=['shotv.py','none']+sys.argv[1:]
src=open('shotv.py').read().split("    if 'bot' in sys.argv:")[0]+"    for lv in ('savage',):\n        r=g.evaluate(BOT,[lv,int((sys.argv+['12'])[2])]);print(r)\nfinally: srv.kill()\n"
exec(src)
