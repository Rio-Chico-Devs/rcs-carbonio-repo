// Il pezzo in 3D della pagina Prodotti: immagine ferma, caricamento, inquadratura, gesti e vista grande.
// Pezzo.modello() si chiama a ogni cambio di misure, Pezzo.nuovo() quando cambia la forma, Pezzo.unisci() per richiudere le sezioni

// Chi ha chiesto un pezzo fuori elenco, o ha gia' inviato la richiesta, ritrova le ultime misure viste, ma non risultano scelte
const riprendi = () => { const { settore } = stato; stato.tipo = 'tubo'; leggi(prendi('rcs-ultimo')); Object.assign(stato, { scelto: false, settore }); };
if (!stato.scelto || stato.tipo === 'custom') riprendi();

const Pezzo = (() => {
const scena = $('.scena'), vista = $('#vista'), cv = $('#c3d'), foto = $('#fermo'), dividi = $('#dividi');
let R3 = null, scene, cam, perno, ruota, ombra, corrente = null, partito = false, visibile = true, prossimo = 0, prima = 0, moto = 0;
let diviso = false, quota = 0;        // sezioni divise: quota va da 0 a 1
let aperta = false, chiude = false;   // vista grande

/* Come si guarda il pezzo: il valore di adesso e, con la M, la meta a cui sta andando */
let zoom = 1, zoomM = 1, adatta = 1, girato = false;  // 1 = pezzo intero; adatta: quanto rimpicciolirlo perche' girando non esca dal suo spazio
let verso, versoM, centro, centroM;   // orientamento; punto del pezzo al centro dell'inquadratura, attorno a cui gira
let occhio, base, punti = [], mezza;  // fotocamera; inquadratura a riposo; punti della superficie; mezze misure del pezzo
let sc = [0, 0], scM = [0, 0], arretrati = [0, 0]; // finche' c'e' solo l'immagine: spostamento in pixel, e la rotazione chiesta, da dare al 3D quando arriva

scena.classList.add('gira'); // si puo' ruotare e ingrandire: compaiono suggerimento e pulsante
const TAN = Math.tan(26 * Math.PI / 360), limita = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---- Scena 3D: pesa, quindi si carica al primo gesto. Fino ad allora, o se il browser non ha il 3D, c'e' l'immagine ferma, identica ---- */
const crea = () => {
  R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, .1, 50); RCS.init(R3, scene);
  perno = new THREE.Group(); ruota = new THREE.Group(); perno.add(ruota); scene.add(perno);
  verso = new THREE.Quaternion(); versoM = new THREE.Quaternion(); centro = new THREE.Vector3(); centroM = new THREE.Vector3();
  const oc = document.createElement('canvas'); oc.width = oc.height = 128; const g = oc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(28,46,62,.42)'); gr.addColorStop(.5, 'rgba(28,46,62,.14)'); gr.addColorStop(1, 'rgba(28,46,62,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  ombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, depthWrite: false, toneMapped: false })); ombra.rotation.x = -Math.PI / 2; scene.add(ombra);
};

/* ---- Inquadratura: il pezzo non deve uscire dai lati, finire sotto il pannello o coprire il titolo ---- */
const campione = () => { // un po' di punti della superficie, nella posizione in cui si vedono a riposo
  const P = []; perno.position.set(0, 0, 0); perno.quaternion.set(0, 0, 0, 1); perno.updateMatrixWorld(true);
  corrente.group.children.forEach(m => { const a = m.geometry.attributes.position, n = Math.max(1, Math.round(a.count / 240)); for (let i = 0; i < a.count; i += n) P.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); });
  return P;
};
const titolo = b => { // il rettangolo occupato dalle scritte
  const r = document.createRange(), q = $$('.intro h1, .intro p').map(e => { r.selectNodeContents(e); return r.getBoundingClientRect(); });
  return { left: Math.min(...q.map(x => x.left)) - b.x - 16, right: Math.max(...q.map(x => x.right)) - b.x + 16, top: q[0].top - b.y, bottom: q[1].bottom - b.y + 14 };
};
const contorno = P => { // il poligono piu' piccolo che racchiude i punti
  const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), S = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mezzo = L => L.reduce((H, p) => { while (H.length > 1 && o(H[H.length - 2], H[H.length - 1], p) <= 0) H.length--; H.push(p); return H; }, []);
  return [...mezzo(S), ...mezzo(S.reverse())];
};
const copre = (H, r) => H.some((a, i) => { // il contorno H entra nel rettangolo r?
  const b = H[(i + 1) % H.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) || 1;
  for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (x > r.left && x < r.right && y > r.top && y < r.bottom) return true; }
});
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
// le misure scritte nel CSS, in pixel: per la scena nella pagina e per la vista grande
const sonda = dove => { const i = dove.appendChild(document.createElement('i')); i.style.cssText = 'position:absolute;height:0;visibility:hidden'; return k => { i.style.width = `var(${k})`; return parseFloat(getComputedStyle(i).width) || 0; }; };
const lungo = sonda(scena), lungoVista = sonda(vista);
let postoPer = '';
const posto = () => {
  const chi = stato.tipo + innerWidth + 'x' + innerHeight, c = CONTORNI[stato.tipo]; if (chi === postoPer) return; postoPer = chi;
  scena.style.removeProperty('--t'); if (!grande.matches || !c) return;
  const r = parseFloat(getComputedStyle(scena).getPropertyValue('--r')), b = scena.getBoundingClientRect(), s = titolo(b), d = lungo('--d'), sotto = lungo('--b'); let t = lungo('--t');
  for (; t < s.bottom; t += 10) {
    const spazio = b.height - t - sotto, h = Math.min(spazio, (innerWidth - d) / r) * 1.5, w = h * c[0], x = (b.width - d - w) / 2, y = t + (spazio - h) / 2;
    if (spazio < 160 || !copre(contorno(c[1].map(([a, e]) => [x + a * w / 1000, y + e * h / 1000])), { left: s.left - 10, right: s.right + 10, top: s.top, bottom: s.bottom + 10 })) break;
  }
  scena.style.setProperty('--t', t + 'px');
};
// Lo spazio in cui si inquadra: la scena nella pagina, che resta al suo posto anche a vista aperta, oppure tutto lo schermo
const calcola = ampio => {
  const b = (ampio ? vista : scena).getBoundingClientRect(), su = ampio ? 0 : parseFloat(getComputedStyle(scena).paddingTop) || 0, w = b.width, h = b.height - su, m = ampio ? lungoVista : lungo; if (!w || h < 1) return null;
  const largo = !ampio && grande.matches, spazio = { x: b.left, y: b.top + su }, parti = !!corrente.dividi, scritte = largo ? titolo(spazio) : null;
  const sx = largo ? scritte.left + 16 : 0, dx = largo ? $('.pannello').getBoundingClientRect().left - b.left : w, p0 = m('--t'), pb = m('--b'); // margini scritti nel CSS, gli stessi dell'immagine ferma
  const uw = largo ? (dx - sx) * 1.12 : w, bordo = ampio ? 1.05 : 1.12; punti = campione();
  const B = new THREE.Box3().setFromObject(perno), s = B.getSize(new THREE.Vector3()), destra = dx - 8, e = ampio ? new THREE.Box3().setFromPoints(punti).getSize(new THREE.Vector3()) : s; // B e' abbondante, come nelle immagini ferme; nella vista grande conta l'ingombro vero
  let Q, pt = p0 + (largo && parti ? Math.max(0, Math.min(330, h * .37) - p0) * quota : 0);
  cam.aspect = w / h; cam.zoom = 1;
  for (; ; pt += 10) {
    const uh = h - pt - pb; let d = Math.max(e.y * bordo / 2 / (TAN * uh / h), e.x * bordo / 2 / (TAN * uw / h));
    cam.setViewOffset(w, h, (w - sx - dx) / 2, (pb - pt) / 2, w, h);
    for (let i = 0; i < 12; i++, d *= 1.05) {
      cam.position.set(0, .12 * d, d + s.z * .35); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      Q = punti.map(p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; });
      if (Q.every(q => q[0] > 8 && q[0] < destra)) break;
    }
    if (!scritte || pt >= scritte.bottom || uh < 160 || !copre(contorno(Q), scritte)) break;
  }
  const cx = (sx + dx) / 2, cy = (h - pb + pt) / 2; // centro dello spazio; K: pixel per unita' del modello
  return { ...spazio, w, h, cx, cy, K: h / 2 / (TAN * cam.position.length()), cam: cam.position.clone(), limiti: [cx - 8, destra - cx, cy - pt, (largo || ampio ? h - pb : h - Math.min(pb, 10)) - cy],
    scritte: scritte && !copre(contorno(Q), scritte) && { left: scritte.left - cx, right: scritte.right - cx, top: scritte.top - cy, bottom: scritte.bottom - cy }, raggio: Math.max(...Q.map(q => Math.hypot(q[0] - cx, q[1] - cy))), terra: B.min.y - .12, ombra: [s.x * 1.25, Math.max(s.z, .5) * 1.5], riposo: misura(null) };
};
// Il pezzo girato di q: quanto occupa e quanto va rimpicciolito perche' stia tutto nel suo spazio (per esempio un tubo messo in piedi)
const misura = q => {
  const e = { x0: 9, x1: -9, y0: 9, z0: 9, z1: -9, a: 1 }, v = new THREE.Vector3(), Q = [], [sx, dx, su, giu] = q ? base.limiti : [], D = q && base.cam.length(), se = q && base.cam.y / D, co = q && base.cam.z / D;
  for (const p of punti) {
    v.copy(p); if (q) v.applyQuaternion(q);
    e.x0 = Math.min(e.x0, v.x); e.x1 = Math.max(e.x1, v.x); e.y0 = Math.min(e.y0, v.y); e.z0 = Math.min(e.z0, v.z); e.z1 = Math.max(e.z1, v.z); if (!q) continue;
    const k = base.K * D / (D - v.y * se - v.z * co), X = v.x * k, Y = (v.z * se - v.y * co) * k;
    e.a = Math.min(e.a, (X > 0 ? dx : sx) / Math.max(1, Math.abs(X)), (Y > 0 ? giu : su) / Math.max(1, Math.abs(Y))); if (base.scritte) Q.push([X, Y]);
  }
  if (Q.length) for (const H = contorno(Q); e.a > .4 && copre(H.map(p => [p[0] * e.a, p[1] * e.a]), base.scritte); e.a *= .96);
  return e;
};
const inquadra = () => {
  const n = corrente && calcola(aperta); if (!n) return; base = n;
  const pr = Math.min(devicePixelRatio, 2); if (cv.width !== Math.floor(n.w * pr) || cv.height !== Math.floor(n.h * pr)) { R3.setPixelRatio(pr); R3.setSize(n.w, n.h, false); }
  if (!occhio || !aperta) occhio = n.cam.clone();
};
// Con lo zoom a 1 il pezzo sta tutto nel suo spazio, comunque sia girato; dal doppio in su la grandezza non cambia piu' girandolo. inversa: lo zoom che da' quella grandezza
const resa = (a, n) => n * (a + (1 - a) * limita(n - 1, 0, 1));
const inversa = (a, s) => a > .999 || s >= 2 ? s : s <= a ? s / a : (1 - 2 * a + Math.sqrt((2 * a - 1) ** 2 + 4 * (1 - a) * s)) / (2 * (1 - a));
const scala = () => base.K * resa(adatta, zoom); // pixel per unita' del modello
const massimo = () => corrente ? limita(48 / Math.min(devicePixelRatio, 2) / (base.K * corrente.group.scale.x), 3, 8) : 5; // finche' la trama resta nitida

/* ---- Modello e immagine ferma ---- */
// a sezioni divise i pezzi si mettono quasi in orizzontale, cosi' restano grandi
const posa = () => { const [x, y, z] = corrente.posa; if (corrente.dividi) corrente.dividi(quota); ruota.rotation.set(x + .1 * quota, y, z - (z - .1) * quota); };
const ferma = () => {
  const src = `img/g-${stato.tipo}.webp`; if (foto.getAttribute('src') === src) return;
  foto.previousElementSibling.srcset = src.replace('.', '-l.'); foto.src = src; foto.alt = PRODOTTI[stato.tipo].nome + ' in fibra di carbonio';
};
// l'immagine ferma mostra le misure di partenza: con altre misure il 3D serve subito
const daFoto = () => { const v = val(); return stato.fin === 'lucida' && PRODOTTI[stato.tipo].campi.every(f => v[f.k] === f.val); };
const scriviDividi = () => { dividi.textContent = diviso ? 'Unisci sezioni' : 'Dividi sezioni'; };
const modello = () => {
  scena.dataset.forma = stato.tipo; posto(); scriviDividi(); suggerisci();
  if (!R3 || R3.getContext().isContextLost()) { ferma(); if (!daFoto()) presto(); return; }
  const primo = !corrente; if (corrente) { ruota.remove(corrente.group); RCS.libera(corrente.group); }
  corrente = RCS.build(stato.tipo, val(), stato.fin); ruota.add(corrente.group); scena.classList.toggle('parti', !!corrente.dividi);
  posa(); inquadra(); mezza = null;
  if (primo) { ruotaDi(arretrati[1], arretrati[0]); verso.copy(versoM); adatta = misura(verso).a; centro.copy(nelPezzo(...sc, scala())); centroM.copy(nelPezzo(...scM, base.K * resa(adatta, zoomM))); suggerisci(); }
  muovi();
};
const onda = () => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fermo ? 0 : Math.sin((1 - moto) * Math.PI * 2) * Math.sin(moto * Math.PI) * .22);
const fermaOnda = tieni => { if (moto && corrente) { const q = onda(); verso.premultiply(q); if (tieni) versoM.premultiply(q); } moto = 0; }; // toccato mentre oscilla, il pezzo resta sotto il dito; altrimenti torna dritto con dolcezza
const disegna = () => {
  if (!corrente) { foto.style.transform = zoom === 1 && !sc[0] && !sc[1] ? '' : `translate(-50%,-50%) translate(${sc[0]}px,${sc[1]}px) scale(${zoom})`; return; }
  const r = base.riposo, D = occhio.length(); perno.quaternion.copy(onda()).multiply(verso);
  const w = centro.clone().applyQuaternion(perno.quaternion), e = misura(perno.quaternion); perno.position.copy(w).negate();
  cam.position.copy(occhio); cam.lookAt(0, 0, 0); cam.aspect = base.w / base.h; cam.zoom = scala() * TAN * D / (base.h / 2); cam.setViewOffset(base.w, base.h, base.w / 2 - base.cx, base.h / 2 - base.cy, base.w, base.h);
  // l'ombra segue il pezzo mentre gira e svanisce quando lo si ingrandisce
  ombra.position.set((e.x0 + e.x1) / 2 - w.x, base.terra + e.y0 - r.y0 - w.y, (e.z0 + e.z1) / 2 - w.z); ombra.scale.set(base.ombra[0] * Math.max(.15, (e.x1 - e.x0) / (r.x1 - r.x0)), base.ombra[1] * limita((e.z1 - e.z0) / (r.z1 - r.z0), .5, 2), 1);
  ombra.material.opacity = limita((1.8 - zoom) / .8, 0, 1); ombra.visible = ombra.material.opacity > 0;
  R3.render(scene, cam);
};

/* ---- Movimento: si disegna solo quando serve. Un'oscillazione di 4,5 secondi all'apertura, poi solo se qualcosa cambia ---- */
const giro = t => {
  prossimo = 0; const ms = prima ? Math.min(250, t - prima) : 0, meta = diviso ? 1 : 0; prima = 0; if (document.hidden || !(visibile || aperta)) return;
  const va = tau => fermo ? 1 : 1 - Math.exp(-(ms || 16) / (chiude ? 65 : tau)); let arrivato = Math.abs(Math.log(zoom / zoomM)) < .002 && !spinta && !moto;
  if (corrente) {
    if (corrente.dividi && quota !== meta) { quota = fermo ? meta : limita(quota + (diviso ? ms : -ms) / 1300, 0, 1); posa(); inquadra(); mezza = null; arrivato = false; }
    moto = Math.max(0, moto - ms / 4500); if (spinta) scivola(ms || 16);
    // sotto il dito il pezzo risponde subito; i comandi lo portano a destinazione con dolcezza
    verso.slerp(versoM, va(dita.size || spinta ? 24 : 90)); centro.lerp(centroM, va(90)); occhio.lerp(base.cam, va(110));
    const a = misura(verso).a; adatta += (a - adatta) * va(60);
    arrivato = arrivato && verso.angleTo(versoM) < .002 && centro.distanceTo(centroM) * scala() < .3 && occhio.distanceTo(base.cam) < .005 && Math.abs(a - adatta) < .002;
    if (arrivato) { verso.copy(versoM); centro.copy(centroM); occhio.copy(base.cam); adatta = a; }
  } else { sc = sc.map((n, i) => n + (scM[i] - n) * va(90)); arrivato = arrivato && Math.hypot(sc[0] - scM[0], sc[1] - scM[1]) < .3; if (arrivato) sc = [...scM]; }
  zoom = arrivato ? zoomM : zoom * Math.pow(zoomM / zoom, va(90)); disegna();
  if (!arrivato) { prima = t; muovi(); }
};
const muovi = () => { if (!prossimo && (corrente || aperta)) prossimo = requestAnimationFrame(giro); };

/* ---- I tre movimenti: girare, spostare, ingrandire. Valgono anche mentre il 3D sta arrivando ---- */
const alto = () => { const D = occhio.length(); return [occhio.y / D, occhio.z / D]; }; // la fotocamera guarda un po' dall'alto: seno e coseno
const nelPezzo = (dx, dy, s, q = versoM) => { const [se, co] = alto(); return new THREE.Vector3(-dx / s, dy * co / s, -dy * se / s).applyQuaternion(q.clone().invert()); }; // da pixel dello schermo a coordinate del pezzo
// angoli attorno agli assi dello schermo: comunque sia messo, il pezzo va dove va il dito
const ruotaDi = (su, lato) => {
  if (!corrente) { arretrati[0] += lato; arretrati[1] += su; return; }
  const n = Math.hypot(su, lato); if (!n) return; const [se, co] = alto();
  versoM.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(su / n, lato / n * co, -lato / n * se), n)).normalize(); muovi();
};
// A pezzo intero le estremita' seguono il dito; ingrandito le estremita' sono fuori dallo schermo e conta la superficie, che gira piu' svelta
const gira = (dx, dy) => { const k = corrente ? THREE.MathUtils.lerp(limita(1.5 / (base.K * adatta), .006, .0115), .008, limita(zoom - 1, 0, 1)) : .009; ruotaDi(dy * k, dx * k); };
// Il profilo del pezzo visto sullo schermo, in pixel dal centro dell'inquadratura: girato di q, col punto c al centro, grande s
const sagoma = (q, c, s) => {
  const D = occhio.length(), [se, co] = alto(), w = c.clone().applyQuaternion(q), v = new THREE.Vector3();
  return contorno(punti.map(p => { v.copy(p).applyQuaternion(q).sub(w); const k = s * D / (D - v.y * se - v.z * co); return [v.x * k, (v.z * se - v.y * co) * k]; }));
};
const vicino = (H, x, y) => { // il punto di H piu' vicino a (x, y) e quanto dista: zero se (x, y) e' dentro
  let dentro = false, m = [x, y, 1e9];
  H.forEach((a, i) => {
    const b = H[(i + 1) % H.length], X = b[0] - a[0], Y = b[1] - a[1], l = X * X + Y * Y, t = l ? limita(((x - a[0]) * X + (y - a[1]) * Y) / l, 0, 1) : 0, u = a[0] + X * t, w = a[1] + Y * t, d = Math.hypot(x - u, y - w);
    if (d < m[2]) m = [u, w, d]; if (a[1] > y !== b[1] > y && x < X * (y - a[1]) / Y + a[0]) dentro = !dentro;
  });
  return dentro ? [x, y, 0] : m;
};
// Il centro dell'inquadratura deve stare sul pezzo o poco lontano: si trascina ovunque senza perderlo di vista. A pezzo intero torna in mezzo.
// Restituisce il punto corretto e se andava gia' bene
const sulPezzo = (p, n, minimo = 0) => {
  const k = limita(2 - 2 / n, minimo, 1), l = base.limiti, s = base.K * resa(adatta, n), aria = .22 * k * Math.min(l[0] + l[1], l[2] + l[3]), r = ruota.quaternion, dritto = r.clone().invert(), inverso = versoM.clone().invert();
  const w = p.clone().applyQuaternion(versoM).negate(), [se, co] = alto(), ox = w.x * s, oy = (w.z * se - w.y * co) * s, [x, y, via] = vicino(sagoma(versoM, p, s).map(q => [ox + (q[0] - ox) * k, oy + (q[1] - oy) * k]), 0, 0), a = p.clone(), va = via <= aria;
  if (!va) a.add(nelPezzo(-x * (1 - aria / via), -y * (1 - aria / via), s));
  // in profondita' vale il punto a meta' dello spessore, cosi' girandolo ruota attorno alla parte che si sta guardando
  if (!mezza) { mezza = new THREE.Vector3(); for (const q of punti) { const u = q.clone().applyQuaternion(dritto); for (const i of 'xyz') mezza[i] = Math.max(mezza[i], Math.abs(u[i])); } }
  a.applyQuaternion(dritto); const d = occhio.clone().normalize().applyQuaternion(inverso).applyQuaternion(dritto), h = mezza, m = h.clone().negate(); let l0 = -99, l1 = 99;
  for (const i of 'xyz') { const v = Math.abs(d[i]) < 1e-6 ? 1e-6 : d[i], u = (m[i] - a[i]) / v, z = (h[i] - a[i]) / v; l0 = Math.max(l0, Math.min(u, z)); l1 = Math.min(l1, Math.max(u, z)); }
  if (l0 <= l1) a.addScaledVector(d, (l0 + l1) / 2); else for (let i = 0; i < 30; i++) a.addScaledVector(d, a.clone().clamp(m, h).sub(a).dot(d));
  return [a.applyQuaternion(r), va];
};
const sposta = (dx, dy) => { // col dito: oltre il bordo il pezzo oppone resistenza, a dito alzato rientra
  if (!corrente) { scM = [scM[0] + dx, scM[1] + dy]; sc = [...scM]; muovi(); return true; }
  const g = (grezzo || centroM.clone()).add(nelPezzo(dx, dy, base.K * resa(adatta, zoomM))), [p, dentro] = sulPezzo(g, zoomM, .5);
  grezzo = dentro ? p.clone() : g; centroM.copy(p); if (!dentro) centroM.lerp(g, .3); centro.copy(centroM); muovi(); return dentro;
};
const mira = () => { if (corrente) return [base.cx, base.cy]; const r = vista.getBoundingClientRect(); return [r.left + foto.offsetLeft, r.top + foto.offsetTop]; }; // il centro dell'inquadratura
// Il punto del pezzo che si vede in (x, y): e' quello che deve restare sotto le dita o sotto il puntatore mentre si ingrandisce
const pelle = (x, y) => {
  if (!corrente) { const [cx, cy] = mira(); return [(x - cx - sc[0]) / zoom, (y - cy - sc[1]) / zoom]; }
  const r = new THREE.Raycaster(); r.setFromCamera({ x: (x - base.x) / base.w * 2 - 1, y: 1 - (y - base.y) / base.h * 2 }, cam); const o = r.intersectObject(corrente.group, true)[0];
  return o ? perno.worldToLocal(o.point) : centro.clone().add(nelPezzo(base.x + base.cx - x, base.y + base.cy - y, scala(), verso));
};
const porta = (P, x, y, s, libero) => { // ingrandisce fino a s mettendo quel punto in (x, y); libero: senza i limiti, finche' le dita sono giu'
  zoomM = inversa(adatta, s); const [cx, cy] = mira(); if (!corrente) { scM = [x - cx - P[0] * zoomM, y - cy - P[1] * zoomM]; return; }
  const D = occhio.length(), [se, co] = alto();
  for (let i = libero ? 1 : 3; i--;) { const v = P.clone().sub(centroM).applyQuaternion(versoM), k = base.K * s * D / (D - v.y * se - v.z * co); centroM.add(nelPezzo(x - cx - v.x * k, y - cy - (v.z * se - v.y * co) * k, k)); if (!libero) centroM.copy(sulPezzo(centroM, zoomM)[0]); }
};
const intero = () => { zoomM = 1; if (corrente) centroM.set(0, 0, 0); scM = [0, 0]; grezzo = null; };
const ingrandisci = (k, x, y) => { // con pulsanti e tastiera attorno al centro; con rotellina e doppio tocco attorno al punto (x, y)
  const s = limita(resa(adatta, zoomM) * k, adatta, massimo()); if (x === undefined) zoomM = inversa(adatta, s); else porta(pelle(x, y), x, y, s); assesta();
};
const assesta = () => { // zoom nei limiti e pezzo in vista
  grezzo = null; zoomM = Math.min(zoomM, massimo()); if (zoomM < 1.06) intero(); else if (corrente) centroM.copy(sulPezzo(centroM, zoomM)[0]);
  if (zoomM === 1) { modo = 'ruota'; deciso = false; } else if (!deciso) modo = zoomM > 1.15 ? 'sposta' : 'ruota';
  comandi(); muovi();
};

/* ---- Gesti. Nella pagina: un dito sul pezzo lo gira in ogni direzione e la pagina resta ferma, ai lati e fuori dalla scena si continua a scorrere.
   Due dita, un tocco o il pulsante aprono la vista grande. Li' un dito gira il pezzo, o lo sposta quando e' ingrandito; due dita lo ingrandiscono e lo spostano ---- */
const dita = new Map(); let gesto = null, spinta = null, grezzo = null, ultimo = null, singolo = 0, modo = 'ruota', deciso = false, tatto = matchMedia('(pointer:coarse)').matches;
const tra = () => { const [a, b] = [...dita.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)) }; };
const sopra = (x, y, tolleranza = 32) => { // il punto e' sul pezzo? Un tubo e' sottile e un dito e' largo: vale anche poco fuori dal bordo
  const r = (corrente ? cv : foto).getBoundingClientRect(); if (corrente) return vicino(sagoma(verso, centro, scala()), x - r.left - base.cx, y - r.top - base.cy)[2] <= tolleranza;
  const c = CONTORNI[stato.tipo]; return vicino((c ? c[1] : [[0, 0], [1000, 0], [1000, 1000], [0, 1000]]).map(([a, e]) => [r.left + a * r.width / 1000, r.top + e * r.height / 1000]), x, y)[2] <= tolleranza;
};
// Nella pagina il dito prende il pezzo anche in tutto il cerchio che il pezzo occupa da fermo: girandolo si vede piu' corto, ma lo stesso gesto nello stesso punto
// deve continuare a girarlo, non scorrere la pagina. Ai lati restano sempre due strisce per scorrere
const presa = (x, y) => {
  if (sopra(x, y)) return true; const r = (corrente ? cv : foto).getBoundingClientRect(), s = vista.getBoundingClientRect(), c = CONTORNI[stato.tipo];
  const cx = r.left + (corrente ? base.cx : r.width / 2), cy = r.top + (corrente ? base.cy : r.height / 2), raggio = corrente ? base.raggio : Math.max(...(c ? c[1] : [[0, 0]]).map(([a, e]) => Math.hypot((a / 1000 - .5) * r.width, (e / 1000 - .5) * r.height)));
  return Math.hypot(x - cx, y - cy) <= Math.min(raggio + 32, cx - s.left - 48, s.right - cx - 48);
};
const inizia = (e, altro) => { const g = { che: '', x: e.clientX, y: e.clientY, t: e.timeStamp, su: true, ...altro }; g.corsa = [[e.timeStamp, g.x, g.y]]; return g; };
const segui = (che, dx, dy) => che === 'sposta' ? sposta(dx, dy) : (gira(dx, dy), true);
const ferma2 = e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }; // il secondo dito non scorre la pagina. Solo mentre il primo e' sul pezzo: altrove lo scorrimento non aspetta nessuno
const afferra = (id, p) => { if (!dita.size) document.addEventListener('touchstart', ferma2, { passive: false }); dita.set(id, p); altre.delete(id); try { cv.setPointerCapture(id); } catch (x) {} };
const lascia = id => { const c = id === undefined ? dita.clear() : dita.delete(id); if (!dita.size) document.removeEventListener('touchstart', ferma2); return c; };
const giu = (e, preso) => {
  if (chiude || dita.size > 1 || (e.button && !(aperta && e.button === 2))) return;
  if (corrente) { const r = cv.getBoundingClientRect(); base.x = r.left; base.y = r.top; } // la pagina puo' essere scorsa da quando il pezzo e' stato inquadrato
  tatto = e.pointerType === 'touch'; afferra(e.pointerId, { x: e.clientX, y: e.clientY }); if (tatto && dita.size < 2 && altre.size) afferra(...altre.entries().next().value);
  fermaOnda(true); spinta = null; if (!corrente) setTimeout(suggerisci, 500);
  if (dita.size === 2) { clearTimeout(singolo); ultimo = grezzo = null; const m = tra(); gesto = { che: 'pizzica', d: m.d, s: resa(adatta, zoomM), intero: zoomM === 1, con: corrente, P: pelle(m.x, m.y) }; }
  else gesto = inizia(e, { su: preso === true || aperta || !tatto || presa(e.clientX, e.clientY), altro: e.button === 2 || e.shiftKey });
};
cv.addEventListener('pointerdown', giu);
// Il pollice cade spesso sui pulsanti in fondo alla scena: toccandoli funzionano, trascinando si gira il pezzo anche da li'
for (const b of $$('.aiuti button')) { let da = null;
  b.addEventListener('pointerdown', e => { da = e.pointerType === 'touch' && !aperta ? e : null; });
  b.addEventListener('pointermove', e => { if (!da || e.pointerId !== da.pointerId || Math.hypot(e.clientX - da.clientX, e.clientY - da.clientY) < 16) return; const d = da; da = null; giu(d, true); });
}
// Il pezzo nella pagina e' basso: nel pizzico un dito cade spesso sul titolo o sulle schede. Basta che l'altro sia sul pezzo
const altre = new Map(); // dita appoggiate fuori
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.target !== cv) { if (dita.size === 1) giu(e); else altre.set(e.pointerId, { x: e.clientX, y: e.clientY }); } });
document.addEventListener('pointermove', e => { const p = altre.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => altre.delete(e.pointerId));
cv.addEventListener('pointermove', e => {
  const p = dita.get(e.pointerId), g = gesto; if (!p || !g) return; const x = e.clientX, y = e.clientY;
  if (g.che === 'pizzica') {
    if (dita.size < 2) return; const a = tra(); p.x = x; p.y = y; const b = tra();
    if (!aperta) { if (b.d < g.d * 1.08) return; apri(true); g.apre = true; g.s = resa(adatta, zoom); } // allargando le dita si apre la vista grande, e il pezzo continua a crescere tra le dita
    if (g.con !== corrente) { g.con = corrente; g.P = pelle(a.x, a.y); } // il 3D e' arrivato a meta' gesto
    const m = massimo(); g.s *= b.d / a.d; g.x = b.x; g.y = b.y; // oltre i limiti il pezzo oppone resistenza
    porta(g.P, b.x, b.y, g.s > m ? m * (g.s / m) ** .3 : g.s < adatta && !g.apre ? adatta * Math.sqrt(g.s / adatta) : g.s, true);
    zoom = zoomM; if (corrente) centro.copy(centroM); else sc = [...scM]; muovi(); return;
  }
  if (!g.che) {
    const X = x - g.x, Y = y - g.y, h = Math.hypot(X, Y), soglia = tatto ? 7 : 4; if (h < soglia) return;
    if (!g.su && Math.abs(Y) > Math.abs(X)) { gesto = null; return; } // sta scorrendo la pagina
    g.che = (modo === 'sposta') !== !!g.altro ? 'sposta' : 'ruota'; p.x = g.x + X * soglia / h; p.y = g.y + Y * soglia / h; if (!girato) { girato = true; suggerisci(); }
  }
  const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; segui(g.che, dx, dy); g.corsa.push([e.timeStamp, x, y]);
});
const alza = e => {
  if (!lascia(e.pointerId)) return; const g = gesto; gesto = null; if (!g || chiude) return;
  if (g.che === 'pizzica') {
    if (g.intero && !g.apre && zoomM < .8) return chiudi(); // pezzo intero e dita che si stringono: si torna alla pagina
    if (aperta && g.x !== undefined && g.con === corrente) porta(g.P, g.x, g.y, limita(g.s, adatta, massimo())); assesta(); for (const p of dita.values()) gesto = inizia(e, { ...p, t: -1e9 }); return; // il dito rimasto puo' continuare
  }
  if (e.type === 'pointercancel') { if (aperta) assesta(); return; }
  if (!g.che) { if (e.timeStamp - g.t < 500 && !g.altro) tocca(e.clientX, e.clientY); return; }
  // lasciandolo in corsa il pezzo continua per un attimo
  const c = g.corsa, u = c[c.length - 1], a = c.find(q => q !== u && u[0] - q[0] < 90) || c[c.length - 2]; grezzo = null;
  if (a && !fermo && e.timeStamp - u[0] < 100) { const ms = Math.max(16, u[0] - a[0]); spinta = { che: g.che, x: (u[1] - a[1]) / ms, y: (u[2] - a[2]) / ms }; if (Math.hypot(spinta.x, spinta.y) < .12) spinta = null; }
  if (g.che === 'sposta' && !spinta) assestaPosto(); muovi();
};
cv.addEventListener('pointerup', alza); cv.addEventListener('pointercancel', alza);
const assestaPosto = () => { grezzo = null; if (corrente) centroM.copy(sulPezzo(centroM, zoomM, .5)[0]); };
const scivola = ms => {
  const s = spinta, k = Math.exp(-ms / 240), dentro = segui(s.che, s.x * ms, s.y * ms); s.x *= k; s.y *= k;
  if (!dentro || Math.hypot(s.x, s.y) < .03) { spinta = null; if (s.che === 'sposta') assestaPosto(); }
};
// Il browser non deve scorrere o ingrandire la pagina quando il dito e' sul pezzo: glielo si dice al primo contatto, dopo e' tardi
const blocca = e => { const t = e.targetTouches[0]; if (e.cancelable && (aperta || e.touches.length > 1 || (e.type === 'touchstart' ? presa(t.clientX, t.clientY) : gesto && (gesto.su || gesto.che)))) e.preventDefault(); };
cv.addEventListener('touchstart', blocca, { passive: false }); cv.addEventListener('touchmove', blocca, { passive: false });
const tocca = (x, y) => { // un tocco apre la vista grande. Li' un tocco gira di 45 gradi, o porta al centro il punto toccato; due tocchi ingrandiscono o tornano al pezzo intero
  const ora = performance.now(), doppio = ultimo && ora - ultimo.t < 330 && Math.hypot(x - ultimo.x, y - ultimo.y) < 44; ultimo = doppio ? null : { t: ora, x, y }; clearTimeout(singolo);
  if (!aperta) { if (sopra(x, y, 14)) apri(); return; }
  if (doppio) { if (zoomM > 1.5) { intero(); assesta(); } else ingrandisci(3 / resa(adatta, zoomM), x, y); return; }
  singolo = setTimeout(() => { if (!aperta || chiude) return; if (modo === 'sposta') { const [cx, cy] = mira(); centroMeta(cx - x, cy - y); } else if (sopra(x, y)) ruotaDi(0, Math.PI / 4); }, 340);
};
const centroMeta = (dx, dy) => { if (corrente) centroM.copy(sulPezzo(centroM.clone().add(nelPezzo(dx, dy, base.K * resa(adatta, zoomM))), zoomM, .5)[0]); else scM = [scM[0] + dx, scM[1] + dy]; muovi(); };
cv.addEventListener('contextmenu', e => { if (aperta) e.preventDefault(); });
// Rotellina e trackpad. Nella pagina la rotellina scorre e Ctrl + rotellina ingrandisce la pagina, come sempre; il pizzico del trackpad (Ctrl finto) apre la vista grande
let ctrl = false; for (const n of ['keydown', 'keyup']) addEventListener(n, e => { if (e.key === 'Control') ctrl = n === 'keydown'; }); addEventListener('blur', () => { ctrl = false; });
vista.addEventListener('wheel', e => {
  if (!aperta && !(e.ctrlKey && !ctrl)) return; e.preventDefault(); if (chiude || (!aperta && e.deltaY >= 0)) return; if (!aperta) apri();
  const d = e.deltaY * [1, 33, 300][e.deltaMode]; ingrandisci(Math.exp(-(e.ctrlKey ? limita(d, -25, 25) * .012 : limita(d, -160, 160) * .0018)), e.clientX, e.clientY);
}, { passive: false });
let sg = 1; for (const n of ['gesturestart', 'gesturechange']) vista.addEventListener(n, e => { // trackpad con Safari; su iPhone ci pensano gia' le dita
  e.preventDefault(); if (dita.size || chiude) return; if (n === 'gesturestart') { sg = 1; return; } if (!aperta) { if (e.scale < 1.05) return; apri(); } ingrandisci(e.scale / sg, e.clientX, e.clientY); sg = e.scale;
}, { passive: false });

/* ---- Vista grande ---- */
let tornaA = null, casa;
const accorciato = () => { const p = PRODOTTI[stato.tipo], v = val(); return !!p.mostra && p.mostra(v) < v.L; };
const suggerisci = () => { // su telefono c'e' posto per una cosa sola: prima come si gira, poi che il pezzo disegnato e' piu' corto
  const m = modo === 'sposta', corto = accorciato(), giri = 'Trascina per ruotare'; $('#nota').textContent = !corrente && partito && (aperta || arretrati[0] || arretrati[1]) ? 'Un attimo, arriva il 3D'
    : !aperta ? (!corto ? giri : grande.matches ? 'Vista accorciata. ' + giri : girato || stato.scelto ? 'Vista accorciata' : giri)
    : tatto ? `Un dito ${m ? 'sposta' : 'ruota'}, due dita ingrandiscono` : `Trascina per ${m ? 'spostare' : 'ruotare'}, usa la rotellina per ingrandire`;
};
const comandi = () => {
  $$('.comandi [data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === modo)); suggerisci();
  $('[data-zoom="-1"]').setAttribute('aria-disabled', zoomM <= 1); $('[data-zoom="1"]').setAttribute('aria-disabled', zoomM >= massimo() * .99);
};
// Finche' la vista e' aperta il resto della pagina non si tocca e non si raggiunge con la tastiera
const isola = si => { for (let e = scena; e !== document.body; e = e.parentElement) for (const f of e.parentElement.children) if (f !== e) f.inert = si; };
document.addEventListener('focusin', e => { if (aperta && !vista.contains(e.target)) vista.focus({ preventScroll: true }); }); // per i browser senza inert
const riparti = ([x, y, s]) => { // cambia lo spazio, ma il pezzo riparte da dove si vedeva: stesso punto dello schermo, stessa grandezza
  if (corrente) { inquadra(); adatta = misura(verso).a; zoom = inversa(adatta, s / base.K); centro.copy(nelPezzo(x - base.x - base.cx, y - base.y - base.cy, s, verso)); }
  else { const [cx, cy] = mira(); zoom = s / foto.offsetHeight; sc = [x - cx, y - cy]; }
};
const apri = pizzico => {
  if (aperta || !scena.classList.contains('gira')) return; avvia();
  const r = (corrente ? cv : foto).getBoundingClientRect(), da = corrente ? [r.left + base.cx, r.top + base.cy, scala()] : [r.left + r.width / 2, r.top + r.height / 2, r.height];
  // un passo in piu' nella cronologia: il tasto Indietro del telefono chiude la vista invece di lasciare la pagina
  try { if (stato.scelto) history.replaceState(history.state, '', codice()); history.pushState({ vista: 1 }, ''); } catch (e) {}
  const v = val(), p = PRODOTTI[stato.tipo]; $('#vNome').textContent = p.nome; $('#vDati').textContent = p.sigla(v) + (accorciato() ? ', vista accorciata' : '');
  tornaA = document.activeElement; fermaOnda(); aperta = true; spinta = grezzo = null; modo = 'ruota'; deciso = false; scena.classList.add('ampia');
  for (const [k, n] of Object.entries({ role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vNome' })) vista.setAttribute(k, n);
  isola(true); casa = da; riparti(da); if (pizzico) { zoomM = zoom; if (corrente) centroM.copy(centro); else scM = [...sc]; } else intero();
  comandi(); disegna(); muovi(); vista.focus({ preventScroll: true });
};
const chiudi = () => {
  if (!aperta || chiude) return; chiude = true; lascia(); gesto = spinta = grezzo = null; clearTimeout(singolo); scena.classList.add('esce');
  if (corrente) { // il pezzo torna al suo posto nella pagina
    const qui = base; base = calcola(false) || qui; const c = base, s = c.K * misura(versoM).a; base = qui; zoomM = inversa(adatta, s / base.K); centroM.copy(nelPezzo(c.x + c.cx - base.x - base.cx, c.y + c.cy - base.y - base.cy, s));
  }
  else { const [cx, cy] = mira(); scM = [casa[0] - cx, casa[1] - cy]; zoomM = casa[2] / foto.offsetHeight; }
  muovi(); setTimeout(finisci, fermo ? 0 : 340); try { if (history.state && history.state.vista) history.back(); } catch (e) {}
};
const finisci = () => {
  aperta = chiude = false; scena.classList.remove('ampia', 'esce'); isola(false); for (const k of ['role', 'aria-modal', 'aria-labelledby']) vista.removeAttribute(k);
  zoom = 1; intero(); sc = [0, 0]; if (corrente) { centro.set(0, 0, 0); inquadra(); adatta = misura(verso).a; } modo = 'ruota'; suggerisci(); disegna(); muovi();
  (tornaA && tornaA !== document.body ? tornaA : vista).focus({ preventScroll: true });
};
addEventListener('popstate', () => { if (!(history.state && history.state.vista)) chiudi(); });
if (history.state && history.state.vista) history.back(); // pagina ricaricata a vista aperta: riparte dalla pagina

document.addEventListener('click', e => {
  const b = e.target.closest('.scena button'); if (!b || b.getAttribute('aria-disabled') === 'true' || chiude) return;
  if (b.id === 'ingrandisci') apri();
  if (b.id === 'chiudi') chiudi();
  if (b.id === 'dividi') { diviso = !diviso; scriviDividi(); if (aperta) { intero(); assesta(); } muovi(); }
  if (b.id === 'ricentra') { if (corrente) versoM.set(0, 0, 0, 1); spinta = null; intero(); assesta(); }
  if (b.dataset.zoom) { spinta = null; ingrandisci(b.dataset.zoom > 0 ? 1.6 : 1 / 1.6); }
  if (b.dataset.modo) { if (b.dataset.modo === 'ruota' && modo === 'ruota') ruotaDi(0, Math.PI / 4); modo = b.dataset.modo; deciso = true; comandi(); } // "Ruota" toccato di nuovo gira di 45 gradi
});
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || chiude || !(aperta || e.target === cv)) return;
  const k = e.key, f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], tasto = e.target.closest('button');
  if (f) { fermaOnda(); spinta = null; if (modo === 'sposta') centroMeta(f[0] * 70, f[1] * 70); else ruotaDi(f[1] * .25, f[0] * .4); }
  else if (!aperta && /^(Enter| |\+)$/.test(k)) apri();
  else if (aperta && k === 'Escape') chiudi();
  else if (aperta && (k === '+' || k === '=')) ingrandisci(1.6);
  else if (aperta && k === '-') ingrandisci(1 / 1.6);
  else if (aperta && k === '0') $('#ricentra').click();
  else if (!(aperta && !tasto && /^( |PageUp|PageDown|Home|End)$/.test(k))) return; // la pagina sotto non deve scorrere
  e.preventDefault();
});

/* ---- Caricamento ---- */
const ascolta = () => {
  new ResizeObserver(() => { inquadra(); disegna(); muovi(); }).observe(cv);
  new IntersectionObserver(e => { visibile = e[e.length - 1].isIntersecting; muovi(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { lascia(); altre.clear(); gesto = spinta = null; } muovi(); });
  // il telefono puo' chiudere il 3D per liberare memoria: torna l'immagine ferma, poi il 3D si ricostruisce
  cv.addEventListener('webglcontextlost', () => { ferma(); scena.classList.remove('viva', 'parti'); });
  cv.addEventListener('webglcontextrestored', () => { RCS.init(R3, scene); modello(); scena.classList.add('viva'); });
};
const carica = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const pausa = () => new Promise(ok => setTimeout(ok)); // tra un lavoro pesante e l'altro passano tocchi e scorrimento
const avvia = async () => {
  if (partito) return; partito = true;
  try { await carica('three.min.js'); await pausa(); await carica('models.js'); await pausa(); crea(); await pausa(); modello(); ascolta(); scena.classList.add('viva'); } catch (e) { R3 = corrente = null; chiudi(); scena.classList.remove('gira'); cv.removeAttribute('tabindex'); }
};
const presto = () => document.readyState === 'complete' ? avvia() : addEventListener('load', avvia, { once: true });
['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(e => addEventListener(e, avvia, { passive: true, once: true }));

/* ---- Mobile: sfondo pieno quando il 3D resta fisso in alto ---- */
const fissa = () => scena.classList.toggle('fissa', !grande.matches && scrollY > 20 && scena.getBoundingClientRect().top <= 1);
addEventListener('scroll', fissa, { passive: true });
addEventListener('resize', () => { posto(); suggerisci(); }); document.fonts?.ready.then(() => { postoPer = ''; posto(); if (corrente) { inquadra(); muovi(); } });
suggerisci();

return {
  modello,
  nuovo() { diviso = false; quota = 0; moto = 1; spinta = null; arretrati = [0, 0]; if (corrente) { verso.set(0, 0, 0, 1); versoM.set(0, 0, 0, 1); adatta = 1; } },
  unisci() { diviso = false; }
};
})();
