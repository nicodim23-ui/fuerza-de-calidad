// Mensajes entre el alumno y sus entrenadores (para avisar si le duele algo o preguntar algo de la rutina).
// chats/{alumnoId}: resumen (último mensaje, sin leer de cada lado y la lista de entrenadores para buscar los chats).
// chats/{alumnoId}/msgs/{id}: los mensajes. Se escuchan en vivo mientras la pantalla está abierta.
let C;
export function initChat(ctx) { C = ctx; }

const RAPIDAS = ['Me duele algo', 'No entiendo un ejercicio', 'No voy a poder entrenar', 'Tengo una consulta'];
let quitarHilo = null, quitarLista = null;
const corta = () => { if (quitarHilo) { quitarHilo(); quitarHilo = null; } if (quitarLista) { quitarLista(); quitarLista = null; } };
window.addEventListener('hashchange', () => { if (!/^#\/(mensajes|chat)/.test(location.hash)) corta(); });

const fechaD = ts => ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
function hora(ts) {
  const d = fechaD(ts); if (!d) return '';
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, hoy = new Date(), ay = new Date(Date.now() - 864e5);
  if (d.toDateString() === hoy.toDateString()) return hm;
  if (d.toDateString() === ay.toDateString()) return `ayer ${hm}`;
  return `${d.getDate()}/${d.getMonth() + 1} ${hm}`;
}
function dia(ts) {
  const d = fechaD(ts); if (!d) return '';
  if (d.toDateString() === new Date().toDateString()) return 'Hoy';
  if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return 'Ayer';
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}
function msgsHtml(ms, yo) {
  if (!ms) return '<p class="hint">Cargando…</p>';
  if (!ms.length) return '<p class="hint chvacio">Todavía no hay mensajes.</p>';
  let h = '', d0 = '';
  ms.forEach(m => {
    const d = dia(m.ts); if (d && d !== d0) { d0 = d; h += `<span class="chday">${C.esc(d)}</span>`; }
    const mio = m.de === yo;
    h += `<div class="chm ${mio ? 'yo' : 'otro'}">${!mio && yo === 'alumno' && m.nombre ? `<b class="chq">${C.esc(m.nombre)}</b>` : ''}${C.esc(m.t)}<small>${C.esc(hora(m.ts))}</small></div>`;
  });
  return h;
}
const bajar = () => { const b = C.$('.chmsgs'); if (b) b.scrollTop = b.scrollHeight; };

// Hilo de mensajes: lo usan el entrenador (con un alumno) y el alumno (con sus entrenadores).
function hilo(alumnoId, yo, rapidas) {
  const box = C.$('#ch-hilo');
  box.innerHTML = `<div class="chmsgs" id="ch-msgs" aria-live="polite">${msgsHtml(null, yo)}</div>
    ${rapidas ? `<div class="chquick">${RAPIDAS.map(t => `<button type="button" class="chip-btn" data-rap="${C.esc(t)}">${C.esc(t)}</button>`).join('')}</div>` : ''}
    <form class="chform" id="ch-form"><textarea id="ch-txt" maxlength="1000" placeholder="Escribí tu mensaje" aria-label="Mensaje"></textarea>
      <button class="btn primary" type="submit">Enviar</button></form>
    <p class="error" id="ch-err" hidden></p>`;
  if (quitarHilo) quitarHilo();
  quitarHilo = C.store.chatEscuchar(alumnoId, ms => {
    const b = C.$('#ch-msgs'); if (!b) return;
    b.innerHTML = msgsHtml(ms, yo); bajar();
    if (document.visibilityState === 'visible') C.store.chatLeido(alumnoId, yo).catch(() => {});
  }, () => { const b = C.$('#ch-msgs'); if (b) b.innerHTML = '<p class="error">Todavía no se pueden usar los mensajes. Hay que pegar las reglas nuevas en Firebase.</p>'; });
  box.querySelectorAll('[data-rap]').forEach(b => b.onclick = () => { const t = C.$('#ch-txt'); t.value = `${b.dataset.rap}: `; t.focus(); });
  const f = C.$('#ch-form'), t = C.$('#ch-txt');
  t.onkeydown = ev => { if (ev.key === 'Enter' && !ev.shiftKey && matchMedia('(min-width: 900px)').matches) { ev.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = ev => {
    ev.preventDefault(); const txt = t.value.trim(); if (!txt) return;
    const er = C.$('#ch-err'); er.hidden = true;
    C.busy(f.querySelector('[type=submit]'), async () => {
      try { await C.store.chatEnviar(alumnoId, yo, txt); t.value = ''; t.focus(); }
      catch (e) { er.textContent = e.message || 'No se pudo enviar. Probá de nuevo.'; er.hidden = false; }
    });
  };
}

/* ---------- Entrenador: #/mensajes y #/mensajes/<alumno> ---------- */
export async function viewMensajes(alumnoId = '') {
  C.setNav('mensajes'); C.view.className = 'view';
  corta();
  const alumnos = await C.store.listAlumnos();
  const al = alumnoId && alumnos.find(a => a.id === alumnoId);
  if (al) {
    C.view.innerHTML = `<a class="back" href="#/mensajes">‹ Mensajes</a>
      <header class="head"><span class="avatar big">${C.esc(C.initials(al.nombre))}</span><div class="grow"><h1>${C.esc(al.nombre)}</h1>
        <p class="hint">${al.alumnoUid ? 'Te lee desde su cuenta.' : 'Todavía no creó su cuenta: va a ver los mensajes cuando entre.'}</p></div></header>
      <div class="rowbtns"><a class="btn small" href="#/alumno/${C.esc(al.id)}">Ficha</a><a class="btn small" href="#/calendario/${C.esc(encodeURIComponent(al.id))}">Calendario</a></div>
      <section class="chthread" id="ch-hilo"></section>`;
    hilo(al.id, 'entrenador', false);
    return;
  }
  C.view.innerHTML = C.head('Mensajes') + C.demoNotice() + `<p class="hint">Tus alumnos te escriben si les duele algo o no entienden algo de la rutina. Lo nuevo aparece arriba, con el número de mensajes sin leer.</p>
    <div class="field"><label for="ch-nuevo">Escribirle a un alumno</label><select id="ch-nuevo"><option value="">Elegí a quién</option>${alumnos.map(a => `<option value="${C.esc(a.id)}">${C.esc(a.nombre)}</option>`).join('')}</select></div>
    <ul class="list" id="ch-lista"><li class="hint">Cargando…</li></ul>`;
  C.$('#ch-nuevo').onchange = e => { if (e.target.value) location.hash = `#/mensajes/${encodeURIComponent(e.target.value)}`; };
  quitarLista = C.store.chatListar(chats => {
    const ul = C.$('#ch-lista'); if (!ul) return;
    const nom = id => alumnos.find(a => a.id === id)?.nombre;
    const ls = chats.filter(c => nom(c.id));
    ul.innerHTML = ls.length ? ls.map(c => `<li><a class="row" href="#/mensajes/${C.esc(encodeURIComponent(c.id))}">
        <span class="avatar">${C.esc(C.initials(nom(c.id)))}</span>
        <span class="grow"><span class="name">${C.esc(nom(c.id))}</span><br><span class="sub">${c.ultDe === 'entrenador' ? 'Vos: ' : ''}${C.esc(c.ultTxt || '')}</span></span>
        <span class="chhora">${C.esc(hora(c.ult))}${c.sinEnt ? `<b class="chb">${c.sinEnt}</b>` : ''}</span></a></li>`).join('')
      : '<li><div class="empty"><p>Todavía no hay conversaciones.</p></div></li>';
  }, () => { const ul = C.$('#ch-lista'); if (ul) ul.innerHTML = '<li class="error">Todavía no se pueden usar los mensajes. Hay que pegar las reglas nuevas en Firebase.</li>'; });
}

/* ---------- Alumno: #/chat ---------- */
export function viewChatAlumno() {
  const user = C.getUser();
  C.nav.hidden = true; C.view.className = 'view';
  corta();
  C.view.innerHTML = `<a class="back" href="#/">‹ Mis rutinas</a>` + C.head('Tu entrenador', 'Mensajes') +
    `<p class="hint">Si te duele algo o no entendés algo de la rutina, escribile acá.</p><section class="chthread" id="ch-hilo"></section>`;
  hilo(user.alumnoId, 'alumno', true);
}

// Número de conversaciones con mensajes sin leer, para el menú del entrenador.
let quitarAviso = null;
export function avisoEntrenador(user) {
  if (quitarAviso) { quitarAviso(); quitarAviso = null; }
  if (!user || user.rol === 'alumno' || !C.store.chatListar) return;
  quitarAviso = C.store.chatListar(chats => {
    const n = chats.filter(c => c.sinEnt).length, b = document.querySelector('[data-nav="mensajes"] .navb');
    if (b) { b.hidden = !n; b.textContent = n; }
  }, () => {});
}
