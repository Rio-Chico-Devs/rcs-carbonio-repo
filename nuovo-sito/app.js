// Pagina Prodotti
{
$('#scelta').innerHTML = Object.entries(PRODOTTI).map(([k, p]) => `<button data-tipo="${k}"><img src="img/p-${k}.webp" alt="" width="92" height="66">${p.nome}</button>`).join('');

/* ---- Scena 3D ---- */
let R3, scene, cam, perno, ruota, ombra, corrente, visibile = true, sporco = true, rx = 0, ry = 0, tx = 0, ty = 0;
const cv = $('#c3d');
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
  cv.addEventListener('pointerup', () => giu = null);
  cv.addEventListener('pointercancel', () => { if (giu) [, , tx, ty] = giu; giu = null; }); // il dito stava scorrendo la pagina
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
const aggiorna = () => {
  const p = PRODOTTI[stato.tipo], g = p.vol(val()) / 1000 * DENSITA;
  $('#peso').textContent = g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, g < 10 ? 1 : 0) + ' g';
  $$('[data-fin]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fin === stato.fin));
  ricorda();
};
let attesa; const ricalcola = () => { aggiorna(); cancelAnimationFrame(attesa); attesa = requestAnimationFrame(modello); };
const riempi = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
const apri = tipo => {
  stato.tipo = tipo; const p = PRODOTTI[tipo], v = stato.v[tipo];
  $('#nome').textContent = p.nome; $('#desc').textContent = p.desc;
  $('#campi').innerHTML = p.campi.map(f => { const a = `data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.k]}" aria-label="${f.nome}"`; return `<div class="campo"><span>${f.nome}<span class="un">, ${f.u}</span></span><span class="num"><button type="button" class="piu" data-passo="-1" aria-label="Diminuisci: ${f.nome}">−</button><input type="number" inputmode="decimal" ${a}><button type="button" class="piu" data-passo="1" aria-label="Aumenta: ${f.nome}">+</button><span class="u">${f.u}</span></span><input type="range" ${a}></div>`; }).join('');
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
// se il dito stava scorrendo la pagina, il cursore toccato torna al suo valore
let tocco = null; const c0 = $('#campi');
c0.addEventListener('pointerdown', e => { tocco = e.target.type === 'range' ? [e.target, stato.v[stato.tipo][e.target.dataset.k]] : null; });
c0.addEventListener('pointercancel', () => { if (!tocco) return; const [i, n] = tocco; tocco = null; requestAnimationFrame(() => { i.value = n; i.dispatchEvent(new Event('change', { bubbles: true })); }); });
$('#campi').addEventListener('input', e => imposta(e)); $('#campi').addEventListener('change', e => imposta(e, true));
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) apri(b.dataset.tipo);
  if (b.dataset.passo) { const i = b.parentElement.querySelector('input'); i.value = +(parseFloat(i.value || 0) + b.dataset.passo * i.step).toFixed(2); i.dispatchEvent(new Event('change', { bubbles: true })); }
  if (b.dataset.fin) { stato.fin = b.dataset.fin; ricalcola(); }
});

/* ---- Mobile: sfondo pieno quando il 3D resta fisso in alto ---- */
const fissa = () => { const s = $('.scena'); s.classList.toggle('fissa', innerWidth < 900 && scrollY > 20 && s.getBoundingClientRect().top <= 1); };
addEventListener('scroll', fissa, { passive: true });
addEventListener('hashchange', () => { if (leggi(location.hash) && stato.tipo !== 'custom') apri(stato.tipo); });
apri(stato.tipo === 'custom' ? 'tubo' : stato.tipo);
}
