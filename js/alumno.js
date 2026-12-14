// Lado del alumno: la invitación para crear su cuenta y su pantalla con las rutinas.
// Por ahora el alumno solo ve sus sesiones; el reporte y el wellness quedan para después.
import * as Bib from './biblioteca.js?v=20261214-2029';

let C;
export function initAlumno(ctx) { C = ctx; }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fechaLarga = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const COLB = ['#E66923', '#4FB286', '#5B9BD5', '#DBA74F', '#A77BD6', '#BABCBD'];

export function linkInvitacion(token) { return `${location.origin}${location.pathname}#/invitacion/${encodeURIComponent(token)}`; }

const marca = `<div class="brand"><img src="img/logo.png" alt="Logo de Fuerza de Calidad"><h1>Fuerza <span>de Calidad</span></h1></div>`;

/* ---------- Invitación: el alumno abre el link y crea su cuenta ---------- */
export async function viewInvitacion(token) {
  C.nav.hidden = true; C.view.className = 'view login';
  C.view.innerHTML = marca + `<p class="hint">Cargando la invitación…</p>`;
  let inv = null;
  try { inv = await C.store.getInvitacion(token); } catch (e) { console.error(e); }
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
  let existente = false;
  function render() {
    C.view.innerHTML = marca + `<form class="panel form" id="f-inv" novalidate>
      <h2>¡Hola, ${C.esc(inv.alumnoNombre.split(' ')[0])}!</h2>
      <p><b>${C.esc(inv.entrenadorNombre || 'Tu entrenador')}</b> te invitó a Fuerza de Calidad para que veas tus rutinas.</p>
      ${existente ? '' : `<div class="field"><label for="i-nom">Tu nombre</label><input id="i-nom" autocomplete="name" value="${C.esc(inv.alumnoNombre)}" required></div>`}
      <div class="field"><label for="i-mail">Mail</label><input id="i-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${C.esc(inv.email || '')}" required></div>
      <div class="field"><label for="i-pass">${existente ? 'Contraseña' : 'Elegí una contraseña'}</label><input id="i-pass" type="password" autocomplete="${existente ? 'current-password' : 'new-password'}" minlength="6" required>
        ${existente ? '' : '<p class="hint">Al menos 6 caracteres.</p>'}</div>
      <p class="error" id="i-err" hidden></p>
      <button class="btn primary block" type="submit">${existente ? 'Ingresar y aceptar' : 'Crear mi cuenta'}</button>
      <button class="linkbtn" type="button" id="i-switch">${existente ? 'No tengo cuenta, quiero crearla' : 'Ya tengo cuenta de alumno'}</button>
      ${C.store.demo ? '<p class="hint">Modo de prueba: no se crea una cuenta de verdad; vas a ver la app como ese alumno en este dispositivo.</p>' : ''}
    </form>`;
    C.$('#i-switch').onclick = () => { existente = !existente; render(); };
    C.$('#f-inv').onsubmit = ev => {
      ev.preventDefault();
      const err = C.$('#i-err'), fail = t => { err.textContent = t; err.hidden = false; };
      const nombre = C.$('#i-nom')?.value.trim() || '', email = C.$('#i-mail').value.trim(), pass = C.$('#i-pass').value;
      if ((!existente && !nombre) || !email || !pass) return fail('Completá todos los campos.');
      if (!existente && pass.length < 6) return fail('La contraseña tiene que tener al menos 6 caracteres.');
      err.hidden = true;
      const btn = ev.target.querySelector('[type=submit]'); btn.disabled = true;
      C.store.aceptarInvitacion(token, { nombre, email, pass, existente })
        .then(() => { C.toast('¡Listo! Ya tenés tu cuenta'); location.hash = '#/'; })
        .catch(e => fail(e.message || 'Algo falló. Probá de nuevo.'))
        .finally(() => { btn.disabled = false; });
    };
  }
  render();
}

/* ---------- Pantalla del alumno: sus rutinas ---------- */
export async function viewAlumnoHome() {
  const user = C.getUser();
  C.nav.hidden = true; C.view.className = 'view';
  const cab = C.head(`Hola, ${(user.name || '').split(' ')[0]}`, 'Mis rutinas');
  C.view.innerHTML = cab + `<p class="hint">Cargando…</p>`;
  let asig = [];
  try { asig = await C.store.listAsignaciones(user.alumnoId); }
  catch (e) {
    console.error(e);
    C.view.innerHTML = cab + `<div class="empty"><p>No pudimos traer tus rutinas. Si tu entrenador te quitó el acceso, pedile una invitación nueva.</p></div>
      <button class="btn block" type="button" id="al-salir">Cerrar sesión</button>`;
    C.$('#al-salir').onclick = ev => C.busy(ev.target, () => C.store.signOut());
    return;
  }
  const hoy = C.hoyISO(), fin = addDays(hoy, 7);
  const deHoy = asig.filter(x => x.fecha === hoy), prox = asig.filter(x => x.fecha > hoy && x.fecha <= fin);
  const ejHtml = (e, bi, ref) => `<li class="aej" style="--bc:${COLB[bi % COLB.length]}">
      ${e.video ? `<button type="button" class="dthumb" data-vid="${ref}" aria-label="Ver video de ${C.esc(e.nombre)}">${Bib.thumb(e)}<span class="play" aria-hidden="true">▶</span></button>` : Bib.thumb(e)}
      <span class="grow"><span class="en">${C.esc(e.nombre)}</span><span class="ep">${C.esc(Bib.prescripcion(e))}</span>${e.comentario ? `<span class="acom">${C.esc(e.comentario)}</span>` : ''}</span></li>`;
  const sesHtml = (x, xi) => `<article class="panel asesion">
      <h2>${C.esc(x.rutina?.nombre || 'Sesión')}</h2>
      ${(x.rutina?.bloques || []).map((b, bi) => `<section class="abloque" style="--bc:${COLB[bi % COLB.length]}"><h3>${C.esc(b.nombre || `Bloque ${bi + 1}`)}</h3>
        <ol>${(b.ejercicios || []).map((e, ei) => ejHtml(e, bi, `${xi}|${bi}|${ei}`)).join('')}</ol></section>`).join('') || '<p class="hint">Todavía no tiene ejercicios.</p>'}
    </article>`;
  const todas = [...deHoy, ...prox];
  C.view.innerHTML = cab + C.demoNotice() + `
    <h2 class="sec">Hoy · ${C.esc(cap(fechaLarga(hoy)))}</h2>
    ${deHoy.length ? deHoy.map((x, i) => sesHtml(x, i)).join('') : '<div class="panel"><p>Hoy no tenés rutina. ¡A descansar!</p></div>'}
    <h2 class="sec">Próximos días</h2>
    ${prox.length ? prox.map((x, i) => `<details class="panel aprox"><summary><b>${C.esc(cap(fechaLarga(x.fecha)))}</b><span class="sub">${C.esc(x.rutina?.nombre || 'Sesión')}</span></summary>${sesHtml(x, deHoy.length + i)}</details>`).join('')
      : '<p class="hint">No tenés rutinas cargadas para los próximos 7 días.</p>'}
    <p class="hint">Tocá la miniatura de un ejercicio para ver el video. Pronto vas a poder anotar cómo te fue y completar el wellness.</p>
    <button class="btn ghost block" type="button" id="al-salir">Cerrar sesión</button>`;
  C.$('#al-salir').onclick = ev => C.busy(ev.target, () => C.store.signOut());
  C.view.onclick = ev => {
    if (!C.view.querySelector('#al-salir')) { C.view.onclick = null; return; }
    const b = ev.target.closest('[data-vid], [data-cerrar-vid]'); if (!b) return;
    const cerrar = () => { C.view.querySelector('.hoja')?.remove(); C.view.querySelector('.velo')?.remove(); };
    if (b.dataset.cerrarVid !== undefined) return cerrar();
    const [xi, bi, ei] = b.dataset.vid.split('|').map(Number), e = todas[xi]?.rutina?.bloques?.[bi]?.ejercicios?.[ei]; if (!e) return;
    cerrar();
    C.view.insertAdjacentHTML('beforeend', `<div class="velo" data-cerrar-vid></div><div class="hoja" role="dialog" aria-modal="true" aria-labelledby="av-t">
      <div class="hojatop"><h2 id="av-t">${C.esc(e.nombre)}</h2><button type="button" class="btn small" data-cerrar-vid>Cerrar</button></div>
      ${Bib.videoHtml(e.video, e.nombre)}<p class="hint">${C.esc(Bib.prescripcion(e))}</p></div>`);
    C.view.querySelector('.hoja button').focus();
  };
}
