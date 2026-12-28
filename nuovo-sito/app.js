{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const nf = (n, d = 1) => n.toLocaleString('it-IT', { maximumFractionDigits: d });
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
const SETTORI = [
  { nome: 'Sport', img: 'sport.webp', testo: 'Sci di fondo, skiroll, pagaie e telai da bici.', vai: ['conico', 'tubo'] },
  { nome: 'Aerospace', img: 'drone.webp', r3d: 1, testo: 'Bracci per droni, telai e componenti strutturali. Diametri da 6 a 150 mm.', vai: ['tubo', 'piastra'] },
  { nome: 'Nautica', img: 'vela.webp', r3d: 1, testo: 'Alberi, boma e tangoni per la vela.', vai: ['conico', 'telescopico'] },
  { nome: 'Industria', img: 'industria.webp', testo: 'Rulli, bracci robotici e cilindri. Diametri da 8 a 300 mm.', vai: ['tubo', 'disco'] }
];
const STORIA = [['2005', 'Telai per bici da competizione'], ['2008', 'Componenti per il ciclo'], ['2011', 'Mole e rulli per l’industria'], ['2014', 'Aeronautica e droni'], ['2018', 'Vela da regata']];

/* ---- Stato ---- */
const stato = { tipo: 'tubo', fin: 'lucida', v: {}, form: {} };
for (const k in PRODOTTI) stato.v[k] = Object.fromEntries(PRODOTTI[k].campi.map(f => [f.k, f.val]));
const val = () => {
  const v = { ...stato.v[stato.tipo] };
  if (stato.tipo === 'conico' || stato.tipo === 'tubo' || stato.tipo === 'curvo') v.s = Math.min(v.s, Math.min(v.D, v.d || v.D) / 2);
  if (stato.tipo === 'disco') v.f = Math.min(v.f, v.D - 10);
  if (stato.tipo === 'curvo') v.R = Math.max(v.R, v.D * .75);
  if (stato.tipo === 'piastra') v.f = Math.min(v.f, Math.min(v.W, v.H) * .2);
  return v;
};

/* ---- Moduli ---- */
$('#scelta').innerHTML = Object.entries(PRODOTTI).map(([k, p]) => `<button data-tipo="${k}"><img src="img/p-${k}.webp" alt="" width="92" height="66">${p.nome}</button>`).join('');
$('#settoriNav').innerHTML = SETTORI.map((s, i) => `<button data-i="${i}" aria-pressed="${!i}">${s.nome}</button>`).join('');
$('#nastro').innerHTML = SETTORI.map(s => `<article class="carta${s.r3d ? ' r3d' : ''}"><img src="img/${s.img}" alt="" loading="lazy"><div class="vetro"><h3>${s.nome}</h3><p>${s.testo}</p><div class="vai">${s.vai.map(k => `<button data-vai="${k}">${PRODOTTI[k].nome}</button>`).join('')}</div></div></article>`).join('');
$('#storia').innerHTML = STORIA.map(([a, t]) => `<li><b>${a}</b>${t}</li>`).join('');

/* ---- Scena 3D ---- */
let R3, scene, cam, perno, ruota, ombra, corrente, visibile = true, sporco = true, rx = 0, ry = 0, tx = 0, ty = 0;
const cv = $('#c3d'), fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
try {
  R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, .1, 50); RCS.init(R3, scene);
  perno = new THREE.Group(); ruota = new THREE.Group(); perno.add(ruota); scene.add(perno);
  const oc = document.createElement('canvas'); oc.width = oc.height = 128; const g = oc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(28,46,62,.42)'); gr.addColorStop(.5, 'rgba(28,46,62,.14)'); gr.addColorStop(1, 'rgba(28,46,62,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  ombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, depthWrite: false, toneMapped: false })); ombra.rotation.x = -Math.PI / 2; scene.add(ombra);
} catch (e) { R3 = null; $('.scena').innerHTML = '<img id="fermo" alt="" style="height:100%;margin:auto;object-fit:contain">'; }

const inquadra = () => {
  if (!R3) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  R3.setPixelRatio(Math.min(devicePixelRatio, 2)); R3.setSize(w, h, false);
  const largo = innerWidth >= 900, pd = largo ? 330 : 0, pt = largo ? (innerWidth < 1200 ? 250 : 170) : 0, pb = largo ? 190 : 24;
  const uw = w - pd, uh = h - pt - pb;
  cam.aspect = w / h; cam.setViewOffset(w, h, pd / 2, (pb - pt) / 2, w, h);
  const t = Math.tan(cam.fov * Math.PI / 360);
  const b = new THREE.Box3().setFromObject(perno), s = b.getSize(new THREE.Vector3());
  const m = 1.12, d = Math.max(s.y * m / 2 / (t * uh / h), s.x * m / 2 / (t * uw / h));
  cam.position.set(0, .12 * d, d + s.z * .35); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  ombra.position.y = b.min.y - .12; ombra.scale.set(s.x * 1.25, Math.max(s.z, .5) * 1.5, 1); sporco = true;
};
const modello = () => {
  if (!R3) { const f = $('#fermo'); if (f) f.src = `img/p-${stato.tipo}.webp`; return; }
  if (corrente) { ruota.remove(corrente.group); RCS.libera(corrente.group); }
  corrente = RCS.build(stato.tipo, val(), stato.fin); ruota.add(corrente.group);
  perno.rotation.set(0, 0, 0); ruota.rotation.set(...corrente.posa); ruota.updateMatrixWorld(true);
  $('#nota').textContent = corrente.accorciato ? 'Vista accorciata. Trascina per ruotare' : 'Trascina per ruotare';
  inquadra();
};
if (R3) {
  let giu = null;
  cv.addEventListener('pointerdown', e => { giu = [e.clientX, e.clientY, tx, ty]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!giu) return; ty = giu[3] + (e.clientX - giu[0]) * .009; tx = Math.max(-1.2, Math.min(1.2, giu[2] + (e.clientY - giu[1]) * .006)); sporco = true; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => giu = null));
  const ro = new ResizeObserver(() => { perno.rotation.set(0, 0, 0); perno.updateMatrixWorld(true); inquadra(); }); ro.observe(cv);
  const io = new IntersectionObserver(e => { visibile = e[0].isIntersecting; }); io.observe(cv);
  const giro = t => {
    requestAnimationFrame(giro); if (!visibile || document.hidden) return;
    rx += (tx - rx) * .14; ry += (ty - ry) * .14;
    if (fermo && !sporco && Math.abs(tx - rx) + Math.abs(ty - ry) < .001) return;
    perno.rotation.set(rx, ry + (fermo ? 0 : Math.sin(t / 2600) * .16), 0); R3.render(scene, cam); sporco = false;
  };
  requestAnimationFrame(giro);
}

/* ---- Pannello ---- */
const dati = () => { const v = val(); return PRODOTTI[stato.tipo].campi.filter(f => f.k !== 'a').map(f => `${f.nome.toLowerCase()} ${nf(v[f.k])}${f.u === '°' ? '°' : f.u ? ' ' + f.u : ''}`).join(', ') + `, finitura ${stato.fin}`; };
const aggiorna = () => {
  const p = PRODOTTI[stato.tipo], g = p.vol(val()) / 1000 * DENSITA;
  $('#peso').textContent = g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, g < 10 ? 1 : 0) + ' g';
  $('#rNome').textContent = p.nome; const d = dati(); $('#rDati').textContent = d[0].toUpperCase() + d.slice(1); $('#rImg').src = `img/p-${stato.tipo}.webp`;
  $$('[data-fin]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fin === stato.fin));
};
let attesa; const ricalcola = () => { aggiorna(); cancelAnimationFrame(attesa); attesa = requestAnimationFrame(modello); };
const riempi = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
const apri = tipo => {
  stato.tipo = tipo; const p = PRODOTTI[tipo], v = stato.v[tipo];
  $('#nome').textContent = p.nome; $('#desc').textContent = p.desc;
  $('#campi').innerHTML = p.campi.map(f => { const a = `data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.k]}" aria-label="${f.nome}"`; return `<div class="campo"><span>${f.nome}</span><span class="num"><input type="number" inputmode="decimal" ${a}><span class="u">${f.u}</span></span><input type="range" ${a}></div>`; }).join('');
  $$('#campi input[type=range]').forEach(riempi);
  $$('[data-tipo]').forEach(b => { const on = b.dataset.tipo === tipo; b.setAttribute('aria-pressed', on); if (on) { const s = $('#scelta'); s.scrollTo({ left: b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: fermo ? 'auto' : 'smooth' }); } });
  tx = ty = 0; ricalcola();
};
const imposta = (e, fine) => {
  const i = e.target, k = i.dataset.k; if (!k) return; const f = PRODOTTI[stato.tipo].campi.find(x => x.k === k); let n = parseFloat(i.value);
  if (isNaN(n)) { if (!fine) return; n = stato.v[stato.tipo][k]; }
  if (!fine && i.type === 'number' && (n < f.min || n > f.max)) return;
  n = Math.min(f.max, Math.max(f.min, n)); stato.v[stato.tipo][k] = n;
  i.closest('.campo').querySelectorAll('input').forEach(x => { if (x !== i || fine) x.value = n; if (x.type === 'range') riempi(x); });
  ricalcola();
};
$('#campi').addEventListener('input', e => imposta(e)); $('#campi').addEventListener('change', e => imposta(e, true));
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) apri(b.dataset.tipo);
  if (b.dataset.vai) { apri(b.dataset.vai); $('#prodotti').scrollIntoView(); }
  if (b.dataset.fin) { stato.fin = b.dataset.fin; ricalcola(); }
});

/* ---- Navigazione ---- */
const nastro = $('#nastro'), carte = $$('.carta'), tasti = $$('#settoriNav button');
const vaiA = i => nastro.scrollTo({ left: carte[i].offsetLeft - carte[0].offsetLeft, behavior: fermo ? 'auto' : 'smooth' });
let bloccato = 0; const segna = i => tasti.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
tasti.forEach((b, i) => b.onclick = () => { bloccato = Date.now() + 700; segna(i); vaiA(i); });
const quale = () => { const x = nastro.scrollLeft; if (x + nastro.clientWidth >= nastro.scrollWidth - 4) return carte.length - 1; return carte.reduce((m, k, i) => Math.abs(k.offsetLeft - carte[0].offsetLeft - x) < Math.abs(carte[m].offsetLeft - carte[0].offsetLeft - x) ? i : m, 0); };
nastro.addEventListener('scroll', () => { if (Date.now() > bloccato) segna(quale()); }, { passive: true });
nastro.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vaiA(Math.max(0, Math.min(carte.length - 1, quale() + d))); } });
const fissa = () => { const s = $('.scena'); s.classList.toggle('fissa', innerWidth < 900 && scrollY > 20 && s.getBoundingClientRect().top <= 1); };
addEventListener('scroll', fissa, { passive: true });
const sez = $$('main > section'), link = $$('.tab a, .top nav a');
const dove = () => { const y = innerHeight * .45; let id = sez[0].id; sez.forEach(s => { if (s.getBoundingClientRect().top < y) id = s.id; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 40) id = 'preventivo'; link.forEach(a => { const on = a.hash === '#' + id; a.classList.toggle('qui', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); };
addEventListener('scroll', dove, { passive: true }); dove();
if (document.fullscreenEnabled && matchMedia('(min-width:900px)').matches) { const f = $('#full'); f.hidden = false; f.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => f.hidden = true); }

/* ---- Modulo: nel prototipo non invia ---- */
$('#modulo').addEventListener('submit', e => { e.preventDefault(); $('#esito').textContent = 'Prototipo: la richiesta è completa, ma l’invio non è ancora collegato.'; });
const campiForm = $$('#modulo [id^=f-]');
const avvia = d => {
  if (d && d.v && PRODOTTI[d.tipo]) { stato.fin = d.fin; for (const k in stato.v) Object.assign(stato.v[k], d.v[k]); campiForm.forEach(i => { if (i.id in d.form) i.type === 'checkbox' ? i.checked = d.form[i.id] : i.value = d.form[i.id]; }); apri(d.tipo); } else apri(stato.tipo);
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ ...stato, form: Object.fromEntries(campiForm.map(i => [i.id, i.type === 'checkbox' ? i.checked : i.value])) }));
hot?.ready ? hot.ready(avvia) : avvia(hot?.data);
}
