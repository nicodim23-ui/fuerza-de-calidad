// Manda la notificación al celular cuando hay mensajes nuevos entre un alumno y sus entrenadores.
// La app marca en chats/{alumnoId} "pendAl" (mensaje para el alumno) o "pendEnt" (para los entrenadores).
// Lo corre GitHub Actions: lo dispara cada 1 minuto un cronjob externo (cron-job.org); el horario propio de GitHub queda de respaldo.
// Necesita el secreto FIREBASE_SA (cuenta de servicio del proyecto fuerza-de-calidad) en GitHub.
const admin = require('firebase-admin');
const { avisarSinRutina } = require('./avisos-rutinas.js');
const { avisarHoy, avisarNuevas } = require('./avisos-alumnos.js');

const URL_APP = 'https://fuerza-de-calidad.web.app/';
const corto = t => { t = String(t || ''); return t.length > 120 ? t.slice(0, 117) + '…' : t; };

async function mandar(db, uid, data) {
  if (!uid) return 0;
  const ref = db.doc(`avisos/${uid}`), d = await ref.get();
  const tokens = ((d.exists && d.data().tokens) || []).filter(Boolean);
  if (!tokens.length) return 0;
  const res = await admin.messaging().sendEachForMulticast({ tokens, data, webpush: { headers: { Urgency: 'high', TTL: '86400' } } });
  const vencidos = [];
  res.responses.forEach((r, i) => {
    const code = r.error && r.error.code;
    if (!r.success && (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-argument')) vencidos.push(tokens[i]);
  });
  if (vencidos.length) await ref.update({ tokens: admin.firestore.FieldValue.arrayRemove(...vencidos) });
  return res.successCount;
}

async function main() {
  if (!process.env.FIREBASE_SA) { console.log('Falta el secreto FIREBASE_SA en GitHub. No se envía nada.'); return; }
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
  const db = admin.firestore();
  let n = 0;
  for (const c of (await db.collection('chats').where('pendAl', '==', true).get()).docs) {
    n += await mandar(db, c.data().alumnoUid, { title: 'Mensaje de tu entrenador', body: corto(c.data().ultTxt), url: URL_APP + '#/chat', tag: 'chat' });
    await c.ref.update({ pendAl: false });
  }
  for (const c of (await db.collection('chats').where('pendEnt', '==', true).get()).docs) {
    const d = c.data();
    for (const uid of d.entrenadores || []) n += await mandar(db, uid, { title: `Mensaje de ${d.alumnoNombre || 'un alumno'}`, body: corto(d.ultTxt), url: URL_APP + '#/mensajes/' + encodeURIComponent(c.id), tag: 'chat' });
    await c.ref.update({ pendEnt: false });
  }
  console.log(`${n} notificaciones de mensajes enviadas.`);
  const hoy = await avisarHoy(db, mandar);
  console.log(`${hoy.n} avisos de "hoy te toca entrenar" enviados.`);
  console.log(`${await avisarNuevas(db, mandar, hoy.avisados)} avisos de rutina nueva enviados.`);
  console.log(`${await avisarSinRutina(db, mandar)} avisos de alumnos sin rutina enviados.`);
}

main().catch(e => { console.error(e); process.exit(1); });
