// Prodotti e configurazione, condivisi da tutte le pagine
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const nf = (n, d = 1) => n.toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: false });
const DENSITA = 1.55; // g/cm³, valore tipico: da confermare in officina

/* ---- Contenuti: aggiungere o togliere un modulo = una riga qui ---- */
const c = (k, nome, min, max, step, val, u = 'mm', zero) => ({ k, nome, min, max, step, val, u, zero }); // zero: che cosa scrivere quando vale 0
const area = (D, s) => { const i = Math.max(0, D - 2 * s); return Math.PI / 4 * (D * D - i * i); };
// mostra: quanto e' lungo il pezzo disegnato (uno molto lungo e sottile non si vedrebbe). sigla: le misure in breve
const PRODOTTI = {
  tubo: { nome: 'Tubo dritto', desc: 'Sezione tonda costante, fino a\xa06\xa0metri.', campi: [c('D', 'Diametro esterno', 6, 300, 1, 40), c('s', 'Spessore', .5, 10, .5, 2), c('L', 'Lunghezza', 50, 6000, 10, 1000)], vol: v => area(v.D, v.s) * v.L, mostra: v => Math.min(v.L, v.D * 9), sigla: v => `Ø ${nf(v.D, 2)} × ${nf(v.s, 2)} × ${nf(v.L, 2)} mm` },
  conico: { nome: 'Tubo conico', desc: 'Il diametro cambia da un capo all’altro.', campi: [c('D', 'Diametro maggiore', 6, 300, 1, 50), c('d', 'Diametro minore', 6, 300, 1, 24), c('s', 'Spessore', .5, 10, .5, 2), c('L', 'Lunghezza', 50, 6000, 10, 1200)], vol: v => { let t = 0; for (let i = 0; i < 50; i++) t += area(v.D + (v.d - v.D) * (i + .5) / 50, v.s); return t / 50 * v.L; }, mostra: v => Math.min(v.L, Math.max(v.D, v.d) * 9), sigla: v => `Ø ${nf(v.D, 2)}-${nf(v.d, 2)} × ${nf(v.s, 2)} × ${nf(v.L, 2)} mm` },
  curvo: { nome: 'Tubo curvo', desc: 'Raggio e angolo di curva a scelta.', campi: [c('D', 'Diametro esterno', 6, 150, 1, 40), c('s', 'Spessore', .5, 10, .5, 2), c('R', 'Raggio di curva', 50, 1500, 5, 160), c('A', 'Angolo', 10, 180, 1, 90, '°')], vol: v => area(v.D, v.s) * v.R * v.A * Math.PI / 180, sigla: v => `Ø ${nf(v.D, 2)} × ${nf(v.s, 2)} mm, raggio ${nf(v.R, 2)} mm, ${nf(v.A, 2)}°` },
  telescopico: { nome: 'Telescopico', desc: 'Sezioni che scorrono una dentro l’altra.', campi: [c('D', 'Diametro esterno', 20, 150, 1, 50), c('s', 'Spessore', .5, 4, .5, 2), c('n', 'Sezioni', 2, 5, 1, 3, ''), c('L', 'Lunghezza sezione', 50, 2000, 10, 400), c('a', 'Apertura', 0, 100, 1, 70, '%')], vol: v => { let t = 0; for (let i = 0; i < v.n; i++) t += area(Math.max(0, v.D - 2 * i * (v.s + .25)), v.s) * v.L; return t; }, mostra: v => Math.min(v.L, v.D * 4), sigla: v => `Ø ${nf(v.D, 2)} × ${nf(v.s, 2)} mm, ${v.n} sezioni da ${nf(v.L, 2)} mm` },
  piastra: { nome: 'Piastra', desc: 'Rettangolare, con o senza fori.', campi: [c('W', 'Larghezza', 20, 1000, 5, 160), c('H', 'Altezza', 20, 1000, 5, 100), c('s', 'Spessore', .5, 20, .5, 4), c('f', 'Foro ai 4 angoli', 0, 50, 1, 8, 'mm', 'senza fori')], vol: v => (v.W * v.H - Math.PI * v.f * v.f) * v.s, sigla: v => `${nf(v.W, 2)} × ${nf(v.H, 2)} × ${nf(v.s, 2)} mm, ${v.f ? `fori Ø ${nf(v.f, 2)} mm` : 'senza fori'}` },
  disco: { nome: 'Disco', desc: 'Piastra rotonda, con o senza foro centrale.', campi: [c('D', 'Diametro', 20, 1000, 5, 140), c('f', 'Foro centrale', 0, 900, 1, 40, 'mm', 'senza foro'), c('s', 'Spessore', .5, 20, .5, 4)], vol: v => Math.PI / 4 * (v.D ** 2 - v.f ** 2) * v.s, sigla: v => `Ø ${nf(v.D, 2)} × ${nf(v.s, 2)} mm, ${v.f ? `foro Ø ${nf(v.f, 2)} mm` : 'senza foro'}` }
};

/* ---- Limiti che dipendono dalle altre misure: [campo, lato, valore, spiegazione] ---- */
const giu = n => Math.floor(n * 10 + 1e-6) / 10, conD = v => ` con diametro ${nf(v.D, 2)} mm`; // un tubo ha sempre un foro di almeno 1 mm
const LIMITI = {
  tubo: [['s', 'max', v => giu((v.D - 1) / 2), conD]],
  conico: [['d', 'max', v => v.D, () => ', come il diametro maggiore'], ['s', 'max', v => giu((v.d - 1) / 2), v => ` con diametro minore ${nf(v.d, 2)} mm`]],
  curvo: [['s', 'max', v => giu((v.D - 1) / 2), conD], ['R', 'min', v => Math.ceil(v.D * .15) * 5, conD]],
  // le sezioni devono entrare una nell'altra, con 0,25 mm di gioco per lato
  telescopico: [['s', 'max', v => giu((v.D / 2 - .5 - (v.n - 1) * .25) / v.n), v => ` con ${v.n} sezioni`]],
  piastra: [['f', 'max', v => Math.floor(Math.min(v.W, v.H) * .2), () => ' con questi lati']],
  disco: [['f', 'max', v => v.D - 10, conD]]
};
// Riporta v dentro i limiti e dice quali sono: { campo: { min, max, minPer, maxPer } }
const limiti = (tipo, v) => {
  const L = Object.fromEntries(PRODOTTI[tipo].campi.map(f => [f.k, { min: f.min, max: f.max }]));
  for (const [k, lato, n, perche] of LIMITI[tipo] || []) {
    const x = n(v), l = L[k]; if (lato === 'max' ? x < l.max : x > l.min) { l[lato] = x; l[lato + 'Per'] = perche(v); }
    v[k] = Math.min(l.max, Math.max(l.min, v[k]));
  }
  return L;
};

/* ---- Configurazione scelta: viaggia nell'indirizzo (#p=tubo&D=40...) e resta per la visita ---- */
const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const grande = matchMedia('(min-width:900px) and (min-height:481px)'); // impaginazione da computer, come nel CSS
const stato = { tipo: 'tubo', fin: 'lucida', v: {}, scelto: false, settore: '' }; // v: misure chieste; scelto: falso finche' chi visita non sceglie qualcosa
for (const k in PRODOTTI) stato.v[k] = Object.fromEntries(PRODOTTI[k].campi.map(f => [f.k, f.val]));
// Le misure valide: sono queste che si vedono nel pannello, si disegnano in 3D e arrivano nella richiesta
const val = () => { const v = { ...stato.v[stato.tipo] }; limiti(stato.tipo, v); return v; };
const tonda = (f, n) => f.u === 'mm' || f.u === '°' ? +n.toFixed(2) : Math.round(n); // sezioni e apertura: solo numeri interi
const dati = () => {
  const v = val();
  return PRODOTTI[stato.tipo].campi.filter(f => f.k !== 'a').map(f => f.zero && !v[f.k] ? f.zero : f.u ? `${f.nome.toLowerCase()} ${nf(v[f.k], 2)}${f.u === '°' ? '°' : ' ' + f.u}` : `${v[f.k]} ${f.nome.toLowerCase()}`).join(', ') + `, finitura ${stato.fin}`;
};
const codice = (settore = stato.settore) => '#' + new URLSearchParams({ ...(stato.tipo === 'custom' ? { p: 'custom' } : { p: stato.tipo, fin: stato.fin, ...val() }), ...(settore && { settore }) });
const leggi = h => {
  const q = new URLSearchParams(h.slice(1)), p = q.get('p') || '';
  if (p !== 'custom' && !Object.keys(PRODOTTI).includes(p)) return false;
  stato.tipo = p; stato.settore = q.get('settore') || '';
  if (p !== 'custom') {
    stato.fin = q.get('fin') === 'opaca' ? 'opaca' : 'lucida';
    PRODOTTI[p].campi.forEach(f => { const n = parseFloat(q.get(f.k)); if (!isNaN(n)) stato.v[p][f.k] = tonda(f, Math.min(f.max, Math.max(f.min, n))); });
  }
  return stato.scelto = true;
};
// Memoria della scheda: rcs = scelta per il preventivo, rcs-ultimo = ultime misure viste nel configuratore
const metti = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, prendi = k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
// I link con data-conf portano con se' il prodotto scelto; data-conf="industria" aggiunge il settore
const ricorda = () => {
  $$('[data-conf]').forEach(a => { const s = a.dataset.conf; a.setAttribute('href', a.getAttribute('href').split('#')[0] + (stato.scelto || a.closest('.pannello') ? codice(s || undefined) : s ? '#p=custom&settore=' + s : '')); });
  if (!stato.scelto) return;
  metti('rcs', codice()); if (stato.tipo !== 'custom') metti('rcs-ultimo', codice());
};
const dimentica = () => { stato.scelto = false; stato.settore = ''; metti('rcs', ''); try { history.replaceState(null, '', location.pathname); } catch (e) {} ricorda(); };
if (!leggi(location.hash)) leggi(prendi('rcs'));
ricorda();

/* ---- Tutte le pagine ---- */
// Nella stampa le risposte alle domande si leggono tutte
let chiuse = [];
addEventListener('beforeprint', () => { chiuse = [...$$('details:not([open])')]; chiuse.forEach(d => { d.open = true; }); });
addEventListener('afterprint', () => { chiuse.forEach(d => { d.open = false; }); });
// Senza svh (iPhone prima di iOS 15.4, Android vecchi) l'altezza visibile la misura il sito
if (!(window.CSS && CSS.supports('height:1svh'))) document.documentElement.style.setProperty('--vh', innerHeight / 100 + 'px');
// Toccare nel menu la pagina in cui si e' gia' riporta in cima, senza ricaricarla
document.addEventListener('click', e => {
  const a = e.target.closest('.top a, .tab a'), via = u => u.host + u.pathname.replace(/index\.html$/, '');
  if (!a || !a.host || via(a) !== via(location) || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); scrollTo({ top: 0, behavior: fermo ? 'auto' : 'smooth' });
});
// Su iPhone lo stile dei pulsanti premuti (:active, per esempio - e +) funziona solo se la pagina ascolta il tocco
document.addEventListener('touchstart', () => {}, { passive: true });
// Col dito non si passa sopra le icone social: si accendono quando le si tocca, e una dopo l'altra la prima volta che compaiono
const social = $$('.social a'), accendi = (a, si, fra = 0) => setTimeout(() => a.classList.toggle('su', si), fra);
social.forEach(a => { a.addEventListener('pointerdown', () => a.classList.add('su')); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) a.addEventListener(e, () => accendi(a, false, 300)); });
if (social.length && !fermo && matchMedia('(hover:none)').matches && window.IntersectionObserver) new IntersectionObserver((viste, o) => {
  if (!viste[0].isIntersecting) return; o.disconnect();
  social.forEach((a, i) => { accendi(a, true, 200 + i * 180); accendi(a, false, 950 + i * 180); });
}, { rootMargin: '0px 0px -90px', threshold: .9 }).observe(social[0].parentNode);
