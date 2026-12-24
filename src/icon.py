"""Draws the app icon: python3 icon.py [a|b|c]. Writes ../icons/{180,192,512}.png, or previews to /tmp/ic_*.png with no argument."""
import sys,io
from PIL import Image
from playwright.sync_api import sync_playwright
def svg(top,bot,boat,win,w1,w2,moon):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bot}"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>
    {f'<circle cx="226" cy="262" r="70" fill="{moon}"/>' if moon else ''}
    <g transform="translate(-72 -96) scale(1.15) rotate(-7 512 620)" fill="{boat}"><path d="M196 566 H640 Q742 562 846 486 Q830 640 742 790 H300 Q216 700 196 566Z"/><path d="M372 536 V392 Q372 372 392 372 H588 Q604 372 610 388 L650 536Z"/><rect x="348" y="342" width="284" height="34" rx="17"/><rect x="452" y="176" width="26" height="176" rx="13"/><path d="M465 214 L770 506" stroke="{boat}" stroke-width="20" fill="none"/>
    <g fill="{win}"><rect x="408" y="414" width="76" height="66" rx="12"/><path d="M508 414 H574 Q582 414 585 422 L604 480 H520 Q508 480 508 468Z"/></g></g>
    <path d="M0 764 C110 684 196 684 300 764 S500 844 604 764 S812 684 906 764 S1000 826 1024 822 V1024 H0Z" fill="{w1}"/></svg>'''
D={'a':svg('#123247','#0b2130','#f6f4ec','#ffb647','#1f6276','#174c5e','#ffd28a'),'b':svg('#f2a24b','#e0693c','#fff8ec','#7a2c1e','#1b4a5c','#12384a',None),'c':svg('#ffffff','#f3f4f3','#14394b','#ffb647','#2b8198','#1d6479',None)}
def draw(k):
    with sync_playwright() as p:
        b=p.chromium.launch();g=b.new_page(viewport={'width':1024,'height':1024});g.set_content(f'<body style="margin:0">{D[k]}');return Image.open(io.BytesIO(g.screenshot())).convert('RGB')
if len(sys.argv)>1:
    m=draw(sys.argv[1])
    for n in(180,192,512): m.resize((n,n),Image.LANCZOS).save(f'../icons/{n}.png',optimize=True)
else:
    for k in D: draw(k).save(f'/tmp/ic_{k}.png')
