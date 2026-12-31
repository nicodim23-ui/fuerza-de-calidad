// Íconos de línea (todos de la misma familia) y anillo de avance, para no usar emojis en botones y títulos.
const P = {
  chat: 'M4 5h16v11H9l-5 4z', rayo: 'M13 3L5 14h6l-1 7 8-11h-6z', grafico: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  regla: 'M3 9h18v7H3zM7 9v3M11 9v4M15 9v3M19 9v4', carpeta: 'M3 6h6l2 2h10v11H3z', reloj: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  campana: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4', lapiz: 'M4 20l1-4L16 5l3 3L8 19z', alerta: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  unir: 'M10 13a4 4 0 006 .5l3-3a4 4 0 00-6-6L11.5 6M14 11a4 4 0 00-6-.5l-3 3a4 4 0 006 6l1.5-1.5',
  hecho: 'M5 12.5l4.5 4.5L19 7.5', luna: 'M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z', pulso: 'M3 12h4l2.5-6 4 12 2.5-6h5'
};
export const ico = n => `<svg class="ico-l" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
// Anillo de avance: parte (0 a 1), número grande y texto chico al centro.
export function anillo(parte, num, txt, etiqueta) {
  const r = 34, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, parte || 0));
  return `<span class="anillo" role="img" aria-label="${etiqueta}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${r}"/>${p ? `<circle class="av${p === 1 ? ' lleno' : ''}" cx="40" cy="40" r="${r}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"/>` : ''}</svg><span aria-hidden="true"><b>${num}</b><small>${txt}</small></span></span>`;
}
