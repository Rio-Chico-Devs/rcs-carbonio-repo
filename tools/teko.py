# Teko ingrandito del 132% e con metriche verticali su misura, scritte nel file: nel CSS i Safari meno recenti le ignorano.
# Le lettere originali sono fatte di pezzi sovrapposti (la o ne ha quattro): uniti, altrimenti alcuni browser scuriscono i bordi dove si toccano.
# Uso (servono fonttools[woff] e skia-pathops): python3 tools/teko.py ORIGINALE.woff2 USCITA.woff2 PESO   con l'originale di Google Fonts
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.ttLib.scaleUpem import scale_upem
src,dst,peso=sys.argv[1:4]; K=1.32
t=TTFont(src); base=t['head'].unitsPerEm; assert base==1000
removeOverlaps(t)
scale_upem(t,round(base*K)); t['head'].unitsPerEm=base
A,Dn=round(1000*.80*K),round(1000*.18*K)
h,o=t['hhea'],t['OS/2']; h.ascent,h.descent,h.lineGap=A,-Dn,0
o.sTypoAscender,o.sTypoDescender,o.sTypoLineGap=A,-Dn,0; o.usWinAscent,o.usWinDescent=A,Dn; o.fsSelection|=128
n=t['name']
for i,v in {1:'Teko RCS',2:'Regular',4:f'Teko RCS {peso}',6:f'TekoRCS-{peso}',16:'Teko RCS',17:str(peso)}.items(): n.setName(v,i,3,1,0x409)
n.setName('Derivato da Teko: glifi ingranditi del 132% e metriche verticali adattate. Licenza SIL Open Font License 1.1.',10,3,1,0x409)
t.flavor='woff2'; t.save(dst); print(dst,A,-Dn,t['OS/2'].sCapHeight)
