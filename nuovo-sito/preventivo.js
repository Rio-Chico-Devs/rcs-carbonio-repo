// Pagina Preventivo
{
const mostra = () => {
  const su = stato.tipo === 'custom', s = { industria: 'industria', aerospace: 'aerospace e droni', nautica: 'nautica', sport: 'articoli sportivi' }[new URLSearchParams(location.hash.slice(1)).get('s')],
    d = su ? (s ? `Settore ${s}. ` : '') + 'Descrivi il pezzo nelle note' : dati();
  $('#rNome').textContent = su ? 'Componente su misura' : PRODOTTI[stato.tipo].nome;
  $('#rDati').textContent = d[0].toUpperCase() + d.slice(1);
  $('#rImg').src = su ? 'img/componenti.webp' : `img/p-${stato.tipo}.webp`;
  $('.riepilogo a').textContent = su ? 'Vedi prodotti' : 'Modifica';
  $('#f-note').required = su;
};
mostra(); addEventListener('hashchange', () => { if (leggi(location.hash)) { ricorda(); mostra(); } });
$('#f-file').addEventListener('change', e => { $('#fNome').textContent = e.target.files[0]?.name || 'PDF, STEP, DXF o foto'; });
/* Prototipo: l'invio va collegato in WordPress */
$('#modulo').addEventListener('submit', e => { e.preventDefault(); $('#esito').textContent = 'Prototipo: la richiesta è completa, ma l’invio non è ancora collegato.'; });
}
