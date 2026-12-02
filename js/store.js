// Capa de datos. Dos modos con la misma interfaz:
//  - Firebase (cuentas reales y datos en la nube) cuando firebase-config.js está completo.
//  - Prueba (datos guardados solo en este dispositivo) cuando no lo está.
import { firebaseConfig } from './firebase-config.js';

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* ---------- Modo de prueba ---------- */
function localStore() {
  const KEY = 'fdc-prueba';
  let mem = null;
  const load = () => {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mem = null; }
    if (!mem) mem = { user: null, alumnos: seed() };
    return mem;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* sin almacenamiento */ } };
  let listener = () => {};
  return {
    demo: true,
    onAuth(cb) { listener = cb; cb(load().user); },
    async signInDemo() { load().user = { uid: 'prueba', name: 'Entrenador de prueba', email: '' }; save(); listener(mem.user); },
    async signIn() { throw new Error('Falta conectar Firebase para ingresar con cuenta.'); },
    async signUp() { throw new Error('Falta conectar Firebase para crear cuentas.'); },
    async signOut() { load().user = null; save(); listener(null); },
    async listAlumnos() { return [...load().alumnos].sort(byName); },
    async getAlumno(id) { return load().alumnos.find(a => a.id === id) || null; },
    async saveAlumno(a) {
      load();
      if (!a.id) { a.id = uid(); a.entrenadores = ['prueba']; mem.alumnos.push(a); }
      else { const i = mem.alumnos.findIndex(x => x.id === a.id); if (i >= 0) mem.alumnos[i] = a; }
      save(); return a;
    }
  };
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

const byName = (a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es');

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
  return {
    demo: false,
    onAuth(cb) { A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, name: u.displayName || u.email, email: u.email } : null)); },
    signIn: wrap((email, pass) => A.signInWithEmailAndPassword(auth, email, pass)),
    signUp: wrap(async (name, email, pass) => {
      const c = await A.createUserWithEmailAndPassword(auth, email, pass);
      await A.updateProfile(c.user, { displayName: name });
      await F.setDoc(F.doc(db, 'usuarios', c.user.uid), { nombre: name, email, rol: 'entrenador', creado: F.serverTimestamp() });
      await auth.currentUser.reload();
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
        data.entrenadores = [me().uid];
        data.creado = F.serverTimestamp();
        const ref = await F.addDoc(F.collection(db, 'alumnos'), data);
        return { id: ref.id, ...data };
      }
      await F.setDoc(F.doc(db, 'alumnos', id), data, { merge: true });
      return a;
    })
  };
}

export async function createStore() {
  if (!firebaseConfig.apiKey) return localStore();
  return firebaseStore();
}
export { uid };
