// Capa de datos. Dos modos con la misma interfaz:
//  - Firebase (cuentas reales y datos en la nube) cuando firebase-config.js está completo.
//  - Prueba (datos guardados solo en este dispositivo) cuando no lo está.
import { firebaseConfig, vapidKey } from './firebase-config.js?v=20261231-0021';

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* ---------- Modo de prueba ---------- */
function localStore() {
  const KEY = 'fdc-prueba';
  let mem = null;
  const load = () => {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mem = null; }
    if (!mem) mem = { user: null, alumnos: seed() };
    if (!mem.rutinas) mem.rutinas = seedRutinas();
    if (!mem.asignaciones) mem.asignaciones = {};
    if (!mem.lib) mem.lib = {};
    if (!mem.invitaciones) mem.invitaciones = {};
    if (!mem.wellness) mem.wellness = {};
    for (const c of LIB) if (!mem.lib[c]) mem.lib[c] = seedLib(c);
    return mem;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* sin almacenamiento */ } };
  let listener = () => {};
  const oyentes = new Set();
  return {
    demo: true,
    onAuth(cb) { listener = cb; cb(load().user); },
    async signInDemo() { load().user = { uid: 'prueba', name: 'Entrenador de prueba', email: '' }; save(); listener(mem.user); },
    async signIn() { throw new Error('Falta conectar Firebase para ingresar con cuenta.'); },
    async signUp() { throw new Error('Falta conectar Firebase para crear cuentas.'); },
    async signOut() { load().user = null; save(); listener(null); },
    // Invitaciones: en modo de prueba, aceptar una cambia a "ver como ese alumno" en este dispositivo.
    async crearInvitacion(a, email) {
      load(); const token = uid() + uid();
      if (a.invitacionToken) delete mem.invitaciones[a.invitacionToken];
      mem.invitaciones[token] = { alumnoId: a.id, alumnoNombre: a.nombre, email: email || '', entrenador: 'prueba', entrenadorNombre: mem.user?.name || 'Tu entrenador', estado: 'enviada' };
      const x = mem.alumnos.find(y => y.id === a.id); if (x) { x.invitacionToken = token; x.invitacionFecha = new Date().toISOString().slice(0, 10); }
      save(); return token;
    },
    async getInvitacion(token) { const i = load().invitaciones[token]; return i ? { token, ...i } : null; },
    async aceptarInvitacion(token, { nombre, email, datos }) {
      load(); const i = mem.invitaciones[token]; if (!i || i.estado !== 'enviada') throw new Error('Este link ya no es válido.');
      const u = { uid: 'alumno-' + i.alumnoId, name: nombre || i.alumnoNombre, email: email || '', rol: 'alumno', alumnoId: i.alumnoId };
      Object.assign(i, { estado: 'aceptada', aceptadaPor: u.uid });
      const x = mem.alumnos.find(y => y.id === i.alumnoId); if (x) { Object.assign(x, datosAlumno(datos)); x.alumnoUid = u.uid; x.cuentaEmail = u.email; }
      mem.user = u; save(); listener(u); return u;
    },
    async crearLinkEquipo(g, alumnos) {
      load(); const code = g.linkEquipo || uid() + uid(), js = [];
      for (const a of alumnos) js.push({ n: a.nombre, t: a.alumnoUid ? '' : (a.invitacionToken || await this.crearInvitacion(a, a.email)) });
      mem.invitaciones[code] = { tipo: 'equipo', equipoNombre: g.nombre, entrenador: 'prueba', entrenadorNombre: mem.user?.name || 'Tu entrenador', estado: 'enviada', pronto: !!g.linkPausado, jugadoras: js };
      save(); await this.saveLib('grupos', { ...g, linkEquipo: code }); return code;
    },
    async unirse(coach, { nombre, email, datos }) {
      load(); const id = uid(), u = { uid: 'alumno-' + id, name: nombre, email: email || '', rol: 'alumno', alumnoId: id };
      mem.alumnos.push({ id, nombre, objetivo: '', implementos: [], notas: '', lesiones: [], ...datosAlumno(datos), alumnoUid: u.uid, cuentaEmail: u.email });
      mem.user = u; save(); listener(u); return u;
    },
    // Wellness diario del alumno: uno por fecha.
    async listWellness(alumnoId) { return Object.values(load().wellness[alumnoId] || {}).sort((a, b) => a.fecha.localeCompare(b.fecha)); },
    async saveWellness(alumnoId, w) { load(); (mem.wellness[alumnoId] = mem.wellness[alumnoId] || {})[w.fecha] = { ...w }; save(); return w; },
    async saveDatosAlumno(id, d) { const x = load().alumnos.find(y => y.id === id); if (x) Object.assign(x, datosAlumno(d)); save(); },
    async quitarCuenta(id) { const x = load().alumnos.find(y => y.id === id); if (x) { delete x.alumnoUid; delete x.cuentaEmail; } save(); },
    // Mensajes en modo de prueba: quedan en este dispositivo y se avisan al instante.
    chatEscuchar(id, cb) { const f = () => cb(((load().chats || {})[id]?.msgs || []).slice()); oyentes.add(f); f(); return () => oyentes.delete(f); },
    chatListar(cb) { const f = () => cb(Object.entries(load().chats || {}).map(([cid, c]) => ({ id: cid, ...c, msgs: undefined })).sort((a, b) => (b.ult || 0) - (a.ult || 0))); oyentes.add(f); f(); return () => oyentes.delete(f); },
    chatResumen(id, cb) { const f = () => { const c = (load().chats || {})[id]; cb(c ? { ...c, msgs: undefined } : null); }; oyentes.add(f); f(); return () => oyentes.delete(f); },
    async chatEnviar(id, de, t) {
      load(); mem.chats = mem.chats || {}; const c = mem.chats[id] = mem.chats[id] || { msgs: [], sinEnt: 0, sinAl: 0 };
      const ts = Date.now(); c.msgs.push({ de, t, ts, nombre: mem.user?.name || '' });
      Object.assign(c, { ult: ts, ultTxt: t.slice(0, 140), ultDe: de }); if (de === 'entrenador') { c.sinAl++; c.sinEnt = 0; } else { c.sinEnt++; c.sinAl = 0; }
      save(); oyentes.forEach(f => f());
    },
    async avisosActivar() { return 'sinclave'; },
    avisosClave: () => false,
    async chatLeido(id, yo) { const c = (load().chats || {})[id]; if (!c) return; const k = yo === 'entrenador' ? 'sinEnt' : 'sinAl'; if (c[k]) { c[k] = 0; save(); oyentes.forEach(f => f()); } },
    async eliminarAlumno(id) {
      load(); mem.alumnos = mem.alumnos.filter(a => a.id !== id);
      if (mem.asignaciones) delete mem.asignaciones[id]; if (mem.wellness) delete mem.wellness[id];
      (mem.grupos || []).forEach(g => { g.alumnos = (g.alumnos || []).filter(x => x !== id); }); save();
    },
    async listAlumnos() { return [...load().alumnos].sort(byName); },
    async getAlumno(id) { return load().alumnos.find(a => a.id === id) || null; },
    async saveAlumno(a) {
      load();
      if (!a.id) {
        a.id = uid(); a.entrenadores = ['prueba'];
        a.entrenadoresInfo = { prueba: { nombre: 'Entrenador de prueba', email: '' } };
        mem.alumnos.push(a);
      }
      else { const i = mem.alumnos.findIndex(x => x.id === a.id); if (i >= 0) mem.alumnos[i] = { ...mem.alumnos[i], ...a }; }
      save(); return a;
    },
    // En modo de prueba cualquier mail válido "existe" como entrenador ficticio.
    async findEntrenador(email) {
      return { uid: 'prueba-' + email, nombre: email.split('@')[0], email };
    },
    async addEntrenador(id, info) {
      const a = load().alumnos.find(x => x.id === id); if (!a) return;
      a.entrenadores = [...new Set([...(a.entrenadores || []), info.uid])];
      a.entrenadoresInfo = { ...(a.entrenadoresInfo || {}), [info.uid]: { nombre: info.nombre, email: info.email } };
      save();
    },
    async removeEntrenador(id, coachUid) {
      const a = load().alumnos.find(x => x.id === id); if (!a) return;
      a.entrenadores = (a.entrenadores || []).filter(u => u !== coachUid);
      if (a.entrenadoresInfo) delete a.entrenadoresInfo[coachUid];
      save();
    },
    async listRutinas() { return [...load().rutinas].sort(byName); },
    async getRutina(id) { return load().rutinas.find(r => r.id === id) || null; },
    async saveRutina(r) {
      load();
      if (!r.id) { r.id = uid(); r.entrenador = 'prueba'; mem.rutinas.push(r); }
      else { const i = mem.rutinas.findIndex(x => x.id === r.id); if (i >= 0) mem.rutinas[i] = r; }
      save(); return r;
    },
    async deleteRutina(id) { load(); mem.rutinas = mem.rutinas.filter(r => r.id !== id); save(); },
    async listAsignaciones(alumnoId) { return [...(load().asignaciones[alumnoId] || [])].sort(byFecha); },
    async addAsignaciones(alumnoId, items) {
      load();
      const list = mem.asignaciones[alumnoId] || (mem.asignaciones[alumnoId] = []);
      const nuevas = items.map(x => ({ ...x, id: uid(), entrenador: 'prueba' }));
      list.push(...nuevas); save(); return nuevas;
    },
    async updateAsignacion(alumnoId, x) {
      load(); const list = mem.asignaciones[alumnoId] || [], i = list.findIndex(y => y.id === x.id);
      // Igual que en Firebase: el registro se une por ejercicio, no se reemplaza entero.
      if (i >= 0) list[i] = { ...list[i], ...x, ...(x.registro ? { registro: { ...(list[i].registro || {}), ...x.registro } } : {}) }; save(); return x;
    },
    asignacionEscuchar: () => () => {},
    // Plantillas de evaluación de este entrenador y evaluaciones de un alumno.
    async getPlantillasEval() { return load().plantillasEval || null; },
    async savePlantillasEval(l) { load().plantillasEval = l; save(); },
    async getCarpetasRutinas() { return load().carpetasRutinas || []; },
    async saveCarpetasRutinas(l) { load().carpetasRutinas = l; save(); },
    async saveEvaluaciones(id, fn) { const a = load().alumnos.find(y => y.id === id); if (!a) throw new Error('No se encontró ese alumno.'); a.evaluaciones = fn(a.evaluaciones || []); save(); return a.evaluaciones; },
    async deleteAsignacion(alumnoId, id) {
      load(); mem.asignaciones[alumnoId] = (mem.asignaciones[alumnoId] || []).filter(x => x.id !== id); save();
    },
    // Biblioteca: ejercicios, plantillas, bloques, programas, cuestionarios y hábitos.
    async listLib(col) { return [...load().lib[col]].sort(byName); },
    async getLib(col, id) { return load().lib[col].find(x => x.id === id) || null; },
    async saveLib(col, x) {
      const list = load().lib[col];
      if (!x.id) { x.id = uid(); x.entrenador = 'prueba'; list.push(x); }
      else { const i = list.findIndex(y => y.id === x.id); if (i >= 0) list[i] = x; else list.push(x); }
      save(); return x;
    },
    async deleteLib(col, id) { load(); mem.lib[col] = mem.lib[col].filter(x => x.id !== id); save(); },
    // Ejercicios de la base que este entrenador quitó de su lista.
    async getBaseOculta() { return { ids: [...(load().baseOculta || [])], viejos: [] }; },
    async ocultarBase(ids) { const m = load(); m.baseOculta = [...new Set([...(m.baseOculta || []), ...ids])]; save(); },
    async mostrarBase(ids) { const m = load(); m.baseOculta = (m.baseOculta || []).filter(x => !ids.includes(x)); save(); },
    // Cambios a ejercicios de la base: { idBase: { nombre, categorias } } (vacío = como vino).
    async getBaseCambios() { return JSON.parse(JSON.stringify(load().baseCambios || {})); },
    async setBaseCambios(cambios) {
      const m = load(); m.baseCambios = m.baseCambios || {};
      cambios.forEach(([b, c]) => { const n = { ...(m.baseCambios[b] || {}), ...c }; if (n.nombre || n.categorias?.length) m.baseCambios[b] = n; else delete m.baseCambios[b]; }); save();
    }
  };
}

// Colecciones de la biblioteca de cada entrenador (además de "rutinas").
export const LIB = ['ejercicios', 'plantillas', 'bloques', 'programas', 'cuestionarios', 'habitos', 'grupos'];

function seedLib(col) {
  if (col === 'bloques') return [{ id: 'bej1', ejemplo: true, nombre: 'Activación tren inferior', carpeta: 'Activación', tags: [], entrenador: 'prueba', usos: 0,
    ejercicios: [
      { id: 'be1', nombre: 'Puente de glúteos', series: 2, reps: '12', carga: '', descanso: 30, video: '' },
      { id: 'be2', nombre: 'Sentadilla con banda', series: 2, reps: '10', carga: '', descanso: 30, video: '' }] }];
  if (col === 'cuestionarios') return [{ id: 'cej1', ejemplo: true, nombre: 'Wellness diario', carpeta: '', tags: [], entrenador: 'prueba', usos: 0,
    preguntas: ['sueno', 'dolor', 'cansancio', 'estres', 'energia'].map(k => ({ id: k, base: k, activa: true })) }];
  return [];
}

function seedRutinas() {
  return [{ id: 'rej1', ejemplo: true, nombre: 'Fuerza tren inferior', descripcion: 'Rutina de ejemplo.', entrenador: 'prueba',
    bloques: [
      { id: 'b1', nombre: 'Activación', ejercicios: [
        { id: 'e1', nombre: 'Puente de glúteos', series: 2, reps: '12', carga: '', descanso: 30, video: '' },
        { id: 'e2', nombre: 'Plancha frontal', series: 2, reps: '30 s', carga: '', descanso: 30, video: '' }] },
      { id: 'b2', nombre: 'Bloque principal', ejercicios: [
        { id: 'e3', nombre: 'Sentadilla goblet', series: 4, reps: '10', carga: '16 kg', descanso: 90, video: '' },
        { id: 'e4', nombre: 'Peso muerto rumano', series: 3, reps: '10', carga: '2 x 12 kg', descanso: 90, video: '' },
        { id: 'e5', nombre: 'Estocada atrás', series: 3, reps: '8 por pierna', carga: '', descanso: 60, video: '' }] }
    ] }];
}

function seed() {
  return [
    { id: 'ej1', ejemplo: true, nombre: 'Camila Ríos', edad: 27, estatura: 163, peso: 58, telefono: '', email: '',
      objetivo: 'Ganar fuerza en tren inferior y correr 10 km.', implementos: ['Mancuernas', 'Bandas', 'Kettlebell'],
      notas: '', lesiones: [], entrenadores: ['prueba'] },
    { id: 'ej2', ejemplo: true, nombre: 'Martín Sosa', edad: 34, estatura: 178, peso: 82, telefono: '', email: '',
      objetivo: 'Volver a entrenar después de una lesión de rodilla.', implementos: ['Barra y discos', 'Rack de sentadillas'],
      notas: 'Evitar impacto por ahora.',
      lesiones: [{ id: 'l1', tipo: 'Esguince', zona: 'Rodilla', fecha: '2026-09-14', condicion: 'Con cuidados',
        contexto: 'Competencia', alta: '', comentario: 'Rodilla derecha.' }],
      entrenadores: ['prueba'] }
  ];
}

// Datos que puede cargar el propio alumno: solo estos campos (deben coincidir con firestore.rules).
const CAMPOS_ALUMNO = ['edad', 'estatura', 'peso', 'telefono', 'email', 'objetivo', 'deporte'];
const datosAlumno = d => Object.fromEntries(CAMPOS_ALUMNO.filter(k => d && d[k] !== undefined).map(k => [k, d[k]]));

const byName = (a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es');
// El último cambio de cada ejercicio de la base.
function ultimosCambios(docs) {
  const ult = {};
  docs.map(d => d.data()).forEach(x => { const t = x.editado?.toMillis?.() || Date.now(); if (!ult[x.base] || t >= ult[x.base].t) ult[x.base] = { t, nombre: x.nombre || '', categorias: x.categorias || [] }; });
  return Object.fromEntries(Object.entries(ult).map(([b, { nombre, categorias }]) => [b, { nombre, categorias }]));
}
const byFecha = (a, b) => (a.fecha || '').localeCompare(b.fecha || '');

/* ---------- Modo Firebase ---------- */
async function firebaseStore() {
  const V = '10.12.2', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app), db = F.getFirestore(app);
  const me = () => auth.currentUser;
  const msg = e => ({
    'auth/invalid-credential': 'El mail o la contraseña no coinciden.',
    'auth/invalid-email': 'Ese mail no es válido.',
    'auth/email-already-in-use': 'Ya hay una cuenta con ese mail. Probá ingresar.',
    'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
    'auth/network-request-failed': 'No hay conexión. Revisá internet y probá de nuevo.',
    'permission-denied': 'No tenés permiso para ver o cambiar esto.'
  }[e.code] || 'Algo falló. Probá de nuevo.');
  const wrap = fn => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); throw new Error(msg(e)); } };
  const mapUser = u => ({ uid: u.uid, name: u.displayName || u.email, email: u.email });
  // Guarda el perfil y el "directorio" por mail, para que otro entrenador pueda encontrarlo
  // al compartir un alumno. Se repite en cada ingreso para cubrir cuentas creadas antes.
  // Los alumnos (rol "alumno") no entran al directorio de mails: así nadie los suma como entrenador.
  const ensureProfile = async (u, perfil) => {
    try {
      if (perfil?.rol === 'alumno') return;
      const nombre = u.displayName || u.email;
      await F.setDoc(F.doc(db, 'usuarios', u.uid), { nombre, email: u.email, rol: 'entrenador' }, { merge: true });
      if (u.email) await F.setDoc(F.doc(db, 'emails', u.email.toLowerCase()), { uid: u.uid, nombre }, { merge: true });
    } catch (e) { console.warn('No se pudo actualizar el perfil', e); }
  };
  const leerPerfil = async u => { try { const d = await F.getDoc(F.doc(db, 'usuarios', u.uid)); return d.exists() ? d.data() : null; } catch (e) { return null; } };
  const conRol = (u, perfil) => ({ ...mapUser(u), rol: perfil?.rol === 'alumno' ? 'alumno' : 'entrenador', alumnoId: perfil?.alumnoId || '' });
  let authCb = () => {}, aceptando = false, intento = 0;
  const crearInv = async (a, email) => {
    const m = me();
    const ref = await F.addDoc(F.collection(db, 'invitaciones'), { alumnoId: a.id, alumnoNombre: a.nombre, email: email || '',
      entrenador: m.uid, entrenadorNombre: m.displayName || m.email, estado: 'enviada', creado: F.serverTimestamp() });
    if (a.invitacionToken) { try { await F.deleteDoc(F.doc(db, 'invitaciones', a.invitacionToken)); } catch (e) { /* la puede haber creado otro entrenador */ } }
    await F.updateDoc(F.doc(db, 'alumnos', a.id), { invitacionToken: ref.id, invitacionFecha: new Date().toISOString().slice(0, 10) });
    return ref.id;
  };
  return {
    demo: false,
    onAuth(cb) {
      authCb = cb;
      A.onAuthStateChanged(auth, async u => {
        if (aceptando) return; // mientras se acepta una invitación, avisa aceptarInvitacion al terminar
        if (!u) return cb(null);
        const perfil = await leerPerfil(u); ensureProfile(u, perfil); cb(conRol(u, perfil));
      });
    },
    signIn: wrap((email, pass) => A.signInWithEmailAndPassword(auth, email, pass)),
    signUp: wrap(async (name, email, pass) => {
      const c = await A.createUserWithEmailAndPassword(auth, email, pass);
      await A.updateProfile(c.user, { displayName: name });
      await auth.currentUser.reload();
      await ensureProfile(auth.currentUser);
      authCb(conRol(auth.currentUser, { rol: 'entrenador' })); // para que se vea el nombre recién cargado
    }),
    signOut: wrap(() => A.signOut(auth)),
    listAlumnos: wrap(async () => {
      const q = F.query(F.collection(db, 'alumnos'), F.where('entrenadores', 'array-contains', me().uid));
      const s = await F.getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() })).sort(byName);
    }),
    getAlumno: wrap(async id => {
      const d = await F.getDoc(F.doc(db, 'alumnos', id));
      return d.exists() ? { id: d.id, ...d.data() } : null;
    }),
    saveAlumno: wrap(async a => {
      const { id, ...data } = a;
      if (!id) {
        const m = me();
        data.entrenadores = [m.uid];
        data.entrenadoresInfo = { [m.uid]: { nombre: m.displayName || m.email, email: m.email } };
        data.creado = F.serverTimestamp();
        const ref = await F.addDoc(F.collection(db, 'alumnos'), data);
        return { id: ref.id, ...data };
      }
      // La lista de entrenadores se cambia solo con addEntrenador/removeEntrenador,
      // así guardar la ficha nunca pisa a un entrenador que sumó el otro.
      delete data.entrenadores; delete data.entrenadoresInfo; delete data.creado; delete data.evaluaciones;
      await F.setDoc(F.doc(db, 'alumnos', id), data, { merge: true });
      return a;
    }),
    findEntrenador: wrap(async email => {
      const d = await F.getDoc(F.doc(db, 'emails', email));
      return d.exists() ? { uid: d.data().uid, nombre: d.data().nombre || email, email } : null;
    }),
    addEntrenador: wrap(async (id, info) => {
      const m = me();
      await F.updateDoc(F.doc(db, 'alumnos', id), {
        entrenadores: F.arrayUnion(info.uid),
        [`entrenadoresInfo.${info.uid}`]: { nombre: info.nombre, email: info.email },
        [`entrenadoresInfo.${m.uid}`]: { nombre: m.displayName || m.email, email: m.email }
      });
    }),
    removeEntrenador: wrap(async (id, coachUid) => {
      await F.updateDoc(F.doc(db, 'alumnos', id), {
        entrenadores: F.arrayRemove(coachUid),
        [`entrenadoresInfo.${coachUid}`]: F.deleteField()
      });
    }),
    // Rutinas: cada entrenador tiene su propia biblioteca.
    listRutinas: wrap(async () => {
      const q = F.query(F.collection(db, 'rutinas'), F.where('entrenador', '==', me().uid));
      const s = await F.getDocs(q);
      return s.docs.map(d => ({ id: d.id, ...d.data() })).sort(byName);
    }),
    getRutina: wrap(async id => {
      const d = await F.getDoc(F.doc(db, 'rutinas', id));
      return d.exists() ? { id: d.id, ...d.data() } : null;
    }),
    saveRutina: wrap(async r => {
      const { id, ...data } = r;
      if (!id) {
        data.entrenador = me().uid;
        data.creado = F.serverTimestamp();
        const ref = await F.addDoc(F.collection(db, 'rutinas'), data);
        return { id: ref.id, ...data };
      }
      await F.setDoc(F.doc(db, 'rutinas', id), data, { merge: true });
      return r;
    }),
    deleteRutina: wrap(id => F.deleteDoc(F.doc(db, 'rutinas', id))),
    // Asignaciones: van dentro de cada alumno, así las ven todos sus entrenadores.
    listAsignaciones: wrap(async alumnoId => {
      const s = await F.getDocs(F.collection(db, 'alumnos', alumnoId, 'asignaciones'));
      return s.docs.map(d => ({ id: d.id, ...d.data() })).sort(byFecha);
    }),
    // avisar: el alumno recibe "Tenés rutina nueva" en el celular (lo manda scripts/avisos-alumnos.js).
    addAsignaciones: wrap(async (alumnoId, items, avisar = true) => {
      const batch = F.writeBatch(db), col = F.collection(db, 'alumnos', alumnoId, 'asignaciones');
      const nuevas = items.map(x => {
        const ref = F.doc(col);
        const data = { ...x, entrenador: me().uid, creado: F.serverTimestamp() };
        batch.set(ref, data);
        return { id: ref.id, ...data };
      });
      await batch.commit();
      const h = new Date(), hoy = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
      if (avisar && items.some(x => x.fecha >= hoy)) F.setDoc(F.doc(db, 'chats', alumnoId), { pendRutina: h.toISOString() }, { merge: true }).catch(e => console.warn(e));
      return nuevas;
    }),
    updateAsignacion: wrap(async (alumnoId, x) => {
      const { id, ...data } = x;
      await F.setDoc(F.doc(db, 'alumnos', alumnoId, 'asignaciones', id), data, { merge: true });
      return x;
    }),
    // Una sesión en vivo (Zapping): avisa cuando el alumno u otro entrenador carga algo.
    asignacionEscuchar: (alumnoId, id, cb) => F.onSnapshot(F.doc(db, 'alumnos', alumnoId, 'asignaciones', id), d => { if (d.exists() && !d.metadata.hasPendingWrites) cb({ id: d.id, ...d.data() }); }, e => console.error(e)),
    // Las plantillas de evaluación van en el perfil del entrenador (usuarios/{uid}.plantillasEval) y las
    // evaluaciones en la ficha del alumno (campo "evaluaciones"), así no hacen falta reglas nuevas.
    getPlantillasEval: wrap(async () => (await F.getDoc(F.doc(db, 'usuarios', me().uid))).data()?.plantillasEval || null),
    savePlantillasEval: wrap(l => F.setDoc(F.doc(db, 'usuarios', me().uid), { plantillasEval: l }, { merge: true })),
    // Carpetas de rutinas: también en el perfil del entrenador (carpetasRutinas), cada uno las suyas.
    getCarpetasRutinas: wrap(async () => (await F.getDoc(F.doc(db, 'usuarios', me().uid))).data()?.carpetasRutinas || []),
    saveCarpetasRutinas: wrap(l => F.setDoc(F.doc(db, 'usuarios', me().uid), { carpetasRutinas: l }, { merge: true })),
    saveEvaluaciones: wrap((id, fn) => F.runTransaction(db, async t => {
      const ref = F.doc(db, 'alumnos', id), d = await t.get(ref), l = fn(d.data()?.evaluaciones || []);
      t.update(ref, { evaluaciones: l }); return l;
    })),
    deleteAsignacion: wrap((alumnoId, id) => F.deleteDoc(F.doc(db, 'alumnos', alumnoId, 'asignaciones', id))),
    // Biblioteca: cada entrenador ve y edita solo lo suyo (campo "entrenador").
    listLib: wrap(async col => {
      const q = F.query(F.collection(db, col), F.where('entrenador', '==', me().uid));
      const s = await F.getDocs(q);
      const map = new Map(s.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
      // Los ejercicios se comparten: suma los que otros entrenadores compartieron conmigo.
      if (col === 'ejercicios') {
        try {
          const s2 = await F.getDocs(F.query(F.collection(db, col), F.where('entrenadores', 'array-contains', me().uid)));
          s2.docs.forEach(d => map.set(d.id, { id: d.id, ...d.data() }));
        } catch (e) { console.warn('Faltan las reglas nuevas para ver ejercicios compartidos', e); }
      }
      return [...map.values()].sort(byName);
    }),
    // Ejercicios de la base quitados: colección "baseOculta", un documento por ejercicio quitado,
    // compartido con los entrenadores con quienes se comparte algún alumno (campo "entrenadores").
    // "viejos": los que se quitaron antes solo para uno (campo baseOculta de su usuario), para pasarlos.
    getBaseOculta: wrap(async () => {
      const [s, u] = await Promise.all([
        F.getDocs(F.query(F.collection(db, 'baseOculta'), F.where('entrenadores', 'array-contains', me().uid))),
        F.getDoc(F.doc(db, 'usuarios', me().uid))]);
      const viejos = u.exists() ? [...(u.data().baseOculta || [])] : [];
      return { ids: [...new Set([...s.docs.map(d => d.data().base), ...viejos])], viejos };
    }),
    ocultarBase: wrap(async (ids, entrenadores = []) => {
      const yo = me().uid, todos = [...new Set([yo, ...entrenadores])];
      await Promise.all(ids.map(base => F.setDoc(F.doc(db, 'baseOculta', `${yo}_${base}`), { base, entrenador: yo, entrenadores: todos, creado: F.serverTimestamp() })));
      await F.setDoc(F.doc(db, 'usuarios', yo), { baseOculta: [] }, { merge: true });
    }),
    // Nombre y tipo (agrupaciones, campo "categorias") cambiados de ejercicios de la base: colección "baseNombres", un documento
    // por entrenador y ejercicio, compartido como "baseOculta". Si hay varios para un ejercicio, vale el último. Vacío = como vino.
    getBaseCambios: wrap(async () => {
      const s = await F.getDocs(F.query(F.collection(db, 'baseNombres'), F.where('entrenadores', 'array-contains', me().uid)));
      return ultimosCambios(s.docs);
    }),
    // cambios: [[idBase, { nombre } o { categorias }], ...]: lo que no viene queda como estaba.
    setBaseCambios: wrap(async (cambios, entrenadores = []) => {
      const yo = me().uid, todos = [...new Set([yo, ...entrenadores])];
      const s = await F.getDocs(F.query(F.collection(db, 'baseNombres'), F.where('entrenadores', 'array-contains', yo)));
      const hay = ultimosCambios(s.docs);
      await Promise.all(cambios.map(async ([base, c]) => {
        const n = { nombre: '', categorias: [], ...(hay[base] || {}), ...c }, ref = F.doc(db, 'baseNombres', `${yo}_${base}`);
        const suyos = s.docs.filter(d => d.data().base === base);
        // Primero se guarda lo nuevo y después se borra lo anterior (de cualquiera de los dos).
        if (n.nombre || n.categorias.length) await F.setDoc(ref, { base, nombre: n.nombre, categorias: n.categorias, entrenador: yo, entrenadores: todos, editado: F.serverTimestamp() });
        await Promise.all(suyos.filter(d => d.id !== ref.id || !(n.nombre || n.categorias.length)).map(d => F.deleteDoc(d.ref)));
      }));
    }),
    mostrarBase: wrap(async ids => {
      const s = await F.getDocs(F.query(F.collection(db, 'baseOculta'), F.where('entrenadores', 'array-contains', me().uid)));
      await Promise.all(s.docs.filter(d => ids.includes(d.data().base)).map(d => F.deleteDoc(d.ref)));
      const u = await F.getDoc(F.doc(db, 'usuarios', me().uid));
      const viejos = u.exists() ? (u.data().baseOculta || []) : [];
      if (viejos.some(x => ids.includes(x))) await F.setDoc(F.doc(db, 'usuarios', me().uid), { baseOculta: viejos.filter(x => !ids.includes(x)) }, { merge: true });
    }),
    getLib: wrap(async (col, id) => {
      const d = await F.getDoc(F.doc(db, col, id));
      return d.exists() ? { id: d.id, ...d.data() } : null;
    }),
    saveLib: wrap(async (col, x) => {
      const { id, ...data } = x;
      if (Array.isArray(data.entrenadores) && !data.entrenadores.includes(me().uid)) data.entrenadores.push(me().uid);
      if (!id) {
        data.entrenador = me().uid;
        data.creado = F.serverTimestamp();
        const ref = await F.addDoc(F.collection(db, col), data);
        return { id: ref.id, ...data };
      }
      delete data.creado;
      await F.setDoc(F.doc(db, col, id), data, { merge: true });
      return x;
    }),
    deleteLib: wrap((col, id) => F.deleteDoc(F.doc(db, col, id))),
    // Invitación del alumno: el link lleva el id del documento (token), que no se puede adivinar.
    crearInvitacion: wrap((a, email) => crearInv(a, email)),
    // Link de un equipo: un documento en "invitaciones" con los nombres y el código de la invitación de cada integrante.
    // Las reglas no dejan modificar una invitación: para actualizar la lista se borra y se crea con el mismo código.
    crearLinkEquipo: wrap(async (g, alumnos) => {
      const m = me(), js = [];
      for (const a of alumnos) js.push({ n: a.nombre, t: a.alumnoUid ? '' : (a.invitacionToken || await crearInv(a, a.email)) });
      let ref = g.linkEquipo ? F.doc(db, 'invitaciones', g.linkEquipo) : F.doc(F.collection(db, 'invitaciones'));
      if (g.linkEquipo && (await F.getDoc(ref)).exists()) {
        try { await F.deleteDoc(ref); } catch (e) { ref = F.doc(F.collection(db, 'invitaciones')); }
      }
      await F.setDoc(ref, { tipo: 'equipo', equipoNombre: g.nombre || '', alumnoId: alumnos[0].id, entrenador: m.uid, entrenadorNombre: m.displayName || 'Tu entrenador',
        estado: 'enviada', pronto: !!g.linkPausado, jugadoras: js, creado: F.serverTimestamp() });
      await F.updateDoc(F.doc(db, 'grupos', g.id), { linkEquipo: ref.id, linkPausado: !!g.linkPausado });
      return ref.id;
    }),
    // Link abierto: la persona crea su cuenta y su propia ficha, que queda a cargo del entrenador que la invitó.
    unirse: async (coach, { nombre, email, pass, datos }) => {
      aceptando = true; intento++;
      const propio = t => Object.assign(new Error(t), { code: 'propio' });
      try {
        let u;
        try { u = (await A.createUserWithEmailAndPassword(auth, email, pass)).user; }
        catch (e) {
          // Si se cortó a mitad de camino en un intento anterior, sigue con esa misma cuenta.
          if (e.code !== 'auth/email-already-in-use') throw e;
          try { u = (await A.signInWithEmailAndPassword(auth, email, pass)).user; } catch (x) { throw propio('Ya hay una cuenta con ese mail. Tocá "Ya tengo cuenta: ingresar".'); }
        }
        const perfil = await leerPerfil(u);
        if (perfil?.rol === 'entrenador') throw propio('Ese mail es de una cuenta de entrenador. Usá otro mail para tu cuenta de alumno.');
        const alumnoId = perfil?.alumnoId || F.doc(F.collection(db, 'alumnos')).id, ref = F.doc(db, 'alumnos', alumnoId);
        let ficha = null;
        if (perfil?.alumnoId) { try { ficha = (await F.getDoc(ref)).data() || null; } catch (e) { /* la ficha no se llegó a crear */ } }
        if (ficha && !ficha.entrenadores.includes(u.uid)) throw propio('Ya tenés tu cuenta creada. Tocá "Ya tengo cuenta: ingresar".');
        await A.updateProfile(u, { displayName: nombre });
        await F.setDoc(F.doc(db, 'usuarios', u.uid), { nombre, email: u.email, rol: 'alumno', alumnoId }, { merge: true });
        // Las reglas piden que quien crea la ficha figure en "entrenadores": se crea así y enseguida se saca.
        if (!ficha) await F.setDoc(ref, { nombre, objetivo: '', implementos: [], notas: '', lesiones: [], ...datosAlumno(datos), alumnoUid: u.uid, cuentaEmail: u.email,
          entrenadores: [coach.uid, u.uid], entrenadoresInfo: { [coach.uid]: { nombre: coach.nombre || 'Entrenador', email: '' } }, creado: F.serverTimestamp() });
        await F.updateDoc(ref, { entrenadores: F.arrayRemove(u.uid) });
        const usuario = { ...mapUser(u), name: nombre, rol: 'alumno', alumnoId };
        aceptando = false; authCb(usuario); return usuario;
      } catch (e) {
        console.error(e);
        // Queda sin sesión para que no entre con una cuenta a medio crear; el formulario sigue abierto para reintentar.
        try { if (auth.currentUser) await A.signOut(auth); } catch (x) { /* sin conexión */ }
        const n = intento; setTimeout(() => { if (n === intento) aceptando = false; }, 800);
        throw e.code === 'propio' ? e : new Error(msg(e));
      }
    },
    getInvitacion: wrap(async token => {
      const d = await F.getDoc(F.doc(db, 'invitaciones', token));
      return d.exists() ? { token, ...d.data() } : null;
    }),
    // Crea la cuenta (o ingresa con una que ya existe) y la une a la ficha del alumno.
    aceptarInvitacion: async (token, { nombre, email, pass, existente, datos }) => {
      aceptando = true;
      try {
        let u;
        if (auth.currentUser && !email) u = auth.currentUser;
        else if (existente) u = (await A.signInWithEmailAndPassword(auth, email, pass)).user;
        else { u = (await A.createUserWithEmailAndPassword(auth, email, pass)).user; await A.updateProfile(u, { displayName: nombre }); }
        const perfil = await leerPerfil(u);
        if (perfil?.rol === 'entrenador') { aceptando = false; await A.signOut(auth); throw Object.assign(new Error('Ese mail es de una cuenta de entrenador. Usá otro mail para tu cuenta de alumno.'), { code: 'propio' }); }
        const inv = await F.getDoc(F.doc(db, 'invitaciones', token));
        if (!inv.exists() || inv.data().estado !== 'enviada') throw Object.assign(new Error('Este link ya se usó o ya no es válido. Pedile uno nuevo a tu entrenador.'), { code: 'propio' });
        const alumnoId = inv.data().alumnoId;
        await F.updateDoc(F.doc(db, 'invitaciones', token), { estado: 'aceptada', aceptadaPor: u.uid, aceptada: F.serverTimestamp() });
        await F.updateDoc(F.doc(db, 'alumnos', alumnoId), { ...datosAlumno(datos), alumnoUid: u.uid, cuentaEmail: u.email });
        await F.setDoc(F.doc(db, 'usuarios', u.uid), { nombre: u.displayName || nombre || u.email, email: u.email, rol: 'alumno', alumnoId }, { merge: true });
        const usuario = { ...mapUser(u), name: u.displayName || nombre || u.email, rol: 'alumno', alumnoId };
        aceptando = false; authCb(usuario); return usuario;
      } catch (e) {
        aceptando = false; console.error(e);
        if (auth.currentUser) authCb(conRol(auth.currentUser, await leerPerfil(auth.currentUser)));
        throw e.code === 'propio' ? e : new Error(msg(e));
      }
    },
    // Wellness diario del alumno (alumnos/{id}/wellness/{fecha}): lo completa el alumno y lo ven sus entrenadores.
    listWellness: wrap(async alumnoId => {
      const s = await F.getDocs(F.collection(db, 'alumnos', alumnoId, 'wellness'));
      return s.docs.map(d => ({ fecha: d.id, ...d.data() })).sort(byFecha);
    }),
    saveWellness: wrap(async (alumnoId, w) => {
      await F.setDoc(F.doc(db, 'alumnos', alumnoId, 'wellness', w.fecha), { ...w, guardado: F.serverTimestamp() }, { merge: true });
      return w;
    }),
    // El alumno con cuenta completa o corrige sus propios datos (las reglas solo le dejan estos campos).
    saveDatosAlumno: wrap((id, d) => F.updateDoc(F.doc(db, 'alumnos', id), datosAlumno(d))),
    quitarCuenta: wrap(id => F.updateDoc(F.doc(db, 'alumnos', id), { alumnoUid: F.deleteField(), cuentaEmail: F.deleteField() })),
    // Mensajes entre el alumno y sus entrenadores. Devuelven la función para dejar de escuchar.
    chatEscuchar(id, cb, err) {
      const q = F.query(F.collection(db, 'chats', id, 'msgs'), F.orderBy('ts'), F.limitToLast(300));
      return F.onSnapshot(q, s => cb(s.docs.map(d => d.data({ serverTimestamps: 'estimate' }))), e => { console.error(e); err && err(e); });
    },
    chatListar(cb, err) {
      const q = F.query(F.collection(db, 'chats'), F.where('entrenadores', 'array-contains', me().uid));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
        .sort((a, b) => (b.ult?.toMillis?.() || 0) - (a.ult?.toMillis?.() || 0))), e => { console.error(e); err && err(e); });
    },
    chatResumen(id, cb) {
      return F.onSnapshot(F.doc(db, 'chats', id), d => cb(d.exists() ? d.data() : null), () => cb(null));
    },
    chatEnviar: wrap(async (id, de, t) => {
      const u = me(), a = (await F.getDoc(F.doc(db, 'alumnos', id))).data() || {}, ref = F.doc(db, 'chats', id), b = F.writeBatch(db);
      b.set(F.doc(F.collection(db, 'chats', id, 'msgs')), { de, uid: u.uid, nombre: u.displayName || u.email || '', t: t.slice(0, 1000), ts: F.serverTimestamp() });
      b.set(ref, { entrenadores: a.entrenadores || [], alumnoUid: a.alumnoUid || '', alumnoNombre: a.nombre || '', ult: F.serverTimestamp(), ultTxt: t.slice(0, 140), ultDe: de,
        // pendAl / pendEnt: le avisan al servidor (GitHub Actions) que mande la notificación al celular.
        ...(de === 'entrenador' ? { sinAl: F.increment(1), sinEnt: 0, pendAl: true } : { sinEnt: F.increment(1), sinAl: 0, pendEnt: true }) }, { merge: true });
      await b.commit();
    }),
    // Avisos al celular: guarda el token de este dispositivo en avisos/{uid}. Devuelve 'ok' o 'sinclave'.
    avisosActivar: wrap(async () => {
      if (!vapidKey) return 'sinclave';
      const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
      const M = await import(base + 'firebase-messaging.js');
      const tok = await M.getToken(M.getMessaging(app), { vapidKey, serviceWorkerRegistration: reg });
      if (!tok) throw new Error('No se pudo activar en este dispositivo.');
      await F.setDoc(F.doc(db, 'avisos', me().uid), { tokens: F.arrayUnion(tok), upd: new Date().toISOString() }, { merge: true });
      try { localStorage.setItem('fdc-aviso', tok); } catch (e) { /* sin almacenamiento */ }
      return 'ok';
    }),
    avisosClave: () => !!vapidKey,
    chatLeido: async (id, yo) => {
      const ref = F.doc(db, 'chats', id), d = await F.getDoc(ref), k = yo === 'entrenador' ? 'sinEnt' : 'sinAl';
      if (d.exists() && d.data()[k]) await F.updateDoc(ref, { [k]: 0 });
    },
    // Eliminar un alumno: si lo comparte con otro entrenador, solo se va uno de la lista;
    // si es el único, se borran sus sesiones, su wellness, su invitación y se lo saca de los grupos.
    eliminarAlumno: wrap(async id => {
      const m = me(), ref = F.doc(db, 'alumnos', id), d = await F.getDoc(ref); if (!d.exists()) return 'borrado';
      const a = d.data();
      if ((a.entrenadores || []).length > 1) {
        await F.updateDoc(ref, { entrenadores: F.arrayRemove(m.uid), [`entrenadoresInfo.${m.uid}`]: F.deleteField() });
        return 'compartido';
      }
      // Todo junto en un solo paso: si algo no se puede borrar, no se borra nada.
      const gs = await F.getDocs(F.query(F.collection(db, 'grupos'), F.where('entrenador', '==', m.uid), F.where('alumnos', 'array-contains', id)));
      const subs = [];
      for (const sub of ['asignaciones', 'wellness']) (await F.getDocs(F.collection(db, 'alumnos', id, sub))).docs.forEach(x => subs.push(x.ref));
      try {
        (await F.getDocs(F.collection(db, 'chats', id, 'msgs'))).docs.forEach(x => subs.push(x.ref));
        if ((await F.getDoc(F.doc(db, 'chats', id))).exists()) subs.push(F.doc(db, 'chats', id));
      } catch (e) { /* sin mensajes o sin las reglas de mensajes */ }
      let inv = null;
      if (a.invitacionToken) { const i = await F.getDoc(F.doc(db, 'invitaciones', a.invitacionToken)); if (i.exists()) inv = i.ref; }
      const ops = [...gs.docs.map(g => b => b.update(g.ref, { alumnos: F.arrayRemove(id) })), ...subs.map(r => b => b.delete(r)), ...(inv ? [b => b.delete(inv)] : [])];
      // Un paso admite hasta 500 cambios: si hay más, primero se borra lo viejo en tandas.
      while (ops.length > 450) { const b = F.writeBatch(db); ops.splice(0, 450).forEach(f => f(b)); await b.commit(); }
      const b = F.writeBatch(db); ops.forEach(f => f(b)); b.delete(ref); await b.commit();
      return 'borrado';
    })
  };
}

export async function createStore() {
  if (!firebaseConfig.apiKey) return localStore();
  return firebaseStore();
}
export { uid };
