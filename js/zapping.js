// Zapping: el entrenador carga en vivo, desde su pantalla, las rutinas de hasta 20 alumnos a la vez.
// Guarda en el mismo "registro" que el modo entrenamiento del alumno, ejercicio por ejercicio, para no pisar lo que cargue él.
import { WELLNESS, puntajeWellness, valorWellness } from './alumno.js?v=20261231-1628';
import { prescripcion, codigoHtml } from './biblioteca.js?v=20261231-1628';
import { copiarKilos, clave, filasDe, numero, kilos, seriesTotal, seriesHechas, ultimaVez, seriesTxt } from './registro.js?v=20261231-1628';

let C;
export function initZapping(ctx) { C = ctx; }
const MAX = 20;
const COLB = ['#E66923', '#4FB286', '#5B9BD5', '#DBA74F', '#A77BD6', '#9A9DA3'];
let elegidos = new Set(), dia = '', oyentes = [];
const cortar = () => { oyentes.forEach(f => f()); oyentes = []; };
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/zapping')) cortar(); });
const dm = iso => iso.split('-').slice(1).reverse().map(Number).join('/');

export async function viewZapping() {
  cortar(); C.setNav('inicio'); C.view.className = 'view wide'; C.view.onclick = C.view.oninput = null;
  const cab = '<a class="back" href="#/inicio">‹ Inicio</a>' + C.head('Zapping');
  C.view.innerHTML = cab + '<p class="hint">Buscando quiénes entrenan hoy…</p>';
  const hoy = C.hoyISO(); if (dia !== hoy) { dia = hoy; elegidos = new Set(); }
  const [alumnos, grupos] = await Promise.all([C.store.listAlumnos(), C.store.listLib('grupos').catch(() => [])]);
  const datos = new Map(await Promise.all(alumnos.map(async a => [a.id, { a, asig: await C.store.listAsignaciones(a.id).catch(() => []) }])));
  if (!location.hash.startsWith('#/zapping')) return;
  const conHoy = alumnos.filter(a => datos.get(a.id).asig.some(x => x.fecha === hoy)), ids = new Set(conHoy.map(a => a.id));
  elegidos = new Set([...elegidos].filter(id => ids.has(id)));

  function elegir() {
    cortar();
    const gs = grupos.map(g => [g, (g.alumnos || []).filter(id => ids.has(id))]).filter(([, l]) => l.length);
    C.view.innerHTML = cab + C.demoNotice() + (conHoy.length ? `<section class="panel zelegir"><h2>¿Quiénes están entrenando?</h2>
        <p class="hint">Elegí hasta ${MAX} y cargá los kilos y las repeticiones de todos desde acá. Aparecen los que tienen rutina hoy.</p>
        ${gs.length ? `<div class="rowbtns">${gs.map(([g, l]) => `<button class="btn small" type="button" data-zg="${C.esc(g.id)}">${C.esc(g.nombre)} (${l.length})</button>`).join('')}</div>` : ''}
        <div class="chips">${conHoy.map(a => `<label class="chip"><input type="checkbox" value="${C.esc(a.id)}" ${elegidos.has(a.id) ? 'checked' : ''}><span>${C.esc(a.nombre)}</span></label>`).join('')}</div>
        <button class="btn primary block" type="button" id="z-ok"></button></section>`
      : `<div class="empty"><p>Hoy nadie tiene rutina cargada. Asignalas desde el Calendario y después volvé acá.</p></div><a class="btn primary block" href="#/calendario">Ir al calendario</a>`);
    if (!conHoy.length) return;
    const pone = () => { const b = C.$('#z-ok'); b.disabled = !elegidos.size; b.textContent = elegidos.size ? `Empezar con ${elegidos.size} ${elegidos.size === 1 ? 'alumno' : 'alumnos'}` : 'Elegí al menos uno';
      C.view.querySelectorAll('.zelegir input').forEach(i => { i.checked = elegidos.has(i.value); i.disabled = !i.checked && elegidos.size >= MAX; }); };
    C.view.querySelectorAll('.zelegir input').forEach(i => i.onchange = () => { i.checked ? elegidos.add(i.value) : elegidos.delete(i.value); pone(); });
    C.view.querySelectorAll('[data-zg]').forEach(b => b.onclick = () => { const l = gs.find(([g]) => g.id === b.dataset.zg)[1]; if (l.length > MAX) C.toast(`Son ${l.length}: marqué los primeros ${MAX}`); elegidos = new Set(l.slice(0, MAX)); pone(); });
    C.$('#z-ok').onclick = () => { enVivo(); scrollTo(0, 0); }; pone();
  }

  async function enVivo() {
    // Una tarjeta por alumno; adentro, sus sesiones de hoy.
    const cards = conHoy.filter(a => elegidos.has(a.id)).map(a => ({ a, asig: datos.get(a.id).asig, ses: datos.get(a.id).asig.filter(x => x.fecha === hoy).map(x => ({ x, reg: JSON.parse(JSON.stringify(x.registro || {})), pend: new Map(), fin: false })) }));
    let sel = cards[0].a.id;
    const card = id => cards.find(c => c.a.id === id), sesion = (id, xid) => card(id)?.ses.find(s => s.x.id === xid);
    const avance = c => { const t = c.ses.reduce((n, s) => n + seriesTotal(s.x), 0), h = c.ses.reduce((n, s) => n + seriesHechas(s.reg), 0); return { t, h, fin: c.ses.every(s => s.x.estado === 'hecha') }; };

    const ejHtml = (c, s, e, bi, ei) => {
      const k = clave(e, bi, ei), r = s.reg[k] || [], uv = ultimaVez(c.asig, s.x, e), ro = s.x.estado === 'hecha', ref = `${s.x.id}|${bi}|${ei}`;
      return `<article class="panel enej" style="--bc:${COLB[bi % COLB.length]}"><div class="enhead"><div class="grow"><h4>${codigoHtml(s.x.rutina.bloques, bi, ei)}${C.esc(e.nombre)}</h4><p class="ep">${C.esc(prescripcion(e))}</p></div></div>
        ${uv ? `<p class="ultvez"><b>La última vez</b> (${dm(uv.fecha)}): ${C.esc(seriesTxt(uv.series))}</p>` : ''}
        <table class="entab"><thead><tr><th>Serie</th><th>Kg</th><th>Reps</th><th><span class="sr">Hecha</span></th></tr></thead><tbody>${filasDe(e).map((f, i) => { const v = r[i] || {}; return `<tr class="${v.ok ? 'ok' : ''}"><td>${i + 1}</td>
          ${[['kg', kilos(f.carga) || '', 'Kilos'], ['reps', numero(f.reps), 'Repeticiones']].map(([p, ph, t]) => `<td><input data-z="${C.esc(ref)}|${i}|${p}" inputmode="decimal" autocomplete="off" value="${C.esc(v[p] ?? '')}" placeholder="${C.esc(ph)}" aria-label="${t}, ${C.esc(e.nombre)}, serie ${i + 1}" ${ro ? 'readonly' : ''}></td>`).join('')}
          <td><button type="button" class="okbtn" data-zok="${C.esc(ref)}|${i}" aria-pressed="${!!v.ok}" aria-label="${C.esc(e.nombre)}, serie ${i + 1} hecha" ${ro ? 'disabled' : ''}>✓</button></td></tr>`; }).join('')}</tbody></table></article>`;
    };
    const finHtml = s => {
      if (s.x.estado === 'hecha') { const r = s.x.reporte || {}; return `<p><span class="pill ok">Terminada</span> ${r.duracion ? `${C.esc(r.duracion)} min · esfuerzo ${C.esc(r.rpe)}/10` : ''}</p><button class="btn small ghost" type="button" data-zre="${C.esc(s.x.id)}">Volver a abrir</button>`; }
      if (!s.fin) return `<button class="btn primary block" type="button" data-zfin="${C.esc(s.x.id)}">Terminar rutina</button>`;
      const min = s.x.inicio ? Math.round((Date.now() - new Date(s.x.inicio).getTime()) / 6e4) : 0;
      return `<form class="zfin" data-zf="${C.esc(s.x.id)}" novalidate><div class="grid2"><div class="field"><label>Minutos<input name="d" type="number" inputmode="numeric" min="1" max="600" value="${min > 4 && min < 240 ? min : ''}"></label></div>
        <div class="field"><label>Esfuerzo (1 a 10)<select name="r"><option value="">Elegí</option>${Array.from({ length: 10 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label></div></div>
        <div class="rowbtns"><button class="btn primary" type="submit">Guardar y terminar</button><button class="btn ghost" type="button" data-zno="${C.esc(s.x.id)}">Cancelar</button></div></form>`;
    };
    const cuerpo = c => {
      const v = avance(c), w = c.well, malos = w ? WELLNESS.filter(p => { const n = valorWellness(w, p); return n && n <= 2; }) : [], les = (c.a.lesiones || []).find(l => !l.alta);
      return `<div class="ztop"><div class="grow"><h2>${C.esc(c.a.nombre)}</h2><p class="hint"><span data-zav>${v.h}/${v.t} series</span>${w ? ` · bienestar ${puntajeWellness(w)}/25${malos.map(p => ` ${p.i}`).join('')}` : ''}</p></div>
          ${les ? `<span class="pill ${les.condicion === 'No puede entrenar' ? 'bad' : 'warn'}">${C.esc([les.tipo, les.zona].filter(Boolean).join(' ') || 'Lesión')}</span>` : ''}</div>
        <p class="hint" data-zg role="status"></p>
        ${c.ses.map(s => `<h3 class="sec">${C.esc(s.x.rutina?.nombre || 'Sesión')}</h3>${(s.x.rutina?.bloques || []).map((b, bi) => (b.ejercicios || []).map((e, ei) => ejHtml(c, s, e, bi, ei)).join('')).join('') || '<p class="hint">Sin ejercicios.</p>'}${finHtml(s)}`).join('')}`;
    };
    const caja = c => C.view.querySelector(`.zcard[data-al="${CSS.escape(c.a.id)}"]`);
    const chips = () => { const z = C.$('.zchips'); if (z) z.innerHTML = cards.map(c => { const v = avance(c); return `<button type="button" class="chip-btn${v.fin ? ' fin' : ''}" data-zs="${C.esc(c.a.id)}" aria-pressed="${c.a.id === sel}">${C.esc((c.a.nombre || '').split(' ').slice(0, 2).join(' '))} ${v.fin ? '✓' : `${v.h}/${v.t}`}</button>`; }).join(''); };
    const pinta = c => { const b = caja(c); if (b) b.innerHTML = cuerpo(c); chips(); };
    const avanza = c => { const v = avance(c), s = caja(c)?.querySelector('[data-zav]'); if (s) s.textContent = `${v.h}/${v.t} series`; chips(); };
    const aviso = (c, t) => { const s = caja(c)?.querySelector('[data-zg]'); if (s) s.textContent = t; };

    await Promise.all(cards.map(async c => { c.well = (await C.store.listWellness(c.a.id).catch(() => [])).find(w => w.fecha === hoy) || null; }));
    C.view.innerHTML = cab + `<div class="rowbtns"><button class="btn small" type="button" data-zcam>Cambiar alumnos</button></div>
      <div class="zchips" role="group" aria-label="Alumnos"></div>
      <div class="zgrid">${cards.map(c => `<section class="panel zcard${c.a.id === sel ? ' sel' : ''}" data-al="${C.esc(c.a.id)}">${cuerpo(c)}</section>`).join('')}</div>`;
    chips();

    // Guarda solo el ejercicio que cambió; la primera carga marca el inicio de la rutina.
    const guardar = (c, s, k) => {
      clearTimeout(s.pend.get(k)); aviso(c, 'Guardando…');
      s.pend.set(k, setTimeout(async () => {
        const dato = { id: s.x.id, registro: { [k]: JSON.parse(JSON.stringify(Array.from(s.reg[k] || [], v => v || {}))) } };
        if (!s.x.inicio) { s.x.inicio = new Date().toISOString(); dato.inicio = s.x.inicio; }
        const t = s.pend.get(k);
        try { await C.store.updateAsignacion(c.a.id, dato); if (s.pend.get(k) === t) s.pend.delete(k); if (!s.pend.size) aviso(c, 'Guardado ✓'); }
        catch (e) { aviso(c, 'No se pudo guardar: revisá internet'); if (s.pend.get(k) === t) setTimeout(() => { if (s.pend.get(k) === t) guardar(c, s, k); }, 5000); }
      }, 600));
    };
    const autos = new Map(); // kilos que se completaron solos
    const parte = (el, ref) => { const c = card(el.closest('.zcard').dataset.al), [xid, bi, ei, i, p] = ref.split('|'), s = c.ses.find(z => z.x.id === xid), e = s.x.rutina.bloques[bi].ejercicios[ei]; return { c, s, e, k: clave(e, Number(bi), Number(ei)), i: Number(i), p }; };
    C.view.oninput = ev => {
      const t = ev.target; if (!t.dataset?.z) return;
      const { c, s, e, k, i, p } = parte(t, t.dataset.z), l = s.reg[k] = s.reg[k] || []; l[i] = { ...(l[i] || {}), [p]: t.value };
      if (p === 'kg') copiarKilos(autos, `${s.x.id}|${k}`, l, i, filasDe(e), t.closest('table'));
      guardar(c, s, k);
    };
    C.view.onclick = ev => {
      if (!C.view.querySelector('.zgrid')) { C.view.onclick = C.view.oninput = null; return; }
      const b = ev.target.closest('button'); if (!b) return; const ds = b.dataset;
      if ('zcam' in ds) { C.view.onclick = C.view.oninput = null; const falta = cards.some(z => z.ses.some(s => s.pend.size)); return C.busy(b, async () => { if (falta) await new Promise(r => setTimeout(r, 1200)); await viewZapping(); }); }
      if (ds.zs) { sel = ds.zs; C.view.querySelectorAll('.zcard').forEach(z => z.classList.toggle('sel', z.dataset.al === sel)); chips(); const y = C.$('.zchips').offsetTop; if (scrollY > y) scrollTo(0, y); return; }
      if (ds.zok) {
        const { c, s, e, k, i } = parte(b, ds.zok), ind = filasDe(e)[i], l = s.reg[k] = s.reg[k] || [], v = l[i] = { ...(l[i] || {}) }, tr = b.closest('tr'), [kg, rp] = tr.querySelectorAll('input');
        v.ok = !v.ok;
        if (v.ok) { if (!v.kg && kilos(ind.carga)) { kg.value = v.kg = String(kilos(ind.carga)); autos.set(`${s.x.id}|${k}|${i}`, { de: 'ok', kg: v.kg }); } if (!v.reps && numero(ind.reps)) rp.value = v.reps = numero(ind.reps); }
        b.setAttribute('aria-pressed', v.ok); tr.classList.toggle('ok', v.ok); avanza(c); guardar(c, s, k); return;
      }
      const xid = ds.zfin || ds.zno || ds.zre; if (!xid) return;
      const c = card(b.closest('.zcard').dataset.al), s = sesion(c.a.id, xid);
      if (ds.zre) return C.busy(b, async () => { await C.store.updateAsignacion(c.a.id, { id: xid, estado: 'pendiente' }); s.x.estado = 'pendiente'; s.fin = false; pinta(c); });
      s.fin = !!ds.zfin; pinta(c);
    };
    C.view.onsubmit = ev => {
      const f = ev.target.closest('[data-zf]'); if (!f) return; ev.preventDefault();
      const c = card(f.closest('.zcard').dataset.al), s = sesion(c.a.id, f.dataset.zf), d = Number(f.d.value), r = Number(f.r.value);
      if (!d || !r) return C.toast('Completá los minutos y el esfuerzo.');
      C.busy(f.querySelector('[type=submit]'), async () => {
        s.pend.forEach(t => clearTimeout(t)); s.pend.clear();
        const cambios = { estado: 'hecha', fin: new Date().toISOString(), reporte: { duracion: d, rpe: r, carga: d * r, comentario: s.x.reporte?.comentario || '', fecha: hoy } };
        const registro = Object.fromEntries(Object.entries(s.reg).filter(([, l]) => Array.isArray(l)).map(([k, l]) => [k, Array.from(l, v => v || {})]));
        await C.store.updateAsignacion(c.a.id, { id: s.x.id, registro, ...cambios }); Object.assign(s.x, cambios); s.fin = false; pinta(c); C.toast(`${(c.a.nombre || '').split(' ')[0]} terminó la rutina`);
      });
    };
    // Si el alumno carga algo desde su celular, aparece acá (sin tocar lo que se está escribiendo).
    cards.forEach(c => c.ses.forEach(s => oyentes.push(C.store.asignacionEscuchar(c.a.id, s.x.id, n => {
      const nuevo = { ...(n.registro || {}) }; s.pend.forEach((_, k) => { nuevo[k] = s.reg[k]; });
      const igual = JSON.stringify(nuevo) === JSON.stringify(s.reg) && n.estado === s.x.estado; s.reg = nuevo; Object.assign(s.x, { estado: n.estado, reporte: n.reporte, inicio: n.inicio || s.x.inicio });
      const act = document.activeElement; if (igual && !c.viejo) return;
      if (s.fin || (caja(c)?.contains(act) && act.matches('input, select'))) { c.viejo = true; return; }
      c.viejo = false; pinta(c);
    }))));
  }
  elegir();
}
