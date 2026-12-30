// Ventana para elegir un ejercicio en dos pasos: primero el tipo y después los ejercicios de ese tipo.
// La usan las planillas (rutinas, bloques y sesiones) y la hoja de ejercicio del calendario.
import { ico } from './iconos.js?v=20261230-0000';
import { AGRUPACIONES, cambiarTipo, gruposDe, colorGrupo, thumb } from './biblioteca.js?v=20261230-0000';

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
