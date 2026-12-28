// Pagina Azienda: lo scorrimento verticale cambia fase dentro la cornice fissa
{
const sez = $('.fasi'), passi = $$('.passo'), foto = $$('.cornice img'), testi = $$('.fase'), anni = $$('.anni a'), box = $('.testi'); let ora = -1;
const misura = () => { box.style.height = testi[Math.max(0, ora)].offsetHeight + 'px'; };
const segui = () => {
  const n = Math.max(0, Math.min(passi.length - 1, Math.round(-sez.getBoundingClientRect().top / passi[0].offsetHeight)));
  if (n === ora) return; ora = n;
  [foto, testi].forEach(g => g.forEach((e, i) => e.classList.toggle('on', i === n)));
  misura();
  anni.forEach((a, i) => { const q = i === n - 1; a.classList.toggle('qui', q); q ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
};
addEventListener('scroll', segui, { passive: true }); addEventListener('resize', () => { segui(); misura(); }); segui();
document.fonts?.ready.then(misura);
// le altre foto della storia si caricano dopo la prima
const carica = () => foto.forEach(f => { if (f.dataset.src) { f.src = f.dataset.src; delete f.dataset.src; } });
document.readyState === 'complete' ? carica() : addEventListener('load', carica);
}
// Atleti: il pannello toccato si apre, gli altri si stringono
$$('.pannelli button').forEach((b, i, g) => b.addEventListener('click', () => g.forEach(e => e.setAttribute('aria-pressed', e === b))));
