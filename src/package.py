"""Turns the built game in src/site into the installable, offline web app at the repository root."""
import re,json,hashlib,shutil,pathlib
R=pathlib.Path(__file__).resolve().parent.parent;S=R/'src/site'
HV=lambda b:hashlib.sha1(b).hexdigest()[:10]
import pack
if (S/'models.js').exists(): pack.pack(S/'models.js',S/'models.bin')
DATA=['terrain.js','models.bin','tnorm.webp','tlight.webp','town.webp','rock.webp','trees.webp','poster.webp']
for f in DATA: shutil.copy(S/f,R/f)
v={f:f'{f}?v={HV((R/f).read_bytes())}' for f in DATA+['lib/three.min.js']+[f'fonts/saira-condensed-latin-{w}-normal.woff2' for w in(500,600,700)]+[f'icons/{n}.png' for n in(180,192,512)]}
g=(S/'game.js').read_text()
for f in DATA[2:-1]:
    assert f"'{f}'" in g,f;g=g.replace(f"'{f}'",f"'{v[f]}'")
(R/'game.js').write_text(g);v['game.js']='game.js?v='+HV(g.encode())
man={'name':'Night Haul','short_name':'Night Haul','id':'./','start_url':'./','scope':'./','display':'standalone','background_color':'#1c2b2d','theme_color':'#1c2b2d','icons':[{'src':v[f'icons/{n}.png'],'sizes':f'{n}x{n}','type':'image/png','purpose':p} for n in(192,512) for p in('any','maskable')]}
(R/'manifest.webmanifest').write_text(json.dumps(man,indent=1));v['manifest.webmanifest']='manifest.webmanifest?v='+HV(json.dumps(man).encode())
h=(S/'index.html').read_text()
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
face=''.join(f"@font-face{{font-family:'Saira Condensed';font-weight:{w};font-display:swap;src:url({v[f'fonts/saira-condensed-latin-{w}-normal.woff2']}) format('woff2')}}" for w in(500,600,700))
head=f'''<meta name="description" content="A stormy night on Voldsfjorden: fish, captain the ferry, or deliver the catch through Volda.">
<meta name="theme-color" content="#1c2b2d"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Night Haul"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="preload" as="script" href="{v['game.js']}"><link rel="manifest" href="{v['manifest.webmanifest']}"><link rel="apple-touch-icon" href="{v['icons/180.png']}"><link rel="icon" href="{v['icons/192.png']}">
<style>{face}#menu #off{{font-size:15px;color:var(--dim);margin:0;position:absolute;right:calc(24px + env(safe-area-inset-right));bottom:calc(52px + env(safe-area-inset-bottom));text-align:right;max-width:9em}}</style>'''
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>',lambda m:head,h);assert n==1
h,n=re.subn(r'https://cdn\.jsdelivr\.net/npm/three@[^"]*',v['lib/three.min.js'],h);assert n==1
h=h.replace('fetch("models.bin")','fetch("'+v['models.bin']+'")')
for f in('terrain.js','game.js'):
    assert h.count(f'src="{f}"')==1,f;h=h.replace(f'src="{f}"',f'src="{v[f]}"')
h,n=re.subn(r'(<p id="keys")',r'<p id="off" role="status"></p>\1',h);assert n==1
i=h.rindex('</body>') if '</body>' in h else len(h)
h=h[:i]+'''<script>
if('serviceWorker'in navigator)addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{let n;try{n=localStorage.nightHaulNN=='1'}catch{}document.getElementById('off').textContent=n?'Klar til bruk utan nett':'Ready to play offline';navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}).catch(()=>{})});
</script>
'''+h[i:]
h=h.replace('poster.webp',v['poster.webp']);assert 'https://' not in re.sub(r'http://www\.w3\.org\S*','',h),'something still loads from the internet'
(R/'index.html').write_text(h)
files=['./?v='+HV(h.encode())]+sorted(v.values());ver=HV(json.dumps(files).encode())
(R/'sw.js').write_text(f'''// built by src/package.py. Saves the whole game on the device; only files that changed are fetched again.
const C='night-haul-{ver}',F={json.dumps(files)};
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(async f=>{{const old=await caches.match(f);if(old)return c.put(f,old);const r=await fetch(f,f[1]=='/'?{{cache:'reload'}}:{{}});if(!r.ok)throw Error(f);return c.put(f,r)}})))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('night-haul-')&&n!=C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;e.respondWith(caches.open(C).then(c=>c.match(r.mode=='navigate'?F[0]:r)).then(m=>m||fetch(r)))}});
''')
print('packaged',ver,round(sum((R/f.split('?')[0]).stat().st_size for f in v.values())/1e6,1),'MB')
