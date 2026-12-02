import { createStore, uid } from './store.js';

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
const ESTADOS = { pendiente: ['Pendiente', 'gold'], hecha: ['Hecha', 'ok'], 'no hecha': ['No hecha', 'bad'] };
const estadoPill = e => { const [t, c] = ESTADOS[e] || ESTADOS.pendiente; return `<span class="pill ${c}">${t}</span>`; };

// Resumen de una rutina: series y repeticiones totales y tiempo estimado.
// Repeticiones: unos 4 segundos cada una. Si dice "30 s" o "1 min", se toma como tiempo.
function resumenRutina(r) {
  let series = 0, reps = 0, seg = 0, ejercicios = 0;
  for (const b of r.bloques || []) for (const e of b.ejercicios || []) {
    const s = Number(e.series) || 0, txt = String(e.reps || ''), n = parseFloat(txt.replace(',', '.'));
    let trabajo = 30;
    if (n && /min/i.test(txt)) trabajo = n * 60;
    else if (n && /\d\s*(s|seg|")/i.test(txt)) trabajo = n;
    else if (n) { trabajo = n * 4; reps += s * n; }
    ejercicios++; series += s; seg += s * (trabajo + (Number(e.descanso) || 0));
  }
  return { series, reps: Math.round(reps), minutos: Math.round(seg / 60), ejercicios, bloques: (r.bloques || []).length };
}
const BLOQUES_SUGERIDOS = ['Entrada en calor', 'Activación', 'Movilidad', 'Bloque principal', 'Bloque complementario', 'Core', 'Vuelta a la calma'];

const IMPLEMENTOS = ['Mancuernas', 'Barra y discos', 'Kettlebell', 'Bandas', 'Banda de suspensión', 'Banco plano',
  'Rack de sentadillas', 'Barra de dominadas', 'Cajón de salto', 'Balón medicinal', 'Fitball', 'Máquina de poleas',
  'Trap bar', 'Rodillo', 'Conos', 'Escalera de coordinación'];
const CONDICIONES = { 'Normal': 'ok', 'Con cuidados': 'warn', 'No puede entrenar': 'bad' };

let store, user = null, tab = 'datos', calMes = null;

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
      tab = 'datos'; location.hash = `#/alumno/${saved.id}`;
    } catch (ex) { fail(ex.message || 'Algo falló. Probá de nuevo.'); }
    finally { btn.disabled = false; }
  };
}

/* ---------- Ficha ---------- */
async function viewFicha(id) {
  setNav('alumnos'); view.className = 'view';
  view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a><p class="hint">Cargando…</p>`;
  let a = await store.getAlumno(id);
  if (!a) { view.innerHTML = `<a class="back" href="#/alumnos">‹ Alumnos</a><div class="empty"><p>No se encontró ese alumno.</p></div>`; return; }
  a.lesiones = a.lesiones || []; a.implementos = a.implementos || [];
  const TABS = [['datos', 'Datos'], ['objetivo', 'Objetivo'], ['lesiones', 'Lesiones'], ['implementos', 'Implementos'], ['notas', 'Notas'], ['entrenadores', 'Entrenadores']];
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

/* ---------- Biblioteca: rutinas por bloques ---------- */
async function viewBiblioteca() {
  setNav('biblioteca'); view.className = 'view';
  view.innerHTML = head('Biblioteca') + `<p class="hint">Cargando…</p>`;
  const rutinas = await store.listRutinas();
  const rows = rutinas.map(r => {
    const x = resumenRutina(r);
    return `<li><a class="row" href="#/rutina/${esc(r.id)}">
      <span class="grow"><span class="name">${esc(r.nombre)}</span> ${r.ejemplo ? '<span class="pill gold">Ejemplo</span>' : ''}<br>
      <span class="sub">${x.bloques} ${x.bloques === 1 ? 'bloque' : 'bloques'} · ${x.ejercicios} ${x.ejercicios === 1 ? 'ejercicio' : 'ejercicios'} · ≈ ${x.minutos} min</span></span>
      <span class="chev" aria-hidden="true">›</span></a></li>`;
  }).join('');
  view.innerHTML = head('Biblioteca', 'Rutinas') + demoNotice() + `
    ${rutinas.length ? `<ul class="list">${rows}</ul>` : `<div class="empty"><p>Todavía no armaste rutinas.</p></div>`}
    <a class="btn primary block" href="#/rutina/nueva">Nueva rutina</a>
    ${rutinas.length ? `<a class="btn block" href="#/calendario">Asignar en el calendario</a>` : ''}`;
}

async function viewRutina(id) {
  setNav('biblioteca'); view.className = 'view';
  view.innerHTML = `<a class="back" href="#/biblioteca">‹ Biblioteca</a><p class="hint">Cargando…</p>`;
  const nuevoEj = () => ({ id: uid(), nombre: '', series: 3, reps: '10', carga: '', descanso: 60, video: '' });
  const nuevoBloque = nombre => ({ id: uid(), nombre, ejercicios: [nuevoEj()] });
  const todas = await store.listRutinas();
  let r = id === 'nueva' ? { nombre: '', descripcion: '', bloques: [nuevoBloque('Activación'), nuevoBloque('Bloque principal')] }
    : todas.find(x => x.id === id) || await store.getRutina(id);
  if (!r) { view.innerHTML = `<a class="back" href="#/biblioteca">‹ Biblioteca</a><div class="empty"><p>No se encontró esa rutina.</p></div>`; return; }
  r = JSON.parse(JSON.stringify(r)); r.bloques = r.bloques || [];
  const nombresEj = [...new Set(todas.flatMap(x => (x.bloques || []).flatMap(b => (b.ejercicios || []).map(e => e.nombre))).filter(Boolean))].sort();

  const resumenHtml = () => { const x = resumenRutina(r); return `
    <div class="stat"><b>${x.series}</b><span>series</span></div>
    <div class="stat"><b>${x.reps}</b><span>repeticiones</span></div>
    <div class="stat"><b>${x.minutos}</b><span>min aprox.</span></div>`; };

  function ejHtml(e, bi, ei) {
    const at = k => `data-b="${bi}" data-e="${ei}" data-k="${k}"`;
    const idp = `x-${bi}-${ei}`;
    return `<div class="ejercicio">
      <div class="field"><label for="${idp}-n">Ejercicio ${ei + 1}</label><input id="${idp}-n" ${at('nombre')} value="${esc(e.nombre)}" list="r-ejs" placeholder="Ej: Sentadilla goblet" autocomplete="off"></div>
      <div class="grid4">
        <div class="field"><label for="${idp}-s">Series</label><input id="${idp}-s" ${at('series')} type="number" inputmode="numeric" min="0" max="50" value="${esc(e.series)}"></div>
        <div class="field"><label for="${idp}-r">Reps</label><input id="${idp}-r" ${at('reps')} value="${esc(e.reps)}" placeholder="10 o 30 s"></div>
        <div class="field"><label for="${idp}-c">Carga</label><input id="${idp}-c" ${at('carga')} value="${esc(e.carga)}" placeholder="Ej: 16 kg"></div>
        <div class="field"><label for="${idp}-d">Pausa (seg)</label><input id="${idp}-d" ${at('descanso')} type="number" inputmode="numeric" min="0" max="900" step="5" value="${esc(e.descanso)}"></div>
      </div>
      <div class="field"><label for="${idp}-v">Link de video (opcional)</label><input id="${idp}-v" ${at('video')} type="url" inputmode="url" value="${esc(e.video)}" placeholder="https://"></div>
      <button class="linkbtn danger" type="button" data-act="del-ej" data-b="${bi}" data-e="${ei}">Quitar ejercicio</button>
    </div>`;
  }

  function render(focusSel) {
    view.innerHTML = `<a class="back" href="#/biblioteca">‹ Biblioteca</a>` + head(r.id ? 'Editar rutina' : 'Nueva rutina', 'Biblioteca') + `
      <form class="form" id="f-rut" novalidate>
        <section class="panel">
          <div class="field"><label for="r-nombre">Nombre de la rutina</label><input id="r-nombre" data-k="nombre" value="${esc(r.nombre)}" placeholder="Ej: Fuerza tren inferior" autocomplete="off"></div>
          <div class="field"><label for="r-desc">Descripción (opcional)</label><textarea id="r-desc" class="short" data-k="descripcion" placeholder="Para quién es, qué se busca">${esc(r.descripcion)}</textarea></div>
        </section>
        <div class="stats three" id="r-res" aria-live="polite">${resumenHtml()}</div>
        ${r.bloques.map((b, bi) => `<section class="panel bloque">
          <div class="field"><label for="b-${bi}">Bloque ${bi + 1}</label><input id="b-${bi}" class="bloque-nombre" data-b="${bi}" data-k="nombre" value="${esc(b.nombre)}" list="r-bloques" placeholder="Ej: Bloque principal" autocomplete="off"></div>
          ${b.ejercicios.map((e, ei) => ejHtml(e, bi, ei)).join('')}
          <div class="rowbtns"><button class="btn small" type="button" data-act="add-ej" data-b="${bi}">+ Agregar ejercicio</button>
          <button class="btn small ghost" type="button" data-act="del-bloque" data-b="${bi}">Quitar bloque</button></div>
        </section>`).join('')}
        <button class="btn block" type="button" data-act="add-bloque">+ Agregar bloque</button>
        <p class="error" id="r-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar rutina</button>
        ${r.id ? `<button class="btn ghost block" type="button" id="r-del">Borrar rutina</button>` : ''}
        <datalist id="r-ejs">${nombresEj.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
        <datalist id="r-bloques">${BLOQUES_SUGERIDOS.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      </form>`;
    const f = $('#f-rut');
    f.oninput = e => {
      const t = e.target, { b, e: ei, k } = t.dataset; if (!k) return;
      const val = (k === 'series' || k === 'descanso') ? (t.value === '' ? '' : Number(t.value)) : t.value;
      if (ei !== undefined) r.bloques[b].ejercicios[ei][k] = val; else if (b !== undefined) r.bloques[b][k] = val; else r[k] = val;
      if (k === 'series' || k === 'reps' || k === 'descanso') $('#r-res').innerHTML = resumenHtml();
    };
    f.onclick = e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const b = Number(t.dataset.b), act = t.dataset.act;
      if (act === 'add-ej') { r.bloques[b].ejercicios.push(nuevoEj()); render(`#x-${b}-${r.bloques[b].ejercicios.length - 1}-n`); }
      if (act === 'del-ej') { r.bloques[b].ejercicios.splice(Number(t.dataset.e), 1); render(); }
      if (act === 'add-bloque') { r.bloques.push(nuevoBloque('')); render(`#b-${r.bloques.length - 1}`); }
      if (act === 'del-bloque') {
        const tiene = r.bloques[b].ejercicios.some(x => x.nombre);
        if (tiene && !t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Tocá de nuevo para quitar'; return; }
        r.bloques.splice(b, 1); render();
      }
    };
    f.onsubmit = e => {
      e.preventDefault();
      const err = $('#r-err'); err.hidden = true;
      const limpia = { ...r, nombre: r.nombre.trim(), descripcion: (r.descripcion || '').trim(),
        bloques: r.bloques.map(b => ({ ...b, nombre: (b.nombre || '').trim() || 'Bloque', ejercicios: b.ejercicios.filter(x => x.nombre.trim()).map(x => ({ ...x, nombre: x.nombre.trim() })) }))
          .filter(b => b.ejercicios.length) };
      if (!limpia.nombre) { err.textContent = 'Poné un nombre a la rutina.'; err.hidden = false; $('#r-nombre').focus(); return; }
      if (!limpia.bloques.length) { err.textContent = 'Cargá al menos un ejercicio con nombre.'; err.hidden = false; return; }
      busy(f.querySelector('[type=submit]'), async () => { await store.saveRutina(limpia); toast('Rutina guardada'); location.hash = '#/biblioteca'; });
    };
    const del = $('#r-del');
    if (del) del.onclick = () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Tocá de nuevo para borrar la rutina'; return; }
      busy(del, async () => { await store.deleteRutina(r.id); toast('Rutina borrada'); location.hash = '#/biblioteca'; });
    };
    if (focusSel) { const el = $(focusSel); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}

/* ---------- Calendario: asignar rutinas por día ---------- */
async function viewCalendario(alumnoId) {
  setNav('calendario'); view.className = 'view';
  view.innerHTML = head('Calendario') + `<p class="hint">Cargando…</p>`;
  const [alumnos, rutinas] = await Promise.all([store.listAlumnos(), store.listRutinas()]);
  if (!alumnos.length) {
    view.innerHTML = head('Calendario', 'Asignar rutinas') + `<div class="empty"><p>Primero cargá un alumno para asignarle rutinas.</p></div>
      <a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`;
    return;
  }
  const alumno = alumnos.find(a => a.id === alumnoId) || alumnos[0];
  if (!calMes) { const d = new Date(); calMes = new Date(d.getFullYear(), d.getMonth(), 1); }
  let asign = await store.listAsignaciones(alumno.id);
  const elegidos = new Set();
  let rutinaSel = rutinas[0]?.id || '', semanas = 1;

  function render() {
    const y = calMes.getFullYear(), m = calMes.getMonth(), hoy = hoyISO();
    const diasMes = new Date(y, m + 1, 0).getDate(), blancos = (new Date(y, m, 1).getDay() + 6) % 7;
    const porDia = {}; asign.forEach(x => { (porDia[x.fecha] = porDia[x.fecha] || []).push(x); });
    let celdas = '<span class="blank"></span>'.repeat(blancos);
    for (let d = 1; d <= diasMes; d++) {
      const iso = toISO(new Date(y, m, d)), del = porDia[iso] || [];
      const lbl = `${fechaLarga(iso)}${del.length ? `, ${del.length} ${del.length === 1 ? 'rutina' : 'rutinas'}` : ''}`;
      celdas += `<button type="button" class="day${iso === hoy ? ' today' : ''}${iso < hoy ? ' past' : ''}" data-fecha="${iso}" aria-pressed="${elegidos.has(iso)}" aria-label="${esc(lbl)}">
        <span class="num">${d}</span><span class="dots">${del.slice(0, 3).map(x => `<i class="${(ESTADOS[x.estado] || ESTADOS.pendiente)[1]}"></i>`).join('')}</span></button>`;
    }
    const delMes = asign.filter(x => x.fecha.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`));
    const lista = [...elegidos].sort();
    const total = lista.length * semanas;
    view.innerHTML = head('Calendario', 'Asignar rutinas') + demoNotice() + `
      <div class="field"><label for="c-alumno">Alumno</label><select id="c-alumno">${alumnos.map(a => `<option value="${esc(a.id)}" ${a.id === alumno.id ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></div>
      <section class="panel">
        <div class="calhead"><button class="btn small ghost" type="button" id="c-prev" aria-label="Mes anterior">‹</button>
          <h2>${MESES[m]} ${y}</h2><button class="btn small ghost" type="button" id="c-next" aria-label="Mes siguiente">›</button></div>
        <div class="cal" role="group" aria-label="Días de ${MESES[m]}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="dow">${d}</span>`).join('')}${celdas}</div>
        <p class="legend"><span><i class="gold"></i>Pendiente</span><span><i class="ok"></i>Hecha</span><span><i class="bad"></i>No hecha</span></p>
      </section>
      <section class="panel">
        <h2>Asignar rutina</h2>
        ${!rutinas.length ? `<p class="hint">Todavía no tenés rutinas armadas.</p><a class="btn primary block" href="#/rutina/nueva">Armar una rutina</a>` : `
        ${lista.length ? `<p>Elegiste <b>${lista.length} ${lista.length === 1 ? 'día' : 'días'}</b>: ${lista.map(fechaCorta).join(', ')}.</p>
          <button class="linkbtn" type="button" id="c-clear" style="align-self:flex-start;padding-left:0">Desmarcar todos</button>`
          : `<p class="hint">Tocá uno o más días del calendario para elegirlos.</p>`}
        <div class="field"><label for="c-rutina">Rutina</label><select id="c-rutina">${rutinas.map(r => `<option value="${esc(r.id)}" ${r.id === rutinaSel ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('')}</select></div>
        <div class="field"><label for="c-rep">Repetir</label><select id="c-rep">${[1, 2, 3, 4, 6, 8].map(n => `<option value="${n}" ${n === semanas ? 'selected' : ''}>${n === 1 ? 'Solo los días elegidos' : `Los mismos días durante ${n} semanas`}</option>`).join('')}</select></div>
        <button class="btn primary block" type="button" id="c-asignar" ${lista.length ? '' : 'disabled'}>${lista.length ? `Asignar a ${total} ${total === 1 ? 'día' : 'días'}` : 'Asignar'}</button>`}
      </section>
      <section class="panel">
        <h2>Rutinas de ${MESES[m]}</h2>
        ${delMes.length ? delMes.map(x => `<div class="asig">
          <div class="top"><b>${esc(cap(fechaLarga(x.fecha)))}</b>${estadoPill(x.estado)}</div>
          <details><summary>${esc(x.rutina?.nombre || 'Rutina')}</summary>
            ${(x.rutina?.bloques || []).map(b => `<p class="meta"><b>${esc(b.nombre)}:</b> ${(b.ejercicios || []).map(e => esc(`${e.nombre} ${e.series}×${e.reps}${e.carga ? ` (${e.carga})` : ''}`)).join(' · ')}</p>`).join('')}
          </details>
          <div class="actions"><button class="btn small ghost" type="button" data-quitar="${esc(x.id)}">Quitar</button></div>
        </div>`).join('') : `<p class="hint">${esc(alumno.nombre)} no tiene rutinas asignadas este mes.</p>`}
      </section>`;

    $('#c-alumno').onchange = e => { location.hash = `#/calendario/${encodeURIComponent(e.target.value)}`; };
    $('#c-prev').onclick = () => { calMes = new Date(y, m - 1, 1); render(); };
    $('#c-next').onclick = () => { calMes = new Date(y, m + 1, 1); render(); };
    view.querySelectorAll('.day').forEach(b => b.onclick = () => {
      const f = b.dataset.fecha; elegidos.has(f) ? elegidos.delete(f) : elegidos.add(f);
      const sy = window.scrollY; render(); window.scrollTo(0, sy);
      const again = view.querySelector(`.day[data-fecha="${f}"]`); if (again) again.focus({ preventScroll: true });
    });
    const clr = $('#c-clear'); if (clr) clr.onclick = () => { elegidos.clear(); render(); };
    const rs = $('#c-rutina'); if (rs) rs.onchange = e => { rutinaSel = e.target.value; };
    const rp = $('#c-rep'); if (rp) rp.onchange = e => { semanas = Number(e.target.value); const sy = window.scrollY; render(); window.scrollTo(0, sy); };
    const go = $('#c-asignar');
    if (go) go.onclick = () => busy(go, async () => {
      const rut = rutinas.find(r => r.id === rutinaSel); if (!rut) throw new Error('Elegí una rutina.');
      const ya = new Set(asign.filter(x => x.rutinaId === rut.id).map(x => x.fecha));
      const fechas = [...new Set([...elegidos].flatMap(f => Array.from({ length: semanas }, (_, k) => addDays(f, 7 * k))))].filter(f => !ya.has(f)).sort();
      if (!fechas.length) throw new Error('Esa rutina ya estaba asignada en esos días.');
      const snapshot = { nombre: rut.nombre, bloques: rut.bloques || [] };
      await store.addAsignaciones(alumno.id, fechas.map(fecha => ({ fecha, rutinaId: rut.id, rutina: snapshot, estado: 'pendiente' })));
      asign = await store.listAsignaciones(alumno.id); elegidos.clear();
      toast(`Rutina asignada a ${fechas.length} ${fechas.length === 1 ? 'día' : 'días'}`); render();
    });
    view.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tocá de nuevo para quitar'; return; }
      busy(b, async () => { await store.deleteAsignacion(alumno.id, b.dataset.quitar); asign = asign.filter(x => x.id !== b.dataset.quitar); toast('Rutina quitada'); render(); });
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
  if (!user) return viewLogin();
  const [, a, b] = location.hash.split('/');
  try {
    if (a === 'alumnos' && b === 'nuevo') await viewNuevo();
    else if (a === 'alumnos') await viewAlumnos();
    else if (a === 'alumno' && b) await viewFicha(decodeURIComponent(b));
    else if (a === 'biblioteca') await viewBiblioteca();
    else if (a === 'rutina' && b) await viewRutina(decodeURIComponent(b));
    else if (a === 'calendario') await viewCalendario(b ? decodeURIComponent(b) : '');
    else if (a === 'perfil') viewPerfil();
    else await viewInicio();
  } catch (e) {
    view.innerHTML = `<div class="empty"><p>${esc(e.message || 'No se pudo cargar esta pantalla.')}</p><button class="btn" id="retry">Reintentar</button></div>`;
    $('#retry').onclick = route;
  }
  window.scrollTo(0, 0);
}

(async function start() {
  try { store = await createStore(); }
  catch (e) { console.error(e); view.innerHTML = `<div class="empty"><p>No se pudo conectar. Revisá internet y recargá la página.</p></div>`; return; }
  window.addEventListener('hashchange', route);
  store.onAuth(u => { user = u; route(); });
})();
