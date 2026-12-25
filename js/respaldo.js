// Respaldo en el celular de lo que el alumno carga mientras entrena.
// Se anota acá al instante y se borra recién cuando la nube confirma que lo recibió: si se corta la señal
// o el celular cierra la app, al volver a abrirla se manda solo.
const PRE = 'fdc-pend:', DIAS = 14;
const claveDe = (alumnoId, id) => `${PRE}${alumnoId}:${id}`;

export function leer(alumnoId, id) { try { return JSON.parse(localStorage.getItem(claveDe(alumnoId, id))); } catch (e) { return null; } }
// "datos" es lo que falta mandar de esa sesión (mismo formato que updateAsignacion, sin el id).
export function anotar(alumnoId, id, datos) { try { localStorage.setItem(claveDe(alumnoId, id), JSON.stringify({ ts: Date.now(), datos })); } catch (e) { /* sin lugar o modo privado */ } }
export function borrar(alumnoId, id) { try { localStorage.removeItem(claveDe(alumnoId, id)); } catch (e) { /* nada */ } }

export function pendientes(alumnoId) {
  const pre = claveDe(alumnoId, ''), l = [];
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(pre)) continue;
      const id = k.slice(pre.length), p = leer(alumnoId, id);
      if (!p?.datos || Date.now() - p.ts > DIAS * 864e5) borrar(alumnoId, id); else l.push({ id, ...p });
    }
  } catch (e) { /* sin almacenamiento */ }
  return l;
}

// Firestore no da error sin señal: se queda esperando. Esto deja de esperar a los "ms" (la escritura sigue en curso).
export const conEspera = (promesa, ms) => { let t; return Promise.race([promesa.then(() => true), new Promise(ok => { t = setTimeout(() => ok(false), ms); })]).finally(() => clearTimeout(t)); };

// Manda todo lo pendiente. Devuelve cuántas sesiones siguen esperando señal (las que la nube rechaza no cuentan).
export async function enviar(store, alumnoId, ms = 5000) {
  let esperando = 0;
  await Promise.all(pendientes(alumnoId).map(async p => {
    const envio = store.updateAsignacion(alumnoId, { id: p.id, ...p.datos }).then(() => {
      if (leer(alumnoId, p.id)?.ts === p.ts) borrar(alumnoId, p.id); // si cargó algo más mientras tanto, eso sigue pendiente
    });
    try { if (!await conEspera(envio, ms)) esperando++; } catch (e) { console.error(e); }
  }));
  return esperando;
}
