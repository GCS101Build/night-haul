"""Makes the copy for the public Claude link in site/claude. Run after build.sh. Models travel inside a script there, because an artifact page can't fetch files."""
import base64,shutil,pathlib,re
S=pathlib.Path(__file__).resolve().parent/'site';D=S/'claude';shutil.rmtree(D,ignore_errors=True);D.mkdir()
for f in('terrain.js','game.js','tnorm.webp','tlight.webp','town.webp','rock.webp','trees.webp','poster.webp'): shutil.copy(S/f,D/f)
(D/'models.js').write_text('window.MODELS="'+base64.b64encode((S/'models.bin').read_bytes()).decode()+'";')
h=(S/'index.html').read_text();a='fetch("models.bin").then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(';assert h.count(a)==1
h=h.replace(a,'Promise.resolve().then(()=>{const b=atob(MODELS),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);MODELS=null;return new Response(new Blob([u]).stream().pipeThrough(')
h=h.replace('<script>window.FLEETP','<script src="models.js"></script>\n<script>window.FLEETP');(D/'index.html').write_text(h)
print(*(f'{f.name} {f.stat().st_size//1024} KB' for f in sorted(D.iterdir())),sep='\n')
