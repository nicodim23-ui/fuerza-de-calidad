// Seguimiento de cada alumno: Estadísticas, Informe del mes para mandarle y Evaluaciones (tests).
// Todo sale de lo que ya se guarda (sesiones, reportes y wellness); lo único nuevo son las evaluaciones.
import { WELLNESS, puntajeWellness, valorWellness } from './alumno.js?v=20261230-0000';
import { hechoEn, maxKg, kgTxt, fechaReal } from './registro.js?v=20261230-0000';

let C;
export function initSeguimiento(ctx) { C = ctx; }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const lunesDe = iso => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
const dm = iso => { const d = parseISO(iso); return `${d.getDate()}/${d.getMonth() + 1}`; };
const dma = iso => { const d = parseISO(iso); return `${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; };
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const enc = encodeURIComponent;
const prom = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const suma = l => l.reduce((a, b) => a + b, 0);
const num = (n, d = 0) => n.toLocaleString('es-AR', { maximumFractionDigits: d });
const selAlumno = (alumnos, id) => `<div class="field"><label for="sg-al">Alumno</label><select id="sg-al">${alumnos.map(a => `<option value="${C.esc(a.id)}" ${a.id === id ? 'selected' : ''}>${C.esc(a.nombre)}</option>`).join('')}</select></div>`;
const sinAlumnos = titulo => { C.view.innerHTML = C.head(titulo) + `<div class="empty"><p>Todavía no cargaste alumnos.</p></div><a class="btn primary block" href="#/alumnos/nuevo">Agregar alumno</a>`; };
let ultimoAlumno = ''; // el último que se miró, para no volver a elegirlo

/* ---------- Gráfico de una sola serie: barras o línea ---------- */
// pts: [{ x: etiqueta corta, t: etiqueta larga, v: valor }]. Se dibuja al ancho real para que el texto no se achique.
function grafico(box, pts, { tipo = 'barras', max = 0, f = v => num(v), desdeCero = true } = {}) {
  const W = Math.max(260, Math.round(box.clientWidth || 320)), H = 190, izq = 38, der = 12, arr = 20, aba = 22;
  const vs = pts.map(p => p.v), alto = max || Math.max(...vs, 1);
  let lo = 0, hi = alto, paso = 5;
  if (!max) {
    if (!desdeCero) { const mn = Math.min(...vs), mx = Math.max(...vs), mar = Math.max((mx - mn) * .25, mx * .05, 1); lo = Math.max(0, mn - mar); hi = mx + mar; }
    paso = (() => { const b = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(b)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= b) || 10 * p; })();
    lo = Math.floor(lo / paso) * paso; hi = Math.ceil(hi / paso) * paso;
  }
  const y = v => arr + (H - arr - aba) * (1 - (v - lo) / (hi - lo || 1)), ancho = (W - izq - der) / pts.length, cx = i => izq + ancho * (i + .5);
  const lineas = Array.from({ length: Math.round((hi - lo) / paso) + 1 }, (_, k) => lo + paso * k), cada = Math.ceil(pts.length / Math.max(2, Math.floor((W - izq) / 46)));
  const bw = Math.min(24, Math.max(3, ancho - 4)), ult = pts.length - 1;
  const marca = (p, i) => {
    if (tipo === 'linea') return `<circle cx="${cx(i)}" cy="${y(p.v)}" r="4.5" fill="#E66923" stroke="#fff" stroke-width="2"/>`;
    const t = y(p.v), h = Math.max(0, H - aba - t), r = Math.min(4, bw / 2, h);
    return p.v ? `<path d="M${cx(i) - bw / 2} ${H - aba}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="#E66923"/>` : '';
  };
  box.innerHTML = `<p class="lee" aria-live="polite"></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${C.esc(box.dataset.t)}: ${pts.length} datos, el último ${C.esc(f(pts[ult].v))}">
      ${lineas.map(v => `<line x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(32,35,42,${v === lo ? .25 : .09})"/><text x="${izq - 6}" y="${y(v) + 4}" text-anchor="end">${num(v, hi - lo < 9 ? 1 : 0)}</text>`).join('')}
      ${tipo === 'linea' ? `<polyline points="${pts.map((p, i) => `${cx(i)},${y(p.v)}`).join(' ')}" fill="none" stroke="#E66923" stroke-width="2" stroke-linejoin="round"/>` : ''}
      <rect class="cur" x="0" y="${arr}" width="${Math.max(bw + 6, 10)}" height="${H - arr - aba}" rx="4" fill="rgba(32,35,42,.07)" visibility="hidden"/>
      ${pts.map(marca).join('')}
      <text class="dl" x="${Math.min(cx(ult), W - der - 14)}" y="${y(pts[ult].v) - 8}" text-anchor="middle">${C.esc(f(pts[ult].v))}</text>
      ${pts.map((p, i) => (ult - i) % cada ? '' : `<text x="${cx(i)}" y="${H - 6}" text-anchor="middle">${C.esc(p.x)}</text>`).join('')}
    </svg>
    <details><summary>Ver los números</summary><div class="tscroll"><table class="tdatos"><tbody>${pts.map(p => `<tr><th scope="row">${C.esc(p.t)}</th><td>${C.esc(f(p.v))}</td></tr>`).join('')}</tbody></table></div></details>`;
  const lee = box.querySelector('.lee'), cur = box.querySelector('.cur'), svg = box.querySelector('svg');
  const ver = (i, marcar) => { lee.innerHTML = `${C.esc(pts[i].t)}: <b>${C.esc(f(pts[i].v))}</b>`; cur.setAttribute('visibility', marcar ? 'visible' : 'hidden'); cur.setAttribute('x', cx(i) - Math.max(bw + 6, 10) / 2); };
  ver(ult);
  svg.onpointermove = svg.onpointerdown = ev => { const r = svg.getBoundingClientRect(); ver(Math.max(0, Math.min(ult, Math.floor(((ev.clientX - r.left) * W / r.width - izq) / ancho))), true); };
  svg.onpointerleave = () => ver(ult);
}

/* ---------- Estadísticas ---------- */
// Las sesiones recuperadas o adelantadas cuentan el día en que se hicieron.
const enSuDia = l => l.map(x => ({ ...x, fecha: fechaReal(x) })).sort((p, q) => p.fecha.localeCompare(q.fecha));
const PERIODOS = [[4, '4 semanas'], [12, '3 meses'], [26, '6 meses']];
let semanas = 4, ejSel = '';
export async function viewEstadisticas(id = '') {
  C.setNav('inicio'); C.view.className = 'view wide';
  const volver = '<a class="back" href="#/inicio">‹ Inicio</a>';
  C.view.innerHTML = volver + C.head('Estadísticas') + '<p class="hint">Cargando…</p>';
  const alumnos = await C.store.listAlumnos(); if (!alumnos.length) return sinAlumnos('Estadísticas');
  const a = alumnos.find(x => x.id === (id || ultimoAlumno)) || alumnos[0]; ultimoAlumno = a.id;
  const [asig, well] = await Promise.all([C.store.listAsignaciones(a.id).then(enSuDia), C.store.listWellness(a.id).catch(() => [])]);

  function render() {
    const hoy = C.hoyISO(), ini = addDays(lunesDe(hoy), -7 * (semanas - 1)), sem = Array.from({ length: semanas }, (_, k) => addDays(ini, 7 * k));
    const ses = asig.filter(x => x.fecha >= ini && x.fecha <= hoy), ws = well.filter(w => w.fecha >= ini && w.fecha <= hoy);
    const hechas = ses.filter(x => x.estado === 'hecha'), rep = hechas.filter(x => x.reporte?.duracion);
    // Lo de hoy sin hacer no cuenta como incumplido: el día no terminó.
    const debia = ses.filter(x => x.fecha < hoy || x.estado === 'hecha'), porc = debia.length ? Math.round(hechas.length / debia.length * 100) : 0;
    const semTxt = l => `Semana del ${dm(l)} al ${dm(addDays(l, 6))}`;
    const porSem = (l, val, junta) => sem.map(s => [s, l.filter(x => lunesDe(x.fecha) === s)]).filter(([, v]) => v.length || junta === suma).map(([s, v]) => ({ x: dm(s), t: semTxt(s), v: junta(v.map(val)) }));
    // 4 semanas: un dato por sesión. Más largo: promedio por semana, para que se pueda leer.
    const serie = (l, val) => semanas === 4 ? l.map(x => ({ x: dm(x.fecha), t: dm(x.fecha), v: val(x) })) : porSem(l, val, prom);
    const sub = semanas === 4 ? 'Cada sesión' : 'Promedio por semana';
    // Kilos: ejercicios con peso cargado en el período.
    const kg = new Map();
    ses.forEach(x => hechoEn(x).forEach(h => { const m = maxKg(h.series); if (!m || !h.k) return; const e = kg.get(h.k) || { k: h.k, nombre: h.nombre, pts: [] }; const u = e.pts[e.pts.length - 1]; if (u?.f === x.fecha) u.v = Math.max(u.v, m); else e.pts.push({ f: x.fecha, x: dm(x.fecha), t: dm(x.fecha), v: m }); kg.set(h.k, e); }));
    const ejs = [...kg.values()].sort((p, q) => q.pts.length - p.pts.length || p.nombre.localeCompare(q.nombre, 'es'));
    if (!ejs.some(e => e.k === ejSel)) ejSel = ejs[0]?.k || '';
    const G = [
      ['carga', 'Carga por semana', 'Minutos × esfuerzo de cada sesión, sumados', rep.length ? porSem(rep, x => Number(x.reporte.carga) || 0, suma) : [], {}],
      ['dur', 'Duración', `${sub}, en minutos`, serie(rep, x => Number(x.reporte.duracion)), { f: v => `${num(v)} min` }],
      ['rpe', 'Esfuerzo', `${sub}, del 1 al 10`, serie(rep.filter(x => x.reporte.rpe), x => Number(x.reporte.rpe)), { max: 10, f: v => num(v, 1) }],
      ['well', 'Wellness', `${semanas === 4 ? 'Cada día' : 'Promedio por semana'}, de 5 a 25 (más alto es mejor)`, serie(ws, puntajeWellness), { max: 25, f: v => num(v, 1) }]
    ];
    const graf = ([k, t, s, pts]) => `<section class="panel graf"><div><h2>${t}</h2><p class="hint">${s}</p></div>${pts.length ? `<div data-g="${k}" data-t="${t}"></div>` : `<p class="hint">Todavía no hay datos en este período.</p>`}</section>`;
    C.view.innerHTML = volver + C.head('Estadísticas', a.nombre) + C.demoNotice() + `
      <div class="segtool">${selAlumno(alumnos, a.id)}
        <div class="seg" role="group" aria-label="Período">${PERIODOS.map(([n, t]) => `<button type="button" data-per="${n}" aria-pressed="${semanas === n}">${t}</button>`).join('')}</div>
        <a class="btn primary" href="#/informe/${enc(a.id)}">Informe del mes</a></div>
      <div class="stats four">
        <div class="stat"><b>${debia.length ? `${porc}%` : '—'}</b><span>Cumplió ${hechas.length} de ${debia.length} sesiones</span></div>
        <div class="stat"><b>${rep.length ? num(suma(rep.map(x => Number(x.reporte.duracion)))) : '—'}</b><span>Minutos entrenados</span></div>
        <div class="stat"><b>${rep.length ? num(prom(rep.filter(x => x.reporte.rpe).map(x => Number(x.reporte.rpe))), 1) : '—'}</b><span>Esfuerzo promedio</span></div>
        <div class="stat"><b>${ws.length ? num(prom(ws.map(puntajeWellness)), 1) : '—'}</b><span>Wellness promedio (de 25)</span></div>
      </div>
      <div class="graficos">${G.map(graf).join('')}
        <section class="panel graf"><div><h2>Kilos por ejercicio</h2><p class="hint">El peso más alto de cada día</p></div>
          ${ejs.length ? `<div class="field"><label for="sg-ej">Ejercicio</label><select id="sg-ej">${ejs.map(e => `<option value="${C.esc(e.k)}" ${e.k === ejSel ? 'selected' : ''}>${C.esc(e.nombre)}</option>`).join('')}</select></div><div data-g="kg" data-t="Kilos"></div>` : '<p class="hint">Aparece cuando el alumno carga los kilos de sus series.</p>'}</section>
        <section class="panel graf"><div><h2>Wellness por pregunta</h2><p class="hint">Promedio del período, del 1 al 5</p></div>
          ${ws.length ? `<ul class="wprom">${WELLNESS.map(p => { const v = prom(ws.map(w => valorWellness(w, p)).filter(Boolean)); return `<li><span>${p.i} ${C.esc(p.q.replace(/^¿|\?$/g, ''))}</span><span class="barra"><i style="width:${v / 5 * 100}%"></i></span><b>${num(v, 1)}</b></li>`; }).join('')}</ul>` : '<p class="hint">Todavía no hay datos en este período.</p>'}</section>
      </div>`;
    G.forEach(([k, , , pts, op]) => { const b = C.view.querySelector(`[data-g="${k}"]`); if (b) grafico(b, pts, op); });
    const dibKg = () => { const b = C.view.querySelector('[data-g="kg"]'), e = ejs.find(x => x.k === ejSel); if (b && e) grafico(b, e.pts, { tipo: 'linea', desdeCero: false, f: v => `${kgTxt(v)} kg` }); };
    dibKg();
    C.$('#sg-al').onchange = ev => { location.hash = `#/estadisticas/${enc(ev.target.value)}`; };
    if (C.$('#sg-ej')) C.$('#sg-ej').onchange = ev => { ejSel = ev.target.value; dibKg(); };
    C.view.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { semanas = Number(b.dataset.per); render(); });
  }
  render();
}

/* ---------- Informe del mes: una imagen para mandarle al alumno ---------- */
const mesTxt = m => { const [y, k] = m.split('-').map(Number); return `${MESES[k - 1]} ${y}`; };
const otroMes = (m, n) => { const [y, k] = m.split('-').map(Number); return toISO(new Date(y, k - 1 + n, 1)).slice(0, 7); };
export async function viewInforme(id, mes = '') {
  C.setNav('inicio'); C.view.className = 'view wide';
  const volver = `<a class="back" href="#/estadisticas/${enc(id)}">‹ Estadísticas</a>`;
  C.view.innerHTML = volver + C.head('Informe del mes') + '<p class="hint">Armando el informe…</p>';
  const a = await C.store.getAlumno(id); if (!a) { C.view.innerHTML = volver + '<div class="empty"><p>No se encontró ese alumno.</p></div>'; return; }
  const [asig, well] = await Promise.all([C.store.listAsignaciones(id).then(enSuDia), C.store.listWellness(id).catch(() => [])]);
  const hoy = C.hoyISO();
  // Los primeros días del mes, lo que se manda es el informe del mes que terminó.
  if (!/^\d{4}-\d{2}$/.test(mes)) mes = Number(hoy.slice(8)) <= 5 ? otroMes(hoy.slice(0, 7), -1) : hoy.slice(0, 7);
  const ses = asig.filter(x => x.fecha.startsWith(mes) && x.fecha <= hoy), hechas = ses.filter(x => x.estado === 'hecha');
  const debia = ses.filter(x => x.fecha < hoy || x.estado === 'hecha'), rep = hechas.filter(x => x.reporte?.duracion), ws = well.filter(w => w.fecha.startsWith(mes));
  const kg = new Map();
  hechas.concat(ses.filter(x => x.estado !== 'hecha')).sort((p, q) => p.fecha.localeCompare(q.fecha)).forEach(x => hechoEn(x).forEach(h => { const m = maxKg(h.series); if (!m || !h.k) return; const e = kg.get(h.k) || { nombre: h.nombre, n: 0, ini: m }; e.fin = m; e.n++; kg.set(h.k, e); }));
  const pesos = [...kg.values()].filter(e => e.n > 1).sort((p, q) => q.n - p.n).slice(0, 6);
  const evs = [...(a.evaluaciones || [])].sort((p, q) => p.fecha.localeCompare(q.fecha)), evMes = evs.filter(e => e.fecha.startsWith(mes)).pop();
  const tests = evMes ? evMes.tests.slice(0, 8).map(t => { const ant = evs.filter(e => e.fecha < evMes.fecha).reverse().map(e => e.tests.find(z => mismoTest(z, t))).find(Boolean); return { ...t, ant: ant?.v }; }) : [];
  const primer = (a.nombre || '').split(' ')[0], hay = hechas.length || ws.length || tests.length;
  const texto = nota => [`*Informe de ${mesTxt(mes)} · ${a.nombre}*`, `Entrenamientos: ${hechas.length} de ${debia.length}`, rep.length && `Minutos entrenados: ${num(suma(rep.map(x => Number(x.reporte.duracion))))}`,
    ...pesos.map(p => `${p.nombre}: ${kgTxt(p.ini)} → ${kgTxt(p.fin)} kg`), nota && `\n${nota}`].filter(Boolean).join('\n');

  C.view.innerHTML = volver + C.head('Informe del mes', a.nombre) + C.demoNotice() + `
    <div class="calnav"><a class="btn small ghost" href="#/informe/${enc(id)}/${otroMes(mes, -1)}" aria-label="Mes anterior">‹</a><h2>${cap(mesTxt(mes))}</h2>
      ${mes < hoy.slice(0, 7) ? `<a class="btn small ghost" href="#/informe/${enc(id)}/${otroMes(mes, 1)}" aria-label="Mes siguiente">›</a>` : '<span class="btn small ghost" aria-hidden="true" style="visibility:hidden">›</span>'}</div>
    ${hay ? '' : `<p class="notice">${C.esc(primer)} no tiene entrenamientos cargados en ${mesTxt(mes)}. Podés ir a otro mes con las flechas.</p>`}
    <div class="infcols"><img class="infimg" id="inf-img" alt="${C.esc(texto(''))}">
      <section class="panel form"><div class="field"><label for="inf-nota">Tu mensaje para ${C.esc(primer)} (opcional)</label><textarea id="inf-nota" maxlength="400" placeholder="Ej: ¡Muy buen mes! En enero vamos a subir un poco la carga de piernas."></textarea></div>
        <button class="btn primary block" type="button" id="inf-comp">Compartir la imagen</button>
        <button class="btn block" type="button" id="inf-baj">Descargar la imagen</button>
        <a class="btn block" id="inf-wa" target="_blank" rel="noopener">Mandar el resumen escrito por WhatsApp</a>
        <p class="hint">Desde el celular, «Compartir» abre WhatsApp y las demás apps con la imagen lista. No se le manda nada solo: lo enviás vos.</p></section></div>`;
  const logo = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'img/logo.webp'; });
  try { await Promise.all(['400', '600', '700'].map(w => document.fonts.load(`${w} 30px Inter`))); } catch (e) { /* usa la letra del sistema */ }
  let blob = null;
  const semMes = [...new Set(ses.map(x => lunesDe(x.fecha)))].sort().map(l => [l, suma(rep.filter(x => lunesDe(x.fecha) === l).map(x => Number(x.reporte.duracion)))]);
  function dibujar(nota) {
    const W = 1080, M = 64, cv = document.createElement('canvas'); let g = cv.getContext('2d');
    const F = (p, t) => `${p} ${t}px Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
    const partir = (t, ancho) => { const out = []; for (const par of t.split('\n')) { let l = ''; for (const w of par.split(/\s+/)) { if (l && g.measureText(`${l} ${w}`).width > ancho) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } out.push(l); } return out; };
    const corto = (t, ancho) => { if (g.measureText(t).width <= ancho) return t; while (t && g.measureText(`${t}…`).width > ancho) t = t.slice(0, -1); return `${t.trim()}…`; };
    const txt = (t, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(t, x, y); };
    const caja = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    const pinta = () => {
      let y = 0;
      g.fillStyle = '#F5F3EF'; g.fillRect(0, 0, W, cv.height);
      g.fillStyle = '#20232A'; g.fillRect(0, 0, W, 268); g.fillStyle = '#E66923'; g.fillRect(0, 268, W, 8);
      if (logo) g.drawImage(logo, M, 54, 160, 160);
      const tx = M + (logo ? 192 : 0);
      txt('Fuerza de Calidad', tx, 96, F(600, 30), '#F0A070');
      g.font = F(700, 56); txt(corto(a.nombre || '', W - tx - M), tx, 160, F(700, 56), '#FFFFFF'); txt(`Informe de ${mesTxt(mes)}`, tx, 208, F(400, 34), '#D5D6D9');
      y = 324;
      const tiles = [[`${hechas.length} de ${debia.length}`, 'Entrenamientos hechos'], [rep.length ? num(suma(rep.map(x => Number(x.reporte.duracion)))) : '—', 'Minutos entrenados'],
        [rep.length ? `${num(prom(rep.filter(x => x.reporte.rpe).map(x => Number(x.reporte.rpe))), 1)} / 10` : '—', 'Esfuerzo promedio'], [ws.length ? `${num(prom(ws.map(puntajeWellness)), 1)} / 25` : '—', 'Bienestar promedio']];
      const tw = (W - 2 * M - 24) / 2;
      tiles.forEach(([v, t], i) => { const x = M + (i % 2) * (tw + 24), yy = y + Math.floor(i / 2) * 172; caja(x, yy, tw, 148, 24, '#FFFFFF'); txt(v, x + 32, yy + 76, F(700, 58), '#20232A'); txt(t, x + 32, yy + 118, F(400, 28), '#4E525A'); });
      y += 2 * 172 + 20;
      const titulo = t => { txt(t, M, y + 34, F(700, 36), '#20232A'); y += 62; };
      if (semMes.some(([, v]) => v)) {
        titulo('Minutos por semana'); caja(M, y, W - 2 * M, 300, 24, '#FFFFFF');
        const mx = Math.max(...semMes.map(([, v]) => v)), an = (W - 2 * M - 64) / semMes.length;
        semMes.forEach(([l, v], i) => { const cx = M + 32 + an * (i + .5), h = v / mx * 160; if (v) { g.fillStyle = '#E66923'; g.beginPath(); g.roundRect(cx - 34, y + 236 - h, 68, h, [8, 8, 0, 0]); g.fill(); } txt(num(v), cx, y + 236 - h - 14, F(600, 28), '#20232A', 'center'); txt(`${dm(l)} al ${dm(addDays(l, 6))}`, cx, y + 274, F(400, 24), '#4E525A', 'center'); });
        y += 340;
      }
      const filas = (t, l) => { titulo(t); caja(M, y, W - 2 * M, l.length * 68 + 24, 24, '#FFFFFF'); l.forEach(([n, v, c, col], i) => { const yy = y + 56 + i * 68; g.font = F(400, 30); txt(corto(n, 470), M + 32, yy, F(400, 30), '#20232A'); txt(v, W - M - (c ? 190 : 32), yy, F(600, 30), '#20232A', 'right'); if (c) txt(c, W - M - 32, yy, F(600, 28), col, 'right'); }); y += l.length * 68 + 64; };
      const dif = (n, u) => n ? `${n > 0 ? '+' : '−'}${num(Math.abs(n), 1)}${u}` : 'igual';
      if (pesos.length) filas('Tus pesos', pesos.map(p => [p.nombre, `${kgTxt(p.ini)} → ${kgTxt(p.fin)} kg`, dif(p.fin - p.ini, ' kg'), p.fin > p.ini ? '#22684A' : '#4E525A']));
      if (tests.length) filas(`Evaluación del ${dma(evMes.fecha)}`, tests.map(t => { const d = t.ant == null ? null : t.v - t.ant; return [t.n, `${num(t.v, 2)} ${t.u || ''}`.trim(), d == null ? ' ' : dif(d, ''), mejora(t, d) ? '#22684A' : '#4E525A']; }));
      if (nota) { titulo('De tu entrenador'); g.font = F(400, 32); const ls = partir(nota, W - 2 * M - 64); caja(M, y, W - 2 * M, ls.length * 46 + 52, 24, '#FFFFFF'); ls.forEach((l, i) => txt(l, M + 32, y + 58 + i * 46, F(400, 32), '#20232A')); y += ls.length * 46 + 92; }
      return y + 16;
    };
    cv.width = W; cv.height = 10; const alto = pinta(); // primera pasada: mide el alto
    cv.height = alto; g = cv.getContext('2d'); pinta();
    return cv;
  }
  const url = { v: '' };
  const refrescar = () => {
    const nota = C.$('#inf-nota')?.value.trim() || '', cv = dibujar(nota);
    cv.toBlob(b => { const im = C.$('#inf-img'); if (!im || !b) return; blob = b; if (url.v) URL.revokeObjectURL(url.v); url.v = URL.createObjectURL(b); im.src = url.v; }, 'image/png');
    C.$('#inf-wa').href = C.linkWhatsApp(a.telefono, texto(nota));
  };
  if (!C.$('#inf-nota')) return;
  refrescar();
  let t = null; C.$('#inf-nota').oninput = () => { clearTimeout(t); t = setTimeout(refrescar, 400); };
  const nombre = `Informe ${mesTxt(mes)} ${a.nombre}.png`.normalize('NFD').replace(/[^\w .-]/g, '');
  const bajar = () => { const l = document.createElement('a'); l.href = url.v; l.download = nombre; document.body.append(l); l.click(); l.remove(); };
  C.$('#inf-baj').onclick = () => blob ? bajar() : C.toast('Se está armando, probá en un segundo.');
  C.$('#inf-comp').onclick = async () => {
    if (!blob) return C.toast('Se está armando, probá en un segundo.');
    const file = new File([blob], nombre, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') bajar(); } }
    else { bajar(); C.toast('La imagen se descargó: adjuntala en WhatsApp'); }
  };
}

/* ---------- Evaluaciones ---------- */
// Un test: n = nombre, u = unidad, m = qué es mejor ('mas', 'menos' o '' si no aplica). En cada evaluación, además, v = resultado.
const PLANTILLAS = [
  { id: 'base-rend', nombre: 'Rendimiento', tests: [['CMJ', 'cm', 'mas'], ['CMJ derecha', 'cm', 'mas'], ['CMJ izquierda', 'cm', 'mas'], ['Drop jump: altura', 'cm', 'mas'], ['Drop jump: RSI', '', 'mas'], ['IMTP', 'N', 'mas'], ['10 m lanzados', 's', 'menos'], ['30-15 IFT', 'km/h', 'mas']] },
  { id: 'base-med', nombre: 'Medidas', tests: [['Peso', 'kg', ''], ['Altura', 'cm', ''], ['Abdomen', 'cm', ''], ['Bíceps derecho', 'cm', ''], ['Bíceps izquierdo', 'cm', ''], ['Cuádriceps derecho', 'cm', ''], ['Cuádriceps izquierdo', 'cm', ''], ['Gemelo derecho', 'cm', ''], ['Gemelo izquierdo', 'cm', '']] }
].map(p => ({ ...p, tests: p.tests.map(([n, u, m]) => ({ n, u, m })) }));
const MEJOR = { mas: 'Más es mejor', menos: 'Menos es mejor', '': 'Solo registrar' };
const mismoTest = (p, q) => p.n.trim().toLowerCase() === q.n.trim().toLowerCase() && (p.u || '') === (q.u || '');
const mejora = (t, d) => !!d && ((t.m === 'mas' && d > 0) || (t.m === 'menos' && d < 0));
const leePl = async () => (await C.store.getPlantillasEval().catch(() => null)) || PLANTILLAS;

export async function viewEvaluaciones(id = '') {
  C.setNav('inicio'); C.view.className = 'view wide';
  const volver = id ? '<a class="back" href="#/evaluaciones">‹ Evaluaciones</a>' : '<a class="back" href="#/inicio">‹ Inicio</a>';
  C.view.innerHTML = volver + C.head('Evaluaciones') + '<p class="hint">Cargando…</p>';
  let [alumnos, pls] = await Promise.all([C.store.listAlumnos(), leePl()]);
  if (!alumnos.length) return sinAlumnos('Evaluaciones');
  if (!id) return listaEval(alumnos, pls);
  const a = alumnos.find(x => x.id === id); if (!a) { C.view.innerHTML = volver + '<div class="empty"><p>No se encontró ese alumno.</p></div>'; return; }
  ultimoAlumno = id;
  let evs = a.evaluaciones || [], ed = null; // ed: evaluación que se está cargando

  function tabla() {
    const l = [...evs].sort((p, q) => p.fecha.localeCompare(q.fecha)), cols = l.slice(-6), tests = [];
    cols.forEach(e => e.tests.forEach(t => { if (!tests.some(z => mismoTest(z, t))) tests.push(t); }));
    return `<section class="panel"><h2>Comparación</h2><div class="tscroll"><table class="tdatos"><thead><tr><th scope="col">Test</th><th scope="col">Cambio</th>${cols.map(e => `<th scope="col">${dma(e.fecha)}</th>`).join('')}</tr></thead>
      <tbody>${tests.map(t => { const vs = cols.map(e => e.tests.find(z => mismoTest(z, t))?.v), con = vs.filter(v => v != null), d = con.length > 1 ? con[con.length - 1] - con[0] : null, ok = mejora(t, d);
        const pc = d && con[0] ? ` (${d > 0 ? '+' : '−'}${num(Math.abs(d / con[0] * 100), 1)}%)` : '';
        return `<tr><th scope="row">${C.esc(t.n)}${t.u ? ` <span class="hint">${C.esc(t.u)}</span>` : ''}</th><td class="camb ${!d || !t.m ? '' : ok ? 'ok' : 'bad'}">${d == null ? '—' : d === 0 ? 'Igual' : `${d > 0 ? '▲ +' : '▼ −'}${num(Math.abs(d), 2)}${pc}${t.m ? '<br>' : ''}${t.m ? (ok ? ' mejoró' : ' empeoró') : ''}`}</td>${vs.map(v => `<td>${v == null ? '—' : num(v, 2)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
      <p class="hint">${l.length > 6 ? 'Se ven las últimas 6 evaluaciones. ' : ''}El cambio es entre la primera y la última que se ven en la tabla.</p></section>
      <section class="panel"><h2>Evaluaciones cargadas</h2>${[...l].reverse().map(e => `<div class="lesion"><div class="top"><b>${dma(e.fecha)} · ${C.esc(e.nombre || 'Evaluación')}</b><span class="hint">${e.tests.length} ${e.tests.length === 1 ? 'test' : 'tests'}</span></div>${e.nota ? `<p>${C.esc(e.nota)}</p>` : ''}
        <div class="actions"><button class="btn small" type="button" data-ed="${C.esc(e.id)}">Editar</button><button class="btn small ghost" type="button" data-bo="${C.esc(e.id)}">Borrar</button></div></div>`).join('')}</section>`;
  }
  function form() {
    return `<form class="panel form" id="ev-f" novalidate><h2>${ed.id ? 'Editar evaluación' : 'Nueva evaluación'}</h2>
      <div class="grid2"><div class="field"><label for="ev-fe">Fecha</label><input id="ev-fe" type="date" value="${ed.fecha}" max="${C.hoyISO()}"></div>
        ${ed.id ? '' : `<div class="field"><label for="ev-pl">Plantilla</label><select id="ev-pl">${pls.map(p => `<option value="${C.esc(p.id)}" ${p.id === ed.pl ? 'selected' : ''}>${C.esc(p.nombre)}</option>`).join('')}</select></div>`}</div>
      ${ed.tests.map((t, i) => { const ult = [...evs].filter(e => e.id !== ed.id && e.fecha <= ed.fecha).sort((p, q) => q.fecha.localeCompare(p.fecha)).map(e => e.tests.find(z => mismoTest(z, t))).find(Boolean);
        return `<div class="evfila"><label for="ev-${i}">${C.esc(t.n)}${t.u ? ` (${C.esc(t.u)})` : ''}${ult ? `<br><span class="hint">Anterior: ${num(ult.v, 2)}</span>` : ''}</label><input id="ev-${i}" data-t="${i}" inputmode="decimal" autocomplete="off" value="${C.esc(t.txt ?? (t.v == null ? '' : String(t.v).replace('.', ',')))}"></div>`; }).join('')}
      <p class="hint">Dejá vacío lo que no le tomaste.</p>
      <div class="field"><label for="ev-no">Comentario</label><textarea id="ev-no" class="short">${C.esc(ed.nota || '')}</textarea></div>
      <p class="error" id="ev-er" hidden></p>
      <div class="rowbtns"><button class="btn primary" type="submit">Guardar evaluación</button><button class="btn ghost" type="button" id="ev-ca">Cancelar</button></div></form>`;
  }
  const guarda = () => { ed.fecha = C.$('#ev-fe').value || ed.fecha; ed.nota = C.$('#ev-no').value.trim(); C.view.querySelectorAll('[data-t]').forEach(i => { ed.tests[i.dataset.t].txt = i.value.trim(); }); };
  function render() {
    C.view.innerHTML = volver + C.head('Evaluaciones', a.nombre) + C.demoNotice() + `
      ${ed ? form() : `<div class="segtool">${selAlumno(alumnos, id)}<button class="btn primary" type="button" id="ev-nu">Nueva evaluación</button></div>
        ${evs.length ? tabla() : `<div class="empty"><p>${C.esc(a.nombre)} todavía no tiene evaluaciones.</p></div>`}`}`;
    if (!ed) {
      C.$('#sg-al').onchange = ev => { location.hash = `#/evaluaciones/${enc(ev.target.value)}`; };
      C.$('#ev-nu').onclick = () => { const p = pls[0]; ed = { fecha: C.hoyISO(), pl: p?.id, nombre: p?.nombre || '', tests: (p?.tests || []).map(t => ({ ...t })) }; render(); scrollTo(0, 0); };
      C.view.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { ed = JSON.parse(JSON.stringify(evs.find(e => e.id === b.dataset.ed))); render(); scrollTo(0, 0); });
      C.view.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => {
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tocá de nuevo para borrar'; return; }
        C.busy(b, async () => { evs = await C.store.saveEvaluaciones(id, l => l.filter(e => e.id !== b.dataset.bo)); C.toast('Evaluación borrada'); render(); });
      });
      return;
    }
    C.$('#ev-ca').onclick = () => { ed = null; render(); };
    const pl = C.$('#ev-pl'); if (pl) pl.onchange = () => { guarda(); const p = pls.find(x => x.id === pl.value); ed.pl = p.id; ed.nombre = p.nombre; ed.tests = p.tests.map(t => ({ ...t, txt: ed.tests.find(z => mismoTest(z, t))?.txt })); render(); };
    C.$('#ev-f').onsubmit = ev => {
      ev.preventDefault(); guarda();
      const er = C.$('#ev-er'), falla = t => { er.textContent = t; er.hidden = false; };
      const mal = ed.tests.find(t => t.txt && !/^-?\d+([.,]\d+)?$/.test(t.txt)); if (mal) return falla(`Revisá «${mal.n}»: tiene que ser un número.`);
      const tests = ed.tests.filter(t => t.txt).map(t => ({ n: t.n, u: t.u || '', m: t.m || '', v: Number(t.txt.replace(',', '.')) }));
      if (!tests.length) return falla('Cargá al menos un resultado.');
      const nueva = { id: ed.id || C.uid(), fecha: ed.fecha, nombre: ed.nombre || '', nota: ed.nota, tests };
      C.busy(ev.target.querySelector('[type=submit]'), async () => { evs = await C.store.saveEvaluaciones(id, l => [...l.filter(e => e.id !== nueva.id), nueva]); ed = null; C.toast('Evaluación guardada'); render(); scrollTo(0, 0); });
    };
  }
  render();
}

function listaEval(alumnos, pls) {
  let ed = null, q = '';
  const fila = (t, i) => `<div class="plfila"><input data-pn="${i}" value="${C.esc(t.n)}" placeholder="Nombre del test" aria-label="Nombre del test ${i + 1}" autocomplete="off"><input data-pu="${i}" value="${C.esc(t.u)}" placeholder="Unidad" aria-label="Unidad del test ${i + 1}" autocomplete="off">
    <select data-pm="${i}" aria-label="Qué es mejor en el test ${i + 1}">${Object.entries(MEJOR).map(([k, v]) => `<option value="${k}" ${k === (t.m || '') ? 'selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="btn small ghost" data-pq="${i}" aria-label="Quitar el test ${i + 1}">×</button></div>`;
  const guarda = () => { ed.nombre = C.$('#pl-no').value; ed.tests.forEach((t, i) => { t.n = C.view.querySelector(`[data-pn="${i}"]`).value; t.u = C.view.querySelector(`[data-pu="${i}"]`).value; t.m = C.view.querySelector(`[data-pm="${i}"]`).value; }); };
  function render() {
    const cab = '<a class="back" href="#/inicio">‹ Inicio</a>' + C.head('Evaluaciones') + C.demoNotice();
    if (ed) {
      C.view.innerHTML = cab + `<form class="panel form" id="pl-f" novalidate><h2>${ed.id ? 'Editar plantilla' : 'Nueva plantilla'}</h2>
        <div class="field"><label for="pl-no">Nombre</label><input id="pl-no" value="${C.esc(ed.nombre)}" placeholder="Ej: Tests de fuerza" autocomplete="off"></div>
        ${ed.tests.map(fila).join('')}<button class="btn small" type="button" id="pl-ma">+ Test</button>
        <p class="hint">Si cambiás la plantilla, las evaluaciones que ya cargaste quedan como estaban.</p><p class="error" id="pl-er" hidden></p>
        <div class="rowbtns"><button class="btn primary" type="submit">Guardar plantilla</button><button class="btn ghost" type="button" id="pl-ca">Cancelar</button>${ed.id && pls.length > 1 ? '<button class="btn danger" type="button" id="pl-bo">Borrar plantilla</button>' : ''}</div></form>`;
      C.$('#pl-ma').onclick = () => { guarda(); ed.tests.push({ n: '', u: '', m: 'mas' }); render(); C.view.querySelector(`[data-pn="${ed.tests.length - 1}"]`).focus(); };
      C.view.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => { guarda(); ed.tests.splice(Number(b.dataset.pq), 1); render(); });
      C.$('#pl-ca').onclick = () => { ed = null; render(); };
      const guardarTodo = async (l, msg) => { await C.store.savePlantillasEval(l); pls = l; ed = null; C.toast(msg); render(); };
      const bo = C.$('#pl-bo'); if (bo) bo.onclick = () => { if (!bo.dataset.sure) { bo.dataset.sure = '1'; bo.textContent = 'Tocá de nuevo para borrar'; return; } const x = ed.id; C.busy(bo, () => guardarTodo(pls.filter(p => p.id !== x), 'Plantilla borrada')); };
      C.$('#pl-f').onsubmit = ev => {
        ev.preventDefault(); guarda(); const er = C.$('#pl-er');
        const p = { id: ed.id || C.uid(), nombre: ed.nombre.trim(), tests: ed.tests.map(t => ({ n: t.n.trim(), u: t.u.trim(), m: t.m })).filter(t => t.n) };
        const rep = p.tests.find((t, i) => p.tests.findIndex(z => mismoTest(z, t)) !== i);
        const e = !p.nombre ? 'Poné el nombre de la plantilla.' : !p.tests.length ? 'Sumá al menos un test.' : rep ? `«${rep.n}» está repetido.` : '';
        if (e) { er.textContent = e; er.hidden = false; return; }
        C.busy(ev.target.querySelector('[type=submit]'), () => guardarTodo(ed.id ? pls.map(x => x.id === p.id ? p : x) : [...pls, p], 'Plantilla guardada'));
      };
      return;
    }
    C.view.innerHTML = cab + `<section class="panel"><h2>Plantillas de tests</h2><p class="hint">Cada plantilla es una lista de tests. Cambialas como quieras: agregá, sacá o renombrá.</p>
        <div class="rowbtns">${pls.map(p => `<button class="btn small" type="button" data-pl="${C.esc(p.id)}">${C.esc(p.nombre)} (${p.tests.length})</button>`).join('')}<button class="btn small ghost" type="button" data-pl="">+ Plantilla</button></div></section>
      <div class="field"><label for="ev-q">Buscar alumno</label><input id="ev-q" type="search" value="${C.esc(q)}"></div>
      <ul class="list">${alumnos.map(a => { const l = a.evaluaciones || [], u = l.map(e => e.fecha).sort().pop(); return `<li><a class="row" href="#/evaluaciones/${enc(a.id)}"><span class="grow"><span class="name">${C.esc(a.nombre)}</span><br><span class="sub">${l.length ? `${l.length} ${l.length === 1 ? 'evaluación' : 'evaluaciones'} · última ${dma(u)}` : 'Sin evaluaciones'}</span></span><span class="chev" aria-hidden="true">›</span></a></li>`; }).join('')}</ul>`;
    C.view.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { const p = pls.find(x => x.id === b.dataset.pl); ed = p ? JSON.parse(JSON.stringify(p)) : { nombre: '', tests: [{ n: '', u: '', m: 'mas' }] }; render(); scrollTo(0, 0); });
    C.$('#ev-q').oninput = ev => { q = ev.target.value; const n = q.trim().toLowerCase(); C.view.querySelectorAll('.list li').forEach(li => { li.hidden = !li.querySelector('.name').textContent.toLowerCase().includes(n); }); };
  }
  render();
}
