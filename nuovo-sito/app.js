// Pagina Prodotti: scelta della forma e pannello delle misure. Il pezzo in 3D e' in pezzo.js
{
// I pulsanti sono gia' nell'HTML, scritti da tools/seo.py: si rifanno solo se dati.js ha prodotti diversi
if ($$('#scelta [data-tipo]').map(b => b.dataset.tipo).join() !== Object.keys(PRODOTTI).join()) $('#scelta').innerHTML = Object.entries(PRODOTTI).map(([k, p]) => `<button type="button" data-tipo="${k}"><img src="img/p-${k}.webp" alt="" width="92" height="66">${p.nome}</button>`).join('');

/* ---- Pannello ---- */
// La scelta si scrive anche nell'indirizzo: tornando indietro o ricaricando le misure restano
let dopo; const indirizzo = () => { clearTimeout(dopo); if (stato.scelto && location.hash !== codice()) try { history.replaceState(null, '', codice()); } catch (e) {} };
document.addEventListener('click', e => { if (e.target.closest('a')) indirizzo(); }, true);
const aggiorna = () => {
  const p = PRODOTTI[stato.tipo], g = p.vol(val()) / 1000 * DENSITA;
  $('#peso').textContent = g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, g < 10 ? 1 : 0) + ' g';
  $$('[data-fin]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fin === stato.fin));
  ricorda(); clearTimeout(dopo); dopo = setTimeout(indirizzo, 400);
};
let attesa; const ricalcola = () => { aggiorna(); cancelAnimationFrame(attesa); attesa = requestAnimationFrame(Pezzo.modello); };
const campo = k => PRODOTTI[stato.tipo].campi.find(f => f.k === k), scritto = n => String(n).replace('.', ',');
// Caselle di testo e non type=number: li' un browser non italiano legge 2,5 come 25.
// Si legge quello che chi compila voleva scrivere: 1.250 - 1 250 - 1,5 m - 80 cm - Ø50
const letto = (t, f) => {
  const m = t.replace(/(\d)[\s'’]+(?=\d{3}(?!\d))/g, '$1').match(/(-?\d[\d.,]*)\s*([a-z]*)/i); if (!m) return NaN;
  const n = m[1].replace(/[.,]+$/, ''), u = m[2].toLowerCase(), k = f.u !== 'mm' ? 1 : /^(cm|cent)/.test(u) ? 10 : /^(m|mt|metr[oi])$/.test(u) ? 1000 : 1;
  const segni = n.match(/[.,]/g) || [], p = n.split(/[.,]/), mila = +p.join(''), dec = segni.length ? +(p.slice(0, -1).join('') + '.' + p[p.length - 1]) : +n;
  const va = x => x * k >= f.min && x * k <= f.max, gruppi = segni.length && new Set(segni).size === 1 && !/^-?0/.test(n) && p.slice(1).every(x => x.length === 3);
  // "1.250" puo' essere milleduecentocinquanta o uno virgola venticinque: vale quello possibile per questa misura
  return (gruppi && (segni.length > 1 || va(mila) || !va(dec)) ? mila : dec) * k;
};
const riempi = r => { const a = +r.min, b = +r.max; r.style.setProperty('--p', (b > a ? (r.value - a) / (b - a) * 100 : 0) + '%'); }; // numeri, non testi: "300" > "6" e' falso
let fuori = null; // [campo, lato] dell'ultimo valore corretto: a chi l'ha scritto va detto
const mostraCampi = attivo => { // attivo: la casella in cui si sta scrivendo, da non toccare
  const v = { ...stato.v[stato.tipo] }, chieste = stato.v[stato.tipo], L = limiti(stato.tipo, v);
  $$('#campi .campo').forEach(b => {
    const r = b.querySelector('[type=range]'), t = b.querySelector('[type=text]'), p = b.querySelector('.limite'), k = r.dataset.k, l = L[k], u = campo(k).u;
    r.min = l.min; r.max = l.max; r.value = v[k]; riempi(r); if (t !== attivo) t.value = scritto(v[k]);
    const lato = l.maxPer && chieste[k] >= l.max ? 'max' : l.minPer && chieste[k] <= l.min ? 'min' : fuori && fuori[0] === k ? fuori[1] : '';
    const testo = lato && l[lato] ? `${lato === 'max' ? 'Massimo' : 'Minimo'} ${nf(l[lato], 2)}${u === '°' || u === '%' ? u : u && ' ' + u}${l[lato + 'Per'] || (k === 'a' ? '' : `. ${lato === 'max' ? 'Di più' : 'Di meno'}? Scrivicelo`)}` : '';
    if (p.textContent !== testo) p.textContent = testo;
  });
};
const scrivi = (k, n, attivo) => {
  const l = limiti(stato.tipo, { ...stato.v[stato.tipo] })[k]; fuori = n > l.max ? [k, 'max'] : n < l.min ? [k, 'min'] : null;
  stato.v[stato.tipo][k] = tonda(campo(k), Math.min(l.max, Math.max(l.min, n))); stato.scelto = true;
  if (k === 'a') Pezzo.unisci(); // l'apertura si vede solo a sezioni unite
  mostraCampi(attivo); ricalcola();
};
const imposta = (e, fine) => {
  const i = e.target, k = i.dataset.k; if (!k) return; if (i.type === 'range') return scrivi(k, +i.value);
  const n = letto(i.value, campo(k)); if (fine) return isNaN(n) ? mostraCampi() : scrivi(k, n); // vuoto o illeggibile: torna la misura di prima
  const l = limiti(stato.tipo, { ...stato.v[stato.tipo] })[k]; if (n >= l.min && n <= l.max) scrivi(k, n, i); // mentre si scrive si aspetta un valore possibile
};
const passo = (k, n) => { const s = campo(k).step, x = val()[k] / s; scrivi(k, +(((n > 0 ? Math.floor(x + 1e-6) : Math.ceil(x - 1e-6)) + n) * s).toFixed(2)); }; // va ai valori tondi
const apri = tipo => {
  stato.tipo = tipo; const p = PRODOTTI[tipo];
  $('#nome').textContent = p.nome; $('#desc').textContent = p.desc;
  $('#campi').innerHTML = p.campi.map(f => { const a = `data-k="${f.k}" aria-label="${f.nome}${f.u ? ', ' + f.u : ''}"`; return `<div class="campo"><span>${f.nome}${f.u ? `<span class="un">, ${f.u}</span>` : ''}</span><span class="num"><button type="button" class="piu" data-passo="-1" aria-label="Diminuisci: ${f.nome}">−</button><input type="text" inputmode="decimal" autocomplete="off" ${a}><button type="button" class="piu" data-passo="1" aria-label="Aumenta: ${f.nome}">+</button><span class="u">${f.u}</span></span><input type="range" ${a} step="${f.step}"><p class="limite" role="status"></p></div>`; }).join('');
  $$('[data-tipo]').forEach(b => { const on = b.dataset.tipo === tipo; b.setAttribute('aria-pressed', on); if (on) { const s = $('#scelta'); s.scrollTo({ left: b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: fermo ? 'auto' : 'smooth' }); } });
  Pezzo.nuovo(); fuori = null; mostraCampi(); ricalcola();
};
const c0 = $('#campi'); let tocco = null, tieni = 0, ripetuti = 0;
c0.addEventListener('input', e => imposta(e)); c0.addEventListener('change', e => imposta(e, true));
c0.addEventListener('keydown', e => { const v = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (v && e.target.type === 'text') { e.preventDefault(); passo(e.target.dataset.k, v); } });
const diChi = b => b.parentElement.querySelector('input').dataset.k;
c0.addEventListener('pointerdown', e => {
  const i = e.target, b = i.closest('.piu'); tocco = i.type === 'range' ? [i.dataset.k, stato.v[stato.tipo][i.dataset.k], stato.scelto, prendi('rcs')] : null; ripetuti = 0;
  if (!b || e.button) return; // tenendo premuto + o - la misura corre
  const avanti = () => { ripetuti++; passo(diChi(b), b.dataset.passo * (ripetuti > 14 ? 5 : 1)); tieni = setTimeout(avanti, 90); }; tieni = setTimeout(avanti, 420);
});
['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, () => clearTimeout(tieni)));
// se il dito stava scorrendo la pagina, il cursore toccato torna com'era e il prodotto non risulta scelto
c0.addEventListener('pointercancel', () => { if (!tocco) return; const [k, n, s, m] = tocco; tocco = null; requestAnimationFrame(() => { stato.v[stato.tipo][k] = n; stato.scelto = s; metti('rcs', m); fuori = null; mostraCampi(); ricalcola(); }); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) { stato.scelto = true; apri(b.dataset.tipo); }
  if (b.dataset.passo) { if (ripetuti && e.detail) ripetuti = 0; else passo(diChi(b), +b.dataset.passo); }
  if (b.id === 'condividi') condividi(b, location.href.split('#')[0] + codice(''), `${PRODOTTI[stato.tipo].nome} in carbonio, RCS Carbonio`);
  if (b.dataset.fin) { stato.fin = b.dataset.fin; stato.scelto = true; ricalcola(); }
});

addEventListener('hashchange', () => { if (!leggi(location.hash)) return; if (stato.tipo === 'custom') riprendi(); apri(stato.tipo); });
apri(stato.tipo);
}
