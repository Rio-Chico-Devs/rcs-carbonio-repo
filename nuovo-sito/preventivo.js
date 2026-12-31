// Pagina Preventivo
{
const SETTORI = { industria: 'industria e automazione', aerospace: 'aerospace e droni', nautica: 'nautica', sport: 'articoli sportivi' };
const MAX_MB = 15, MAX_FILE = 5; // in tutto: oltre, molte caselle rifiutano l'email
const FORMATI = /\.(pdf|step|stp|iges|igs|dxf|dwg|stl|jpe?g|png|webp|hei[cf])$/i; // non in "accept": i telefoni bloccherebbero i file CAD
const modulo = $('#modulo'), campi = modulo.elements, nota = $('#f-note'), invia = $('#invia'), allegati = $('#f-file');
const testo = n => campi[n].value.trim();
let file = [], inCorso = false;

/* ---- Prodotto: quello scelto, oppure da descrivere ---- */
const libero = () => !stato.scelto || stato.tipo === 'custom';
const prodotto = () => !stato.scelto ? 'Da definire' : libero() ? 'Componente su misura' : PRODOTTI[stato.tipo].nome;
const mostra = () => {
  const su = libero(), s = SETTORI[stato.settore], d = su ? (s ? `Settore ${s}. ` : '') + (stato.scelto ? 'Descrivilo qui sotto.' : 'Scegli un prodotto o descrivilo qui sotto.') : dati().replace(/(\d) mm/g, '$1\u00a0mm') + (s ? `. Settore ${s}` : '');
  $('#rNome').textContent = stato.scelto ? prodotto() : 'Che cosa ti serve?';
  $('#rDati').textContent = d[0].toUpperCase() + d.slice(1);
  $('#rImg').src = su ? 'img/componenti.webp' : `img/p-${stato.tipo}.webp`;
  $('.riepilogo a').textContent = !stato.scelto ? 'Scegli un prodotto' : su ? 'Vedi i prodotti' : 'Modifica'; $('#rTogli').hidden = su;
  $('#nTitolo').textContent = su ? 'Descrivi il pezzo' : 'Note';
  nota.placeholder = su ? 'Forma, misure, uso previsto, tolleranze, tempi' : 'Altre misure o pezzi, uso previsto, tolleranze, lavorazioni, tempi';
  nota.required = su; $('#nObb').hidden = !su; $('#nFac').hidden = su;
};
const unita = () => { $('#qUnita').textContent = testo('fornitura') === 'Continuativa' ? '(pezzi all’anno)' : '(pezzi)'; };

$('#rTogli').addEventListener('click', () => { const s = stato.settore; dimentica(); stato.settore = s; mostra(); $('.riepilogo a').focus(); });

/* ---- Errori: in italiano, sotto il campo, e spariscono appena si corregge ---- */
modulo.noValidate = true;
const REGOLE = {
  'f-qta': v => /\d/.test(v) ? '' : 'Scrivi quanti pezzi, anche circa.',
  'f-file': () => { const p = file.filter(f => f.perso).map(f => f.name); return p.length ? `Allega di nuovo ${p.join(', ')}, oppure toglilo.` : ''; },
  'f-note': v => !libero() || v || file.length ? '' : 'Descrivi il pezzo oppure allega un disegno.',
  'f-nome': v => v ? '' : 'Scrivi nome e cognome.',
  'f-email': v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : v ? 'Controlla l’email: dev’essere come nome@azienda.it.' : 'Scrivi l’email a cui rispondere.',
  'f-tel': v => !v || v.replace(/\D/g, '').length > 5 ? '' : 'Controlla il numero: sembra incompleto.'
};
const segna = (i, t) => {
  const box = i.closest('label').parentNode; let p = box.querySelector('.err');
  if (!p) { if (!t) return; p = document.createElement('p'); p.className = 'err'; p.id = 'e-' + i.id; box.append(p); }
  p.textContent = t; p.hidden = !t;
  if (t) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', p.id); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
};
const controlla = i => { const t = REGOLE[i.id](i.value.trim()); segna(i, t); return !t; };
const sbagliato = i => i.getAttribute('aria-invalid') === 'true';
// Porta al campo con etichetta e avviso a meta' schermo, quando gli avvisi hanno gia' preso posto: lo scorrimento automatico del browser a volte lo lasciava sotto il menu
const vai = i => { i.focus({ preventScroll: true }); requestAnimationFrame(() => i.closest('label').parentNode.scrollIntoView({ block: 'center' })); };
// L'avviso sposta quello che sta sotto: se si esce dal campo toccando un pulsante, compare solo dopo, altrimenti il tocco andrebbe perso
let premuto = false; addEventListener('pointerdown', () => { premuto = true; }, true); ['pointerup', 'pointercancel'].forEach(e => addEventListener(e, () => { premuto = false; }, true));
const poi = f => setTimeout(() => premuto ? poi(f) : f(), 150);
modulo.addEventListener('focusout', e => { const i = e.target; if (REGOLE[i.id] && i !== allegati) poi(() => { if (i !== document.activeElement && (i.value.trim() || sbagliato(i))) controlla(i); }); });

/* ---- Memoria: quello che si scrive resta se si cambia pagina, finche' la scheda e' aperta (dei file resta solo il nome) ---- */
const scrivi = (k, v) => metti(k, JSON.stringify(v)), rileggi = k => { try { return JSON.parse(prendi(k)); } catch (e) {} };
const salva = () => { const d = {}; new FormData(modulo).forEach((v, k) => { if (typeof v === 'string') d[k] = v; }); scrivi('rcs-modulo', d); };
modulo.addEventListener('input', e => { if (e.target === allegati) return; if (e.target.name === 'fornitura') unita(); if (sbagliato(e.target) && !REGOLE[e.target.id](e.target.value.trim())) segna(e.target, ''); salva(); });

/* ---- Disegni ---- */
const peso = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : nf(b / 1e6) + ' MB';
const elenca = () => {
  $('#fLista').replaceChildren(...file.map(f => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = f.perso ? `${f.name}: da allegare di nuovo` : f.name; if (f.perso) s.className = 'perso'; else s.title = f.name;
    const p = document.createElement('small'); p.textContent = f.perso ? '' : peso(f.size);
    b.type = 'button'; b.textContent = 'Togli'; b.setAttribute('aria-label', 'Togli ' + f.name);
    b.onclick = () => { file = file.filter(x => x !== f); elenca(); segna(allegati, ''); allegati.focus(); };
    li.append(s, p, b); return li;
  }));
  scrivi('rcs-file', file.map(f => f.name));
};
allegati.addEventListener('change', () => {
  const no = [];
  for (const f of allegati.files) {
    file = file.filter(x => !(x.perso && x.name === f.name));
    if (!FORMATI.test(f.name)) no.push(`${f.name}: formato non accettato. Vanno bene PDF, STEP, IGES, DXF, DWG, STL e foto.`);
    else if (file.length >= MAX_FILE) no.push(`${f.name}: puoi allegare al massimo ${MAX_FILE} file.`);
    else if (file.reduce((t, x) => t + (x.size || 0), f.size) > MAX_MB * 1e6) no.push(`${f.name}: i file superano ${MAX_MB} MB in tutto.`);
    else if (!file.some(x => x.name === f.name && x.size === f.size)) file.push(f);
  }
  allegati.value = ''; elenca(); segna(allegati, no.join(' ')); if (sbagliato(nota)) controlla(nota);
});

/* ---- Invio ---- */
const quanti = () => { const q = testo('quantita'), a = testo('fornitura') === 'Continuativa'; return /\D/.test(q) ? q : `${q} ${+q === 1 ? 'pezzo' : 'pezzi'}${a ? ' all’anno' : ''}`; };
const righe = () => [['Prodotto', prodotto()], ['Misure', libero() ? '' : dati()], ['Settore', SETTORI[stato.settore]], ['Fornitura', testo('fornitura')], ['Quantità', quanti()], ['Disegni', file.map(f => f.name).join(', ')], ['Note', testo('note')], ['Nome', testo('nome')], ['Azienda', testo('azienda')], ['Email', testo('email')], ['Telefono', testo('telefono')]].filter(r => r[1]);
const manda = d => new Promise((si, no) => {
  const x = new XMLHttpRequest(); x.open('POST', modulo.action); x.timeout = 180000;
  x.upload.onprogress = e => { if (file.length && e.lengthComputable) invia.textContent = `Invio in corso… ${Math.round(e.loaded / e.total * 100)}%`; };
  x.onload = () => x.status >= 200 && x.status < 300 ? si() : no(x.status); x.onerror = x.ontimeout = () => no(0); x.send(d);
});
const fallito = codice => {
  const p = $('#esito'), a = document.createElement('a'), t = document.createElement('a');
  a.textContent = 'scrivici dalla tua email'; a.href = 'mailto:grazianorusalen@live.it?subject=' + encodeURIComponent('Richiesta di preventivo') + '&body=' + encodeURIComponent(righe().map(r => r.join(': ')).join('\n'));
  t.textContent = '0434\u00a0185232'; t.href = 'tel:+390434185232';
  p.replaceChildren(codice === 413 ? 'I file sono troppo pesanti: togline uno e riprova, oppure ' : codice ? 'La richiesta non è partita. Quello che hai scritto è ancora qui: riprova, oppure ' : 'Sembra che manchi la connessione. Quello che hai scritto è ancora qui: riprova, oppure ', a, ' o chiama lo ', t, '.');
  p.scrollIntoView({ block: 'center' });
};
const riuscito = () => {
  $('#fEmail').textContent = testo('email'); $('#fProva').hidden = !('prova' in modulo.dataset);
  $('#fDati').replaceChildren(...righe().filter(r => !/Nome|Azienda|Email/.test(r[0])).flatMap(r => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = r[0]; b.textContent = /Misure|Settore/.test(r[0]) ? r[1][0].toUpperCase() + r[1].slice(1) : r[1]; return [a, b]; }));
  modulo.hidden = true; $('#fatto').hidden = false; scrollTo(0, 0); $('#fatto .t').focus({ preventScroll: true });
  // Per la prossima richiesta restano solo i contatti
  scrivi('rcs-modulo', Object.fromEntries(['nome', 'azienda', 'email', 'telefono'].map(k => [k, testo(k)]))); scrivi('rcs-file', []);
  metti('rcs', ''); try { history.replaceState(null, '', location.pathname); } catch (e) {} // quello inviato non parte due volte
};
modulo.addEventListener('submit', async e => {
  e.preventDefault(); if (inCorso) return; $('#esito').textContent = '';
  const primo = Object.keys(REGOLE).map(id => $('#' + id)).filter(i => !controlla(i))[0]; if (primo) return vai(primo);
  if ('prova' in modulo.dataset) return riuscito();
  const d = new FormData(modulo); d.delete('disegno[]'); file.forEach(f => d.append('disegno[]', f, f.name));
  d.set('prodotto', prodotto()); d.set('misure', libero() ? '' : dati()); d.set('settore', SETTORI[stato.settore] || ''); d.set('modello', libero() ? '' : new URL('index.html' + codice(), location.href).href);
  inCorso = true; invia.setAttribute('aria-busy', 'true'); invia.textContent = 'Invio in corso…';
  let guasto; try { await manda(d); } catch (codice) { guasto = [codice]; }
  inCorso = false; invia.removeAttribute('aria-busy'); invia.textContent = 'Invia richiesta';
  guasto ? fallito(guasto[0]) : riuscito();
});
$('#fCorreggi').addEventListener('click', () => { $('#fatto').hidden = true; modulo.hidden = false; salva(); vai($('#f-email')); });
// Dalla tastiera del telefono "avanti" passa al campo dopo, invece di inviare a meta'
if (matchMedia('(pointer:coarse)').matches) modulo.addEventListener('keydown', e => {
  const v = $$('#modulo input:not([type=radio]):not([type=file]), #f-note'), n = v[v.indexOf(e.target) + 1];
  if (e.key === 'Enter' && e.target !== nota && v.includes(e.target) && n) { e.preventDefault(); n.focus(); }
});
// Con la tastiera le note finivano sotto la barra in basso
nota.addEventListener('focus', () => nota.scrollIntoView({ block: 'nearest' }));

const prima = rileggi('rcs-modulo') || {}; for (const k in prima) if (campi[k]) campi[k].value = prima[k];
file = (rileggi('rcs-file') || []).map(name => ({ name, perso: true })); if (file.length) elenca();
mostra(); unita(); addEventListener('hashchange', () => { if (leggi(location.hash)) { ricorda(); mostra(); } });
}
