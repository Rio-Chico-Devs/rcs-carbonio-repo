// Pagina Prodotti
{
// I pulsanti sono gia' nell'HTML, scritti da tools/seo.py: si rifanno solo se dati.js ha prodotti diversi
if ($$('#scelta [data-tipo]').map(b => b.dataset.tipo).join() !== Object.keys(PRODOTTI).join()) $('#scelta').innerHTML = Object.entries(PRODOTTI).map(([k, p]) => `<button type="button" data-tipo="${k}"><img src="img/p-${k}.webp" alt="" width="92" height="66">${p.nome}</button>`).join('');

// Chi ha chiesto un pezzo fuori elenco, o ha gia' inviato la richiesta, ritrova le ultime misure viste, ma non risultano scelte
if (!stato.scelto || stato.tipo === 'custom') { const { settore } = stato; stato.tipo = 'tubo'; leggi(prendi('rcs-ultimo')); Object.assign(stato, { scelto: false, settore }); }

/* ---- Scena 3D: pesa, quindi si carica al primo gesto. Fino ad allora, o se il browser non ha il 3D, c'e' l'immagine ferma, identica ---- */
let R3 = null, scene, cam, perno, ruota, ombra, corrente, visibile = true, rx = 0, ry = 0, tx = 0, ty = 0, diviso = false, quota = 0, prima = 0, moto = 0, onda = 0, prossimo = 0, partito = false, zona = null;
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

/* Inquadratura: il modello non deve uscire dai lati, finire sotto il pannello o coprire il titolo */
const campione = () => { // un po' di punti della superficie, nella posizione in cui si vedono
  const P = []; perno.updateMatrixWorld(true);
  corrente.group.children.forEach(m => { const a = m.geometry.attributes.position, n = Math.max(1, Math.round(a.count / 240)); for (let i = 0; i < a.count; i += n) P.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); });
  return P;
};
const titolo = b => { // il rettangolo occupato dalle scritte
  const r = document.createRange(), q = $$('.intro h1, .intro p').map(e => { r.selectNodeContents(e); return r.getBoundingClientRect(); });
  return { left: Math.min(...q.map(x => x.left)) - b.left - 16, right: Math.max(...q.map(x => x.right)) - b.left + 16, top: q[0].top - b.top, bottom: q[1].bottom - b.top + 14 };
};
const copre = (Q, r) => { // il contorno dei punti Q entra nel rettangolo r?
  const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), S = [...Q].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mezzo = L => L.reduce((H, p) => { while (H.length > 1 && o(H[H.length - 2], H[H.length - 1], p) <= 0) H.length--; H.push(p); return H; }, []);
  const H = [...mezzo(S), ...mezzo(S.reverse())];
  return H.some((a, i) => {
    const b = H[(i + 1) % H.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) || 1;
    for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (x > r.left && x < r.right && y > r.top && y < r.bottom) return true; }
  });
};
// Computer: quanto abbassare il modello perche' non copra il titolo. Si ricava dal contorno dell'immagine ferma (larghezza/altezza del file e punti
// in millesimi), quindi vale da subito; il 3D parte dallo stesso margine e arriva nello stesso punto
const CONTORNI = {
  tubo: [0.962, [[75,715],[774,258],[804,239],[827,239],[849,255],[866,285],[855,320],[154,801],[126,806],[81,753]]],
  conico: [0.962, [[73,718],[106,696],[701,331],[816,261],[846,280],[838,301],[721,387],[145,806],[126,806],[81,753]]],
  curvo: [1.327, [[166,532],[249,449],[415,347],[602,320],[719,358],[839,468],[847,513],[792,586],[197,769],[81,656]]],
  telescopico: [1.019, [[69,718],[412,495],[813,245],[852,258],[863,280],[860,306],[435,608],[132,815],[103,801],[74,758]]],
  piastra: [0.997, [[97,242],[127,242],[744,336],[763,355],[884,712],[865,739],[226,720],[173,718],[151,696],[86,282]]],
  disco: [0.754, [[185,339],[342,277],[574,315],[713,392],[806,495],[816,653],[638,750],[481,739],[303,667],[143,470]]]
};
let postoPer = '';
const sonda = scena.appendChild(document.createElement('i')); sonda.style.cssText = 'position:absolute;height:0;visibility:hidden';
const lungo = k => { sonda.style.width = `var(${k})`; return parseFloat(getComputedStyle(sonda).width) || 0; }; // una misura del CSS, in pixel
const posto = () => {
  const chi = stato.tipo + innerWidth + 'x' + innerHeight, c = CONTORNI[stato.tipo]; if (chi === postoPer) return; postoPer = chi;
  scena.style.removeProperty('--t'); if (!grande.matches || !c) return;
  const r = parseFloat(getComputedStyle(scena).getPropertyValue('--r')), b = scena.getBoundingClientRect(), s = titolo(b), d = lungo('--d'), sotto = lungo('--b'); let t = lungo('--t');
  for (; t < s.bottom; t += 10) {
    const spazio = b.height - t - sotto, h = Math.min(spazio, (innerWidth - d) / r) * 1.5, w = h * c[0], x = (b.width - d - w) / 2, y = t + (spazio - h) / 2;
    if (spazio < 160 || !copre(c[1].map(([a, e]) => [x + a * w / 1000, y + e * h / 1000]), { left: s.left - 10, right: s.right + 10, top: s.top, bottom: s.bottom + 10 })) break;
  }
  scena.style.setProperty('--t', t + 'px');
};
const inquadra = () => {
  if (!R3) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const pr = Math.min(devicePixelRatio, 2); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { R3.setPixelRatio(pr); R3.setSize(w, h, false); }
  const largo = grande.matches, parti = !!corrente?.dividi, box = cv.getBoundingClientRect(), scritte = largo ? titolo(box) : null;
  const sx = largo ? scritte.left + 16 : 0, dx = largo ? $('.pannello').getBoundingClientRect().left - box.left : w, p0 = lungo('--t'), pb = lungo('--b'); // margini scritti nel CSS, gli stessi dell'immagine ferma
  const uw = largo ? (dx - sx) * 1.12 : w, t = Math.tan(cam.fov * Math.PI / 360), m = 1.12, b = new THREE.Box3().setFromObject(perno), s = b.getSize(new THREE.Vector3());
  const P = campione(), destra = dx - 8; let Q, pt = largo ? p0 + (parti ? Math.max(0, Math.min(330, h * .37) - p0) * quota : 0) : 0;
  cam.aspect = w / h;
  for (; ; pt += 10) {
    const uh = h - pt - pb; let d = Math.max(s.y * m / 2 / (t * uh / h), s.x * m / 2 / (t * uw / h));
    cam.setViewOffset(w, h, (w - sx - dx) / 2, (pb - pt) / 2, w, h);
    for (let i = 0; i < 12; i++, d *= 1.05) {
      cam.position.set(0, .12 * d, d + s.z * .35); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      Q = P.map(p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; });
      if (Q.every(q => q[0] > 8 && q[0] < destra)) break;
    }
    if (!scritte || pt >= scritte.bottom || uh < 160 || !copre(Q, scritte)) break;
  }
  const xs = Q.map(q => q[0]), ys = Q.map(q => q[1]); zona = [Math.min(...xs) - 40, Math.min(...ys) - 40, Math.max(...xs) + 40, Math.max(...ys) + 40];
  ombra.position.y = b.min.y - .12; ombra.scale.set(s.x * 1.25, Math.max(s.z, .5) * 1.5, 1);
};
// a sezioni divise i pezzi si mettono quasi in orizzontale, cosi' restano grandi
const posa = () => { const [x, y, z] = corrente.posa; if (corrente.dividi) corrente.dividi(quota); ruota.rotation.set(x + .1 * quota, y, z - (z - .1) * quota); };
const nota = corto => { $('#nota').textContent = (corto ? 'Vista accorciata. ' : '') + 'Trascina per ruotare'; };
const ferma = () => {
  nota(/tubo|conico|telescopico/.test(stato.tipo));
  const src = `img/g-${stato.tipo}.webp`; if (foto.getAttribute('src') === src) return;
  foto.previousElementSibling.srcset = src.replace('.', '-l.'); foto.src = src; foto.alt = PRODOTTI[stato.tipo].nome + ' in fibra di carbonio';
};
// l'immagine ferma mostra le misure di partenza: con altre misure il 3D serve subito
const daFoto = () => { const v = val(); return stato.fin === 'lucida' && PRODOTTI[stato.tipo].campi.every(f => v[f.k] === f.val); };
const modello = () => {
  scena.dataset.forma = stato.tipo; posto();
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
cv.addEventListener('pointerup', e => { // un tocco senza trascinare gira il pezzo di 45 gradi
  if (giu && Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) < 6) { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!zona || (x > zona[0] && y > zona[1] && x < zona[2] && y < zona[3])) { ty += Math.PI / 4; muovi(); } }
  giu = null;
});
cv.addEventListener('keydown', e => { const v = { ArrowLeft: [0, -.4], ArrowRight: [0, .4], ArrowUp: [-.25, 0], ArrowDown: [.25, 0] }[e.key]; if (!v) return; e.preventDefault(); moto = 0; tx = Math.max(-1.2, Math.min(1.2, tx + v[0])); ty += v[1]; muovi(); });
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
  try { await carica('three.min.js'); await pausa(); await carica('models.js'); await pausa(); crea(); await pausa(); modello(); ascolta(); scena.classList.add('viva'); } catch (e) { R3 = null; scena.classList.remove('gira'); cv.removeAttribute('tabindex'); }
};
const presto = () => document.readyState === 'complete' ? avvia() : addEventListener('load', avvia, { once: true });
['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(e => addEventListener(e, avvia, { passive: true, once: true }));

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
let attesa; const ricalcola = () => { aggiorna(); cancelAnimationFrame(attesa); attesa = requestAnimationFrame(modello); };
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
  if (k === 'a') diviso = false; // l'apertura si vede solo a sezioni unite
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
  tx = ty = 0; diviso = false; quota = 0; moto = 1; fuori = null; mostraCampi(); ricalcola();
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
  if (b.id === 'dividi') { diviso = !diviso; b.textContent = diviso ? 'Unisci sezioni' : 'Dividi sezioni'; muovi(); }
  if (b.dataset.passo) { if (ripetuti && e.detail) ripetuti = 0; else passo(diChi(b), +b.dataset.passo); }
  if (b.dataset.fin) { stato.fin = b.dataset.fin; stato.scelto = true; ricalcola(); }
});

/* ---- Mobile: sfondo pieno quando il 3D resta fisso in alto ---- */
const fissa = () => scena.classList.toggle('fissa', !grande.matches && scrollY > 20 && scena.getBoundingClientRect().top <= 1);
addEventListener('scroll', fissa, { passive: true });
addEventListener('resize', posto); document.fonts?.ready.then(() => { postoPer = ''; posto(); if (R3 && corrente) { inquadra(); muovi(); } });
addEventListener('hashchange', () => { if (leggi(location.hash) && stato.tipo !== 'custom') apri(stato.tipo); });
apri(stato.tipo);
}
