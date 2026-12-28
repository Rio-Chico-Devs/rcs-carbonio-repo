# Crea l'anteprima del nuovo sito (pagine dentro una cornice): python3 tools/anteprima.py CARTELLA_OUTPUT
import pathlib
import re
import shutil
import sys

SRC = pathlib.Path(__file__).resolve().parent.parent / 'nuovo-sito'
OUT = pathlib.Path(sys.argv[1])
shutil.copytree(SRC, OUT, dirs_exist_ok=True)

PONTE = '''<style>
@font-face{font-family:Manrope;font-weight:200 800;src:url(prove/font/manrope.woff2)}
@font-face{font-family:Inter;font-weight:400;src:url(prove/font/inter-regular.woff2)}
@font-face{font-family:Inter;font-weight:500;src:url(prove/font/inter-500.woff2)}
@font-face{font-family:Inter;font-weight:600;src:url(prove/font/inter-600.woff2)}
@font-face{font-family:Inter;font-weight:700;src:url(prove/font/inter-700.woff2)}
#car{font-weight:600;font-size:17px}#carte{position:fixed;z-index:30;top:calc(78px + var(--alto));left:50%;translate:-50%;width:min(300px,calc(100% - 20px));padding:8px;border-radius:26px;background:#fffffff2}#carte[hidden]{display:none}
#carte button{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:52px;padding:0 16px;border-radius:19px;font-size:20px;font-weight:600}#carte small{font:400 13px system-ui,sans-serif;color:var(--soft)}#carte [aria-pressed=true]{background:#0073b71a;color:var(--blu)}
</style>
<script>{
// Confronto tra font: solo nell'anteprima
const F = [['Geist', 'consigliato'], ['Manrope', 'più morbido'], ['Inter', 'quello di prima']], c = document.createElement('button'), m = document.createElement('div');
const usa = n => { document.documentElement.style.setProperty('--font', n); m.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === n)); try { localStorage.setItem('font', n); } catch (e) {} };
c.id = 'car'; c.className = 'tondo'; c.textContent = 'Aa'; c.setAttribute('aria-label', 'Prova un altro font'); m.id = 'carte'; m.className = 'vetro'; m.hidden = true;
m.innerHTML = F.map(([n, d]) => `<button data-f="${n}" style="font-family:${n}">${n}<small>${d}</small></button>`).join('');
document.querySelector('.top .tel').before(c); document.body.append(m);
c.onclick = () => { m.hidden = !m.hidden; }; m.onclick = e => { const b = e.target.closest('button'); if (b) usa(b.dataset.f); };
document.addEventListener('click', e => { if (!m.contains(e.target) && e.target !== c) m.hidden = true; });
let s = 'Geist'; try { s = localStorage.getItem('font') || s; } catch (e) {} usa(F.some(f => f[0] === s) ? s : 'Geist');
}</script>
<script>{
const h = document.querySelector('.top .tel'), b = document.createElement('button');
b.className = 'tondo'; b.id = 'full'; b.setAttribute('aria-label', 'Schermo intero');
b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
if (document.fullscreenEnabled) h.before(b);
b.onclick = () => parent.postMessage({ schermo: 1 }, '*');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'), m = a && a.getAttribute('href').match(/^([a-z]+)\\.html(#.*)?$/);
  if (m) { e.preventDefault(); parent.postMessage({ vai: m[1], conf: m[2] || '' }, '*'); }
});
}</script>
</body>'''

for f in SRC.glob('*.html'):
    t = f.read_text(encoding='utf8').replace('</body>', PONTE)
    t = re.sub(r'index\.html', 'home.html', t)
    (OUT / f.name.replace('index', 'home')).write_text(t, encoding='utf8')
s = (OUT / 'settori.js').read_text(encoding='utf8').replace('index.html', 'home.html')
(OUT / 'settori.js').write_text(s, encoding='utf8')

(OUT / 'index.html').write_text('''<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>RCS Carbonio, nuovo sito</title>
<meta name="claude:search" content="Prototipo del nuovo sito RCS Carbonio, bianco in stile vetro e pensato per il telefono. Prodotti con anteprima 3D e misure regolabili, una pagina per ogni settore, azienda e preventivo con il prodotto scelto già compilato.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#fff}body{box-sizing:border-box;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}iframe{display:block;border:0;width:100%;height:100%}</style></head>
<body><iframe title="Sito RCS Carbonio" src="about:blank"></iframe><script>{
const pagine = ['home', 'settori', 'industria', 'aerospace', 'nautica', 'sport', 'azienda', 'preventivo'], f = document.querySelector('iframe'); let conf = '';
const mostra = () => { const p = location.hash.slice(1); f.contentWindow.location.replace(new URL((pagine.includes(p) ? p : 'home') + '.html' + conf, location.href.split('#')[0])); };
addEventListener('hashchange', mostra);
addEventListener('message', e => {
  if (e.source !== f.contentWindow || !e.data) return;
  if (e.data.schermo) { const r = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); r?.catch(() => {}); }
  if (pagine.includes(e.data.vai)) { conf = e.data.conf; if (location.hash.slice(1) === e.data.vai) mostra(); else location.hash = e.data.vai; }
});
mostra();
}</script></body></html>
''', encoding='utf8')
