# Dati per i motori di ricerca e la condivisione in tutte le pagine, prodotti gia' scritti nell'HTML della home, robots.txt e sitemap.xml.
# Si lancia con: python3 tools/settori.py   (prima crea le pagine dei settori, poi chiama questo file)
import html
import json
import pathlib
import re

SITO = 'https://www.rcscarbonio.com'  # e' il dominio scritto sull'insegna e sui prodotti: da confermare, si cambia solo qui
D = pathlib.Path(__file__).resolve().parent.parent / 'nuovo-sito'
ID = SITO + '/#azienda'
# pagina: (nome nel percorso, pagina superiore)
PAGINE = {'index': ('RCS Carbonio', None), 'settori': ('Settori', 'index'), 'shop': ('Shop', 'index'), 'azienda': ('Azienda', 'index'), 'preventivo': ('Preventivo', 'index'), 'privacy': ('Privacy e cookie', 'index'), 'termini': ('Termini e condizioni', 'index')}
NASCOSTE = {'privacy', 'termini'}  # si possono aprire, ma non servono nei risultati di Google
GIORNI = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
AZIENDA = {
    '@type': 'LocalBusiness', '@id': ID, 'name': 'RCS Carbonio', 'legalName': 'R.C.S. Rusalen Compositi Sarone', 'url': SITO + '/',
    'logo': SITO + '/img/icona-512.png', 'image': SITO + '/img/condividi.jpg',
    'description': 'Produzione di tubi e componenti in fibra di carbonio su misura per aziende, dal prototipo alla serie.',
    'foundingDate': '2005', 'founder': {'@type': 'Person', 'name': 'Graziano Rusalen'},
    'telephone': '+39 0434 185232', 'email': 'grazianorusalen@live.it',
    'address': {'@type': 'PostalAddress', 'streetAddress': 'Via Santissima 5/D', 'addressLocality': 'Sarone', 'addressRegion': 'PN', 'addressCountry': 'IT'},
    'hasMap': 'https://maps.app.goo.gl/YvM6tNvkMZ1qeHrK8', 'areaServed': {'@type': 'Country', 'name': 'Italia'},
    'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification', 'dayOfWeek': GIORNI, 'opens': a, 'closes': b} for a, b in (('08:00', '12:00'), ('13:30', '17:30'))],
    'knowsAbout': ['tubi in fibra di carbonio', 'componenti in carbonio su disegno', 'materiali compositi'],
}
DATI = json.loads((pathlib.Path(__file__).resolve().parent / 'azienda.json').read_text(encoding='utf8'))


def partita_iva(p):
    c = [int(x) for x in p if x.isdigit()]
    if len(p) != 11 or len(c) != 11 or (sum(c[0::2]) + sum(x * 2 - 9 * (x > 4) for x in c[1::2])) % 10:
        raise SystemExit(f'La partita IVA {p} non e' + "' valida: controlla le 11 cifre in tools/azienda.json")
    return 'IT' + p


if DATI['piva']:
    AZIENDA['vatID'] = partita_iva(DATI['piva'])


# Le icone del sito di prima: (riquadro, disegno). Il riquadro di Facebook e' spostato perche' la f stava piu' in basso delle altre
ICONE = {
    'Facebook': ('-.46 2.09 24 24', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 3.667h-3.533v7.98H9.101z'),
    'Instagram': ('0 0 24 24', 'M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z'),
    'LinkedIn': ('.47 0 24 24', 'M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z'),
    'X': ('0 0 24 24', 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'),
}
PROFILI = {k: v for k, v in DATI['social'].items() if v}
if sicuri := [v for v in PROFILI.values() if v[0] != '?']:
    AZIENDA['sameAs'] = sicuri


def social():
    if not PROFILI:
        return ''
    voci = ''.join(f'<a href="{html.escape(v.lstrip("?"))}" target="_blank" rel="noopener" aria-label="{'X (ex Twitter)' if k == 'X' else k}"><svg viewBox="{ICONE[k][0]}" aria-hidden="true"><path d="{ICONE[k][1]}"/></svg></a>' for k, v in PROFILI.items())
    return f'<nav class="social" aria-label="Social">{voci}</nav>\n    '


def dati(t):
    # <mark> = manca o va confermato (in giallo), <span> = dato definitivo
    def uno(m):
        k, v = m[2], DATI[m[2]]
        testo = html.escape(v.lstrip('?')) or 'da inserire'
        if len(testo) < 20:
            testo = testo.replace(' ', '&nbsp;')  # i dati brevi non si spezzano a fine riga
        if not v or v[0] == '?':
            return f'<mark data-d="{k}">{testo}{" (da&nbsp;confermare)" if v else ""}</mark>'
        return f'<span data-d="{k}">{testo}</span>'
    return re.sub(r'<(mark|span) data-d="(\w+)">.*?</\1>', uno, t)


def url(k):
    return SITO + '/' + ('' if k == 'index' else f'{k}.html')


def percorso(k):
    passi = []
    while k:
        passi.insert(0, k)
        k = PAGINE[k][1]
    return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': PAGINE[p][0], 'item': url(p)} for i, p in enumerate(passi)]}


def testa(k, titolo, desc):
    e = html.escape
    img = f'condividi-{k}.jpg' if (D / f'img/condividi-{k}.jpg').exists() else 'condividi.jpg'
    grafo = [AZIENDA, {'@type': 'WebSite', '@id': SITO + '/#sito', 'url': SITO + '/', 'name': 'RCS Carbonio', 'inLanguage': 'it', 'publisher': {'@id': ID}}] if k == 'index' else [percorso(k)]
    righe = [
        f'<link rel="canonical" href="{url(k)}">',
        f'<meta name="robots" content="{"noindex" if k in NASCOSTE else "index, follow, max-image-preview:large"}">',
        '<meta name="theme-color" content="#f7f9fa">',
        '<meta name="format-detection" content="telephone=no">',
        '<link rel="icon" href="favicon.ico" sizes="32x32">',
        '<link rel="icon" href="img/icona.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="img/icona-180.png">',
        *(f'<link rel="preload" href="fonts/{f}.woff2" as="font" type="font/woff2" crossorigin>' for f in ('teko-v23-latin-600', 'saira-rcs')),
        *(f'<meta property="og:{a}" content="{e(b)}">' for a, b in (
            ('type', 'website'), ('site_name', 'RCS Carbonio'), ('locale', 'it_IT'), ('url', url(k)), ('title', titolo), ('description', desc),
            ('image', f'{SITO}/img/{img}'), ('image:width', '1200'), ('image:height', '630'), ('image:alt', titolo.split(' | ')[0]))),
        '<meta name="twitter:card" content="summary_large_image">',
        '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': grafo}, ensure_ascii=False) + '</script>',
    ]
    return '<!-- seo -->\n' + '\n'.join(righe) + '\n<!-- /seo -->'


def pagina404():
    # Il server la mostra al posto di qualsiasi indirizzo sbagliato, anche in una sottocartella: per questo i percorsi partono da /
    t = (D / 'settori.html').read_text(encoding='utf8')
    t = re.sub(r'<title>.*?</title>', '<title>Pagina non trovata | RCS Carbonio</title>', t)
    t = re.sub(r'<meta name="description".*?>\n', '', t)
    t = re.sub(r'<!-- seo -->.*?<!-- /seo -->', '<meta name="robots" content="noindex">\n<meta name="theme-color" content="#f7f9fa">\n<link rel="icon" href="favicon.ico" sizes="32x32">', t, flags=re.S)
    t = re.sub(r'<main .*?</main>', '''<main id="contenuto" tabindex="-1">
<section class="testo persa">
  <h1>Questa pagina non c’è</h1>
  <p class="lead">L’indirizzo è sbagliato o la pagina è stata spostata. Da qui trovi tutto:</p>
  <p class="vai"><a class="btn" href="index.html">Vedi i prodotti</a><a class="btn chiaro" href="settori.html">Settori</a><a class="btn chiaro" href="preventivo.html">Chiedi un preventivo</a></p>
</section>
</main>''', t, flags=re.S)
    t = t.replace(' class="qui" aria-current="page"', '').replace(' data-conf', '')
    t = re.sub(r'((?:href|src)=")(?!https?:|tel:|mailto:|#|/)', r'\1/', t).replace('"/index.html"', '"/"')
    (D / '404.html').write_text(t, encoding='utf8')


def scrivi(settori):
    PAGINE.update({k: (nome, 'settori') for k, nome in settori.items()})
    for k in PAGINE:
        f = D / f'{k}.html'
        t = dati(f.read_text(encoding='utf8'))
        titolo = html.unescape(re.search(r'<title>(.*?)</title>', t)[1])
        desc = html.unescape(re.search(r'<meta name="description" content="(.*?)"', t)[1])
        t = re.sub(r'<!-- seo -->.*?<!-- /seo -->', lambda _: testa(k, titolo, desc), t, flags=re.S)
        if k == 'index':
            prodotti = re.findall(r"^  (\w+): \{ nome: '([^']+)', desc: '([^']+)'", (D / 'dati.js').read_text(encoding='utf8'), re.M)
            bottoni = ''.join(f'<button type="button" data-tipo="{p}" aria-pressed="{str(not i).lower()}"><img src="img/p-{p}.webp" alt="" width="92" height="66">{n}</button>' for i, (p, n, _) in enumerate(prodotti))
            t = re.sub(r'<!-- prodotti -->.*?<!-- /prodotti -->', lambda _: f'<!-- prodotti -->{bottoni}<!-- /prodotti -->', t, flags=re.S)
            # le domande frequenti si scrivono una volta sola, nella pagina
            faq = [{'@type': 'Question', 'name': html.unescape(d), 'acceptedAnswer': {'@type': 'Answer', 'text': html.unescape(r).replace('\xa0', ' ')}} for d, r in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', t)]
            t = re.sub(r'<!-- faq -->.*?<!-- /faq -->', lambda _: '<!-- faq --><script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': faq}, ensure_ascii=False) + '</script><!-- /faq -->', t, flags=re.S)
        f.write_text(t, encoding='utf8')
    pagina404()
    (D / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {SITO}/sitemap.xml\n', encoding='utf8')
    (D / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{url(k)}</loc></url>\n' for k in PAGINE if k not in NASCOSTE) + '</urlset>\n', encoding='utf8')
    print('Dati SEO scritti per', SITO)
