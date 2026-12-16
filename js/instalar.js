/* Instalar la app en el celular o la compu.
   - Android y compu (Chrome, Edge): el navegador avisa que se puede instalar y mostramos el botón
     "Instalar" que abre la ventanita del navegador.
   - iPhone y iPad (Safari): no hay botón automático; mostramos cómo hacerlo con Compartir → "Agregar a inicio".
   - Si ya está instalada (se abrió desde el ícono), no se muestra nada. */

const CLAVE = 'fdc-instalar-cerrado';      // fecha en que tocaron "Ahora no"
const DIAS_SIN_MOSTRAR = 14;

let aviso = null;                            // evento del navegador para instalar
const avisar = new Set();                    // pantallas que redibujan su botón

export const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const ua = navigator.userAgent;
const esIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esSafariIOS = esIOS && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

/** Qué se puede ofrecer en este dispositivo: 'boton', 'ios', 'ios-otro' (iPhone pero no Safari) o ''. */
export function modoInstalar() {
  if (instalada()) return '';
  if (aviso) return 'boton';
  if (esIOS) return esSafariIOS ? 'ios' : 'ios-otro';
  return '';
}

/** Abre la ventanita de instalar del navegador. Devuelve true si la instalaron. */
export async function instalar() {
  if (!aviso) return false;
  const ev = aviso; aviso = null;
  ev.prompt();
  const r = await ev.userChoice.catch(() => null);
  refrescar();
  return r?.outcome === 'accepted';
}

/** Explicación para iPhone (Safari). */
export const textoIOS = () =>
  `En Safari tocá <b>Compartir</b> <svg class="ins-ico" viewBox="0 0 24 24" aria-label="(el cuadrado con la flecha para arriba)"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg> y después <b>Agregar a inicio</b>. Queda el ícono de Fuerza de Calidad como una app más.`;

/** Bloque para pantallas como Perfil: botón o instrucciones, según el dispositivo. */
export function bloqueInstalar() {
  const m = modoInstalar();
  if (m === 'boton') return `<section class="panel ins-panel"><h2>Instalar la app</h2><p class="hint">Queda con su ícono en la pantalla y se abre como una app, sin barra del navegador.</p><button class="btn primary block" type="button" data-instalar>Instalar Fuerza de Calidad</button></section>`;
  if (m === 'ios') return `<section class="panel ins-panel"><h2>Instalar la app</h2><p class="hint">${textoIOS()}</p></section>`;
  if (m === 'ios-otro') return `<section class="panel ins-panel"><h2>Instalar la app</h2><p class="hint">En iPhone se instala desde <b>Safari</b>: abrí esta página en Safari, tocá Compartir y después <b>Agregar a inicio</b>.</p></section>`;
  return '';
}

/** Conecta los botones [data-instalar] que haya en la pantalla. */
export function conectarBotones(raiz = document) {
  raiz.querySelectorAll('[data-instalar]').forEach(b => { b.onclick = () => instalar(); });
}

/** Para que una pantalla se redibuje cuando cambia si se puede instalar. Devuelve cómo dejar de escuchar. */
export function alCambiar(fn) { avisar.add(fn); return () => avisar.delete(fn); }

/* ---------- Aviso flotante (una vez, se puede cerrar) ---------- */
function cerradoHace() {
  try { const t = +localStorage.getItem(CLAVE) || 0; return (Date.now() - t) / 864e5; } catch (e) { return 999; }
}
function cerrarAviso() {
  try { localStorage.setItem(CLAVE, String(Date.now())); } catch (e) { /* sin almacenamiento */ }
  document.getElementById('ins-aviso')?.remove();
}
function mostrarAviso() {
  document.getElementById('ins-aviso')?.remove();
  const m = modoInstalar();
  if (!m || m === 'ios-otro' || cerradoHace() < DIAS_SIN_MOSTRAR) return;
  const el = document.createElement('div');
  el.id = 'ins-aviso'; el.className = 'ins-aviso'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Instalar la app');
  el.innerHTML = `<img src="img/icon-192.png" alt="">
    <div class="ins-txt"><b>Instalá Fuerza de Calidad</b><span>${m === 'boton' ? 'Tenela como app en tu celular o compu.' : textoIOS()}</span></div>
    <div class="ins-acc">${m === 'boton' ? '<button class="btn primary small" type="button" data-instalar>Instalar</button>' : ''}
    <button class="btn ghost small" type="button" id="ins-no">Ahora no</button></div>`;
  document.body.appendChild(el);
  conectarBotones(el);
  el.querySelector('#ins-no').onclick = cerrarAviso;
}

function refrescar() { mostrarAviso(); avisar.forEach(fn => { try { fn(); } catch (e) { /* pantalla cerrada */ } }); }

/* ---------- Arranque ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; refrescar(); });
window.addEventListener('appinstalled', () => { aviso = null; document.getElementById('ins-aviso')?.remove(); refrescar(); });
// En iPhone no hay evento: mostramos el aviso un rato después de abrir.
if (esSafariIOS && !instalada()) setTimeout(mostrarAviso, 4000);
