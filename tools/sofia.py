# Sofia Sans per i testi, accanto ai titoli in Teko. Tutto e' scritto nel file: nel CSS i Safari meno recenti ignorano queste correzioni.
# Uso (serve fonttools[woff]): python3 tools/sofia.py ORIGINALE.woff2 USCITA.woff2
#   originale: pacchetto npm @fontsource-variable/sofia-sans, file sofia-sans-latin-wght-normal.woff2
import io
import sys
from fontTools import varLib
from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, SourceDescriptor
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem
from fontTools.varLib.instancer import instantiateVariableFont

# I pesi 400-700 del CSS vanno da 382 a 730 dell'originale: cosi' il testo ha lo stesso grigio di Inter, non piu' scuro.
ESTREMI = 382, 730
CURVA = [(400, 0), (500, 346), (600, 686), (700, 1000)]  # peso nel CSS, posizione fra i due estremi in millesimi
MINUSCOLE = .54   # altezza delle minuscole rispetto al corpo: nell'originale e' .488, troppo piccola accanto a Teko
SOTTO = 240       # spazio sotto la riga; quello sopra e' maiuscole + SOTTO, cosi' le scritte stanno al centro dei pulsanti


def ricarica(f):
    f.flavor = None
    f.save(b := io.BytesIO())
    return TTFont(b)


src, dst = sys.argv[1:3]
ds, asse = DesignSpaceDocument(), AxisDescriptor(tag='wght', name='Weight', minimum=400, default=400, maximum=700, map=CURVA)
ds.addAxis(asse)
for posto, vero in zip((0, 1000), ESTREMI):
    f = instantiateVariableFont(TTFont(src), {'wght': vero})
    del f['STAT']
    ds.addSource(SourceDescriptor(font=ricarica(f), location={'Weight': posto}, name=str(posto), familyName='Sofia', styleName=str(posto)))
t = ricarica(varLib.build(ds)[0])
if 'STAT' in t:
    del t['STAT']

# Niente legature: "fi" perderebbe il puntino della i, e nel sito c'e' in finitura, profili, officina
o = Options()
o.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum']
o.name_IDs, o.notdef_outline = ['*'], True
s = Subsetter(o)
s.populate(unicodes=t.getBestCmap())
s.subset(t)

base = t['head'].unitsPerEm
scale_upem(t, round(base * MINUSCOLE / (t['OS/2'].sxHeight / base)))
t['head'].unitsPerEm = base
h, m = t['hhea'], t['OS/2']
sopra = m.sCapHeight + SOTTO
h.ascent, h.descent, h.lineGap = sopra, -SOTTO, 0
m.sTypoAscender, m.sTypoDescender, m.sTypoLineGap = sopra, -SOTTO, 0
m.usWinAscent, m.usWinDescent = sopra, SOTTO
m.fsSelection |= 128
for i, v in {1: 'Sofia Sans RCS', 2: 'Regular', 4: 'Sofia Sans RCS', 6: 'SofiaSansRCS-Regular', 16: 'Sofia Sans RCS', 17: 'Regular',
             10: 'Derivato da Sofia Sans: pesi 400-700 ritarati, glifi ingranditi, metriche verticali adattate, senza legature.',
             13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1.', 14: 'https://openfontlicense.org'}.items():
    t['name'].setName(v, i, 3, 1, 0x409)
t.flavor = 'woff2'
t.save(dst)
print(dst, 'minuscole', m.sxHeight, 'maiuscole', m.sCapHeight, 'sopra', sopra)
