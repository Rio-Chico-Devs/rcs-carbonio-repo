# Saira per i testi, accanto ai titoli in Teko. Tutto e' scritto nei file: nel CSS i Safari meno recenti ignorano queste correzioni.
# Un file per peso, non uno variabile: i browser piu' vecchi non applicano i pesi dei caratteri variabili.
# Uso (servono fonttools[woff] e skia-pathops, che unisce i pezzi sovrapposti delle lettere): python3 tools/saira.py ORIGINALE.woff2 nuovo-sito/fonts
#   originale: pacchetto npm @fontsource-variable/saira, file saira-latin-wght-normal.woff2
import io
import sys
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont

# peso nel CSS: peso dell'originale. Cosi' il testo resta di un grigio riposante e il grassetto non e' troppo nero accanto a Teko.
PESI = {400: 415, 500: 490, 600: 560}
MINUSCOLE = .54   # altezza delle minuscole rispetto al corpo: nell'originale e' .51, un po' piccola accanto a Teko
SOTTO = 240       # spazio sotto la riga; quello sopra e' maiuscole + SOTTO, cosi' le scritte stanno al centro dei pulsanti

src, cartella = sys.argv[1], Path(sys.argv[2])
for peso, vero in PESI.items():
    f = instantiateVariableFont(TTFont(src), {'wght': vero}, overlap=OverlapMode.REMOVE)
    del f['STAT']
    f.flavor = None
    f.save(b := io.BytesIO())
    t = TTFont(b)

    # Niente legature: "fi" perderebbe il puntino della i, e nel sito c'e' in finitura, profili, officina
    o = Options()
    o.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum']
    o.name_IDs, o.notdef_outline = ['*'], True
    s = Subsetter(o)
    s.populate(unicodes=t.getBestCmap())
    s.subset(t)

    base, g, c = t['head'].unitsPerEm, t['glyf'], t.getBestCmap()
    scale_upem(t, round(base * MINUSCOLE / (g[c[ord('x')]].yMax / base)))
    t['head'].unitsPerEm = base
    h, m, maiuscole = t['hhea'], t['OS/2'], t['glyf'][c[ord('H')]].yMax
    sopra = maiuscole + SOTTO
    h.ascent, h.descent, h.lineGap = sopra, -SOTTO, 0
    m.sTypoAscender, m.sTypoDescender, m.sTypoLineGap = sopra, -SOTTO, 0
    m.usWinAscent, m.usWinDescent = sopra, SOTTO
    m.fsSelection |= 128
    m.usWeightClass = peso
    for i, v in {1: f'Saira RCS {peso}', 2: 'Regular', 3: f'Saira RCS {peso}', 4: f'Saira RCS {peso}', 6: f'SairaRCS-{peso}', 16: 'Saira RCS', 17: str(peso),
                 10: 'Derivato da Saira: pesi ritarati, glifi ingranditi, metriche verticali adattate, senza legature.',
                 13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1.', 14: 'https://openfontlicense.org'}.items():
        t['name'].setName(v, i, 3, 1, 0x409)
    t.flavor = 'woff2'
    dst = cartella / f"saira-rcs{'' if peso == 400 else f'-{peso}'}.woff2"
    t.save(dst)
    print(dst.name, dst.stat().st_size, 'byte, minuscole', t['glyf'][c[ord('x')]].yMax, 'maiuscole', maiuscole, 'sopra', sopra, 'glifi', len(t.getGlyphOrder()))
