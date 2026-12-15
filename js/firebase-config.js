// Configuración de Firebase del proyecto "Fuerza de Calidad".
// Estos datos identifican el proyecto y no son secretos: la seguridad la dan
// las reglas de Firestore (firestore.rules) y el ingreso con cuenta.
export const firebaseConfig = {
  apiKey: "AIzaSyCKD40Cb2wMwfS-I2sCtz2ftJ9yAR3NTg4",
  authDomain: "fuerza-de-calidad.firebaseapp.com",
  projectId: "fuerza-de-calidad",
  storageBucket: "fuerza-de-calidad.firebasestorage.app",
  messagingSenderId: "475078809991",
  appId: "1:475078809991:web:8d3d3d11980373e174db22"
};
// Clave pública para las notificaciones al celular (Firebase → Configuración del proyecto → Cloud Messaging →
// Certificados push web). Mientras esté vacía, los avisos de mensajes solo salen con la app abierta.
export const vapidKey = "BCnHVUQfpfx-UfmsyGt9peqUsmR0tfptiqO-khdZxIppZoZ3P4Q8bt558b8-F43Eti93nZnv4eZsmwtkVrxLo4E";
