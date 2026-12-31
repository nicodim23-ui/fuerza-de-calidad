// Lectura de lo que cada alumno cargó en sus sesiones (kilos, repeticiones, series).
// La usan el modo entrenamiento, el Zapping, la Progresión, las Estadísticas y el Informe.
export const clave = (e, bi, ei) => e.id || `${bi}-${ei}`;
// Cómo saludar a un alumno: su apodo si lo tiene ("Nombre para saludar" en la ficha). Si no, el primer nombre.
// Las jugadoras del club están cargadas "Apellido Nombre": ahí va lo que sigue al apellido, igual que en la app del club.
export function nombreSaludo(a) {
  const ap = String(a?.apodo || '').trim(); if (ap) return ap;
  const w = String(a?.nombre || '').trim().split(/\s+/); if (!a?.clubId || w.length < 2) return w[0];
  let i = 1; while (i < w.length - 1 && /^(de|del|di|da|dos|la|le|van|von|mc)$/i.test(w[i - 1])) i++;
  return w.slice(i).join(' ');
}
const nombreN = t => String(t || '').trim().toLowerCase();

// Kilos de un texto: "40" → 40 · "12,5 kg" → 12.5 · "2 x 12 kg" → 24. Los porcentajes, RPE y tiempos no son kilos.
export function kilos(v) {
  const t = String(v ?? '').replace(/,/g, '.');
  if (/%|rpe|rir|seg|min/i.test(t)) return 0;
  const m = t.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i); if (m) return m[1] * m[2];
  const n = t.match(/\d+(?:\.\d+)?/); return n ? Number(n[0]) : 0;
}
export const numero = v => { const m = String(v ?? '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? m[0] : ''; };
export const kgTxt = n => (Math.round(n * 10) / 10).toLocaleString('es-AR');

// Lo indicado por el entrenador, serie por serie.
export function filasDe(e) {
  if (e.filas?.length) return e.filas.map(f => ({ reps: f.reps ?? e.reps ?? '', carga: f.carga ?? '' }));
  const n = Number(e.series) || Number(String(e.series || '').match(/x\s*(\d+)/i)?.[1]) || 1;
  const partes = v => { const p = String(v ?? '').split('-').map(t => t.trim()); return p.length === n && n > 1 ? p : Array(n).fill(String(v ?? '')); };
  const r = partes(e.reps), c = partes(e.carga);
  return Array.from({ length: n }, (_, i) => ({ reps: r[i], carga: c[i] }));
}
export const seriesTotal = x => (x.rutina?.bloques || []).reduce((t, b) => t + (b.ejercicios || []).reduce((u, e) => u + filasDe(e).length, 0), 0);
export const seriesHechas = reg => Object.values(reg || {}).reduce((t, l) => t + (Array.isArray(l) ? l.filter(s => s?.ok).length : 0), 0);

// Los kilos escritos en una serie pasan solos a las que siguen, si tienen la misma carga indicada.
// No toca las que se escribieron a mano: cambiar una serie del medio cambia solo esa.
// "autos" recuerda qué kilos se pusieron solos y desde qué serie ('ok' = los puso el ✓ con lo indicado).
export function copiarKilos(autos, k, l, i, filas, tabla) {
  const kg = l[i].kg; autos.delete(`${k}|${i}`);
  for (let j = i + 1; j < filas.length; j++) {
    const id = `${k}|${j}`, a = autos.get(id), actual = l[j]?.kg || '', solo = a && a.kg === actual;
    if (String(filas[j].carga) !== String(filas[i].carga) || (actual && !(solo && (a.de === i || (a.de === 'ok' && i === 0))))) continue;
    if (!actual && !kg) continue;
    l[j] = { ...(l[j] || {}), kg }; autos.set(id, { de: i, kg });
    const c = tabla?.tBodies[0].rows[j]?.querySelector('input'); if (c) c.value = kg;
  }
}

// Ejercicios de una sesión con las series que el alumno marcó como hechas.
export function hechoEn(x) {
  return (x.rutina?.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map((e, ei) => {
    const l = (x.registro || {})[clave(e, bi, ei)];
    return { e, bi, ei, nombre: e.nombre || '', k: nombreN(e.nombre), series: Array.isArray(l) ? l.filter(s => s?.ok) : [] };
  }));
}
export const maxKg = series => series.reduce((m, s) => Math.max(m, kilos(s.kg)), 0);

const isoDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const diaLocal = ts => { const d = new Date(ts || ''); return isNaN(d) ? '' : isoDe(d); };
export const lunesDe = iso => { const [y, m, d] = iso.split('-').map(Number), f = new Date(y, m - 1, d); f.setDate(f.getDate() - (f.getDay() + 6) % 7); return isoDe(f); };
export const sumarDias = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return isoDe(new Date(y, m - 1, d + n)); };

// Día en que se hizo de verdad: si recuperó (o adelantó) la sesión, no es el día en que estaba puesta.
export const fechaReal = x => (x.estado === 'hecha' && x.reporte?.fecha) || x.fecha;
export const otroDia = x => x.estado === 'hecha' && fechaReal(x) !== x.fecha;
// Una sesión que no se hizo se puede recuperar hasta el domingo de la semana siguiente.
export const venceRecuperar = x => sumarDias(lunesDe(x.fecha), 13);
export const recuperable = (x, hoy) => x.estado !== 'hecha' && x.fecha < hoy && venceRecuperar(x) >= hoy;

// Todas las veces que hizo ese ejercicio, de la más nueva a la más vieja.
export function vecesDe(asig, e) {
  const k = nombreN(e.nombre); if (!k) return [];
  return asig.map(x => ({ id: x.id, fecha: fechaReal(x), fin: x.fin || '', series: hechoEn(x).filter(z => z.k === k).flatMap(z => z.series).filter(s => s.kg || s.reps) }))
    .filter(v => v.series.length).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.fin.localeCompare(a.fin));
}
// Las veces anteriores a esta sesión. Si todavía no la terminó, es todo lo que ya hizo.
export function vecesAntes(asig, x, e) {
  const l = vecesDe(asig, e).filter(v => v.id !== x.id);
  return x.estado === 'hecha' ? l.filter(v => v.fecha < fechaReal(x) || (v.fecha === fechaReal(x) && v.fin < (x.fin || ''))) : l;
}
export const ultimaVez = (asig, x, e) => vecesAntes(asig, x, e)[0] || null;
export function seriesTxt(series) {
  const t = series.map(s => { const kg = kilos(s.kg); return [kg ? `${kgTxt(kg)} kg` : '', s.reps ? `${kg ? '× ' : ''}${s.reps}${kg ? '' : ' reps'}` : ''].filter(Boolean).join(' '); }).filter(Boolean);
  if (t.length > 1 && new Set(t).size === 1) return `${t.length} series de ${t[0]}`;
  return t.join(' · ');
}
