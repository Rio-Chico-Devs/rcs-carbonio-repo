// Pagina Prodotti
{
// I pulsanti sono gia' nell'HTML, scritti da tools/seo.py: si rifanno solo se dati.js ha prodotti diversi
if ($$('#scelta [data-tipo]').map(b => b.dataset.tipo).join() !== Object.keys(PRODOTTI).join()) $('#scelta').innerHTML = Object.entries(PRODOTTI).map(([k, p]) => `<button type="button" data-tipo="${k}"><img src="img/p-${k}.webp" alt="" width="92" height="66">${p.nome}</button>`).join('');

/* ---- Scena 3D: pesa, quindi si carica al primo gesto. Fino ad allora, o se il browser non ha il 3D, c'e' l'immagine ferma, identica ---- */
let R3 = null, scene, cam, perno, ruota, ombra, corrente, visibile = true, rx = 0, ry = 0, tx = 0, ty = 0, diviso = false, quota = 0, prima = 0, moto = 0, onda = 0, prossimo = 0, partito = false;
const cv = $('#c3d'), scena = $('.scena'), foto = $('#fermo');
scena.classList.add('gira'); // si puo' ruotare: compare il suggerimento
const crea = () => {
  R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, .1, 50); RCS.init(R3, scene);
  perno = new THREE.Group(); ruota = new THREE.Group(); perno.add(ruota); scene.add(perno);
  const oc = document.createElement('canvas'); oc.width = oc.height = 128; const g = oc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(28,46,62,.42)'); gr.addColorStop(.5, 'rgba(28,46,62,.14)'); gr.addColorStop(1, 'rgba(28,46,62,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  ombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, depthWrite: false, toneMapped: false })); ombra.rotation.x = -Math.PI / 2; scene.add(ombra);
};

const inquadra = () => {
  if (!R3) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const pr = Math.min(devicePixelRatio, 2); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { R3.setPixelRatio(pr); R3.setSize(w, h, false); }
  const largo = innerWidth >= 900, parti = !!corrente?.dividi, pd = largo ? 330 : 0, p0 = innerWidth < 1200 ? 250 : 170, pt = largo ? p0 + (parti ? Math.max(0, Math.min(330, h * .37) - p0) * quota : 0) : 0, pb = largo ? (parti ? 256 : 190) : parti ? 44 : 24;
  const uw = w - pd, uh = h - pt - pb;
  cam.aspect = w / h; cam.setViewOffset(w, h, pd / 2, (pb - pt) / 2, w, h);
  const t = Math.tan(cam.fov * Math.PI / 360);
  const b = new THREE.Box3().setFromObject(perno), s = b.getSize(new THREE.Vector3());
  const m = 1.12, d = Math.max(s.y * m / 2 / (t * uh / h), s.x * m / 2 / (t * uw / h));
  cam.position.set(0, .12 * d, d + s.z * .35); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  ombra.position.y = b.min.y - .12; ombra.scale.set(s.x * 1.25, Math.max(s.z, .5) * 1.5, 1);
};
// a sezioni divise i pezzi si mettono quasi in orizzontale, cosi' restano grandi
const posa = () => { const [x, y, z] = corrente.posa; if (corrente.dividi) corrente.dividi(quota); ruota.rotation.set(x + .1 * quota, y, z - (z - .1) * quota); };
const nota = corto => { $('#nota').textContent = (corto ? 'Vista accorciata. ' : '') + 'Trascina per ruotare'; };
const ferma = () => { nota(/tubo|conico|telescopico/.test(stato.tipo)); const src = `img/g-${stato.tipo}.webp`; if (foto.getAttribute('src') !== src) { foto.src = src; foto.alt = PRODOTTI[stato.tipo].nome + ' in fibra di carbonio'; } };
// l'immagine ferma mostra le misure di partenza: con altre misure il 3D serve subito
const daFoto = () => stato.fin === 'lucida' && PRODOTTI[stato.tipo].campi.every(f => stato.v[stato.tipo][f.k] === f.val);
const modello = () => {
  if (!R3 || R3.getContext().isContextLost()) { ferma(); if (!daFoto()) presto(); return; }
  if (corrente) { ruota.remove(corrente.group); RCS.libera(corrente.group); }
  corrente = RCS.build(stato.tipo, val(), stato.fin); ruota.add(corrente.group);
  scena.classList.toggle('parti', !!corrente.dividi); $('#dividi').textContent = diviso ? 'Unisci sezioni' : 'Dividi sezioni';
  perno.rotation.set(0, 0, 0); posa(); ruota.updateMatrixWorld(true);
  nota(corrente.accorciato);
  inquadra(); muovi();
};
const disegna = () => { perno.rotation.set(rx, ry + onda, 0); R3.render(scene, cam); };
// Si disegna solo quando serve: un'oscillazione di 4,5 secondi all'apertura, poi solo se qualcosa cambia
const giro = t => {
  prossimo = 0; const passato = prima ? Math.min(250, t - prima) : 0, meta = diviso ? 1 : 0; prima = 0; if (!visibile || document.hidden) return;
  if (corrente.dividi && quota !== meta) {
    quota = fermo ? meta : diviso ? Math.min(1, quota + passato / 1300) : Math.max(0, quota - passato / 1300);
    perno.rotation.set(0, 0, 0); posa(); inquadra();
  }
  rx += (tx - rx) * .14; ry += (ty - ry) * .14; moto = Math.max(0, moto - passato / 4500);
  onda = fermo ? 0 : Math.sin((1 - moto) * Math.PI * 2) * Math.sin(moto * Math.PI) * .22; disegna();
  if (moto || quota !== meta || Math.abs(tx - rx) + Math.abs(ty - ry) > .001) { prima = t; muovi(); }
};
const muovi = () => { if (!prossimo && R3 && corrente) prossimo = requestAnimationFrame(giro); };
// si puo' trascinare anche mentre il 3D sta arrivando: parte gia' girato
let giu = null;
cv.addEventListener('pointerdown', e => { giu = [e.clientX, e.clientY, tx, ty]; moto = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!giu) return; ty = giu[3] + (e.clientX - giu[0]) * .009; tx = Math.max(-1.2, Math.min(1.2, giu[2] + (e.clientY - giu[1]) * .006)); muovi(); });
cv.addEventListener('pointerup', () => giu = null);
cv.addEventListener('pointercancel', () => { if (giu) [, , tx, ty] = giu; giu = null; muovi(); }); // il dito stava scorrendo la pagina
const ascolta = () => {
  new ResizeObserver(() => { perno.rotation.set(0, 0, 0); perno.updateMatrixWorld(true); inquadra(); disegna(); }).observe(cv);
  new IntersectionObserver(e => { visibile = e[e.length - 1].isIntersecting; muovi(); }).observe(cv);
  document.addEventListener('visibilitychange', muovi);
  // il telefono puo' chiudere il 3D per liberare memoria: torna l'immagine ferma, poi il 3D si ricostruisce
  cv.addEventListener('webglcontextlost', () => { ferma(); scena.classList.remove('viva', 'parti'); });
  cv.addEventListener('webglcontextrestored', () => { RCS.init(R3, scene); modello(); scena.classList.add('viva'); });
};
const carica = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const pausa = () => new Promise(ok => setTimeout(ok)); // tra un lavoro pesante e l'altro passano tocchi e scorrimento
const avvia = async () => {
  if (partito) return; partito = true;
  try { await carica('three.min.js'); await pausa(); await carica('models.js'); await pausa(); crea(); await pausa(); modello(); ascolta(); scena.classList.add('viva'); } catch (e) { R3 = null; scena.classList.remove('gira'); }
};
const presto = () => document.readyState === 'complete' ? avvia() : addEventListener('load', avvia, { once: true });
['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(e => addEventListener(e, avvia, { passive: true, once: true }));

/* ---- Pannello ---- */
const aggiorna = () => {
  const p = PRODOTTI[stato.tipo], g = p.vol(val()) / 1000 * DENSITA;
  $('#peso').textContent = g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, g < 10 ? 1 : 0) + ' g';
  $$('[data-fin]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fin === stato.fin));
  ricorda();
};
// Telescopico: il cursore dello spessore si ferma dove le sezioni non entrerebbero piu'
const limita = () => {
  if (stato.tipo !== 'telescopico') return;
  const v = stato.v.telescopico, m = spessoreMax(v), campo = $('#campi [data-k=s]').closest('.campo'); v.s = Math.min(v.s, m);
  campo.querySelectorAll('input').forEach(i => { if (i.type === 'range') { i.max = m; i.value = v.s; riempi(i); } else if (i !== document.activeElement || letto(i.value) > m) i.value = scritto(v.s); });
  let p = campo.querySelector('.limite'); if (!p) { p = document.createElement('p'); p.className = 'limite'; p.setAttribute('role', 'status'); campo.append(p); }
  const testo = m < 4 ? `Massimo ${nf(m)} mm con ${v.n} sezioni` : ''; if (p.textContent !== testo) p.textContent = testo;
};
// campi di testo e non type=number: li' un browser non italiano legge 2,5 come 25
const scritto = n => String(n).replace('.', ','), letto = s => parseFloat(s.replace(',', '.'));
let attesa; const ricalcola = () => { aggiorna(); cancelAnimationFrame(attesa); attesa = requestAnimationFrame(modello); };
const riempi = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
const apri = tipo => {
  stato.tipo = tipo; const p = PRODOTTI[tipo], v = stato.v[tipo];
  $('#nome').textContent = p.nome; $('#desc').textContent = p.desc;
  $('#campi').innerHTML = p.campi.map(f => { const a = `data-k="${f.k}" aria-label="${f.nome}${f.u ? ', ' + f.u : ''}"`; return `<div class="campo"><span>${f.nome}${f.u ? `<span class="un">,&nbsp;${f.u}</span>` : ''}</span><span class="num"><button type="button" class="piu" data-passo="-1" aria-label="Diminuisci: ${f.nome}">−</button><input type="text" inputmode="decimal" autocomplete="off" ${a} value="${scritto(v[f.k])}"><button type="button" class="piu" data-passo="1" aria-label="Aumenta: ${f.nome}">+</button><span class="u">${f.u}</span></span><input type="range" ${a} min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.k]}"></div>`; }).join('');
  $$('#campi input[type=range]').forEach(riempi);
  $$('[data-tipo]').forEach(b => { const on = b.dataset.tipo === tipo; b.setAttribute('aria-pressed', on); if (on) { const s = $('#scelta'); s.scrollTo({ left: b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: fermo ? 'auto' : 'smooth' }); } });
  tx = ty = 0; diviso = false; quota = 0; moto = 1; limita(); ricalcola();
};
const imposta = (e, fine) => {
  const i = e.target, k = i.dataset.k; if (!k) return; const f = PRODOTTI[stato.tipo].campi.find(x => x.k === k); let n = letto(i.value);
  if (isNaN(n)) { if (!fine) return; n = stato.v[stato.tipo][k]; }
  if (!fine && i.type === 'text' && (n < f.min || n > f.max)) return;
  n = Math.min(f.max, Math.max(f.min, n)); stato.v[stato.tipo][k] = n;
  i.closest('.campo').querySelectorAll('input').forEach(x => { const r = x.type === 'range'; if (x !== i || fine) x.value = r ? n : scritto(n); if (r) riempi(x); });
  if (k === 'a') diviso = false; // l'apertura si vede solo a sezioni unite
  limita(); ricalcola();
};
// se il dito stava scorrendo la pagina, il cursore toccato torna al suo valore
let tocco = null; const c0 = $('#campi');
c0.addEventListener('pointerdown', e => { tocco = e.target.type === 'range' ? [e.target, stato.v[stato.tipo][e.target.dataset.k]] : null; });
c0.addEventListener('pointercancel', () => { if (!tocco) return; const [i, n] = tocco; tocco = null; requestAnimationFrame(() => { i.value = n; i.dispatchEvent(new Event('change', { bubbles: true })); }); });
$('#campi').addEventListener('input', e => imposta(e)); $('#campi').addEventListener('change', e => imposta(e, true));
const passo = (i, verso) => { const f = PRODOTTI[stato.tipo].campi.find(x => x.k === i.dataset.k); i.value = scritto(+(stato.v[stato.tipo][f.k] + verso * f.step).toFixed(2)); i.dispatchEvent(new Event('change', { bubbles: true })); };
c0.addEventListener('keydown', e => { const v = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (v && e.target.type === 'text') { e.preventDefault(); passo(e.target, v); } });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) apri(b.dataset.tipo);
  if (b.id === 'dividi') { diviso = !diviso; b.textContent = diviso ? 'Unisci sezioni' : 'Dividi sezioni'; muovi(); }
  if (b.dataset.passo) passo(b.parentElement.querySelector('input'), +b.dataset.passo);
  if (b.dataset.fin) { stato.fin = b.dataset.fin; ricalcola(); }
});

/* ---- Mobile: sfondo pieno quando il 3D resta fisso in alto ---- */
const fissa = () => scena.classList.toggle('fissa', innerWidth < 900 && scrollY > 20 && scena.getBoundingClientRect().top <= 1);
addEventListener('scroll', fissa, { passive: true });
addEventListener('hashchange', () => { if (leggi(location.hash) && stato.tipo !== 'custom') apri(stato.tipo); });
// Il prodotto passa al preventivo solo se e' stato scelto davvero, non perche' era gia' sullo schermo
['click', 'input', 'change'].forEach(n => document.addEventListener(n, e => { if (e.target.closest('#scelta button, #campi, [data-fin]')) stato.scelto = true; }, true));
if (stato.tipo === 'custom') stato.scelto = false;
apri(stato.tipo === 'custom' ? 'tubo' : stato.tipo);
}
