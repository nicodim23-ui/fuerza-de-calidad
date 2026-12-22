// Jueves y viernes: avisa al celular de cada entrenador qué alumnos no tienen rutina cargada para la semana que viene.
// Lo llama avisos-mensajes.js en cada corrida; manda una sola vez por día, desde las 8 de la mañana de Argentina.
// Mismo criterio que el aviso del Inicio (seQuedaSinRutina en js/panel.js).
const URL_APP = 'https://nicodim23-ui.github.io/fuerza-de-calidad/';
const sumar = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Argentina está siempre en UTC-3. Devuelve null si no es momento de avisar.
function ventana(ahora = new Date()) {
  const ar = new Date(ahora.getTime() - 3 * 36e5), hoy = ar.toISOString().slice(0, 10), dia = ar.getUTCDay();
  if (![4, 5].includes(dia) || ar.getUTCHours() < 8) return null;
  const lun = sumar(hoy, 1 - dia);
  return { hoy, desde: sumar(lun, -7), prox: sumar(lun, 7), fin: sumar(lun, 14) };
}
const seQueda = (fechas, v) => fechas.some(f => f >= v.desde && f < v.prox) && !fechas.some(f => f >= v.prox && f < v.fin);
// Nombres sueltos y cada equipo en una sola mención.
function texto(faltan, equipos) {
  const usados = new Set(), partes = [];
  const eq = equipos.map(g => { const ls = faltan.filter(a => !usados.has(a.id) && (g.alumnos || []).includes(a.id)); ls.forEach(a => usados.add(a.id)); return ls.length ? `${g.nombre} (${ls.length})` : ''; }).filter(Boolean);
  partes.push(...faltan.filter(a => !usados.has(a.id)).map(a => a.nombre || 'Sin nombre').sort((a, b) => a.localeCompare(b, 'es')), ...eq);
  return partes.length > 6 ? `${partes.slice(0, 6).join(', ')} y ${partes.length - 6} más` : partes.join(', ');
}

async function avisarSinRutina(db, mandar, ahora) {
  const v = ventana(ahora); if (!v) return 0;
  const marca = db.doc('sistema/avisosRutinas'), m = await marca.get();
  if (m.exists && m.data().fecha === v.hoy) return 0;
  await marca.set({ fecha: v.hoy });
  const porEnt = {};
  for (const d of (await db.collection('alumnos').get()).docs) {
    const fechas = (await d.ref.collection('asignaciones').where('fecha', '>=', v.desde).where('fecha', '<', v.fin).get()).docs.map(x => x.data().fecha);
    if (seQueda(fechas, v)) for (const uid of d.data().entrenadores || []) (porEnt[uid] = porEnt[uid] || []).push({ id: d.id, nombre: d.data().nombre });
  }
  let n = 0;
  for (const [uid, faltan] of Object.entries(porEnt)) {
    const equipos = (await db.collection('grupos').where('entrenador', '==', uid).get()).docs.map(x => x.data()).filter(g => g.tipo === 'equipo');
    n += await mandar(db, uid, { title: 'Se quedan sin rutina la semana que viene', body: texto(faltan, equipos), url: URL_APP + '#/inicio', tag: 'rutinas' });
  }
  return n;
}
module.exports = { avisarSinRutina, ventana, seQueda, texto };
