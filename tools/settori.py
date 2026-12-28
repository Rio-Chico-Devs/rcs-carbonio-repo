# Genera le pagine dei singoli settori in nuovo-sito/ e i dati SEO di tutto il sito: python3 tools/settori.py
# Per aggiungere un settore basta una voce in SETTORI. Menu e piè di pagina arrivano da settori.html.
import html
import json
import pathlib
import re
import sys

sys.dont_write_bytecode = True
import seo  # noqa: E402

D = pathlib.Path(__file__).resolve().parent.parent / 'nuovo-sito'
# foto: misure del file grande e di quello leggero (-m)
FOTO = {'industria': ((1100, 703), (1001, 640)), 'drone': ((1100, 665), (700, 423)), 'vela': ((539, 900), (400, 668)), 'sport': ((1600, 1067), (960, 640))}
# prodotti: (forma, titolo, uso, misure da precaricare nel configuratore)
SETTORI = {
    'industria': dict(
        voce='Industria', nome='Industria e automazione', breve='Rulli, bracci robotici, cilindri', img='industria', alt='Tecnico in officina con un tubo in carbonio di grande diametro', r=False,
        title='Rulli e tubi in carbonio per l’industria su misura | RCS',
        desc='Rulli in carbonio, tubi per bracci robotici, cilindri e particolari su disegno per macchinari e automazione. Dal prototipo alla serie.',
        h1='Rulli e tubi in carbonio per l’industria', lead='Parti in movimento più leggere hanno meno inerzia: le macchine accelerano meglio e si sollecitano meno.',
        h2='Che cosa produciamo per le macchine',
        voci=[('Rulli industriali', 'Per macchine da stampaggio, laminazione, coating e processi continui.'),
              ('Tubi per bracci robotici', 'Elementi strutturali per robot e manipolatori, dove il peso limita la velocità dei movimenti ripetitivi.'),
              ('Cilindri di precisione', 'Per attuatori, guide lineari e sistemi di movimentazione.'),
              ('Particolari su disegno', 'Componenti per macchinari, linee produttive e automazione, sviluppati sulle tue tavole.')],
        misure=[('Diametri', 'da 8 a 300 mm'), ('Spessori', 'da 1 a 10 mm'), ('Lunghezze', 'fino a 6 metri'), ('Profili', 'tondi, ovali, rettangolari'), ('Lavorazioni', 'taglio CNC, forature, filettature, fresature, scanalature')],
        prodotti=[('tubo', 'Tubo per rulli', 'Ø 120 mm, lungo 1,5 m', 'D=120&s=5&L=1500'), ('tubo', 'Tubo per bracci', 'Ø 80 mm, lungo 1 m', 'D=80&s=3&L=1000'), ('piastra', 'Piastra forata', '200 × 120 mm', 'W=200&H=120&s=6&f=10'), ('disco', 'Disco o flangia', 'Ø 160 mm, foro 50 mm', 'D=160&f=50&s=6')],
        faq=[('Perché un rullo in carbonio invece che in acciaio?', 'Pesa molto meno: a parità di volume la fibra di carbonio pesa circa un quinto dell’acciaio. Con meno inerzia il rullo si avvia e si ferma più facilmente e carica meno supporti e motori.'),
             ('Il carbonio resiste a solventi e agenti chimici?', 'Dipende soprattutto dalla resina e dalla finitura. Indicaci nella richiesta sostanze, temperature e tempi di contatto, così valutiamo la soluzione adatta.'),
             ('Potete replicare un pezzo che oggi è in metallo?', 'Partiamo dal disegno o dal pezzo esistente e valutiamo se conviene. Spesso la geometria va rivista per sfruttare il carbonio invece di copiare il metallo.')]),
    'aerospace': dict(
        voce='Aerospace', nome='Aerospace e droni', breve='Bracci, telai, aste di comando', img='drone', alt='Drone con bracci e piastre in fibra di carbonio', r=True,
        title='Tubi in carbonio per droni e aerospace su misura | RCS',
        desc='Bracci per multirotori, telai per ala fissa, aste di comando, carrelli e supporti in fibra di carbonio per chi costruisce droni e velivoli leggeri.',
        h1='Tubi in carbonio per droni e aerospace', lead='Ogni grammo risparmiato sulla struttura diventa autonomia o carico utile.',
        h2='Che cosa produciamo per chi vola',
        voci=[('Bracci per multirotori', 'Tubi tondi e ovali ad alta rigidità per droni da ripresa, da gara e industriali.'),
              ('Telai per ala fissa', 'Strutture portanti, longheroni e rinforzi.'),
              ('Aste di comando', 'Leveraggi e collegamenti meccanici, dove contano leggerezza e rigidità torsionale.'),
              ('Carrelli e supporti', 'Per atterraggio, gimbal e sensori.'),
              ('Semilavorati per elicotteri leggeri', 'Tubi e particolari su specifica del costruttore.')],
        misure=[('Diametri', 'da 6 a 150 mm'), ('Spessori', 'da 0,5 a 8 mm'), ('Lunghezze', 'fino a 6 metri'), ('Profili', 'tondi, ovali, quadri o su disegno'), ('Lavorazioni', 'taglio CNC, forature, filettature')],
        prodotti=[('tubo', 'Braccio per drone', 'Ø 25 mm, lungo 40 cm', 'D=25&s=1.5&L=400'), ('piastra', 'Piastra centrale', '160 × 160 mm', 'W=160&H=160&s=3&f=5'), ('conico', 'Longherone conico', 'Ø 30-16 mm, lungo 1,2 m', 'D=30&d=16&s=1.5&L=1200'), ('curvo', 'Carrello curvo', 'Ø 16 mm, curva a 90°', 'D=16&s=1.5&R=120&A=90')],
        faq=[('Fornite anche serie di bracci tutti uguali?', 'Sì. Si parte da un prototipo da montare e provare in volo, poi produciamo la quantità concordata sulle specifiche approvate.'),
             ('Meglio un tubo tondo o ovale?', 'Il tondo lavora allo stesso modo in tutte le direzioni ed è il più semplice da fissare. L’ovale può ridurre la resistenza all’aria in una direzione. Lo scegliamo insieme in base al telaio.'),
             ('Mi serve documentazione per un impiego aeronautico: come faccio?', 'Scrivilo subito nella richiesta, con la norma o il capitolato da rispettare. Valutiamo la fattibilità prima di preparare il preventivo.')]),
    'nautica': dict(
        voce='Nautica', nome='Nautica', breve='Alberi, boma, tangoni', img='vela', alt='Barca a vela con albero e boma in fibra di carbonio', r=True,
        title='Alberi, boma e tangoni in carbonio per cantieri | RCS',
        desc='Alberi, boma, tangoni, bompressi e assi timone in fibra di carbonio su misura per cantieri navali, velerie e costruttori.',
        h1='Alberi e tubi in carbonio per la nautica', lead='Meno peso in alto e nessuna ruggine: il carbonio lavora bene anche nell’ambiente salino.',
        h2='Che cosa produciamo per i cantieri',
        voci=[('Alberi e boma', 'Per vela da regata e da crociera.'),
              ('Tangoni e bompressi', 'Dimensionati sul carico che devono reggere.'),
              ('Assi timone', 'E altri componenti strutturali per lo scafo e la coperta.'),
              ('Accessori aftermarket', 'Ricambi e parti su misura per armatori e imbarcazioni da diporto.')],
        misure=[('Diametri', 'da 6 a 300 mm'), ('Lunghezze', 'fino a 6 metri per pezzo'), ('Profili', 'tondi, ovali o su disegno'), ('Laminazione', 'definita insieme al cantiere'), ('Finiture', 'lucida, opaca, trattamenti protettivi')],
        prodotti=[('conico', 'Tubo rastremato', 'Ø 90-60 mm, lungo 6 m', 'D=90&d=60&s=4&L=6000'), ('tubo', 'Tangone', 'Ø 70 mm, lungo 3 m', 'D=70&s=2.5&L=3000'), ('telescopico', 'Asta telescopica', '3 sezioni da 1,5 m', 'D=50&s=2&n=3&L=1500&a=70'), ('tubo', 'Asse timone', 'Ø 60 mm, lungo 1,2 m', 'D=60&s=8&L=1200')],
        faq=[('Il carbonio si rovina con l’acqua salata?', 'La fibra di carbonio non arrugginisce. Va curata la protezione della superficie dal sole e va isolato il contatto diretto con parti in alluminio, che altrimenti possono corrodersi.'),
             ('Quali dati servono per un albero o un tangone?', 'Lunghezza, piano velico o carico previsto, attacchi e attrezzatura da montare. Se hai il disegno del progettista, allegalo alla richiesta.'),
             ('Lavorate con cantieri per forniture ripetute?', 'Sì. Una volta approvato il primo pezzo, le specifiche restano la base per le produzioni successive.')]),
    'sport': dict(
        voce='Sport', nome='Articoli sportivi', breve='Bastoni, pagaie, telai', img='sport', alt='Atleta in gara con bastoni in fibra di carbonio', r=False,
        title='Tubi in carbonio per attrezzature sportive | RCS',
        desc='Tubi in carbonio per bastoni da sci e skiroll, pagaie, telai e attrezzi. Forniture su misura per produttori di articoli sportivi.',
        h1='Tubi in carbonio per attrezzature sportive', lead='Forniamo tubi ai produttori di attrezzature, sviluppati anche con gli atleti che li usano in gara.',
        h2='Che cosa produciamo per i marchi sportivi',
        voci=[('Sci di fondo e skiroll', 'Tubi per bastoni leggeri e rigidi, che trasmettono bene la spinta.'),
              ('Kayak e canoa', 'Tubi per pagaie, con la flessione adatta alla disciplina.'),
              ('Ciclismo', 'Telai, mozzi e componenti: il settore da cui siamo partiti nel 2005.'),
              ('Altre discipline', 'Trekking, attrezzi da palestra e accessori per sport acquatici.')],
        misure=[('Diametri', 'da 6 a 300 mm'), ('Spessori', 'da 0,5 a 10 mm'), ('Lunghezze', 'fino a 6 metri'), ('Rigidità', 'definita in base all’attrezzo'), ('Finiture', 'lucida o opaca')],
        prodotti=[('conico', 'Bastone da sci', 'Ø 16-10 mm, lungo 1,5 m', 'D=16&d=10&s=1&L=1500'), ('tubo', 'Tubo per pagaia', 'Ø 30 mm, lungo 2 m', 'D=30&s=1.5&L=2000'), ('telescopico', 'Bastone da trekking', '3 sezioni da 50 cm', 'D=20&s=1&n=3&L=500&a=70'), ('tubo', 'Tubo per telaio', 'Ø 35 mm, lungo 60 cm', 'D=35&s=1.5&L=600')],
        faq=[('Fornite tubi per un marchio, in serie?', 'Sì. Definiamo insieme diametro, rigidità, peso e finitura, provi il prototipo sull’attrezzo e poi avviamo la produzione delle quantità concordate.'),
             ('Si può scegliere quanto flette il tubo?', 'Sì, entro i limiti della geometria: orientamento delle fibre, spessore e diametro cambiano la risposta. Descrivici l’uso e il comportamento che cerchi.'),
             ('Vendete anche attrezzi finiti?', 'Il nostro lavoro principale è produrre tubi e componenti per chi costruisce attrezzature. Se hai un progetto particolare, scrivici lo stesso.')]),
}
e = html.escape
base = (D / 'settori.html').read_text(encoding='utf8')
corpo = re.search(r'<body>.*?(?=<main )', base, re.S)[0].replace('aria-current="page"', 'aria-current="true"')
piede = re.search(r'<footer>.*?</footer>', base, re.S)[0]


def tessera(k, s):
    w, h = FOTO[s['img']][1]
    return f'''    <a class="tessera{' r' if s['r'] else ''}" href="{k}.html"><img src="img/{s['img']}-m.webp" alt="" loading="lazy" width="{w}" height="{h}"><h3>{s['nome']}</h3><p>{s['breve']}</p></a>'''


for k, s in SETTORI.items():
    prev = f'preventivo.html#p=custom&amp;s={k}'
    ld = [{'@context': 'https://schema.org', '@type': 'Service', 'name': s['h1'], 'description': s['desc'], 'areaServed': 'IT', 'url': seo.SITO + f'/{k}.html', 'provider': {'@type': 'Organization', '@id': seo.ID, 'name': 'RCS Carbonio', 'url': seo.SITO + '/'}},
          {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': d, 'acceptedAnswer': {'@type': 'Answer', 'text': r}} for d, r in s['faq']]}]
    nl = '\n'
    w, h = FOTO[s['img']][0]
    (D / f'{k}.html').write_text(f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>{e(s['title'])}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="{e(s['desc'])}">
<!-- seo --><!-- /seo -->
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
{corpo}<main id="contenuto" tabindex="-1">
<section class="testata">
  <div class="cornice">
    <img class="on{' r' if s['r'] else ''}" src="img/{s['img']}.webp" alt="{e(s['alt'])}" width="{w}" height="{h}" fetchpriority="high">
    <div class="racconta vetro">
      <a class="indietro" href="settori.html">Tutti i settori</a>
      <h1>{re.sub(r' (per|e|in) ', r' \1&nbsp;', s['h1'])}</h1>
      <p>{s['lead']}</p>
      <a class="btn" href="{prev}">Chiedi una fornitura</a>
    </div>
  </div>
</section>

<section class="blocco" id="applicazioni">
  <h2>{s['h2']}</h2>
  <div class="voci">
{nl.join(f'    <div><h3>{t}</h3><p>{p}</p></div>' for t, p in s['voci'])}
  </div>
</section>

<section class="blocco" id="prodotti-settore">
  <h2>Parti da un prodotto</h2>
  <p class="lead">Scegline uno: si apre in 3D con misure di esempio, che puoi cambiare.</p>
  <div class="tessere forme">
{nl.join(f'    <a class="tessera r" href="index.html#p={p}&amp;{e(q)}"><img src="img/p-{p}.webp" alt="" loading="lazy" width="280" height="200"><h3>{t}</h3><p>{m}</p></a>' for p, t, m, q in s['prodotti'])}
  </div>
</section>

<section class="blocco" id="misure">
  <h2>Misure e lavorazioni</h2>
  <dl class="tabella">
{nl.join(f'    <div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in s['misure'])}
    <div><dt>Quantità</dt><dd>dal prototipo alla grande serie</dd></div>
  </dl>
</section>

<section class="blocco" id="domande">
  <h2>Domande frequenti</h2>
  <div class="faq">
{nl.join(f'    <details><summary>{d}</summary><p>{r}</p></details>' for d, r in s['faq'])}
  </div>
</section>

<section class="blocco" id="altri">
  <h2>Altri settori</h2>
  <div class="tessere tre">
{nl.join(tessera(j, x) for j, x in SETTORI.items() if j != k)}
  </div>
</section>
</main>
{piede}
<script src="dati.js"></script>
</body>
</html>
''', encoding='utf8')
seo.scrivi({k: s['nome'] for k, s in SETTORI.items()})
print('Pagine create:', ', '.join(SETTORI))
