// Lado del alumno: la invitación para crear su cuenta y su pantalla con las rutinas.
// Por ahora el alumno solo ve sus sesiones; el reporte y el wellness quedan para después.
import { ico, anillo } from './iconos.js?v=20261231-1642';
import * as Bib from './biblioteca.js?v=20261231-1642';
import * as Chat from './chat.js?v=20261231-1642';
import * as Ins from './instalar.js?v=20261231-1642';
import * as Resp from './respaldo.js?v=20261231-1642';
import { nombreSaludo, clave, filasDe, copiarKilos, numero, kilos, vecesDe, vecesAntes, maxKg, kgTxt, seriesTxt, seriesTotal, seriesHechas, fechaReal, otroDia, diaLocal, recuperable, venceRecuperar } from './registro.js?v=20261231-1642';

let C;
// El alumno no ve el nombre interno de la rutina: ve el día que le toca. Con dos el mismo día, se numeran.
const diaDe = (x, todas = []) => {
  const l = todas.filter(y => y.fecha === x.fecha), n = l.findIndex(y => y.id === x.id);
  return cap(fechaLarga(x.fecha)) + (l.length > 1 && n >= 0 ? ` · ${n + 1}` : '');
};

// Aviso arriba de los ejercicios unidos (superserie, circuito), para que se entienda que se hacen uno atrás del otro.
const vanJuntos = (l, ei, tag, letra) => {
  if ((ei && l[ei].junto) || !l[ei + 1]?.junto) return '';
  let n = 1; while (l[ei + n]?.junto) n++;
  return `<${tag} class="vanjuntos">${ico('unir')} ${letra ? Array.from({ length: n }, (_, i) => `${i ? (i === n - 1 ? ' y ' : ', ') : ''}${letra}${ei + i + 1}`).join('') : `Estos ${n}`} van juntos, uno atrás del otro</${tag}>`;
};

export function initAlumno(ctx) {
  C = ctx;
  // Escape cierra la ventana abierta (video, "No pude entrenar" o el reporte final).
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') C.view.querySelector('[data-cvid], [data-cnp], [data-cfin], [data-chis]')?.click(); });
  // Al volver la señal, se manda lo que quedó guardado en el celular.
  addEventListener('online', () => { const u = C.getUser(); if (u?.rol === 'alumno') Resp.enviar(C.store, u.alumnoId).then(n => { if (!n) C.view.querySelector('#al-pend')?.remove(); }); });
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fechaLarga = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCortita = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}`; };
const COLB = ['#E66923', '#4FB286', '#5B9BD5', '#DBA74F', '#A77BD6', '#9A9DA3'];

export function linkInvitacion(token) { return `${location.origin}${location.pathname}#/invitacion/${encodeURIComponent(token)}`; }

// Datos que completa el propio alumno (al aceptar la invitación o en "Mis datos").
const faltanDatos = a => ['edad', 'estatura', 'peso', 'telefono', 'objetivo'].some(k => a?.[k] === undefined || a?.[k] === '' || a?.[k] === null);
function datosHtml(a = {}, conMail = false) {
  const v = k => C.esc(a[k] ?? '');
  return `<div class="grid2">
      <div class="field"><label for="da-edad">Edad</label><input id="da-edad" type="number" inputmode="numeric" min="5" max="100" value="${v('edad')}" required></div>
      <div class="field"><label for="da-estatura">Estatura (cm)</label><input id="da-estatura" type="number" inputmode="numeric" min="80" max="230" value="${v('estatura')}" placeholder="Ej: 170" required></div>
      <div class="field"><label for="da-peso">Peso (kg)</label><input id="da-peso" type="number" inputmode="decimal" step="0.1" min="20" max="250" value="${v('peso')}" required></div>
    </div>
    <div class="field"><label for="da-tel">Teléfono</label><input id="da-tel" type="tel" inputmode="tel" autocomplete="tel" value="${v('telefono')}" placeholder="Ej: 341 555-1234" required></div>
    ${conMail ? `<div class="field"><label for="da-mail">Mail de contacto</label><input id="da-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${v('email')}"></div>` : ''}
    <div class="field"><label for="da-obj">¿Qué querés lograr?</label><textarea id="da-obj" class="short" placeholder="Ej: ganar fuerza, bajar de peso, volver después de una lesión" required>${v('objetivo')}</textarea></div>
    <div class="field"><label for="da-dep">¿Qué deporte hacés?</label><input id="da-dep" value="${v('deporte')}" placeholder="Ej: hockey, running, fútbol. Si no hacés ninguno, dejalo vacío" autocomplete="off"></div>`;
}
// Lee el formulario; devuelve { datos } o { error }.
function leerDatos() {
  const num = id => { const x = C.$(id).value.trim(); return x === '' ? '' : Number(x.replace(',', '.')); };
  const d = { edad: num('#da-edad'), estatura: num('#da-estatura'), peso: num('#da-peso'), telefono: C.$('#da-tel').value.trim(),
    objetivo: C.$('#da-obj').value.trim(), deporte: C.$('#da-dep').value.trim() };
  if (C.$('#da-mail')) d.email = C.$('#da-mail').value.trim();
  if (d.edad === '' || d.estatura === '' || d.peso === '' || !d.telefono || !d.objetivo) return { error: 'Completá edad, estatura, peso, teléfono y qué querés lograr.' };
  if (!(d.edad >= 5 && d.edad <= 100)) return { error: 'Revisá la edad.' };
  if (!(d.estatura >= 80 && d.estatura <= 230)) return { error: 'La estatura va en centímetros (ej: 170).' };
  if (!(d.peso >= 20 && d.peso <= 250)) return { error: 'Revisá el peso (en kg).' };
  if (d.telefono.replace(/\D/g, '').length < 8) return { error: 'Revisá el teléfono: poné la característica y el número.' };
  return { datos: d };
}

const marca = `<div class="brand"><img src="img/logo.webp" alt="Logo de Fuerza de Calidad"><h1>Fuerza <span>de Calidad</span></h1></div>`;

// Link de un equipo (cada integrante elige su nombre) y link abierto (gente de afuera: crea su propio perfil).
export function linkEquipo(code) { return `${location.origin}${location.pathname}#/equipo/${encodeURIComponent(code)}`; }
export function linkAbierto(user) { return `${location.origin}${location.pathname}#/unirse/${encodeURIComponent(user.uid)}/${encodeURIComponent(user.name || '')}`; }

// Cartel cuando alguien abre un link de invitación con otra cuenta ya abierta en ese dispositivo.
function panelOtraCuenta(user) {
  C.view.innerHTML = marca + `<section class="panel form"><h2>Ya hay una cuenta abierta</h2>
    <p>En este dispositivo está abierta la cuenta de <b>${C.esc(user.name)}</b>${user.email ? ` (${C.esc(user.email)})` : ''}.</p>
    <a class="btn primary block" href="#/">${user.rol === 'alumno' ? 'Ir a mis rutinas' : 'Seguir con esta cuenta'}</a>
    <button class="btn block" type="button" id="i-salir">No es mi cuenta: cerrar sesión</button></section>`;
  C.$('#i-salir').onclick = ev => C.busy(ev.target, () => C.store.signOut());
}

/* ---------- Link del equipo: la jugadora elige su nombre y crea su cuenta ---------- */
// "sugerida" es el código de su invitación: lo manda la app del club, que ya sabe quién es.
export async function viewEquipo(code, sugerida = '') {
  C.nav.hidden = true; C.view.className = 'view login';
  const user = C.getUser();
  if (user) return panelOtraCuenta(user);
  C.view.innerHTML = marca + `<p class="hint">Cargando el equipo…</p>`;
  let eq = null, falla = false;
  try { eq = await C.store.getInvitacion(code); } catch (e) { console.error(e); falla = true; }
  if (falla) { C.view.innerHTML = marca + `<section class="panel form"><h2>No se pudo cargar</h2><p>Revisá internet y probá de nuevo.</p><button class="btn primary block" type="button" id="eq-re">Reintentar</button></section>`; C.$('#eq-re').onclick = () => viewEquipo(code, sugerida); return; }
  if (!eq || eq.tipo !== 'equipo') { C.view.innerHTML = marca + `<section class="panel form"><h2>Link no válido</h2><p>Este link de equipo no existe o ya se reemplazó por otro. Pedile uno nuevo a tu entrenador.</p><a class="btn block" href="#/">Ir al ingreso</a></section>`; return; }
  // Registro en pausa: todavía no se puede elegir nombre ni crear la cuenta.
  if (eq.pronto) {
    C.view.innerHTML = marca + `<section class="panel form pronto"><p class="hint">${C.esc(eq.equipoNombre || 'Tu equipo')}</p>
      <h2>PRÓXIMAMENTE…</h2>
      <p>Tu gimnasio va a estar acá. Todavía no hace falta que hagas nada: tu entrenador te avisa cuando puedas crear tu cuenta.</p>
      <a class="linkbtn" href="#/">Ya tengo cuenta: ingresar</a></section>`;
    return;
  }
  const js = await Promise.all((eq.jugadoras || []).map(async j => {
    if (!j.t) return { ...j, libre: false };
    try { const i = await C.store.getInvitacion(j.t); return { ...j, libre: i?.estado === 'enviada', vieja: !i }; } catch (e) { return { ...j, libre: true }; }
  }));
  const elegir = t => { viewInvitacion(t, { volver: () => viewEquipo(code, sugerida) }); window.scrollTo(0, 0); };
  const sug = js.find(j => j.t && j.t === sugerida && j.libre);
  C.view.innerHTML = marca + `<section class="panel form">
      <h2>${C.esc(eq.equipoNombre || 'Tu equipo')}</h2>
      <p>Elegí tu nombre para crear tu cuenta. Es una sola vez.</p>
      ${sug ? `<button class="btn primary block" type="button" data-soy="${C.esc(sug.t)}">Soy ${C.esc(sug.n)}</button><p class="hint">Si no sos vos, buscate en la lista.</p>` : ''}
      <div class="field"><label for="eq-q">Buscá tu nombre</label><input id="eq-q" type="search" autocomplete="off" placeholder="Nombre o apellido"></div>
      <ul class="list eqlist">${js.map(j => `<li><button type="button" class="row" ${j.libre ? `data-soy="${C.esc(j.t)}"` : 'disabled'}><span class="grow"><span class="name">${C.esc(j.n)}</span></span>${j.libre ? '<span class="chev" aria-hidden="true">›</span>' : `<span class="pill">${j.vieja ? 'Pedí un link nuevo' : 'Ya tiene cuenta'}</span>`}</button></li>`).join('')}</ul>
      <p class="hint" id="eq-nada" hidden>No encontramos ese nombre. Avisale a tu entrenador para que te sume al equipo.</p>
      <a class="btn block" href="#/">Ya tengo cuenta: ingresar</a>
    </section>`;
  C.view.querySelectorAll('[data-soy]').forEach(b => b.onclick = () => elegir(b.dataset.soy));
  const plano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  C.$('#eq-q').oninput = ev => {
    const ps = plano(ev.target.value).split(/\s+/).filter(Boolean); let n = 0;
    C.view.querySelectorAll('.eqlist li').forEach(li => { const t = plano(li.querySelector('.name').textContent); li.hidden = !ps.every(p => t.includes(p)); if (!li.hidden) n++; });
    C.$('#eq-nada').hidden = !!n;
  };
}

/* ---------- Link abierto: gente de afuera que crea su propio perfil ---------- */
export function viewUnirse(uid, nombre) {
  const user = C.getUser();
  if (user) { C.nav.hidden = true; C.view.className = 'view login'; return panelOtraCuenta(user); }
  return viewInvitacion('', { abierto: { uid, nombre } });
}

/* ---------- Invitación: el alumno abre el link y crea su cuenta ---------- */
// volver: vuelve a la lista del equipo · abierto: { uid, nombre } del entrenador, sin ficha previa.
export async function viewInvitacion(token, { volver = null, abierto = null } = {}) {
  C.nav.hidden = true; C.view.className = 'view login';
  C.view.innerHTML = marca + `<p class="hint">Cargando la invitación…</p>`;
  let inv = null;
  if (abierto) inv = { estado: 'enviada', alumnoNombre: '', entrenadorNombre: abierto.nombre };
  else try { inv = await C.store.getInvitacion(token); } catch (e) { console.error(e); }
  if (inv?.tipo === 'equipo') { location.hash = `#/equipo/${encodeURIComponent(token)}`; return; }
  const user = C.getUser();
  const panel = html => { C.view.innerHTML = marca + `<section class="panel form">${html}</section>`; };
  if (!inv) return panel(`<h2>Link no válido</h2><p>Este link de invitación no existe o ya se reemplazó por otro. Pedile uno nuevo a tu entrenador.</p><a class="btn block" href="#/">Ir al ingreso</a>`);
  if (user && user.rol === 'alumno' && user.alumnoId === inv.alumnoId) { location.hash = '#/'; return; }
  if (inv.estado !== 'enviada') return panel(`<h2>Este link ya se usó</h2><p>Si ya creaste tu cuenta, ingresá con tu mail y contraseña.</p><a class="btn primary block" href="#/">Ingresar</a>`);
  if (user) {
    panel(`<h2>Hola, ${C.esc(inv.alumnoNombre)}</h2>
      <p>Ahora está abierta la cuenta de <b>${C.esc(user.name)}</b>${user.email ? ` (${C.esc(user.email)})` : ''}. Para aceptar la invitación con tu propia cuenta, primero cerrá esa sesión.</p>
      <button class="btn primary block" type="button" id="i-salir">Cerrar sesión y seguir</button>`);
    C.$('#i-salir').onclick = ev => C.busy(ev.target, () => C.store.signOut());
    return;
  }
  let existente = false, datos = {};
  function render() {
    C.view.innerHTML = marca + `<form class="panel form" id="f-inv" novalidate>
      <h2>${abierto ? 'Creá tu perfil' : volver ? C.esc(inv.alumnoNombre) : `¡Hola, ${C.esc(inv.alumnoNombre.split(' ')[0])}!`}</h2>
      ${volver ? '<button class="linkbtn" type="button" id="i-volver">No soy yo: volver a la lista</button>' : ''}
      <p><b>${C.esc(inv.entrenadorNombre || 'Tu entrenador')}</b> te invitó a Fuerza de Calidad para que veas tus rutinas.</p>
      ${existente ? '' : `<div class="field"><label for="i-nom">${abierto ? 'Nombre y apellido' : 'Tu nombre'}</label><input id="i-nom" autocomplete="name" value="${C.esc(inv.alumnoNombre)}" required></div>`}
      <div class="field"><label for="i-mail">Mail</label><input id="i-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${C.esc(inv.email || '')}" required></div>
      <div class="field"><label for="i-pass">${existente ? 'Contraseña' : 'Elegí una contraseña'}</label><input id="i-pass" type="password" autocomplete="${existente ? 'current-password' : 'new-password'}" minlength="6" required>
        ${existente ? '' : '<p class="hint">Al menos 6 caracteres.</p>'}</div>
      <h3 class="sec">Tus datos</h3>
      <p class="hint">Los ve solo tu entrenador, para armarte las rutinas.</p>
      ${datosHtml(datos)}
      <p class="error" id="i-err" hidden></p>
      <button class="btn primary block" type="submit">${existente ? 'Ingresar y aceptar' : 'Crear mi cuenta'}</button>
      ${abierto ? '<a class="btn block" href="#/">Ya tengo cuenta: ingresar</a>' : `<button class="linkbtn" type="button" id="i-switch">${existente ? 'No tengo cuenta, quiero crearla' : 'Ya tengo cuenta de alumno'}</button>`}
      ${C.store.demo ? '<p class="hint">Modo de prueba: no se crea una cuenta de verdad; vas a ver la app como ese alumno en este dispositivo.</p>' : ''}
    </form>`;
    // Al cambiar entre "crear" e "ya tengo cuenta" no se pierde lo que escribió.
    const guardarTipeo = () => { datos = { edad: C.$('#da-edad').value, estatura: C.$('#da-estatura').value, peso: C.$('#da-peso').value, telefono: C.$('#da-tel').value, objetivo: C.$('#da-obj').value, deporte: C.$('#da-dep').value }; };
    if (volver) C.$('#i-volver').onclick = volver;
    if (C.$('#i-switch')) C.$('#i-switch').onclick = () => { guardarTipeo(); existente = !existente; render(); };
    C.$('#f-inv').onsubmit = ev => {
      ev.preventDefault();
      const err = C.$('#i-err'), fail = t => { err.textContent = t; err.hidden = false; };
      const nombre = C.$('#i-nom')?.value.trim() || '', email = C.$('#i-mail').value.trim(), pass = C.$('#i-pass').value;
      if ((!existente && !nombre) || !email || !pass) return fail('Completá todos los campos.');
      if (!existente && pass.length < 6) return fail('La contraseña tiene que tener al menos 6 caracteres.');
      const r = leerDatos(); if (r.error) return fail(r.error);
      err.hidden = true;
      const btn = ev.target.querySelector('[type=submit]'); btn.disabled = true;
      (abierto ? C.store.unirse(abierto, { nombre, email, pass, datos: { ...r.datos, email } })
        : C.store.aceptarInvitacion(token, { nombre, email, pass, existente, datos: { ...r.datos, email } }))
        .then(() => { C.toast('¡Listo! Ya tenés tu cuenta'); location.hash = '#/'; })
        .catch(e => fail(e.message || 'Algo falló. Probá de nuevo.'))
        .finally(() => { btn.disabled = false; });
    };
  }
  render();
}

/* ---------- Lado del alumno: rutas ---------- */
// #/ → inicio · #/wellness/<sesión> → wellness y después la sesión · #/entrenar/<sesión> → modo entrenamiento
export async function routeAlumno(a, b) {
  if (a === 'wellness') return viewWellness(b || '');
  if (a === 'entrenar' && b) return viewEntrenar(b);
  if (a === 'datos') return viewMisDatos();
  if (a === 'chat') return Chat.viewChatAlumno();
  return viewAlumnoHome();
}
const lunesDe = iso => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
const ESTADO = { pendiente: ['Pendiente', 'gold'], hecha: ['Hecha', 'ok'], 'no hecha': ['No hecha', 'bad'] };
const pill = e => { const [t, c] = ESTADO[e] || ESTADO.pendiente; return `<span class="pill ${c}">${t}</span>`; };
// Botón o instrucciones para instalar la app; se actualiza si el navegador avisa después.
const slotInstalar = () => {
  Ins.conectarBotones(C.view);
  const quitar = Ins.alCambiar(() => { const s = C.$('#ins-slot'); if (!s) return quitar(); s.innerHTML = Ins.bloqueInstalar(); Ins.conectarBotones(s); });
};
const salir = () => { const b = C.$('#al-salir'); if (b) b.onclick = ev => C.busy(ev.target, () => C.store.signOut()); };

// Wellness: cinco preguntas del 1 al 5, siempre 5 = lo mejor (ej.: sin dolor = 5).
// "i" es el ícono de la pregunta y "c" las caritas de cada valor, del 1 al 5.
// Todas las preguntas con la misma escala: Muy mal, Mal, Bien, Muy bien, Excelente (5 = lo mejor).
const ESCALA = ['Muy mal', 'Mal', 'Bien', 'Muy bien', 'Excelente'], CARAS = ['😫', '😕', '🙂', '😄', '🤩'];
export const WELLNESS = [
  // "estres" guarda desde el 15-12-2026 el ánimo (mismo sentido: 5 = lo mejor); se deja la clave para no perder lo cargado.
  { k: 'sueno', i: '😴', q: '¿Cómo dormiste?', o: ESCALA, c: CARAS },
  { k: 'energia', i: '⚡', q: '¿Cómo te sentís de energía?', o: ESCALA, c: CARAS },
  { k: 'cansancio', i: '🔄', q: '¿Cómo te recuperaste del último entrenamiento?', o: ESCALA, c: CARAS },
  { k: 'dolor', i: '💪', q: '¿Cómo están tus músculos?', o: ESCALA, c: CARAS },
  { k: 'estres', i: '😊', q: '¿Cómo está tu ánimo?', o: ESCALA, c: CARAS }
];
// Carita del total (5 a 25) para el resumen.
export const caraTotal = t => t >= 21 ? '🤩' : t >= 17 ? '🙂' : t >= 13 ? '😐' : t >= 9 ? '😕' : '😫';
// Los wellness guardados antes del 14-12-2026 (sin "escala: 5") tenían cansancio, dolor y estrés al revés (5 = lo peor).
const VIEJAS_INVERTIDAS = ['cansancio', 'dolor', 'estres'];
// Valor de una respuesta en la escala de hoy: 1 = lo peor, 5 = lo mejor.
export const valorWellness = (w, p) => { const v = Number(w?.[p.k]) || 0; return v && w?.escala !== 5 && VIEJAS_INVERTIDAS.includes(p.k) ? 6 - v : v; };
// Puntaje de bienestar de 5 a 25: más alto es mejor.
export const puntajeWellness = w => WELLNESS.reduce((t, p) => t + valorWellness(w, p), 0);

async function cargar(user) {
  const [asig, well, ficha] = await Promise.all([C.store.listAsignaciones(user.alumnoId), C.store.listWellness(user.alumnoId).catch(() => []),
    C.store.getAlumno(user.alumnoId).catch(() => null)]);
  return { asig, well, ficha };
}
function errorCarga(cab) {
  C.view.innerHTML = cab + `<div class="empty"><p>No pudimos traer tus rutinas. Si tu entrenador te quitó el acceso, pedile una invitación nueva.</p></div>
    <button class="btn block" type="button" id="al-salir">Cerrar sesión</button>`;
  salir();
}
// Video en una ventana; el alumno le da play.
function abrirVideo(e) {
  const cerrar = () => { C.view.querySelector('.hoja.vidh')?.remove(); C.view.querySelector('.velo.vidv')?.remove(); };
  cerrar();
  C.view.insertAdjacentHTML('beforeend', `<div class="velo vidv"></div><div class="hoja vidh" role="dialog" aria-modal="true" aria-labelledby="av-t">
    <div class="hojatop"><h2 id="av-t">${C.esc(e.nombre)}</h2><button type="button" class="btn small" data-cvid>Cerrar</button></div>
    ${Bib.videoHtml(e.video, e.nombre)}<p class="hint">${C.esc(Bib.prescripcion(e))}</p></div>`);
  C.view.querySelectorAll('.vidv, [data-cvid]').forEach(x => x.onclick = cerrar);
  C.view.querySelector('.vidh button').focus();
}
const miniatura = (e, ref) => e.video
  ? `<button type="button" class="dthumb" data-vid="${ref}" aria-label="Ver video de ${C.esc(e.nombre)}">${Bib.thumb(e)}<span class="play" aria-hidden="true">▶</span></button>` : Bib.thumb(e);

/* ---------- Inicio del alumno ---------- */
export async function viewAlumnoHome() {
  const user = C.getUser();
  C.nav.hidden = true; C.view.className = 'view';
  let cab = C.head('Hola', cap(fechaLarga(C.hoyISO()))); // el nombre se completa al llegar la ficha
  C.view.innerHTML = cab + `<p class="hint">Cargando…</p>`;
  const sinEnviar = await Resp.enviar(C.store, user.alumnoId); // lo que quedó sin mandar por falta de señal
  let datos; try { datos = await cargar(user); } catch (e) { console.error(e); return errorCarga(cab); }
  const { asig, well, ficha } = datos, hoy = C.hoyISO(), lunes = lunesDe(hoy);
  cab = C.head(`Hola, ${nombreSaludo(ficha || { nombre: user.name })}`, cap(fechaLarga(hoy)));
  const wHoy = well.find(w => w.fecha === hoy), entrenaHoy = asig.some(x => x.fecha === hoy);
  const todas = [];
  const ejHtml = (e, bi, ref, cod) => `<li class="aej" style="--bc:${COLB[bi % COLB.length]}">${miniatura(e, ref)}
      <span class="grow"><span class="en">${cod}${C.esc(e.nombre)}</span><span class="ep">${C.esc(Bib.prescripcion(e))}</span>${e.comentario ? `<span class="acom">${C.esc(e.comentario)}</span>` : ''}</span></li>`;
  const boton = x => x.estado === 'hecha' ? `<a class="btn block" href="#/entrenar/${encodeURIComponent(x.id)}">Ver lo que hice</a>`
    : `<a class="btn primary block" href="#/${!wHoy ? 'wellness' : 'entrenar'}/${encodeURIComponent(x.id)}">${seriesHechas(x.registro) && x.estado !== 'no hecha' ? 'Seguir la rutina' : recuperable(x, hoy) ? 'Hacerla hoy' : 'Comenzar rutina'}</a>`;
  const sesHtml = x => {
    const xi = todas.push(x) - 1, n = (x.rutina?.bloques || []).reduce((t, b) => t + (b.ejercicios || []).length, 0);
    return `<article class="panel asesion">
      <div class="astop"><h2>${C.esc(diaDe(x, asig))}</h2>${pill(x.estado)}</div>
      ${x.reporte?.rpe ? `<p class="hint">Hiciste ${x.reporte.duracion} min · esfuerzo ${x.reporte.rpe}/10</p>` : ''}
      <details class="aejs"><summary>${n} ${n === 1 ? 'ejercicio' : 'ejercicios'} · ver la lista</summary>
      ${(x.rutina?.bloques || []).map((b, bi) => `<section class="abloque" style="--bc:${COLB[bi % COLB.length]}"><h3>${C.esc(b.nombre || `Bloque ${bi + 1}`)}</h3>
        <ol>${(b.ejercicios || []).map((e, ei, l) => vanJuntos(l, ei, 'li', Bib.letrasDe(x.rutina.bloques)[bi]) + ejHtml(e, bi, `${xi}|${bi}|${ei}`, Bib.codigoHtml(x.rutina.bloques, bi, ei))).join('')}</ol></section>`).join('') || '<p class="hint">Todavía no tiene ejercicios.</p>'}</details>
      ${boton(x)}
      ${x.estado === 'pendiente' ? `<button type="button" class="linkbtn" data-nopude="${C.esc(x.id)}">No pude entrenar</button>` : ''}
    </article>`;
  };
  // La sesión de hoy es la protagonista: tarjeta de acero con el avance, los números y el botón.
  const heroe = x => {
    const xi = todas.push(x) - 1, bls = x.rutina?.bloques || [], ejs = bls.flatMap((b, bi) => (b.ejercicios || []).map((e, ei) => ({ e, bi, ei }))), tot = seriesTotal(x), hh = seriesHechas(x.registro);
    const hecha = x.estado === 'hecha', no = x.estado === 'no hecha', enCurso = !hecha && !no && hh > 0, r = x.reporte || {}, dato = (n, t) => `<div><b>${n}</b><span>${t}</span></div>`;
    const conVideo = ejs.filter(j => j.e.video).slice(0, 5);
    return `<article class="acero heroe asesion">
      <div class="hetop"><div class="grow"><p class="heest ${hecha ? 'ok' : no ? 'bad' : ''}">${hecha ? `${ico('hecho')} Terminada` : no ? 'No pudiste entrenar' : enCurso ? 'En curso' : 'Tu rutina de hoy'}</p><h2>${C.esc(diaDe(x, asig))}</h2></div>
        ${enCurso || hecha ? anillo(tot ? hh / tot : 0, `${hh}/${tot}`, 'series', `${hh} de ${tot} series hechas`) : ''}</div>
      <div class="hedatos">${hecha ? dato(C.esc(r.duracion || '—'), 'minutos') + dato(r.rpe ? `${C.esc(r.rpe)}<i>/10</i>` : '—', 'esfuerzo') + dato(hh, 'series') : dato(ejs.length, ejs.length === 1 ? 'ejercicio' : 'ejercicios') + dato(tot, 'series') + dato(Bib.resumenRutina(x.rutina || { bloques: [] }).minutos, 'min aprox.')}</div>
      ${conVideo.length ? `<div class="hevid">${conVideo.map(j => miniatura(j.e, `${xi}|${j.bi}|${j.ei}`)).join('')}</div>` : ''}
      ${boton(x)}
      <details class="aejs"><summary>Ver los ejercicios</summary>
      ${bls.map((b, bi) => `<section class="abloque" style="--bc:${COLB[bi % COLB.length]}"><h3>${C.esc(b.nombre || `Bloque ${bi + 1}`)}</h3><ol>${(b.ejercicios || []).map((e, ei, l) => vanJuntos(l, ei, 'li', Bib.letrasDe(bls)[bi]) + ejHtml(e, bi, `${xi}|${bi}|${ei}`, Bib.codigoHtml(bls, bi, ei))).join('')}</ol></section>`).join('') || '<p class="hint">Todavía no tiene ejercicios.</p>'}</details>
      ${x.estado === 'pendiente' ? `<button type="button" class="linkbtn" data-nopude="${C.esc(x.id)}">No pude entrenar</button>` : ''}
    </article>`;
  };
  // La semana en una tira: qué días entrena y cómo le fue.
  const tira = `<ol class="tira" aria-label="Tu semana">${Array.from({ length: 7 }, (_, k) => addDays(lunes, k)).map(f => {
    const l = asig.filter(x => x.fecha === f), d = parseISO(f), k = !l.length ? '' : l.every(x => x.estado === 'hecha') ? 'ok' : l.some(x => x.estado === 'no hecha') ? 'bad' : f < hoy ? 'miss' : 'gold';
    const t = { '': 'sin rutina', ok: 'hecha', bad: 'no pudiste', miss: 'sin marcar', gold: 'con rutina' }[k];
    return `<li class="${k}${f === hoy ? ' hoy' : ''}"><span aria-hidden="true">${DIAS[d.getDay()][0].toUpperCase()}</span><b aria-hidden="true">${k === 'ok' ? ico('hecho') : d.getDate()}</b><span class="sr">${DIAS[d.getDay()]} ${d.getDate()}: ${t}</span></li>`; }).join('')}</ol>`;
  const semana = (ini, titulo, sinHoy) => {
    const dias = Array.from({ length: 7 }, (_, k) => addDays(ini, k)).filter(f => !(sinHoy && f === hoy));
    const conSes = dias.map(f => [f, asig.filter(x => x.fecha === f && !recuperable(x, hoy))]).filter(([, l]) => l.length);
    return `<h2 class="sec">${titulo}</h2>${conSes.length ? conSes.map(([f, l]) => `<details class="panel aprox"${f < hoy && l.some(x => x.estado === 'pendiente') ? ' open' : ''}>
        <summary><b>${C.esc(cap(fechaLarga(f)))}</b><span class="sub">${l.map(x => (ESTADO[x.estado] || ESTADO.pendiente)[0]).join(' / ')}</span></summary>
        ${l.map(sesHtml).join('')}</details>`).join('') : '<p class="hint">Sin rutinas.</p>'}`;
  };
  // Las que no hizo esta semana o la anterior: quedan una semana más para hacerlas cuando pueda.
  const paraRecuperar = asig.filter(x => recuperable(x, hoy));
  const recuperar = paraRecuperar.length ? `<h2 class="sec">Para recuperar</h2>
    <p class="hint">Rutinas que te quedaron sin hacer. Elegí cuál querés hacer hoy.</p>
    ${paraRecuperar.map(x => `<details class="panel aprox recu"><summary><b>${C.esc(diaDe(x, asig))}</b>
      <span class="sub">Podés hacerla hasta el ${C.esc(fechaCortita(venceRecuperar(x)))}</span></summary>${sesHtml(x)}</details>`).join('')}` : '';
  C.view.innerHTML = cab + C.demoNotice() + `
    ${sinEnviar ? '<div class="panel awell" id="al-pend"><p><b>Hay un entrenamiento sin enviar.</b> Está guardado en este celular y se manda solo cuando vuelva la señal.</p></div>' : ''}
    ${ficha && faltanDatos(ficha) ? `<div class="panel awell"><p><b>Completá tus datos.</b> Tu entrenador necesita tu edad, estatura, peso, teléfono y objetivo para armarte las rutinas.</p><a class="btn primary block" href="#/datos">Completar mis datos</a></div>` : ''}
    ${tira}
    ${asig.filter(x => x.fecha === hoy).map(heroe).join('') || `<div class="panel descanso">${ico('luna')}<p><b>Hoy no tenés rutina.</b> ¡A descansar!</p></div>`}
    ${entrenaHoy ? (wHoy ? `<div class="panel awell ok"><p><b>Wellness de hoy ✓</b> Bienestar ${puntajeWellness(wHoy)}/25</p><a class="linkbtn" href="#/wellness">Cambiar</a></div>`
      : `<div class="panel awell"><p><b>Hoy entrenás.</b> Antes de empezar, contá cómo llegás: son 5 preguntas.</p><a class="btn primary block" href="#/wellness">Completar wellness</a></div>`) : ''}
    <div id="av-slot">${Chat.avisosInicio()}</div>
    <a class="panel achat" href="#/chat"><span class="achi">${ico('chat')}</span><span class="grow"><b>Escribile a tu entrenador</b><span class="sub">¿Te duele algo o no entendés algo de la rutina?</span></span><b class="chb" id="al-chb" hidden></b></a>
    ${recuperar}
    ${semana(lunes, 'Esta semana', true)}
    ${semana(addDays(lunes, 7), 'La semana que viene')}
    <p class="hint">Tocá la miniatura de un ejercicio para ver el video.</p>
    <div id="ins-slot">${Ins.bloqueInstalar()}</div>
    <a class="btn block" href="#/datos">Mis datos</a>
    <button class="btn ghost block" type="button" id="al-salir">Cerrar sesión</button>`;
  salir();
  slotInstalar();
  Chat.conectarAvisosInicio(C.$('#av-slot'));
  // Aviso de mensajes nuevos del entrenador (se deja de escuchar al salir de esta pantalla).
  let parar = null; parar = C.store.chatResumen?.(user.alumnoId, c => { const b = C.$('#al-chb'); if (!b) { parar && parar(); return; } const n = c?.sinAl || 0; b.hidden = !n; b.textContent = n; });
  C.view.onclick = ev => {
    if (!C.view.querySelector('#al-salir')) { C.view.onclick = null; return; }
    const v = ev.target.closest('[data-vid]');
    if (v) { const [xi, bi, ei] = v.dataset.vid.split('|').map(Number), e = todas[xi]?.rutina?.bloques?.[bi]?.ejercicios?.[ei]; if (e) abrirVideo(e); return; }
    const np = ev.target.closest('[data-nopude]'); if (np) noPude(asig.find(x => x.id === np.dataset.nopude));
  };
}
function noPude(x) {
  if (!x) return;
  const user = C.getUser();
  C.view.insertAdjacentHTML('beforeend', `<div class="velo npv"></div><form class="hoja nph" role="dialog" aria-modal="true" aria-labelledby="np-t" novalidate>
    <div class="hojatop"><h2 id="np-t">No pude entrenar</h2><button type="button" class="btn small" data-cnp>Cerrar</button></div>
    <p class="hint">${C.esc(cap(fechaLarga(x.fecha)))}</p>
    <div class="field"><label for="np-c">¿Qué pasó? (opcional)</label><textarea id="np-c" class="short" placeholder="Así tu entrenador lo sabe"></textarea></div>
    <button class="btn primary block" type="submit">Avisar a mi entrenador</button></form>`);
  const cerrar = () => { C.view.querySelector('.nph')?.remove(); C.view.querySelector('.npv')?.remove(); };
  C.view.querySelectorAll('.npv, [data-cnp]').forEach(b => b.onclick = cerrar);
  const f = C.view.querySelector('.nph'); f.querySelector('textarea').focus();
  f.onsubmit = ev => { ev.preventDefault(); C.busy(f.querySelector('[type=submit]'), async () => {
    await C.store.updateAsignacion(user.alumnoId, { id: x.id, estado: 'no hecha', reporte: { comentario: C.$('#np-c').value.trim(), fecha: C.hoyISO() } });
    C.toast('Listo, le avisamos a tu entrenador'); viewAlumnoHome();
  }); };
}

/* ---------- Wellness del día ---------- */
async function viewWellness(siguiente) {
  const user = C.getUser(), hoy = C.hoyISO();
  C.nav.hidden = true; C.view.className = 'view';
  const volver = `<a class="back" href="#/">‹ Mis rutinas</a>`;
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const prev = (await C.store.listWellness(user.alumnoId).catch(() => [])).find(w => w.fecha === hoy) || {};
  const w = { ...prev };
  // Pasa una respuesta vieja a la escala nueva para mostrarla bien marcada.
  if (prev.fecha && prev.escala !== 5) WELLNESS.forEach(p => { if (w[p.k]) w[p.k] = valorWellness(prev, p); });
  // Una pregunta por pantalla: se toca la carita y pasa sola a la siguiente. Al final, un resumen para revisar.
  let paso = WELLNESS.every(p => w[p.k]) ? WELLNESS.length : 0;
  const N = WELLNESS.length;
  function puntos() {
    return `<div class="wprog" aria-hidden="true">${WELLNESS.map((p, i) => `<button type="button" class="wdot${i === paso ? ' cur' : ''}${w[p.k] ? ` v${w[p.k]}` : ''}" data-ir="${i}" tabindex="-1">${w[p.k] ? p.c[w[p.k] - 1] : p.i}</button>`).join('')}</div>`;
  }
  function render() {
    if (paso < N) {
      const p = WELLNESS[paso];
      C.view.innerHTML = volver + C.head('¿Cómo llegás hoy?', 'Wellness') + `
        ${puntos()}
        <p class="wpaso">Pregunta ${paso + 1} de ${N}</p>
        <fieldset class="wcard" id="f-well"><legend><span class="wbig" aria-hidden="true">${p.i}</span>${C.esc(p.q)}</legend>
          <div class="wlist" role="radiogroup">${[5, 4, 3, 2, 1].map(n => `<label class="wbtn v${n}"><input type="radio" name="w-${p.k}" value="${n}" ${Number(w[p.k]) === n ? 'checked' : ''}><span><i aria-hidden="true">${p.c[n - 1]}</i><b>${C.esc(p.o[n - 1])}</b></span></label>`).join('')}</div>
        </fieldset>
        <div class="rowbtns wnav">${paso ? '<button class="btn ghost" type="button" id="w-ant">‹ Anterior</button>' : ''}${w[p.k] ? '<button class="btn" type="button" id="w-sig">Siguiente ›</button>' : ''}</div>`;
      let yendo = false;
      C.$('#f-well').onchange = ev => {
        const t = ev.target; if (!t.name?.startsWith('w-') || yendo) return;
        w[p.k] = Number(t.value); yendo = true;
        C.view.querySelectorAll('.wbtn').forEach(l => l.classList.toggle('elegida', l.contains(t)));
        setTimeout(() => { paso = Math.min(N, paso + 1); render(); scrollTo(0, 0); }, 380);
      };
    } else {
      const tot = puntajeWellness({ ...w, escala: 5 });
      C.view.innerHTML = volver + C.head('¿Cómo llegás hoy?', 'Wellness') + `
        ${puntos()}
        <div class="panel wtot"><span class="wbig" aria-hidden="true">${caraTotal(tot)}</span><div><b>${tot}/25</b><span class="hint">Tu bienestar de hoy</span></div></div>
        <p class="hint">Revisá tus respuestas. Si querés cambiar una, tocala.</p>
        <ul class="wres">${WELLNESS.map((p, i) => `<li><button type="button" class="wresb v${w[p.k]}" data-ir="${i}"><i aria-hidden="true">${p.c[w[p.k] - 1]}</i><span class="grow"><small>${C.esc(p.q)}</small><b>${C.esc(p.o[w[p.k] - 1])}</b></span><span class="chev" aria-hidden="true">›</span></button></li>`).join('')}</ul>
        <form class="form" id="f-well" novalidate>
          <div class="field"><label for="w-com">¿Algo para contarle a tu entrenador? (opcional)</label><textarea id="w-com" class="short" placeholder="Ej: me duele un poco la rodilla derecha">${C.esc(w.comentario || '')}</textarea></div>
          <button class="btn primary block" type="submit">${siguiente ? 'Guardar y comenzar la rutina' : 'Guardar ✓'}</button>
        </form>`;
      const f = C.$('#f-well');
      C.$('#w-com').oninput = e => { w.comentario = e.target.value; };
      f.onsubmit = ev => {
        ev.preventDefault();
        w.comentario = C.$('#w-com').value.trim();
        C.busy(f.querySelector('[type=submit]'), async () => {
          await C.store.saveWellness(user.alumnoId, { fecha: hoy, ...Object.fromEntries(WELLNESS.map(p => [p.k, w[p.k]])), comentario: w.comentario, escala: 5, puntaje: puntajeWellness({ ...w, escala: 5 }) });
          C.toast('Wellness guardado');
          location.hash = siguiente ? `#/entrenar/${encodeURIComponent(siguiente)}` : '#/';
        });
      };
    }
    C.view.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { const i = Number(b.dataset.ir); if (i > paso && WELLNESS.slice(0, i).some(p => !w[p.k])) return; paso = i; render(); });
    const ant = C.$('#w-ant'); if (ant) ant.onclick = () => { paso--; render(); };
    const sig = C.$('#w-sig'); if (sig) sig.onclick = () => { paso++; render(); };
  }
  render();
}

// Mientras entrena, el celular no apaga la pantalla. Se suelta al salir (cuando "ancla" deja de estar en la página).
function pantallaPrendida(ancla) {
  if (!navigator.wakeLock) return;
  let lock = null;
  const pedir = async () => {
    if (!ancla.isConnected) return soltar();
    if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
    try { lock = await navigator.wakeLock.request('screen'); if (!ancla.isConnected) soltar(); } catch (e) { /* batería baja o sin permiso */ }
  };
  const mira = new MutationObserver(() => { if (!ancla.isConnected) soltar(); });
  const soltar = () => { mira.disconnect(); document.removeEventListener('visibilitychange', pedir); lock?.release().catch(() => {}); lock = null; };
  mira.observe(C.view, { childList: true }); document.addEventListener('visibilitychange', pedir); pedir();
}

/* ---------- Modo entrenamiento: ejercicios con sus series para ir cargando los pesos ---------- */
async function viewEntrenar(asigId) {
  const user = C.getUser();
  C.nav.hidden = true; C.view.className = 'view';
  const volver = `<a class="back" href="#/">‹ Mis rutinas</a>`;
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  let asig;
  try { asig = await C.store.listAsignaciones(user.alumnoId); } catch (e) { console.error(e); return errorCarga(volver); }
  const x = asig.find(y => y.id === asigId);
  if (!x) { C.view.innerHTML = volver + `<div class="empty"><p>No encontramos esa rutina.</p></div>`; return; }
  // Si quedó algo sin mandar de esta sesión, se suma a lo que vino de la nube.
  const pend = Resp.leer(user.alumnoId, asigId)?.datos;
  if (pend) { const { registro, ...resto } = pend; Object.assign(x, resto); x.registro = { ...(x.registro || {}), ...(registro || {}) }; }
  const soloVer = x.estado === 'hecha';
  const reg = JSON.parse(JSON.stringify(x.registro || {}));
  let inicio = x.inicio || '';
  // Si la había abierto otro día sin terminarla, el tiempo empieza de nuevo hoy.
  if (!soloVer && (!inicio || (diaLocal(inicio) !== C.hoyISO() && Date.now() - new Date(inicio).getTime() > 6 * 36e5))) { inicio = new Date().toISOString(); C.store.updateAsignacion(user.alumnoId, { id: x.id, inicio }).catch(e => console.error(e)); }
  const bloques = x.rutina?.bloques || [];
  const total = () => bloques.reduce((t, b, bi) => t + (b.ejercicios || []).reduce((u, e, ei) => u + filasDe(e).length, 0), 0);
  const hechas = () => Object.values(reg).reduce((t, l) => t + (Array.isArray(l) ? l.filter(s => s?.ok).length : 0), 0);

  const autos = new Map(); // kilos que se completaron solos
  let guardarT = null, pausaT = null;
  const estadoG = t => { const g = C.$('#en-g'); if (g) g.textContent = t; };
  // Se manda solo lo que cambió el alumno ("sucio"), así no pisa lo que el entrenador carga a la vez desde Zapping.
  // Queda anotado en el celular hasta que la nube confirma.
  let sucio = pend?.registro || {}, vez = 0;
  const copia = o => JSON.parse(JSON.stringify(o));
  const mandar = async (extra = {}) => {
    clearTimeout(guardarT); const n = ++vez, datos = { ...(Object.keys(sucio).length ? { registro: copia(sucio) } : {}), ...extra };
    if (!Object.keys(datos).length) return;
    Resp.anotar(user.alumnoId, x.id, datos);
    await C.store.updateAsignacion(user.alumnoId, { id: x.id, ...datos });
    if (n === vez) { sucio = {}; Resp.borrar(user.alumnoId, x.id); }
  };
  const guardar = k => {
    sucio[k] = reg[k]; vez++; clearTimeout(guardarT); estadoG('Guardando…');
    Resp.anotar(user.alumnoId, x.id, { registro: copia(sucio) });
    guardarT = setTimeout(async () => {
      const envio = mandar(), n = vez;
      try {
        if (!await Resp.conEspera(envio, 6000)) { if (n === vez) estadoG('Sin señal: guardado en el celular'); await envio; }
        if (n === vez) estadoG('Guardado ✓');
      } catch (e) { console.error(e); estadoG('No se pudo enviar: guardado en el celular'); }
    }, 700);
  };
  if (pend && !soloVer) mandar().catch(e => console.error(e));
  const progreso = () => { const p = C.$('#en-p'), n = total(), h = hechas(); if (p) { p.querySelector('b').textContent = `${h}/${n} series`; p.querySelector('i').style.width = `${n ? h / n * 100 : 0}%`; } };

  // Mensajes al entrenador sobre un ejercicio: quedan en registro._msj (por ejercicio) y salen también por el chat, que le avisa.
  const msjHtml = (k, bi, ei, abierto = false) => {
    const l = reg._msj?.[k] || [], id = `${bi}|${ei}`;
    return `${l.map(m => `<p class="enmsj">${ico('chat')} ${C.esc(m.t)}</p>`).join('')}
      ${abierto ? `<label class="sr" for="mj-${bi}-${ei}">Mensaje sobre este ejercicio</label><textarea id="mj-${bi}-${ei}" class="short" maxlength="600" placeholder="Ej: me molestó la rodilla al bajar, ¿está bien la técnica?"></textarea>
        <div class="rowbtns"><button type="button" class="btn small primary" data-menv="${id}">Enviar</button><button type="button" class="btn small ghost" data-mcan="${id}">Cancelar</button></div>`
      : `<button type="button" class="linkbtn enmsjb" data-mabr="${id}">${l.length ? ico('chat') + ' Agregar otro mensaje' : ico('chat') + ' Dejar un mensaje sobre este ejercicio'}</button>`}`;
  };
  const dibujarMsj = (bi, ei, abierto) => { const c = C.view.querySelector(`[data-msj="${bi}|${ei}"]`); if (!c) return; c.innerHTML = msjHtml(clave(bloques[bi].ejercicios[ei], bi, ei), bi, ei, abierto); if (abierto) c.querySelector('textarea').focus(); };
  const enviarMsj = async (bi, ei) => {
    const e = bloques[bi].ejercicios[ei], k = clave(e, bi, ei), t = C.$(`#mj-${bi}-${ei}`).value.trim(); if (!t) return;
    const previos = reg._msj?.[k] || [];
    reg._msj = { ...(reg._msj || {}), [k]: [...previos, { t, ts: new Date().toISOString() }] };
    sucio._msj = reg._msj;
    try { await mandar(); estadoG('Guardado ✓'); }
    catch (er) { reg._msj[k] = previos; delete sucio._msj; if (Object.keys(sucio).length) guardar(Object.keys(sucio)[0]); else Resp.borrar(user.alumnoId, x.id); throw er; }
    const d = parseISO(x.fecha);
    try { await C.store.chatEnviar(user.alumnoId, 'alumno', `📌 ${e.nombre} (${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}): ${t}`); C.toast('Mensaje enviado a tu entrenador'); }
    catch (er) { console.error(er); C.toast('Quedó guardado en la rutina: tu entrenador lo ve ahí'); }
    dibujarMsj(bi, ei, false);
  };

  // La rutina es una lista compacta: cada ejercicio es un renglón y solo está abierto el que toca hacer.
  // Los ejercicios unidos (superserie, circuito) se abren y se cierran juntos.
  const grupos = []; // [[bi, ei], ...] por grupo
  bloques.forEach((b, bi) => (b.ejercicios || []).forEach((e, ei) => { if (ei && e.junto) grupos[grupos.length - 1].push([bi, ei]); else grupos.push([[bi, ei]]); }));
  const grupoDe = (bi, ei) => grupos.findIndex(g => g.some(([a, c]) => a === bi && c === ei));
  const listo = (bi, ei) => { const e = bloques[bi].ejercicios[ei], r = reg[clave(e, bi, ei)] || []; return filasDe(e).every((_, i) => r[i]?.ok); };
  const grupoListo = g => grupos[g].every(([bi, ei]) => listo(bi, ei));
  const avance = (e, bi, ei) => {
    const l = (reg[clave(e, bi, ei)] || []).filter(r => r?.ok), n = filasDe(e).length;
    return l.length ? `${l.length >= n ? '✓' : `${l.length}/${n} ·`} ${seriesTxt(l) || (l.length === 1 ? '1 serie' : `${l.length} series`)}` : '';
  };
  const artDe = (bi, ei) => C.view.querySelector(`[data-ej="${bi}|${ei}"]`);
  const abrir = (g, si) => grupos[g].forEach(([bi, ei]) => { const a = artDe(bi, ei); if (!a) return; a.classList.toggle('abierto', si); a.querySelector('.encu').hidden = !si; a.querySelector('[data-abr]').setAttribute('aria-expanded', si); });
  const pintarAvance = (bi, ei) => { const a = artDe(bi, ei), p = a?.querySelector('.enav'); if (!p) return; const t = avance(bloques[bi].ejercicios[ei], bi, ei); p.textContent = t; p.hidden = !t; a.classList.toggle('listo', listo(bi, ei)); };
  // Al completar un ejercicio se cierra y se abre el siguiente que falta.
  let sigueT = null;
  const seguir = g => {
    clearTimeout(sigueT);
    sigueT = setTimeout(() => {
      if (!grupoListo(g) || !artDe(...grupos[g][0])) return;
      let n = grupos.findIndex((_, i) => i > g && !grupoListo(i)); if (n < 0) n = grupos.findIndex((_, i) => !grupoListo(i));
      abrir(g, false); if (n >= 0) abrir(n, true);
      (n >= 0 ? artDe(...grupos[n][0]) : C.$('#en-fin'))?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 700);
  };
  const primero = soloVer ? -1 : grupos.findIndex((_, i) => !grupoListo(i));

  // Lo que hizo antes de este ejercicio: la última vez y lo de la semana anterior a la de este entrenamiento.
  const semRef = lunesDe(soloVer ? fechaReal(x) : C.hoyISO());
  const previas = e => { const l = vecesAntes(asig, x, e); return { uv: l[0] || null, pasada: l.find(v => lunesDe(v.fecha) === addDays(semRef, -7)) || null }; };
  const previoHtml = ({ uv, pasada }) => [
    pasada && `<span><b>La semana pasada</b> (${C.esc(fechaCortita(pasada.fecha))}): ${C.esc(seriesTxt(pasada.series))}</span>`,
    uv && uv !== pasada && `<span><b>La última vez</b> (${C.esc(fechaCortita(uv.fecha))}): ${C.esc(seriesTxt(uv.series))}</span>`
  ].filter(Boolean).join('');
  // Ventana con los kilos de ese ejercicio, semana por semana. Suma lo que va cargando ahora.
  const historial = (bi, ei) => {
    const e = bloques[bi].ejercicios[ei], hoy = C.hoyISO();
    const todas = asig.map(y => y.id !== x.id || soloVer ? y : { ...y, registro: reg, estado: 'hecha', fin: '~', reporte: { fecha: hoy } });
    const sem = new Map(); vecesDe(todas, e).forEach(v => { const l = lunesDe(v.fecha); sem.set(l, [...(sem.get(l) || []), v]); });
    const filas = [...sem].map(([l, veces]) => ({ l, veces, kg: Math.max(...veces.map(v => maxKg(v.series))) })), mejor = Math.max(0, ...filas.map(f => f.kg));
    const titulo = l => l === lunesDe(hoy) ? 'Esta semana' : l === addDays(lunesDe(hoy), -7) ? 'La semana pasada' : `Semana del ${parseISO(l).getDate()}/${parseISO(l).getMonth() + 1}${l.slice(0, 4) === hoy.slice(0, 4) ? '' : `/${l.slice(0, 4)}`}`;
    const dif = (f, i) => { const a = filas.slice(i + 1).find(z => z.kg); if (!f.kg || !a) return ''; const d = f.kg - a.kg; return `<span class="hkd ${d > 0 ? 'sube' : ''}">${d ? `${d > 0 ? '+' : '−'}${kgTxt(Math.abs(d))} kg` : 'igual'}</span>`; };
    C.view.insertAdjacentHTML('beforeend', `<div class="velo hisv"></div><div class="hoja hish" role="dialog" aria-modal="true" aria-labelledby="hk-t">
      <div class="hojatop"><h2 id="hk-t">${C.esc(e.nombre)}</h2><button type="button" class="btn small" data-chis>Cerrar</button></div>
      ${filas.length ? `<p class="hint">${mejor ? `Tu peso más alto: <b>${kgTxt(mejor)} kg</b>. ` : ''}De cada semana se muestra el peso más alto y todas las series.</p>
      <ol class="hkg">${filas.map((f, i) => `<li><div class="hktop"><b>${titulo(f.l)}</b>${dif(f, i)}<span class="hkn">${f.kg ? `${kgTxt(f.kg)} kg` : 'Sin peso'}</span></div>
        ${f.kg ? `<span class="hkb" aria-hidden="true"><i style="width:${Math.round(f.kg / mejor * 100)}%"></i></span>` : ''}
        ${f.veces.map(v => `<p>${C.esc(cap(fechaCortita(v.fecha)))}: ${C.esc(seriesTxt(v.series))}</p>`).join('')}</li>`).join('')}</ol>`
      : '<p>Todavía no hay kilos cargados en este ejercicio. Cuando marques tus series con ✓, van a aparecer acá.</p>'}</div>`);
    const cerrar = () => { C.view.querySelector('.hish')?.remove(); C.view.querySelector('.hisv')?.remove(); C.view.querySelector(`[data-his="${bi}|${ei}"]`)?.focus(); };
    C.view.querySelectorAll('.hisv, [data-chis]').forEach(b => b.onclick = cerrar);
    C.view.querySelector('[data-chis]').focus();
  };

  const ejHtml = (e, bi, ei) => {
    const k = clave(e, bi, ei), f = filasDe(e), r = reg[k] || [], { uv, pasada } = previas(e), ref = pasada || uv;
    const g = grupoDe(bi, ei), ab = g === primero, av = avance(e, bi, ei);
    return `<article class="panel enej${ab ? ' abierto' : ''}${listo(bi, ei) ? ' listo' : ''}${ei && e.junto ? ' unido' : ''}" data-ej="${bi}|${ei}" style="--bc:${COLB[bi % COLB.length]}">
      <div class="enhead">${miniatura(e, `${bi}|${ei}`)}<h3><button type="button" class="enabr" data-abr="${g}" aria-expanded="${ab}" aria-controls="ec-${bi}-${ei}">
        <span class="grow"><span class="ennom">${Bib.codigoHtml(bloques, bi, ei)}${C.esc(e.nombre)}</span><span class="ep">${C.esc(Bib.prescripcion(e))}</span>${ref && maxKg(ref.series) ? `<span class="enant">${pasada ? 'Semana pasada' : 'La última vez'}: ${kgTxt(maxKg(ref.series))} kg</span>` : ''}<span class="enav" ${av ? '' : 'hidden'}>${C.esc(av)}</span></span><span class="chev" aria-hidden="true">›</span></button></h3></div>
      <div class="encu" id="ec-${bi}-${ei}" ${ab ? '' : 'hidden'}>
      ${e.comentario ? `<p class="acom">${C.esc(e.comentario)}</p>` : ''}
      <div class="ultvez conhis"><div>${previoHtml({ uv, pasada }) || '<span>Es la primera vez que cargás este ejercicio.</span>'}</div>
        <button type="button" class="btn small" data-his="${bi}|${ei}" aria-label="Historial de kilos de ${C.esc(e.nombre)}">Historial</button></div>
      <table class="entab"><thead><tr><th>Serie</th><th>Indicado</th><th>Kg</th><th>Reps</th><th><span class="sr">Hecha</span></th></tr></thead>
        <tbody>${f.map((s, i) => { const v = r[i] || {}; return `<tr class="${v.ok ? 'ok' : ''}">
          <td>${i + 1}</td><td class="ind">${C.esc([s.reps, s.carga].filter(Boolean).join(' · ') || '—')}</td>
          <td><input data-k="${C.esc(k)}" data-i="${i}" data-c="kg" inputmode="decimal" value="${C.esc(v.kg ?? '')}" placeholder="${kilos(s.carga) || ''}" aria-label="Kilos de la serie ${i + 1}" ${soloVer ? 'readonly' : ''}></td>
          <td><input data-k="${C.esc(k)}" data-i="${i}" data-c="reps" inputmode="numeric" value="${C.esc(v.reps ?? '')}" placeholder="${C.esc(numero(s.reps))}" aria-label="Repeticiones de la serie ${i + 1}" ${soloVer ? 'readonly' : ''}></td>
          <td><button type="button" class="okbtn" data-ok="${C.esc(k)}|${i}|${bi}|${ei}" aria-pressed="${!!v.ok}" aria-label="Serie ${i + 1} hecha" ${soloVer ? 'disabled' : ''}>✓</button></td></tr>`; }).join('')}</tbody></table>
      <div class="enmsjs" data-msj="${bi}|${ei}">${msjHtml(k, bi, ei)}</div></div>
    </article>`;
  };
  const rep = x.reporte || {}, aRecuperar = recuperable(x, C.hoyISO());
  C.view.innerHTML = volver + C.head(cap(fechaLarga(x.fecha)), 'Tu rutina') + `
    <div class="enbar" id="en-p"><span class="barra"><i style="width:0"></i></span><b></b><span class="mini" id="en-g">${soloVer ? 'Rutina terminada' : ''}</span></div>
    ${soloVer ? `<div class="panel"><p><b>Terminada${otroDia(x) ? ` el ${C.esc(fechaLarga(fechaReal(x)))}` : ''}.</b> ${rep.duracion ? `${rep.duracion} min · ` : ''}esfuerzo ${rep.rpe || '—'}/10${rep.comentario ? ` · “${C.esc(rep.comentario)}”` : ''}</p></div>` : (aRecuperar ? '<p class="hint"><b>La estás recuperando.</b> Tu entrenador va a ver que la hiciste hoy.</p>' : '') + '<p class="hint">Tocá ✓ en cada serie. Los kilos se copian a las demás.</p>'}
    ${bloques.map((b, bi) => `<section class="enbloque" style="--bc:${COLB[bi % COLB.length]}"><h2 class="sec">${C.esc(b.nombre || `Bloque ${bi + 1}`)}</h2>
      ${(b.ejercicios || []).map((e, ei, l) => vanJuntos(l, ei, 'p', Bib.letrasDe(bloques)[bi]) + ejHtml(e, bi, ei)).join('')}</section>`).join('') || '<div class="empty"><p>Esta rutina no tiene ejercicios.</p></div>'}
    ${soloVer ? '' : '<button class="btn primary block" type="button" id="en-fin">Terminar rutina</button>'}
    <div class="pausa" id="en-pausa" hidden><span>Pausa</span><b id="en-pt"></b><button type="button" class="btn small" id="en-mas" aria-label="Sumar 30 segundos">+30 s</button><button type="button" class="btn small" id="en-ps">Saltar</button></div>`;
  progreso();
  const pausa = seg => {
    clearInterval(pausaT); const box = C.$('#en-pausa'); if (!box || !seg) return;
    let fin = Date.now() + seg * 1000; box.hidden = false; box.classList.remove('lista');
    const txt = box.querySelector('span'), mas = C.$('#en-mas'), salt = C.$('#en-ps'); txt.textContent = 'Pausa'; mas.hidden = false; salt.textContent = 'Saltar';
    const cerrar = () => { clearInterval(pausaT); box.hidden = true; };
    const tic = () => {
      if (!box.isConnected) return clearInterval(pausaT); // salió de la pantalla
      const falta = fin - Date.now(), r = Math.max(0, Math.ceil(falta / 1000));
      C.$('#en-pt').textContent = r ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : '¡Dale!';
      if (r) return;
      // El iPhone no vibra desde la web: el aviso también se ve, y queda unos segundos.
      if (!box.classList.contains('lista')) { box.classList.add('lista'); txt.textContent = 'Pausa cumplida'; mas.hidden = true; salt.textContent = 'Listo'; if (navigator.vibrate) navigator.vibrate(300); }
      if (falta < -6000) cerrar();
    };
    tic(); pausaT = setInterval(tic, 250);
    mas.onclick = () => { fin += 30000; tic(); }; salt.onclick = cerrar;
  };
  if (!soloVer) pantallaPrendida(C.$('#en-p'));
  C.view.oninput = ev => {
    const t = ev.target; if (!t.dataset?.k || soloVer) return;
    const l = reg[t.dataset.k] = reg[t.dataset.k] || [], i = Number(t.dataset.i);
    l[i] = { ...(l[i] || {}), [t.dataset.c]: t.value };
    const [bi, ei] = t.closest('[data-ej]').dataset.ej.split('|').map(Number);
    if (t.dataset.c === 'kg') copiarKilos(autos, t.dataset.k, l, i, filasDe(bloques[bi].ejercicios[ei]), t.closest('table'));
    guardar(t.dataset.k); pintarAvance(bi, ei);
  };
  C.view.onclick = ev => {
    if (!C.view.querySelector('.entab, #en-fin, .enbar')) { C.view.onclick = null; C.view.oninput = null; return; }
    const v = ev.target.closest('[data-vid]');
    if (v) { const [bi, ei] = v.dataset.vid.split('|').map(Number), e = bloques[bi]?.ejercicios?.[ei]; if (e) abrirVideo(e); return; }
    const hk = ev.target.closest('[data-his]'); if (hk) return historial(...hk.dataset.his.split('|').map(Number));
    const ab = ev.target.closest('[data-abr]'); if (ab) { clearTimeout(sigueT); return abrir(Number(ab.dataset.abr), ab.getAttribute('aria-expanded') !== 'true'); }
    const mj = ev.target.closest('[data-mabr], [data-mcan], [data-menv]');
    if (mj) {
      const [bi, ei] = (mj.dataset.mabr || mj.dataset.mcan || mj.dataset.menv).split('|').map(Number);
      if (mj.dataset.menv) C.busy(mj, () => enviarMsj(bi, ei)); else dibujarMsj(bi, ei, !!mj.dataset.mabr);
      return;
    }
    const b = ev.target.closest('[data-ok]'); if (!b || soloVer) return;
    const [k, i, bi, ei] = b.dataset.ok.split('|'), e = bloques[Number(bi)].ejercicios[Number(ei)], ind = filasDe(e)[Number(i)];
    const l = reg[k] = reg[k] || [], s = l[i] = { ...(l[i] || {}) };
    s.ok = !s.ok;
    // Había avisado que no pudo y ahora la está haciendo: deja de figurar como "no pudo".
    if (s.ok && x.estado === 'no hecha') { x.estado = 'pendiente'; C.store.updateAsignacion(user.alumnoId, { id: x.id, estado: 'pendiente' }).catch(er => console.error(er)); }
    if (s.ok) {
      // Si no escribió nada, toma lo indicado.
      const tr = b.closest('tr'), kg = tr.querySelector('[data-c="kg"]'), rp = tr.querySelector('[data-c="reps"]');
      if (!s.kg && kilos(ind.carga)) { s.kg = String(kilos(ind.carga)); kg.value = s.kg; autos.set(`${k}|${i}`, { de: 'ok', kg: s.kg }); }
      if (!s.reps && numero(ind.reps)) { s.reps = numero(ind.reps); rp.value = s.reps; }
      pausa(Number(e.descanso) || 0);
    }
    b.setAttribute('aria-pressed', s.ok); b.closest('tr').classList.toggle('ok', s.ok);
    progreso(); guardar(k); pintarAvance(Number(bi), Number(ei));
    const g = grupoDe(Number(bi), Number(ei)); if (s.ok && grupoListo(g)) seguir(g);
  };
  const fin = C.$('#en-fin');
  if (fin) fin.onclick = () => {
    const min = Math.max(1, Math.round((Date.now() - new Date(inicio).getTime()) / 60000)) || '';
    const ESC = { 1: 'Muy fácil', 2: 'Fácil', 3: 'Moderado', 4: 'Algo duro', 5: 'Duro', 6: 'Duro', 7: 'Muy duro', 8: 'Muy duro', 9: 'Casi máximo', 10: 'Máximo' };
    C.view.insertAdjacentHTML('beforeend', `<div class="velo finv"></div><form class="hoja finh" role="dialog" aria-modal="true" aria-labelledby="fn-t" novalidate>
      <div class="hojatop"><h2 id="fn-t">¿Cómo te fue?</h2><button type="button" class="btn small" data-cfin>Cerrar</button></div>
      <p class="hint">Hiciste ${hechas()} de ${total()} series.</p>
      <div class="field"><label for="fn-d">Duración (minutos)</label><input id="fn-d" type="number" inputmode="numeric" min="1" max="600" value="${min > 600 ? '' : min}"></div>
      <fieldset class="wq"><legend>Esfuerzo de toda la sesión (1 a 10)</legend>
        <div class="escala diez" role="radiogroup">${Array.from({ length: 10 }, (_, k) => k + 1).map(n => `<label class="esc"><input type="radio" name="fn-r" value="${n}"><span>${n}</span></label>`).join('')}</div>
        <p class="hint" id="fn-rt">1 es muy fácil y 10 es el máximo que podés.</p></fieldset>
      <div class="field"><label for="fn-c">Comentario (opcional)</label><textarea id="fn-c" class="short" placeholder="Ej: la sentadilla me costó más que la semana pasada"></textarea></div>
      <p class="error" id="fn-e" hidden></p>
      <button class="btn primary block" type="submit">Guardar y terminar</button></form>`);
    const cerrar = () => { C.view.querySelector('.finh')?.remove(); C.view.querySelector('.finv')?.remove(); };
    C.view.querySelectorAll('.finv, [data-cfin]').forEach(b => b.onclick = cerrar);
    const f = C.view.querySelector('.finh');
    f.onchange = ev => { if (ev.target.name === 'fn-r') C.$('#fn-rt').textContent = `${ev.target.value}: ${ESC[ev.target.value]}`; };
    f.onsubmit = ev => {
      ev.preventDefault();
      const dur = Number(C.$('#fn-d').value), rpe = Number(f.querySelector('[name="fn-r"]:checked')?.value || 0), er = C.$('#fn-e');
      if (!dur) { er.textContent = 'Poné cuántos minutos entrenaste.'; er.hidden = false; return; }
      if (!rpe) { er.textContent = 'Elegí el esfuerzo del 1 al 10.'; er.hidden = false; return; }
      C.busy(f.querySelector('[type=submit]'), async () => {
        clearInterval(pausaT);
        const envio = mandar({ estado: 'hecha', fin: new Date().toISOString(),
          reporte: { duracion: dur, rpe, carga: dur * rpe, comentario: C.$('#fn-c').value.trim(), fecha: C.hoyISO() } });
        let ok; try { ok = await Resp.conEspera(envio, 8000); }
        catch (e) { if (Object.keys(sucio).length) Resp.anotar(user.alumnoId, x.id, { registro: copia(sucio) }); else Resp.borrar(user.alumnoId, x.id); throw e; }
        if (!ok) {
          // Sin señal: no se pierde nada. Queda en el celular y se manda al volver la conexión.
          C.view.oninput = null; C.view.onclick = null;
          C.view.innerHTML = volver + C.head('¡Bien ahí!', cap(fechaLarga(x.fecha))) + `<div class="panel awell" id="en-espera" role="status"><p><b>Rutina terminada, falta enviarla.</b> No hay señal. Quedó guardada en este celular y se manda sola cuando vuelva; si cerrás la app, se manda la próxima vez que la abras.</p></div>`;
          envio.then(() => { if (C.$('#en-espera')) { C.toast('Rutina enviada a tu entrenador'); location.hash = '#/'; } }).catch(e => { console.error(e); const p = C.$('#en-espera'); if (p) p.innerHTML = '<p><b>No se pudo enviar.</b> Sigue guardada en este celular. Volvé a abrir la app para probar de nuevo.</p>'; });
          return;
        }
        C.toast('¡Bien ahí! Rutina terminada'); location.hash = '#/';
      });
    };
  };
}

/* ---------- Mis datos: el alumno completa o corrige sus datos ---------- */
async function viewMisDatos() {
  const user = C.getUser();
  C.nav.hidden = true; C.view.className = 'view';
  const volver = `<a class="back" href="#/">‹ Mis rutinas</a>`;
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  let a = null; try { a = await C.store.getAlumno(user.alumnoId); } catch (e) { console.error(e); }
  if (!a) { C.view.innerHTML = volver + `<div class="empty"><p>No pudimos traer tus datos. Probá de nuevo más tarde.</p></div>`; return; }
  C.view.innerHTML = volver + C.head('Mis datos', a.nombre || '') + `
    <form class="panel form" id="f-misdatos" novalidate>
      <p class="hint">Los ve solo tu entrenador, para armarte las rutinas.</p>
      ${datosHtml({ ...a, email: a.email || a.cuentaEmail || user.email || '' }, true)}
      <p class="error" id="md-err" hidden></p>
      <button class="btn primary block" type="submit">Guardar mis datos</button>
    </form>`;
  C.$('#f-misdatos').onsubmit = ev => {
    ev.preventDefault();
    const err = C.$('#md-err'), r = leerDatos();
    if (r.error) { err.textContent = r.error; err.hidden = false; return; }
    err.hidden = true;
    C.busy(ev.target.querySelector('[type=submit]'), async () => { await C.store.saveDatosAlumno(user.alumnoId, r.datos); C.toast('Datos guardados'); location.hash = '#/'; });
  };
}
