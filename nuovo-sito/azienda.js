// Pagina Azienda: lo scorrimento verticale cambia fase dentro la cornice fissa
{
const sez = $('.fasi'), passi = $$('.passo'), foto = $$('.cornice img'), testi = $$('.fase'), anni = $$('.anni a'), box = $('.testi'), riquadro = $('.racconta'); let ora = -1;
// Ogni foto sa quanto e' alto il riquadro di testo della sua fase, per tenere il soggetto sopra (--pan nel CSS)
const misura = () => {
  const bordo = riquadro.offsetHeight - box.offsetHeight + 10; box.style.height = testi[Math.max(0, ora)].offsetHeight + 'px';
  foto.forEach((f, i) => f.style.setProperty('--pan', testi[i].offsetHeight + bordo + 'px'));
};
const segui = () => {
  const alto = passi[0].offsetHeight; if (!alto) return; // schermi bassissimi: la storia e' tutta di seguito
  const n = Math.max(0, Math.min(passi.length - 1, Math.round(-sez.getBoundingClientRect().top / alto)));
  if (n === ora) return; ora = n;
  [foto, testi].forEach(g => g.forEach((e, i) => e.classList.toggle('on', i === n)));
  misura();
  anni.forEach((a, i) => { const q = i === n - 1; a.classList.toggle('qui', q); q ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
};
addEventListener('scroll', segui, { passive: true }); addEventListener('resize', () => { segui(); misura(); }); segui();
document.fonts?.ready.then(misura);
// le altre foto della storia si caricano dopo la prima
const carica = () => $('.cornice').classList.add('pronte');
document.readyState === 'complete' ? carica() : addEventListener('load', carica);
}
// Atleti: il pannello toccato si apre, gli altri si stringono
$$('.pannelli button').forEach((b, i, g) => b.addEventListener('click', () => g.forEach(e => e.setAttribute('aria-pressed', e === b))));
