// Avisos al celular de los alumnos: "Hoy te toca entrenar" (a la mañana) y "Tenés rutina nueva" (al asignarle).
// Los llama avisos-mensajes.js en cada corrida. No llevan el nombre de la rutina, que es interno del entrenador.
const URL_APP = 'https://fuerza-de-calidad.web.app/#/';
const DESDE = 8, HASTA = 22;      // de noche no se manda nada: lo asignado queda para las 8
const HOY_HASTA = 20;             // después de las 20 ya no se avisa que hoy entrenaba
const ESPERA = 10 * 6e4;          // la rutina nueva se avisa a los 10 minutos de la última asignada: así sale un solo aviso
const VENCE = 24 * 36e5;          // si en un día no quedó ninguna sesión con ejercicios, no se avisa

// Argentina está siempre en UTC-3.
const argentina = ahora => { const a = new Date(ahora.getTime() - 3 * 36e5); return { hoy: a.toISOString().slice(0, 10), hora: a.getUTCHours() }; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = iso => { const d = new Date(iso + 'T12:00:00Z'); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; };
const tieneEjs = x => ((x.rutina && x.rutina.bloques) || []).some(b => (b.ejercicios || []).length);
const porHacer = x => (x.estado || 'pendiente') === 'pendiente' && tieneEjs(x);
const empezada = x => Object.values(x.registro || {}).some(l => Array.isArray(l) && l.some(s => s && s.ok));

// Una vez por día, a quien tiene una rutina para hoy y todavía no la empezó. Devuelve a quiénes les llegó.
async function avisarHoy(db, mandar, ahora = new Date()) {
  const { hoy, hora } = argentina(ahora), avisados = new Set(); let n = 0;
  if (hora < DESDE || hora >= HOY_HASTA) return { n, avisados };
  const marca = db.doc('sistema/avisosHoy'), m = await marca.get();
  if (m.exists && m.data().fecha === hoy) return { n, avisados };
  await marca.set({ fecha: hoy });
  for (const d of (await db.collection('alumnos').get()).docs) {
    const uid = d.data().alumnoUid; if (!uid) continue;
    const ses = (await d.ref.collection('asignaciones').where('fecha', '==', hoy).get()).docs.map(x => x.data());
    if (!ses.some(x => porHacer(x) && !empezada(x))) continue;
    const k = await mandar(db, uid, { title: 'Hoy te toca entrenar', body: 'Tu rutina ya está lista. Tocá para verla.', url: URL_APP, tag: 'rutina-hoy' });
    if (k) { n += k; avisados.add(d.id); }
  }
  return { n, avisados };
}

// La app anota en chats/{alumnoId}.pendRutina cuándo se le asignó algo.
async function avisarNuevas(db, mandar, yaHoy = new Set(), ahora = new Date()) {
  const { hoy, hora } = argentina(ahora); let n = 0;
  if (hora < DESDE || hora >= HASTA) return n;
  for (const c of (await db.collection('chats').where('pendRutina', '>', '').get()).docs) {
    const edad = ahora.getTime() - new Date(c.data().pendRutina).getTime();
    if (edad < ESPERA) continue;
    const al = db.doc(`alumnos/${c.id}`), a = await al.get(), uid = a.exists && a.data().alumnoUid;
    const prox = uid ? (await al.collection('asignaciones').where('fecha', '>=', hoy).get()).docs.map(x => x.data()).filter(porHacer).map(x => x.fecha).sort()[0] : '';
    if (uid && !prox && edad < VENCE) continue; // la sesión todavía está vacía: se espera a que tenga ejercicios
    // Se borra la marca antes de mandar. Si justo se asignó otra, no se borra y sale en la próxima corrida.
    try { await c.ref.update({ pendRutina: '' }, { lastUpdateTime: c.updateTime }); } catch (e) { continue; }
    if (!prox || (prox === hoy && yaHoy.has(c.id))) continue;
    n += await mandar(db, uid, { title: 'Tenés rutina nueva', body: prox === hoy ? 'Te toca entrenar hoy.' : `Te toca entrenar el ${fechaLarga(prox)}.`, url: URL_APP, tag: 'rutina-nueva' });
  }
  return n;
}
module.exports = { avisarHoy, avisarNuevas };
