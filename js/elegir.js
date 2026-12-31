// Ventana para elegir un ejercicio en dos pasos: primero el tipo y después los ejercicios de ese tipo.
// La usan las planillas (rutinas, bloques y sesiones) y la hoja de ejercicio del calendario.
import { ico } from './iconos.js?v=20261231-0110';
import { AGRUPACIONES, cambiarTipo, gruposDe, colorGrupo, thumb } from './biblioteca.js?v=20261231-0110';

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/* ---------- Ventana suelta (va por encima de la pantalla, sin redibujarla) ---------- */
let cerrarActual = null;
export function abrirHoja(html, { ancha = false, alCerrar = null } = {}) {
  cerrarActual?.();
  const caja = document.createElement('div');
  caja.className = 'suelta';
  caja.innerHTML = `<div class="velo" data-csuelta></div><div class="hoja${ancha ? ' ancha' : ''}" role="dialog" aria-modal="true" aria-labelledby="hs-t" tabindex="-1">${html}</div>`;
  document.body.append(caja);
  const h = caja.querySelector('.hoja');
  const cerrar = (callado = false) => { if (cerrarActual !== cerrar) return; cerrarActual = null; caja.remove(); if (callado !== true) alCerrar?.(); };
  cerrarActual = cerrar;
  caja.addEventListener('click', ev => { if (ev.target.closest('[data-csuelta]')) cerrar(); });
  caja.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { ev.stopPropagation(); return cerrar(); }
    if (ev.key !== 'Tab') return;
    const l = [...h.querySelectorAll('button, input, select')].filter(x => !x.disabled && x.offsetParent); if (!l.length) return;
    const i = l.indexOf(document.activeElement);
    if (ev.shiftKey ? i <= 0 : i === l.length - 1) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); }
  });
  h.focus({ preventScroll: true });
  return { h, cerrar };
}
addEventListener('hashchange', () => cerrarActual?.(true));

/* ---------- Elegir ejercicio ---------- */
const OTROS = 'Otros';
const deTipo = (e, t) => t === OTROS ? !gruposDe(e).length : gruposDe(e).includes(t);
let lib = [];
// Los ejercicios que se ofrecen en la pantalla abierta.
export function usarEjercicios(l) {
  const vistos = new Set();
  lib = l.filter(e => { const k = norm(e.nombre); if (!k || vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
// Casillero "Ejercicio": no se escribe adentro, al tocarlo abre la ventana.
export const attrsElegir = 'data-elegir-ej readonly aria-haspopup="dialog"';
const tactil = () => !matchMedia('(pointer: fine)').matches;

export function elegirEjercicio(input, inicial = '', tipoInicial = '') {
  let tipo = tipoInicial, q = inicial;
  const actual = lib.find(e => norm(e.nombre) === norm(input.value)), suyos = actual ? gruposDe(actual) : [];
  const { h, cerrar } = abrirHoja(`
    <div class="hojatop"><button type="button" class="btn small" id="el-volver" hidden>‹ Tipos</button><h2 id="hs-t"></h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <input id="el-q" type="search" autocomplete="off" aria-label="Buscar ejercicio">
    <div id="el-res"></div>`, { ancha: true, alCerrar: () => { if (input.isConnected) input.focus({ preventScroll: true }); } });
  h.classList.add('elegir-ej');
  const $ = s => h.querySelector(s), buscar = $('#el-q'), res = $('#el-res');
  const pintar = () => {
    const t = norm(q), de = tipo ? lib.filter(e => deTipo(e, tipo)) : lib;
    $('#hs-t').textContent = tipo || 'Tipo de ejercicio';
    $('#el-volver').hidden = !tipo;
    buscar.placeholder = tipo ? 'Buscar en este tipo' : 'O buscá por nombre';
    if (!tipo && !t) {
      const tipos = [...AGRUPACIONES, OTROS].map(g => [g, lib.filter(e => deTipo(e, g)).length]).filter(([, n]) => n);
      res.innerHTML = `<div class="el-tipos">${tipos.map(([g, n]) => `<button type="button" data-tipo="${esc(g)}" class="${suyos.includes(g) ? 'actual' : ''}" style="--bc:${colorGrupo(g)}"><i aria-hidden="true"></i><span>${esc(g)}</span><b>${n}</b></button>`).join('')}</div>`;
      return;
    }
    const l = de.filter(e => t.split(/\s+/).every(p => norm(e.nombre).includes(p)));
    res.innerHTML = `${l.length ? `<ul class="el-ejs">${l.map(e => `<li><button type="button" data-nom="${esc(e.nombre)}" ${e === actual ? 'aria-current="true"' : ''}>${thumb(e)}<span>${esc(e.nombre)}</span></button>${e.id ? `<button type="button" class="el-ct" data-ct="${esc(e.id)}" aria-label="Cambiar el tipo de ${esc(e.nombre)}" title="Cambiar tipo">${ico('lapiz')}</button>` : ''}</li>`).join('')}</ul>` : '<p class="hint">No hay ejercicios con ese nombre.</p>'}
      ${t && !lib.some(e => norm(e.nombre) === t) ? `<button type="button" class="btn block" data-nom="${esc(q.trim())}">Usar “${esc(q.trim())}” (no está en la biblioteca)</button>` : ''}`;
  };
  const elegir = nombre => {
    input.value = nombre; cerrar();
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
    // En la compu, el cursor pasa a los kilos para seguir cargando.
    if (!tactil()) input.closest('tr')?.querySelector('[data-k="carga"]')?.focus();
  };
  const irA = t => { tipo = t; q = ''; buscar.value = ''; pintar(); h.scrollTop = 0; if (tactil()) h.focus({ preventScroll: true }); else buscar.focus(); };
  buscar.oninput = () => { q = buscar.value; pintar(); };
  buscar.onkeydown = ev => {
    if (ev.key !== 'Enter') return; ev.preventDefault();
    const b = res.querySelectorAll('[data-nom]'); if (norm(q) && b.length === 1) elegir(b[0].dataset.nom);
  };
  h.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.ct) { const e = lib.find(x => x.id === b.dataset.ct), t = tipo, q0 = q; cerrar(true); return cambiarTipo(e, () => { if (input.isConnected) elegirEjercicio(input, q0, t); }); }
    if (b.dataset.tipo) irA(b.dataset.tipo); else if (b.id === 'el-volver') irA(''); else if (b.dataset.nom !== undefined) elegir(b.dataset.nom);
  });
  buscar.value = q; pintar();
  if (!tactil()) buscar.focus();
}
document.addEventListener('click', ev => { const i = ev.target.closest?.('input[data-elegir-ej]'); if (i) elegirEjercicio(i); });
document.addEventListener('keydown', ev => {
  const i = ev.target; if (!i.matches?.('input[data-elegir-ej]') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const letra = ev.key.length === 1 && ev.key !== ' ';
  if (letra || ['Enter', ' ', 'ArrowDown'].includes(ev.key)) { ev.preventDefault(); elegirEjercicio(i, letra ? ev.key : ''); }
});

/* ---------- Insertar bloques enteros ---------- */
// La parte de la sesión se deduce del nombre del bloque.
const PARTES = [['Entrada en calor', /calor|activaci|movilidad|calentamiento/], ['Potencia', /potencia|balistic|salto|pliom|olimpic|velocidad/],
  ['Zona media', /zona media|core|abdomin/], ['Vuelta a la calma', /calma|elonga|estira|flexib|finaliz/],
  ['Parte principal', /principal|fuerza|desarrollo|complement|hipertrofia|tren |circuito/]];
const ORDEN_PARTES = ['Entrada en calor', 'Potencia', 'Parte principal', 'Zona media', 'Vuelta a la calma', 'Otros'];
export const parteDe = nombre => { const t = norm(nombre); return PARTES.find(([, re]) => re.test(t))?.[0] || 'Otros'; };
const conNombre = b => (b.ejercicios || []).filter(e => (e.nombre || '').trim());
// Los bloques guardados y los que ya están en las rutinas; los iguales aparecen una sola vez.
function juntarBloques(guardados, rutinas) {
  const vistos = new Set(), l = [];
  const sumar = (b, origen, lib) => {
    const ejs = conNombre(b); if (!ejs.length) return;
    const k = JSON.stringify([norm(b.nombre), ejs.map(e => [norm(e.nombre), e.series ?? '', e.reps ?? '', e.carga ?? ''].map(String))]);
    if (vistos.has(k)) return; vistos.add(k);
    l.push({ b, ejs, origen, lib, nombre: (b.nombre || '').trim() || 'Bloque', parte: parteDe(b.nombre) });
  };
  guardados.forEach(b => sumar(b, 'Bloque guardado', b));
  rutinas.forEach(r => (r.bloques || []).forEach(b => sumar(b, r.nombre || 'Rutina', null)));
  return l;
}
export const hayBloques = (guardados, rutinas) => guardados.some(b => conNombre(b).length) || rutinas.some(r => (r.bloques || []).some(b => conNombre(b).length));
// Ventana para marcar uno o varios bloques; "listo" los recibe en el orden en que se marcaron.
export function elegirBloques(guardados, rutinas, listo) {
  const todos = juntarBloques(guardados, rutinas), marcados = [], nG = todos.filter(x => x.lib).length; let parte = '', q = '', soloG = false;
  const partes = ORDEN_PARTES.filter(p => todos.some(x => x.parte === p));
  const { h, cerrar } = abrirHoja(`
    <div class="hojatop"><h2 id="hs-t">Insertar bloques</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    ${partes.length > 1 ? `<div class="chips eb-partes">${['', ...partes].map(p => `<button type="button" class="btn small" data-parte="${esc(p)}" aria-pressed="${p === ''}">${esc(p || 'Todos')} <b>${p ? todos.filter(x => x.parte === p).length : todos.length}</b></button>`).join('')}</div>` : ''}
    ${nG && nG < todos.length ? `<label class="check eb-solo"><input type="checkbox" id="eb-g"><span>Solo mis bloques guardados (${nG})</span></label>` : ''}
    <input id="eb-q" type="search" autocomplete="off" aria-label="Buscar bloque" placeholder="Buscar por bloque, ejercicio o rutina">
    <div class="eb-lista">${todos.map((x, i) => `<label class="check" data-i="${i}"><input type="checkbox" value="${i}"><span><b>${esc(x.nombre)}</b> <span class="sub">${esc(x.lib ? x.origen : `De ${x.origen}`)}</span>
      <span class="eb-ejs">${x.ejs.map(e => `${esc(e.nombre)}${e.series || e.reps ? ` <i>${esc([e.series, e.reps].filter(v => v || v === 0).join('×'))}</i>` : ''}`).join(' · ')}</span></span></label>`).join('')}
      <p class="hint" id="eb-nada" hidden>No hay bloques así.</p></div>
    <div class="eb-pie"><button type="button" class="btn primary block" id="eb-ok" disabled>Marcá los bloques que querés insertar</button></div>`, { ancha: true });
  h.classList.add('elegir-bl');
  const ok = h.querySelector('#eb-ok');
  const filtrar = () => {
    const t = norm(q).split(/\s+/).filter(Boolean); let n = 0;
    h.querySelectorAll('.eb-lista label').forEach(li => {
      const x = todos[li.dataset.i], txt = norm([x.nombre, x.origen, ...x.ejs.map(e => e.nombre)].join(' '));
      li.hidden = (soloG && !x.lib) || !!(parte && x.parte !== parte) || !t.every(p => txt.includes(p)); if (!li.hidden) n++;
    });
    h.querySelector('#eb-nada').hidden = n > 0;
  };
  const g = h.querySelector('#eb-g'); if (g) g.onchange = () => { soloG = g.checked; filtrar(); };
  h.querySelector('#eb-q').oninput = ev => { q = ev.target.value; filtrar(); };
  h.querySelectorAll('[data-parte]').forEach(b => { b.onclick = () => { parte = b.dataset.parte; h.querySelectorAll('[data-parte]').forEach(o => o.setAttribute('aria-pressed', o === b)); filtrar(); }; });
  h.querySelector('.eb-lista').onchange = ev => {
    const i = Number(ev.target.value); if (ev.target.checked) marcados.push(i); else marcados.splice(marcados.indexOf(i), 1);
    ok.disabled = !marcados.length; ok.textContent = !marcados.length ? 'Marcá los bloques que querés insertar' : marcados.length === 1 ? 'Insertar 1 bloque' : `Insertar ${marcados.length} bloques`;
  };
  ok.onclick = () => { const l = marcados.map(i => todos[i]); cerrar(true); listo(l); };
}
