// Carpetas de la biblioteca de rutinas: una por alumno (o con el nombre que se quiera) y, adentro, otras (Meso 1, Meso 2…).
// Cada rutina guarda dónde está en su campo "carpeta" ("Facu / Meso 1"). Las carpetas creadas, aunque estén vacías,
// quedan en el perfil del entrenador (usuarios/{uid}.carpetasRutinas: ruta y, si es de un alumno, alumnoId).
import { ico } from './iconos.js?v=20261231-0110';
import { abrirHoja } from './elegir.js?v=20261231-0110';
import { resumenRutina } from './biblioteca.js?v=20261231-0110';

let C;
export function initCarpetas(ctx) { C = ctx; }
const SEP = ' / ', enc = encodeURIComponent;
const orden = (a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });
const limpiar = t => String(t || '').replace(/\s*\/\s*/g, '-').replace(/\s+/g, ' ').trim();
const partes = r => String(r || '').split(SEP).filter(Boolean);
const madre = r => partes(r).slice(0, -1).join(SEP), nombreDe = r => partes(r).pop() || '';
const dentro = (x, r) => x === r || x.startsWith(r + SEP);
const cuantas = n => `${n} ${n === 1 ? 'rutina' : 'rutinas'}`;

export async function cargarCarpetas() {
  const [alumnos, regs] = await Promise.all([C.store.listAlumnos().catch(() => []), C.store.getCarpetasRutinas()]);
  return { alumnos, regs: regs || [] };
}
// Todas las carpetas: las creadas y las que surgen de las rutinas (con las que las contienen).
function todas(items, regs) {
  const s = new Set();
  [...regs.map(x => x.ruta), ...items.map(x => x.carpeta)].forEach(r => { const p = partes(r); p.forEach((_, i) => s.add(p.slice(0, i + 1).join(SEP))); });
  return [...s].sort(orden);
}
export const carpetaDeAlumno = (a, regs) => regs.find(x => x.alumnoId === a.id && !x.ruta.includes(SEP))?.ruta || limpiar(a.nombre);
// Anota una carpeta si todavía no está. Vuelve a leer la lista para no pisar cambios de otra pantalla.
export async function asegurarCarpeta(ruta, alumnoId = '') {
  if (!ruta) return;
  const regs = await C.store.getCarpetasRutinas() || [], ya = regs.find(x => x.ruta === ruta);
  if (ya && (ya.alumnoId || !alumnoId)) return;
  await C.store.saveCarpetasRutinas([...regs.filter(x => x !== ya), { ruta, ...(alumnoId ? { alumnoId } : {}) }]);
}

/* ---------- Pestaña Rutinas de la biblioteca ---------- */
let abierta = '', busqueda = '';
export const carpetaAbierta = () => abierta;
export const hrefCarpeta = r => r ? `#/carpeta/${enc(r)}` : '#/biblioteca/rutinas';
export function carpetasHtml(items, { alumnos, regs }, ruta) {
  if (abierta !== ruta) busqueda = ''; abierta = ruta;
  const lista = todas(items, regs), hijas = lista.filter(r => madre(r) === ruta && r), aca = items.filter(x => (x.carpeta || '') === ruta).sort((a, b) => orden(a.nombre || '', b.nombre || ''));
  const deAlumno = new Set(alumnos.map(a => carpetaDeAlumno(a, regs)));
  const fila = (x, conCarpeta) => { const m = resumenRutina(x); return `<li data-q="${C.esc([x.nombre, x.carpeta, ...(x.tags || [])].join(' ').toLowerCase())}"><a class="row" href="#/rutina/${C.esc(x.id)}">
      <span class="grow"><span class="name">${C.esc(x.nombre)}</span> ${x.ejemplo ? '<span class="pill gold">Ejemplo</span>' : ''}<br><span class="sub">${m.ejercicios} ${m.ejercicios === 1 ? 'ejercicio' : 'ejercicios'} · ≈ ${m.minutos} min${conCarpeta && x.carpeta ? ` · ${C.esc(x.carpeta)}` : ''}</span></span>
      ${x.usos ? `<span class="pill">${x.usos} ${x.usos === 1 ? 'uso' : 'usos'}</span>` : ''}<span class="chev" aria-hidden="true">›</span></a></li>`; };
  const carp = r => { const n = items.filter(x => dentro(x.carpeta || '', r)).length, sub = lista.filter(y => madre(y) === r).length;
    return `<li><a class="row" href="${hrefCarpeta(r)}"><span class="ico" aria-hidden="true">${ico('carpeta')}</span><span class="grow"><span class="name">${C.esc(nombreDe(r))}</span><br>
      <span class="sub">${[!ruta && deAlumno.has(r) && 'Alumno', sub && `${sub} ${sub === 1 ? 'carpeta' : 'carpetas'}`, cuantas(n)].filter(Boolean).join(' · ')}</span></span><span class="chev" aria-hidden="true">›</span></a></li>`; };
  const camino = ruta ? `<nav class="camino" aria-label="Dónde estás"><a href="#/biblioteca/rutinas">Rutinas</a>${partes(ruta).map((p, i, l) => ` <span aria-hidden="true">›</span> ${i < l.length - 1 ? `<a href="${hrefCarpeta(l.slice(0, i + 1).join(SEP))}">${C.esc(p)}</a>` : `<b aria-current="page">${C.esc(p)}</b>`}`).join('')}</nav>` : '';
  const otras = ruta && items.some(x => (x.carpeta || '') !== ruta);
  const vaciaTxt = ruta ? `Esta carpeta está vacía. ${otras ? 'Tocá “Agregar rutinas” para traer las que ya armaste, o creá una nueva.' : 'Creá una rutina acá, o al guardar una sesión del calendario elegí esta carpeta.'}` : 'Todavía no armaste ninguna rutina.';
  return `${camino}
    <div class="rowbtns"><a class="btn primary" href="#/rutina/nueva">+ Crear rutina</a>${otras ? '<button class="btn" type="button" id="cr-traer">Agregar rutinas</button>' : ''}<button class="btn" type="button" id="cr-nueva">${ico('carpeta')} Nueva carpeta</button>
      ${ruta ? '<button class="btn ghost" type="button" id="cr-editar">Cambiar nombre o borrar</button>' : ''}</div>
    ${items.length ? `<div class="field"><label for="cr-q">Buscar en todas las carpetas</label><input id="cr-q" type="search" value="${C.esc(busqueda)}" placeholder="Nombre de la rutina, alumno o etiqueta"></div>` : ''}
    <ul class="list" id="cr-res" hidden>${items.map(x => fila(x, true)).join('')}</ul><p class="hint" id="cr-nada" hidden>No hay rutinas con ese nombre.</p>
    <div id="cr-todo" class="cr-todo">
      ${hijas.length ? `<section><h2 class="sec">Carpetas</h2><ul class="list">${hijas.map(carp).join('')}</ul></section>` : ''}
      ${aca.length ? `<section><h2 class="sec">${ruta ? 'Rutinas' : 'Sin carpeta'}</h2><ul class="list">${aca.map(x => fila(x)).join('')}</ul></section>` : ''}
      ${!hijas.length && !aca.length ? `<div class="empty"><p>${vaciaTxt}</p></div>` : ''}</div>
    ${items.length ? '<a class="btn block" href="#/calendario">Asignar en el calendario</a>' : ''}`;
}
export function conectarCarpetas(items, datos, ruta, redibujar) {
  const q = C.$('#cr-q');
  const filtrar = () => {
    const t = busqueda.trim().toLowerCase(); let n = 0;
    C.view.querySelectorAll('#cr-res li').forEach(li => { li.hidden = !li.dataset.q.includes(t); if (!li.hidden) n++; });
    C.$('#cr-res').hidden = !t; C.$('#cr-todo').hidden = !!t; C.$('#cr-nada').hidden = !t || n > 0;
  };
  if (q) { q.oninput = () => { busqueda = q.value; filtrar(); }; filtrar(); }
  C.$('#cr-nueva').onclick = () => hojaNueva(items, datos, ruta);
  const tr = C.$('#cr-traer'); if (tr) tr.onclick = () => hojaTraer(items, datos, ruta);
  const ed = C.$('#cr-editar'); if (ed) ed.onclick = () => hojaEditar(items, ruta);
}
const ir = (ruta) => { const h = hrefCarpeta(ruta); if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };

function hojaNueva(items, { alumnos, regs }, ruta) {
  const hay = todas(items, regs), libres = ruta ? [] : alumnos.filter(a => !hay.includes(carpetaDeAlumno(a, regs))).sort((a, b) => orden(a.nombre, b.nombre));
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">Nueva carpeta</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate>${ruta ? `<p class="hint">Va adentro de ${C.esc(ruta)}.</p>` : ''}
      ${libres.length ? `<div class="field"><label for="cn-al">¿Es para un alumno?</label><select id="cn-al"><option value="">No, le pongo otro nombre</option>${libres.map(a => `<option value="${C.esc(a.id)}">${C.esc(a.nombre)}</option>`).join('')}</select></div>` : ''}
      <div class="field" id="cn-cnom"><label for="cn-nom">Nombre de la carpeta</label><input id="cn-nom" autocomplete="off" placeholder="${ruta ? 'Ej: Meso 1' : 'Ej: Hipertrofia'}"></div>
      <p class="error" hidden></p><button class="btn primary block" type="submit">Crear carpeta</button></form>`);
  const al = h.querySelector('#cn-al'), nom = h.querySelector('#cn-nom'), err = h.querySelector('.error');
  if (al) al.onchange = () => { h.querySelector('#cn-cnom').hidden = !!al.value; };
  (al || nom).focus();
  h.querySelector('form').onsubmit = ev => {
    ev.preventDefault();
    const a = alumnos.find(x => x.id === al?.value), n = a ? carpetaDeAlumno(a, regs) : limpiar(nom.value), nueva = ruta ? ruta + SEP + n : n;
    const fail = t => { err.textContent = t; err.hidden = false; };
    if (!n) return fail('Poné un nombre a la carpeta.');
    if (hay.some(r => r.toLowerCase() === nueva.toLowerCase())) return fail('Ya hay una carpeta con ese nombre.');
    C.busy(h.querySelector('[type=submit]'), async () => { await asegurarCarpeta(nueva, a?.id); cerrar(); C.toast('Carpeta creada'); ir(nueva); });
  };
}

// Guarda rutinas en una carpeta ('' = sin carpeta). La carpeta se anota primero, con su alumno si es de uno.
async function guardarEn(rutinas, ruta, { alumnos, regs }) {
  if (ruta) {
    const top = partes(ruta)[0], a = alumnos.find(x => carpetaDeAlumno(x, regs) === top);
    await asegurarCarpeta(top, a?.id); await asegurarCarpeta(ruta);
  }
  return Promise.all(rutinas.map(x => C.store.saveRutina({ ...x, carpeta: ruta })));
}
// Desde una carpeta: marcar rutinas ya armadas para guardarlas acá.
function hojaTraer(items, datos, ruta) {
  const l = items.filter(x => (x.carpeta || '') !== ruta).sort((a, b) => orden(a.carpeta || '', b.carpeta || '') || orden(a.nombre || '', b.nombre || ''));
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">Agregar a ${C.esc(nombreDe(ruta))}</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate><p class="hint">Marcá las rutinas que querés guardar en esta carpeta. Las que están en otra carpeta se mudan a esta.</p>
      ${l.length > 6 ? '<input id="ct-q" type="search" autocomplete="off" aria-label="Buscar rutina" placeholder="Buscar por nombre o carpeta">' : ''}
      <div class="traer">${l.map(x => `<label class="check" data-q="${C.esc(`${x.nombre} ${x.carpeta || ''}`.toLowerCase())}"><input type="checkbox" value="${C.esc(x.id)}"><span>${C.esc(x.nombre)}<br><span class="sub">${C.esc(x.carpeta || 'Sin carpeta')}</span></span></label>`).join('')}</div>
      <button class="btn primary block" type="submit" disabled>Agregar</button></form>`);
  const ok = h.querySelector('[type=submit]'), q = h.querySelector('#ct-q'), marcadas = () => [...h.querySelectorAll('.traer input:checked')].map(i => i.value);
  h.querySelector('.traer').onchange = () => { const n = marcadas().length; ok.disabled = !n; ok.textContent = n ? `Agregar ${cuantas(n)}` : 'Agregar'; };
  if (q) q.oninput = () => { const t = q.value.trim().toLowerCase(); h.querySelectorAll('.traer label').forEach(x => { x.hidden = !x.dataset.q.includes(t); }); };
  h.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); const ids = marcadas(); if (!ids.length) return;
    C.busy(ok, async () => { await guardarEn(l.filter(x => ids.includes(x.id)), ruta, datos); cerrar(); C.toast(ids.length === 1 ? 'Rutina guardada en la carpeta' : 'Rutinas guardadas en la carpeta'); ir(ruta); });
  };
}
// Desde una rutina: elegir en qué carpeta va, sin entrar a editarla.
export async function moverRutina(r) {
  const [items, datos] = await Promise.all([C.store.listRutinas(), cargarCarpetas()]);
  let ruta = r.carpeta || '';
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">Guardar en una carpeta</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate><p class="hint">${C.esc(r.nombre)}</p>${ubicacionHtml(ruta, items, datos)}
      <button class="btn primary block" type="submit">Guardar</button></form>`);
  conectarUbicacion(items, datos, v => { ruta = v; });
  h.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); if (ruta === (r.carpeta || '')) return cerrar();
    C.busy(h.querySelector('[type=submit]'), async () => {
      await guardarEn([r], ruta, datos); cerrar(); C.toast(ruta ? `Guardada en ${ruta}` : 'Quedó sin carpeta');
      dispatchEvent(new HashChangeEvent('hashchange'));
    });
  };
}

// Desde el calendario: guardar una sesión como rutina de la biblioteca. "listo" recibe la rutina guardada.
export async function guardarComoRutina({ nombre, bloques, ruta = '' }, listo) {
  const [items, datos] = await Promise.all([C.store.listRutinas(), cargarCarpetas()]);
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">Guardar en la biblioteca</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate><div class="field"><label for="gr-nom">Nombre de la rutina</label><input id="gr-nom" value="${C.esc(nombre)}" placeholder="Ej: Fuerza tren inferior" autocomplete="off"></div>
      ${ubicacionHtml(ruta, items, datos)}<p class="hint">Se guarda una copia: la sesión del calendario no cambia.</p>
      <p class="error" hidden></p><button class="btn primary block" type="submit">Guardar rutina</button></form>`);
  conectarUbicacion(items, datos, v => { ruta = v; });
  const nom = h.querySelector('#gr-nom'), err = h.querySelector('.error'); nom.focus(); nom.select();
  h.querySelector('form').onsubmit = ev => {
    ev.preventDefault();
    const n = nom.value.trim(), fail = t => { err.textContent = t; err.hidden = false; nom.focus(); };
    if (!n) return fail('Poné un nombre a la rutina.');
    if (items.some(x => (x.carpeta || '') === ruta && (x.nombre || '').trim().toLowerCase() === n.toLowerCase())) return fail(`Ya hay una rutina con ese nombre ${ruta ? 'en esa carpeta' : 'sin carpeta'}. Poné otro.`);
    C.busy(h.querySelector('[type=submit]'), async () => {
      const [r] = await guardarEn([{ nombre: n, descripcion: '', tags: [], semanas: 1, bloques }], ruta, datos);
      cerrar(); C.toast(ruta ? `Rutina guardada en ${ruta}` : 'Rutina guardada en la biblioteca'); listo?.(r);
    });
  };
}

function hojaEditar(items, ruta) {
  const suyas = items.filter(x => dentro(x.carpeta || '', ruta)), arriba = madre(ruta);
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">${C.esc(nombreDe(ruta))}</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate><div class="field"><label for="ce-nom">Nombre de la carpeta</label><input id="ce-nom" autocomplete="off" value="${C.esc(nombreDe(ruta))}"></div>
      <p class="error" hidden></p><button class="btn primary block" type="submit">Guardar nombre</button></form>
    <button class="btn ghost block" type="button" id="ce-del">Borrar carpeta</button>
    <p class="hint">${suyas.length ? `Las rutinas no se borran: ${suyas.length === 1 ? 'la que tiene pasa' : `las ${suyas.length} que tiene pasan`} a ${arriba ? C.esc(arriba) : '“Sin carpeta”'}.` : 'No tiene rutinas.'}</p>`);
  // Mueve las rutinas primero y la carpeta al final: si algo falla, no queda ninguna rutina perdida.
  const mover = async (cambia, regsDe) => {
    await Promise.all(suyas.map(x => C.store.saveRutina({ ...x, carpeta: cambia(x.carpeta) })));
    await C.store.saveCarpetasRutinas(regsDe(await C.store.getCarpetasRutinas() || []));
  };
  h.querySelector('form').onsubmit = ev => {
    ev.preventDefault();
    const n = limpiar(h.querySelector('#ce-nom').value), nueva = arriba ? arriba + SEP + n : n, err = h.querySelector('.error');
    if (!n) { err.textContent = 'Poné un nombre a la carpeta.'; err.hidden = false; return; }
    if (nueva === ruta) return cerrar();
    C.busy(h.querySelector('[type=submit]'), async () => {
      const regs = await C.store.getCarpetasRutinas() || [];
      if (todas(items, regs).some(r => r !== ruta && r.toLowerCase() === nueva.toLowerCase())) { err.textContent = 'Ya hay una carpeta con ese nombre.'; err.hidden = false; return; }
      const cambia = r => dentro(r, ruta) ? nueva + r.slice(ruta.length) : r;
      await mover(cambia, l => l.some(x => x.ruta === ruta) ? l.map(x => ({ ...x, ruta: cambia(x.ruta) })) : [...l.map(x => ({ ...x, ruta: cambia(x.ruta) })), { ruta: nueva }]);
      cerrar(); C.toast('Nombre cambiado'); ir(nueva);
    });
  };
  const del = h.querySelector('#ce-del');
  del.onclick = () => {
    if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Tocá de nuevo para borrar la carpeta'; return; }
    C.busy(del, async () => { await mover(() => arriba, l => l.filter(x => !dentro(x.ruta, ruta))); cerrar(); C.toast('Carpeta borrada'); ir(arriba); });
  };
}

/* ---------- Elegir dónde guardar una rutina ---------- */
// Dos casilleros: la carpeta (o el alumno) y, si se quiere, una carpeta adentro.
export function ubicacionHtml(valor, items, { alumnos, regs }) {
  const l = todas(items, regs), arriba = partes(valor)[0] || '', tops = [...new Set([...l.filter(r => !r.includes(SEP)), arriba].filter(Boolean))].sort(orden);
  const sin = [...new Set(alumnos.map(a => carpetaDeAlumno(a, regs)))].filter(r => !tops.includes(r)).sort(orden), op = r => `<option value="${C.esc(r)}" ${r === arriba ? 'selected' : ''}>${C.esc(r)}</option>`;
  return `<div class="grid2 ubic"><div class="field"><label for="u-top">Carpeta</label><select id="u-top"><option value="">Sin carpeta</option>${tops.map(op).join('')}${sin.length ? `<optgroup label="Alumnos sin carpeta (se crea sola)">${sin.map(op).join('')}</optgroup>` : ''}</select></div>
    <div class="field" id="u-csub" ${arriba ? '' : 'hidden'}><label for="u-sub">Carpeta adentro (opcional)</label><input id="u-sub" value="${C.esc(partes(valor).slice(1).join(SEP))}" list="u-subs" placeholder="Ej: Meso 1" autocomplete="off">
      <datalist id="u-subs">${l.filter(r => arriba && r.startsWith(arriba + SEP)).map(r => `<option value="${C.esc(r.slice(arriba.length + SEP.length))}">`).join('')}</datalist></div></div>`;
}
export function conectarUbicacion(items, { regs }, cambia) {
  const top = C.$('#u-top'), sub = C.$('#u-sub'); if (!top) return;
  const avisa = () => cambia([top.value, ...sub.value.split('/').map(t => limpiar(t))].filter((t, i) => t && (i === 0 || top.value)).join(SEP));
  top.onchange = () => {
    sub.value = ''; C.$('#u-csub').hidden = !top.value;
    C.$('#u-subs').innerHTML = todas(items, regs).filter(r => top.value && r.startsWith(top.value + SEP)).map(r => `<option value="${C.esc(r.slice(top.value.length + SEP.length))}">`).join('');
    avisa();
  };
  sub.oninput = avisa;
}
// Opciones de un desplegable de rutinas, agrupadas por carpeta y con la del alumno primero.
export function opcionesRutinas(rutinas, primera, elegida) {
  const g = new Map(); rutinas.forEach(r => { const k = r.carpeta || ''; g.set(k, [...(g.get(k) || []), r]); });
  const mia = k => primera && dentro(k, primera) ? 0 : k ? 1 : 2;
  return [...g].sort(([a], [b]) => mia(a) - mia(b) || orden(a, b)).map(([k, l]) => `<optgroup label="${C.esc(k || 'Sin carpeta')}">${l.sort((a, b) => orden(a.nombre || '', b.nombre || '')).map(r => `<option value="${C.esc(r.id)}" ${r.id === elegida ? 'selected' : ''}>${C.esc(r.nombre)}${(r.semanas || 1) > 1 ? ` (${r.semanas} semanas)` : ''}</option>`).join('')}</optgroup>`).join('');
}
export const primeraRutina = (rutinas, primera) => rutinas.filter(r => primera && dentro(r.carpeta || '', primera)).sort((a, b) => orden(a.carpeta, b.carpeta) || orden(a.nombre || '', b.nombre || ''))[0] || rutinas[0];
