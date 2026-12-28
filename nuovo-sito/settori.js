// Pagina Settori: l'immagine fissa cambia insieme al capitolo che si sta leggendo
{
const capitoli = $$('.capitoli article'), quadri = $$('.quadro img'), voci = $$('.indice a'); let ora = -1;
const segui = () => {
  const y = innerHeight * .5; let n = 0;
  capitoli.forEach((c, i) => { if (c.getBoundingClientRect().top < y) n = i; });
  if (n === ora) return; ora = n;
  quadri.forEach((q, i) => q.classList.toggle('on', i === n));
  voci.forEach((v, i) => { v.classList.toggle('qui', i === n); i === n ? v.setAttribute('aria-current', 'true') : v.removeAttribute('aria-current'); });
};
addEventListener('scroll', segui, { passive: true }); addEventListener('resize', segui); segui();
}
