// Lectura de lo que cada alumno cargó en sus sesiones (kilos, repeticiones, series).
// La usan el modo entrenamiento, el Zapping, la Progresión, las Estadísticas y el Informe.
export const clave = (e, bi, ei) => e.id || `${bi}-${ei}`;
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

// Ejercicios de una sesión con las series que el alumno marcó como hechas.
export function hechoEn(x) {
  return (x.rutina?.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map((e, ei) => {
    const l = (x.registro || {})[clave(e, bi, ei)];
    return { e, bi, ei, nombre: e.nombre || '', k: nombreN(e.nombre), series: Array.isArray(l) ? l.filter(s => s?.ok) : [] };
  }));
}
export const maxKg = series => series.reduce((m, s) => Math.max(m, kilos(s.kg)), 0);

// La última vez que hizo ese ejercicio antes de esta sesión.
export function ultimaVez(asig, x, e) {
  const k = nombreN(e.nombre); if (!k) return null;
  const antes = asig.filter(y => y.id !== x.id && y.fecha < x.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha));
  for (const y of antes) { const h = hechoEn(y).find(z => z.k === k && z.series.some(s => s.kg || s.reps)); if (h) return { fecha: y.fecha, series: h.series }; }
  return null;
}
export function seriesTxt(series) {
  const t = series.map(s => { const kg = kilos(s.kg); return [kg ? `${kgTxt(kg)} kg` : '', s.reps ? `${kg ? '× ' : ''}${s.reps}${kg ? '' : ' reps'}` : ''].filter(Boolean).join(' '); }).filter(Boolean);
  if (t.length > 1 && new Set(t).size === 1) return `${t.length} series de ${t[0]}`;
  return t.join(' · ');
}
