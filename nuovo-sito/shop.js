// Pagina Shop: scelta del bastone, aggiunta alla richiesta, lente e vista a tutto schermo
{
const shop = $('#shop'), schede = $$('.bastone'), scelte = $$('.rastrelliera a'), paia = n => n === 1 ? '1 paio' : n + ' paia', virgola = n => String(n).replace('.', ',');

/* ---- Modello scelto: sta nell'indirizzo, #gold oppure #b=gold&l=150 quando arriva da un link ---- */
let qui = '';
const scegli = (k, nuovo) => {
  qui = k; shop.classList.add('pronto'); shop.classList.toggle('vuoto', FIGURE[k] !== k); schede.forEach(s => { s.hidden = s.id !== k; });
  scelte.forEach(a => { const on = a.hash === '#' + k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  if (nuovo) try { history.replaceState(history.state, '', '#' + k); } catch (e) {}
};
const arriva = () => {
  const o = capisci(location.hash), k = o && o.b || location.hash.slice(1);
  scegli(Object.keys(BASTONI).includes(k) ? k : qui || shop.dataset.primo); if (o && o.l) $('#cm-' + k).value = virgola(o.l);
};
scelte.forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); scegli(a.hash.slice(1), true); }));
addEventListener('hashchange', arriva); arriva();

/* ---- Lunghezza, paia, richiesta ---- */
schede.forEach(s => {
  const l = $('#cm-' + s.id), n = $('#n-' + s.id), esito = s.querySelector('.fatta'), quante = () => Math.min(9999, Math.max(1, parseInt(n.value.replace(/\D/g, '')) || 1));
  const vuota = () => esito.replaceChildren();
  const passo = (i, d) => { i.value = i === n ? Math.min(9999, Math.max(1, quante() + d)) : virgola(Math.min(250, Math.max(50, cm(l.value) ? cm(l.value) + d * 5 : +l.dataset.parte))); vuota(); };
  const sistema = () => { n.value = quante(); if (l.value.trim()) { const c = cm(l.value); l.value = c ? virgola(c) : ''; l.placeholder = c ? '?' : '50–250'; } };
  s.querySelector('.quanto').addEventListener('click', e => { const b = e.target.closest('.piu'); if (b) passo(b.parentNode.querySelector('input'), +b.dataset.passo); });
  [l, n].forEach(i => {
    i.addEventListener('change', sistema); i.addEventListener('input', vuota); i.addEventListener('focus', () => i.select());
    i.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); passo(i, d); } if (e.key === 'Enter') { e.preventDefault(); sistema(); if (i === l) n.focus(); else s.querySelector('.btn').click(); } });
  });
  s.querySelector('.manda').addEventListener('click', e => { sistema(); condividi(e.currentTarget, location.href.split('#')[0] + bastone(s.id, cm(l.value)), `Bastone ${BASTONI[s.id]}, RCS Carbonio`); });
  s.querySelector('.btn').addEventListener('click', e => {
    e.preventDefault(); sistema(); const c = cm(l.value), q = quante(); aggiungi(bastone(s.id, c), q);
    const p = document.createElement('p'), a = document.createElement('a');
    p.textContent = `Aggiunto: ${paia(q)}, ${c ? virgola(c) + ' cm' : 'lunghezza da scegliere insieme'}.`; a.href = 'preventivo.html'; a.className = 'btn chiaro'; a.textContent = 'Vai alla richiesta';
    esito.replaceChildren(p, a);
    // su telefono la conferma puo' finire sotto la barra in basso
    requestAnimationFrame(() => { const sotto = a.getBoundingClientRect().bottom - innerHeight + 96; if (sotto > 0 && !grande.matches) scrollBy({ top: sotto, behavior: fermo ? 'auto' : 'smooth' }); });
  });
});

/* ---- I dettagli compaiono quando ci si arriva scorrendo lungo il bastone ---- */
if (window.IntersectionObserver && !fermo) {
  const o = new IntersectionObserver(v => v.forEach(x => { if (x.isIntersecting) { x.target.classList.add('su'); o.unobserve(x.target); } }), { rootMargin: '0px 0px -70px', threshold: .35 });
  shop.classList.add('scopre'); $$('.lente').forEach(f => o.observe(f));
}

/* ---- Lente: col mouse si passa sul bastone e lo si vede tre volte piu' grande ---- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const ZOOM = 3, lente = document.createElement('div'); lente.id = 'lente'; lente.hidden = true; lente.setAttribute('aria-hidden', 'true'); document.body.append(lente);
  const via = () => { lente.hidden = true; };
  $('.rastrelliera').addEventListener('pointermove', e => {
    const a = e.target.closest('a'), i = a && a.querySelector('img'), r = i && i.getBoundingClientRect();
    if (e.pointerType !== 'mouse' || !r || r.width < r.height * 3 || e.clientX < r.left || e.clientX > r.right) return via();
    const k = a.hash.slice(1); if (FIGURE[k] !== k) return via(); // modello ancora senza foto
    const asse = r.top + r.height * .617, m = lente.offsetWidth / 2, y = asse + (e.clientY - asse) * .6 - r.top; // resta sempre vicino al bastone
    if (lente.dataset.k !== k) { lente.dataset.k = k; lente.style.backgroundImage = `url(img/b-${k}-o${devicePixelRatio > 1.2 ? 'l' : ''}.webp),linear-gradient(160deg,#fff,#e6ecf0)`; }
    lente.hidden = false; const R = lente.offsetWidth / 2 || m;
    lente.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px,auto`; lente.style.backgroundPosition = `${R - (e.clientX - r.left) * ZOOM}px ${R - y * ZOOM}px,0 0`;
    lente.style.transform = `translate(${e.clientX - R}px,${e.clientY - R}px)`;
  });
  ['pointerleave', 'click'].forEach(n => $('.rastrelliera').addEventListener(n, via)); addEventListener('scroll', via, { passive: true });
}

/* ---- Vista a tutto schermo: due dita per ingrandire, una per spostare; X, Esc o Indietro per chiudere ---- */
const foto = $('#foto'), vista = foto.querySelector('.vista'), tavolo = foto.querySelector('.tavolo'), img = $('#fImg'), NOMI = ['Intero', 'Impugnatura', 'Fusto', 'Puntale'], resto = [...document.body.children].filter(n => n !== foto && n.tagName !== 'SCRIPT');
let aperta = false, parte = 0, prima = null, s = 1, x = 0, y = 0, base = [1, 1], area = [0, 0, 1, 1];
const massimo = () => parte ? 5 : 12;
const posa = () => {
  const w = base[0] * s, h = base[1] * s, mx = Math.max(0, (w - area[2]) / 2), my = Math.max(0, (h - area[3]) / 2);
  x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
  img.style.width = w + 'px'; img.style.height = h + 'px'; img.style.transform = `translate(${area[0] + area[2] / 2 + x - w / 2}px,${area[1] + area[3] / 2 + y - h / 2}px)`;
  foto.querySelectorAll('[data-zoom]').forEach(b => b.setAttribute('aria-disabled', String(b.dataset.zoom > 0 ? s > massimo() - .01 : s < 1.01)));
};
// Ingrandisce tenendo fermo il punto (px, py) dello schermo
const allarga = (f, px = area[0] + area[2] / 2, py = area[1] + area[3] / 2) => {
  const n = Math.min(massimo(), Math.max(1, s * f)), cx = px - area[0] - area[2] / 2, cy = py - area[1] - area[3] / 2;
  x = cx - (cx - x) * n / s; y = cy - (cy - y) * n / s; s = n; posa();
};
const misura = () => {
  const r = tavolo.getBoundingClientRect(), c = getComputedStyle(tavolo), t = parseFloat(c.paddingTop), b = parseFloat(c.paddingBottom), l = parseFloat(c.paddingLeft);
  area = [l, t, r.width - 2 * l, r.height - t - b]; const k = Math.min(area[2] / (img.naturalWidth || 1), area[3] / (img.naturalHeight || 1)); base = [(img.naturalWidth || 1) * k, (img.naturalHeight || 1) * k]; posa();
};
const guarda = n => {
  parte = n; s = 1; x = y = 0; const inPiedi = innerHeight > innerWidth, src = n ? `img/b-${qui}-${n}l.webp` : `img/b-${qui}-${inPiedi ? '' : 'o'}l.webp`;
  $('#fNome').textContent = BASTONI[qui]; $('#fVista').textContent = NOMI[n]; img.alt = `${BASTONI[qui]}, ${NOMI[n].toLowerCase()}`; tavolo.classList.toggle('piena', !!n);
  foto.querySelectorAll('[data-parte]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.parte === n)));
  if (img.getAttribute('src') !== src) { img.style.opacity = 0; img.src = src; } else misura();
};
img.addEventListener('load', () => { misura(); img.style.opacity = ''; });
// da: il pulsante toccato. Safari non gli da' il fuoco, e senza non si saprebbe dove tornare
const apri = (n, da) => {
  if (aperta) return; aperta = true; prima = da; foto.hidden = false; resto.forEach(r => { r.inert = true; r.setAttribute('aria-hidden', 'true'); });
  guarda(n); vista.focus({ preventScroll: true }); try { history.pushState({ vista: 1 }, ''); } catch (e) {}
};
const chiudi = () => {
  if (!aperta) return; aperta = false; dita.clear(); foto.hidden = true; resto.forEach(r => { r.inert = false; r.removeAttribute('aria-hidden'); });
  const torna = () => { if (!aperta) prima.focus({ preventScroll: true }); }; torna(); // Firefox tornando indietro nella cronologia perde il fuoco: lo si rimette dopo
  try { if (history.state && history.state.vista) { addEventListener('popstate', () => setTimeout(torna), { once: true }); history.back(); } } catch (e) {}
};
addEventListener('popstate', () => { if (!(history.state && history.state.vista)) chiudi(); });
if (history.state && history.state.vista) history.back(); // pagina ricaricata a vista aperta
addEventListener('resize', () => { if (aperta) parte ? misura() : guarda(0); });

const dita = new Map(); let mosso = 0, tocchi = 0, ultimo = 0, scorso = 0;
const centro = () => { const p = [...dita.values()]; return [p.reduce((a, b) => a + b[0], 0) / p.length, p.reduce((a, b) => a + b[1], 0) / p.length, p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0]; };
tavolo.addEventListener('pointerdown', e => { if (e.button) return; try { tavolo.setPointerCapture(e.pointerId); } catch (x) {} if (!dita.size) { mosso = scorso = 0; tocchi = 0; } dita.set(e.pointerId, [e.clientX, e.clientY]); tocchi = Math.max(tocchi, dita.size); });
tavolo.addEventListener('pointermove', e => {
  if (!dita.has(e.pointerId)) return; const a = centro(); dita.set(e.pointerId, [e.clientX, e.clientY]); const b = centro();
  mosso += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]); if (s < 1.01 && dita.size === 1) scorso += b[0] - a[0];
  x += b[0] - a[0]; y += b[1] - a[1]; if (a[2] && b[2]) allarga(b[2] / a[2], b[0], b[1]); else posa();
});
const su = e => {
  if (!dita.delete(e.pointerId) || dita.size || e.type === 'pointercancel') return;
  if (tocchi === 1 && s < 1.01 && Math.abs(scorso) > 48) return guarda((parte + (scorso < 0 ? 1 : 3)) % 4); // a misura intera, di lato si passa alla parte accanto
  if (mosso > 10 || tocchi > 1) return; const ora = Date.now(); // due tocchi vicini ingrandiscono in quel punto, o riportano all'inizio
  if (ora - ultimo < 320) { ultimo = 0; s > 1.5 ? guarda(parte) : allarga(parte ? 2.5 : 5, e.clientX, e.clientY); } else ultimo = ora;
};
['pointerup', 'pointercancel'].forEach(n => tavolo.addEventListener(n, su));
vista.addEventListener('wheel', e => { e.preventDefault(); allarga(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY); }, { passive: false });
vista.addEventListener('keydown', e => {
  const f = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (f) { x += f[0]; y += f[1]; posa(); } else if (e.key === 'Escape') chiudi(); else if (/^[+=]$/.test(e.key)) allarga(1.6); else if (e.key === '-') allarga(1 / 1.6);
  else if (e.key === 'Tab') { const b = [...foto.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.shiftKey ? i < 1 : i === b.length - 1) b[e.shiftKey ? b.length - 1 : 0].focus(); else return; } // il giro del Tab resta nella vista
  else return; e.preventDefault();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.vista) apri(+b.dataset.vista, b);
  if (b.id === 'fChiudi') chiudi();
  if (foto.contains(b) && b.dataset.parte) guarda(+b.dataset.parte);
  if (foto.contains(b) && b.dataset.zoom && b.getAttribute('aria-disabled') !== 'true') allarga(b.dataset.zoom > 0 ? 1.8 : 1 / 1.8);
});
}
