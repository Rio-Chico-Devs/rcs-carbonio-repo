// Prodotti e configurazione, condivisi da tutte le pagine
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const nf = (n, d = 1) => n.toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: false });
const DENSITA = 1.55; // g/cm³, valore tipico: da confermare in officina

/* ---- Contenuti: aggiungere o togliere un modulo = una riga qui ---- */
const c = (k, nome, min, max, step, val, u = 'mm') => ({ k, nome, min, max, step, val, u });
const area = (D, s) => { const i = Math.max(0, D - 2 * s); return Math.PI / 4 * (D * D - i * i); };
const PRODOTTI = {
  tubo: { nome: 'Tubo dritto', desc: 'Sezione tonda costante, fino a 6 metri.', campi: [c('D', 'Diametro esterno', 6, 300, 1, 40), c('s', 'Spessore', .5, 10, .5, 2), c('L', 'Lunghezza', 50, 6000, 10, 1000)], vol: v => area(v.D, v.s) * v.L },
  conico: { nome: 'Tubo conico', desc: 'Il diametro cambia da un capo all’altro.', campi: [c('D', 'Diametro maggiore', 6, 300, 1, 50), c('d', 'Diametro minore', 6, 300, 1, 24), c('s', 'Spessore', .5, 10, .5, 2), c('L', 'Lunghezza', 50, 6000, 10, 1200)], vol: v => { let t = 0; for (let i = 0; i < 50; i++) t += area(v.D + (v.d - v.D) * (i + .5) / 50, v.s); return t / 50 * v.L; } },
  curvo: { nome: 'Tubo curvo', desc: 'Raggio e angolo di curva a scelta.', campi: [c('D', 'Diametro esterno', 6, 150, 1, 40), c('s', 'Spessore', .5, 10, .5, 2), c('R', 'Raggio di curva', 50, 1500, 5, 160), c('A', 'Angolo', 10, 180, 1, 90, '°')], vol: v => area(v.D, v.s) * v.R * v.A * Math.PI / 180 },
  telescopico: { nome: 'Telescopico', desc: 'Sezioni che scorrono una dentro l’altra.', campi: [c('D', 'Diametro esterno', 20, 150, 1, 50), c('s', 'Spessore', .5, 4, .5, 2), c('n', 'Sezioni', 2, 5, 1, 3, ''), c('L', 'Lunghezza sezione', 50, 2000, 10, 400), c('a', 'Apertura', 0, 100, 1, 70, '%')], vol: v => { let t = 0; for (let i = 0; i < v.n; i++) t += area(Math.max(0, v.D - 2 * i * (v.s + .25)), v.s) * v.L; return t; } },
  piastra: { nome: 'Piastra', desc: 'Rettangolare, con o senza fori.', campi: [c('W', 'Larghezza', 20, 1000, 5, 160), c('H', 'Altezza', 20, 1000, 5, 100), c('s', 'Spessore', .5, 20, .5, 4), c('f', 'Foro ai 4 angoli', 0, 50, 1, 8)], vol: v => (v.W * v.H - Math.PI * v.f * v.f) * v.s },
  disco: { nome: 'Disco', desc: 'Piastra rotonda, con o senza foro centrale.', campi: [c('D', 'Diametro', 20, 1000, 5, 140), c('f', 'Foro centrale', 0, 900, 1, 40), c('s', 'Spessore', .5, 20, .5, 4)], vol: v => Math.PI / 4 * (v.D ** 2 - v.f ** 2) * v.s }
};

// Telescopico: lo spessore massimo con cui tutte le sezioni entrano una nell'altra
const spessoreMax = v => Math.min(4, Math.max(.5, Math.floor((v.D / 2 - .5 - (v.n - 1) * .25) / v.n * 2) / 2));

/* ---- Configurazione scelta: viaggia nell'indirizzo (#p=tubo&D=40...) e resta per la visita ---- */
const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const stato = { tipo: 'tubo', fin: 'lucida', v: {}, scelto: false, settore: '' }; // scelto: falso finche' chi visita non sceglie qualcosa
for (const k in PRODOTTI) stato.v[k] = Object.fromEntries(PRODOTTI[k].campi.map(f => [f.k, f.val]));
const val = () => {
  const v = { ...stato.v[stato.tipo] };
  if (stato.tipo === 'conico' || stato.tipo === 'tubo' || stato.tipo === 'curvo') v.s = Math.min(v.s, Math.min(v.D, v.d || v.D) / 2);
  if (stato.tipo === 'disco') v.f = Math.min(v.f, v.D - 10);
  if (stato.tipo === 'curvo') v.R = Math.max(v.R, v.D * .75);
  if (stato.tipo === 'piastra') v.f = Math.min(v.f, Math.min(v.W, v.H) * .2);
  return v;
};

const dati = () => { const v = val(); return PRODOTTI[stato.tipo].campi.filter(f => f.k !== 'a').map(f => `${f.nome.toLowerCase()} ${nf(v[f.k])}${f.u === '°' ? '°' : f.u ? ' ' + f.u : ''}`).join(', ') + `, finitura ${stato.fin}`; };
const codice = () => '#' + new URLSearchParams(stato.tipo === 'custom' ? { p: 'custom', ...(stato.settore && { s: stato.settore }) } : { p: stato.tipo, fin: stato.fin, ...stato.v[stato.tipo] });
const leggi = h => {
  const q = new URLSearchParams(h.slice(1)), p = q.get('p') || '';
  if (p === 'custom') { stato.tipo = p; stato.settore = q.get('s') || ''; return stato.scelto = true; }
  if (!Object.keys(PRODOTTI).includes(p)) return false;
  stato.tipo = p; stato.fin = q.get('fin') === 'opaca' ? 'opaca' : 'lucida';
  PRODOTTI[p].campi.forEach(f => { const n = parseFloat(q.get(f.k)); if (!isNaN(n)) stato.v[p][f.k] = Math.min(f.max, Math.max(f.min, n)); });
  if (p === 'telescopico') stato.v[p].s = Math.min(stato.v[p].s, spessoreMax(stato.v[p]));
  return stato.scelto = true;
};
const ricorda = () => {
  const c = codice(); $$('[data-conf]').forEach(a => a.setAttribute('href', a.getAttribute('href').split('#')[0] + (stato.scelto || a.closest('.pannello') ? c : '')));
  if (stato.scelto) try { sessionStorage.setItem('rcs', c); } catch (e) {}
};
if (!leggi(location.hash)) try { leggi(sessionStorage.getItem('rcs') || ''); } catch (e) {}
ricorda();

/* ---- Tutte le pagine ---- */
// Senza svh (iPhone prima di iOS 15.4, Android vecchi) l'altezza visibile la misura il sito
if (!(window.CSS && CSS.supports('height:1svh'))) document.documentElement.style.setProperty('--vh', innerHeight / 100 + 'px');
// Toccare nel menu la pagina in cui si e' gia' riporta in cima, senza ricaricarla
document.addEventListener('click', e => {
  const a = e.target.closest('.top a, .tab a'), via = u => u.host + u.pathname.replace(/index\.html$/, '');
  if (!a || !a.host || via(a) !== via(location) || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); scrollTo({ top: 0, behavior: fermo ? 'auto' : 'smooth' });
});
