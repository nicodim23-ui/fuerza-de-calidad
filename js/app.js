import { createStore, uid } from './store.js?v=20261214-2052';
import * as Bib from './biblioteca.js?v=20261214-2052';
import * as Cal from './calendario.js?v=20261214-2052';
import * as Al from './alumno.js?v=20261214-2052';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), nav = $('#nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const fecha = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}-${m}-${y}`; };

const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const hoyISO = () => toISO(new Date());
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fechaLarga = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fechaCorta = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}`; };
// Teléfono argentino → formato de WhatsApp (549 + característica + número, sin 0 ni 15). Si no se entiende, vacío.
function telWhatsApp(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('54')) { d = d.slice(2); if (d.startsWith('9')) d = d.slice(1); }
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 12) for (const n of [2, 3, 4]) if (d.slice(n, n + 2) === '15') { d = d.slice(0, n) + d.slice(n + 2); break; }
  return d.length === 10 ? '549' + d : '';
}
const linkWhatsApp = (tel, msg) => `https://wa.me/${telWhatsApp(tel)}?text=${encodeURIComponent(msg)}`;
const msgInvitacion = (a, link) => `¡Hola ${(a.nombre || '').split(' ')[0]}! Te invité a Fuerza de Calidad para que veas tus rutinas. Creá tu cuenta desde este link: ${link}`;
const ESTADOS = { pendiente: ['Pendiente', 'gold'], hecha: ['Hecha', 'ok'], 'no hecha': ['No hecha', 'bad'] };
const estadoPill = e => { const [t, c] = ESTADOS[e] || ESTADOS.pendiente; return `<span class="pill ${c}">${t}</span>`; };

const IMPLEMENTOS = ['Mancuernas', 'Barra y discos', 'Kettlebell', 'Bandas', 'Banda de suspensión', 'Banco plano',
  'Rack de sentadillas', 'Barra de dominadas', 'Cajón de salto', 'Balón medicinal', 'Fitball', 'Máquina de poleas',
  'Trap bar', 'Rodillo', 'Conos', 'Escalera de coordinación'];
const CONDICIONES = { 'Normal': 'ok', 'Con cuidados': 'warn', 'No puede entrenar': 'bad' };

let store, user = null, tab = 'datos';

/* ---------- Utilidades de pantalla ---------- */
let toastTimer;
function toast(text) {
  const t = $('#toast'); t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}
function setNav(name) {
  nav.hidden = !user;
  nav.querySelectorAll('a').forEach(a => a.dataset.nav === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
function demoNotice() {
  return store.demo ? `<p class="notice"><strong>Modo de prueba.</strong> Los datos se guardan solo en este dispositivo y los alumnos marcados como ejemplo son inventados. Al conectar Firebase pasan a guardarse en la nube.</p>` : '';
}
const head = (title, eyebrow) => `<header class="head"><img src="img/logo.png" alt=""><div class="grow">${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h1>${esc(title)}</h1></div></header>`;
async function busy(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message || 'Algo falló. Probá de nuevo.'); } finally { btn.disabled = false; }
}

/* ---------- Ingreso ---------- */
function viewLogin(mode = 'ingresar') {
  setNav('');
  view.className = 'view login';
  const crear = mode === 'crear';
  view.innerHTML = `
    <div class="brand">
      <img src="img/logo.png" alt="Logo de Fuerza de Calidad">
      <h1>Fuerza <span>de Calidad</span></h1>
      <p class="hint">Rutinas, alumnos y seguimiento en un solo lugar.</p>
    </div>
    <form class="panel form" id="f-login" novalidate>
      <h2>${crear ? 'Crear cuenta de entrenador' : 'Ingresar'}</h2>
      ${crear ? `<div class="field"><label for="l-name">Nombre</label><input id="l-name" autocomplete="name" required></div>` : ''}
      <div class="field"><label for="l-mail">Mail</label><input id="l-mail" type="email" autocomplete="email" inputmode="email" required></div>
      <div class="field"><label for="l-pass">Contraseña</label><input id="l-pass" type="password" autocomplete="${crear ? 'new-password' : 'current-password'}" required minlength="6"></div>
      <p class="error" id="l-err" hidden></p>
      <button class="btn primary block" type="submit">${crear ? 'Crear cuenta' : 'Ingresar'}</button>
      <button class="linkbtn" type="button" id="l-switch">${crear ? 'Ya tengo cuenta' : 'Soy entrenador y no tengo cuenta'}</button>
      ${crear ? '' : '<p class="hint">¿Sos alumno y todavía no tenés cuenta? Pedile a tu entrenador el link de invitación.</p>'}
    </form>
    ${store.demo ? `<div class="panel"><p class="hint">Todavía no está conectado Firebase, así que no se pueden crear cuentas. Podés recorrer la app en modo de prueba.</p><button class="btn block" id="l-demo" type="button">Entrar en modo de prueba</button></div>` : ''}`;
  $('#l-switch').onclick = () => viewLogin(crear ? 'ingresar' : 'crear');
  if (store.demo) $('#l-demo').onclick = () => store.signInDemo();
  $('#f-login').onsubmit = async e => {
    e.preventDefault();
    const err = $('#l-err'); err.hidden = true;
    const mail = $('#l-mail').value.trim(), pass = $('#l-pass').value, name = crear ? $('#l-name').value.trim() : '';
    if (!mail || !pass || (crear && !name)) { err.textContent = 'Completá todos los campos.'; err.hidden = false; return; }
    const btn = e.target.querySelector('[type=submit]'); btn.disabled = true;
    try { crear ? await store.signUp(name, mail, pass) : await store.signIn(mail, pass); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; }
    finally { btn.disabled = false; }
  };
}

/* ---------- Inicio ---------- */
async function viewInicio() {
  setNav('inicio'); view.className = 'view';
  view.innerHTML = head(`Hola, ${user.name.split(' ')[0]}`, 'Inicio') + `<p class="hint">Cargando…</p>`;
  const alumnos = await store.listAlumnos();
  const conLesion = alumnos.filter(a => (a.lesiones || []).some(l => !l.alta)).length;
  const hoy = hoyISO();
  let deHoy = null;
  try {
    const listas = await Promise.all(alumnos.map(a => store.listAsignaciones(a.id)));
    deHoy = alumnos.flatMap((a, i) => listas[i].filter(x => x.fecha === hoy).map(x => ({ alumno: a, asig: x })));
  } catch (e) { console.error(e); }
  const hoyHtml = deHoy === null ? `<p class="hint">No se pudieron cargar las rutinas de hoy.</p>`
    : deHoy.length ? `<ul class="list">${deHoy.map(({ alumno, asig }) => `<li><a class="row" href="#/calendario/${esc(alumno.id)}">
        <span class="avatar">${esc(initials(alumno.nombre))}</span>
        <span class="grow"><span class="name">${esc(alumno.nombre)}</span><br><span class="sub">${esc(asig.rutina?.nombre || 'Rutina')}</span></span>
        ${estadoPill(asig.estado)}</a></li>`).join('')}</ul>`
    : `<p class="hint">No hay rutinas asignadas para hoy.</p>`;
  view.innerHTML = head(`Hola, ${user.name.split(' ')[0]}`, 'Inicio') + demoNotice() + `
    <div class="stats">
      <div class="stat"><b>${alumnos.length}</b><span>${alumnos.length === 1 ? 'alumno' : 'alumnos'}</span></div>
      <div class="stat"><b>${conLesion}</b><span>con lesión sin alta</span></div>
    </div>
    <section class="panel">
      <h2>Rutinas de hoy</h2>
      ${hoyHtml}
      <a class="btn block" href="#/calendario">Ir al calendario</a>
    </section>
    <a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`;
}

/* ---------- Alumnos ---------- */
async function viewAlumnos() {
  setNav('alumnos'); view.className = 'view';
  view.innerHTML = head('Alumnos') + `<p class="hint">Cargando…</p>`;
  const alumnos = await store.listAlumnos();
  const rows = alumnos.map(a => {
    const activa = (a.lesiones || []).find(l => !l.alta);
    return `<li><a class="row" href="#/alumno/${esc(a.id)}">
      <span class="avatar">${esc(initials(a.nombre))}</span>
      <span class="grow"><span class="name">${esc(a.nombre)}</span> ${a.ejemplo ? '<span class="pill gold">Ejemplo</span>' : ''} ${activa ? `<span class="pill ${CONDICIONES[activa.condicion] || 'warn'}">Lesión</span>` : ''} ${(a.entrenadores || []).length > 1 ? '<span class="pill">Compartido</span>' : ''}<br><span class="sub">${esc(a.objetivo || 'Sin objetivo cargado')}</span></span>
      <span class="chev" aria-hidden="true">›</span></a></li>`;
  }).join('');
  view.innerHTML = head('Alumnos') + demoNotice() + `
    <div class="field"><label for="a-buscar">Buscar</label><input id="a-buscar" type="search" placeholder="Nombre del alumno"></div>
    ${alumnos.length ? `<ul class="list" id="a-list">${rows}</ul>` : `<div class="empty"><p>Todavía no cargaste alumnos.</p></div>`}
    <a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`;
  $('#a-buscar').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    view.querySelectorAll('#a-list li').forEach(li => { li.hidden = !li.querySelector('.name').textContent.toLowerCase().includes(q); });
  };
}

function datosForm(a) {
  return `
    <div class="field"><label for="d-nombre">Nombre y apellido</label><input id="d-nombre" value="${esc(a.nombre)}" required autocomplete="off"></div>
    <div class="grid2">
      <div class="field"><label for="d-edad">Edad</label><input id="d-edad" type="number" inputmode="numeric" min="5" max="100" value="${esc(a.edad)}"></div>
      <div class="field"><label for="d-estatura">Estatura (cm)</label><input id="d-estatura" type="number" inputmode="numeric" min="80" max="230" value="${esc(a.estatura)}"></div>
      <div class="field"><label for="d-peso">Peso (kg)</label><input id="d-peso" type="number" inputmode="decimal" step="0.1" min="20" max="250" value="${esc(a.peso)}"></div>
    </div>
    <div class="grid2">
      <div class="field"><label for="d-tel">Teléfono</label><input id="d-tel" type="tel" inputmode="tel" value="${esc(a.telefono)}" autocomplete="off"></div>
      <div class="field"><label for="d-mail">Mail</label><input id="d-mail" type="email" inputmode="email" value="${esc(a.email)}" autocomplete="off"></div>
    </div>`;
}
function readDatos(a) {
  const num = id => { const v = $(id).value; return v === '' ? '' : Number(v); };
  return { ...a, nombre: $('#d-nombre').value.trim(), edad: num('#d-edad'), estatura: num('#d-estatura'), peso: num('#d-peso'),
    telefono: $('#d-tel').value.trim(), email: $('#d-mail').value.trim() };
}

// Entrenadores con los que ya compartís algún alumno: se ofrecen al crear uno nuevo.
async function companeros() {
  const map = {};
  try {
    (await store.listAlumnos()).forEach(x => {
      const info = x.entrenadoresInfo || {};
      (x.entrenadores || []).forEach(u => {
        if (u !== user.uid && info[u]) map[u] = { uid: u, nombre: info[u].nombre || info[u].email || 'Entrenador', email: info[u].email || '' };
      });
    });
  } catch (e) { /* si falla, se puede sumar igual por mail */ }
  return Object.values(map).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

async function viewNuevo() {
  setNav('alumnos'); view.className = 'view';
  view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a>` + head('Nuevo alumno') + `
    <form class="panel form" id="f-nuevo" novalidate>${datosForm({})}
      <div class="field"><label for="d-objetivo">Objetivo</label><textarea id="d-objetivo" placeholder="Qué quiere lograr"></textarea></div>
      <fieldset class="share" id="n-share"><legend>Compartir con otros entrenadores</legend><p class="hint">Cargando…</p></fieldset>
      <p class="error" id="n-err" hidden></p>
      <button class="btn primary block" type="submit">Guardar alumno</button>
    </form>`;
  const form = $('#f-nuevo');
  let conocidos = [];
  companeros().then(list => {
    conocidos = list;
    const box = $('#n-share'); if (!box) return; // ya se fue de la pantalla
    box.innerHTML = `<legend>Compartir con otros entrenadores</legend>
      ${list.length ? `<div class="chips">${list.map(k => `<label class="chip"><input type="checkbox" id="n-c-${esc(k.uid)}" value="${esc(k.uid)}"><span>${esc(k.nombre)}</span></label>`).join('')}</div>` : ''}
      <div class="field"><label for="n-mail">${list.length ? 'Otro entrenador (mail)' : 'Mail del entrenador'}</label>
        <input id="n-mail" type="email" inputmode="email" autocomplete="off" autocapitalize="off" placeholder="Opcional"></div>
      <p class="hint">Los entrenadores que elijas ven y pueden editar la ficha completa. Podés cambiarlo después en la pestaña Entrenadores.</p>`;
  });

  form.onsubmit = async e => {
    e.preventDefault();
    const er = $('#n-err'); er.hidden = true;
    const fail = t => { er.textContent = t; er.hidden = false; };
    const a = { ...readDatos({}), objetivo: $('#d-objetivo').value.trim(), implementos: [], notas: '', lesiones: [] };
    if (!a.nombre) return fail('Poné el nombre del alumno.');
    const lista = [...form.querySelectorAll('#n-share input[type=checkbox]:checked')]
      .map(i => conocidos.find(k => k.uid === i.value)).filter(Boolean);
    const mail = (($('#n-mail') || {}).value || '').trim().toLowerCase();
    if (mail) {
      if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail)) return fail('El mail del entrenador no es válido.');
      if (mail === (user.email || '').toLowerCase()) return fail('Ese es tu mail: no hace falta sumarte, ya quedás como entrenador.');
    }
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    try {
      if (mail) {
        const extra = await store.findEntrenador(mail);
        if (!extra) return fail('No hay ningún entrenador con ese mail. Pedile que cree su cuenta en la app, o guardá el alumno sin ese mail y sumalo después.');
        if (!lista.some(k => k.uid === extra.uid)) lista.push(extra);
      }
      const saved = await store.saveAlumno(a);
      let compartido = true;
      for (const k of lista) {
        try { await store.addEntrenador(saved.id, k); } catch (ex) { compartido = false; }
      }
      toast(!lista.length ? 'Alumno guardado'
        : compartido ? `Alumno guardado y compartido con ${lista.map(k => k.nombre).join(', ')}`
        : 'Alumno guardado, pero no se pudo compartir. Probá desde la pestaña Entrenadores.');
      // Invitación lista para mandar apenas se crea el alumno.
      let token = '';
      try { token = await store.crearInvitacion(saved, saved.email); } catch (ex) { console.error(ex); }
      if (!token) { tab = 'datos'; location.hash = `#/alumno/${saved.id}`; return; }
      invitarNuevo({ ...a, ...saved }, Al.linkInvitacion(token));
    } catch (ex) { fail(ex.message || 'Algo falló. Probá de nuevo.'); }
    finally { btn.disabled = false; }
  };
}

// Después de guardar un alumno nuevo: mandarle la invitación por WhatsApp, mail o copiando el link.
function invitarNuevo(a, link) {
  const primer = esc((a.nombre || '').split(' ')[0]);
  const msg = msgInvitacion(a, link), conTel = !!telWhatsApp(a.telefono);
  view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a>` + head('Alumno guardado') + `
    <div class="panel form">
      <p>Mandale a ${primer} la invitación para que cree su cuenta y vea sus rutinas.</p>
      <a class="btn primary block" href="${esc(linkWhatsApp(a.telefono, msg))}" target="_blank" rel="noopener">Enviar invitación por WhatsApp</a>
      <p class="hint">${conTel ? `Se abre el chat con ${primer} y el mensaje ya escrito: solo tocás enviar.`
        : a.telefono ? 'No pude leer bien el teléfono: WhatsApp te va a pedir que elijas a quién mandárselo.'
        : 'No cargaste teléfono: WhatsApp te va a pedir que elijas a quién mandárselo.'}</p>
      ${a.email ? `<a class="btn block" href="mailto:${esc(a.email)}?subject=${encodeURIComponent('Tu cuenta en Fuerza de Calidad')}&body=${encodeURIComponent(msg)}">Enviar por mail</a>` : ''}
      <div class="field"><label for="iv-link">Link de invitación</label><input id="iv-link" readonly value="${esc(link)}"></div>
      <button class="btn block" type="button" id="iv-copiar">Copiar link</button>
      <a class="btn ghost block" href="#/alumno/${esc(a.id)}">Ir a la ficha</a>
      <p class="hint">Si no la mandás ahora, la tenés después en la ficha, pestaña Cuenta.</p>
    </div>`;
  $('#iv-copiar').onclick = async () => {
    const inp = $('#iv-link');
    try { await navigator.clipboard.writeText(inp.value); toast('Link copiado'); }
    catch (e) { inp.select(); toast('Seleccioné el link: copialo con Copiar'); }
  };
  tab = 'datos';
}

/* ---------- Ficha ---------- */
async function viewFicha(id) {
  setNav('alumnos'); view.className = 'view';
  view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a><p class="hint">Cargando…</p>`;
  let a = await store.getAlumno(id);
  if (!a) { view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a><div class="empty"><p>No se encontró ese alumno.</p></div>`; return; }
  a.lesiones = a.lesiones || []; a.implementos = a.implementos || [];
  const TABS = [['datos', 'Datos'], ['objetivo', 'Objetivo'], ['lesiones', 'Lesiones'], ['implementos', 'Implementos'], ['notas', 'Notas'], ['entrenadores', 'Entrenadores'], ['cuenta', 'Cuenta']];
  let editing = null; // lesión en edición

  const save = async (next, msg = 'Guardado') => { a = await store.saveAlumno(next); toast(msg); };
  const reload = async () => {
    const fresh = await store.getAlumno(a.id);
    if (fresh) { a = fresh; a.lesiones = a.lesiones || []; a.implementos = a.implementos || []; }
  };

  function render() {
    const resumen = [a.edad && `${a.edad} años`, a.estatura && `${a.estatura} cm`, a.peso && `${a.peso} kg`].filter(Boolean).join(' · ');
    view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a>
      <header class="head"><span class="avatar big">${esc(initials(a.nombre))}</span>
        <div class="grow"><h1>${esc(a.nombre)}</h1><p class="hint">${esc(resumen || 'Sin datos físicos cargados')}</p></div>
        ${a.ejemplo ? '<span class="pill gold">Ejemplo</span>' : ''}</header>
      <a class="btn block" href="#/calendario/${esc(a.id)}">Ver calendario de rutinas</a>
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}${k === 'lesiones' && a.lesiones.length ? ` (${a.lesiones.length})` : ''}</button>`).join('')}</div>
      <section class="panel" id="tabpanel">${panel()}</section>`;
    view.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; editing = null; render(); });
    wire();
  }

  function panel() {
    if (tab === 'datos') return `<form class="form" id="f-datos" novalidate>${datosForm(a)}<button class="btn primary block" type="submit">Guardar datos</button></form>`;
    if (tab === 'objetivo') return `<form class="form" id="f-obj"><div class="field"><label for="o-text">Objetivo</label><textarea id="o-text" placeholder="Qué quiere lograr y en cuánto tiempo">${esc(a.objetivo)}</textarea></div><button class="btn primary block" type="submit">Guardar objetivo</button></form>`;
    if (tab === 'notas') return `<form class="form" id="f-notas"><div class="field"><label for="n-text">Notas del entrenador</label><textarea id="n-text" placeholder="Solo las ven los entrenadores">${esc(a.notas)}</textarea></div><button class="btn primary block" type="submit">Guardar notas</button></form>`;
    if (tab === 'implementos') return `<form class="form" id="f-imp"><p class="hint">Marcá lo que tiene disponible para entrenar.</p>
      <div class="chips">${IMPLEMENTOS.map((n, i) => `<label class="chip"><input type="checkbox" id="imp-${i}" value="${esc(n)}" ${a.implementos.includes(n) ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
      <button class="btn primary block" type="submit">Guardar implementos</button></form>`;
    if (tab === 'cuenta') {
      const primer = esc((a.nombre || '').split(' ')[0]);
      if (a.alumnoUid) return `<p><span class="pill ok">Con cuenta</span></p>
        <p>${primer} ya tiene su cuenta${a.cuentaEmail ? ` con el mail <b>${esc(a.cuentaEmail)}</b>` : ''}. Entra a la app y ve las rutinas que le cargás en el calendario.</p>
        <button class="btn ghost block" type="button" id="cu-quitar">Quitarle el acceso</button>
        <p class="hint">Si le quitás el acceso, deja de ver sus rutinas. Para volver a entrar necesita una invitación nueva.</p>`;
      const link = a.invitacionToken ? Al.linkInvitacion(a.invitacionToken) : '';
      const msg = msgInvitacion(a, link);
      return `<p class="hint">Mandale a ${primer} un link para que cree su cuenta con su mail y una contraseña. Con la cuenta va a ver las rutinas que le cargás en el calendario.</p>
        ${link ? `<div class="field"><label for="cu-link">Link de invitación${a.invitacionFecha ? ` (creado el ${esc(fecha(a.invitacionFecha))})` : ''}</label><input id="cu-link" readonly value="${esc(link)}"></div>
          <div class="rowbtns"><button class="btn primary" type="button" id="cu-copiar">Copiar link</button>
            <a class="btn" href="${esc(linkWhatsApp(a.telefono, msg))}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
            ${a.email ? `<a class="btn" href="mailto:${esc(a.email)}?subject=${encodeURIComponent('Tu cuenta en Fuerza de Calidad')}&body=${encodeURIComponent(msg)}">Enviar por mail</a>` : ''}</div>
          <p class="hint"><span class="pill gold">Pendiente</span> Todavía no creó su cuenta.</p>
          <button class="btn ghost block" type="button" id="cu-nuevo">Generar un link nuevo</button>
          <p class="hint">El link nuevo reemplaza al anterior, que deja de funcionar.</p>`
        : `<button class="btn primary block" type="button" id="cu-crear">Crear link de invitación</button>`}`;
    }
    if (tab === 'entrenadores') {
      const info = a.entrenadoresInfo || {};
      const rows = (a.entrenadores || []).map(u => {
        const yo = u === user.uid, i = info[u] || {};
        const nombre = yo ? user.name : (i.nombre || 'Entrenador');
        const mail = yo ? user.email : i.email;
        return `<div class="coach"><span class="avatar">${esc(initials(nombre))}</span>
          <span class="grow"><span class="name">${esc(nombre)}</span>${mail ? `<br><span class="sub">${esc(mail)}</span>` : ''}</span>
          ${yo ? '<span class="pill">Vos</span>' : `<button class="btn small ghost" type="button" data-quitar="${esc(u)}">Quitar</button>`}</div>`;
      }).join('');
      return `<p class="hint">Todos los entrenadores de esta lista ven y pueden editar la ficha completa de ${esc(a.nombre)}.</p>
        <div class="coaches">${rows}</div>
        <form class="form" id="f-coach" novalidate>
          <div class="field"><label for="c-mail">Sumar entrenador</label>
            <input id="c-mail" type="email" inputmode="email" autocomplete="off" autocapitalize="off" placeholder="Mail con el que creó su cuenta"></div>
          <p class="error" id="c-err" hidden></p>
          <button class="btn primary block" type="submit">Sumar entrenador</button>
          <p class="hint">${store.demo ? 'En modo de prueba se suma un entrenador ficticio con ese mail.' : 'Tiene que haber creado su cuenta en Fuerza de Calidad con ese mail.'}</p>
        </form>`;
    }
    // lesiones
    if (editing) {
      const l = editing;
      return `<form class="form" id="f-les" novalidate><h2>${l.id ? 'Editar lesión' : 'Nueva lesión'}</h2>
        <div class="grid2">
          <div class="field"><label for="le-tipo">Tipo</label><input id="le-tipo" value="${esc(l.tipo)}" placeholder="Ej: Esguince" list="le-tipos"><datalist id="le-tipos">${['Esguince', 'Desgarro', 'Contractura', 'Tendinitis', 'Fractura', 'Contusión', 'Sobrecarga'].map(o => `<option value="${o}">`).join('')}</datalist></div>
          <div class="field"><label for="le-zona">Zona</label><input id="le-zona" value="${esc(l.zona)}" placeholder="Ej: Rodilla" list="le-zonas"><datalist id="le-zonas">${['Rodilla', 'Tobillo', 'Hombro', 'Espalda baja', 'Cadera', 'Isquiotibiales', 'Cuádriceps', 'Muñeca', 'Codo', 'Cuello'].map(o => `<option value="${o}">`).join('')}</datalist></div>
        </div>
        <div class="grid2">
          <div class="field"><label for="le-fecha">Fecha de la lesión</label><input id="le-fecha" type="date" value="${esc(l.fecha)}"></div>
          <div class="field"><label for="le-alta">Fecha de alta</label><input id="le-alta" type="date" value="${esc(l.alta)}"></div>
        </div>
        <div class="grid2">
          <div class="field"><label for="le-cond">¿Puede entrenar?</label><select id="le-cond">${Object.keys(CONDICIONES).map(c => `<option ${c === l.condicion ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label for="le-ctx">Ocurrió en</label><select id="le-ctx">${['Entrenamiento', 'Competencia', 'Fuera del entrenamiento'].map(c => `<option ${c === l.contexto ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label for="le-com">Comentario</label><textarea id="le-com">${esc(l.comentario)}</textarea></div>
        <p class="error" id="le-err" hidden></p>
        <div class="rowbtns"><button class="btn primary" type="submit">Guardar lesión</button><button class="btn ghost" type="button" id="le-cancel">Cancelar</button></div></form>`;
    }
    const items = a.lesiones.map(l => `<div class="lesion">
      <div class="top"><b>${esc(l.tipo || 'Lesión')} · ${esc(l.zona || 'sin zona')}</b>
        <span class="pill ${l.alta ? 'ok' : (CONDICIONES[l.condicion] || 'warn')}">${l.alta ? 'Con alta' : esc(l.condicion)}</span></div>
      <p class="meta">${[l.fecha && `Desde ${fecha(l.fecha)}`, l.alta && `Alta ${fecha(l.alta)}`, l.contexto].filter(Boolean).map(esc).join(' · ')}</p>
      ${l.comentario ? `<p>${esc(l.comentario)}</p>` : ''}
      <div class="actions"><button class="btn small" data-edit="${esc(l.id)}">Editar</button>
        <button class="btn small ghost" data-del="${esc(l.id)}">Borrar</button></div></div>`).join('');
    return `${items || `<p class="hint">No tiene lesiones registradas.</p>`}<button class="btn block" id="le-new" type="button">Agregar lesión</button>`;
  }

  function wire() {
    const on = (sel, fn) => { const f = $(sel); if (f) f.onsubmit = e => { e.preventDefault(); busy(f.querySelector('[type=submit]'), fn); }; };
    // Cuenta del alumno: invitación por link.
    [$('#cu-crear'), $('#cu-nuevo')].forEach(b => { if (b) b.onclick = () => busy(b, async () => { await store.crearInvitacion(a, a.email); await reload(); toast('Link de invitación listo'); render(); }); });
    const cop = $('#cu-copiar');
    if (cop) cop.onclick = async () => {
      const inp = $('#cu-link');
      try { await navigator.clipboard.writeText(inp.value); toast('Link copiado'); }
      catch (e) { inp.select(); toast('Seleccioné el link: copialo con Copiar'); }
    };
    const qu = $('#cu-quitar');
    if (qu) qu.onclick = () => {
      if (!qu.dataset.sure) { qu.dataset.sure = '1'; qu.textContent = 'Tocá de nuevo para quitarle el acceso'; return; }
      busy(qu, async () => { await store.quitarCuenta(a.id); await reload(); toast('Acceso quitado'); render(); });
    };
    on('#f-datos', async () => { const n = readDatos(a); if (!n.nombre) throw new Error('El nombre no puede quedar vacío.'); await save(n); render(); });
    on('#f-obj', () => save({ ...a, objetivo: $('#o-text').value.trim() }));
    on('#f-notas', () => save({ ...a, notas: $('#n-text').value.trim() }));
    on('#f-imp', () => save({ ...a, implementos: [...view.querySelectorAll('.chip input:checked')].map(i => i.value) }));
    on('#f-les', async () => {
      const l = { id: editing.id || uid(), tipo: $('#le-tipo').value.trim(), zona: $('#le-zona').value.trim(), fecha: $('#le-fecha').value,
        alta: $('#le-alta').value, condicion: $('#le-cond').value, contexto: $('#le-ctx').value, comentario: $('#le-com').value.trim() };
      if (!l.tipo && !l.zona) { const er = $('#le-err'); er.textContent = 'Poné al menos el tipo o la zona.'; er.hidden = false; return; }
      const lesiones = editing.id ? a.lesiones.map(x => x.id === l.id ? l : x) : [...a.lesiones, l];
      await save({ ...a, lesiones }, 'Lesión guardada'); editing = null; render();
    });
    const nw = $('#le-new'); if (nw) nw.onclick = () => { editing = { condicion: 'Con cuidados', contexto: 'Entrenamiento' }; render(); };
    const cancel = $('#le-cancel'); if (cancel) cancel.onclick = () => { editing = null; render(); };
    view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { editing = { ...a.lesiones.find(l => l.id === b.dataset.edit) }; render(); });
    view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (b.dataset.sure) { busy(b, async () => { await save({ ...a, lesiones: a.lesiones.filter(l => l.id !== b.dataset.del) }, 'Lesión borrada'); render(); }); }
      else { b.dataset.sure = '1'; b.textContent = 'Tocá de nuevo para borrar'; }
    });
    on('#f-coach', async () => {
      const err = $('#c-err'); err.hidden = true;
      const fail = t => { err.textContent = t; err.hidden = false; };
      const mail = $('#c-mail').value.trim().toLowerCase();
      if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(mail)) return fail('Escribí un mail válido.');
      if (mail === (user.email || '').toLowerCase()) return fail('Ese es tu mail: ya sos entrenador de este alumno.');
      const found = await store.findEntrenador(mail);
      if (!found) return fail('No hay ningún entrenador con ese mail. Pedile que cree su cuenta en la app y probá de nuevo.');
      if ((a.entrenadores || []).includes(found.uid)) return fail('Ya es entrenador de este alumno.');
      await store.addEntrenador(a.id, found);
      await reload(); toast(`${found.nombre} ya puede ver a ${a.nombre}`); render();
    });
    view.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => {
      if (b.dataset.sure) { busy(b, async () => { await store.removeEntrenador(a.id, b.dataset.quitar); await reload(); toast('Entrenador quitado'); render(); }); }
      else { b.dataset.sure = '1'; b.textContent = 'Tocá de nuevo para quitar'; }
    });
  }
  render();
}

/* ---------- Perfil ---------- */
function viewPerfil() {
  setNav('perfil'); view.className = 'view';
  view.innerHTML = head('Perfil') + demoNotice() + `<section class="panel">
      <div class="head"><span class="avatar big">${esc(initials(user.name))}</span><div class="grow"><h2>${esc(user.name)}</h2><p class="hint">${esc(user.email || 'Sin cuenta todavía')}</p></div></div>
      <span class="pill">Entrenador</span></section>
    <button class="btn block" id="p-out" type="button">Cerrar sesión</button>`;
  $('#p-out').onclick = e => busy(e.target, () => store.signOut());
}

/* ---------- Rutas ---------- */
async function route() {
  const [, a, b, c, d] = location.hash.split('/');
  if (a === 'invitacion' && b) return Al.viewInvitacion(decodeURIComponent(b));
  if (!user) return viewLogin();
  if (user.rol === 'alumno') { try { await Al.routeAlumno(a, b ? decodeURIComponent(b) : ''); } catch (e) { console.error(e); } window.scrollTo(0, 0); return; }
  const id = b ? decodeURIComponent(b) : '';
  try {
    if (a === 'alumnos' && b === 'nuevo') await viewNuevo();
    else if (a === 'alumnos') await viewAlumnos();
    else if (a === 'alumno' && b) await viewFicha(decodeURIComponent(b));
    else if (a === 'biblioteca') await Bib.viewBiblioteca(id);
    else if (a === 'rutina' && b) await Bib.viewRutina(id, c);
    else if (a === 'ejercicio' && b) await Bib.viewEjercicio(id);
    else if (a === 'plantilla' && b) await Bib.viewPlantilla(id);
    else if (a === 'bloque' && b) await Bib.viewBloque(id);
    else if (a === 'programa' && b) await Bib.viewPrograma(id);
    else if (a === 'cuestionario' && b) await Bib.viewCuestionario(id);
    else if (a === 'habito' && b) await Bib.viewHabito(id);
    else if (a === 'sesion' && b && c && d) await Bib.viewSesion(id, c, decodeURIComponent(d));
    else if (a === 'calendario') await Cal.viewCalendario(b ? decodeURIComponent(b) : '', c ? decodeURIComponent(c) : '');
    else if (a === 'perfil') viewPerfil();
    else await viewInicio();
  } catch (e) {
    view.innerHTML = `<div class="empty"><p>${esc(e.message || 'No se pudo cargar esta pantalla.')}</p><button class="btn" id="retry">Reintentar</button></div>`;
    $('#retry').onclick = route;
  }
  window.scrollTo(0, 0);
}

// Muestra abajo de todo qué actualización está cargada (sale del número de versión, ej. 20261214-2030).
(() => {
  const v = new URL(import.meta.url).searchParams.get('v') || '', m = v.match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})$/);
  const el = $('#ver'); if (el) el.textContent = m ? `Actualización del ${m[3]}/${m[2]}/${m[1]} a las ${m[4]}:${m[5]}` : (v ? `Versión ${v}` : '');
})();

(async function start() {
  try { store = await createStore(); }
  catch (e) { console.error(e); view.innerHTML = `<div class="empty"><p>No se pudo conectar. Revisá internet y recargá la página.</p></div>`; return; }
  Bib.initBiblioteca({ store, view, $, esc, head, toast, busy, setNav, demoNotice, uid,
    goCalendario: rutinaId => { Cal.preseleccionarRutina(rutinaId); location.hash = '#/calendario'; },
    companeros, getUser: () => user });
  Cal.initCalendario({ store, view, $, esc, head, toast, busy, setNav, demoNotice, uid });
  Al.initAlumno({ store, view, nav, $, esc, head, toast, busy, demoNotice, hoyISO, getUser: () => user });
  window.addEventListener('hashchange', route);
  store.onAuth(u => { user = u; route(); });
})();
