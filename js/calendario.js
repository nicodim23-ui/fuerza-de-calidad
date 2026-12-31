// Calendario: panel de rutinas por alumno, grupo o equipo, con vistas Día, Semana y Mes.
// Las sesiones son asignaciones guardadas dentro de cada alumno (alumnos/{id}/asignaciones).
// En un grupo o equipo cada integrante recibe su copia, con los campos "grupo" y "lote":
// el lote une las copias de una misma sesión para mostrarlas, editarlas o quitarlas juntas.
// Si a una integrante se le cambia su copia desde su calendario, queda "adaptada": los cambios
// que se hagan después desde el grupo no la pisan (para rehabilitaciones o casos particulares).
import { ico } from './iconos.js?v=20261231-0103';
import { WELLNESS, puntajeWellness, valorWellness } from './alumno.js?v=20261231-0103';
import * as Bib from './biblioteca.js?v=20261231-0103';
import { hechoEn, kilos as kilosDe, filasDe as seriesDe, maxKg, kgTxt, fechaReal, otroDia } from './registro.js?v=20261231-0103';
import * as Carp from './carpetas.js?v=20261231-0103';
import { usarEjercicios, elegirEjercicio, attrsElegir, elegirBloques, hayBloques } from './elegir.js?v=20261231-0103';

let C;
let rutinaPre = null;
export const preseleccionarRutina = id => { rutinaPre = id; };

/* ---------- Utilidades ---------- */
// Colores de los bloques (por orden dentro de la sesión): salen de la paleta del logo y se suman tres para distinguir.
const BLOQUE_COLORES = ['#E66923', '#4FB286', '#5B9BD5', '#DBA74F', '#A77BD6', '#9A9DA3'];
const colorB = i => BLOQUE_COLORES[i % BLOQUE_COLORES.length];
const DOW = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const hoyISO = () => toISO(new Date());
const lunesDe = iso => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const fechaLarga = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCorta = iso => { const d = parseISO(iso); return `${DIAS[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}`; };
const limpio = o => JSON.parse(JSON.stringify(o ?? null));
const enc = encodeURIComponent;
const ESTADOS = { pendiente: ['Pendiente', 'gold'], hecha: ['Hecha', 'ok'], 'no hecha': ['No hecha', 'bad'] };
const MODOS = { alumnos: 'Alumnos', grupos: 'Grupos', equipos: 'Equipos' };
const TIPO = { grupos: 'grupo', equipos: 'equipo' };
const tipoDe = g => g.tipo || 'grupo';
const REPETIR = [1, 2, 3, 4, 6, 8];

// Lo que se elige se recuerda mientras la app está abierta.
const S = { ref: null, vista: null, progDia: null, filtro: new Set(Object.keys(ESTADOS)), sel: 0, cerrados: new Set() };

export function initCalendario(ctx) {
  C = ctx;
  // Ctrl/Cmd + Z deshace y Ctrl/Cmd + Shift + Z rehace, solo en el calendario y fuera de los casilleros.
  document.addEventListener('keydown', ev => {
    if (!atajo || !location.hash.startsWith('#/calendario') || !(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'z') return;
    if (ev.target.closest?.('input, textarea, select')) return;
    ev.preventDefault(); atajo(ev.shiftKey ? 'redo' : 'undo');
  });
}
let atajo = null;

/* ---------- Prescripción y números de una sesión ---------- */
const CAMPOS = [['reps', 'Reps', 'text'], ['carga', 'KG', 'decimal'], ['rpe', 'RPE', 'decimal'], ['rir', 'RIR', 'numeric'], ['tempo', 'Tempo', 'text']];
const nSeries = v => { const n = Number(v); if (n) return n; const m = String(v || '').match(/x\s*(\d+)/i); return m ? Number(m[1]) : 0; };

// Una fila por serie con reps, KG, RPE, RIR y tempo. Si las reps o la carga vienen como "10-8-6", se separan.
function filasDe(e, minimo = 1) {
  if (e.filas?.length) return e.filas.map(f => Object.fromEntries(CAMPOS.map(([k]) => [k, String(f[k] ?? (k === 'reps' || k === 'carga' ? '' : e[k] ?? ''))])));
  const n = nSeries(e.series) || minimo;
  const partes = k => {
    const v = String(e[k] ?? '');
    if (k !== 'tempo' && n > 1) { const p = v.split('-').map(x => x.trim()); if (p.length === n) return p; }
    return Array(n).fill(v);
  };
  const cols = Object.fromEntries(CAMPOS.map(([k]) => [k, partes(k)]));
  return Array.from({ length: n }, (_, i) => Object.fromEntries(CAMPOS.map(([k]) => [k, cols[k][i]])));
}
// Guarda las filas en el ejercicio: si todas las series son iguales queda como siempre (series, reps, carga…);
// si cambian, además se guarda la lista "filas", que también entienden el resumen y la planilla.
// Un casillero vacío repite el de la serie anterior.
function guardarFilas(e, f, seriesTxt) {
  f = f.map(x => ({ ...x }));
  f.forEach((x, i) => { if (i) for (const [k] of CAMPOS) if (String(x[k] ?? '').trim() === '') x[k] = f[i - 1][k]; });
  const val = k => f.map(x => String(x[k] ?? '').trim());
  const uni = k => { const v = val(k); return v.every(x => x === v[0]) ? v[0] : null; };
  const distintas = CAMPOS.some(([k]) => uni(k) === null);
  e.series = seriesTxt ?? f.length;
  for (const [k] of CAMPOS) e[k] = uni(k) ?? (k === 'tempo' ? val(k)[0] : val(k).join('-'));
  if (distintas) e.filas = f.map(x => Object.fromEntries(CAMPOS.map(([k]) => [k, String(x[k] ?? '').trim()]))); else delete e.filas;
  delete e.sem;
  return e;
}
const presc = e => {
  if (e.filas?.length) { const r = e.filas.map(f => f.reps); return `${e.filas.length}×${new Set(r).size === 1 ? r[0] : r.join('-')}`; }
  const s = e.series ?? '', r = e.reps ?? '';
  let t = (s !== '' && !isNaN(Number(s))) ? `${s}×${r}` : [s, r].filter(x => x !== '').join(' ');
  if (e.carga) t += ` · ${e.carga}`;
  return t;
};
// "2 x 12 kg" cuenta 24; "16 kg" cuenta 16. Las repeticiones por tiempo ("30 s") no suman volumen.
const kilos = v => { const t = String(v ?? '').replace(',', '.'), m = t.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i); if (m) return m[1] * m[2]; const n = parseFloat(t); return isNaN(n) ? 0 : n; };
const repsNum = v => /\d\s*(s|seg|min|")/i.test(String(v ?? '')) ? 0 : (parseFloat(String(v ?? '').replace(',', '.')) || 0);

// Series, reps, minutos, volumen (kg × reps), RPE promedio y carga planificada (minutos × RPE).
function metricas(r) {
  const base = Bib.resumenRutina(r || {}); let vol = 0; const rpes = [], porBloque = [];
  (r?.bloques || []).forEach((b, bi) => {
    let sb = 0;
    for (const e of b.ejercicios || []) {
      const f = filasDe(e), lados = e.porLado ? 2 : 1; sb += f.length;
      for (const x of f) { vol += repsNum(x.reps) * kilos(x.carga) * lados; if (Number(x.rpe)) rpes.push(Number(x.rpe)); }
    }
    porBloque[bi] = sb;
  });
  const rpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0;
  return { series: base.series, reps: base.reps, minutos: base.minutos, vol: Math.round(vol), rpe, carga: Math.round(base.minutos * rpe), porBloque };
}
function sumar(ms) {
  const t = { series: 0, reps: 0, minutos: 0, vol: 0, carga: 0, porBloque: [] };
  ms.forEach(m => { ['series', 'reps', 'minutos', 'vol', 'carga'].forEach(k => { t[k] += m[k]; }); m.porBloque.forEach((v, i) => { t.porBloque[i] = (t.porBloque[i] || 0) + v; }); });
  return t;
}

/* ---------- Destinos: un alumno, un grupo o un equipo ---------- */
const destAlumno = a => ({ tipo: 'alumno', id: a.id, nombre: a.nombre, miembros: [a.id] });
const destGrupo = g => ({ tipo: tipoDe(g), id: g.id, nombre: g.nombre, miembros: g.alumnos || [], grupo: g });
const hashDe = d => d.tipo === 'alumno' ? `#/calendario/${enc(d.id)}` : `#/calendario/grupo/${enc(d.id)}`;

// Si una sesión quitada se vuelve a poner (deshacer), queda con otro id: se anota el cambio.
const REMAP = new Map();
const real = id => { while (REMAP.has(id)) id = REMAP.get(id); return id; };
const sinMeta = x => { const { id, creado, entrenador, ...resto } = x; return limpio(resto); };

async function cargarSesiones(d) {
  if (d.tipo === 'alumno') {
    return (await C.store.listAsignaciones(d.id)).map(x => ({ key: x.id, fecha: x.fecha, rutina: x.rutina || {}, rutinaId: x.rutinaId || '', estado: x.estado || 'pendiente', registro: x.registro || null, reporte: x.reporte || null, refs: [{ a: d.id, x }] }));
  }
  const listas = await Promise.all(d.miembros.map(a => C.store.listAsignaciones(a).then(l => l.map(x => ({ a, x }))).catch(() => [])));
  const lotes = new Map();
  listas.flat().filter(({ x }) => x.grupo === d.id).forEach(r => {
    const k = r.x.lote || r.x.id;
    if (!lotes.has(k)) lotes.set(k, { key: k, fecha: r.x.fecha, rutina: r.x.rutina || {}, rutinaId: r.x.rutinaId || '', refs: [] });
    lotes.get(k).refs.push(r);
  });
  return [...lotes.values()].map(s => {
    s.grupal = true;
    s.adaptadas = s.refs.filter(r => r.x.adaptada);
    const base = s.refs.find(r => !r.x.adaptada); if (base) { s.rutina = base.x.rutina || {}; s.rutinaId = base.x.rutinaId || ''; }
    const es = s.refs.map(r => r.x.estado || 'pendiente');
    s.hechas = es.filter(e => e === 'hecha').length;
    s.estado = es.every(e => e === 'hecha') ? 'hecha' : es.includes('pendiente') ? 'pendiente' : 'no hecha';
    return s;
  }).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* ---------- Cambios con deshacer y rehacer ---------- */
const H = { key: '', undo: [], redo: [] };
const historial = d => { const k = d.tipo + ':' + d.id; if (H.key !== k) Object.assign(H, { key: k, undo: [], redo: [] }); };
function registrar(desc, undo, redo) { H.undo.push({ desc, undo, redo }); if (H.undo.length > 40) H.undo.shift(); H.redo = []; }

async function agregar(d, items) {
  const refs = [];
  if (d.tipo === 'alumno') { (await C.store.addAsignaciones(d.id, items.map(limpio))).forEach(x => refs.push({ a: d.id, id: x.id })); return refs; }
  const conLote = items.map(x => ({ ...x, grupo: d.id, lote: C.uid() }));
  for (const a of d.miembros) (await C.store.addAsignaciones(a, conLote.map(limpio))).forEach(x => refs.push({ a, id: x.id }));
  return refs;
}
const borrar = async refs => { for (const r of refs) await C.store.deleteAsignacion(r.a, real(r.id)); };
async function reponer(snap) {
  for (const s of snap) { const [n] = await C.store.addAsignaciones(s.a, [limpio(s.data)], false); REMAP.set(real(s.id), n.id); }
}

async function accAgregar(d, items, desc) {
  const refs = await agregar(d, items);
  registrar(desc, () => borrar(refs), async () => {
    const nuevos = await agregar(d, items);
    refs.forEach((r, i) => { if (nuevos[i]) REMAP.set(real(r.id), nuevos[i].id); });
  });
  return refs.length;
}
async function accQuitar(s) {
  const snap = s.refs.map(r => ({ a: r.a, id: r.x.id, data: sinMeta(r.x) }));
  await borrar(snap);
  registrar('Quitar sesión', () => reponer(snap), () => borrar(snap));
}
async function accActualizar(s, cambios, desc) {
  const defecto = { estado: 'pendiente', rutina: {}, rutinaId: '', adaptada: false };
  let refs = s.refs;
  if ('rutina' in cambios) {
    // Desde el grupo no se tocan las copias adaptadas; desde el calendario de una integrante, su copia queda adaptada.
    if (s.grupal) refs = refs.filter(r => !r.x.adaptada);
    else if (refs.length === 1 && refs[0].x.lote) cambios = { ...cambios, adaptada: true };
  }
  const antes = refs.map(r => ({ a: r.a, id: r.x.id, datos: limpio(Object.fromEntries(Object.keys(cambios).map(k => [k, r.x[k] ?? defecto[k] ?? '']))) }));
  const aplicar = async lista => { for (const v of lista) await C.store.updateAsignacion(v.a, { id: real(v.id), ...limpio(v.datos) }); };
  const despues = antes.map(v => ({ ...v, datos: cambios }));
  await aplicar(despues);
  registrar(desc, () => aplicar(antes), () => aplicar(despues));
}

/* ---------- Editar en planilla la sesión de un grupo o equipo ---------- */
export async function viewSesionGrupo(gid, key) {
  const g = (await C.store.listLib('grupos')).find(x => x.id === gid), d = g && destGrupo(g);
  const sesiones = d ? await cargarSesiones(d) : [], s = sesiones.find(x => x.key === key);
  if (!s) { C.toast('No se encontró esa sesión.'); location.replace(d ? hashDe(d) : '#/calendario'); return; }
  historial(d);
  const n = s.refs.length - s.adaptadas.length, ad = s.adaptadas.length;
  await Bib.planillaGrupo({ s, sesiones, nombre: d.nombre, volverHref: hashDe(d), guardar: r => accActualizar(s, { rutina: r }, 'Editar bloques'),
    nota: `Los cambios son solo para esta sesión y le llegan a ${n === 1 ? 'un integrante' : `los ${n} integrantes`}${ad ? `; ${ad === 1 ? 'una sesión adaptada no cambia' : `${ad} sesiones adaptadas no cambian`}` : ''}. La rutina de la biblioteca no cambia.` });
}

/* ---------- Pantalla ---------- */
export async function viewCalendario(p1 = '', p2 = '') {
  C.setNav('calendario'); C.view.className = 'view wide calcomp';
  C.view.innerHTML = C.head('Calendario') + `<p class="hint">Cargando…</p>`;
  const [alumnos, rutinas, grupos, apoyo, regsCarp] = await Promise.all([
    C.store.listAlumnos(), C.store.listRutinas(), C.store.listLib('grupos').catch(() => []), Bib.cargarApoyo().catch(() => ({ ejLib: [] })), C.store.getCarpetasRutinas().then(l => l || []).catch(() => [])]);
  let M = MODOS[p1] ? p1 : p1 === 'grupo' ? null : 'alumnos', d = null;
  if (p1 === 'grupo') { const g = grupos.find(x => x.id === p2); M = g && tipoDe(g) === 'equipo' ? 'equipos' : 'grupos'; if (g) d = destGrupo(g); }
  if (M === 'alumnos') { const a = alumnos.find(x => x.id === p1) || alumnos[0]; if (a) d = destAlumno(a); }
  else if (!d) { const g = grupos.find(x => tipoDe(x) === TIPO[M]); if (g) d = destGrupo(g); }
  const misGrupos = grupos.filter(g => tipoDe(g) === TIPO[M]);
  if (!S.ref) S.ref = hoyISO();
  if (!S.vista) S.vista = matchMedia('(min-width: 900px)').matches ? 'mes' : 'semana';
  let ses = d ? await cargarSesiones(d) : [];
  // Wellness del alumno (solo en el calendario de un alumno).
  let well = d?.tipo === 'alumno' ? await C.store.listWellness(d.id).catch(() => []) : [];
  if (d) historial(d);
  const preRut = rutinas.find(r => r.id === rutinaPre) || null; rutinaPre = null;
  let hoja = null;
  // La carpeta de rutinas de este alumno: va primera al asignar desde la biblioteca.
  const suCarpeta = d?.tipo === 'alumno' ? Carp.carpetaDeAlumno(alumnos.find(a => a.id === d.id) || { id: d.id, nombre: d.nombre }, regsCarp) : '';
  const A = d?.tipo === 'alumno' ? enc(d.id) : '';
  const esGrupo = d && d.tipo !== 'alumno';
  // Video del ejercicio; si la sesión no lo tiene, el del ejercicio de la biblioteca con el mismo nombre.
  const videoDe = e => e.video || apoyo.ejLib.find(x => x.id && x.id === e.ejercicioId)?.video || apoyo.ejLib.find(x => x.nombre.toLowerCase() === (e.nombre || '').toLowerCase())?.video || '';
  // Miniatura: si hay video, se toca y se abre el video.
  const miniatura = (e, ref) => { const v = videoDe(e); return v ? `<button type="button" class="dthumb" data-video="${ref}" aria-label="Ver video de ${C.esc(e.nombre || 'ejercicio')}">${Bib.thumb({ ...e, video: v })}<span class="play" aria-hidden="true">▶</span></button>` : Bib.thumb(e); };
  const palabra = M === 'equipos' ? 'equipo' : 'grupo';

  const recargar = async () => { ses = await cargarSesiones(d); };
  const ir = hash => { if (location.hash === hash) viewCalendario(...hash.split('/').slice(2).map(decodeURIComponent)); else location.hash = hash; };

  function rango() {
    if (S.vista === 'dia') return { ini: S.ref, fin: S.ref, mes: -1, titulo: `${cap(fechaLarga(S.ref))} ${parseISO(S.ref).getFullYear()}` };
    if (S.vista === 'semana') {
      const ini = lunesDe(S.ref), fin = addDays(ini, 6), a = parseISO(ini), b = parseISO(fin);
      const titulo = a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]}` : `${a.getDate()} de ${MESES[a.getMonth()].slice(0, 3)}. al ${b.getDate()} de ${MESES[b.getMonth()].slice(0, 3)}.`;
      return { ini, fin, mes: -1, titulo };
    }
    if (S.vista === 'prog') {
      const l = lunesDe(S.ref), ini = addDays(l, -14), fin = addDays(l, 20), a = parseISO(ini), b = parseISO(fin);
      return { ini, fin, mes: -1, titulo: `${a.getDate()} ${MESES[a.getMonth()].slice(0, 3)} al ${b.getDate()} ${MESES[b.getMonth()].slice(0, 3)}` };
    }
    const x = parseISO(S.ref), y = x.getFullYear(), m = x.getMonth();
    return { ini: lunesDe(toISO(new Date(y, m, 1))), fin: addDays(lunesDe(toISO(new Date(y, m + 1, 0))), 6), mes: m, titulo: `${cap(MESES[m])} ${y}` };
  }
  const mover = dir => {
    const x = parseISO(S.ref);
    S.ref = S.vista === 'dia' ? addDays(S.ref, dir) : S.vista === 'semana' || S.vista === 'prog' ? addDays(S.ref, 7 * dir) : toISO(new Date(x.getFullYear(), x.getMonth() + dir, 1));
  };
  const visibles = lista => lista.filter(s => S.filtro.has(s.estado));
  const hechasTxt = s => esGrupo ? `${s.hechas}/${s.refs.length} hechas` : '';

  /* ----- Barra de arriba ----- */
  function barraHtml() {
    const tabs = `<nav class="modos" aria-label="Ver el calendario de">${Object.entries(MODOS).map(([k, t]) => `<a href="#/calendario/${k === 'alumnos' ? '' : k}"${k === M ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
    if (!d) return tabs;
    const { ini, fin, titulo } = rango();
    const opciones = M === 'alumnos' ? alumnos.map(a => [a.id, a.nombre]) : misGrupos.map(g => [g.id, `${g.nombre} (${(g.alumnos || []).length})`]);
    const enRango = ses.filter(s => s.fecha >= ini && s.fecha <= fin);
    const prevTxt = { dia: 'Día anterior', semana: 'Semana anterior', prog: 'Una semana antes', mes: 'Mes anterior' }[S.vista], nextTxt = { dia: 'Día siguiente', semana: 'Semana siguiente', prog: 'Una semana después', mes: 'Mes siguiente' }[S.vista];
    const u = H.undo[H.undo.length - 1], r = H.redo[H.redo.length - 1];
    return tabs + `
      <div class="caltool">
        <div class="field calal"><label for="c-dest">${M === 'alumnos' ? 'Alumno' : cap(palabra)}</label><select id="c-dest">${opciones.map(([v, t]) => `<option value="${C.esc(v)}" ${v === d.id ? 'selected' : ''}>${C.esc(t)}</option>`).join('')}</select></div>
        ${esGrupo ? `<div class="rowbtns"><button class="btn small" type="button" data-grupo="editar">Integrantes</button><button class="btn small ghost" type="button" data-grupo="nuevo">+ ${cap(palabra)}</button></div>` : `<a class="btn small" href="#/estadisticas/${A}">Estadísticas</a>`}
        <div class="calnav"><button class="btn small ghost" type="button" id="c-prev" aria-label="${prevTxt}">‹</button>
          <h2>${C.esc(titulo)}</h2><button class="btn small ghost" type="button" id="c-next" aria-label="${nextTxt}">›</button>
          <button class="btn small" type="button" id="c-hoy">Hoy</button></div>
        <div class="deshacer"><button class="btn small ghost" type="button" data-hist="undo" ${u ? '' : 'disabled'} title="${u ? `Deshacer: ${C.esc(u.desc)}` : 'Nada para deshacer'}" aria-label="${u ? `Deshacer: ${C.esc(u.desc)}` : 'Deshacer'}">↶</button>
          <button class="btn small ghost" type="button" data-hist="redo" ${r ? '' : 'disabled'} title="${r ? `Rehacer: ${C.esc(r.desc)}` : 'Nada para rehacer'}" aria-label="${r ? `Rehacer: ${C.esc(r.desc)}` : 'Rehacer'}">↷</button></div>
        <div class="seg" role="group" aria-label="Vista">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['prog', 'Progresión']].map(([v, t]) => `<button type="button" data-vista="${v}" aria-pressed="${S.vista === v}">${t}</button>`).join('')}</div>
      </div>
      <fieldset class="filtros"${S.vista === 'prog' ? ' hidden' : ''}><legend>Mostrar</legend>
        ${Object.entries(ESTADOS).map(([k, [t, c]]) => `<label class="chip"><input type="checkbox" data-filtro="${k}" ${S.filtro.has(k) ? 'checked' : ''}><span><i class="${c}"></i>${t} <b>${enRango.filter(s => s.estado === k).length}</b></span></label>`).join('')}
      </fieldset>
      ${preRut ? `<p class="notice">Para asignar <strong>${C.esc(preRut.nombre)}</strong>, tocá <b>Biblioteca</b> en el día en que arranca.</p>` : ''}`;
  }

  /* ----- Semana y mes ----- */
  function sesionHtml(s) {
    const r = s.rutina || {}, m = metricas(r), [est, ec] = ESTADOS[s.estado] || ESTADOS.pendiente;
    const ejs = (r.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map((e, ei) => `<li style="--bc:${colorB(bi)}"${e.junto ? ' class="junto"' : ''} title="${C.esc(b.nombre || `Bloque ${bi + 1}`)}">
      <span class="en">${Bib.codigoHtml(r.bloques, bi, ei)}${C.esc(e.nombre)}</span><span class="ep">${C.esc(presc(e))}</span></li>`)).join('');
    return `<article class="ses">
      <div class="sestop"><i class="est ${ec}" title="${est}"></i><b class="sesnom">${C.esc(r.nombre || 'Sesión')}</b>
        <span class="mini">${m.series} series · ${m.minutos}'${hechasTxt(s) ? ` · ${hechasTxt(s)}` : ''}${s.adaptadas?.length ? ` · ${s.adaptadas.length} ${s.adaptadas.length === 1 ? 'adaptada' : 'adaptadas'}` : ''}${!esGrupo && s.refs[0]?.x.adaptada ? ' · <span class="pill gold">Adaptada</span>' : ''}</span></div>
      <button class="ejs" type="button" data-dia="${s.fecha}" aria-label="Abrir ${C.esc(r.nombre || 'sesión')} en la vista Día"><ul>${ejs || '<li><span class="en">Sin ejercicios</span></li>'}</ul></button>
      <div class="sesacc"><button class="btn mini" type="button" data-dia="${s.fecha}">Editar</button>
        <button class="btn mini" type="button" data-copiar="${C.esc(s.key)}">Copiar</button>
        <button class="btn mini ghost" type="button" data-quitar="${C.esc(s.key)}">Quitar</button></div>
    </article>`;
  }
  // Bloques para insertar en una sesión: los guardados y los de las rutinas.
  const bloquesLib = apoyo.bloquesLib || [], conBloques = hayBloques(bloquesLib, rutinas);
  const accionesDia = iso => `<div class="diaacc">${esGrupo ? `<button class="btn mini" type="button" data-nueva="${iso}">+ Nueva</button>` : `<a class="btn mini" href="#/sesion/${A}/${iso}/nueva">+ Nueva</a>`}<button class="btn mini" type="button" data-bib="${iso}">Biblioteca</button></div>`;

  function gridHtml() {
    const { ini, fin, mes } = rango(), hoy = hoyISO();
    const porDia = {}; visibles(ses).forEach(s => { (porDia[s.fecha] = porDia[s.fecha] || []).push(s); });
    let maxB = 0, celdas = '';
    for (let iso = ini; iso <= fin; iso = addDays(iso, 1)) {
      const x = parseISO(iso), lista = porDia[iso] || [], fuera = mes >= 0 && x.getMonth() !== mes;
      if (!fuera) lista.forEach(s => { maxB = Math.max(maxB, (s.rutina?.bloques || []).length); });
      const cls = ['dia', iso === hoy && 'hoy', iso < hoy && 'pasado', fuera && 'fuera', !lista.length && 'libre'].filter(Boolean).join(' ');
      celdas += `<section class="${cls}" aria-label="${C.esc(cap(fechaLarga(iso)))}">
        <div class="diatop"><button type="button" class="dn" data-dia="${iso}" aria-label="Ver el ${C.esc(fechaLarga(iso))}">${x.getDate()}</button><span class="dw">${DOW[(x.getDay() + 6) % 7]}${fuera ? ` · ${MESES[x.getMonth()]}` : ''}</span></div>
        ${lista.map(sesionHtml).join('')}
        ${lista.length ? '' : '<p class="libretxt">Libre</p>'}
        ${accionesDia(iso)}
      </section>`;
    }
    return `<div class="dows" aria-hidden="true">${DOW.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="panelcal ${S.vista}">${celdas}</div>
      ${maxB ? `<p class="legend bloques">${Array.from({ length: Math.min(maxB, BLOQUE_COLORES.length) }, (_, i) => `<span><i style="background:${colorB(i)}"></i>${i + 1}.º bloque</span>`).join('')}</p>` : ''}`;
  }

  /* ----- Progresión: ejercicios en filas, semanas en columnas ----- */
  // En cada casillero va lo que levantó (si lo cargó) o lo indicado; la diferencia es contra la semana anterior que tenga kilos.
  function progHtml() {
    const lun = lunesDe(S.ref), sem = [-2, -1, 0, 1, 2].map(k => addDays(lun, 7 * k)), estaSem = lunesDe(hoyISO());
    const enRango = ses.filter(s => s.fecha >= sem[0] && s.fecha <= addDays(sem[4], 6));
    const dows = [...new Set(enRango.map(s => (parseISO(s.fecha).getDay() + 6) % 7))].sort();
    if (S.progDia != null && !dows.includes(S.progDia)) S.progDia = null;
    const filas = new Map();
    enRango.filter(s => S.progDia == null || (parseISO(s.fecha).getDay() + 6) % 7 === S.progDia).forEach(s => {
      const c = sem.indexOf(lunesDe(s.fecha));
      hechoEn(s).forEach(h => {
        if (!h.k) return;
        const f = filas.get(h.k) || { nombre: h.nombre, orden: h.bi * 100 + h.ei, bi: h.bi, celdas: [] }; filas.set(h.k, f);
        const real = maxKg(h.series), plan = seriesDe(h.e).reduce((m, x) => Math.max(m, kilosDe(x.carga)), 0), kg = real || plan;
        const v = { fecha: s.fecha, e: h.e, kg, hecho: !!h.series.length, n: h.series.length, reps: h.series.map(x => x.reps).filter(Boolean) };
        // Si lo hace más de una vez en la semana, queda el día con más kilos.
        const y = f.celdas[c]; if (!y || (v.hecho && !y.hecho) || (v.hecho === y.hecho && v.kg > y.kg)) f.celdas[c] = v;
      });
    });
    const lista = [...filas.values()].sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
    const celda = (f, c) => {
      const v = f.celdas[c]; if (!v) return '<td class="vacia">—</td>';
      let prev = null; for (let k = c - 1; k >= 0; k--) if (f.celdas[k]?.kg) { prev = f.celdas[k]; break; }
      const dif = v.kg && prev ? v.kg - prev.kg : 0, plan = presc({ ...v.e, carga: '' });
      const txt = v.hecho ? (v.reps.length ? `${v.n}×${new Set(v.reps).size === 1 ? v.reps[0] : v.reps.join('-')}` : `${v.n} series`) : plan;
      return `<td class="${sem[c] === estaSem ? 'act' : ''}"><button type="button" data-dia="${v.fecha}" aria-label="${C.esc(f.nombre)}, ${C.esc(fechaLarga(v.fecha))}: abrir el día">
        <b>${C.esc(txt)}</b><span>${v.kg ? `${kgTxt(v.kg)} kg` : 'Sin peso'}</span>
        ${dif ? `<em class="${dif > 0 ? 'sube' : 'baja'}">${dif > 0 ? '▲ +' : '▼ −'}${kgTxt(Math.abs(dif))} kg</em>` : ''}
        <small>${v.hecho ? '✓ Lo hizo' : v.fecha < hoyISO() ? 'Sin cargar' : 'Indicado'}</small></button></td>`;
    };
    return `<div class="chips progdias" role="group" aria-label="Día de la semana"><button type="button" class="chip-btn" data-pdia="" aria-pressed="${S.progDia == null}">Toda la semana</button>
        ${dows.map(k => `<button type="button" class="chip-btn" data-pdia="${k}" aria-pressed="${S.progDia === k}">${DOW[k]}</button>`).join('')}</div>
      ${lista.length ? `<div class="progwrap" tabindex="0" role="region" aria-label="Progresión por semana"><table class="prog"><thead><tr><th scope="col">Ejercicio</th>
        ${sem.map(l => { const n = Math.round((parseISO(l) - parseISO(estaSem)) / 6048e5), a = parseISO(l); return `<th scope="col" class="${n ? '' : 'act'}">${a.getDate()}/${a.getMonth() + 1}<small>${n === 0 ? 'Esta semana' : n > 0 ? `+${n} sem` : `−${-n} sem`}</small></th>`; }).join('')}</tr></thead>
        <tbody>${lista.map(f => `<tr><th scope="row" style="--bc:${colorB(f.bi)}">${C.esc(f.nombre)}</th>${sem.map((_, c) => celda(f, c)).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="hint">Muestra el peso más alto de cada semana y cuánto cambió contra la anterior. Tocá un casillero para abrir ese día y ajustarlo.</p>`
      : '<div class="panel"><p class="hint">No hay ejercicios en estas semanas. Movete con las flechas de arriba.</p></div>'}`;
  }

  /* ----- Día ----- */
  const delDia = () => visibles(ses.filter(s => s.fecha === S.ref));
  const ejsDelDia = () => delDia().flatMap(s => (s.rutina?.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map((e, ei) => ({ s, bi, ei, e }))));

  // Los otros días de la misma semana (lunes a domingo) que tienen sesiones, para no repetir ejercicios.
  const nombreN = e => (e.nombre || '').trim().toLowerCase();
  function otrosDias() {
    const ini = lunesDe(S.ref), dias = [];
    for (let k = 0; k < 7; k++) {
      const f = addDays(ini, k); if (f === S.ref) continue;
      const lista = visibles(ses.filter(s => s.fecha === f)); if (lista.length) dias.push({ fecha: f, lista });
    }
    return dias;
  }
  // Nombre del ejercicio → días de la semana en que también aparece.
  function repetidos() {
    const m = new Map();
    otrosDias().forEach(({ fecha, lista }) => lista.forEach(s => (s.rutina?.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => {
      const k = nombreN(e); if (!k) return; const l = m.get(k) || []; if (!l.includes(fecha)) l.push(fecha); m.set(k, l);
    }))));
    return m;
  }
  const diaCorto = f => { const x = parseISO(f); return `${DIAS[x.getDay()].slice(0, 3)} ${x.getDate()}`; };

  function semanaHtml() {
    const dias = otrosDias(), hoyN = new Set(delDia().flatMap(s => (s.rutina?.bloques || []).flatMap(b => (b.ejercicios || []).map(nombreN))));
    const ini = lunesDe(S.ref);
    const tira = Array.from({ length: 7 }, (_, k) => { const f = addDays(ini, k), n = visibles(ses.filter(s => s.fecha === f)).length;
      return `<button type="button" class="tdia${f === S.ref ? ' actual' : ''}${n ? ' con' : ''}" data-dia="${f}" aria-label="${C.esc(cap(fechaLarga(f)))}${n ? `, ${n} ${n === 1 ? 'sesión' : 'sesiones'}` : ', libre'}"${f === S.ref ? ' aria-current="date"' : ''}>${DOW[k].slice(0, 2)}<b>${parseISO(f).getDate()}</b></button>`; }).join('');
    const nRep = dias.reduce((a, { lista }) => a + lista.reduce((b, s) => b + (s.rutina?.bloques || []).reduce((c, bl) => c + (bl.ejercicios || []).filter(e => hoyN.has(nombreN(e))).length, 0), 0), 0);
    return `<div class="histop"><h3>El resto de la semana</h3></div>
      <div class="tira">${tira}</div>
      ${dias.length ? `${nRep ? `<p class="aviso">${ico('alerta')} ${nRep} ${nRep === 1 ? 'ejercicio se repite' : 'ejercicios se repiten'} con este día (marcados en dorado).</p>` : '<p class="hint">Ningún ejercicio de este día se repite en el resto de la semana.</p>'}
        <div class="otros">${dias.map(({ fecha, lista }) => `<section class="odia">
          <button type="button" class="ofecha" data-dia="${fecha}">${C.esc(cap(diaCorto(fecha)))}<span class="mini">Abrir ›</span></button>
          ${lista.map(s => `${lista.length > 1 || s.rutina?.nombre ? `<p class="onom">${C.esc(s.rutina?.nombre || 'Sesión')}</p>` : ''}
            <ul>${(s.rutina?.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map(e => `<li style="--bc:${colorB(bi)}" class="${hoyN.has(nombreN(e)) ? 'rep' : ''}"><span class="en">${C.esc(e.nombre)}</span><span class="ep">${C.esc(presc(e))}</span></li>`)).join('') || '<li><span class="en">Sin ejercicios</span></li>'}</ul>`).join('')}
        </section>`).join('')}</div>`
      : '<p class="hint">No hay otros días con sesiones esta semana.</p>'}`;
  }

  // Lo que el alumno cargó en un ejercicio: "40×10 · 45×8 · …".
  const hizo = (s, e, bi, ei) => {
    const l = (s.registro || {})[e.id || `${bi}-${ei}`] || [];
    const t = l.map(v => v?.ok || v?.kg || v?.reps ? `${v.kg ? `${v.kg} kg` : ''}${v.kg && v.reps ? '×' : ''}${v.reps ? (v.kg ? v.reps : `${v.reps} reps`) : ''}${v.ok ? '' : ' (sin marcar)'}` : '').filter(Boolean);
    return t.length ? `<span class="hizo">Hizo: ${C.esc(t.join(' · '))}</span>` : '';
  };
  // Mensajes que dejó el alumno en ese ejercicio.
  const msjDe = (s, e, bi, ei) => ((s.registro || {})._msj?.[e.id || `${bi}-${ei}`] || []).map(m => `<span class="msjal">${ico('chat')} ${C.esc(m.t)}</span>`).join('');
  const responderHtml = s => !esGrupo && Object.values((s.registro || {})._msj || {}).some(l => l?.length) ? `<div class="rowbtns"><a class="btn small" href="#/mensajes/${A}">${ico('chat')} Te dejó mensajes en los ejercicios: responder</a></div>` : '';
  const reporteHtml = s => {
    const r = s.reporte; if (!r || esGrupo) return '';
    return `<p class="rep-al">${s.estado === 'hecha' ? `✓ ${otroDia(s) ? `${fechaReal(s) > s.fecha ? 'Recuperada' : 'Adelantada'} el ${C.esc(fechaCorta(fechaReal(s)))}` : 'Hecha'}` : s.estado === 'no hecha' ? '✗ No la hizo' : 'En curso'}${r.duracion ? ` · ${r.duracion} min` : ''}${r.rpe ? ` · esfuerzo ${r.rpe}/10 · carga ${r.carga}` : ''}${r.comentario ? ` · “${C.esc(r.comentario)}”` : ''}</p>`;
  };

  // Aviso de rutinas adaptadas: en el grupo, quiénes la tienen distinta; en una integrante, si es la del grupo o la suya.
  const nombreAl = id => alumnos.find(a => a.id === id)?.nombre || 'Integrante';
  const nombreGr = id => grupos.find(g => g.id === id)?.nombre || 'el grupo';
  function adaptHtml(s) {
    if (esGrupo) {
      const ad = s.adaptadas || [], k = C.esc(s.key);
      const resto = s.refs.filter(r => !r.x.adaptada).map(r => r.a).sort((a, b) => nombreAl(a).localeCompare(nombreAl(b), 'es'));
      return `<div class="adapt">
        ${ad.length ? `<p><b>${ad.length === 1 ? 'Una integrante tiene' : `${ad.length} integrantes tienen`} esta sesión adaptada.</b> Los cambios que hagas acá no les llegan.</p>
          <ul>${ad.map(r => `<li><span class="grow">${C.esc(nombreAl(r.a))}</span><a class="btn mini" href="#/calendario/${enc(r.a)}" data-ver="${S.ref}">Ver la suya</a><button class="btn mini ghost" type="button" data-desadaptar="${k}|${C.esc(r.x.id)}">Volver a la del ${palabra}</button></li>`).join('')}</ul>` : ''}
        ${resto.length ? `<div class="adaptsel"><label for="ad-${k}" class="mini">Adaptar para una integrante (rehabilitación, otra carga…):</label>
          <select id="ad-${k}" data-adaptar="${k}"><option value="">Elegí a quién</option>${resto.map(a => `<option value="${C.esc(a)}">${C.esc(nombreAl(a))}</option>`).join('')}</select></div>` : ''}
      </div>`;
    }
    const x = s.refs[0]?.x; if (!x?.lote) return '';
    return x.adaptada
      ? `<p class="adapt"><span class="pill gold">Adaptada</span> Es la sesión de ${C.esc(nombreGr(x.grupo))}, cambiada solo para ${C.esc(d.nombre)}. Los cambios del ${palabraDe(x.grupo)} no le llegan.</p>`
      : `<p class="adapt hint">Es la sesión de ${C.esc(nombreGr(x.grupo))}. Si la cambiás acá, queda adaptada solo para ${C.esc(d.nombre)} y los cambios del ${palabraDe(x.grupo)} ya no le llegan.</p>`;
  }
  const palabraDe = gid => { const g = grupos.find(x => x.id === gid); return g && tipoDe(g) === 'equipo' ? 'equipo' : 'grupo'; };

  function sesionEditorHtml(s) {
    const r = s.rutina || {}, bloques = r.bloques || [], k = C.esc(s.key), lista = ejsDelDia(), reps = repetidos();
    const selActual = lista[Math.min(S.sel, lista.length - 1)];
    // Editar los bloques abre la planilla de esa sesión.
    const planilla = esGrupo ? `#/sesion-grupo/${enc(d.id)}/${enc(s.key)}` : `#/sesion/${A}/${s.fecha}/${enc(s.key)}`;
    const letras = Bib.letrasDe(bloques);
    return `<section class="panel dses">
      <div class="dstop"><i class="est ${(ESTADOS[s.estado] || ESTADOS.pendiente)[1]}" aria-hidden="true"></i>
        <input class="dsnom" data-snom="${k}" value="${C.esc(r.nombre || '')}" placeholder="Nombre de la sesión" aria-label="Nombre de la sesión" autocomplete="off">
        ${esGrupo ? `<span class="mini">${hechasTxt(s)}</span>` : `<select data-sest="${k}" aria-label="Estado de la sesión">${Object.entries(ESTADOS).map(([v, [t]]) => `<option value="${v}" ${s.estado === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`}</div>
      ${reporteHtml(s)}
      ${responderHtml(s)}
      ${adaptHtml(s)}
      <div class="rowbtns dseditar">${conBloques ? `<button class="btn small" type="button" data-insb="${k}">+ Insertar bloques</button>` : ''}<a class="btn small" href="${planilla}">${ico('lapiz')} Editar bloques</a></div>
      ${bloques.map((b, bi) => {
        const ejs = b.ejercicios || [], id = `${k}|${bi}`;
        return `<details class="dbloque" style="--bc:${colorB(bi)}" data-tog="${id}" ${S.cerrados.has(s.key + '|' + bi) ? '' : 'open'}>
          <summary title="Mostrar u ocultar los ejercicios">${letras[bi] ? `<b>${letras[bi]} ·</b>` : ''}<input class="dbnom" data-bnom="${id}" value="${C.esc(b.nombre || '')}" list="cal-bloques" placeholder="Nombre del bloque" title="Tocá para cambiar el nombre" aria-label="Nombre del bloque ${bi + 1}" autocomplete="off" enterkeyhint="done"><span class="mini">${ejs.length} ej.</span></summary>
          <ol class="dejs">${ejs.map((e, ei) => `<li class="dej${selActual && selActual.s === s && selActual.bi === bi && selActual.ei === ei ? ' sel' : ''}${e.junto ? ' junto' : ''}">
              ${miniatura(e, `${id}|${ei}`)}<button type="button" class="dejbtn" data-ej="${id}|${ei}"><span class="grow"><span class="en">${Bib.codigoHtml(bloques, bi, ei)}${C.esc(e.nombre || 'Sin nombre')}</span>
                <span class="ep">${C.esc([presc(e), e.porLado && 'cada lado', e.rpe && !String(e.rpe).includes('-') && `RPE ${e.rpe}`].filter(Boolean).join(' · '))}</span>${hizo(s, e, bi, ei)}${msjDe(s, e, bi, ei)}${reps.get(nombreN(e)) ? `<span class="repe">↻ También el ${C.esc(reps.get(nombreN(e)).map(diaCorto).join(' y el '))}</span>` : ''}</span></button>
            </li>`).join('') || '<li class="hint">Sin ejercicios todavía.</li>'}</ol>
        </details>`;
      }).join('')}
      <datalist id="cal-bloques">${Bib.BLOQUES_SUGERIDOS.map(x => `<option value="${C.esc(x)}">`).join('')}</datalist>
      <div class="rowbtns">
        <button class="btn small primary" type="button" data-addej="${k}">+ Ejercicio</button>
        <button class="btn small" type="button" data-guardar="${k}">Guardar en biblioteca</button>
        <button class="btn small" type="button" data-copiar="${k}">Copiar</button>
        <button class="btn small ghost" type="button" data-quitar="${k}">Quitar sesión</button>
      </div>
    </section>`;
  }

  function historialHtml() {
    const lista = ejsDelDia();
    if (!lista.length) return `<h3>Historial del ejercicio</h3><p class="hint">Cuando el día tenga ejercicios, acá vas a ver cómo los hizo antes.</p>`;
    S.sel = Math.max(0, Math.min(S.sel, lista.length - 1));
    const cur = lista[S.sel], nom = (cur.e.nombre || '').toLowerCase();
    const veces = ses.flatMap(s => (s.rutina?.bloques || []).flatMap(b => (b.ejercicios || []).filter(e => (e.nombre || '').toLowerCase() === nom).map(e => ({ s, e }))))
      .sort((a, b) => b.s.fecha.localeCompare(a.s.fecha)).slice(0, 14);
    const idx = (s, e) => { for (const [bi, b] of (s.rutina?.bloques || []).entries()) { const ei = (b.ejercicios || []).indexOf(e); if (ei >= 0) return [bi, ei]; } return [0, 0]; };
    return `<div class="histop"><h3>Historial del ejercicio</h3>
        <div class="histnav"><button class="btn mini ghost" type="button" data-hsel="-1" aria-label="Ejercicio anterior" ${S.sel ? '' : 'disabled'}>‹</button>
        <span class="mini">${S.sel + 1}/${lista.length}</span>
        <button class="btn mini ghost" type="button" data-hsel="1" aria-label="Ejercicio siguiente" ${S.sel < lista.length - 1 ? '' : 'disabled'}>›</button></div></div>
      <div class="dej">${miniatura(cur.e, `${C.esc(cur.s.key)}|${cur.bi}|${cur.ei}`)}<button type="button" class="dejbtn cur" data-ej="${C.esc(cur.s.key)}|${cur.bi}|${cur.ei}"><span class="grow"><span class="en">${C.esc(cur.e.nombre || 'Sin nombre')}</span><span class="ep">${C.esc(Bib.tituloBloque(cur.s.rutina?.bloques || [], cur.bi))} · ${C.esc(presc(cur.e))}</span></span></button></div>
      <ol class="hist">${veces.map(({ s, e }) => { const [t, c] = ESTADOS[s.estado] || ESTADOS.pendiente; return `<li class="${s.fecha === S.ref ? 'hoy' : ''}">
        <button type="button" class="hfecha" data-dia="${s.fecha}">${C.esc(fechaCorta(s.fecha))}</button>
        <span class="grow">${C.esc([presc(e), e.rpe && `RPE ${e.rpe}`].filter(Boolean).join(' · '))}${hizo(s, e, ...idx(s, e))}${msjDe(s, e, ...idx(s, e))}</span><span class="pill ${c}">${t}</span></li>`; }).join('')}</ol>
      ${veces.length > 1 ? '' : '<p class="hint">Es la primera vez que aparece en el calendario.</p>'}`;
  }

  function resumenHtml() {
    const hoyM = sumar(delDia().map(s => metricas(s.rutina)));
    const antes = sumar(visibles(ses.filter(s => s.fecha === addDays(S.ref, -7))).map(s => metricas(s.rutina)));
    const delta = (a, b) => !b ? (a ? '<span class="dl">nuevo</span>' : '') : `<span class="dl ${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}%</span>`;
    const ini = lunesDe(S.ref), sem = (a, b) => sumar(visibles(ses.filter(s => s.fecha >= a && s.fecha <= b)).map(s => metricas(s.rutina))).carga;
    const cs = sem(ini, addDays(ini, 6)), cp = sem(addDays(ini, -7), addDays(ini, -1)), tope = Math.max(cs, cp, 1);
    const conteo = {};
    delDia().forEach(s => (s.rutina?.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => { const k = Bib.categoriaDe(e, apoyo.ejLib); conteo[k] = (conteo[k] || 0) + filasDe(e).length; })));
    const maxB = Math.max(1, ...hoyM.porBloque.map(v => v || 0));
    const w = well.find(x => x.fecha === S.ref);
    const wellHtml = d.tipo !== 'alumno' ? '' : `<h3>Wellness del día</h3>${w ? `<div class="wbox"><p class="wtot"><b>${puntajeWellness(w)}</b>/25 bienestar</p>
        <ul class="wlista">${WELLNESS.map(p => { const v = valorWellness(w, p), malo = v && v <= 2; return `<li class="${malo ? 'malo' : ''}"><span>${p.i} ${C.esc(p.q.replace(/^¿|\?$/g, ''))}</span><b>${v ? `${p.c[v - 1]} ${v}` : '—'}</b></li>`; }).join('')}</ul>
        ${w.comentario ? `<p class="acom">“${C.esc(w.comentario)}”</p>` : ''}</div>` : `<p class="hint">${delDia().length ? 'Todavía no completó el wellness de este día.' : 'Sin wellness este día.'}</p>`}`;
    return wellHtml + `<h3>Resumen del día</h3>
      <div class="stats three dstats">
        <div class="stat"><b>${hoyM.series}</b><span>Series</span>${delta(hoyM.series, antes.series)}</div>
        <div class="stat"><b>${hoyM.reps}</b><span>Reps</span>${delta(hoyM.reps, antes.reps)}</div>
        <div class="stat"><b>${hoyM.vol.toLocaleString('es-AR')}</b><span>Volumen kg</span>${delta(hoyM.vol, antes.vol)}</div>
      </div>
      <p class="hint">Comparado con el ${C.esc(fechaLarga(addDays(S.ref, -7)))}. Volumen: kilos × repeticiones.</p>
      <div class="dcarga"><div class="dcargatop"><span class="lbl">Carga planificada de la semana</span><b>${cs.toLocaleString('es-AR')}</b>${delta(cs, cp)}</div>
        <div class="barra" role="img" aria-label="Esta semana ${cs}, semana pasada ${cp}"><i style="width:${cs / tope * 100}%"></i>${cp ? `<span class="marca" style="left:${cp / tope * 100}%" title="Semana pasada: ${cp}"></span>` : ''}</div>
        <p class="hint">${cs || cp ? `Minutos estimados × RPE planificado. Semana pasada: ${cp.toLocaleString('es-AR')}.` : 'Cargá el RPE de los ejercicios para calcularla (minutos × RPE).'}</p>
        ${d.tipo === 'alumno' ? (() => { const real = ses.filter(s => s.fecha >= ini && s.fecha <= addDays(ini, 6) && s.reporte?.carga), tot = real.reduce((t, s) => t + Number(s.reporte.carga || 0), 0);
          return `<div class="dcargatop"><span class="lbl">Carga real de la semana</span><b>${tot.toLocaleString('es-AR')}</b></div>
            <p class="hint">${real.length ? `Lo que reportó el alumno al terminar (minutos × esfuerzo) en ${real.length} ${real.length === 1 ? 'sesión' : 'sesiones'}.` : 'Todavía no reportó sesiones esta semana.'}</p>`; })() : ''}</div>
      <h3>Distribución por agrupación</h3>
      ${Object.keys(conteo).length ? Bib.torta(conteo) : '<p class="hint">Sin ejercicios este día.</p>'}
      <h3>Series por bloque</h3>
      ${hoyM.porBloque.length ? `<ul class="vbloques">${hoyM.porBloque.map((v, i) => `<li><span>${i + 1}.º</span><span class="barra"><i style="width:${(v || 0) / maxB * 100}%;background:${colorB(i)}"></i></span><b>${v || 0}</b></li>`).join('')}</ul>` : '<p class="hint">Sin bloques este día.</p>'}`;
  }

  function diaHtml() {
    const lista = delDia(), ocultas = ses.filter(s => s.fecha === S.ref).length - lista.length;
    return `<div class="diapanel">
      <div class="dcol dsesiones">
        ${lista.map(sesionEditorHtml).join('') || `<div class="panel"><p class="hint">${ocultas ? 'Las sesiones de este día están ocultas por el filtro.' : 'Día libre: no hay sesiones.'}</p></div>`}
        ${ocultas && lista.length ? `<p class="hint">${ocultas} ${ocultas === 1 ? 'sesión oculta' : 'sesiones ocultas'} por el filtro.</p>` : ''}
        <div class="rowbtns"><button class="btn small primary" type="button" data-nueva="${S.ref}">+ Sesión vacía</button>${conBloques ? `<button class="btn small" type="button" data-insnueva="${S.ref}">+ Sesión con bloques</button>` : ''}
          <button class="btn small" type="button" data-bib="${S.ref}">Desde la biblioteca</button>
          ${esGrupo ? '' : `<a class="btn small" href="#/sesion/${A}/${S.ref}/nueva">Armar en planilla</a>`}</div>
      </div>
      <div class="dcol dmid"><div class="panel dsem">${semanaHtml()}</div><div class="panel dhist">${historialHtml()}</div></div>
      <div class="dcol panel dres">${resumenHtml()}</div>
    </div>`;
  }

  /* ----- Hojas (ventanas de abajo) ----- */
  function hojaHtml() {
    if (!hoja) return '';
    const sel = (id, opts, val) => `<select id="${id}">${opts.map(([v, t]) => `<option value="${C.esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${C.esc(t)}</option>`).join('')}</select>`;
    const reps = REPETIR.map(k => [k, k === 1 ? 'Solo ese día' : `El mismo día durante ${k} semanas`]);
    const para = esGrupo ? `${palabra} ${d.nombre} (${d.miembros.length} ${d.miembros.length === 1 ? 'integrante' : 'integrantes'})` : d?.nombre;
    let cuerpo = '', ancha = false;
    if (hoja.tipo === 'bib') {
      const rs = rutinas.find(r => r.id === hoja.rutinaId) || Carp.primeraRutina(rutinas, suCarpeta);
      cuerpo = `<div class="hojatop"><h2 id="h-t">Rutina de la biblioteca</h2><button type="button" class="btn small" data-cerrar>Cerrar</button></div>
        <p class="hint">${C.esc(cap(fechaLarga(hoja.fecha)))} · ${C.esc(para)}</p>
        ${!rutinas.length ? `<p class="hint">Todavía no tenés rutinas en la biblioteca.</p><button class="btn primary block" type="button" data-nueva="${hoja.fecha}">Armar una sesión vacía</button>` : `
        <div class="field"><label for="h-rut">Rutina</label><select id="h-rut">${Carp.opcionesRutinas(rutinas, suCarpeta, rs.id)}</select></div>
        ${(rs.semanas || 1) > 1 ? `<p class="hint">Tiene ${rs.semanas} semanas: la semana 1 va este día y las siguientes, el mismo día de cada semana.</p>`
          : `<div class="field"><label for="h-rep">Repetir</label>${sel('h-rep', reps, hoja.rep || 1)}</div>`}
        <button class="btn primary block" type="button" id="h-ok">Asignar</button>`}`;
    } else if (hoja.tipo === 'copiar') {
      const s = ses.find(y => y.key === hoja.key);
      cuerpo = `<div class="hojatop"><h2 id="h-t">Copiar sesión</h2><button type="button" class="btn small" data-cerrar>Cerrar</button></div>
        <p class="hint">${C.esc(s?.rutina?.nombre || 'Sesión')} · ${C.esc(cap(fechaLarga(s.fecha)))}</p>
        <div class="field"><label for="h-fecha">Copiar al día</label><input id="h-fecha" type="date" value="${hoja.destino || addDays(s.fecha, 7)}"></div>
        <div class="field"><label for="h-rep">Repetir</label>${sel('h-rep', reps, hoja.rep || 1)}</div>
        <button class="btn primary block" type="button" id="h-ok">Copiar</button>`;
    } else if (hoja.tipo === 'ej') {
      ancha = true; usarEjercicios(apoyo.ejLib);
      const s = ses.find(y => y.key === hoja.key), bloques = s?.rutina?.bloques || [], t = hoja.t, f = hoja.f;
      cuerpo = `<div class="hojatop"><h2 id="h-t">${hoja.ei < 0 ? 'Nuevo ejercicio' : 'Editar ejercicio'}</h2><button type="button" class="btn small" data-cerrar>Cerrar</button></div>
        <div class="grid2">
          <div class="field"><label for="e-nom">Ejercicio</label><input id="e-nom" value="${C.esc(t.nombre)}" ${attrsElegir} placeholder="Elegir ejercicio" autocomplete="off"></div>
          <div class="field"><label for="e-blq">Bloque</label>${sel('e-blq', bloques.map((b, i) => [i, Bib.tituloBloque(bloques, i)]).concat([[-1, '+ Bloque nuevo']]), hoja.bDest)}</div>
          <div class="field"><label for="e-desc">Pausa (seg)</label><input id="e-desc" type="number" inputmode="numeric" min="0" max="900" step="5" value="${C.esc(t.descanso ?? '')}"></div>
        </div>
        <div class="chips"><label class="chip"><input type="checkbox" id="e-lado" ${t.porLado ? 'checked' : ''}><span>Cada lado</span></label>
          <label class="chip"><input type="checkbox" id="e-dolor" ${t.dolor ? 'checked' : ''}><span>Escala de dolor</span></label></div>
        <div class="serwrap"><table class="sertab"><caption class="sr">Series del ejercicio</caption>
          <thead><tr><th scope="col"><span class="sr">Dato</span></th>${f.map((_, i) => `<th scope="col">S${i + 1}</th>`).join('')}
            <th><button type="button" class="btn mini" data-serie="mas" aria-label="Sumar una serie">+</button></th></tr></thead>
          <tbody>${CAMPOS.map(([k, tt, modo]) => `<tr><th scope="row">${tt}</th>${f.map((x, i) => `<td><input data-f="${k}" data-i="${i}" value="${C.esc(x[k])}" inputmode="${modo}" autocomplete="off" aria-label="${tt}, serie ${i + 1}"></td>`).join('')}<td></td></tr>`).join('')}
            <tr class="qser"><th scope="row"><span class="sr">Quitar</span></th>${f.map((_, i) => `<td><button type="button" class="btn mini ghost" data-qserie="${i}" aria-label="Quitar la serie ${i + 1}" ${f.length < 2 ? 'disabled' : ''}>×</button></td>`).join('')}<td></td></tr></tbody>
        </table></div>
        <div class="rowbtns"><button class="btn small ghost" type="button" data-igualar>Copiar la serie 1 a todas</button></div>
        <p class="hint">Un casillero vacío repite el de la serie anterior. KG acepta texto como "2 x 12 kg" y las reps pueden ser tiempo: "30 s" o "1 min".</p>
        <div class="field"><label for="e-com">Comentario para el alumno</label><input id="e-com" value="${C.esc(t.comentario)}" autocomplete="off"></div>
        <div class="field"><label for="e-vid">Link de video</label><input id="e-vid" type="url" inputmode="url" value="${C.esc(t.video)}" placeholder="Si lo dejás vacío, usa el de la biblioteca"></div>
        <div id="e-prev">${videoDe(t) ? `<details class="vid" ${hoja.verVideo ? 'open' : ''}><summary>▶ Ver video${t.video ? '' : ' (de la biblioteca)'}</summary>${Bib.videoHtml(videoDe(t), t.nombre)}</details>` : '<p class="hint">Este ejercicio todavía no tiene video.</p>'}</div>
        <p class="error" id="e-err" hidden></p>
        <button class="btn primary block" type="button" id="e-ok">Guardar</button>
        ${hoja.ei < 0 ? '' : `<button class="btn ghost block" type="button" id="e-del">Quitar ejercicio</button>`}`;
    } else if (hoja.tipo === 'video') {
      const { e } = hoja, v = videoDe(e);
      cuerpo = `<div class="hojatop"><h2 id="h-t">${C.esc(e.nombre || 'Video')}</h2><button type="button" class="btn small" data-cerrar>Cerrar</button></div>
        ${Bib.videoHtml(v, e.nombre)}
        <p class="hint">${C.esc(presc(e))}${e.video ? '' : ' · Video de la biblioteca'}</p>
        <button class="btn block" type="button" data-ej="${C.esc(hoja.ref)}">Editar ejercicio</button>`;
    } else if (hoja.tipo === 'grupo') {
      const g = hoja.g;
      cuerpo = `<div class="hojatop"><h2 id="h-t">${g.id ? `Editar ${palabra}` : `Nuevo ${palabra}`}</h2><button type="button" class="btn small" data-cerrar>Cerrar</button></div>
        <div class="field"><label for="g-nom">Nombre</label><input id="g-nom" value="${C.esc(g.nombre)}" placeholder="${M === 'equipos' ? 'Ej: Primera femenino' : 'Ej: Grupo mañana'}" autocomplete="off"></div>
        <fieldset class="share"><legend>Integrantes</legend>
          ${alumnos.length ? `<div class="chips">${alumnos.map(a => `<label class="chip"><input type="checkbox" name="g-al" value="${C.esc(a.id)}" ${(g.alumnos || []).includes(a.id) ? 'checked' : ''}><span>${C.esc(a.nombre)}</span></label>`).join('')}</div>` : '<p class="hint">Primero cargá alumnos.</p>'}
        </fieldset>
        <p class="hint">Cada sesión que asignes al ${palabra} le llega a cada integrante, y la ves también en su calendario. Quien sumes después no recibe las sesiones que ya estaban.</p>
        <p class="error" id="g-err" hidden></p>
        <button class="btn primary block" type="button" id="g-ok">Guardar</button>
        ${g.id ? `<button class="btn ghost block" type="button" id="g-del">Borrar ${palabra}</button><p class="hint">Si lo borrás, las sesiones que ya tienen los alumnos no se borran.</p>` : ''}`;
    }
    return `<div class="velo" data-cerrar></div><div class="hoja${ancha ? ' ancha' : ''}" role="dialog" aria-modal="true" aria-labelledby="h-t">${cuerpo}</div>`;
  }

  function vacioHtml() {
    if (M === 'alumnos') return `<div class="empty"><p>Primero cargá un alumno para armarle rutinas.</p></div><a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`;
    return `<div class="empty"><p>Todavía no armaste ${M === 'equipos' ? 'equipos' : 'grupos'}. ${M === 'equipos' ? 'Un equipo' : 'Un grupo'} junta alumnos para asignarles la misma sesión de una vez.</p></div>
      <button class="btn primary block" type="button" data-grupo="nuevo">Crear ${palabra}</button>`;
  }

  /* ----- Dibujar ----- */
  function render(arriba = false) {
    const sy = scrollY;
    const cuerpo = !d ? vacioHtml() : S.vista === 'dia' ? diaHtml() : S.vista === 'prog' ? progHtml() : gridHtml();
    C.view.innerHTML = C.head('Calendario', d ? d.nombre : 'Rutinas por día') + C.demoNotice() + `<div class="calroot">${barraHtml()}${cuerpo}${hojaHtml()}</div>`;
    conectar();
    scrollTo(0, arriba ? 0 : sy);
    if (hoja) { const h = C.$('.hoja'); h?.querySelector('input, select, button:not([data-cerrar])')?.focus({ preventScroll: true }); }
  }
  // Ejecuta un cambio, vuelve a leer las sesiones y redibuja.
  async function hacer(btn, fn, msg) {
    const correr = async () => { await fn(); if (d) await recargar(); if (msg) C.toast(msg); render(); };
    if (btn) await C.busy(btn, correr); else { try { await correr(); } catch (e) { C.toast(e.message || 'Algo falló. Probá de nuevo.'); } }
  }
  async function moverHist(cual, btn) {
    const pila = cual === 'undo' ? H.undo : H.redo, otra = cual === 'undo' ? H.redo : H.undo;
    const x = pila.pop(); if (!x) return;
    await hacer(btn, async () => {
      try { await x[cual](); otra.push(x); } catch (e) { pila.push(x); throw e; }
    }, `${cual === 'undo' ? 'Deshecho' : 'Rehecho'}: ${x.desc}`);
  }
  atajo = cual => moverHist(cual);

  const sesion = key => ses.find(s => s.key === key);
  async function editarRutina(key, desc, fn, btn, msg) {
    const s = sesion(key); if (!s) return;
    const r = limpio(s.rutina || {}); r.bloques = r.bloques || [];
    fn(r);
    await hacer(btn, () => accActualizar(s, { rutina: r }, desc), msg);
  }
  const sesionVacia = () => ({ fecha: '', rutinaId: '', estado: 'pendiente', rutina: { nombre: '', bloques: [{ id: C.uid(), nombre: '', ejercicios: [] }] } });
  const segundoToque = (btn, txt) => { if (btn.dataset.sure) return true; btn.dataset.sure = '1'; btn.textContent = txt; return false; };
  // Lee lo escrito en la hoja del ejercicio antes de redibujarla.
  function leerHojaEj() {
    const t = hoja.t, v = s => C.$(s)?.value ?? '';
    t.nombre = v('#e-nom'); t.descanso = v('#e-desc') === '' ? '' : Number(v('#e-desc')); t.comentario = v('#e-com'); t.video = v('#e-vid');
    t.porLado = !!C.$('#e-lado')?.checked; t.dolor = !!C.$('#e-dolor')?.checked; hoja.bDest = Number(v('#e-blq') || 0);
    C.view.querySelectorAll('[data-f]').forEach(i => { hoja.f[Number(i.dataset.i)][i.dataset.f] = i.value; });
  }
  function abrirEj(key, bi, ei) {
    const s = sesion(key), e = ei >= 0 ? s?.rutina?.bloques?.[bi]?.ejercicios?.[ei] : null;
    if (ei >= 0 && !e) return;
    const t = e ? limpio(e) : { id: C.uid(), nombre: '', series: 3, reps: '', carga: '', descanso: 60, video: '' };
    const f = filasDe(t, 3);
    hoja = { tipo: 'ej', key, bi, ei, bDest: bi, t, f, n0: f.length, seriesTxt: e && e.series !== '' && isNaN(Number(e.series)) ? e.series : null };
    const idx = ejsDelDia().findIndex(x => x.s.key === key && x.bi === bi && x.ei === ei); if (idx >= 0) S.sel = idx;
    render();
    if (!e) elegirEjercicio(C.$('#e-nom'));
  }

  /* ----- Eventos ----- */
  function conectar() {
    const root = C.$('.calroot'); if (!root) return;
    const dest = C.$('#c-dest');
    if (dest) dest.onchange = () => { const g = grupos.find(x => x.id === dest.value); ir(g ? hashDe(destGrupo(g)) : `#/calendario/${enc(dest.value)}`); };
    root.addEventListener('toggle', ev => {
      const t = ev.target.closest?.('[data-tog]'); if (!t) return;
      const [k, bi] = t.dataset.tog.split('|'), id = k + '|' + bi;
      t.open ? S.cerrados.delete(id) : S.cerrados.add(id);
    }, true);
    root.onkeydown = ev => {
      // En el nombre de un bloque, Enter guarda y Escape deja el que estaba.
      if (ev.target.dataset?.bnom && (ev.key === 'Enter' || ev.key === 'Escape')) { ev.preventDefault(); if (ev.key === 'Escape') ev.target.value = ev.target.defaultValue; ev.target.blur(); return; }
      if (ev.key === 'Escape' && hoja) { hoja = null; render(); } };

    root.onclick = async ev => {
      const ver = ev.target.closest('a[data-ver]'); if (ver) { S.ref = ver.dataset.ver; S.vista = 'dia'; S.sel = 0; return; }
      const b = ev.target.closest('button, [data-cerrar]'); if (!b || b.disabled) return;
      const ds = b.dataset;
      if ('cerrar' in ds) { hoja = null; return render(); }
      if (b.id === 'c-prev' || b.id === 'c-next') { mover(b.id === 'c-prev' ? -1 : 1); return render(); }
      if (b.id === 'c-hoy') { S.ref = hoyISO(); return render(); }
      if (ds.vista) { S.vista = ds.vista; return render(true); }
      if (ds.hist) return moverHist(ds.hist, b);
      if (ds.dia) { S.ref = ds.dia; S.vista = 'dia'; S.sel = 0; return render(true); }
      if ('pdia' in ds) { S.progDia = ds.pdia === '' ? null : Number(ds.pdia); return render(); }
      if (ds.hsel) { S.sel += Number(ds.hsel); return render(); }
      if (ds.bib) { hoja = { tipo: 'bib', fecha: ds.bib, rutinaId: preRut?.id }; return render(); }
      if (ds.copiar) { hoja = { tipo: 'copiar', key: ds.copiar }; return render(); }
      if (ds.desadaptar) {
        if (!segundoToque(b, '¿Volver?')) return;
        const [key, xid] = ds.desadaptar.split('|'), s = sesion(key), r = s?.refs.find(y => y.x.id === xid); if (!s || !r) return;
        return hacer(b, () => C.store.updateAsignacion(r.a, { id: real(r.x.id), rutina: limpio(s.rutina || {}), rutinaId: s.rutinaId || '', adaptada: false }), `${nombreAl(r.a)} vuelve a tener la del ${palabra}`);
      }
      if (ds.grupo) {
        if (ds.grupo === 'nuevo' && !alumnos.length) return C.toast('Primero cargá alumnos.');
        hoja = { tipo: 'grupo', g: ds.grupo === 'editar' && d?.grupo ? limpio(d.grupo) : { nombre: '', tipo: TIPO[M], alumnos: [] } };
        return render();
      }
      if (ds.quitar) {
        if (!segundoToque(b, '¿Quitar?')) return;
        const s = sesion(ds.quitar); if (s) return hacer(b, () => accQuitar(s), esGrupo ? `Sesión quitada a ${s.refs.length} alumnos` : 'Sesión quitada');
      }
      if (ds.nueva) {
        const x = sesionVacia(); x.fecha = ds.nueva; hoja = null; S.ref = ds.nueva; S.vista = 'dia';
        return hacer(b, () => accAgregar(d, [x], 'Nueva sesión'), 'Sesión creada: sumale ejercicios');
      }
      if (ds.video) {
        const [k, bi, ei] = ds.video.split('|'), e = sesion(k)?.rutina?.bloques?.[Number(bi)]?.ejercicios?.[Number(ei)];
        if (!e) return;
        const idx = ejsDelDia().findIndex(x => x.s.key === k && x.bi === Number(bi) && x.ei === Number(ei)); if (idx >= 0) S.sel = idx;
        hoja = { tipo: 'video', e, ref: ds.video }; return render();
      }
      if (ds.ej) { const [k, bi, ei] = ds.ej.split('|'); return abrirEj(k, Number(bi), Number(ei)); }
      if (ds.addej) {
        // Va al bloque donde se sumó el último; si no, al último de la sesión. En la ventana se puede elegir otro o uno nuevo.
        const n = sesion(ds.addej)?.rutina?.bloques?.length || 0, u = S.ultimo?.key === ds.addej && S.ultimo.bi < n ? S.ultimo.bi : n - 1;
        return abrirEj(ds.addej, u, -1);
      }
      if (ds.guardar) {
        const s = sesion(ds.guardar), r = limpio(s?.rutina || {}), bloques = (r.bloques || []).filter(x => x.ejercicios?.length).map(x => ({ ...x, nombre: (x.nombre || '').trim() || 'Bloque' }));
        if (!bloques.length) return C.toast('Primero sumale ejercicios a la sesión.');
        return C.busy(b, () => Carp.guardarComoRutina({ nombre: r.nombre || '', bloques, ruta: suCarpeta }, n => { rutinas.push(n); render(); }));
      }
      if (ds.insb) return elegirBloques(bloquesLib, rutinas, l => editarRutina(ds.insb, Bib.bloquesPuestos(l), r => { Bib.ponerBloques(r.bloques, l, true); }, b, Bib.bloquesPuestos(l)));
      if (ds.insnueva) return elegirBloques(bloquesLib, rutinas, l => {
        const x = sesionVacia(); x.fecha = ds.insnueva; x.rutina.nombre = 'Sesión'; Bib.ponerBloques(x.rutina.bloques, l, true);
        return hacer(b, () => accAgregar(d, [x], 'Nueva sesión'), 'Sesión creada con tus bloques');
      });
      if (ds.serie || 'qserie' in ds || 'igualar' in ds) {
        leerHojaEj(); const f = hoja.f;
        if (ds.serie) f.push({ ...f[f.length - 1] });
        else if ('qserie' in ds) f.splice(Number(ds.qserie), 1);
        else f.forEach((x, i) => { if (i) Object.assign(x, f[0]); });
        return render();
      }
      if (b.id === 'e-ok') {
        leerHojaEj();
        const t = hoja.t, err = C.$('#e-err');
        if (!t.nombre.trim()) { err.textContent = 'Poné el nombre del ejercicio.'; err.hidden = false; return; }
        const lib = apoyo.ejLib.find(x => x.nombre.toLowerCase() === t.nombre.trim().toLowerCase());
        const e = guardarFilas({ ...t, nombre: t.nombre.trim() }, hoja.f, hoja.f.length === hoja.n0 ? hoja.seriesTxt : null);
        if (lib) { if (lib.id) e.ejercicioId = lib.id; if (!e.video && lib.video) e.video = lib.video; }
        const { key, bi, ei, bDest } = hoja;
        hoja = null;
        return editarRutina(key, ei < 0 ? 'Sumar ejercicio' : 'Editar ejercicio', r => {
          if (bDest < 0 || !r.bloques[bDest]) r.bloques.push({ id: C.uid(), nombre: '', ejercicios: [] });
          const destino = bDest < 0 ? r.bloques[r.bloques.length - 1] : r.bloques[bDest] || r.bloques[r.bloques.length - 1];
          if (ei < 0) S.ultimo = { key, bi: r.bloques.indexOf(destino) };
          if (ei >= 0 && bDest === bi) { destino.ejercicios[ei] = e; return; }
          if (ei >= 0) r.bloques[bi].ejercicios.splice(ei, 1);
          delete e.junto; destino.ejercicios = destino.ejercicios || []; destino.ejercicios.push(e);
        }, b);
      }
      if (b.id === 'e-del') {
        if (!segundoToque(b, 'Tocá de nuevo para quitarlo')) return;
        const { key, bi, ei } = hoja; hoja = null;
        return editarRutina(key, 'Quitar ejercicio', r => { const l = r.bloques[bi].ejercicios; l.splice(ei, 1); if (l[0]) delete l[0].junto; }, b);
      }
      if (b.id === 'g-ok') {
        const g = hoja.g, err = C.$('#g-err');
        g.nombre = C.$('#g-nom').value.trim();
        g.alumnos = [...C.view.querySelectorAll('input[name="g-al"]:checked')].map(i => i.value);
        if (!g.nombre) { err.textContent = `Poné el nombre del ${palabra}.`; err.hidden = false; return; }
        if (!g.alumnos.length) { err.textContent = 'Elegí al menos un integrante.'; err.hidden = false; return; }
        return C.busy(b, async () => {
          const guardado = await C.store.saveLib('grupos', limpio({ ...g, tipo: TIPO[M] }));
          C.toast(`${cap(palabra)} guardado`); hoja = null; ir(`#/calendario/grupo/${enc(guardado.id || g.id)}`);
        });
      }
      if (b.id === 'g-del') {
        if (!segundoToque(b, 'Tocá de nuevo para borrar')) return;
        return C.busy(b, async () => { await C.store.deleteLib('grupos', hoja.g.id); C.toast(`${cap(palabra)} borrado`); hoja = null; ir(`#/calendario/${M}`); });
      }
      if (b.id === 'h-ok') {
        const rep = Number(C.$('#h-rep')?.value || 1);
        let items = [], desc = '';
        if (hoja.tipo === 'bib') {
          const rut = rutinas.find(r => r.id === (C.$('#h-rut')?.value || hoja.rutinaId)); if (!rut) return C.toast('Elegí una rutina.');
          const multi = (rut.semanas || 1) > 1, n = multi ? rut.semanas : rep;
          items = Array.from({ length: n }, (_, k) => ({ fecha: addDays(hoja.fecha, 7 * k), rutinaId: rut.id, rutina: Bib.rutinaDeSemana(rut, multi ? k : 0), estado: 'pendiente' }));
          desc = `Asignar ${rut.nombre}`;
          C.store.saveRutina({ ...rut, usos: (rut.usos || 0) + 1 }).then(() => { rut.usos = (rut.usos || 0) + 1; }).catch(() => {});
        } else {
          const s = sesion(hoja.key), destino = C.$('#h-fecha').value;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(destino)) return C.toast('Elegí el día.');
          items = Array.from({ length: rep }, (_, k) => ({ fecha: addDays(destino, 7 * k), rutinaId: s.rutinaId || '', rutina: limpio(s.rutina || {}), estado: 'pendiente' }));
          desc = 'Copiar sesión';
        }
        hoja = null;
        return hacer(b, () => accAgregar(d, items, desc), items.length === 1 ? 'Listo, quedó en el calendario' : `Listo, quedó en ${items.length} días`);
      }
    };

    root.onchange = ev => {
      if (ev.target.dataset.adaptar != null) { const a = ev.target.value; if (!a) return; S.vista = 'dia'; S.sel = 0; C.toast(`Cambiá lo que necesites: queda solo para ${nombreAl(a)}`); return ir(`#/calendario/${enc(a)}`); }
      const t = ev.target, ds = t.dataset;
      if (ds.filtro) { t.checked ? S.filtro.add(ds.filtro) : S.filtro.delete(ds.filtro); return render(); }
      if (ds.sest) { const s = sesion(ds.sest); if (s) hacer(null, () => accActualizar(s, { estado: t.value }, 'Cambiar estado'), `Marcada como ${ESTADOS[t.value][0].toLowerCase()}`); return; }
      if (ds.bnom) { const [k, bi] = ds.bnom.split('|'), n = t.value.trim(); return editarRutina(k, 'Cambiar nombre del bloque', r => { if (r.bloques[Number(bi)]) r.bloques[Number(bi)].nombre = n; }, null, 'Nombre cambiado'); }
      if (ds.snom) return editarRutina(ds.snom, 'Cambiar nombre', r => { r.nombre = t.value.trim(); });

      if ((t.id === 'e-nom' || t.id === 'e-vid') && hoja?.tipo === 'ej') {
        // Solo se actualiza la vista previa del video: redibujar toda la hoja haría perder el toque en "Guardar".
        // Si cambió de ejercicio, el video del anterior no queda pegado (salvo que lo haya puesto el entrenador).
        if (t.id === 'e-nom' && t.value !== hoja.t.nombre) { const antes = apoyo.ejLib.find(x => x.id && x.id === hoja.t.ejercicioId), ev = C.$('#e-vid'); if (antes && ev.value === (antes.video || '')) ev.value = ''; delete hoja.t.ejercicioId; }
        leerHojaEj(); const v = videoDe(hoja.t), prev = C.$('#e-prev');
        if (prev) prev.innerHTML = v ? `<details class="vid" open><summary>▶ Ver video${hoja.t.video ? '' : ' (de la biblioteca)'}</summary>${Bib.videoHtml(v, hoja.t.nombre)}</details>` : '<p class="hint">Este ejercicio todavía no tiene video.</p>';
        return;
      }
      if (t.id === 'h-rut') { hoja.rutinaId = t.value; return render(); }
      if (t.id === 'h-rep') hoja.rep = Number(t.value);
      if (t.id === 'h-fecha') hoja.destino = t.value;
    };
  }

  render();
}
