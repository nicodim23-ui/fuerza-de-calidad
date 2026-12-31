// Panel del entrenador (Inicio): cómo está cada alumno hoy y en la semana, de un vistazo.
// Lee las sesiones (asignaciones) y el wellness de cada alumno; no guarda nada.
import { ico } from './iconos.js?v=20261231-1642';
import { nombreSaludo, fechaReal, otroDia, diaLocal } from './registro.js?v=20261231-1642';
import { WELLNESS, puntajeWellness, valorWellness } from './alumno.js?v=20261231-1642';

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

// El último wellness, en un número (5 a 25). El detalle de cada día está en el calendario del alumno.
function ultimoWell(well, hoy) {
  const w = (well || []).filter(x => x.fecha <= hoy).slice(-1)[0]; if (!w || w.fecha < addDays(hoy, -13)) return '';
  const p = puntajeWellness(w), d = parseISO(w.fecha), c = p >= 18 ? 'ok' : p >= 13 ? 'warn' : 'bad';
  const malos = w.fecha === hoy ? WELLNESS.filter(q => { const v = valorWellness(w, q); return v && v <= 2; }) : [];
  const nombres = { sueno: 'durmió mal', energia: 'poca energía', cansancio: 'mal recuperado/a', dolor: 'dolor muscular', estres: 'bajo ánimo' };
  return `<span class="pwell ${c}" title="Bienestar del ${C.esc(diaCorto(w.fecha))}/${d.getMonth() + 1}: ${p} de 25 (más alto es mejor)">Bienestar ${p}${w.fecha === hoy ? '' : ` <small>${C.esc(diaCorto(w.fecha))}</small>`}</span>${malos.length ? `<span class="pmalos">${malos.map(q => nombres[q.k]).join(', ')}</span>` : ''}`;
}

// La sesión de hoy en un renglón: el nombre de la rutina queda al apoyar el mouse.
function detalleSesion(s) {
  const x = s.x, r = x.reporte || {}, tit = C.esc((x.rutina?.nombre || 'Rutina') + (s.otro ? ` (la del ${diaCorto(x.fecha)})` : ''));
  const q = r.comentario ? `<q>${C.esc(r.comentario)}</q>` : '';
  if (s.e === 'hecha') return `<li title="${tit}">${C.esc([r.duracion && `${r.duracion} min`, r.rpe && `esfuerzo ${r.rpe}/10`].filter(Boolean).join(', ') || (x.fin ? `Terminó ${hora(x.fin)}` : 'Terminó'))}${msjTxt(x)}${q}</li>`;
  if (s.e === 'nopudo') return `<li title="${tit}">${q || 'No dejó motivo'}</li>`;
  if (s.e === 'entrenando' || s.e === 'sinterminar') {
    const t = seriesTotal(x), h = seriesHechas(x);
    return `<li title="${tit}">${h} de ${t} series, desde las ${hora(x.inicio)}${msjTxt(x)}<span class="pbar" aria-hidden="true"><i style="width:${t ? Math.min(100, h / t * 100) : 0}%"></i></span></li>`;
  }
  return ''; // pendiente: ya lo dice la etiqueta
}

function tarjeta(r, hoy) {
  const a = r.a, est = EST[r.estado];
  const puntos = r.dias.map(d => `<span class="pdot ${d.k}${d.f === hoy ? ' hoy' : ''}" title="${C.esc(cap(diaCorto(d.f)))}${d.n ? '' : ': sin rutina'}"><small>${DIAS[parseISO(d.f).getDay()][0].toUpperCase()}</small><i></i></span>`).join('');
  const avisos = [
    r.lesion && `<span class="ptag ${r.lesion.condicion === 'No puede entrenar' ? 'bad' : 'warn'}">Lesión</span>`,
    r.sinMarcar && `<span class="ptag warn">${r.sinMarcar} sin marcar</span>`,
    !a.alumnoUid && '<span class="ptag" title="No puede marcar sus rutinas hasta que acepte la invitación">Sin cuenta</span>'
  ].filter(Boolean).join('');
  const cuerpo = r.error ? '<p class="psub">No se pudieron cargar sus rutinas.</p>'
    : r.deHoy.length ? (ses => ses ? `<ul class="pses">${ses}</ul>` : '')(r.deHoy.map(detalleSesion).join(''))
    : `<p class="psub"${r.proxima ? ` title="${C.esc(r.proxima.rutina?.nombre || 'Rutina')}"` : ''}>${r.proxima ? `Próxima: ${C.esc(diaCorto(r.proxima.fecha))}` : 'Nada cargado'}</p>`;
  const well = ultimoWell(r.well, hoy);
  return `<li class="pcard est-${r.estado}" data-est="${r.estado}" data-marcar="${r.sinMarcar ? 1 : ''}" data-nom="${C.esc((a.nombre || '').toLowerCase())}">
    <a href="#/calendario/${C.esc(encodeURIComponent(a.id))}" aria-label="Ver el calendario de ${C.esc(a.nombre)}">
      <div class="ptop"><span class="paro" style="--p:${r.semSes ? Math.round(r.hechasSem / r.semSes * 100) : 0}%"><b>${C.esc(initials(a.nombre))}</b></span><span class="name" title="${C.esc(a.nombre)}">${C.esc(a.nombre)}</span></div>
      ${r.estado === 'libre' ? '' : cuerpo}
      <div class="pavisos">${r.estado === 'libre' ? cuerpo : `<span class="pest ${est.c}">${est.t}</span>`}${avisos}${well}</div>
      <div class="pweek" role="img" aria-label="Semana: ${r.hechasSem} de ${r.semSes} sesiones hechas">${puntos}</div>
    </a></li>`;
}

// La semana de todos: un disco de pesas por día, visto de frente. El aro naranja es la parte de las sesiones que ya se hizo.
let cargada = false; // los aros se completan con movimiento una sola vez por apertura, no en cada actualización
function discosSemana(datos, hoy) {
  const lun = lunesDe(hoy), entra = !cargada; cargada = true;
  return `<ul class="pdiscos${entra ? ' entra' : ''}" aria-label="Sesiones de la semana">${Array.from({ length: 7 }, (_, i) => {
    const f = addDays(lun, i), l = datos.flatMap(d => (d.asig || []).filter(x => x.fecha === f)), n = l.length, h = l.filter(x => x.estado === 'hecha').length;
    return `<li class="${f === hoy ? 'hoy' : ''}${n ? '' : ' nada'}" title="${C.esc(cap(diaCorto(f)))}: ${n ? `${h} de ${n} hechas` : 'sin sesiones'}">
      <span class="pdisco" style="--p:${n ? Math.round(h / n * 100) : 0}%;--i:${i}"><b>${n ? `${h}<i>/${n}</i>` : ''}</b></span><small>${DIAS[parseISO(f).getDay()].slice(0, 3)}${n ? `<span class="pde">de ${n}</span>` : ''}</small></li>`;
  }).join('')}</ul>`;
}
// A la derecha del saludo: quiénes están entrenando ahora con su avance o, si no hay nadie, cuándo es el próximo entrenamiento.
function enVivo(res, hoy) {
  const l = res.filter(r => r.estado === 'entrenando');
  if (l.length) return `<div class="pvivo"><p><i class="ppulso" aria-hidden="true"></i>${l.length === 1 ? 'Entrenando ahora' : `${l.length} entrenando ahora`}</p>
    <ul>${l.slice(0, 5).map(r => { const x = r.deHoy.find(d => d.e === 'entrenando').x, t = seriesTotal(x), h = seriesHechas(x), pc = t ? Math.min(100, Math.round(h / t * 100)) : 0;
      return `<li><a href="#/calendario/${C.esc(encodeURIComponent(r.a.id))}" aria-label="${C.esc(r.a.nombre)}: ${h} de ${t} series"><span class="paro" style="--p:${pc}%"><b>${C.esc(initials(r.a.nombre))}</b></span><span>${C.esc(nombreSaludo(r.a))}</span><small>${h}/${t}</small></a></li>`; }).join('')}${l.length > 5 ? `<li class="pmas">y ${l.length - 5} más</li>` : ''}</ul></div>`;
  const prox = res.map(r => r.proxima?.fecha).filter(Boolean).sort()[0]; if (!prox) return '';
  const n = res.filter(r => r.proxima?.fecha === prox).length, d = parseISO(prox);
  return `<div class="pprox"><b>${d.getDate()}</b><p>${n === 1 ? 'Entrena uno' : `Entrenan ${n}`}<br><span>${prox === addDays(hoy, 1) ? 'Mañana' : 'Próximo'}, ${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}</span></p></div>`;
}

// Lo último que reportaron (últimos 7 días): para leer los comentarios sin entrar a cada uno.
function novedades(datos, hoy) {
  const desde = addDays(hoy, -6), items = [];
  for (const { a, asig } of datos) for (const x of asig || []) {
    const f = fechaReal(x); if (f < desde || f > hoy || (x.estado !== 'hecha' && x.estado !== 'no hecha')) continue;
    items.push({ a, x, cuando: x.fin || (x.reporte?.fecha ? x.reporte.fecha + 'T23:59' : x.fecha + 'T12:00') });
  }
  items.sort((p, q) => q.cuando.localeCompare(p.cuando));
  if (!items.length) return '';
  const cuandoTxt = f => f === hoy ? 'hoy' : f === addDays(hoy, -1) ? 'ayer' : diaCorto(f);
  return `<ul class="pnov">${items.slice(0, 10).map(({ a, x }) => {
    const r = x.reporte || {}, hizo = x.estado === 'hecha';
    const datos = hizo ? [r.duracion && `${r.duracion} min`, r.rpe && `esfuerzo ${r.rpe}/10`].filter(Boolean).join(' · ') : '';
    return `<li><a href="#/calendario/${C.esc(encodeURIComponent(a.id))}"><span class="pdot ${hizo ? 'ok' : 'bad'}"><i></i></span>
      <span class="grow"><b>${C.esc(nombreSaludo(a))}</b> ${hizo ? 'hizo' : 'no pudo hacer'} ${C.esc(x.rutina?.nombre || 'la rutina')} <span class="psub">· ${C.esc(cuandoTxt(fechaReal(x)))}${otroDia(x) ? ` (la del ${C.esc(diaCorto(x.fecha))})` : ''}${datos ? ` · ${C.esc(datos)}` : ''}</span>
      ${r.comentario ? `<q>${C.esc(r.comentario)}</q>` : ''}</span></a></li>`;
  }).join('')}</ul>`;
}

let filtro = '', busqueda = '', refresco = null;
// Los integrantes de cada equipo van plegados en su carpeta (como en Alumnos), así se ven los alumnos sueltos.
const carpetasAbiertas = new Set();
export async function viewPanel() {
  C.setNav('inicio'); C.view.className = 'view wide inicio';
  const user = C.getUser(), hoy = C.hoyISO();
  const fecha = cap(`${DIAS[parseISO(hoy).getDay()]} ${parseISO(hoy).getDate()} de ${MESES[parseISO(hoy).getMonth()]}`), titulo = C.head(`Hola, ${primer(user.name)}`, fecha);
  if (!C.view.querySelector('.pheroe')) C.view.innerHTML = `<section class="acero pheroe"><div class="phtxt"><p>${C.esc(fecha)}</p><h1>Hola, ${C.esc(primer(user.name))}</h1><p class="phdia">Cargando cómo vienen tus alumnos…</p></div></section><div class="ihoja"></div>`;
  const [alumnos, grupos] = await Promise.all([C.store.listAlumnos(), C.store.listLib('grupos').catch(() => [])]);
  if (!alumnos.length) {
    C.view.className = 'view wide'; C.view.innerHTML = titulo + C.demoNotice() + `<div class="empty"><p>Todavía no cargaste alumnos. Cuando tengas, acá vas a ver cómo viene cada uno.</p></div>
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
      <summary><span class="pcaras" aria-hidden="true">${ls.slice(0, 4).map(r => `<i>${C.esc(initials(r.a.nombre))}</i>`).join('')}</span><span class="grow"><b>${C.esc(g.nombre)}</b><span class="sub">${ls.length} ${ls.length === 1 ? 'integrante' : 'integrantes'}</span><span class="pcres">${resumen}</span></span></summary>
      <ul class="pgrid">${ls.map(r => tarjeta(r, hoy)).join('')}</ul></details>`;
  }).join('');
  if (filtro && !(filtro === 'marcar' ? sinMarcar : cuenta(filtro))) filtro = '';
  const reportes = novedades(datos, hoy), hechas = cuenta('hecha');
  const estadoDia = !conRutina ? 'Hoy nadie tiene rutina.' : hechas === conRutina ? `Entrenaron todos: ${hechas} de ${conRutina}.`
    : [cuenta('pendiente') && `${cuenta('pendiente')} por entrenar`, hechas && `${hechas} ya ${hechas === 1 ? 'entrenó' : 'entrenaron'}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()).replace(/.$/, c => c + '.');
  const chip = (k, t, n, c = '') => `<button type="button" class="pf ${c}" data-f="${k}" aria-pressed="${filtro === k}">${t} <b>${n}</b></button>`;

  C.view.innerHTML = `
    <section class="acero pheroe" aria-label="Cómo viene el día">
      <img class="phlogo" src="img/logo.webp" alt="">
      <div class="phtxt"><p>${C.esc(fecha)}</p><h1>Hola, ${C.esc(primer(user.name))}</h1>
        <p class="phdia">${C.esc(estadoDia)}${totSem ? ` En la semana van ${hechasSem} de ${totSem} sesiones.` : ''}</p></div>
      <nav class="patajos" aria-label="Herramientas"><a href="#/zapping">${ico('rayo')} Zapping</a><a href="#/estadisticas">${ico('grafico')} Estadísticas</a><a href="#/evaluaciones">${ico('regla')} Evaluar</a></nav>
      ${discosSemana(datos, hoy)}
      ${enVivo(res, hoy)}
    </section>
    <div class="ihoja">${C.demoNotice()}
    ${avisoSinRutina(datos, equipos, enEquipo, hoy)}
    <div class="playout${reportes ? '' : ' solo'}">
      <section class="pmain">
        <div class="phead"><h2>Tus alumnos</h2>
          <input id="p-buscar" type="search" placeholder="Buscar alumno" aria-label="Buscar alumno" value="${C.esc(busqueda)}">
          <a class="btn small" href="#/alumnos/nuevo">+ Agregar alumno</a></div>
        <div class="pfiltros" role="group" aria-label="Filtrar por cómo están hoy">${chip('', 'Todos', res.length)}${ORDEN.filter(cuenta).map(k => chip(k, EST[k].f, cuenta(k), EST[k].c)).join('')}${sinMarcar ? chip('marcar', 'Sin marcar', sinMarcar, 'warn') : ''}</div>
        <div id="p-list">${sueltos.length ? `<ul class="pgrid">${sueltos.map(r => tarjeta(r, hoy)).join('')}</ul>` : ''}${carpetas}</div>
        <p class="hint" id="p-vacio" hidden>No hay alumnos que coincidan.</p>
        <p class="hint pley">${[['ok', 'hecha'], ['bad', 'no pudo'], ['gold', 'pendiente'], ['miss', 'pasó sin marcar'], ['', 'sin rutina']].map(([c, t]) => `<span><span class="pdot ${c}"><i></i></span> ${t}</span>`).join('')}
          <button class="linkbtn" type="button" id="p-act">Actualizar</button></p>
      </section>
      ${reportes ? `<aside class="panel pside"><h2>Últimos reportes</h2>${reportes}</aside>` : ''}
    </div></div>`;

  const aplicar = () => {
    busqueda = C.$('#p-buscar').value || ''; const q = busqueda.trim().toLowerCase();
    let vis = 0;
    C.view.querySelectorAll('#p-list .pgrid > li').forEach(li => { li.hidden = (filtro === 'marcar' ? !li.dataset.marcar : filtro && li.dataset.est !== filtro) || !li.dataset.nom.includes(q); if (!li.hidden) vis++; });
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
