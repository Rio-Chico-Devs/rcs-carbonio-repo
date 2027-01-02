// Pagina Preventivo
{
const SETTORI = { industria: 'industria e automazione', aerospace: 'aerospace e droni', nautica: 'nautica', sport: 'articoli sportivi' };
const MAX_MB = 15, MAX_FILE = 5; // in tutto: oltre, molte caselle rifiutano l'email
const FORMATI = /\.(pdf|step|stp|iges|igs|dxf|dwg|stl|jpe?g|png|webp|hei[cf])$/i; // non in "accept": i telefoni bloccherebbero i file CAD
const modulo = $('#modulo'), campi = modulo.elements, nota = $('#f-note'), invia = $('#invia'), allegati = $('#f-file');
const testo = n => campi[n].value.trim();
let file = [], inCorso = false, inviata;

/* ---- Articoli: pezzi del configuratore, componenti da descrivere e bastoni, ognuno con la sua quantita'. Stanno in rcs-lista (dati.js) ---- */
const virgola = n => String(n).replace('.', ','), grande1 = s => s && s[0].toUpperCase() + s.slice(1);
const leggiVoce = x => {
  const o = capisci(x.c) || { tipo: 'custom' }, s = Object.keys(SETTORI).includes(o.settore) ? SETTORI[o.settore] : '';
  if (o.b) return { ...x, ...o, nome: 'Bastoni ' + BASTONI[o.b], misure: o.l ? virgola(o.l) + ' cm' : 'lunghezza da scegliere', foto: `img/b-${FIGURE[o.b]}-1.webp`, pagina: 'shop.html' + x.c, vai: 'Vedi' };
  if (o.tipo === 'custom') return { ...x, settore: s, libero: true, nome: 'Componente su misura', misure: '', foto: 'img/componenti.webp', pagina: 'index.html', vai: 'Scegli un prodotto' };
  return { ...x, settore: s, nome: PRODOTTI[o.tipo].nome, misure: dati(o), foto: `img/p-${o.tipo}.webp`, pagina: 'index.html' + x.c, vai: 'Modifica' };
};
// Senza articoli la richiesta e' comunque un pezzo da descrivere
const voci = () => { const r = richiesta(); return r.v.length ? r.v.map(leggiVoce) : [{ nome: 'Da definire', misure: '', libero: true, vuota: true, q: r.q || '' }]; };
const libero = () => voci().some(x => x.libero), soloBastoni = () => voci().every(x => x.b);
const nodo = (tag, attr = {}, ...figli) => { const n = document.createElement(tag); for (const k in attr) if (k in n) n[k] = attr[k]; else n.setAttribute(k, attr[k]); n.append(...figli); return n; };
const casella = (id, regola, nome, sigla, valore, attr = {}) => {
  const i = nodo('input', { id, value: valore || '', autocomplete: 'off', enterkeyhint: 'next', ...attr }); i.dataset.regola = regola;
  return nodo('div', {}, nodo('label', {}, nodo('span', {}, nome + ' ', nodo('span', { className: regola === 'qta' ? 'unita' : '' }, sigla), ...(attr.required ? [sigla ? ' ' : '', nodo('i', { 'aria-hidden': 'true' }, '*')] : [])), i));
};
const mostra = () => {
  const v = voci(), continua = testo('fornitura') === 'Continuativa';
  $('#pezzi').replaceChildren(...v.map((x, j) => {
    const n = j ? '-' + (j + 1) : '', d = x.vuota ? 'Scegli un prodotto o descrivilo qui sotto.' : x.b ? (PREZZI[x.b] ? `€\u00a0${PREZZI[x.b]} al paio, IVA inclusa` : 'Prezzo su richiesta') : [grande1(x.misure), x.settore && 'Settore ' + x.settore, x.libero && 'Descrivilo qui sotto'].filter(Boolean).join('. ').replace(/(\d) mm/g, '$1\u00a0mm');
    const qta = x.b ? [casella('f-cm' + n, 'cm', 'Lunghezza', '(cm)', x.l ? virgola(x.l) : '', { inputMode: 'decimal', placeholder: 'Da scegliere' }), casella('f-qta' + n, 'paia', 'Paia', '', x.q, { inputMode: 'numeric', required: true })]
      : [casella('f-qta' + n, 'qta', 'Quantità', continua ? '(pezzi all’anno)' : '(pezzi)', x.q, { inputMode: 'numeric', required: true, placeholder: 'Anche indicativa' })];
    const azioni = [nodo('a', { href: x.vuota ? 'index.html' : x.pagina }, x.vuota ? 'Scegli un prodotto' : x.vai)];
    if (x.vuota) azioni.push(nodo('a', { href: 'shop.html' }, 'Bastoni'));
    else {
      azioni[0].addEventListener('click', () => { if (x.b) return; const r = richiesta(); r.i = j; r.m = 1; tieni(r); if (!x.libero) metti('rcs', x.c); });
      if (!(x.libero && v.length < 2)) { const t = nodo('button', { type: 'button', 'aria-label': `Togli ${x.nome}` }, 'Togli'); t.addEventListener('click', () => togli(j)); azioni.push(t); }
    }
    const li = nodo('li', { className: 'riepilogo' + (x.b ? ' due-campi' : '') }, nodo('img', { src: x.vuota ? 'img/componenti.webp' : x.foto, alt: '', width: 76, height: 60 }), nodo('strong', {}, x.vuota ? 'Che cosa ti serve?' : x.nome), nodo('span', {}, d), nodo('div', { className: 'qta' }, ...qta), nodo('p', {}, ...azioni));
    li.addEventListener('input', e => {
      const r = richiesta(), i = e.target; if (x.vuota) r.q = i.value; else if (!r.v[j]) return; else if (i.dataset.regola === 'cm') { r.v[j].c = bastone(x.b, cm(i.value)); azioni[0].href = 'shop.html' + r.v[j].c; } else r.v[j].q = i.value.trim(); tieni(r);
    });
    return li;
  }));
  const su = libero(), b = soloBastoni();
  $('.aggiungi').hidden = !!v[0].vuota; $('#tipo').hidden = $('#disegni').hidden = b;
  $('#nTitolo').textContent = su ? 'Descrivi il pezzo' : 'Note';
  nota.placeholder = su ? 'Forma, misure, uso previsto, tolleranze, tempi' : b ? 'Altezza di chi li usa, disciplina, tempi' : 'Uso previsto, tolleranze, lavorazioni, tempi';
  nota.required = su; $('#nObb').hidden = !su; $('#nFac').hidden = su;
  $('#poi').textContent = b ? 'Leggiamo la richiesta e ti rispondiamo con prezzo e disponibilità.' : 'Leggiamo la richiesta, valutiamo la fattibilità e ti ricontattiamo per il preventivo.';
};
const unita = () => $$('.unita').forEach(u => { u.textContent = testo('fornitura') === 'Continuativa' ? '(pezzi all’anno)' : '(pezzi)'; });
const togli = j => {
  const r = richiesta(), x = r.v[j]; r.v.splice(j, 1); if (r.i === j) { r.i = -1; r.q = r.v.length ? '' : x.q; } else if (r.i > j) r.i--;
  tieni(r); if (r.i < 0) { const s = stato.settore; dimentica(); stato.settore = s; } avvisa(); mostra();
  const f = $$('#pezzi button')[Math.min(j, r.v.length - 1)] || $('#pezzi a'); f.focus({ preventScroll: true });
};
// Il configuratore lavora su un pezzo alla volta: cambiarlo cambia quello della richiesta, e si puo' tenere anche il precedente
const avvisa = (x, j) => {
  const p = $('#avviso'); p.replaceChildren(); if (!x) return; const v = leggiVoce(x), b = nodo('button', { type: 'button' }, 'Tieni anche quello di prima');
  b.addEventListener('click', () => { const r = richiesta(); r.v.splice(j, 0, x); if (r.i >= j) r.i++; tieni(r); avvisa(); mostra(); $('#pezzi input').focus({ preventScroll: true }); });
  p.append(`Hai cambiato il pezzo. Prima era: ${v.nome.toLowerCase()}, ${PRODOTTI[capisci(x.c).tipo].sigla(val(capisci(x.c)))}.`, ' ', b);
};
const accogli = () => {
  const o = capisci(location.hash), r = richiesta(); let prima, j;
  if (o && o.b) { const c = bastone(o.b, o.l); if (!r.v.some(x => x.c === c)) aggiungi(c, 1); }
  else if (o || !r.v.length && stato.scelto) {
    const c = codice(); j = r.i >= 0 && r.i <= r.v.length ? r.i : r.v.length; prima = r.v[j];
    r.v[j] = { c, q: prima ? prima.q : r.q || '' }; if (r.m || prima && (prima.c === c || capisci(prima.c).tipo === 'custom')) prima = 0; r.i = j; delete r.m; delete r.q; tieni(r);
  }
  // l'indirizzo ha fatto il suo lavoro: ricaricando la pagina l'articolo non entra due volte
  if (o) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
  ricorda(); mostra(); avvisa(prima, j);
};
$('#altro').addEventListener('click', () => { const r = richiesta(); r.i = r.v.length; delete r.m; tieni(r); dimentica(); });

/* ---- Errori: in italiano, sotto il campo, e spariscono appena si corregge ---- */
modulo.noValidate = true;
const REGOLE = {
  qta: v => /\d/.test(v) ? '' : 'Scrivi quanti pezzi, anche circa.',
  paia: v => /[1-9]/.test(v) ? '' : 'Scrivi quante paia.',
  cm: v => !v || cm(v) ? '' : 'Scrivi i centimetri, da 50 a 250.',
  'f-file': () => { const p = file.filter(f => f.perso).map(f => f.name); return p.length ? `Allega di nuovo ${p.join(', ')}, oppure toglilo.` : ''; },
  'f-note': v => !libero() || v || file.length ? '' : 'Descrivi il pezzo oppure allega un disegno.',
  'f-nome': v => v ? '' : 'Scrivi nome e cognome.',
  'f-email': v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : v ? 'Controlla l’email: dev’essere come nome@azienda.it.' : 'Scrivi l’email a cui rispondere.',
  'f-tel': v => !v || v.replace(/\D/g, '').length > 5 ? '' : 'Controlla il numero: sembra incompleto.'
};
const regola = i => REGOLE[i.dataset.regola || i.id];
const segna = (i, t) => {
  const box = i.closest('label').parentNode; let p = box.querySelector('.err');
  if (!p) { if (!t) return; p = document.createElement('p'); p.className = 'err'; p.id = 'e-' + i.id; box.append(p); }
  p.textContent = t; p.hidden = !t;
  if (t) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', p.id); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
};
const controlla = i => { const t = regola(i)(i.value.trim()); segna(i, t); return !t; };
const sbagliato = i => i.getAttribute('aria-invalid') === 'true';
// Porta al campo con etichetta e avviso a meta' schermo, quando gli avvisi hanno gia' preso posto: lo scorrimento automatico del browser a volte lo lasciava sotto il menu
const vai = i => { i.focus({ preventScroll: true }); requestAnimationFrame(() => i.closest('label').parentNode.scrollIntoView({ block: 'center' })); };
// L'avviso sposta quello che sta sotto: se si esce dal campo toccando un pulsante, compare solo dopo, altrimenti il tocco andrebbe perso
let premuto = false; addEventListener('pointerdown', () => { premuto = true; }, true); ['pointerup', 'pointercancel'].forEach(e => addEventListener(e, () => { premuto = false; }, true));
const poi = f => setTimeout(() => premuto ? poi(f) : f(), 150);
modulo.addEventListener('focusout', e => { const i = e.target; if (regola(i) && i !== allegati) poi(() => { if (i.isConnected && i !== document.activeElement && (i.value.trim() || sbagliato(i))) controlla(i); }); });

/* ---- Memoria: quello che si scrive resta se si cambia pagina, finche' la scheda e' aperta (dei file resta solo il nome) ---- */
const scrivi = (k, v) => metti(k, JSON.stringify(v)), rileggi = k => { try { return JSON.parse(prendi(k)); } catch (e) {} };
const salva = () => { const d = {}; new FormData(modulo).forEach((v, k) => { if (typeof v === 'string') d[k] = v; }); scrivi('rcs-modulo', d); };
modulo.addEventListener('input', e => { if (e.target === allegati) return; if (e.target.name === 'fornitura') unita(); if (sbagliato(e.target) && !regola(e.target)(e.target.value.trim())) segna(e.target, ''); salva(); });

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
const pezzi = (q, uno, tanti) => /\D/.test(q) ? q : `${q} ${+q === 1 ? uno : tanti}`;
const quanti = x => x.b ? pezzi(x.q, 'paio', 'paia') : pezzi(x.q, 'pezzo', 'pezzi') + (testo('fornitura') === 'Continuativa' && !/\D/.test(x.q) ? ' all’anno' : '');
// Una riga per articolo, poi il resto: la stessa lista va nella conferma, nell'email e al server
const righe = () => {
  const v = voci(), b = soloBastoni();
  return [...v.map(x => [x.nome, [quanti(x), x.misure, x.settore && 'settore ' + x.settore].filter(Boolean).join(', ')]), ['Fornitura', b ? '' : testo('fornitura')], ['Disegni', b ? '' : file.map(f => f.name).join(', ')], ['Note', testo('note')], ['Nome', testo('nome')], ['Azienda', testo('azienda')], ['Email', testo('email')], ['Telefono', testo('telefono')]].filter(r => r[1]);
};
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
  $('#fDati').replaceChildren(...righe().filter(r => !/^(Nome|Azienda|Email)$/.test(r[0])).flatMap(r => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = r[0]; b.textContent = r[1].replace(/(\d) (mm|cm|pezz|pai)/g, '$1\u00a0$2'); return [a, b]; }));
  modulo.hidden = true; $('#fatto').hidden = false; scrollTo(0, 0); $('#fatto .t').focus({ preventScroll: true });
  // Per la prossima richiesta restano solo i contatti
  scrivi('rcs-modulo', Object.fromEntries(['nome', 'azienda', 'email', 'telefono'].map(k => [k, testo(k)]))); scrivi('rcs-file', []);
  inviata = richiesta(); tieni({ v: [], i: -1 }); dimentica(); // quello inviato non parte due volte
};
modulo.addEventListener('submit', async e => {
  e.preventDefault(); if (inCorso) return; $('#esito').textContent = '';
  const primo = [...modulo.querySelectorAll('input, textarea')].filter(i => regola(i) && !i.closest('[hidden]') && !controlla(i))[0]; if (primo) return vai(primo);
  if ('prova' in modulo.dataset) return riuscito();
  const d = new FormData(modulo), v = voci(); d.delete('disegno[]'); if (soloBastoni()) d.delete('fornitura'); else file.forEach(f => d.append('disegno[]', f, f.name));
  v.forEach(x => { d.append('prodotto[]', x.nome); d.append('misure[]', x.misure); d.append('quantita[]', quanti(x)); d.append('modello[]', x.libero ? '' : new URL(x.pagina, location.href).href); });
  d.set('settore', (v.find(x => x.settore) || {}).settore || ''); d.set('riepilogo', righe().map(r => r.join(': ')).join('\n'));
  inCorso = true; invia.setAttribute('aria-busy', 'true'); invia.textContent = 'Invio in corso…';
  let guasto; try { await manda(d); } catch (codice) { guasto = [codice]; }
  inCorso = false; invia.removeAttribute('aria-busy'); invia.textContent = 'Invia richiesta';
  guasto ? fallito(guasto[0]) : riuscito();
});
$('#fCorreggi').addEventListener('click', () => { $('#fatto').hidden = true; modulo.hidden = false; tieni(inviata); salva(); mostra(); vai($('#f-email')); });
// Dalla tastiera del telefono "avanti" passa al campo dopo, invece di inviare a meta'
if (matchMedia('(pointer:coarse)').matches) modulo.addEventListener('keydown', e => {
  const v = $$('#modulo input:not([type=radio]):not([type=file]), #f-note'), n = v[v.indexOf(e.target) + 1];
  if (e.key === 'Enter' && e.target !== nota && v.includes(e.target) && n) { e.preventDefault(); n.focus(); }
});
// Con la tastiera le note finivano sotto la barra in basso
nota.addEventListener('focus', () => nota.scrollIntoView({ block: 'nearest' }));

const scritto = rileggi('rcs-modulo') || {}; for (const k in scritto) if (campi[k]) campi[k].value = scritto[k];
file = (rileggi('rcs-file') || []).map(name => ({ name, perso: true })); if (file.length) elenca();
accogli(); addEventListener('hashchange', () => { leggi(location.hash); accogli(); });
addEventListener('pageshow', e => { if (e.persisted && !modulo.hidden) { mostra(); avvisa(); } }); // si torna indietro: intanto la richiesta puo' essere cambiata
}
