// Panel del entrenador (Inicio): cómo está cada alumno hoy y en la semana, de un vistazo.
// Lee las sesiones (asignaciones) y el wellness de cada alumno; no guarda nada.
import { ico, anillo } from './iconos.js?v=20261230-2247';
import { fechaReal, otroDia, diaLocal } from './registro.js?v=20261230-2247';
import { WELLNESS, puntajeWellness, valorWellness } from './alumno.js?v=20261230-2247';

let C;
export function initPanel(ctx) { C = ctx; }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const lunesDe = iso => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const diaCorto = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()}`; };
const hora = ts => { const d = new Date(ts); return isNaN(d) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const primer = n => (n || '').split(' ')[0];
const ENTRENANDO_MAX = 3 * 60 * 60 * 1000; // si arrancó hace más de 3 h y no terminó, se toma como "sin terminar"

// Estados del alumno en el día, en orden de prioridad (el primero es lo más urgente de mirar).
const EST = {
  entrenando: { t: 'Entrenando ahora', c: 'live', f: 'Entrenando' },
  nopudo: { t: 'No pudo', c: 'bad', f: 'No pudieron' },
  sinterminar: { t: 'Empezó y no terminó', c: 'warn', f: 'Sin terminar' },
  pendiente: { t: 'Pendiente', c: 'gold', f: 'Pendientes' },
  hecha: { t: 'Hecha', c: 'ok', f: 'Hicieron' },
  libre: { t: 'Sin rutina hoy', c: '', f: 'Sin rutina' }
};
const ORDEN = Object.keys(EST);

// Series indicadas y series marcadas como hechas en una sesión.
const nSeries = e => e.filas?.length || Number(e.series) || Number(String(e.series || '').match(/x\s*(\d+)/i)?.[1]) || 1;
const seriesTotal = x => (x.rutina?.bloques || []).reduce((t, b) => t + (b.ejercicios || []).reduce((u, e) => u + nSeries(e), 0), 0);
const seriesHechas = x => Object.values(x.registro || {}).reduce((t, l) => t + (Array.isArray(l) ? l.filter(s => s?.ok).length : 0), 0);

function estadoSesion(x, ahora) {
  if (x.estado === 'hecha') return 'hecha';
  if (x.estado === 'no hecha') return 'nopudo';
  if (x.inicio) return ahora - new Date(x.inicio).getTime() < ENTRENANDO_MAX ? 'entrenando' : 'sinterminar';
  return 'pendiente';
}

async function cargar(alumnos) {
  return Promise.all(alumnos.map(async a => {
    const [asig, well] = await Promise.all([
      C.store.listAsignaciones(a.id).catch(e => { console.error(e); return null; }),
      C.store.listWellness(a.id).catch(() => [])
    ]);
    return { a, asig, well };
  }));
}

function resumir({ a, asig, well }, hoy, ahora) {
  const lun = lunesDe(hoy);
  const semana = Array.from({ length: 7 }, (_, i) => addDays(lun, i));
  const lista = asig || [];
  // También cuenta la de otro día que está haciendo o hizo hoy (la recuperó o la adelantó).
  const hoyDeOtroDia = x => x.fecha !== hoy && (x.estado === 'hecha' ? fechaReal(x) === hoy : x.estado !== 'no hecha' && diaLocal(x.inicio) === hoy && seriesHechas(x) > 0);
  const deHoy = lista.filter(x => x.fecha === hoy || hoyDeOtroDia(x)).map(x => ({ x, e: estadoSesion(x, ahora), otro: x.fecha !== hoy }));
  const estado = deHoy.length ? ORDEN.find(k => deHoy.some(s => s.e === k)) : 'libre';
  // Semana: un punto por día con el peor estado de ese día.
  const dias = semana.map(f => {
    const ss = lista.filter(x => x.fecha === f).map(x => estadoSesion(x, ahora));
    let k = '';
    if (ss.length) {
      if (ss.includes('nopudo')) k = 'bad';
      else if (ss.every(s => s === 'hecha')) k = 'ok';
      else if (f < hoy) k = 'miss';
      else if (ss.includes('entrenando')) k = 'live';
      else k = 'gold';
    }
    return { f, k, n: ss.length };
  });
  const semSes = lista.filter(x => x.fecha >= lun && x.fecha <= semana[6]);
  const hechasSem = semSes.filter(x => x.estado === 'hecha').length;
  const sinMarcar = lista.filter(x => x.fecha < hoy && x.fecha >= lun && x.estado !== 'hecha' && x.estado !== 'no hecha').length;
  const proxima = lista.find(x => x.fecha > hoy && x.estado !== 'hecha');
  const wHoy = (well || []).find(w => w.fecha === hoy) || null;
  const lesion = (a.lesiones || []).find(l => !l.alta);
  return { a, error: asig === null, deHoy, estado, dias, semSes: semSes.length, hechasSem, sinMarcar, proxima, wHoy, lesion, well };
}

// Se queda sin rutina: venía entrenando (tuvo sesiones esta semana o la anterior) y no tiene nada la semana que viene.
// El mismo criterio usa scripts/avisos-rutinas.js para la notificación al celular.
function seQuedaSinRutina(asig, hoy) {
  const lun = lunesDe(hoy), prox = addDays(lun, 7);
  return (asig || []).some(x => x.fecha >= addDays(lun, -7) && x.fecha < prox) && !asig.some(x => x.fecha >= prox && x.fecha < addDays(prox, 7));
}
// Aviso del Inicio, de jueves a domingo. Los equipos van en una sola línea.
function avisoSinRutina(datos, equipos, enEquipo, hoy) {
  const dia = parseISO(hoy).getDay(); if (![4, 5, 6, 0].includes(dia)) return '';
  const faltan = datos.filter(d => seQuedaSinRutina(d.asig, hoy)).map(d => d.a); if (!faltan.length) return '';
  const prox = addDays(lunesDe(hoy), 7);
  const items = [...faltan.filter(a => !enEquipo.has(a.id)).map(a => [`#/calendario/${encodeURIComponent(a.id)}`, a.nombre]),
    ...equipos.map(g => [g, faltan.filter(a => enEquipo.get(a.id) === g.id).length]).filter(([, n]) => n)
      .map(([g, n]) => ['#/calendario/equipos', `${g.nombre} (${n})`])];
  return `<section class="panel psinrut" aria-label="Se quedan sin rutina"><h2>${ico('reloj')} Se quedan sin rutina la semana que viene</h2>
    <p class="hint">No tienen nada cargado del ${C.esc(diaCorto(prox))} al ${C.esc(diaCorto(addDays(prox, 6)))}. Tocá el nombre para ir a su calendario.</p>
    <div class="rowbtns">${items.map(([h, t]) => `<a class="btn small" href="${C.esc(h)}">${C.esc(t)}</a>`).join('')}</div></section>`;
}
const nMensajes = x => Object.values(x.registro?._msj || {}).reduce((t, l) => t + (l || []).length, 0);
const msjTxt = x => { const n = nMensajes(x); return n ? ` · ${ico('chat')} ${n} ${n === 1 ? 'mensaje' : 'mensajes'} en ejercicios` : ''; };

function wellnessHtml(w) {
  if (!w) return '';
  const p = puntajeWellness(w);
  const malos = WELLNESS.filter(q => { const v = valorWellness(w, q); return v && v <= 2; });
  const c = p >= 18 ? 'ok' : p >= 13 ? 'warn' : 'bad';
  const nombres = { sueno: 'durmió mal', energia: 'poca energía', cansancio: 'mal recuperado/a', dolor: 'dolor muscular', estres: 'bajo ánimo' };
  return `<span class="pwell ${c}" title="Bienestar de hoy (5 a 25, más alto es mejor)">Bienestar ${p}/25</span>${malos.length ? `<span class="pmalos">${malos.map(q => nombres[q.k]).join(' · ')}</span>` : ''}`;
}

// Los últimos 7 wellness, del más viejo al más nuevo: el número es el bienestar (5 a 25) y abajo va el día.
function ultimosWell(well, hoy) {
  const l = (well || []).filter(w => w.fecha <= hoy).slice(-7); if (!l.length) return '';
  return `<div class="pw7"><span class="psub">Últimos wellness</span><div>${l.map(w => { const p = puntajeWellness(w), d = parseISO(w.fecha);
    return `<span class="pw ${p >= 18 ? 'ok' : p >= 13 ? 'warn' : 'bad'}" title="${C.esc(cap(diaCorto(w.fecha)))}/${d.getMonth() + 1}: bienestar ${p} de 25"><b>${p}</b><small>${DIAS[d.getDay()][0].toUpperCase()} ${d.getDate()}</small></span>`; }).join('')}</div></div>`;
}

function detalleSesion(s) {
  const x = s.x, nom = C.esc(x.rutina?.nombre || 'Rutina') + (s.otro ? ` (la del ${C.esc(diaCorto(x.fecha))})` : ''), r = x.reporte || {};
  if (s.e === 'hecha') {
    const datos = [r.duracion && `${r.duracion} min`, r.rpe && `esfuerzo ${r.rpe}/10`, r.carga && `carga ${r.carga}`].filter(Boolean).join(' · ');
    return `<li><b>${nom}</b>${datos ? ` · ${C.esc(datos)}` : ''}${x.fin ? ` · terminó ${hora(x.fin)}` : ''}${msjTxt(x)}${r.comentario ? `<q>${C.esc(r.comentario)}</q>` : ''}</li>`;
  }
  if (s.e === 'nopudo') return `<li><b>${nom}</b> · no pudo entrenar${r.comentario ? `<q>${C.esc(r.comentario)}</q>` : ' (no dejó motivo)'}</li>`;
  if (s.e === 'entrenando' || s.e === 'sinterminar') {
    const t = seriesTotal(x), h = seriesHechas(x);
    return `<li><b>${nom}</b> · arrancó ${hora(x.inicio)} · ${h}/${t} series${msjTxt(x)}
      <span class="pbar" aria-hidden="true"><i style="width:${t ? Math.min(100, h / t * 100) : 0}%"></i></span></li>`;
  }
  return `<li><b>${nom}</b> · todavía no empezó</li>`;
}

function tarjeta(r, hoy) {
  const a = r.a, est = EST[r.estado];
  const puntos = r.dias.map(d => `<span class="pdot ${d.k}${d.f === hoy ? ' hoy' : ''}" title="${C.esc(cap(diaCorto(d.f)))}${d.n ? '' : ': sin rutina'}"><small>${DIAS[parseISO(d.f).getDay()][0].toUpperCase()}</small><i></i></span>`).join('');
  const avisos = [
    r.lesion && `<span class="pill ${r.lesion.condicion === 'No puede entrenar' ? 'bad' : 'warn'}">Lesión</span>`,
    !a.alumnoUid && '<span class="pill" title="No puede marcar sus rutinas hasta que acepte la invitación">Sin cuenta</span>',
    r.sinMarcar && `<span class="pill warn">${r.sinMarcar} sin marcar</span>`
  ].filter(Boolean).join(' ');
  const cuerpo = r.error ? '<p class="hint">No se pudieron cargar sus rutinas.</p>'
    : r.deHoy.length ? `<ul class="pses">${r.deHoy.map(detalleSesion).join('')}</ul>`
    : `<p class="psub">${r.proxima ? `Próxima: ${C.esc(diaCorto(r.proxima.fecha))} · ${C.esc(r.proxima.rutina?.nombre || 'Rutina')}` : 'No tiene rutinas cargadas para adelante'}</p>`;
  return `<li class="pcard est-${r.estado}" data-est="${r.estado}" data-nom="${C.esc((a.nombre || '').toLowerCase())}">
    <a href="#/calendario/${C.esc(encodeURIComponent(a.id))}" aria-label="Ver el calendario de ${C.esc(a.nombre)}">
      <div class="ptop"><span class="avatar">${C.esc(initials(a.nombre))}</span>
        <div class="grow"><span class="name">${C.esc(a.nombre)}</span>${avisos ? `<div class="pavisos">${avisos}</div>` : ''}</div>
        <span class="pest ${est.c}">${est.t}</span></div>
      ${cuerpo}
      <div class="pfoot"><div class="pweek" aria-label="Semana: ${r.hechasSem} de ${r.semSes} sesiones hechas">${puntos}</div>
        <span class="pcount">${r.hechasSem}/${r.semSes} en la semana</span></div>
      ${ultimosWell(r.well, hoy)}
      ${r.wHoy ? `<div class="pwrow">${wellnessHtml(r.wHoy)}</div>` : ''}
    </a></li>`;
}

// Lo último que reportaron (últimos 7 días): para leer los comentarios sin entrar a cada uno.
function novedades(datos, hoy) {
  const desde = addDays(hoy, -6), items = [];
  for (const { a, asig } of datos) for (const x of asig || []) {
    const f = fechaReal(x); if (f < desde || f > hoy || (x.estado !== 'hecha' && x.estado !== 'no hecha')) continue;
    items.push({ a, x, cuando: x.fin || (x.reporte?.fecha ? x.reporte.fecha + 'T23:59' : x.fecha + 'T12:00') });
  }
  items.sort((p, q) => q.cuando.localeCompare(p.cuando));
  if (!items.length) return '<p class="hint">Todavía no hay reportes en los últimos 7 días.</p>';
  const cuandoTxt = f => f === hoy ? 'hoy' : f === addDays(hoy, -1) ? 'ayer' : diaCorto(f);
  return `<ul class="pnov">${items.slice(0, 10).map(({ a, x }) => {
    const r = x.reporte || {}, hizo = x.estado === 'hecha';
    const datos = hizo ? [r.duracion && `${r.duracion} min`, r.rpe && `esfuerzo ${r.rpe}/10`].filter(Boolean).join(' · ') : '';
    return `<li><a href="#/calendario/${C.esc(encodeURIComponent(a.id))}"><span class="pdot ${hizo ? 'ok' : 'bad'}"><i></i></span>
      <span class="grow"><b>${C.esc(primer(a.nombre))}</b> ${hizo ? 'hizo' : 'no pudo hacer'} ${C.esc(x.rutina?.nombre || 'la rutina')} <span class="psub">· ${C.esc(cuandoTxt(fechaReal(x)))}${otroDia(x) ? ` (la del ${C.esc(diaCorto(x.fecha))})` : ''}${datos ? ` · ${C.esc(datos)}` : ''}</span>
      ${r.comentario ? `<q>${C.esc(r.comentario)}</q>` : ''}</span></a></li>`;
  }).join('')}</ul>`;
}

let filtro = '', busqueda = '', refresco = null;
// Los integrantes de cada equipo van plegados en su carpeta (como en Alumnos), así se ven los alumnos sueltos.
const carpetasAbiertas = new Set();
export async function viewPanel() {
  C.setNav('inicio'); C.view.className = 'view wide';
  const user = C.getUser(), hoy = C.hoyISO();
  const titulo = C.head(`Hola, ${primer(user.name)}`, cap(`${DIAS[parseISO(hoy).getDay()]} ${parseISO(hoy).getDate()} de ${MESES[parseISO(hoy).getMonth()]}`));
  C.view.innerHTML = titulo + `<p class="hint">Cargando cómo vienen tus alumnos…</p>`;
  const [alumnos, grupos] = await Promise.all([C.store.listAlumnos(), C.store.listLib('grupos').catch(() => [])]);
  if (!alumnos.length) {
    C.view.innerHTML = titulo + C.demoNotice() + `<div class="empty"><p>Todavía no cargaste alumnos. Cuando tengas, acá vas a ver cómo viene cada uno.</p></div>
      <a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`;
    return;
  }
  const datos = await cargar(alumnos), ahora = Date.now();
  const res = datos.map(d => resumir(d, hoy, ahora))
    .sort((p, q) => ORDEN.indexOf(p.estado) - ORDEN.indexOf(q.estado) || (p.a.nombre || '').localeCompare(q.a.nombre || '', 'es'));
  const cuenta = k => res.filter(r => r.estado === k).length;
  const sinMarcar = res.filter(r => r.sinMarcar).length, conRutina = res.length - cuenta('libre');
  const hechasSem = res.reduce((t, r) => t + (r.hechasSem || 0), 0), totSem = res.reduce((t, r) => t + (r.semSes || 0), 0);
  const equipos = grupos.filter(g => g.tipo === 'equipo' && (g.alumnos || []).length).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
  const enEquipo = new Map(); equipos.forEach(g => (g.alumnos || []).forEach(id => { if (!enEquipo.has(id)) enEquipo.set(id, g.id); }));
  const sueltos = res.filter(r => !enEquipo.has(r.a.id));
  const carpetas = equipos.map(g => {
    const ls = res.filter(r => enEquipo.get(r.a.id) === g.id); if (!ls.length) return '';
    const resumen = ORDEN.map(k => [k, ls.filter(r => r.estado === k).length]).filter(([, n]) => n)
      .map(([k, n]) => `<span class="pcchip ${EST[k].c}"><b>${n}</b> ${EST[k].f.toLowerCase()}</span>`).join('');
    return `<details class="carpeta pcarp" data-carpeta="${C.esc(g.id)}" ${carpetasAbiertas.has(g.id) ? 'open' : ''}>
      <summary><span class="ico" aria-hidden="true">${ico('carpeta')}</span><span class="grow"><b>${C.esc(g.nombre)}</b><span class="sub">${ls.length} ${ls.length === 1 ? 'integrante' : 'integrantes'}</span><span class="pcres">${resumen}</span></span></summary>
      <ul class="pgrid">${ls.map(r => tarjeta(r, hoy)).join('')}</ul></details>`;
  }).join('');
  if (filtro && !cuenta(filtro)) filtro = '';

  C.view.innerHTML = titulo + C.demoNotice() + `
    <section class="acero pheroe" aria-label="Cómo viene el día">
      <div class="hetop">${anillo(conRutina ? cuenta('hecha') / conRutina : 0, conRutina ? `${cuenta('hecha')}/${conRutina}` : '0', 'hoy', `${cuenta('hecha')} de ${conRutina} terminaron su rutina de hoy`)}
        <div class="grow"><h2>${!conRutina ? 'Hoy nadie tiene rutina' : cuenta('hecha') === conRutina ? 'Entrenaron todos' : cuenta('entrenando') ? `${cuenta('entrenando')} entrenando ahora` : cuenta('pendiente') ? `${cuenta('pendiente')} por entrenar` : 'Así vino el día'}</h2>
          <p>${conRutina ? `${conRutina} de ${res.length} con rutina hoy` : `${res.length} ${res.length === 1 ? 'alumno' : 'alumnos'} en tu lista`}<br>${hechasSem} de ${totSem} sesiones hechas en la semana</p></div></div>
      <nav class="patajos" aria-label="Herramientas"><a href="#/zapping">${ico('rayo')} Zapping</a><a href="#/estadisticas">${ico('grafico')} Estadísticas</a><a href="#/evaluaciones">${ico('regla')} Evaluar</a></nav>
    </section>
    <div class="pfiltros" role="group" aria-label="Filtrar por cómo están hoy">
      <button type="button" class="pf" data-f="" aria-pressed="${!filtro}"><b>${res.length}</b><span>Todos</span></button>
      ${ORDEN.map(k => `<button type="button" class="pf ${EST[k].c}" data-f="${k}" aria-pressed="${filtro === k}" ${cuenta(k) ? '' : 'disabled'}><b>${cuenta(k)}</b><span>${EST[k].f}</span></button>`).join('')}
    </div>
    ${avisoSinRutina(datos, equipos, enEquipo, hoy)}
    ${sinMarcar ? `<p class="notice">${sinMarcar === 1 ? 'Un alumno tiene' : `${sinMarcar} alumnos tienen`} sesiones de días anteriores de esta semana sin marcar. Aparecen con el aviso “sin marcar”.</p>` : ''}
    <div class="playout">
      <section class="pmain">
        <div class="phead"><h2>Tus alumnos hoy</h2>
          <input id="p-buscar" type="search" placeholder="Buscar alumno" aria-label="Buscar alumno" value="${C.esc(busqueda)}"></div>
        <div id="p-list"><ul class="pgrid">${sueltos.map(r => tarjeta(r, hoy)).join('')}</ul>${carpetas}</div>
        <p class="hint" id="p-vacio" hidden>No hay alumnos que coincidan.</p>
        <p class="hint pley">${[['ok', 'hecha'], ['bad', 'no pudo'], ['gold', 'pendiente'], ['miss', 'pasó sin marcar'], ['', 'sin rutina']].map(([c, t]) => `<span><span class="pdot ${c}"><i></i></span> ${t}</span>`).join('')}</p>
      </section>
      <aside class="panel pside"><h2>Últimos reportes</h2>${novedades(datos, hoy)}</aside>
    </div>
    <div class="rowbtns"><a class="btn" href="#/calendario">Ir al calendario</a><a class="btn primary" href="#/alumnos/nuevo">Agregar alumno</a>
      <button class="btn ghost" type="button" id="p-act">Actualizar</button></div>`;

  const aplicar = () => {
    busqueda = C.$('#p-buscar').value || ''; const q = busqueda.trim().toLowerCase();
    let vis = 0;
    C.view.querySelectorAll('#p-list .pgrid > li').forEach(li => { li.hidden = (filtro && li.dataset.est !== filtro) || !li.dataset.nom.includes(q); if (!li.hidden) vis++; });
    // Con búsqueda o filtro, las carpetas se abren si tienen a alguien y se esconden si no.
    C.view.querySelectorAll('#p-list details.carpeta').forEach(dt => {
      const hay = [...dt.querySelectorAll('.pgrid > li')].some(li => !li.hidden), activo = !!(q || filtro);
      dt.hidden = activo && !hay; dt.open = activo ? hay : carpetasAbiertas.has(dt.dataset.carpeta);
    });
    C.view.querySelectorAll('.pf').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filtro)));
    C.$('#p-vacio').hidden = vis > 0;
  };
  C.view.querySelectorAll('.pf').forEach(b => b.onclick = () => { filtro = filtro === b.dataset.f ? '' : b.dataset.f; aplicar(); });
  C.$('#p-buscar').oninput = aplicar;
  C.view.querySelectorAll('#p-list details.carpeta > summary').forEach(sm => sm.onclick = ev => {
    ev.preventDefault(); const dt = sm.parentElement, id = dt.dataset.carpeta;
    dt.open = !dt.open; if (!(busqueda.trim() || filtro)) dt.open ? carpetasAbiertas.add(id) : carpetasAbiertas.delete(id);
  });
  C.$('#p-act').onclick = () => viewPanel();
  aplicar();

  // Mientras la pantalla está abierta, se actualiza sola cada 2 minutos (para ver quién está entrenando).
  clearInterval(refresco);
  refresco = setInterval(() => {
    const enInicio = ['', '#/', '#/inicio'].includes(location.hash) && C.view.querySelector('#p-list');
    if (!enInicio) { clearInterval(refresco); return; }
    if (document.visibilityState === 'visible' && document.activeElement?.id !== 'p-buscar') viewPanel().catch(e => console.error(e));
  }, 120000);
}
