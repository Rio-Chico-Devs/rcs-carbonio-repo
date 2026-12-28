// Pagina Settori
{
const SETTORI = [
  { nome: 'Sport', img: 'sport.webp', testo: 'Sci di fondo, skiroll, pagaie e telai da bici.', vai: ['conico', 'tubo'] },
  { nome: 'Aerospace', img: 'drone.webp', r3d: 1, testo: 'Bracci per droni, telai e componenti strutturali. Diametri da 6 a 150 mm.', vai: ['tubo', 'piastra'] },
  { nome: 'Nautica', img: 'vela.webp', r3d: 1, testo: 'Alberi, boma e tangoni per la vela.', vai: ['conico', 'telescopico'] },
  { nome: 'Industria', img: 'industria.webp', testo: 'Rulli, bracci robotici e cilindri. Diametri da 8 a 300 mm.', vai: ['tubo', 'disco'] }
];
$('#settoriNav').innerHTML = SETTORI.map((s, i) => `<button data-i="${i}" aria-pressed="${!i}">${s.nome}</button>`).join('');
$('#nastro').innerHTML = SETTORI.map(s => `<article class="carta${s.r3d ? ' r3d' : ''}"><img src="img/${s.img}" alt="" loading="lazy"><div class="vetro"><h3>${s.nome}</h3><p>${s.testo}</p><div class="vai">${s.vai.map(k => `<a href="index.html#p=${k}">${PRODOTTI[k].nome}</a>`).join('')}</div></div></article>`).join('');

const nastro = $('#nastro'), carte = $$('.carta'), tasti = $$('#settoriNav button');
const vaiA = i => nastro.scrollTo({ left: carte[i].offsetLeft - carte[0].offsetLeft, behavior: fermo ? 'auto' : 'smooth' });
let bloccato = 0; const segna = i => tasti.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
tasti.forEach((b, i) => b.onclick = () => { bloccato = Date.now() + 700; segna(i); vaiA(i); });
const quale = () => { const x = nastro.scrollLeft; if (x + nastro.clientWidth >= nastro.scrollWidth - 4) return carte.length - 1; return carte.reduce((m, k, i) => Math.abs(k.offsetLeft - carte[0].offsetLeft - x) < Math.abs(carte[m].offsetLeft - carte[0].offsetLeft - x) ? i : m, 0); };
nastro.addEventListener('scroll', () => { if (Date.now() > bloccato) segna(quale()); }, { passive: true });
nastro.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vaiA(Math.max(0, Math.min(carte.length - 1, quale() + d))); } });
}
