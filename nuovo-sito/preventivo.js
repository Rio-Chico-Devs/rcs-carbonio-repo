// Pagina Preventivo
{
const mostra = () => {
  const su = stato.tipo === 'custom', d = su ? 'Descrivi nelle note il pezzo che ti serve' : dati();
  $('#rNome').textContent = su ? 'Componente su misura' : PRODOTTI[stato.tipo].nome;
  $('#rDati').textContent = d[0].toUpperCase() + d.slice(1);
  $('#rImg').src = su ? 'img/componenti.webp' : `img/p-${stato.tipo}.webp`;
  $('.riepilogo a').textContent = su ? 'Vedi prodotti' : 'Modifica';
  $('#f-note').required = su;
};
mostra(); addEventListener('hashchange', () => { if (leggi(location.hash)) { ricorda(); mostra(); } });
/* Prototipo: l'invio va collegato in WordPress */
$('#modulo').addEventListener('submit', e => { e.preventDefault(); $('#esito').textContent = 'Prototipo: la richiesta è completa, ma l’invio non è ancora collegato.'; });
}
