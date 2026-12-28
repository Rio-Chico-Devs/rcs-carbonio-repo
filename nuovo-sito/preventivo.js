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
// Con la tastiera le note finivano sotto la barra in basso
$('#f-note').addEventListener('focus', e => e.target.scrollIntoView({ block: 'nearest' }));
// Quello che si e' scritto resta se si torna ai prodotti, finche' la scheda e' aperta (il disegno va riallegato)
const campi = $$('#modulo [name]:not([type=file])');
try { const v = JSON.parse(sessionStorage.getItem('rcs-modulo')) || {}; campi.forEach(i => { if (v[i.name]) i.value = v[i.name]; }); } catch (e) {}
$('#modulo').addEventListener('input', () => { try { sessionStorage.setItem('rcs-modulo', JSON.stringify(Object.fromEntries(campi.map(i => [i.name, i.value])))); } catch (e) {} });
/* Prototipo: l'invio va collegato in WordPress; a invio riuscito va svuotata la memoria 'rcs-modulo' */
$('#modulo').addEventListener('submit', e => { e.preventDefault(); $('#esito').textContent = 'Prototipo: la richiesta è completa, ma l’invio non è ancora collegato.'; });
}
