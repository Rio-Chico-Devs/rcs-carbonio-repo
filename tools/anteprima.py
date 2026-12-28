# Crea l'anteprima del nuovo sito (pagine dentro una cornice): python3 tools/anteprima.py CARTELLA_OUTPUT
import pathlib
import re
import shutil
import sys

SRC = pathlib.Path(__file__).resolve().parent.parent / 'nuovo-sito'
OUT = pathlib.Path(sys.argv[1])
shutil.copytree(SRC, OUT, dirs_exist_ok=True)

PONTE = '''<script>{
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

# Versioni da confrontare: sostituiscono la sezione solo nell'anteprima
prove = SRC / 'prove' / 'atleti.html'
if prove.exists():
    az = OUT / 'azienda.html'
    az.write_text(re.sub(r'<section class="blocco due-col" id="atleti">.*?</section>', lambda _: prove.read_text(encoding='utf8'), az.read_text(encoding='utf8'), flags=re.S), encoding='utf8')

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
