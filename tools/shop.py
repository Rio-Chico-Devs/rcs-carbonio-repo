# Pagina Shop. Si lancia con: python3 tools/settori.py (che chiama questo file). Nomi, testi e prezzi stanno in tools/shop.json.
# Immagini di un bastone in nuovo-sito/img/, con sfondo trasparente (K = la sua chiave in shop.json):
#   b-K.webp            intero in piedi, impugnatura in alto, 350x4560; asse del fusto a 134 px da sinistra    telefono
#   b-K-o.webp, -om     intero sdraiato, impugnatura a sinistra, 4560x350 e la meta'; asse a 216 px dall'alto   computer
#   b-K-t.webp          solo la parte alta, 350x1050                                     scelta del modello su telefono
#   b-K-1, -2, -3.webp  impugnatura, fusto e puntale da vicino, quadrate
#   b-K-l, -ol, -1l, -2l, -3l  le stesse piu' grandi, per la vista a tutto schermo
# Finche' le foto di un modello non ci sono ("foto": false) al loro posto si usa la sagoma: b-sagoma.webp, -o, -om, -t, -1.
import html
import json
import pathlib
import re

import seo

D = pathlib.Path(__file__).resolve().parent.parent / 'nuovo-sito'
DATI = json.loads((pathlib.Path(__file__).resolve().parent / 'shop.json').read_text(encoding='utf8'))
BASTONI = DATI['bastoni']
TITOLO = 'Bastoni in carbonio da sci e da trekking | RCS Carbonio'
DESC = 'Bastoni in carbonio fatti in Italia: Trekking, Gold, Gold Plus e Platinum. Scegli modello e lunghezza e chiedi il prezzo, anche per negozi e sci club.'
LARGO = '(min-width:700px),(min-width:480px) and (max-height:480px)'  # da qui i bastoni stanno sdraiati, come in style.css
PARTI = [('Impugnatura', 'l’impugnatura'), ('Fusto', 'il fusto'), ('Puntale', 'il puntale')]
e = html.escape


def fig(k):
    return f'img/b-{k if BASTONI[k]["foto"] else "sagoma"}'


def ico(n):
    return f'<svg aria-hidden="true"><use href="#i-{n}"/></svg>'


def scelta(k, b):
    return (f'    <a href="#{k}"{" class=on aria-current=true" if k == DATI["primo"] else ""}><span>{b["nome"]}{"" if b["foto"] else "<small><mark>foto in arrivo</mark></small>"}</span><picture><source media="{LARGO}" srcset="{fig(k)}-om.webp 2280w, {fig(k)}-o.webp 4560w" sizes="88vw" width="2280" height="175">'
            f'<img src="{fig(k)}-t.webp" alt="" width="350" height="1050"></picture></a>').replace('class=on aria-current=true', 'class="on" aria-current="true"')


def lente(k, b, n):
    nome, la = PARTI[n]
    testo = b['dettagli'][n]
    return (f'      <figure class="lente l{n + 1}"><button type="button" data-vista="{n + 1}" aria-label="Guarda da vicino {la}, {b["nome"]}"><img src="img/b-{k}-{n + 1}.webp" alt="{nome} del bastone in carbonio RCS {b["nome"]}" loading="lazy" width="680" height="680">{ico("ingrandisci")}</button>'
            f'<figcaption><h3>{nome}</h3>{f"<p>{testo}</p>" if testo else ""}</figcaption></figure>')


def campo(k, sigla, nome, attr, meno, piu):
    i = f'{sigla}-{k}'
    return (f'<div class="campo"><label for="{i}">{nome}</label><span class="num"><button type="button" class="piu" data-passo="-1" aria-label="{meno}">−</button>'
            f'<input type="text" id="{i}" autocomplete="off" {attr}><button type="button" class="piu" data-passo="1" aria-label="{piu}">+</button></span></div>')


def scheda(k, b):
    n = b['nome']
    prezzo = f'<strong>€&nbsp;{b["prezzo"]}</strong> al paio, IVA inclusa' if b['prezzo'] else 'Prezzo su richiesta'
    asta = (f'<button type="button" class="asta" data-vista="0" aria-label="Guarda {n} a tutto schermo"><img src="img/b-{k}.webp" alt="Bastone in carbonio RCS {n}" loading="lazy" width="350" height="4560">{ico("ingrandisci")}</button>\n    <button type="button" class="intero vetro" data-vista="0">{ico("ingrandisci")}Ingrandisci</button>'
            if b['foto'] else '<div class="asta"><img src="img/b-sagoma.webp" alt="" loading="lazy" width="350" height="4560"></div>')
    lenti = '\n    <div class="lenti">\n' + '\n'.join(lente(k, b, i) for i in range(3)) + '\n    </div>' if b['foto'] else ''
    return f'''  <article class="bastone{'' if b['foto'] else ' senza'}" id="{k}"{'' if k == DATI['primo'] else ' hidden'}>
    <div class="ordine vetro">
      <div class="nome"><h2>{n}</h2><p>{b['testo']}</p>{f'<p class="manca"><mark>{b["manca"]}</mark></p>' if b['manca'] else ''}</div>
      <div class="quanto vetro">
        {campo(k, 'cm', 'Lunghezza <small>(cm)</small>', f'inputmode="decimal" data-parte="{b["parte"]}" placeholder="?"', 'Più corto', 'Più lungo')}
        {campo(k, 'n', 'Paia', 'inputmode="numeric" value="1"', 'Un paio in meno', 'Un paio in più')}
        <p class="prezzo">{prezzo}</p>
        <a class="btn largo" href="preventivo.html#b={k}">Aggiungi alla richiesta</a>
      </div>
      <div class="fatta" role="status"></div>
      <p class="dopo">Non sai la lunghezza? Lasciala vuota, la scegliamo insieme. Qui non si paga: ti rispondiamo con prezzo e disponibilità.</p>
      <button type="button" class="manda" data-condividi>{ico('condividi')}<span>Condividi</span></button>
    </div>
    {asta}{lenti}
  </article>'''


def scrivi(base, piede):
    """base: il testo di settori.html, da cui arrivano menu e icone; piede: il pie' di pagina finito"""
    corpo = re.search(r'<body>.*?(?=<main )', base, re.S)[0].replace(' class="qui" aria-current="page"', '').replace('href="shop.html"', 'href="shop.html" class="qui" aria-current="page"')
    casa = (D / 'index.html').read_text(encoding='utf8')
    icone = ''.join(re.search(rf'  <symbol id="i-{n}".*?</symbol>\n', casa)[0] for n in ('ingrandisci', 'chiudi', 'meno', 'piu', 'condividi'))
    corpo = corpo.replace('</svg>\n\n<header', icone + '</svg>\n\n<header', 1)
    assert 'id="i-chiudi"' in corpo and corpo.count('class="qui"') == 2
    piede = piede.replace('href="preventivo.html" data-conf', 'href="preventivo.html#p=custom&amp;settore=sport" data-conf="sport"')
    piede, n = re.subn(r'<h2>.*?</h2><p>.*?</p>', '<h2>Negozi, sci club e marchi</h2><p>Ti servono più paia, o tubi per bastoni con il tuo marchio? Scrivici quantità, misure e tempi.</p>', piede, count=1)
    assert n == 1
    nl = '\n'
    (D / 'shop.html').write_text(f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>{e(TITOLO)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="{e(DESC)}">
<!-- seo --><!-- /seo -->
<link rel="stylesheet" href="style.css">
<noscript><style>.manda,.intero,.quanto .campo,.asta svg,.lente svg,#spia{{display:none}}.bastone[hidden]{{display:grid!important}}.bastone{{scroll-margin-top:90px}}</style></noscript>
</head>
{corpo}<main id="contenuto" tabindex="-1">
<section id="shop" data-primo="{DATI['primo']}">
  <div class="cima">
    <div><h1>Bastoni in&nbsp;carbonio</h1><p>Con il nostro marchio, fatti in&nbsp;Italia. Scegli il modello e guardalo da&nbsp;vicino.</p></div>
    <p id="spia"><span>Passa sul bastone per vederlo da vicino</span><button type="button" class="vetro" data-vista="0">{ico('ingrandisci')}Ingrandisci</button></p>
  </div>
  <nav class="rastrelliera" aria-label="Modelli">
{nl.join(scelta(k, b) for k, b in BASTONI.items())}
  </nav>
{nl.join(scheda(k, b) for k, b in BASTONI.items())}
</section>
</main>
{piede}

<div id="foto" class="ampia" hidden>
  <div class="vista" role="dialog" aria-modal="true" aria-labelledby="fNome" tabindex="-1">
    <div class="tavolo"><img id="fImg" alt="" draggable="false"></div>
    <div class="testa-vista vetro"><div><p id="fNome" class="t"></p><p id="fVista"></p></div><button type="button" id="fChiudi" class="tondo" aria-label="Chiudi la vista grande">{ico('chiudi')}</button></div>
    <div class="zoom vetro"><button type="button" data-zoom="1" aria-label="Ingrandisci">{ico('piu')}</button><button type="button" data-zoom="-1" aria-label="Riduci">{ico('meno')}</button></div>
    <div class="comandi vetro" role="group" aria-label="Che cosa guardare"><span class="modi">{''.join(f'<button type="button" data-parte="{i}" aria-pressed="false">{n}</button>' for i, n in enumerate(['Intero'] + [p[0] for p in PARTI]))}</span></div>
  </div>
</div>
<script src="dati.js"></script>
<script src="shop.js"></script>
</body>
</html>
''', encoding='utf8')
    f = D / 'dati.js'
    riga = lambda c: '{ ' + ', '.join((k if k.isidentifier() else f"'{k}'") + f": '{b[c]}'" for k, b in BASTONI.items()) + ' }'
    figure = '{ ' + ', '.join((k if k.isidentifier() else f"'{k}'") + f": '{k if b['foto'] else 'sagoma'}'" for k, b in BASTONI.items()) + ' }'
    t, n = re.subn(r'const BASTONI = \{.*?\};', lambda _: f"const BASTONI = {riga('nome')}, PREZZI = {riga('prezzo')}, FIGURE = {figure};", f.read_text(encoding='utf8'))
    assert n == 1
    f.write_text(t, encoding='utf8')
