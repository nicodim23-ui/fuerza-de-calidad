// Biblioteca del entrenador: ejercicios, plantillas de series, bloques, rutinas,
// programas por semanas, cuestionarios y combos de hábitos.
// Recibe de app.js las utilidades de pantalla (ctx) para no duplicarlas.

import { ico } from './iconos.js?v=20261230-2254';
import * as Carp from './carpetas.js?v=20261230-2254';
import { usarEjercicios, elegirEjercicio, attrsElegir, abrirHoja, elegirBloques, hayBloques, parteDe } from './elegir.js?v=20261230-2254';
let C; // contexto: store, view, $, esc, head, toast, busy, setNav, demoNotice, uid, goCalendario
export function initBiblioteca(ctx) { C = ctx; Carp.initCarpetas(ctx); }

/* ---------- Listas fijas ---------- */
export const CATEGORIAS = ['Fuerza', 'Velocidad', 'Movilidad', 'Estabilidad', 'Resistencia'];
// Agrupaciones de los ejercicios (reemplazan a las categorías Fuerza, Velocidad, etc.).
// Se guardan en el campo "categorias" de cada ejercicio, que puede tener más de una.
export const AGRUPACIONES = ['Rodilla dominante dos pies', 'Rodilla dominante un pie', 'Cadera dominante dos pies', 'Cadera dominante un pie',
  'Tracción de miembros superiores', 'Empuje de miembros superiores', 'Auxiliares de miembros superiores', 'Auxiliares de miembros inferiores', 'Zona media', 'Potencia', 'Balísticos', 'Lanzamientos',
  'Movilidad de tobillo', 'Movilidad de cadera', 'Movilidad de tórax', 'Movilidad general', 'Flexibilidad', 'Automasajes'];
const SIN_GRUPO = 'Sin agrupación';
const COLOR_CAT = { 'Rodilla dominante dos pies': '#E66923', 'Rodilla dominante un pie': '#F2A06A', 'Cadera dominante dos pies': '#4FB286',
  'Cadera dominante un pie': '#93D3B4', 'Tracción de miembros superiores': '#5B9BD5', 'Empuje de miembros superiores': '#A77BD6', 'Auxiliares de miembros superiores': '#4C8FA8', 'Auxiliares de miembros inferiores': '#B5653E',
  'Zona media': '#DBA74F', Potencia: '#E0605A', 'Balísticos': '#C77DBA', Lanzamientos: '#6FC3D0',
  'Movilidad de tobillo': '#D4B483', 'Movilidad de cadera': '#9FB8E8', 'Movilidad de tórax': '#E89FC0', 'Movilidad general': '#A8ADB4', Flexibilidad: '#B9A3E3', Automasajes: '#C9A27E', [SIN_GRUPO]: '#6F7174' };
// Ejercicios cargados antes, con las categorías viejas: la agrupación se deduce del tipo.
const DESDE_TIPO = { 'Dominante de rodilla': 'Rodilla dominante dos pies', 'Unilateral': 'Rodilla dominante un pie', 'Dominante de cadera': 'Cadera dominante dos pies',
  'Empuje horizontal': 'Empuje de miembros superiores', 'Empuje vertical': 'Empuje de miembros superiores', 'Tracción horizontal': 'Tracción de miembros superiores',
  'Tracción vertical': 'Tracción de miembros superiores', 'Zona media: anti-extensión': 'Zona media', 'Zona media: anti-rotación': 'Zona media',
  'Zona media: anti-flexión lateral': 'Zona media', 'Zona media: flexión': 'Zona media', 'Acarreos': 'Zona media',
  'Pliometría y saltos': 'Balísticos', 'Potencia y olímpicos': 'Potencia', 'Movilidad articular': 'Movilidad general', 'Elongación': 'Flexibilidad', 'Autoliberación': 'Automasajes' };
export function gruposDe(e) {
  const g = (e?.categorias || []).filter(c => AGRUPACIONES.includes(c));
  if (g.length) return g;
  const t = DESDE_TIPO[e?.tipo]; return t ? [t] : [];
}
export const colorGrupo = g => COLOR_CAT[g] || COLOR_CAT[SIN_GRUPO];
const TIPOS = ['Dominante de rodilla', 'Dominante de cadera', 'Empuje horizontal', 'Empuje vertical', 'Tracción horizontal',
  'Tracción vertical', 'Unilateral', 'Zona media: anti-extensión', 'Zona media: anti-rotación', 'Zona media: anti-flexión lateral',
  'Zona media: flexión', 'Pliometría y saltos', 'Carrera y cambios de dirección', 'Acarreos', 'Potencia y olímpicos',
  'Movilidad articular', 'Elongación', 'Autoliberación', 'Cardio', 'Otros'];
const EQUIPOS = ['Peso corporal', 'Mancuernas', 'Barra y discos', 'Kettlebell', 'Bandas', 'Banda de suspensión', 'Banco plano',
  'Rack de sentadillas', 'Barra de dominadas', 'Cajón de salto', 'Balón medicinal', 'Fitball', 'Máquina de poleas', 'Máquina',
  'Trap bar', 'Rodillo', 'Pelota de masaje', 'Conos', 'Escalera de coordinación'];
// Variables extra que se pueden sumar a una plantilla de series.
const VARS = { carga: ['Carga', 'kg'], pct: ['% del máximo', '%'], rpe: ['RPE', ''], rir: ['RIR', ''], vel: ['Velocidad', 'm/s'],
  tempo: ['Tempo', ''], tiempo: ['Tiempo', 's'], dist: ['Distancia', 'm'] };
const BLOQUES_SUGERIDOS = ['Entrada en calor', 'Activación', 'Movilidad', 'Bloque principal', 'Bloque complementario', 'Core', 'Vuelta a la calma'];

// Ejercicios del canal de YouTube de Fuerza de Calidad (Shorts): nombre, agrupación, tipo, equipamiento,
// id del video y etiquetas. Se suman a la base con su video.
const CANAL = [
  ['Plataformas de fuerza', '', 'Otros', 'Peso corporal', '7skR1UEaL7A', ["Canal de YouTube", "Sesión"]],
  ['Video del canal del 05-11-2026', '', 'Otros', 'Peso corporal', 'kwStVg66WZc', ["Canal de YouTube", "Sin título"]],
  ['Peso muerto: técnica', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'EbbKjKKtKaU', ["Canal de YouTube", "Educativo"]],
  ['Mito o verdad: abdominales y grasa abdominal', '', 'Otros', 'Peso corporal', '5xdw3og_fu4', ["Canal de YouTube", "Educativo"]],
  ['Drills de velocidad en hockey', '', 'Carrera y cambios de dirección', 'Conos', 'V8AfjJzjioA', ["Canal de YouTube", "Sesión"]],
  ['Sesión de fuerza máxima de tren superior', 'Empuje de miembros superiores', 'Empuje horizontal', 'Barra y discos', '5L2ezYzXdpE', ["Canal de YouTube", "Sesión"]],
  ['Full body mujeres', '', 'Otros', 'Mancuernas', 'DL3PK9rlGbg', ["Canal de YouTube", "Sesión"]],
  ['Video del canal del 21-10-2026', '', 'Otros', 'Peso corporal', 'xVF2R8ullyQ', ["Canal de YouTube", "Sin título"]],
  ['Micro sesiones de aceleración y velocidad', '', 'Carrera y cambios de dirección', 'Conos', 'H6I-2LETvSk', ["Canal de YouTube", "Sesión"]],
  ['Sesión de potencia hockey sub 19', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'fNo203DxnFU', ["Canal de YouTube", "Sesión"]],
  ['Sesión de entrenamiento de vóley', '', 'Otros', 'Peso corporal', '9q4Z_QKcj9Y', ["Canal de YouTube", "Sesión"]],
  ['Glúteos de acero', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'uvG_N5iMYKc', ["Canal de YouTube", "Sesión"]],
  ['Caminata valija', 'Zona media', 'Acarreos', 'Kettlebell', 'p2U8e_gf12Q', ["Canal de YouTube"]],
  ['Plancha frontal dinámica con toques', 'Zona media', 'Zona media: anti-extensión', 'Peso corporal', 'aZxVKa5NQVY', ["Canal de YouTube"]],
  ['Sentadilla búlgara en déficit con barra', 'Rodilla dominante un pie', 'Unilateral', 'Barra y discos', 'k7-1Ql47pys', ["Canal de YouTube"]],
  ['Sentadilla en déficit con kettlebell', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Kettlebell', '6JTb3OhpvJc', ["Canal de YouTube"]],
  ['Patada lateral en polea', 'Cadera dominante un pie', 'Unilateral', 'Máquina de poleas', 'tKWxa0knmWQ', ["Canal de YouTube"]],
  ['Sesión de sprint', '', 'Carrera y cambios de dirección', 'Conos', 'B4IlU_LT1JA', ["Canal de YouTube", "Sesión"]],
  ['Rutina de fuerza máxima', '', 'Otros', 'Barra y discos', 'Mfuvt1fGdG4', ["Canal de YouTube", "Sesión"]],
  ['Entrenamiento personalizado para futbolistas', '', 'Otros', 'Peso corporal', 'XIJon9YHTWo', ["Canal de YouTube", "Sesión"]],
  ['Video del canal del 22-07-2026', '', 'Otros', 'Peso corporal', 'gFL3NLIFwSE', ["Canal de YouTube", "Sin título"]],
  ['Rotación torácica en posición de peso muerto', 'Movilidad de tórax', 'Movilidad articular', 'Peso corporal', 'x1wb-13BOzk', ["Canal de YouTube"]],
  ['Video del canal: fuerza y estética', '', 'Otros', 'Peso corporal', '9_j9v8QGyIA', ["Canal de YouTube", "Sin título"]],
  ['Entrenamiento para deportistas de hockey', '', 'Otros', 'Peso corporal', 'y79jnhI8Vfs', ["Canal de YouTube", "Sesión"]],
  ['Rock back: movilidad de cadera', 'Movilidad de cadera', 'Movilidad articular', 'Peso corporal', 'ieNoq15svZg', ["Canal de YouTube"]],
  ['Rock back a una pierna', 'Movilidad de cadera', 'Movilidad articular', 'Peso corporal', '_F47LYhmZQA', ["Canal de YouTube"]],
  ['Entrenamiento a basquetbolista profesional', '', 'Otros', 'Peso corporal', 'kpCmOSwTKj8', ["Canal de YouTube", "Sesión"]],
  ['Arranque de potencia colgado', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'CzMzGVM__Y0', ["Canal de YouTube"]],
  ['Drill de pared lateral con cambio', '', 'Carrera y cambios de dirección', 'Peso corporal', 'xiiS7vLbI9w', ["Canal de YouTube"]],
  ['Triple amenaza a un pie con fitball', 'Cadera dominante un pie', 'Unilateral', 'Fitball', 'rNvgu2p6toA', ["Canal de YouTube"]],
  ['Movilidad de tobillo con cajón', 'Movilidad de tobillo', 'Movilidad articular', 'Cajón de salto', 'o6VuDZ7n3F8', ["Canal de YouTube"]],
  ['Drill de pared con 2 cambios', '', 'Carrera y cambios de dirección', 'Peso corporal', 'p6gGunu43OQ', ["Canal de YouTube"]],
  ['Físico-técnico de arqueras', '', 'Otros', 'Peso corporal', '4ohc3w5LGSg', ["Canal de YouTube", "Sesión"]],
  ['Puente de glúteos con marcha', 'Cadera dominante dos pies', 'Dominante de cadera', 'Peso corporal', 'wKEOAtu8wsw', ["Canal de YouTube"]],
  ['Drill de carrera en pared isométrico', '', 'Carrera y cambios de dirección', 'Peso corporal', '6lOyUiOfHgI', ["Canal de YouTube"]],
  ['Sentadilla isométrica en pared', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Peso corporal', '5WKy5asla7o', ["Canal de YouTube"]],
  ['Finalizador de cuádriceps y glúteos', 'Rodilla dominante un pie', 'Unilateral', 'Peso corporal', 'RZyERRZgPOo', ["Canal de YouTube", "Revisar nombre"]],
  ['Sentadilla skater', 'Rodilla dominante un pie', 'Unilateral', 'Peso corporal', 'Pkbn4rmhO-c', ["Canal de YouTube"]],
  ['Sentadilla con trap bar', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Trap bar', 'kZIYbSekuMs', ["Canal de YouTube"]],
  ['Saltos para potenciar el sprint', 'Balísticos', 'Pliometría y saltos', 'Peso corporal', 'DEFd6Fx7d_M', ["Canal de YouTube", "Revisar nombre"]],
  ['Potencia para la aceleración', 'Balísticos', 'Pliometría y saltos', 'Peso corporal', 'BKLfFlQ0Mmw', ["Canal de YouTube", "Revisar nombre"]],
  ['Ejercicio para posteriores', 'Cadera dominante dos pies', 'Dominante de cadera', 'Peso corporal', 'VnN50SV81m4', ["Canal de YouTube", "Revisar nombre"]],
  ['Finalizador de abdominales', 'Zona media', 'Zona media: flexión', 'Peso corporal', 'ZYdkhWRKyTc', ["Canal de YouTube", "Revisar nombre"]],
  ['Circuito de abdominales', 'Zona media', 'Zona media: flexión', 'Peso corporal', 'tVz89Uu_qbI', ["Canal de YouTube", "Revisar nombre"]],
  ['Tríceps en polea', 'Empuje de miembros superiores', 'Otros', 'Máquina de poleas', 'E5lFUPkkFi0', ["Canal de YouTube"]],
  ['Cuádriceps sin cargar el tendón rotuliano', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Peso corporal', 'oQ7p3sBUS6k', ["Canal de YouTube", "Revisar nombre"]],
  ['Fortalecimiento de isquiotibiales', 'Cadera dominante dos pies', 'Dominante de cadera', 'Peso corporal', 'X9ANwyddzss', ["Canal de YouTube", "Revisar nombre"]],
  ['Hipertrofia de dorsales', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'J2i1QNOi37Y', ["Canal de YouTube", "Revisar nombre"]],
  ['Ejercicio de bíceps', 'Tracción de miembros superiores', 'Otros', 'Mancuernas', '75MOhH142uM', ["Canal de YouTube", "Revisar nombre"]],
  ['Press Larsen', 'Empuje de miembros superiores', 'Empuje horizontal', 'Barra y discos', 'gEAxJgHcUA0', ["Canal de YouTube"]],
  ['Remo en máquina horizontal', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'Ua4s2TfIzQg', ["Canal de YouTube"]],
  ['Face pull en polea', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'oyDweHgki58', ["Canal de YouTube"]],
  ['Estocada atrás con déficit', 'Rodilla dominante un pie', 'Unilateral', 'Peso corporal', 'J9fGNjYD6CE', ["Canal de YouTube"]],
  ['Plancha Copenhague con apoyo en el tobillo', 'Zona media', 'Zona media: anti-flexión lateral', 'Banco plano', 'EMBGF9sGtZU', ["Canal de YouTube"]],
  ['Plancha Copenhague fácil', 'Zona media', 'Zona media: anti-flexión lateral', 'Banco plano', 'sVUy_4IvXLA', ["Canal de YouTube"]],
  ['Peso muerto Zercher', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', '5RRFsygKtoY', ["Canal de YouTube"]],
  ['Plancha en fitball serrucho', 'Zona media', 'Zona media: anti-extensión', 'Fitball', 'LQrKY7iVXUI', ["Canal de YouTube"]],
  ['Sentadilla landmine', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Barra y discos', 'idy2VcinhYU', ["Canal de YouTube"]],
  ['Dominadas neutras', 'Tracción de miembros superiores', 'Tracción vertical', 'Barra de dominadas', 'UwTPfctVbDQ', ["Canal de YouTube"]],
  ['Peso muerto con punto fijo en muslos', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'iT_pa40erAo', ["Canal de YouTube"]],
  ['Caminata lateral con bandas', 'Cadera dominante un pie', 'Unilateral', 'Bandas', 'iI9inqJbVAk', ["Canal de YouTube"]],
  ['Saltos con barra desde media sentadilla', 'Balísticos', 'Potencia y olímpicos', 'Barra y discos', 'S7Xhalx_rys', ["Canal de YouTube"]],
  ['Aperturas con mancuernas', 'Empuje de miembros superiores', 'Empuje horizontal', 'Mancuernas', 'VDZY9qZbd7c', ["Canal de YouTube"]],
  ['Sentadilla pistola', 'Rodilla dominante un pie', 'Unilateral', 'Peso corporal', 'xjEL0IsvJmk', ["Canal de YouTube"]],
  ['Patada de tríceps en polea', 'Empuje de miembros superiores', 'Otros', 'Máquina de poleas', 'SyrsIaEW8sM', ["Canal de YouTube"]],
  ['Dragon flag a un pie', 'Zona media', 'Zona media: anti-extensión', 'Banco plano', 'Ol5Vcz0ZUN4', ["Canal de YouTube"]],
  ['Peso muerto asimétrico con mancuernas', 'Cadera dominante dos pies', 'Dominante de cadera', 'Mancuernas', 'OKm2H6Q0nHg', ["Canal de YouTube"]],
  ['Estocadas con rotación torácica', 'Movilidad general', 'Movilidad articular', 'Peso corporal', '1Jeew8IKeYA', ["Canal de YouTube"]],
  ['Remo inclinado alternado con mancuernas', 'Tracción de miembros superiores', 'Tracción horizontal', 'Mancuernas', 'a7ui9TPk1ig', ["Canal de YouTube"]],
  ['Peso muerto Zercher (video 2)', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'FRSAHUipNeY', ["Canal de YouTube"]],
  ['Jerk', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'U3w7cu6Yzr8', ["Canal de YouTube"]],
  ['Press a un brazo con mancuerna', 'Empuje de miembros superiores', 'Empuje vertical', 'Mancuernas', 'X_VSKkn6ByQ', ["Canal de YouTube"]],
  ['Peso muerto rumano 1 y 1/2', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'rUUYzpA2T0o', ["Canal de YouTube"]],
  ['Sentadilla frontal 1 y 1/2', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Barra y discos', 'svUz9AOwI8I', ["Canal de YouTube"]],
  ['Step down cruzado atrás', 'Rodilla dominante un pie', 'Unilateral', 'Cajón de salto', 'aYoLMY3frgE', ["Canal de YouTube"]],
  ['Press plano con mancuernas', 'Empuje de miembros superiores', 'Empuje horizontal', 'Mancuernas', 'xvFBbQP1LTs', ["Canal de YouTube"]],
  ['Mountain climber', 'Zona media', 'Zona media: anti-extensión', 'Peso corporal', '9x2KWFyR2QY', ["Canal de YouTube"]],
  ['Good morning', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'xH3O2HnivMA', ["Canal de YouTube"]],
  ['Segundo tiempo francés en landmine', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'nkpXAxjysaU', ["Canal de YouTube"]],
  ['Peso muerto a una pierna con apoyo en la pared', 'Cadera dominante un pie', 'Unilateral', 'Peso corporal', 'qchQ5u6Xqe8', ["Canal de YouTube"]],
  ['Press arrodillado con mancuerna', 'Empuje de miembros superiores', 'Empuje vertical', 'Mancuernas', 'w__updCsk6E', ["Canal de YouTube"]],
  ['Remo en banco hyper', 'Tracción de miembros superiores', 'Tracción horizontal', 'Mancuernas', 'AqVSUIXUedg', ["Canal de YouTube"]],
  ['Hang power clean', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'WTL_0D8xOBg', ["Canal de YouTube"]],
  ['High power clean', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'Cr_TmkSsYFw', ["Canal de YouTube"]],
  ['Pasaje de cargada', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'g3ubR6I7AJA', ["Canal de YouTube"]],
  ['Hang power snatch', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'ouiItHSKym4', ["Canal de YouTube"]],
  ['High power snatch', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'EW22SCaig8c', ["Canal de YouTube"]],
  ['Snatch balance', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', '9cL7VFNtCiA', ["Canal de YouTube"]],
  ['Sentadilla overhead', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Barra y discos', 'ukAf-ZrwULs', ["Canal de YouTube"]],
  ['Peso muerto 210 kg (Lali)', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'jP4fVHNs93Y', ["Canal de YouTube", "Sesión"]],
  ['Seal row', 'Tracción de miembros superiores', 'Tracción horizontal', 'Barra y discos', 'vP6LqoYuiH4', ["Canal de YouTube"]],
  ['Hiperextensión lumbar', 'Cadera dominante dos pies', 'Dominante de cadera', 'Peso corporal', '9vBBUifSW0s', ["Canal de YouTube"]]
];
// Videos del canal filmados el 27-12-2026 (videos comunes, no Shorts). Agrupación y equipamiento pueden ser una lista.
const CANAL_VIDEOS = [
  ['Press plano barra', 'Empuje de miembros superiores', 'Empuje horizontal', ['Barra y discos', 'Banco plano'], '0BJBHEGpdI8'],
  ['Press inclinado barra', 'Empuje de miembros superiores', 'Empuje horizontal', ['Barra y discos', 'Banco plano'], 'fYMuyFhv57Q'],
  ['Press inclinado con mancuerna', 'Empuje de miembros superiores', 'Empuje horizontal', ['Mancuernas', 'Banco plano'], '8akhxAJ7PDU'],
  ['Press inclinado a un brazo', 'Empuje de miembros superiores', 'Empuje horizontal', ['Mancuernas', 'Banco plano'], 'QyQaB6Yf9gQ'],
  ['Press plano con 2 mancuernas', 'Empuje de miembros superiores', 'Empuje horizontal', ['Mancuernas', 'Banco plano'], 'S127Tk6F254'],
  ['Press plano mancuerna un brazo', 'Empuje de miembros superiores', 'Empuje horizontal', ['Mancuernas', 'Banco plano'], 'Me_AlplMM9I'],
  ['Aperturas con mancuerna', ['Empuje de miembros superiores', 'Auxiliares de miembros superiores'], 'Empuje horizontal', ['Mancuernas', 'Banco plano'], 'u3cZYEJTsG0'],
  ['Press militar', 'Empuje de miembros superiores', 'Empuje vertical', 'Barra y discos', 't9Vc2-cYMCs'],
  ['Flexiones de brazos', 'Empuje de miembros superiores', 'Empuje horizontal', 'Peso corporal', 'GjKVg0QzOys'],
  ['Flexiones de brazos, rodillas', 'Empuje de miembros superiores', 'Empuje horizontal', 'Peso corporal', 'a7LVhkZJGv0'],
  ['Flexiones de brazos con aplauso', ['Balísticos', 'Empuje de miembros superiores'], 'Empuje horizontal', 'Peso corporal', 'wWZX8PAzLco'],
  ['Flexiones de brazos con banda, resistido', 'Empuje de miembros superiores', 'Empuje horizontal', ['Peso corporal', 'Bandas'], 'zBVKMsE_z1k'],
  ['Empuje de fuerza con barra', 'Potencia', 'Potencia y olímpicos', 'Barra y discos', 'GDODY7EcpOI'],
  ['Empuje de fuerza con 2 mancuernas', 'Potencia', 'Potencia y olímpicos', 'Mancuernas', '0CtSc33Jmak'],
  ['Empuje de fuerza un brazo con una mancuerna', 'Potencia', 'Potencia y olímpicos', 'Mancuernas', 'lPxfmf1sQHY'],
  ['Vuelos laterales', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'AR03JCVaivY'],
  ['Vuelo lateral a un brazo', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'G6ILfeuOfGM'],
  ['Vuelo lateral inclinado', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'BSAPtHUO9wQ'],
  ['Vuelo lateral isométrico', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'gKzTuYxFHEM'],
  ['Vuelos frontales', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'PXJhMmFH-_8'],
  ['Vuelo frontal alterno', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'j9O-IpJhP6g'],
  ['Vuelo frontal isométrico', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', '5iQagZJn4g0'],
  ['Vuelo frontal a lateral', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'BPHNOBSOdZo'],
  ['Vuelo lateral a frontal', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'UomyPkm4HvU'],
  ['Vuelo frontal a un brazo', 'Auxiliares de miembros superiores', 'Otros', 'Mancuernas', 'D9-PPJVjNuA'],
  ['Dorsalera al pecho, toma prona', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'iP-zFDIurJE'],
  ['Dorsalera al pecho, toma cerrada', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'CPIn3LRZj14'],
  ['Dorsalera supina', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'mtfxpqqpf30'],
  ['Dorsalera, toma neutra', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'NwVFzZDuxcc'],
  ['Dorsalera a un brazo', 'Tracción de miembros superiores', 'Tracción vertical', 'Máquina de poleas', 'R6KKtAH_elA'],
  ['Dominadas prona', 'Tracción de miembros superiores', 'Tracción vertical', 'Barra de dominadas', 'BARnF4sK2sQ'],
  ['Dominada supina', 'Tracción de miembros superiores', 'Tracción vertical', 'Barra de dominadas', 'V-iw8gwJgxY'],
  ['Dominada comando', 'Tracción de miembros superiores', 'Tracción vertical', 'Barra de dominadas', 'gQ0TEbRihCw'],
  ['Dominada horizontal, toma prona', 'Tracción de miembros superiores', 'Tracción horizontal', ['Peso corporal', 'Barra y discos'], 'AxOH2qhmYC0'],
  ['Dominada horizontal, toma supina', 'Tracción de miembros superiores', 'Tracción horizontal', ['Peso corporal', 'Barra y discos'], 'QJfwdBJb3bc'],
  ['Remo en máquina, toma abierta', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'Wbq1coSLgqs'],
  ['Remo máquina, toma supina', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'XNTGETyRhI4'],
  ['Remo máquina, toma neutra', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'AW0RrhsW0II'],
  ['Remo máquina a un brazo', 'Tracción de miembros superiores', 'Tracción horizontal', 'Máquina de poleas', 'IZifrfX4-fs'],
  ['Remo TRX horizontal', 'Tracción de miembros superiores', 'Tracción horizontal', 'Banda de suspensión', 'Agcc3Iwo1VI'],
  ['Remo TRX un brazo', 'Tracción de miembros superiores', 'Tracción horizontal', 'Banda de suspensión', 'pBnbKXoYiXU'],
  ['Remo parado un brazo', 'Tracción de miembros superiores', 'Tracción horizontal', 'Mancuernas', 'OWav-SHOPdw'],
  ['Remo serrucho', 'Tracción de miembros superiores', 'Tracción horizontal', ['Mancuernas', 'Banco plano'], 'agw90ziotgw'],
  ['Remo parado con barra, toma prona', 'Tracción de miembros superiores', 'Tracción horizontal', 'Barra y discos', 'T3mvsMfbdU8'],
  ['Remo parado supino', 'Tracción de miembros superiores', 'Tracción horizontal', 'Barra y discos', 'M3goU-EOvDc'],
  ['Sentadilla con barra atrás', 'Rodilla dominante dos pies', 'Dominante de rodilla', ['Barra y discos', 'Rack de sentadillas'], '50HOqp5LBIY'],
  ['Peso muerto rumano', 'Cadera dominante dos pies', 'Dominante de cadera', 'Barra y discos', 'SRcjLxAEWSs'],
  ['Estocadas alternas', 'Rodilla dominante un pie', 'Unilateral', 'Mancuernas', 'bM2pMXMSmUU'],
  ['Subida al banco, mancuernas', 'Rodilla dominante un pie', 'Unilateral', ['Mancuernas', 'Cajón de salto'], 'shhZn6UbByU'],
  ['Subida al banco, una mancuerna', 'Rodilla dominante un pie', 'Unilateral', ['Mancuernas', 'Cajón de salto'], 'vR7nctLu-rM'],
  ['Step down atrás', 'Rodilla dominante un pie', 'Unilateral', 'Cajón de salto', 'EvuKsrHuCtk'],
  ['Step down lateral', 'Rodilla dominante un pie', 'Unilateral', 'Cajón de salto', 'yPPNbf4lMsw'],
  ['Gemelos barra', 'Auxiliares de miembros inferiores', 'Otros', 'Barra y discos', 'lku1XRfPcVA'],
  ['Cuadricera a 2 pies', 'Auxiliares de miembros inferiores', 'Dominante de rodilla', 'Máquina', 'KPbYPbEzPGA'],
  ['Cuadricera a 1 pie', 'Auxiliares de miembros inferiores', 'Unilateral', 'Máquina', '4xnu3yOfVKs'],
  ['Cuadricera a 2 pies, bajo a 1', 'Auxiliares de miembros inferiores', 'Dominante de rodilla', 'Máquina', 'W9ieQQ1LN7M'],
  ['Cuadricera 2 pies isométrica', 'Auxiliares de miembros inferiores', 'Dominante de rodilla', 'Máquina', '7pPMjfLv2w8'],
  ['Cuadricera 1 pie isométrico', 'Auxiliares de miembros inferiores', 'Unilateral', 'Máquina', 'sRo8eX5qgYY'],
  ['Gato bueno, gato malo', 'Movilidad general', 'Movilidad articular', 'Peso corporal', 'vmc4lOdG4MA'],
  ['Rotación tórax cuadrupedia', 'Movilidad de tórax', 'Movilidad articular', 'Peso corporal', 'EvB743BQcR0'],
  ['Extensión de tórax con rolo', 'Movilidad de tórax', 'Movilidad articular', 'Rodillo', 'MClQoQudpYM'],
  ['Extensión de tórax, rolo, un brazo', 'Movilidad de tórax', 'Movilidad articular', 'Rodillo', 'YZ3B_sZcvu4'],
  ['Rotación de tórax, rolo', 'Movilidad de tórax', 'Movilidad articular', 'Rodillo', 'iq26U3WUX_Q'],
  ['Cadera 90-90', 'Movilidad de cadera', 'Movilidad articular', 'Peso corporal', 'tJuYGDSwIlI'],
  ['Cadera 90-90 más inclinación', 'Movilidad de cadera', 'Movilidad articular', 'Peso corporal', 'IWgzduVMzbM'],
  ['Rotación interna a una pierna', 'Movilidad de cadera', 'Movilidad articular', 'Peso corporal', 'fdEoVOpY4ds'],
  ['Extensión de isquios AKE', 'Flexibilidad', 'Elongación', 'Peso corporal', 'TM4RWouCEAw'],
  ['Bretzel solo pies', 'Movilidad general', 'Movilidad articular', 'Peso corporal', 'WRuvTnavj24'],
  ['Bretzel tórax', 'Movilidad de tórax', 'Movilidad articular', 'Peso corporal', 'a79eCHbwb7U'],
  ['Escorpión', 'Movilidad general', 'Movilidad articular', 'Peso corporal', 'R49xG2sEen8']
];
// Ejercicios que ya estaban en la base y tienen su Short en el canal: se les suma el video.
const VIDEO_BASE = { 'Press Pallof': 'cTOvN-oV9zQ', 'Movilidad torácica en cuadrupedia': 'aFzGUvASSyg', 'Rueda abdominal': 'Uyg2xzq6RuA', 'Drop jump': 'TrtGSrIL7AQ', 'Salto horizontal a un pie': 'sb6dmTe8W0s', 'Dominadas': 'OXycGe8FoHM', 'Sentadilla con barra': 'BY1QHFX3AVY', 'Caminata del granjero': 'o_iAW-J0Rv8' };
// Auxiliares: se suman como segunda agrupación, sin sacarles la que ya tenían.
const AUXILIARES = {
  'Tríceps en polea': 'Auxiliares de miembros superiores', 'Patada de tríceps en polea': 'Auxiliares de miembros superiores',
  'Ejercicio de bíceps': 'Auxiliares de miembros superiores', 'Face pull en polea': 'Auxiliares de miembros superiores',
  'Aperturas con mancuernas': 'Auxiliares de miembros superiores',
  'Patada lateral en polea': 'Auxiliares de miembros inferiores', 'Caminata lateral con bandas': 'Auxiliares de miembros inferiores',
  'Fortalecimiento de isquiotibiales': 'Auxiliares de miembros inferiores', 'Cuádriceps sin cargar el tendón rotuliano': 'Auxiliares de miembros inferiores',
  'Finalizador de cuádriceps y glúteos': 'Auxiliares de miembros inferiores', 'Puente de glúteos con marcha': 'Auxiliares de miembros inferiores'
};
const SHORT = id => 'https://www.youtube.com/shorts/' + id;

// Ejercicios base: vienen con la app (todos con su video del canal), se usan directo (desde el 19-12-2026 ya no hay "Míos" en la lista).
// Desde el 19-12-2026 la base tiene solo los ejercicios con video del canal de YouTube.
const BASE = [
  ['Sentadilla con barra', 'Rodilla dominante dos pies', 'Dominante de rodilla', 'Barra y discos'],
  ['Dominadas', 'Tracción de miembros superiores', 'Tracción vertical', 'Barra de dominadas'],
  ['Rueda abdominal', 'Zona media', 'Zona media: anti-extensión', 'Rodillo'],
  ['Press Pallof', 'Zona media', 'Zona media: anti-rotación', 'Bandas'],
  ['Caminata del granjero', 'Zona media', 'Acarreos', 'Kettlebell'],
  ['Drop jump', 'Balísticos', 'Pliometría y saltos', 'Cajón de salto'],
  ['Salto horizontal a un pie', 'Balísticos', 'Pliometría y saltos', 'Peso corporal'],
  ['Movilidad torácica en cuadrupedia', 'Movilidad de tórax', 'Movilidad articular', 'Peso corporal'],
  ...CANAL,
  ...CANAL_VIDEOS.map(([n, c, t, eq, v]) => [n, c, t, eq, 'https://www.youtube.com/watch?v=' + v, ['Canal de YouTube']])
].map(([nombre, cat, tipo, eq, video, tags]) => {
  const v = video || VIDEO_BASE[nombre];
  return { id: 'base-' + slug(nombre), base: true, nombre, categorias: [cat, AUXILIARES[nombre]].flat().filter(Boolean), tipo, equipos: [eq].flat(),
    tags: tags || (v ? ['Canal de YouTube'] : []), video: !v ? '' : v.startsWith('http') ? v : SHORT(v), visible: true };
});

// Catálogo de hábitos para armar combos.
const CATALOGO_HABITOS = {
  'Hidratación': [['Tomar agua', 2, 'litros'], ['Evitar gaseosas y jugos', '', '']],
  'Alimentación': [['Proteína en cada comida', '', ''], ['Comer verduras', 2, 'porciones'], ['Comer fruta', 2, 'porciones'], ['Cocinar en casa', '', '']],
  'Descanso': [['Dormir', 8, 'horas'], ['Sin pantallas antes de dormir', 30, 'minutos'], ['Acostarse a la misma hora', '', '']],
  'Movimiento': [['Caminar', 8000, 'pasos'], ['Movilidad', 10, 'minutos'], ['Usar escaleras', '', '']],
  'Bienestar': [['Respiración consciente', 5, 'minutos'], ['Leer', 15, 'minutos'], ['Anotar cómo me siento', '', '']]
};

// Preguntas listas para usar en un cuestionario.
const PREGUNTAS_BASE = {
  sueno: ['¿Cómo dormiste anoche?', 'escala5'], dolor: ['¿Cómo está tu cuerpo de dolor muscular? (5 = nada)', 'escala5'],
  cansancio: ['¿Qué tan descansado/a te sentís?', 'escala5'], estres: ['¿Qué tan tranquilo/a estás hoy?', 'escala5'],
  energia: ['¿Cómo está tu energía?', 'escala5'], zona: ['¿Te duele alguna zona? ¿Cuál?', 'texto'],
  intensidad: ['Si te duele, ¿cuánto? (0 a 10)', 'escala10'], horas: ['¿Cuántas horas dormiste?', 'numero'],
  peso: ['¿Cuánto pesaste hoy? (kg)', 'numero'], disponible: ['¿Podés entrenar hoy?', 'sino']
};
const TIPOS_PREG = { escala5: 'Escala del 1 al 5', escala10: 'Escala del 0 al 10', sino: 'Sí o no', numero: 'Número', texto: 'Texto libre' };

/* ---------- Utilidades ---------- */
function slug(t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
const limpio = o => JSON.parse(JSON.stringify(o));
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const tagsTxt = t => (t || []).join(', ');
const leerTags = v => [...new Set(v.split(',').map(x => x.trim()).filter(Boolean))];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const lunesDe = iso => { const d = parseISO(iso); return addDays(iso, -((d.getDay() + 6) % 7)); };
function ytId(url) { const m = String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : ''; }
export function thumb(e) {
  const id = ytId(e.video);
  return id ? `<img class="thumb" src="https://img.youtube.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy">`
    : `<span class="thumb ph" aria-hidden="true">${C.esc((e.nombre || '?')[0].toUpperCase())}</span>`;
}
// Reproductor de YouTube dentro de la app; si no es de YouTube, un botón para abrirlo.
// Se usa youtube.com (no el modo sin cookies) y nunca autoplay: así las reproducciones que
// arranca la persona pueden contar como vistas en el canal.
export function videoHtml(url, titulo) {
  const id = ytId(url);
  if (!id) return url ? `<a class="btn small" href="${C.esc(url)}" target="_blank" rel="noopener">▶ Abrir video</a>` : '';
  return `<div class="video"><iframe src="https://www.youtube.com/embed/${id}?rel=0&playsinline=1" title="${C.esc(titulo || 'Video del ejercicio')}" loading="lazy"
    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <a class="sub" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Si no se ve, abrilo en YouTube</a>`;
}
const videoDesplegable = e => e.video ? `<details class="vid"><summary>▶ Ver video</summary>${videoHtml(e.video, e.nombre)}</details>` : '';

// Ejercicios compartidos: los míos se comparten con los entrenadores con los que comparto alumnos.
async function compas() { try { return await C.companeros(); } catch (e) { return []; } }
async function compartirEjercicios(items) {
  const yo = C.getUser(), lista = await compas(), uids = lista.map(k => k.uid);
  await Promise.all(items.filter(e => !e.entrenador || e.entrenador === yo.uid).map(async e => {
    const faltan = uids.filter(u => !(e.entrenadores || []).includes(u));
    if (!faltan.length && e.autor && (e.entrenadores || []).includes(yo.uid)) return;
    e.entrenadores = [...new Set([yo.uid, ...(e.entrenadores || []), ...uids])];
    e.autor = e.autor || yo.name;
    try { await C.store.saveLib('ejercicios', limpio(e)); } catch (er) { /* se reintenta la próxima vez */ }
  }));
  return lista;
}

const back = (href, txt) => `<a class="back" href="${href}">‹ ${C.esc(txt)}</a>`;
const vacio = (href, txt) => `${back(href, 'Biblioteca')}<div class="empty"><p>${C.esc(txt)}</p></div>`;
function confirmar(btn, texto, fn) {
  if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = texto; return; }
  C.busy(btn, fn);
}
function chips(name, opciones, elegidos = []) {
  return `<div class="chips">${opciones.map((o, i) => `<label class="chip"><input type="checkbox" name="${name}" id="${name}-${i}" value="${C.esc(o)}" ${elegidos.includes(o) ? 'checked' : ''}><span>${C.esc(o)}</span></label>`).join('')}</div>`;
}
const leerChips = (f, name) => [...f.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);
async function sumarUso(col, x) {
  try {
    const n = { ...x, usos: (x.usos || 0) + 1 };
    col === 'rutinas' ? await C.store.saveRutina(n) : await C.store.saveLib(col, n);
  } catch (e) { /* contar usos no es imprescindible */ }
}
const carpetasDe = items => [...new Set(items.map(x => x.carpeta).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

/* ---------- Resumen de rutinas y bloques ---------- */
// Repeticiones: unos 4 segundos cada una. "30 s" o "1 min" se toman como tiempo. "Por lado" cuenta doble.
function trabajo(txt) {
  txt = String(txt || ''); const n = parseFloat(txt.replace(',', '.'));
  if (n && /min/i.test(txt)) return { seg: n * 60, reps: 0 };
  if (n && /\d\s*(s|seg|")/i.test(txt)) return { seg: n, reps: 0 };
  if (n) return { seg: n * 4, reps: n };
  return { seg: 30, reps: 0 };
}
// Series: un número, o un texto como "EMOM 2'x6" (se toma el número después de la x).
const nSeries = v => { const n = Number(v); if (n) return n; const m = String(v || '').match(/x\s*(\d+)/i); return m ? Number(m[1]) : 0; };
export function resumenRutina(r) {
  let series = 0, reps = 0, seg = 0, ejercicios = 0; const rpes = [];
  for (const b of r.bloques || []) for (const e of b.ejercicios || []) {
    const filas = e.filas?.length ? e.filas : Array.from({ length: nSeries(e.series) }, () => ({ reps: e.reps }));
    const lados = e.porLado ? 2 : 1;
    for (const f of filas) { const t = trabajo(f.reps); seg += t.seg * lados + (Number(e.descanso) || 0); reps += t.reps * lados; }
    ejercicios++; series += filas.length;
    if (Number(e.rpe)) rpes.push(Number(e.rpe));
  }
  return { series, reps: Math.round(reps), minutos: Math.round(seg / 60), ejercicios, bloques: (r.bloques || []).length,
    rpe: rpes.length ? Math.round(rpes.reduce((a, b) => a + b, 0) / rpes.length * 10) / 10 : null };
}
export const prescripcion = e => {
  const base = e.filas?.length ? e.filas.map(f => f.reps + (f.carga ? ` (${f.carga})` : '')).join(' / ') : (e.series === '' || isNaN(Number(e.series))) ? [e.series, e.reps].filter(x => x !== '' && x != null).join(' · ') : `${e.series}×${e.reps}`;
  const extra = [e.filas?.length ? '' : e.carga, e.pct && `${e.pct}%`, e.rpe && `RPE ${e.rpe}`, e.rir && `RIR ${e.rir}`,
    e.tempo && `tempo ${e.tempo}`, e.porLado && 'por lado', e.descanso && `pausa ${e.descanso}s`].filter(Boolean);
  return [base, ...extra].join(' · ');
};

/* ---------- Pestañas de la biblioteca ---------- */
const TABS = [
  ['ejercicios', 'Ejercicios'], ['plantillas', 'Plantillas'], ['bloques', 'Bloques'], ['rutinas', 'Rutinas'],
  ['programas', 'Programas'], ['cuestionarios', 'Cuestionarios'], ['habitos', 'Hábitos']
];
let libTab = 'rutinas', ejFuente = 'base', ejCat = '', ejTipo = '', ejEquipo = '', ejQ = '', ejPag = 0, ejDatos = null, carpetaSel = {};
// Elegir varios ejercicios para eliminarlos (Míos) o quitarlos de la base de este entrenador.
let ejElegir = false, verQuitados = false, baseOculta = new Set();
// Cambiar nombres: modo de la lista con un casillero de texto por ejercicio.
let ejNombres = false;
const nombresNuevos = new Map();
const ejElegidos = new Set();
// Lo que se quita de la base se comparte con los entrenadores con quienes se comparte algún alumno.
async function cargarBaseOculta() {
  try {
    const { ids, viejos } = await C.store.getBaseOculta();
    baseOculta = new Set(ids);
    // Los quitados antes solo para uno pasan a ser para los dos.
    if (viejos.length) { const lista = await compas(); C.store.ocultarBase(viejos, lista.map(k => k.uid)).catch(e => console.warn(e)); }
  } catch (e) { baseOculta = new Set(); }
  await cargarBaseNombres();
}
// Nombres y tipos de la base cambiados por los entrenadores (compartidos como lo quitado).
BASE.forEach(b => { b.nombreOriginal = b.nombre; b.categoriasOriginal = b.categorias; });
async function cargarBaseNombres() {
  let m = {};
  try { m = await C.store.getBaseCambios(); } catch (e) { console.warn(e); }
  BASE.forEach(b => { const c = m[b.id] || {}; b.nombre = c.nombre || b.nombreOriginal; b.categorias = c.categorias?.length ? c.categorias : b.categoriasOriginal; });
}
// Ventana para cambiar el tipo (agrupaciones) de un ejercicio. "listo" se llama al cerrarla; recibe true si se guardó.
export function cambiarTipo(e, listo) {
  let guardado = false; const orig = e.categoriasOriginal || [], cambiado = e.base && e.categorias !== e.categoriasOriginal;
  const { h, cerrar } = abrirHoja(`<div class="hojatop"><h2 id="hs-t">${C.esc(e.nombre)}</h2><button type="button" class="btn small" data-csuelta>Cerrar</button></div>
    <form class="form" novalidate><fieldset class="share"><legend>Tipo de ejercicio (podés marcar más de uno)</legend>${chips('ct', AGRUPACIONES, gruposDe(e))}</fieldset>
      <p class="hint">Cambia también para los entrenadores con los que compartís alumnos.${orig.length && cambiado ? ` Venía como: ${C.esc(orig.join(', '))}.` : ''}</p>
      <p class="error" hidden>Elegí al menos un tipo.</p>
      <button class="btn primary block" type="submit">Guardar tipo</button></form>`, { ancha: true, alCerrar: () => listo?.(guardado) });
  const f = h.querySelector('form');
  f.onsubmit = ev => {
    ev.preventDefault();
    const cats = leerChips(f, 'ct'), err = h.querySelector('.error'); err.hidden = !!cats.length; if (!cats.length) return;
    C.busy(f.querySelector('[type=submit]'), async () => {
      if (e.base) {
        const igual = cats.length === orig.length && cats.every(c => orig.includes(c)), lista = await compas();
        await C.store.setBaseCambios([[e.id, { categorias: igual ? [] : cats }]], lista.map(k => k.uid));
        const b = BASE.find(x => x.id === e.id); b.categorias = igual ? b.categoriasOriginal : cats;
      } else await C.store.saveLib('ejercicios', limpio({ ...e, categorias: cats }));
      e.categorias = e.base ? BASE.find(x => x.id === e.id).categorias : cats;
      guardado = true; C.toast('Tipo cambiado'); cerrar();
    });
  };
}
async function cambiarBase(ids, ocultar) {
  if (ocultar) { const lista = await compas(); await C.store.ocultarBase(ids, lista.map(k => k.uid)); ids.forEach(id => baseOculta.add(id)); }
  else { await C.store.mostrarBase(ids); ids.forEach(id => baseOculta.delete(id)); }
}
const baseMia = () => BASE.filter(b => !baseOculta.has(b.id));
const POR_PAGINA = 25;

const listar = col => col === 'rutinas' ? C.store.listRutinas() : C.store.listLib(col);

// ruta: en la pestaña Rutinas, la carpeta abierta.
export async function viewBiblioteca(t, ruta = '') {
  if (t && TABS.some(([k]) => k === t)) libTab = t;
  C.setNav('biblioteca'); C.view.className = libTab === 'ejercicios' ? 'view wide' : 'view';
  const tabsHtml = `<div class="tabs" role="tablist">${TABS.map(([k, l]) => `<a role="tab" class="tab" href="#/biblioteca/${k}" aria-selected="${k === libTab}">${l}</a>`).join('')}</div>`;
  C.view.innerHTML = C.head('Biblioteca') + tabsHtml + `<p class="hint">Cargando…</p>`;
  const [items, datosCarp] = await Promise.all([listar(libTab), libTab === 'rutinas' ? Carp.cargarCarpetas() : null]);
  if (libTab === 'ejercicios') await cargarBaseOculta();
  const cuerpo = libTab === 'ejercicios' ? tabEjercicios(items, await compartirEjercicios(items)) : libTab === 'rutinas' ? Carp.carpetasHtml(items, datosCarp, ruta) : tabGenerica(libTab, items);
  C.view.innerHTML = C.head('Biblioteca') + C.demoNotice() + tabsHtml + cuerpo;
  const sel = C.view.querySelector('.tab[aria-selected="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  wireLista();
  if (libTab === 'rutinas') Carp.conectarCarpetas(items, datosCarp, ruta);
}
// La carpeta de un alumno (desde su ficha): si todavía no existe, se crea.
export async function viewCarpetaAlumno(id) {
  const a = await C.store.getAlumno(id); if (!a) return viewBiblioteca('rutinas');
  const { regs } = await Carp.cargarCarpetas(), ruta = Carp.carpetaDeAlumno(a, regs);
  await Carp.asegurarCarpeta(ruta, a.id); location.replace(Carp.hrefCarpeta(ruta));
}

function wireLista() {
  const q = C.$('#lib-q');
  if (q) q.oninput = () => {
    const t = q.value.trim().toLowerCase();
    C.view.querySelectorAll('#lib-list li').forEach(li => { li.hidden = !li.dataset.q.includes(t); });
  };
  C.view.querySelectorAll('[data-fuente]').forEach(b => b.onclick = () => { ejFuente = b.dataset.fuente; ejPag = 0; ejCat = ''; ejElegir = false; ejNombres = false; nombresNuevos.clear(); verQuitados = false; ejElegidos.clear(); viewBiblioteca(); });
  C.view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { ejCat = b.dataset.cat; ejPag = 0; viewBiblioteca(); });
  const eq = C.$('#ej-q'), res = C.$('#ej-res');
  if (eq) eq.oninput = () => { ejQ = eq.value; ejPag = 0; res.innerHTML = resultadosEj(); };
  if (res) res.onclick = ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.pag) { ejPag = Number(b.dataset.pag); res.innerHTML = resultadosEj(); C.$('#ej-res').scrollIntoView({ block: 'start' }); }
    if (b.dataset.vid) { const e = ejDatos.fuente.find(x => x.id === b.dataset.vid); if (e) verVideo(e); }
    if (b.dataset.tip) { const e = ejDatos.fuente.find(x => x.id === b.dataset.tip); if (e) cambiarTipo(e, async ok => { if (!ok) return; const sy = scrollY; await viewBiblioteca(); scrollTo(0, sy); }); }
  };
  wireElegir();
  wireNombres();
  C.view.querySelectorAll('[data-carpeta]').forEach(b => b.onclick = () => { carpetaSel[libTab] = b.dataset.carpeta; viewBiblioteca(); });
  const ft = C.$('#f-tipo'); if (ft) ft.onchange = () => { ejTipo = ft.value; ejPag = 0; viewBiblioteca(); };
  const fe = C.$('#f-equipo'); if (fe) fe.onchange = () => { ejEquipo = fe.value; ejPag = 0; viewBiblioteca(); };
}

// Ejercicios: tabla como planilla (en el celular, lista). Arriba, una fila con las agrupaciones.
function tabEjercicios(propios, companeros = []) {
  const fuente = ejFuente === 'base' ? (verQuitados ? BASE.filter(b => baseOculta.has(b.id)) : baseMia()) : propios;
  ejDatos = { fuente, nPropios: propios.length };
  const filtros = (ejTipo ? 1 : 0) + (ejEquipo ? 1 : 0);
  const cuenta = g => g === SIN_GRUPO ? fuente.filter(e => !gruposDe(e).length).length : fuente.filter(e => gruposDe(e).includes(g)).length;
  const grupos = [['', 'Todos', fuente.length], ...AGRUPACIONES.map(g => [g, g, cuenta(g)]), [SIN_GRUPO, SIN_GRUPO, cuenta(SIN_GRUPO)]].filter(([v, , n]) => !v || v === ejCat || n || AGRUPACIONES.includes(v));
  return `
    <div class="ejtop">
      <div class="field ejbuscar"><label for="ej-q" class="sr">Buscar</label><input id="ej-q" type="search" value="${C.esc(ejQ)}" placeholder="Buscar por nombre, tipo o etiqueta" autocomplete="off"></div>
    </div>
    <div class="agrup" role="group" aria-label="Agrupación">${grupos.map(([v, l, n]) => `<button type="button" data-cat="${C.esc(v)}" aria-pressed="${v === ejCat}">${v ? `<i style="background:${colorGrupo(v)}"></i>` : ''}${C.esc(l)} <b>${n}</b></button>`).join('')}</div>
    <details class="filtros" ${filtros ? 'open' : ''}><summary>Filtrar por tipo o equipamiento${filtros ? ` (${filtros})` : ''}</summary>
      <div class="grid2">
        <div class="field"><label for="f-tipo">Tipo</label><select id="f-tipo"><option value="">Todos</option>${TIPOS.map(t => `<option ${t === ejTipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label for="f-equipo">Equipamiento</label><select id="f-equipo"><option value="">Todos</option>${EQUIPOS.map(t => `<option ${t === ejEquipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      </div></details>
    ${ejFuente === 'mios' ? `<p class="hint">${companeros.length ? `Compartidos con ${C.esc(companeros.map(k => k.nombre).join(', '))}: ven y editan tus ejercicios, y vos los suyos.` : 'Tus ejercicios se comparten solos con los entrenadores con los que compartís algún alumno.'}</p>` : ''}
    ${barraElegir()}
    <div id="ej-res">${resultadosEj()}</div>`;
}
// Barra para elegir varios: en Míos se borran; en la base se quitan solo para este entrenador.
const accionElegir = () => ejFuente === 'mios' ? 'Eliminar' : verQuitados ? 'Volver a mostrar' : 'Quitar de la base';
function barraElegir() {
  const base = ejFuente === 'base';
  if (ejNombres) return `<div class="rowbtns elegirbar"><button class="btn primary" type="button" id="ej-guardar-nom" disabled>Guardar nombres</button><button class="btn ghost" type="button" id="ej-nombres">Cancelar</button></div>
    <p class="hint">Escribí el nombre nuevo en cada casillero. Los cambios se guardan juntos al tocar "Guardar nombres", aunque pases de página o busques.${base
      ? ' En la base, el nombre nuevo lo ven también los entrenadores con los que compartís alumnos; si dejás el casillero vacío, vuelve al nombre original.'
      : ' Tus ejercicios los ven también los entrenadores con los que compartís alumnos.'} Las rutinas y sesiones ya armadas siguen con el nombre de antes.</p>`;
  if (ejElegir) return `<div class="rowbtns elegirbar"><button class="btn ${verQuitados ? 'primary' : 'danger'}" type="button" id="ej-accion" disabled>${accionElegir()}</button><button class="btn ghost" type="button" id="ej-elegir">Cancelar</button></div>
    <p class="hint">${!base ? 'Se borran para siempre. Las rutinas, bloques y sesiones ya armadas no cambian, porque guardan su copia. Solo podés borrar los que cargaste vos.'
      : verQuitados ? 'Elegí los que quieras volver a ver en tu base.' : 'Al quitarlos dejan de aparecer para vos y para los entrenadores con los que compartís alumnos. Los pueden volver a mostrar desde "Ver quitados".'}</p>`;
  if (!ejDatos.fuente.length && !(base && (verQuitados || baseOculta.size))) return '';
  return `<div class="rowbtns">${ejDatos.fuente.length && !verQuitados ? '<button class="btn small ghost" type="button" id="ej-nombres">' + ico('lapiz') + ' Cambiar nombres</button>' : ''}${ejDatos.fuente.length ? `<button class="btn small ghost" type="button" id="ej-elegir">${base ? (verQuitados ? 'Elegir para volver a mostrar' : 'Elegir para quitar') : 'Elegir para eliminar'}</button>` : ''}
    ${base && (verQuitados || baseOculta.size) ? `<button class="btn small ghost" type="button" id="ej-quitados">${verQuitados ? '‹ Volver a la base' : `Ver quitados (${baseOculta.size})`}</button>` : ''}</div>
    ${verQuitados ? '<p class="hint">Estos ejercicios se quitaron de la base, para vos y los entrenadores con los que compartís alumnos.</p>' : ''}`;
}
// Cambiar nombres de varios ejercicios a la vez.
function wireNombres() {
  const bn = C.$('#ej-nombres'); if (bn) bn.onclick = () => { ejNombres = !ejNombres; ejElegir = false; nombresNuevos.clear(); viewBiblioteca(); };
  const res = C.$('#ej-res'), g = C.$('#ej-guardar-nom');
  if (!res || !g) return;
  const contar = () => { g.disabled = !nombresNuevos.size; g.textContent = nombresNuevos.size ? `Guardar nombres (${nombresNuevos.size})` : 'Guardar nombres'; };
  res.addEventListener('input', ev => {
    const i = ev.target; if (!i.dataset.nom) return;
    const e = ejDatos.fuente.find(x => x.id === i.dataset.nom); if (!e) return;
    const v = i.value.trim();
    if (v === e.nombre || (!v && !e.base)) nombresNuevos.delete(e.id); else nombresNuevos.set(e.id, i.value);
    i.classList.toggle('cambiado', nombresNuevos.has(e.id)); contar();
  });
  contar();
  g.onclick = () => C.busy(g, async () => {
    const cambios = [...nombresNuevos].map(([id, n]) => [ejDatos.fuente.find(x => x.id === id), n.trim()]).filter(([e]) => e);
    if (ejFuente === 'base') {
      const lista = await compas();
      await C.store.setBaseCambios(cambios.map(([e, n]) => [e.id, { nombre: n === e.nombreOriginal ? '' : n }]), lista.map(k => k.uid));
    } else {
      for (const [e, n] of cambios) { const { id, ...x } = e; await C.store.saveLib('ejercicios', limpio({ id, ...x, nombre: n })); }
    }
    C.toast(`${cambios.length} ${cambios.length === 1 ? 'nombre cambiado' : 'nombres cambiados'}`);
    ejNombres = false; nombresNuevos.clear(); viewBiblioteca();
  });
}
const puedeElegir = e => ejFuente === 'base' || !e.entrenador || e.entrenador === C.getUser().uid;
function wireElegir() {
  const el = C.$('#ej-elegir'); if (el) el.onclick = () => { ejElegir = !ejElegir; ejElegidos.clear(); viewBiblioteca(); };
  const vq = C.$('#ej-quitados'); if (vq) vq.onclick = () => { verQuitados = !verQuitados; ejElegir = false; ejElegidos.clear(); ejPag = 0; ejCat = ''; viewBiblioteca(); };
  const res = C.$('#ej-res'), acc = C.$('#ej-accion');
  if (!res || !acc) return;
  const contar = () => {
    res.querySelectorAll('[data-elegir]').forEach(c => { c.checked = ejElegidos.has(c.dataset.elegir); });
    const t = C.$('#ej-todos'), cs = [...res.querySelectorAll('[data-elegir]:not(:disabled)')];
    if (t) t.checked = cs.length > 0 && cs.every(c => c.checked);
    delete acc.dataset.sure; acc.disabled = !ejElegidos.size;
    acc.textContent = ejElegidos.size ? `${accionElegir()} (${ejElegidos.size})` : accionElegir();
  };
  // Mientras se elige, tocar la fila marca o desmarca el ejercicio (no abre la ficha).
  res.addEventListener('click', ev => {
    const tr = ev.target.closest('.ejtabla.elegir tbody tr'); if (!tr || ev.target.matches('input')) return;
    ev.preventDefault();
    const c = tr.querySelector('[data-elegir]'); if (!c || c.disabled) return;
    c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true }));
  });
  res.onchange = ev => {
    const c = ev.target;
    if (c.id === 'ej-todos') res.querySelectorAll('[data-elegir]:not(:disabled)').forEach(x => c.checked ? ejElegidos.add(x.dataset.elegir) : ejElegidos.delete(x.dataset.elegir));
    else if (c.dataset.elegir) c.checked ? ejElegidos.add(c.dataset.elegir) : ejElegidos.delete(c.dataset.elegir);
    contar();
  };
  new MutationObserver(contar).observe(res, { childList: true });
  contar();
  const n = () => ejElegidos.size, pal = () => n() === 1 ? 'ejercicio' : 'ejercicios';
  acc.onclick = () => confirmar(acc, ejFuente === 'mios' ? `Tocá de nuevo para borrar ${n()} ${pal()}` : `Tocá de nuevo para confirmar (${n()})`, async () => {
    const ids = [...ejElegidos], cant = ids.length, p = cant === 1 ? 'ejercicio' : 'ejercicios';
    if (ejFuente === 'mios') {
      let ok = 0;
      for (const id of ids) { try { await C.store.deleteLib('ejercicios', id); ok++; } catch (e) { console.warn(e); } }
      C.toast(ok === cant ? `${cant} ${p} borrado${cant === 1 ? '' : 's'}` : `Se borraron ${ok} de ${cant}. Los otros no se pudieron borrar.`);
    } else {
      await cambiarBase(ids, !verQuitados);
      C.toast(verQuitados ? `${cant} ${p} de vuelta en la base` : `${cant} ${p} quitado${cant === 1 ? '' : 's'} de la base`);
      if (verQuitados && !baseOculta.size) verQuitados = false;
    }
    ejElegir = false; ejElegidos.clear(); viewBiblioteca();
  });
}
function resultadosEj() {
  const nPropios = ejDatos.nPropios, yo = C.getUser(), q = ejQ.trim().toLowerCase();
  const lista = ejDatos.fuente
    .filter(e => !ejCat || (ejCat === SIN_GRUPO ? !gruposDe(e).length : gruposDe(e).includes(ejCat)))
    .filter(e => !ejTipo || e.tipo === ejTipo)
    .filter(e => !ejEquipo || (e.equipos || []).includes(ejEquipo))
    .filter(e => !q || [e.nombre, e.tipo, ...(e.tags || []), ...gruposDe(e)].join(' ').toLowerCase().includes(q));
  if (!lista.length) return `<div class="empty"><p>${ejFuente === 'mios' && !nPropios ? 'Todavía no cargaste ejercicios propios. Podés crear uno o copiar los de la base.' : 'No hay ejercicios con esos filtros.'}</p></div>`;
  const pags = Math.ceil(lista.length / POR_PAGINA); ejPag = Math.max(0, Math.min(ejPag, pags - 1));
  const desde = ejPag * POR_PAGINA, vis = lista.slice(desde, desde + POR_PAGINA);
  const raya = '<span class="dim">—</span>';
  const filas = vis.map(e => {
    const gs = gruposDe(e), href = `#/ejercicio/${C.esc(e.id)}`;
    return `<tr>
      <td class="cmin">${ejElegir ? `<input type="checkbox" class="ejchk" data-elegir="${C.esc(e.id)}" ${ejElegidos.has(e.id) ? 'checked' : ''} ${puedeElegir(e) ? '' : 'disabled title="Solo lo puede borrar quien lo cargó"'} aria-label="Elegir ${C.esc(e.nombre)}">`
        : e.video ? `<button type="button" class="dthumb" data-vid="${C.esc(e.id)}" aria-label="Ver video de ${C.esc(e.nombre)}">${thumb(e)}<span class="play" aria-hidden="true">▶</span></button>` : thumb(e)}</td>
      <td class="cnom">${ejNombres ? `<input class="ejnom${nombresNuevos.has(e.id) ? ' cambiado' : ''}" data-nom="${C.esc(e.id)}" value="${C.esc(nombresNuevos.get(e.id) ?? e.nombre)}" placeholder="${C.esc(e.nombreOriginal || 'Nombre del ejercicio')}" aria-label="Nombre de ${C.esc(e.nombre)}" autocomplete="off">${e.base && e.nombre !== e.nombreOriginal ? `<span class="sub">Original: ${C.esc(e.nombreOriginal)}</span>` : ''}` : `<a href="${href}">${C.esc(e.nombre)}</a>`}${e.entrenador && e.entrenador !== yo.uid ? ` <span class="pill gold">De ${C.esc((e.autor || 'otro profe').split(' ')[0])}</span>` : ''}
        <span class="sub">${C.esc([gs.join(', '), e.tipo].filter(Boolean).join(' · ') || SIN_GRUPO)}</span>${ejNombres || ejElegir ? '' : `<button type="button" class="linkbtn ctipo" data-tip="${C.esc(e.id)}" aria-label="Cambiar el tipo de ${C.esc(e.nombre)}">Cambiar tipo</button>`}</td>
      <td class="cgr">${gs.map(g => `<span class="gpill" style="--gc:${colorGrupo(g)}">${C.esc(g)}</span>`).join('') || raya}</td>
      <td class="cx">${C.esc(e.tipo) || raya}</td>
      <td class="cx">${(e.tags || []).length ? C.esc(e.tags.join(', ')) : raya}</td>
      <td class="cx">${(e.equipos || []).length ? C.esc(e.equipos.join(', ')) : raya}</td>
      <td class="cx">${e.visible === false ? '<span class="pill">Oculto</span>' : '<span class="vis">Visible</span>'}</td>
    </tr>`;
  }).join('');
  const nums = [...new Set([0, ejPag - 1, ejPag, ejPag + 1, pags - 1])].filter(i => i >= 0 && i < pags).sort((a, b) => a - b);
  const pag = pags < 2 ? '' : `<nav class="paginas" aria-label="Páginas">
    <button type="button" class="btn mini ghost" data-pag="${ejPag - 1}" ${ejPag ? '' : 'disabled'} aria-label="Página anterior">‹</button>
    ${nums.map((i, k) => `${k && i - nums[k - 1] > 1 ? '<span class="dim">…</span>' : ''}<button type="button" class="btn mini${i === ejPag ? ' actual' : ' ghost'}" data-pag="${i}" ${i === ejPag ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}
    <button type="button" class="btn mini ghost" data-pag="${ejPag + 1}" ${ejPag < pags - 1 ? '' : 'disabled'} aria-label="Página siguiente">›</button></nav>`;
  return `<div class="ejwrap"><table class="ejtabla${ejElegir ? ' elegir' : ''}">
      <thead><tr><th class="cmin">${ejElegir ? '<input type="checkbox" class="ejchk" id="ej-todos" aria-label="Elegir todos los de esta página">' : '<span class="sr">Video</span>'}</th><th>Nombre</th><th class="cgr">Agrupación</th><th class="cx">Tipo</th><th class="cx">Etiquetas</th><th class="cx">Equipamiento</th><th class="cx">Visible</th></tr></thead>
      <tbody>${filas}</tbody></table></div>
    <div class="ejpie"><p class="hint">${desde + 1}–${desde + vis.length} de ${lista.length}</p>${pag}</div>`;
}
function verVideo(e) {
  C.view.querySelector('.hoja')?.remove(); C.view.querySelector('.velo')?.remove();
  C.view.insertAdjacentHTML('beforeend', `<div class="velo" data-cerrar-vid></div><div class="hoja" role="dialog" aria-modal="true" aria-labelledby="vid-t">
    <div class="hojatop"><h2 id="vid-t">${C.esc(e.nombre)}</h2><button type="button" class="btn small" data-cerrar-vid>Cerrar</button></div>
    ${videoHtml(e.video, e.nombre)}<a class="btn block" href="#/ejercicio/${C.esc(e.id)}">Abrir el ejercicio</a></div>`);
  const cerrar = () => { C.view.querySelector('.hoja')?.remove(); C.view.querySelector('.velo')?.remove(); };
  C.view.querySelectorAll('[data-cerrar-vid]').forEach(b => b.onclick = cerrar);
  const h = C.view.querySelector('.hoja'); h.onkeydown = ev => { if (ev.key === 'Escape') cerrar(); };
  h.querySelector('button').focus();
}

const CONF = {
  plantillas: { uno: 'plantilla', ruta: 'plantilla', nuevo: 'nueva', crear: 'Crear plantilla de series', ayuda: 'Series, repeticiones, pausa y carga listas para aplicar a cualquier ejercicio.',
    sub: p => { const f = (p.filas || [])[0] || {}; return [plural((p.filas || []).length, 'serie', 'series'), f.reps && `${f.reps} reps`, f.carga && `${f.carga} kg`, f.pct && `${f.pct}%`, f.rpe && `RPE ${f.rpe}`, p.categoria].filter(Boolean).join(' · '); } },
  bloques: { uno: 'bloque', ruta: 'bloque', nuevo: 'nuevo', crear: 'Crear bloque', ayuda: 'Grupos de ejercicios para reusar en tus rutinas: activación, movilidad, circuitos…', carpetas: true,
    sub: b => { const x = resumenRutina({ bloques: [b] }); return `${plural(x.ejercicios, 'ejercicio', 'ejercicios')} · ≈ ${x.minutos} min`; } },
  rutinas: { uno: 'rutina', ruta: 'rutina', nuevo: 'nueva', crear: 'Crear rutina', ayuda: 'Una sesión completa armada con bloques.', carpetas: true,
    sub: r => { const x = resumenRutina(r); return `${plural(x.bloques, 'bloque', 'bloques')} · ${plural(x.ejercicios, 'ejercicio', 'ejercicios')} · ≈ ${x.minutos} min`; } },
  programas: { uno: 'programa', ruta: 'programa', nuevo: 'nuevo', crear: 'Crear programa', ayuda: 'Varias semanas de rutinas para asignar de una vez.', carpetas: true,
    sub: p => `${plural((p.semanas || []).length, 'semana', 'semanas')} · ${p.porSemana || 0} por semana${p.categoria ? ' · ' + p.categoria : ''}` },
  cuestionarios: { uno: 'cuestionario', ruta: 'cuestionario', nuevo: 'nuevo', crear: 'Crear cuestionario', ayuda: 'Preguntas para saber cómo llegan tus alumnos.', carpetas: true,
    sub: q => plural((q.preguntas || []).filter(p => p.activa !== false).length, 'pregunta', 'preguntas') },
  habitos: { uno: 'combo', ruta: 'habito', nuevo: 'nuevo', crear: 'Crear combo de hábitos', ayuda: 'Hábitos con metas, frecuencia y recordatorios.', carpetas: true,
    sub: h => `${plural((h.habitos || []).length, 'hábito', 'hábitos')} · ${plural(Number(h.semanasSug) || 4, 'semana', 'semanas')}` }
};

function tabGenerica(col, items) {
  const c = CONF[col], carpetas = c.carpetas ? carpetasDe(items) : [];
  const cs = carpetaSel[col] || '';
  const visibles = items.filter(x => !cs || (cs === '—' ? !x.carpeta : x.carpeta === cs));
  const usados = items.filter(x => x.usos > 0).sort((a, b) => b.usos - a.usos).slice(0, 3);
  const fila = x => `<li data-q="${C.esc([x.nombre, ...(x.tags || []), x.carpeta || ''].join(' ').toLowerCase())}"><a class="row" href="#/${c.ruta}/${C.esc(x.id)}">
      <span class="grow"><span class="name">${C.esc(x.nombre)}</span> ${x.ejemplo ? '<span class="pill gold">Ejemplo</span>' : ''}<br>
      <span class="sub">${C.esc(c.sub(x))}${x.carpeta && !cs ? ` · ${C.esc(x.carpeta)}` : ''}</span></span>
      ${x.usos ? `<span class="pill">${x.usos} ${x.usos === 1 ? 'uso' : 'usos'}</span>` : ''}<span class="chev" aria-hidden="true">›</span></a></li>`;
  return `
    <a class="crear" href="#/${c.ruta}/${c.nuevo}"><b>+ ${C.esc(c.crear)}</b><span>${C.esc(c.ayuda)}</span></a>
    ${usados.length ? `<section><h2 class="sec">Más usados</h2><ul class="list">${usados.map(fila).join('')}</ul></section>` : ''}
    ${carpetas.length ? `<section><h2 class="sec">Carpetas</h2><div class="tabs small">
      ${[['', 'Todas'], ...carpetas.map(x => [x, x]), ['—', 'Sin carpeta']].map(([v, l]) => `<button type="button" data-carpeta="${C.esc(v)}" aria-selected="${v === cs}">${C.esc(l)}</button>`).join('')}</div></section>` : ''}
    ${items.length ? `<div class="field"><label for="lib-q">Buscar</label><input id="lib-q" type="search" placeholder="Nombre, carpeta o etiqueta"></div>` : ''}
    ${visibles.length ? `<ul class="list" id="lib-list">${visibles.map(fila).join('')}</ul>`
      : `<div class="empty"><p>${items.length ? 'No hay nada en esta carpeta.' : `Todavía no armaste ningún${c.uno === 'plantilla' || c.uno === 'rutina' ? 'a' : ''} ${c.uno}.`}</p></div>`}
    ${col === 'rutinas' && items.length ? `<a class="btn block" href="#/calendario">Asignar en el calendario</a>` : ''}`;
}

/* ---------- Campos comunes ---------- */
const campoCarpeta = (x, todas) => `<div class="field"><label for="g-carpeta">Carpeta</label><input id="g-carpeta" value="${C.esc(x.carpeta)}" list="g-carpetas" placeholder="Opcional, ej: Hipertrofia" autocomplete="off">
  <datalist id="g-carpetas">${carpetasDe(todas).map(n => `<option value="${C.esc(n)}">`).join('')}</datalist></div>`;
const campoTags = x => `<div class="field"><label for="g-tags">Etiquetas</label><input id="g-tags" value="${C.esc(tagsTxt(x.tags))}" placeholder="Separadas por coma" autocomplete="off"></div>`;
const leerComunes = x => { const c = C.$('#g-carpeta'), t = C.$('#g-tags'); if (c) x.carpeta = c.value.trim(); if (t) x.tags = leerTags(t.value); };

/* ---------- Ejercicio ---------- */
export async function viewEjercicio(id) {
  C.setNav('biblioteca'); C.view.className = 'view';
  const volver = back('#/biblioteca/ejercicios', 'Ejercicios');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const base = BASE.find(b => b.id === id);
  if (base) await cargarBaseOculta();
  let e = id === 'nuevo' ? { nombre: '', categorias: [], tipo: '', equipos: [], tags: [], video: '', visible: true }
    : base || await C.store.getLib('ejercicios', id);
  if (!e) { C.view.innerHTML = vacio('#/biblioteca/ejercicios', 'No se encontró ese ejercicio.'); return; }
  e = limpio(e);
  const yo = C.getUser(), esMio = !e.entrenador || e.entrenador === yo.uid;
  if (base) {
    C.view.innerHTML = volver + C.head(e.nombre, 'Ejercicio de la base') + `
      <section class="panel">
        ${base.nombreOriginal && base.nombre !== base.nombreOriginal ? `<p><b>Nombre original:</b> ${C.esc(base.nombreOriginal)}</p>` : ''}
        <p><b>Agrupación:</b> ${C.esc(gruposDe(e).join(', ') || SIN_GRUPO)} <button type="button" class="btn small" id="e-ctipo">Cambiar tipo</button></p><p><b>Tipo:</b> ${C.esc(e.tipo)}</p><p><b>Equipamiento:</b> ${C.esc(e.equipos.join(', '))}</p>
        ${e.tags?.length ? `<p><b>Etiquetas:</b> ${C.esc(e.tags.join(', '))}</p>` : ''}
        ${videoHtml(e.video, e.nombre)}
        <p class="hint">Los ejercicios de la base se pueden usar directo en bloques y rutinas.</p>
      </section>
      <button class="btn ghost block" id="e-ocultar" type="button">${baseOculta.has(base.id) ? 'Volver a mostrar en la base' : 'Quitar de la base'}</button>
      <p class="hint">${baseOculta.has(base.id) ? 'Está quitado de la base: no aparece en la lista ni en las sugerencias, para vos y los entrenadores con los que compartís alumnos.' : 'Al quitarlo deja de aparecer para vos y para los entrenadores con los que compartís alumnos. Se puede volver a mostrar desde "Ver quitados".'}</p>`;
    C.$('#e-ctipo').onclick = () => cambiarTipo(base, ok => { if (ok) viewEjercicio(id); });
    C.$('#e-ocultar').onclick = ev => C.busy(ev.target, async () => {
      const estaba = baseOculta.has(base.id);
      await cambiarBase([base.id], !estaba);
      C.toast(estaba ? 'De vuelta en la base' : 'Quitado de la base'); location.hash = '#/biblioteca/ejercicios';
    });
    return;
  }
  C.view.innerHTML = volver + C.head(e.id ? 'Editar ejercicio' : 'Nuevo ejercicio', 'Biblioteca') + `
    <form class="form" id="f-ej" novalidate>
      <section class="panel">
        <div class="field"><label for="e-nombre">Nombre del ejercicio</label><input id="e-nombre" value="${C.esc(e.nombre)}" placeholder="Ej: Sentadilla goblet" autocomplete="off"></div>
        <fieldset class="share"><legend>Agrupación (podés marcar más de una)</legend>${chips('e-cat', AGRUPACIONES, gruposDe(e))}</fieldset>
        <div class="field"><label for="e-tipo">Tipo</label><select id="e-tipo"><option value="">Elegir…</option>${TIPOS.map(t => `<option ${t === e.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <fieldset class="share"><legend>Equipamiento</legend>${chips('e-eq', EQUIPOS, e.equipos)}</fieldset>
        ${campoTags(e)}
      </section>
      <section class="panel">
        <div class="field"><label for="e-video">Link del video</label><input id="e-video" type="url" inputmode="url" value="${C.esc(e.video)}" placeholder="YouTube u otro link"></div>
        <div id="e-prev" class="form inner">${videoHtml(e.video, e.nombre)}</div>
        <div class="field"><label for="e-desc">Indicaciones (opcional)</label><textarea id="e-desc" class="short" placeholder="Claves técnicas para el alumno">${C.esc(e.descripcion)}</textarea></div>
        <label class="check"><input type="checkbox" id="e-visible" ${e.visible !== false ? 'checked' : ''}> <span>Visible para los alumnos</span></label>
      </section>
      <p class="error" id="e-err" hidden></p>
      <button class="btn primary block" type="submit">Guardar ejercicio</button>
      ${e.id && esMio ? `<button class="btn ghost block" type="button" id="e-del">Borrar ejercicio</button>` : ''}
      ${e.id && !esMio ? `<p class="hint">Lo cargó ${C.esc(e.autor || 'otro entrenador')}. Lo podés editar, pero solo quien lo cargó lo puede borrar.</p>` : ''}
    </form>`;
  const f = C.$('#f-ej');
  C.$('#e-video').onchange = ev => { C.$('#e-prev').innerHTML = videoHtml(ev.target.value.trim(), C.$('#e-nombre').value); };
  f.onsubmit = ev => {
    ev.preventDefault();
    const n = { ...e, nombre: C.$('#e-nombre').value.trim(), categorias: leerChips(f, 'e-cat'), tipo: C.$('#e-tipo').value,
      equipos: leerChips(f, 'e-eq'), video: C.$('#e-video').value.trim(), descripcion: C.$('#e-desc').value.trim(), visible: C.$('#e-visible').checked };
    leerComunes(n);
    if (!n.nombre) { const er = C.$('#e-err'); er.textContent = 'Poné el nombre del ejercicio.'; er.hidden = false; return; }
    C.busy(f.querySelector('[type=submit]'), async () => {
      const lista = await compas();
      n.entrenadores = [...new Set([...(n.entrenadores || []), yo.uid, ...lista.map(k => k.uid)])];
      if (!n.autor) n.autor = yo.name;
      await C.store.saveLib('ejercicios', limpio(n)); C.toast('Ejercicio guardado'); location.hash = '#/biblioteca/ejercicios';
    });
  };
  const del = C.$('#e-del');
  if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('ejercicios', e.id); C.toast('Ejercicio borrado'); location.hash = '#/biblioteca/ejercicios'; });
}

/* ---------- Plantilla de series ---------- */
export async function viewPlantilla(id) {
  C.setNav('biblioteca'); C.view.className = 'view';
  const volver = back('#/biblioteca/plantillas', 'Plantillas');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  let p = id === 'nueva' ? { nombre: '', categoria: 'Fuerza', tags: [], vars: ['carga'], descanso: 90, porLado: false, dolor: false, pesoMax: '',
    filas: Array.from({ length: 3 }, () => ({ reps: '10' })) } : await C.store.getLib('plantillas', id);
  if (!p) { C.view.innerHTML = vacio('#/biblioteca/plantillas', 'No se encontró esa plantilla.'); return; }
  p = limpio(p); p.vars = p.vars || []; p.filas = p.filas?.length ? p.filas : [{ reps: '10' }];

  const kg = pct => p.pesoMax && pct ? ` <span class="sub">≈ ${Math.round(p.pesoMax * pct / 100 * 2) / 2} kg</span>` : '';
  function render() {
    C.view.innerHTML = volver + C.head(p.id ? 'Editar plantilla' : 'Nueva plantilla', 'Plantilla de series') + `
      <form class="form" id="f-pl" novalidate>
        <section class="panel">
          <div class="field"><label for="p-nombre">Nombre</label><input id="p-nombre" data-k="nombre" value="${C.esc(p.nombre)}" placeholder="Si lo dejás vacío: ${C.esc(autoNombre())}" autocomplete="off"></div>
          <div class="grid2">
            <div class="field"><label for="p-cat">Categoría</label><select id="p-cat" data-k="categoria">${CATEGORIAS.map(c => `<option ${c === p.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
            <div class="field"><label for="p-series">Series</label><select id="p-series" data-act="series">${Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<option ${n === p.filas.length ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="field"><label for="p-desc">Pausa (seg)</label><input id="p-desc" data-k="descanso" type="number" inputmode="numeric" min="0" max="900" step="5" value="${C.esc(p.descanso)}"></div>
          </div>
          ${campoTags(p)}
          <div class="chips"><label class="chip"><input type="checkbox" data-k="porLado" ${p.porLado ? 'checked' : ''}><span>Cada lado</span></label>
            <label class="chip"><input type="checkbox" data-k="dolor" ${p.dolor ? 'checked' : ''}><span>Pedir escala de dolor</span></label></div>
        </section>
        <section class="panel">
          <h2>Qué se indica en cada serie</h2>
          <p class="hint">Las repeticiones van siempre. Sumá lo que quieras controlar.</p>
          <div class="chips">${Object.entries(VARS).map(([k, [l]]) => `<label class="chip"><input type="checkbox" data-var="${k}" ${p.vars.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
          ${p.vars.includes('pct') ? `<div class="field"><label for="p-max">Peso máximo de referencia (kg)</label><input id="p-max" data-k="pesoMax" type="number" inputmode="decimal" min="0" step="0.5" value="${C.esc(p.pesoMax)}" placeholder="Opcional: calcula los kilos"></div>` : ''}
          <div class="tabla" style="--cols:${1 + p.vars.length}">
            <span class="th">Serie</span><span class="th">Reps</span>${p.vars.map(v => `<span class="th">${VARS[v][0]}${VARS[v][1] && v !== 'pct' ? ` (${VARS[v][1]})` : ''}</span>`).join('')}
            ${p.filas.map((fl, i) => `<span class="td n">${i + 1}</span>
              <input aria-label="Repeticiones serie ${i + 1}" data-f="${i}" data-k="reps" value="${C.esc(fl.reps)}" placeholder="10">
              ${p.vars.map(v => `<span class="td"><input aria-label="${VARS[v][0]} serie ${i + 1}" data-f="${i}" data-k="${v}" value="${C.esc(fl[v])}" inputmode="${v === 'tempo' ? 'text' : 'decimal'}">${v === 'pct' ? kg(fl.pct) : ''}</span>`).join('')}`).join('')}
          </div>
          ${p.filas.length > 1 ? `<button class="btn small" type="button" data-act="copiar">Copiar la serie 1 a todas</button>` : ''}
        </section>
        <p class="error" id="p-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar plantilla</button>
        ${p.id ? `<button class="btn ghost block" type="button" id="p-del">Borrar plantilla</button>` : ''}
      </form>`;
    const f = C.$('#f-pl');
    f.oninput = ev => {
      const t = ev.target, k = t.dataset.k;
      if (t.dataset.var) { p.vars = Object.keys(VARS).filter(v => f.querySelector(`[data-var="${v}"]`).checked); render(); return; }
      if (!k) return;
      const val = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.f !== undefined) p.filas[t.dataset.f][k] = val; else p[k] = (k === 'descanso' || k === 'pesoMax') && val !== '' ? Number(val) : val;
    };
    f.onchange = ev => {
      const k = ev.target.dataset.k;
      if (k === 'pesoMax' || k === 'pct') { const sy = scrollY; render(); scrollTo(0, sy); }
      if (ev.target.dataset.act === 'series') {
        const n = Number(ev.target.value), ult = p.filas[p.filas.length - 1] || { reps: '10' };
        p.filas = Array.from({ length: n }, (_, i) => p.filas[i] || { ...ult }); render();
      }
    };
    f.onclick = ev => { if (ev.target.dataset.act === 'copiar') { p.filas = p.filas.map(() => ({ ...p.filas[0] })); render(); C.toast('Copiada a todas las series'); } };
    f.onsubmit = ev => {
      ev.preventDefault(); leerComunes(p);
      const n = { ...p, nombre: p.nombre.trim() || autoNombre() };
      if (!p.filas.some(x => String(x.reps).trim())) { const er = C.$('#p-err'); er.textContent = 'Poné las repeticiones de al menos una serie.'; er.hidden = false; return; }
      C.busy(f.querySelector('[type=submit]'), async () => { await C.store.saveLib('plantillas', limpio(n)); C.toast('Plantilla guardada'); location.hash = '#/biblioteca/plantillas'; });
    };
    const del = C.$('#p-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('plantillas', p.id); C.toast('Plantilla borrada'); location.hash = '#/biblioteca/plantillas'; });
  }
  const autoNombre = () => { const r = [...new Set(p.filas.map(x => x.reps))]; return `${p.filas.length}×${r.length === 1 ? r[0] : r.join('-')}`; };
  render();
}

// Pasa una plantilla a un ejercicio de un bloque o rutina.
function aplicarPlantilla(e, p) {
  const fs = p.filas || [], f0 = fs[0] || {};
  const carga = f => f.carga ? `${f.carga} kg` : f.pct ? `${f.pct}%` : '';
  Object.assign(e, { series: fs.length, reps: f0.reps || '', carga: carga(f0) || e.carga, descanso: p.descanso ?? e.descanso,
    rpe: f0.rpe || '', rir: f0.rir || '', pct: f0.pct || '', tempo: f0.tempo || '', porLado: !!p.porLado, dolor: !!p.dolor, plantilla: p.nombre });
  const distintas = fs.some(f => f.reps !== f0.reps || carga(f) !== carga(f0));
  if (distintas) e.filas = fs.map(f => ({ reps: f.reps || '', carga: carga(f) })); else delete e.filas;
}

/* ---------- Editor de bloques en formato planilla (lo usan Bloques y Rutinas) ----------
   Cada bloque es una tabla: una fila por ejercicio y, por cada semana, KG, Rep y Series.
   Los ejercicios "unidos" (superserie, circuito, EMOM) comparten el casillero de Series.
   Por compatibilidad, la semana 1 también se copia a e.carga, e.reps y e.series. */
const SEM_CAMPOS = [['carga', 'KG', 'decimal'], ['reps', 'Rep', 'text']];
const numOTexto = v => (v !== '' && v !== null && !isNaN(Number(v))) ? Number(v) : v;

// Deja el ejercicio listo para la planilla: con una fila por semana en e.sem.
function prepararEj(e, n) {
  if (e.filas?.length) {
    // Series con reps o kilos distintos: quedan "10-8-6", una parte por serie, para no perder cuál es cuál.
    const una = l => l.every(v => v === l[0]) ? l[0] : l.join('-');
    e.reps = una(e.filas.map(f => f.reps ?? '')); if (e.filas.some(f => f.carga)) e.carga = una(e.filas.map(f => f.carga ?? ''));
    delete e.filas;
  }
  if (!Array.isArray(e.sem) || !e.sem.length) e.sem = [{ carga: e.carga ?? '', reps: e.reps ?? '', series: e.series ?? '' }];
  while (e.sem.length < n) e.sem.push({ ...e.sem[e.sem.length - 1] });
  return e;
}
function prepararBloques(bloques, n) {
  bloques.forEach(b => { b.ejercicios = b.ejercicios || []; b.ejercicios.forEach((e, i) => { prepararEj(e, n); if (!i) delete e.junto; }); });
}
// Antes de guardar: recorta las semanas sobrantes y copia la semana 1 a los campos de siempre.
function cerrarEjs(ejs, n, conSemanas = true) {
  return ejs.filter(x => (x.nombre || '').trim()).map((x, i) => {
    const e = { ...x, nombre: x.nombre.trim() }; prepararEj(e, n);
    e.sem = e.sem.slice(0, n).map(s => ({ carga: s.carga ?? '', reps: s.reps ?? '', series: numOTexto(s.series ?? '') }));
    Object.assign(e, e.sem[0]);
    if (!conSemanas) delete e.sem;
    if (!i) delete e.junto;
    return e;
  });
}
// La rutina tal como la hace el alumno en la semana k (0 = semana 1).
export function rutinaDeSemana(r, k = 0) {
  const n = r.semanas || 1, w = Math.min(k, n - 1);
  const bloques = (r.bloques || []).map(b => ({ ...b, ejercicios: (b.ejercicios || []).map(e => {
    const { sem, ...resto } = e; const s = sem?.[Math.min(w, sem.length - 1)];
    return s ? { ...resto, carga: s.carga, reps: s.reps, series: s.series } : resto;
  }) }));
  return { nombre: n > 1 ? `${r.nombre} · Semana ${w + 1}` : r.nombre, bloques };
}
// Grupos: índice del primer ejercicio del grupo de cada fila y tamaño de cada grupo.
function grupos(ejs) {
  const ini = [], tam = {};
  ejs.forEach((e, i) => { ini[i] = (i && e.junto) ? ini[i - 1] : i; tam[ini[i]] = (tam[ini[i]] || 0) + 1; });
  return { ini, tam };
}

// Código de cada ejercicio: la letra es el bloque (A, B, C…) y el número, su orden: A1, A2, B1… La entrada en calor no lleva letra.
export function letrasDe(bloques) { let n = 0; return (bloques || []).map(b => parteDe(b.nombre) === 'Entrada en calor' || n > 25 ? '' : String.fromCharCode(65 + n++)); }
// Título del bloque con su letra: "A · Potencia". Sin letra, solo el nombre.
export function tituloBloque(bloques, bi) { const l = letrasDe(bloques)[bi], n = (bloques[bi]?.nombre || '').trim(); return [l, n || (l ? '' : `Bloque ${bi + 1}`)].filter(Boolean).join(' · '); }
export function codigoHtml(bloques, bi, ei) { const l = letrasDe(bloques)[bi]; return l ? `<b class="cod">${l}${ei + 1}</b> ` : ''; }

// Tabla de un bloque. ro = solo lectura (para el detalle de la rutina).
function tablaBloque(b, bi, n, { ro = false, titulo = '', letra = '' } = {}) {
  const ejs = b.ejercicios || [], { ini, tam } = grupos(ejs), W = [...Array(n).keys()];
  const at = (ei, k, w) => `data-b="${bi}" data-e="${ei}" data-k="${k}"${w !== undefined ? ` data-w="${w}"` : ''}`;
  const cel = (e, ei, k, w, modo) => {
    const v = e.sem?.[w]?.[k] ?? (w === 0 ? e[k] : '') ?? '';
    return ro ? `<span>${C.esc(v)}</span>` : `<input ${at(ei, k, w)} value="${C.esc(v)}" inputmode="${modo}" enterkeyhint="next" autocomplete="off" aria-label="${k === 'carga' ? 'KG' : k === 'reps' ? 'Repeticiones' : 'Series'} de ${C.esc(e.nombre || `ejercicio ${ei + 1}`)}${n > 1 ? `, semana ${w + 1}` : ''}">`;
  };
  const cab = ro ? `<b>${C.esc(titulo || b.nombre || 'Bloque')}</b>`
    : titulo ? `<b>${C.esc(titulo)}</b>`
    : `<input class="bloque-nombre" id="b-${bi}" data-b="${bi}" data-k="nombre" value="${C.esc(b.nombre)}" list="r-bloques" placeholder="Nombre del bloque" aria-label="Nombre del bloque ${bi + 1}" autocomplete="off">`;
  const filas = ejs.map((e, ei) => {
    const g = ini[ei], enGrupo = tam[g] > 1;
    return `<tr class="${ei === g ? 'g0' : ''}${enGrupo ? ' eg' : ''}">
      <td class="fijo"><div class="ejcel">${ro ? `<span class="ejn">${letra}${ei + 1}</span><span class="ejnom">${C.esc(e.nombre)}</span>`
        : `<button type="button" class="ejn" data-act="hoja" data-b="${bi}" data-e="${ei}" aria-label="Opciones de ${C.esc(e.nombre || `ejercicio ${ei + 1}`)}">${letra}${ei + 1}</button>
        <input class="ejnom" id="x-${bi}-${ei}-n" ${at(ei, 'nombre')} value="${C.esc(e.nombre)}" ${attrsElegir} placeholder="Elegir ejercicio" autocomplete="off" aria-label="Ejercicio ${ei + 1}">${ei ? `<button type="button" class="unir" data-act="unir" data-b="${bi}" data-e="${ei}" aria-pressed="${!!e.junto}" tabindex="-1" title="${e.junto ? 'Separar del de arriba' : 'Unir con el de arriba'}" aria-label="${e.junto ? 'Separar' : 'Unir'} ${C.esc(e.nombre || `ejercicio ${ei + 1}`)} ${e.junto ? 'del' : 'con el'} de arriba">${ico('unir')}</button>` : ''}`}</div></td>
      ${W.map(w => SEM_CAMPOS.map(([k, , modo]) => `<td>${cel(e, ei, k, w, modo)}</td>`).join('')
        + (ei === g ? `<td class="ser"${tam[g] > 1 ? ` rowspan="${tam[g]}"` : ''}>${cel(e, ei, 'series', w, 'text')}</td>` : '')).join('')}
    </tr>`;
  }).join('');
  return `<div class="tablawrap" data-tb="${bi}"><table class="plan">
    <thead>${n > 1 ? `<tr><th class="fijo" rowspan="2">${cab}</th>${W.map(w => `<th class="sem" colspan="3">Semana ${w + 1}</th>`).join('')}</tr><tr>` : `<tr><th class="fijo">${cab}</th>`}
      ${W.map(() => '<th>KG</th><th>Rep</th><th>Series</th>').join('')}</tr></thead>
    <tbody>${filas || `<tr><td class="fijo"><span class="hint">Sin ejercicios</span></td><td colspan="${n * 3}"></td></tr>`}</tbody>
  </table></div>`;
}

// Hoja de opciones de un ejercicio: se abre tocando su número.
function hojaEjercicio(estado) {
  const h = estado.hoja; if (!h) return '';
  const b = estado.bloques[h.b], e = b?.ejercicios[h.e]; if (!e) return '';
  const bi = h.b, ei = h.e, id = `h-${bi}-${ei}`, total = b.ejercicios.length;
  const at = k => `data-b="${bi}" data-e="${ei}" data-k="${k}"`;
  return `<div class="velo" data-act="cerrar-hoja"></div>
  <div class="hoja" role="dialog" aria-modal="true" aria-labelledby="${id}-t">
    <div class="hojatop"><h2 id="${id}-t">${C.esc(e.nombre || `Ejercicio ${ei + 1}`)}</h2><button type="button" class="btn small" data-act="cerrar-hoja">Listo</button></div>
    <div class="rowbtns">
      <button type="button" class="btn small" data-act="up-ej" data-b="${bi}" data-e="${ei}" ${ei ? '' : 'disabled'}>↑ Subir</button>
      <button type="button" class="btn small" data-act="down-ej" data-b="${bi}" data-e="${ei}" ${ei < total - 1 ? '' : 'disabled'}>↓ Bajar</button>
    </div>
    ${ei ? `<label class="check"><input type="checkbox" data-act="junto" data-b="${bi}" data-e="${ei}" ${e.junto ? 'checked' : ''}><span>Unido al de arriba<br><span class="sub">Superserie, circuito o EMOM: comparten el casillero de series.</span></span></label>` : ''}
    <div class="grid4">
      <div class="field"><label for="${id}-d">Pausa (seg)</label><input id="${id}-d" ${at('descanso')} type="number" inputmode="numeric" min="0" max="900" step="5" value="${C.esc(e.descanso)}"></div>
      <div class="field"><label for="${id}-rpe">RPE</label><input id="${id}-rpe" ${at('rpe')} inputmode="decimal" value="${C.esc(e.rpe)}" placeholder="1 a 10"></div>
      <div class="field"><label for="${id}-rir">RIR</label><input id="${id}-rir" ${at('rir')} inputmode="numeric" value="${C.esc(e.rir)}"></div>
      <div class="field"><label for="${id}-t">Tempo</label><input id="${id}-t" ${at('tempo')} value="${C.esc(e.tempo)}" placeholder="3-1-1"></div>
    </div>
    <div class="chips"><label class="chip"><input type="checkbox" ${at('porLado')} ${e.porLado ? 'checked' : ''}><span>Cada lado</span></label>
      <label class="chip"><input type="checkbox" ${at('dolor')} ${e.dolor ? 'checked' : ''}><span>Escala de dolor</span></label></div>
    ${estado.plantillas.length ? `<div class="field"><label for="${id}-pl">Usar una plantilla de series (cambia todas las semanas)</label><select id="${id}-pl" data-act="plantilla" data-b="${bi}" data-e="${ei}"><option value="">Elegir…</option>${estado.plantillas.map(p => `<option value="${C.esc(p.id)}">${C.esc(p.nombre)}</option>`).join('')}</select></div>` : ''}
    <div class="field"><label for="${id}-com">Comentario para el alumno</label><input id="${id}-com" ${at('comentario')} value="${C.esc(e.comentario)}" autocomplete="off"></div>
    <div class="field"><label for="${id}-v">Link de video</label><input id="${id}-v" ${at('video')} type="url" inputmode="url" value="${C.esc(e.video)}" placeholder="https://"></div>
    ${videoDesplegable(e)}
    <button class="btn ghost" type="button" data-act="del-ej" data-b="${bi}" data-e="${ei}">Quitar ejercicio</button>
  </div>`;
}

function editorBloques(estado) {
  // estado: { bloques, unico, semanas, plantillas, ejLib, bloquesLib, rutinas (de donde también se sacan bloques), hoja, onCambio }
  const n = estado.semanas || 1;
  prepararBloques(estado.bloques, n);
  usarEjercicios(estado.ejLib);
  // estado.solo: se edita un bloque solo (los demás siguen en la sesión, sin mostrarse).
  const solo = estado.solo != null && !!estado.bloques[estado.solo];
  const html = estado.bloques.map((b, bi) => solo && bi !== estado.solo ? '' : `<section class="panel bloque">
      ${tablaBloque(b, bi, n, { titulo: estado.unico ? 'Ejercicios' : '', letra: estado.unico ? '' : letrasDe(estado.bloques)[bi] })}
      <div class="rowbtns"><button class="btn small" type="button" data-act="add-ej" data-b="${bi}">+ Ejercicio</button>
        ${estado.unico ? '' : `${solo ? '' : `<button type="button" class="btn small ghost" data-act="up-b" data-b="${bi}" aria-label="Subir bloque" ${bi ? '' : 'disabled'}>↑</button>
        <button type="button" class="btn small ghost" data-act="down-b" data-b="${bi}" aria-label="Bajar bloque" ${bi < estado.bloques.length - 1 ? '' : 'disabled'}>↓</button>`}
        <button class="btn small" type="button" data-act="guardar-b" data-b="${bi}">Guardar</button>
        <button class="btn small ghost" type="button" data-act="del-b" data-b="${bi}">Quitar</button>`}</div>
    </section>`).join('') + (estado.unico || solo ? '' : `
    <div class="panel sumar">
      <div class="rowbtns">${hayBloques(estado.bloquesLib, estado.rutinas || []) ? '<button class="btn small" type="button" data-act="insertar-b">+ Insertar bloques armados</button>' : ''}
        <button class="btn small${hayBloques(estado.bloquesLib, estado.rutinas || []) ? ' ghost' : ''}" type="button" data-act="add-b">+ Bloque vacío</button></div>
    </div>`) + hojaEjercicio(estado) + `
    <datalist id="r-bloques">${BLOQUES_SUGERIDOS.map(x => `<option value="${C.esc(x)}">`).join('')}</datalist>`;
  return html;
}

const nuevoEj = () => ({ id: C.uid(), nombre: '', series: '', reps: '', carga: '', descanso: 60, video: '' });

// La planilla se maneja como un Excel: flechas para moverse, Enter baja (Shift+Enter sube) y nunca guarda.
// Al llegar a un casillero queda elegido entero: escribir reemplaza. F2 o un segundo clic, para corregir adentro.
function planillaConTeclado(f, alEntrar) {
  let editando = false, recien = false;
  const celda = t => t.matches?.('.plan input[data-e]') ? t : null;
  const ir = t => {
    if (!t) return;
    const wrap = t.closest('.tablawrap'), fijo = t.closest('table').querySelector('.fijo');
    t.focus({ preventScroll: true }); t.select();
    // La columna del nombre queda fija: que no tape el casillero.
    if (!t.closest('.fijo')) {
      const c = t.getBoundingClientRect(), v = wrap.getBoundingClientRect(), izq = v.left + fijo.offsetWidth;
      if (c.left < izq) wrap.scrollLeft -= izq - c.left + 2; else if (c.right > v.right) wrap.scrollLeft += c.right - v.right + 2;
    }
    t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const vertical = (t, d) => {
    const { k, w } = t.dataset, l = [...f.querySelectorAll(`.plan input[data-e][data-k="${k}"]${w === undefined ? '' : `[data-w="${w}"]`}`)];
    ir(l[l.indexOf(t) + d]);
  };
  const horizontal = (t, d) => {
    const { b, e: ei } = t.dataset, fila = [...f.querySelectorAll(`.plan input[data-b="${b}"][data-e]`)];
    // En los ejercicios unidos, el casillero de series es uno solo y está en el primero.
    const de = (k, w) => k === 'series' ? fila.filter(c => c.dataset.k === k && c.dataset.w === w && Number(c.dataset.e) <= Number(ei)).pop()
      : fila.find(c => c.dataset.k === k && c.dataset.w === w && c.dataset.e === ei);
    const n = fila.filter(c => c.dataset.k === 'carga' && c.dataset.e === ei).length;
    const cols = [de('nombre'), ...Array.from({ length: n }, (_, w) => ['carga', 'reps', 'series'].map(k => de(k, String(w)))).flat()];
    ir(cols[cols.indexOf(t) + d]);
  };
  f.addEventListener('focusin', ev => { const t = celda(ev.target); if (!t) return; editando = false; alEntrar(t); });
  f.addEventListener('mousedown', ev => { const t = celda(ev.target); if (t) { recien = document.activeElement !== t; if (!recien) editando = true; } });
  f.addEventListener('mouseup', ev => { const t = celda(ev.target); if (t && recien && !t.readOnly && matchMedia('(pointer: fine)').matches) { t.select(); ev.preventDefault(); } recien = false; });
  f.addEventListener('keydown', ev => {
    const t = ev.target; if (ev.isComposing || t.tagName !== 'INPUT') return;
    const c = celda(t);
    if (ev.key === 'Enter' && t.type !== 'checkbox') {
      ev.preventDefault(); if (!c) return;
      if (c.matches('.ejnom')) elegirEjercicio(c); else vertical(c, ev.shiftKey ? -1 : 1);
      return;
    }
    if (!c || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    if (ev.key === 'F2' && !c.readOnly) { ev.preventDefault(); editando = true; c.setSelectionRange(c.value.length, c.value.length); return; }
    const v = { ArrowUp: -1, ArrowDown: 1 }[ev.key], h = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (v) { ev.preventDefault(); vertical(c, v); }
    else if (h && !editando) { ev.preventDefault(); horizontal(c, h); }
  });
}

// Copia los bloques elegidos (elegirBloques) en B y devuelve el lugar del primero. unaSemana: para una sesión del calendario.
// Si hay un bloque de esa parte todavía sin ejercicios, ocupa su lugar; si no, la entrada en calor va adelante y el resto al final.
export function ponerBloques(B, lista, unaSemana = false) {
  let primero = null; const CALOR = 'Entrada en calor';
  lista.forEach(({ b: o, nombre, parte, lib }) => {
    const nuevo = { id: C.uid(), nombre, ...(lib ? { desdeBloque: lib.id } : {}), ejercicios: limpio(o.ejercicios || []).filter(x => (x.nombre || '').trim()).map(x => ({ ...x, id: C.uid() })) };
    if (unaSemana) nuevo.ejercicios.forEach(e => { Object.assign(e, e.sem?.[0]); delete e.sem; });
    if (nuevo.ejercicios[0]) delete nuevo.ejercicios[0].junto;
    const i = B.findIndex(x => !(x.ejercicios || []).some(e => (e.nombre || '').trim()) && (!(x.nombre || '').trim() || parteDe(x.nombre) === parte));
    if (i >= 0) B.splice(i, 1, nuevo);
    else if (parte === CALOR) { let p = 0; while (B[p] && parteDe(B[p].nombre) === CALOR) p++; B.splice(p, 0, nuevo); }
    else B.push(nuevo);
    primero = primero || nuevo;
    if (lib) { sumarUso('bloques', lib); lib.usos = (lib.usos || 0) + 1; }
  });
  return B.indexOf(primero);
}
export const bloquesPuestos = lista => lista.length === 1 ? `Bloque ${lista[0].nombre} agregado` : `${lista.length} bloques agregados`;

// Conecta los eventos del editor. render(foco) vuelve a dibujar la pantalla.
function conectarEditor(f, estado, render) {
  const B = estado.bloques;
  const redibujar = foco => {
    const sy = scrollY, sx = {}; f.querySelectorAll('.tablawrap').forEach(t => { sx[t.dataset.tb] = t.scrollLeft; });
    render(foco);
    document.querySelectorAll('.tablawrap').forEach(t => { if (sx[t.dataset.tb]) t.scrollLeft = sx[t.dataset.tb]; });
    if (!foco) scrollTo(0, sy);
  };
  const miembros = (b, ei) => { const ejs = B[b].ejercicios, { ini } = grupos(ejs); return ejs.filter((_, i) => ini[i] === ini[ei]); };
  // Une un ejercicio con el de arriba (comparten las series) o lo separa. Si ya tenía otros unidos, van con él.
  const unir = (b, ei, si) => {
    const ejs = B[b].ejercicios; ejs[ei].junto = si;
    if (si) {
      const { ini } = grupos(ejs), base = ejs[ini[ei]], suyos = ejs.filter((_, i) => ini[i] === ini[ei]); suyos.forEach(x => prepararEj(x, estado.semanas));
      // Si el de arriba no tiene series cargadas, valen las del que se une.
      base.sem.forEach((s, w) => { if ((s.series ?? '') === '') s.series = ejs[ei].sem[w]?.series ?? ''; }); base.series = numOTexto(base.sem[0].series);
      suyos.forEach(x => { x.sem.forEach((s, w) => { s.series = base.sem[w]?.series ?? s.series; }); x.series = base.series; });
    }
    redibujar(); estado.onCambio?.();
  };
  // Semanas que acompañan a la 1 mientras se escribe en un casillero: las vacías y las que tenían lo mismo al entrar.
  let sigue = { de: null, l: [] };
  const siguen = t => {
    if (sigue.de !== t) { const { b, e: ei, k } = t.dataset, antes = t.defaultValue; sigue = { de: t, l: [...f.querySelectorAll(`.plan input[data-b="${b}"][data-e="${ei}"][data-k="${k}"][data-w]`)].filter(c => c !== t && (c.value === '' || c.value === antes)) }; }
    return sigue.l;
  };
  planillaConTeclado(f, t => { sigue = { de: null, l: [] }; if (t.dataset.w === '0') { t.defaultValue = t.value; siguen(t); } });
  f.addEventListener('input', ev => {
    const t = ev.target, { b, e: ei, k, w } = t.dataset; if (!k || b === undefined) return;
    const val = t.type === 'checkbox' ? t.checked : k === 'descanso' ? (t.value === '' ? '' : Number(t.value)) : t.value;
    if (ei === undefined) {
      B[b][k] = val;
      // El nombre dice si es la entrada en calor: las letras se acomodan mientras se escribe.
      if (k === 'nombre' && !estado.unico) { const l = letrasDe(B); f.querySelectorAll('.plan .ejn[data-e]').forEach(n => { n.textContent = l[n.dataset.b] + (Number(n.dataset.e) + 1); }); }
      return;
    }
    const e = B[b].ejercicios[ei];
    if (w !== undefined) {
      const lista = k === 'series' ? miembros(b, ei) : [e];
      // Lo que se escribe en la semana 1 se copia en las siguientes, menos en las que ya se cambiaron a mano.
      const copiar = w === '0' ? siguen(t) : [];
      lista.forEach(x => { prepararEj(x, Number(w) + 1); x.sem[w][k] = val; if (w === '0') x[k] = k === 'series' ? numOTexto(val) : val; copiar.forEach(c => { prepararEj(x, Number(c.dataset.w) + 1); x.sem[c.dataset.w][k] = val; }); });
      copiar.forEach(c => { c.value = val; });
    } else e[k] = val;
    if (k === 'nombre' && estado.hoja) { const h = document.querySelector('.hoja h2'); if (h) h.textContent = val || 'Ejercicio'; }
    estado.onCambio?.();
  });
  f.addEventListener('change', ev => {
    const t = ev.target, { act, b, e: ei } = t.dataset;
    if (t.dataset.k === 'nombre' && ei !== undefined) {
      const e = B[b].ejercicios[ei], lib = estado.ejLib.find(x => x.nombre.toLowerCase() === t.value.trim().toLowerCase());
      // Si cambia de ejercicio, el video del anterior no queda pegado (salvo que lo haya puesto el entrenador).
      const antes = e.ejercicioId && estado.ejLib.find(x => x.id === e.ejercicioId); if (antes && antes !== lib && e.video === antes.video) e.video = '';
      if (lib) { e.ejercicioId = lib.id; if (!e.video && lib.video) e.video = lib.video; } else delete e.ejercicioId;
    }
    if (act === 'junto') unir(b, Number(ei), t.checked);
    if (act === 'plantilla' && t.value) {
      const p = estado.plantillas.find(x => x.id === t.value); if (!p) return;
      const e = B[b].ejercicios[ei];
      aplicarPlantilla(e, p);
      if (e.filas?.length) { e.reps = e.filas.map(x => x.reps).join('-'); delete e.filas; }
      e.sem = Array.from({ length: estado.semanas }, () => ({ carga: e.carga, reps: e.reps, series: e.series }));
      sumarUso('plantillas', p); p.usos = (p.usos || 0) + 1;
      redibujar(); estado.onCambio?.(); C.toast(`Plantilla ${p.nombre} aplicada`);
    }
  });
  f.addEventListener('click', ev => {
    const t = ev.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT' || t.type === 'checkbox') return;
    const b = Number(t.dataset.b), ei = Number(t.dataset.e), act = t.dataset.act;
    const mv = (arr, i, d) => { const [x] = arr.splice(i, 1); arr.splice(i + d, 0, x); };
    const ordenar = ejs => { if (ejs[0]) delete ejs[0].junto; };
    if (act === 'hoja') { estado.hoja = { b, e: ei }; redibujar(); }
    if (act === 'cerrar-hoja') { estado.hoja = null; redibujar(); }
    if (act === 'add-ej') { const ejs = B[b].ejercicios; ejs.push(prepararEj(nuevoEj(), estado.semanas)); const s = `#x-${b}-${ejs.length - 1}-n`; render(s); elegirEjercicio(C.$(s)); }
    if (act === 'unir') { const e = B[b].ejercicios[ei]; unir(b, ei, !e.junto); C.toast(e.junto ? 'Unidos: comparten las series' : 'Separados'); }
    // Al quitar el primero de los unidos, el siguiente pasa a encabezarlos (no se pega al de más arriba).
    if (act === 'del-ej') { const ejs = B[b].ejercicios; if (!ejs[ei].junto && ejs[ei + 1]) delete ejs[ei + 1].junto; ejs.splice(ei, 1); ordenar(ejs); estado.hoja = null; redibujar(); estado.onCambio?.(); }
    if (act === 'up-ej' || act === 'down-ej') {
      const ejs = B[b].ejercicios, d = act === 'up-ej' ? -1 : 1; mv(ejs, ei, d); ordenar(ejs);
      estado.hoja = { b, e: ei + d }; redibujar();
    }
    if (act === 'up-b' || act === 'down-b') { mv(B, b, act === 'up-b' ? -1 : 1); redibujar(); }
    if (act === 'insertar-b') elegirBloques(estado.bloquesLib, estado.rutinas || [], lista => {
      const primero = ponerBloques(B, lista);
      redibujar(); estado.onCambio?.(); C.$(`#b-${primero}`)?.scrollIntoView({ block: 'center' });
      C.toast(bloquesPuestos(lista));
    });
    if (act === 'add-b') { B.push({ id: C.uid(), nombre: '', ejercicios: [prepararEj(nuevoEj(), estado.semanas)] }); render(`#b-${B.length - 1}`); }
    if (act === 'del-b') {
      if (B[b].ejercicios.some(x => x.nombre) && !t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Tocá de nuevo para quitar'; return; }
      B.splice(b, 1); if (estado.solo != null) estado.solo = null; redibujar(); estado.onCambio?.();
    }
    if (act === 'guardar-b') {
      const bl = B[b], ejs = cerrarEjs(bl.ejercicios, estado.semanas, false);
      if (!ejs.length) { C.toast('El bloque no tiene ejercicios con nombre'); return; }
      C.busy(t, async () => {
        const nb = await C.store.saveLib('bloques', limpio({ nombre: (bl.nombre || '').trim() || 'Bloque', carpeta: '', tags: [], usos: 1, ejercicios: ejs }));
        estado.bloquesLib.push(nb); bl.desdeBloque = nb.id; C.toast('Guardado en tus bloques (semana 1)'); redibujar();
      });
    }
  });
  f.addEventListener('keydown', ev => { if (ev.key === 'Escape' && estado.hoja) { estado.hoja = null; redibujar(); } });
}

export async function cargarApoyo() {
  const [propios, plantillas, bloquesLib] = await Promise.all([C.store.listLib('ejercicios'), C.store.listLib('plantillas'), C.store.listLib('bloques')]);
  const nombresPropios = new Set(propios.map(x => x.nombre.toLowerCase()));
  await cargarBaseOculta();
  return { ejLib: [...propios, ...baseMia().filter(b => !nombresPropios.has(b.nombre.toLowerCase()))], plantillas, bloquesLib };
}

/* ---------- Bloque ---------- */
// Lo que no hace falta para armar (descripción, carpeta, etiquetas) va plegado, con lo cargado a la vista.
let masAbierto = false;
const masDatos = (cargado, campos, vacio = 'Descripción, carpeta y etiquetas (opcional)') => `<details class="mas" ${masAbierto ? 'open' : ''}><summary>${C.esc(cargado.filter(Boolean).join(' · ') || vacio)}</summary><div class="form inner">${campos}</div></details>`;
const conectarMas = () => { const d = C.view.querySelector('details.mas'); if (d) d.ontoggle = () => { masAbierto = d.open; }; };

export async function viewBloque(id) {
  C.setNav('biblioteca'); C.view.className = 'view armar';
  const volver = back('#/biblioteca/bloques', 'Bloques');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const apoyo = await cargarApoyo();
  let b = id === 'nuevo' ? { nombre: '', carpeta: '', tags: [], nota: '', ejercicios: [nuevoEj(), nuevoEj()] } : apoyo.bloquesLib.find(x => x.id === id);
  if (!b) { C.view.innerHTML = vacio('#/biblioteca/bloques', 'No se encontró ese bloque.'); return; }
  b = limpio(b); b.ejercicios = b.ejercicios?.length ? b.ejercicios : [nuevoEj()];
  const estado = { ...apoyo, bloques: [b], unico: true, semanas: 1, hoja: null, onCambio: () => { const r = C.$('#r-res'); if (r) r.innerHTML = resumenHtml(); } };
  const resumenHtml = () => { const x = resumenRutina({ bloques: [b] }); return `<div class="stat"><b>${x.ejercicios}</b><span>ejercicios</span></div><div class="stat"><b>${x.series}</b><span>series</span></div><div class="stat"><b>${x.minutos}</b><span>min aprox.</span></div>`; };
  function render(foco) {
    C.view.innerHTML = volver + C.head(b.id ? 'Editar bloque' : 'Nuevo bloque', 'Biblioteca') + `
      <form class="form" id="f-bl" novalidate>
        <section class="panel">
          <div class="field"><label for="bl-nombre">Nombre del bloque</label><input id="bl-nombre" value="${C.esc(b.nombre)}" list="r-bloques" placeholder="Ej: Activación tren inferior" autocomplete="off"></div>
          ${masDatos([b.nota, b.carpeta, tagsTxt(b.tags)], `<div class="field"><label for="bl-nota">Indicaciones (opcional)</label><input id="bl-nota" value="${C.esc(b.nota)}" placeholder="Ej: en circuito, 3 vueltas" autocomplete="off"></div>
          <div class="grid2">${campoCarpeta(b, apoyo.bloquesLib)}${campoTags(b)}</div>`, 'Indicaciones, carpeta y etiquetas (opcional)')}
        </section>
        <div class="stats three" id="r-res" aria-live="polite">${resumenHtml()}</div>
        ${editorBloques(estado)}
        <p class="error" id="bl-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar bloque</button>
        ${b.id ? `<button class="btn ghost block" type="button" id="bl-del">Borrar bloque</button>` : ''}
      </form>`;
    const f = C.$('#f-bl');
    ['#bl-nombre', '#bl-nota', '#g-carpeta', '#g-tags'].forEach(s => { C.$(s).oninput = () => { b.nombre = C.$('#bl-nombre').value; b.nota = C.$('#bl-nota').value; leerComunes(b); }; });
    conectarEditor(f, estado, render); conectarMas();
    f.onsubmit = ev => {
      ev.preventDefault();
      const n = { ...b, nombre: b.nombre.trim(), nota: (b.nota || '').trim(), ejercicios: cerrarEjs(b.ejercicios, 1, false) };
      const er = C.$('#bl-err'), fail = t => { er.textContent = t; er.hidden = false; };
      if (!n.nombre) return fail('Poné un nombre al bloque.');
      if (!n.ejercicios.length) return fail('Cargá al menos un ejercicio con nombre.');
      C.busy(f.querySelector('[type=submit]'), async () => { await C.store.saveLib('bloques', limpio(n)); C.toast('Bloque guardado'); location.hash = '#/biblioteca/bloques'; });
    };
    const del = C.$('#bl-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('bloques', b.id); C.toast('Bloque borrado'); location.hash = '#/biblioteca/bloques'; });
    if (foco) { const el = C.$(foco); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}

/* ---------- Rutina: detalle ---------- */
export function categoriaDe(e, ejLib) {
  const lib = ejLib.find(x => x.id === e.ejercicioId) || ejLib.find(x => x.nombre.toLowerCase() === (e.nombre || '').toLowerCase());
  return gruposDe(lib)[0] || SIN_GRUPO;
}
export function torta(conteo) {
  const total = Object.values(conteo).reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const partes = Object.entries(conteo).sort((a, b) => b[1] - a[1]);
  const grad = partes.map(([k, v]) => { const desde = acc; acc += v / total * 360; return `${COLOR_CAT[k] || '#6F7174'} ${desde}deg ${acc}deg`; }).join(', ');
  return `<div class="torta"><div class="dona" style="background:conic-gradient(${grad})" role="img" aria-label="${C.esc(partes.map(([k, v]) => `${k} ${Math.round(v / total * 100)}%`).join(', '))}"></div>
    <ul class="leyenda">${partes.map(([k, v]) => `<li><i style="background:${COLOR_CAT[k] || '#6F7174'}"></i><span class="grow">${C.esc(k)}</span><b>${Math.round(v / total * 100)}%</b></li>`).join('')}</ul></div>`;
}

export async function viewRutina(id, modo) {
  if (id === 'nueva' || modo === 'editar') return editarRutina(id);
  C.setNav('biblioteca'); C.view.className = 'view';
  let volver = back('#/biblioteca/rutinas', 'Rutinas');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const [r, apoyo] = await Promise.all([C.store.getRutina(id), cargarApoyo()]);
  if (!r) { C.view.innerHTML = vacio('#/biblioteca/rutinas', 'No se encontró esa rutina.'); return; }
  volver = back(Carp.hrefCarpeta(r.carpeta), r.carpeta || 'Rutinas');
  const x = resumenRutina(r), conteo = {};
  (r.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => { const c = categoriaDe(e, apoyo.ejLib); conteo[c] = (conteo[c] || 0) + 1; }));
  const principal = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  const prom = (a, b) => b ? Math.round(a / b * 10) / 10 : 0;
  C.view.innerHTML = volver + C.head(r.nombre, r.carpeta || 'Rutina') + `
    ${r.descripcion ? `<p class="hint">${C.esc(r.descripcion)}</p>` : ''}
    <div class="rowbtns"><a class="btn primary" href="#/rutina/${C.esc(r.id)}/editar">Editar</a><button class="btn" type="button" id="r-asig">Asignar</button><button class="btn" type="button" id="r-carp">${ico('carpeta')} ${r.carpeta ? 'Cambiar de carpeta' : 'Guardar en carpeta'}</button><button class="btn ghost" type="button" id="r-dup">Duplicar</button></div>
    ${r.semanas > 1 ? `<p class="hint">${r.semanas} semanas. Deslizá la tabla al costado para ver cada semana.</p>` : ''}
    ${(r.bloques || []).map((b, i) => { prepararBloques([b], r.semanas || 1); const notas = (b.ejercicios || []).filter(e => e.comentario || e.video);
      return `<section class="panel bloque">${tablaBloque(b, i, r.semanas || 1, { ro: true, letra: letrasDe(r.bloques)[i] })}
      ${notas.length ? `<ul class="ejlist">${notas.map(e => `<li><span class="name">${C.esc(e.nombre)}</span>${e.comentario ? `<span class="sub">“${C.esc(e.comentario)}”</span>` : ''}${videoDesplegable(e)}</li>`).join('')}</ul>` : ''}</section>`; }).join('')}
    <div class="stats four">
      <div class="stat"><b>${x.bloques}</b><span>bloques</span></div><div class="stat"><b>${x.ejercicios}</b><span>ejercicios</span></div>
      <div class="stat"><b>${x.minutos}</b><span>min aprox.</span></div><div class="stat"><b class="txt">${C.esc(principal)}</b><span>agrupación principal</span></div>
    </div>
    <div class="stats three">
      <div class="stat"><b>${x.series}</b><span>series · ${prom(x.series, x.ejercicios)} por ej.</span></div>
      <div class="stat"><b>${x.reps}</b><span>reps · ${prom(x.reps, x.series)} por serie</span></div>
      <div class="stat"><b>${x.rpe ?? '—'}</b><span>RPE promedio</span></div>
    </div>
    ${x.ejercicios ? `<section class="panel"><h2>Tipo de trabajo</h2>${torta(conteo)}
      ${conteo[SIN_GRUPO] ? `<p class="hint">"Sin agrupación": ejercicios que no están en tu biblioteca ni en la base, o que no tienen agrupación (movilidad, carrera, cardio).</p>` : ''}</section>` : ''}
`;
  C.$('#r-asig').onclick = () => C.goCalendario(r.id);
  C.$('#r-carp').onclick = ev => C.busy(ev.currentTarget, () => Carp.moverRutina(r));
  C.$('#r-dup').onclick = ev => C.busy(ev.target, async () => {
    const { id: _, creado, usos, ejemplo, ...datos } = r;
    const n = await C.store.saveRutina(limpio({ ...datos, nombre: `${r.nombre} (copia)` }));
    C.toast('Rutina duplicada'); location.hash = `#/rutina/${n.id}/editar`;
  });
}

/* ---------- Rutina: editor ---------- */
async function editarRutina(id) {
  C.setNav('biblioteca'); C.view.className = 'view armar';
  const volver = back(id === 'nueva' ? Carp.hrefCarpeta(Carp.carpetaAbierta()) : `#/rutina/${id}`, id === 'nueva' ? 'Rutinas' : 'Detalle');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const nb = nombre => ({ id: C.uid(), nombre, ejercicios: [nuevoEj()] });
  const [todas, apoyo, datosCarp] = await Promise.all([C.store.listRutinas(), cargarApoyo(), Carp.cargarCarpetas()]);
  let r = id === 'nueva' ? { nombre: '', descripcion: '', carpeta: Carp.carpetaAbierta(), tags: [], semanas: 4, bloques: [nb('Entrada en calor'), nb('Desarrollo')] } : todas.find(x => x.id === id) || await C.store.getRutina(id);
  if (!r) { C.view.innerHTML = vacio('#/biblioteca/rutinas', 'No se encontró esa rutina.'); return; }
  r = limpio(r); r.bloques = r.bloques || []; r.semanas = r.semanas || 1;
  // Suma a las sugerencias los ejercicios ya escritos en otras rutinas.
  const conocidos = new Set(apoyo.ejLib.map(x => x.nombre.toLowerCase()));
  todas.forEach(t => (t.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => { if (e.nombre && !conocidos.has(e.nombre.toLowerCase())) { conocidos.add(e.nombre.toLowerCase()); apoyo.ejLib.push({ id: '', nombre: e.nombre }); } })));
  const resumenHtml = () => { const x = resumenRutina(r); return `<div class="stat"><b>${x.series}</b><span>series</span></div><div class="stat"><b>${x.reps}</b><span>reps</span></div><div class="stat"><b>${x.minutos}</b><span>min${r.semanas > 1 ? ' · sem 1' : ''}</span></div>`; };
  const estado = { ...apoyo, rutinas: todas.filter(t => t.id !== r.id), bloques: r.bloques, unico: false, semanas: r.semanas, hoja: null, onCambio: () => { const e = C.$('#r-res'); if (e) e.innerHTML = resumenHtml(); } };

  function render(foco) {
    C.view.innerHTML = volver + C.head(r.id ? 'Editar rutina' : 'Nueva rutina', 'Biblioteca') + `
      <form class="form" id="f-rut" novalidate>
        <section class="panel">
          <div class="fila1"><div class="field"><label for="r-nombre">Nombre de la rutina</label><input id="r-nombre" value="${C.esc(r.nombre)}" placeholder="Ej: Fuerza tren inferior" autocomplete="off"></div>
          <div class="field corto"><label for="r-sem">Semanas</label><select id="r-sem">${[1, 2, 3, 4, 5, 6, 8].map(k => `<option value="${k}" ${k === r.semanas ? 'selected' : ''}>${k}</option>`).join('')}</select></div></div>
          ${Carp.ubicacionHtml(r.carpeta, todas, datosCarp)}
          ${masDatos([r.descripcion, tagsTxt(r.tags)], `<div class="field"><label for="r-desc">Descripción (opcional)</label><textarea id="r-desc" class="short" placeholder="Para quién es, qué se busca">${C.esc(r.descripcion)}</textarea></div>
          ${campoTags(r)}`, 'Descripción y etiquetas (opcional)')}
        </section>
        <div class="stats three" id="r-res" aria-live="polite">${resumenHtml()}</div>
        ${editorBloques(estado)}
        <p class="error" id="r-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar rutina</button>
        ${r.id ? `<button class="btn ghost block" type="button" id="r-del">Borrar rutina</button>` : ''}
      </form>`;
    const f = C.$('#f-rut');
    Carp.conectarUbicacion(todas, datosCarp, v => { r.carpeta = v; });
    ['#r-nombre', '#r-desc', '#g-tags'].forEach(s => { C.$(s).oninput = () => { r.nombre = C.$('#r-nombre').value; r.descripcion = C.$('#r-desc').value; leerComunes(r); }; });
    conectarEditor(f, estado, render); conectarMas();
    C.$('#r-sem').onchange = ev => { r.semanas = estado.semanas = Number(ev.target.value); const sy = scrollY; render(); scrollTo(0, sy); };
    f.onsubmit = ev => {
      ev.preventDefault();
      const err = C.$('#r-err'), fail = t => { err.textContent = t; err.hidden = false; };
      const n = { ...r, nombre: r.nombre.trim(), descripcion: (r.descripcion || '').trim(), semanas: r.semanas,
        bloques: r.bloques.map(b => ({ ...b, nombre: (b.nombre || '').trim() || 'Bloque', ejercicios: cerrarEjs(b.ejercicios, r.semanas) })).filter(b => b.ejercicios.length) };
      if (!n.nombre) { fail('Poné un nombre a la rutina.'); C.$('#r-nombre').focus(); return; }
      if (!n.bloques.length) return fail('Cargá al menos un ejercicio con nombre.');
      C.busy(f.querySelector('[type=submit]'), async () => { const s = await C.store.saveRutina(limpio(n)); C.toast('Rutina guardada'); location.hash = `#/rutina/${s.id}`; });
    };
    const del = C.$('#r-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar la rutina', async () => { await C.store.deleteRutina(r.id); C.toast('Rutina borrada'); location.hash = Carp.hrefCarpeta(r.carpeta); });
    if (foco) { const el = C.$(foco); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}

/* ---------- Sesión del calendario en planilla: la de un grupo o equipo, o un bloque solo ---------- */
// s: { fecha, rutina }; guardar(rutina) guarda para todos los integrantes; solo: el bloque que se abre (sin él, todos).
export async function planillaCalendario({ s, nombre, volverHref, nota, guardar, solo = null }) {
  C.setNav('calendario'); C.view.className = 'view wide armar';
  const volver = back(volverHref, 'Calendario'); C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const [apoyo, todas] = await Promise.all([cargarApoyo(), C.store.listRutinas()]);
  const r = limpio(s.rutina || {}); r.nombre = r.nombre || ''; r.bloques = r.bloques?.length ? r.bloques : [{ id: C.uid(), nombre: '', ejercicios: [nuevoEj()] }];
  if (solo != null && r.bloques[solo] && !r.bloques[solo].ejercicios?.length) r.bloques[solo].ejercicios = [nuevoEj()];
  const conocidos = new Set(apoyo.ejLib.map(x => x.nombre.toLowerCase()));
  r.bloques.forEach(b => (b.ejercicios || []).forEach(e => { if (e.nombre && !conocidos.has(e.nombre.toLowerCase())) { conocidos.add(e.nombre.toLowerCase()); apoyo.ejLib.push({ id: '', nombre: e.nombre }); } }));
  const resumenHtml = () => { const x = resumenRutina(r); return `<div class="stat"><b>${x.ejercicios}</b><span>ejercicios</span></div><div class="stat"><b>${x.series}</b><span>series</span></div><div class="stat"><b>${x.minutos}</b><span>min aprox.</span></div>`; };
  const estado = { ...apoyo, rutinas: todas, bloques: r.bloques, solo: r.bloques[solo] ? solo : null, unico: false, semanas: 1, hoja: null, onCambio: () => { const e = C.$('#s-res'); if (e) e.innerHTML = resumenHtml(); } };
  const deUno = estado.solo != null;
  function render(foco) {
    C.view.innerHTML = volver + C.head(fechaLargaB(s.fecha), nombre) + `
      <form class="form" id="f-ses" novalidate>
        ${estado.solo != null ? `<section class="panel"><div class="field"><label for="s-bloque">Nombre del bloque</label><input id="s-bloque" value="${C.esc(r.bloques[estado.solo].nombre)}" list="r-bloques" placeholder="Ej: Entrada en calor" autocomplete="off"></div></section>`
          : `<section class="panel"><div class="field"><label for="s-nombre">Nombre de la sesión</label><input id="s-nombre" value="${C.esc(r.nombre)}" placeholder="Ej: Fuerza tren inferior" autocomplete="off"></div></section>
        <div class="stats three" id="s-res" aria-live="polite">${resumenHtml()}</div>`}
        ${editorBloques(estado)}
        ${estado.solo != null && r.bloques.length > 1 ? '<button class="btn block" type="button" id="s-todos">Ver toda la sesión</button>' : ''}
        <p class="error" id="s-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar cambios</button><p class="hint">${C.esc(nota)}</p>
      </form>`;
    const f = C.$('#f-ses');
    if (estado.solo != null) {
      // El nombre se puede cambiar arriba o en la planilla: los dos casilleros van a la par.
      const n = C.$('#s-bloque'), p = C.$(`#b-${estado.solo}`);
      n.oninput = () => { p.value = n.value; p.dispatchEvent(new Event('input', { bubbles: true })); };
      p.addEventListener('input', () => { if (n.value !== p.value) n.value = p.value; });
      const t = C.$('#s-todos'); if (t) t.onclick = () => { estado.solo = null; render(); scrollTo(0, 0); };
    } else C.$('#s-nombre').oninput = ev => { r.nombre = ev.target.value; };
    conectarEditor(f, estado, render);
    f.onsubmit = ev => {
      ev.preventDefault();
      const err = C.$('#s-err'), bloques = r.bloques.map(b => ({ ...b, nombre: (b.nombre || '').trim() || (deUno ? '' : 'Bloque'), ejercicios: cerrarEjs(b.ejercicios, 1, false) })).filter(b => deUno || b.ejercicios.length);
      if (!deUno && !bloques.length) { err.textContent = 'Cargá al menos un ejercicio con nombre.'; err.hidden = false; return; }
      C.busy(f.querySelector('[type=submit]'), async () => { await guardar(limpio({ ...r, nombre: r.nombre.trim() || 'Sesión', bloques })); C.toast(deUno ? 'Bloque guardado' : 'Sesión guardada'); location.hash = volverHref; });
    };
    if (foco) { const el = C.$(foco); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}

/* ---------- Sesión de un día (desde el calendario del alumno) ----------
   Se arma en el mismo formato planilla, con una sola semana. Se guarda como asignación
   del alumno en esa fecha (la rutina va copiada adentro). */
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_L = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const fechaLargaB = iso => { const d = parseISO(iso); return `${DIAS_L[d.getDay()]} ${d.getDate()} de ${MESES_L[d.getMonth()]}`; };

export async function viewSesion(alumnoId, fechaIso, asigId) {
  C.setNav('calendario'); C.view.className = 'view wide armar';
  const volverHref = `#/calendario/${encodeURIComponent(alumnoId)}`, volver = back(volverHref, 'Calendario');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso || '')) { C.view.innerHTML = volver + `<div class="empty"><p>Fecha no válida.</p></div>`; return; }
  const [alumno, asigs, apoyo, todas, datosCarp] = await Promise.all([C.store.getAlumno(alumnoId), C.store.listAsignaciones(alumnoId), cargarApoyo(), C.store.listRutinas(), Carp.cargarCarpetas()]);
  if (!alumno) { C.view.innerHTML = volver + `<div class="empty"><p>No se encontró ese alumno.</p></div>`; return; }
  const nueva = asigId === 'nueva', asig = nueva ? null : asigs.find(x => x.id === asigId);
  if (!nueva && !asig) { C.view.innerHTML = volver + `<div class="empty"><p>No se encontró esa sesión.</p></div>`; return; }
  const nb = nombre => ({ id: C.uid(), nombre, ejercicios: [nuevoEj()] });
  const r = nueva ? { nombre: '', bloques: [nb('Entrada en calor'), nb('Desarrollo')] } : limpio(asig.rutina || { nombre: '', bloques: [] });
  r.bloques = r.bloques || [];
  const conocidos = new Set(apoyo.ejLib.map(x => x.nombre.toLowerCase()));
  todas.forEach(t => (t.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => { if (e.nombre && !conocidos.has(e.nombre.toLowerCase())) { conocidos.add(e.nombre.toLowerCase()); apoyo.ejLib.push({ id: '', nombre: e.nombre }); } })));
  const suya = Carp.carpetaDeAlumno(alumno, datosCarp.regs);
  let repetir = 1, aBiblioteca = false, carpeta = suya;
  const resumenHtml = () => { const x = resumenRutina(r); return `<div class="stat"><b>${x.ejercicios}</b><span>ejercicios</span></div><div class="stat"><b>${x.series}</b><span>series</span></div><div class="stat"><b>${x.minutos}</b><span>min aprox.</span></div>`; };
  // El resto de la semana (lunes a domingo) de este alumno, al costado, para no repetir ejercicios.
  const lunes = lunesDe(fechaIso), domingo = addDays(lunes, 6), nN = t => String(t || '').trim().toLowerCase();
  const otras = asigs.filter(x => x.fecha >= lunes && x.fecha <= domingo && x.fecha !== fechaIso).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const diaC = iso => { const d = parseISO(iso); return `${DIAS_L[d.getDay()].slice(0, 3).toLowerCase()} ${d.getDate()}`; };
  const COLB = ['#E66923', '#4FB286', '#5B9BD5', '#DBA74F', '#A77BD6', '#9A9DA3'];
  const enOtros = () => { const m = new Map(); otras.forEach(x => (x.rutina?.bloques || []).forEach(b => (b.ejercicios || []).forEach(e => { const k = nN(e.nombre); if (!k) return; const l = m.get(k) || []; if (!l.includes(x.fecha)) l.push(x.fecha); m.set(k, l); }))); return m; };
  const repes = enOtros();
  const semanaHtml = () => {
    const actuales = new Set(r.bloques.flatMap(b => (b.ejercicios || []).map(e => nN(e.nombre))).filter(Boolean));
    let n = 0;
    const dias = [...new Set(otras.map(x => x.fecha))].map(f => `<section class="odia"><p class="ofecha">${C.esc(diaC(f))}</p>
      ${otras.filter(x => x.fecha === f).map(x => `<p class="onom">${C.esc(x.rutina?.nombre || 'Sesión')}</p><ul>${(x.rutina?.bloques || []).flatMap((b, bi) => (b.ejercicios || []).map(e => {
        const rep = actuales.has(nN(e.nombre)); if (rep) n++;
        return `<li style="--bc:${COLB[bi % COLB.length]}" class="${rep ? 'rep' : ''}"><span class="en">${C.esc(e.nombre)}</span><span class="ep">${C.esc(e.series !== '' && !isNaN(Number(e.series)) ? `${e.series}×${e.reps ?? ''}` : [e.series, e.reps].filter(Boolean).join(' '))}</span></li>`;
      })).join('') || '<li><span class="en">Sin ejercicios</span></li>'}</ul>`).join('')}</section>`).join('');
    return `<h3>El resto de la semana</h3>
      ${otras.length ? `${n ? `<p class="aviso">${ico('alerta')} ${n === 1 ? 'Un ejercicio se repite' : `${n} ejercicios se repiten`} con este día (en dorado).</p>` : '<p class="hint">Ningún ejercicio de este día se repite en la semana.</p>'}<div class="otros">${dias}</div>`
        : '<p class="hint">No hay otras sesiones esta semana.</p>'}`;
  };
  // Marca en dorado, en la planilla, los ejercicios que ya están otro día de la semana.
  const marcar = () => C.view.querySelectorAll('input.ejnom').forEach(i => {
    const d = repes.get(nN(i.value)); i.classList.toggle('rep', !!d); i.title = d ? `También el ${d.map(diaC).join(' y el ')}` : '';
  });
  const estado = { ...apoyo, rutinas: todas, bloques: r.bloques, unico: false, semanas: 1, hoja: null, onCambio: () => {
    const e = C.$('#s-res'); if (e) e.innerHTML = resumenHtml();
    const w = C.$('#s-sem'); if (w) w.innerHTML = semanaHtml();
    marcar();
  } };

  function render(foco) {
    C.view.innerHTML = volver + C.head(fechaLargaB(fechaIso), alumno.nombre) + `
      <div class="sesgrid"><aside class="panel dsem ssem" id="s-sem" aria-live="polite">${semanaHtml()}</aside>
      <form class="form" id="f-ses" novalidate>
        <section class="panel">
          <div class="field"><label for="s-nombre">Nombre de la sesión</label><input id="s-nombre" value="${C.esc(r.nombre)}" placeholder="Ej: Fuerza tren inferior" autocomplete="off"></div>
          ${nueva ? `<div class="field"><label for="s-rep">Repetir</label><select id="s-rep">${[1, 2, 3, 4, 6, 8].map(k => `<option value="${k}" ${k === repetir ? 'selected' : ''}>${k === 1 ? 'Solo este día' : `El mismo día durante ${k} semanas`}</option>`).join('')}</select></div>` : ''}
          <label class="check"><input type="checkbox" id="s-lib" ${aBiblioteca ? 'checked' : ''}><span>Guardarla también en mi biblioteca</span></label>
          <div id="s-ubic" ${aBiblioteca ? '' : 'hidden'}>${Carp.ubicacionHtml(carpeta, todas, datosCarp)}</div>
        </section>
        <div class="stats three" id="s-res" aria-live="polite">${resumenHtml()}</div>
        ${editorBloques(estado)}
        <p class="error" id="s-err" hidden></p>
        <button class="btn primary block" type="submit">${nueva ? 'Guardar sesión' : 'Guardar cambios'}</button>
        ${nueva ? '' : `<p class="hint">Los cambios son solo para esta sesión de ${C.esc(alumno.nombre)}; la rutina de la biblioteca no cambia.</p><button class="btn ghost block" type="button" id="s-del">Quitar sesión</button>`}
      </form></div>`;
    const f = C.$('#f-ses');
    C.$('#s-nombre').oninput = ev => { r.nombre = ev.target.value; };
    C.$('#s-lib').onchange = ev => { aBiblioteca = ev.target.checked; C.$('#s-ubic').hidden = !aBiblioteca; };
    Carp.conectarUbicacion(todas, datosCarp, v => { carpeta = v; });
    const rep = C.$('#s-rep'); if (rep) rep.onchange = ev => { repetir = Number(ev.target.value); };
    conectarEditor(f, estado, render);
    marcar();
    f.onsubmit = ev => {
      ev.preventDefault();
      const err = C.$('#s-err'), fail = t => { err.textContent = t; err.hidden = false; };
      const bloques = r.bloques.map(b => ({ ...b, nombre: (b.nombre || '').trim() || 'Bloque', ejercicios: cerrarEjs(b.ejercicios, 1, false) })).filter(b => b.ejercicios.length);
      if (!bloques.length) return fail('Cargá al menos un ejercicio con nombre.');
      const nombre = r.nombre.trim() || 'Sesión', copia = limpio({ nombre, bloques });
      C.busy(f.querySelector('[type=submit]'), async () => {
        let rutinaId = asig?.rutinaId || '';
        if (aBiblioteca) {
          const g = await C.store.saveRutina(limpio({ nombre, descripcion: '', carpeta, tags: [], semanas: 1, bloques }));
          rutinaId = g.id;
          if (carpeta.split(' / ')[0] === suya) await Carp.asegurarCarpeta(suya, alumno.id).catch(e => console.error(e));
        }
        if (nueva) {
          const ya = new Set(asigs.map(x => x.fecha + '|' + (x.rutina?.nombre || '')));
          const fechas = Array.from({ length: repetir }, (_, k) => addDays(fechaIso, 7 * k)).filter((d, k) => !k || !ya.has(d + '|' + nombre));
          await C.store.addAsignaciones(alumnoId, fechas.map(fecha => ({ fecha, rutinaId, rutina: copia, estado: 'pendiente' })));
          C.toast(fechas.length > 1 ? `Sesión cargada en ${fechas.length} días` : 'Sesión guardada');
        } else {
          await C.store.updateAsignacion(alumnoId, { ...asig, rutinaId, rutina: copia, ...(asig.lote ? { adaptada: true } : {}) }); // la copia de un grupo editada sola queda adaptada
          C.toast('Sesión guardada');
        }
        location.hash = volverHref;
      });
    };
    const del = C.$('#s-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para quitar la sesión', async () => { await C.store.deleteAsignacion(alumnoId, asig.id); C.toast('Sesión quitada'); location.hash = volverHref; });
    if (foco) { const el = C.$(foco); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}

/* ---------- Programa ---------- */
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export async function viewPrograma(id) {
  C.setNav('biblioteca'); C.view.className = 'view';
  const volver = back('#/biblioteca/programas', 'Programas');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const [rutinas, programas] = await Promise.all([C.store.listRutinas(), C.store.listLib('programas')]);
  let p = id === 'nuevo' ? { nombre: '', categoria: '', descripcion: '', carpeta: '', tags: [], porSemana: 3, semanas: [['', '', '']] } : programas.find(x => x.id === id);
  if (!p) { C.view.innerHTML = vacio('#/biblioteca/programas', 'No se encontró ese programa.'); return; }
  p = limpio(p); p.semanas = p.semanas?.length ? p.semanas : [[]];
  // Firestore no guarda listas dentro de listas: cada semana se guarda como { dias: [...] }.
  p.semanas = p.semanas.map(s => Array.isArray(s) ? s : (s.dias || []));
  const ajustar = () => { p.semanas = p.semanas.map(s => Array.from({ length: p.porSemana }, (_, i) => s[i] || '')); };
  ajustar();
  let alumnos = null, diasSel = [0, 2, 4].slice(0, p.porSemana), inicio = '';
  { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); inicio = toISO(d); }

  async function render() {
    if (p.id && !alumnos) { try { alumnos = await C.store.listAlumnos(); } catch (e) { alumnos = []; } }
    const opts = sel => `<option value="">Descanso / sin rutina</option>${rutinas.map(r => `<option value="${C.esc(r.id)}" ${r.id === sel ? 'selected' : ''}>${C.esc(r.nombre)}</option>`).join('')}`;
    const total = p.semanas.flat().filter(Boolean).length;
    C.view.innerHTML = volver + C.head(p.id ? p.nombre || 'Programa' : 'Nuevo programa', 'Programa') + `
      <form class="form" id="f-pr" novalidate>
        <section class="panel">
          <div class="field"><label for="pr-nombre">Nombre</label><input id="pr-nombre" data-k="nombre" value="${C.esc(p.nombre)}" placeholder="Ej: Fuerza base 4 semanas" autocomplete="off"></div>
          <div class="grid2">
            <div class="field"><label for="pr-cat">Categoría</label><select id="pr-cat" data-k="categoria"><option value="">Sin categoría</option>${CATEGORIAS.map(c => `<option ${c === p.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
            <div class="field"><label for="pr-ps">Entrenamientos por semana</label><select id="pr-ps" data-act="ps">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === p.porSemana ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label for="pr-desc">Descripción</label><textarea id="pr-desc" class="short" data-k="descripcion" placeholder="Para quién es y qué busca">${C.esc(p.descripcion)}</textarea></div>
          <div class="grid2">${campoCarpeta(p, programas)}${campoTags(p)}</div>
        </section>
        ${!rutinas.length ? `<p class="notice">Primero armá algunas rutinas: el programa se arma eligiendo una rutina para cada entrenamiento.</p>` : ''}
        ${p.semanas.map((s, w) => `<section class="panel">
          <div class="semhead"><h2>Semana ${w + 1}</h2>${w ? `<button class="btn small ghost" type="button" data-act="copiar" data-w="${w}">Igual a la anterior</button>` : ''}</div>
          ${s.map((rid, d) => `<div class="field"><label for="pr-${w}-${d}">Entrenamiento ${d + 1}</label><select id="pr-${w}-${d}" data-w="${w}" data-d="${d}">${opts(rid)}</select></div>`).join('')}
          ${p.semanas.length > 1 ? `<button class="linkbtn danger" type="button" data-act="del-w" data-w="${w}">Quitar semana</button>` : ''}
        </section>`).join('')}
        <button class="btn block" type="button" data-act="add-w">+ Agregar semana</button>
        <p class="error" id="pr-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar programa</button>
        ${p.id ? `<button class="btn ghost block" type="button" id="pr-del">Borrar programa</button>` : ''}
      </form>
      ${p.id ? `<section class="panel" id="pr-asignar">
        <h2>Asignar a un alumno</h2>
        ${!alumnos.length ? `<p class="hint">Todavía no tenés alumnos.</p>` : `
        <div class="field"><label for="pa-al">Alumno</label><select id="pa-al">${alumnos.map(a => `<option value="${C.esc(a.id)}">${C.esc(a.nombre)}</option>`).join('')}</select></div>
        <div class="field"><label for="pa-ini">Empieza la semana del</label><input id="pa-ini" type="date" value="${inicio}"></div>
        <fieldset class="share"><legend>Qué días entrena (elegí ${p.porSemana})</legend>
          <div class="chips">${DIAS_CORTOS.map((d, i) => `<label class="chip"><input type="checkbox" name="pa-dia" value="${i}" ${diasSel.includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
        <p class="error" id="pa-err" hidden></p>
        <button class="btn primary block" type="button" id="pa-go" ${total ? '' : 'disabled'}>Asignar ${plural(total, 'entrenamiento', 'entrenamientos')}</button>
        <p class="hint">Se guarda una copia de cada rutina en el calendario del alumno, como cuando asignás desde el calendario.</p>`}
      </section>` : `<p class="hint">Guardá el programa para poder asignarlo a un alumno.</p>`}`;
    const f = C.$('#f-pr');
    f.oninput = ev => { const t = ev.target; if (t.dataset.k) p[t.dataset.k] = t.value; };
    ['#g-carpeta', '#g-tags'].forEach(s => { C.$(s).addEventListener('input', () => leerComunes(p)); });
    f.onchange = ev => {
      const t = ev.target;
      if (t.dataset.w !== undefined && t.dataset.d !== undefined) { p.semanas[t.dataset.w][t.dataset.d] = t.value; refrescarBoton(); }
      if (t.dataset.act === 'ps') { p.porSemana = Number(t.value); ajustar(); diasSel = diasSel.slice(0, p.porSemana); const sy = scrollY; render().then(() => scrollTo(0, sy)); }
    };
    f.onclick = ev => {
      const t = ev.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT') return;
      const w = Number(t.dataset.w), sy = scrollY;
      if (t.dataset.act === 'add-w') { p.semanas.push([...p.semanas[p.semanas.length - 1]]); render().then(() => { const el = C.$(`#pr-${p.semanas.length - 1}-0`); if (el) el.scrollIntoView({ block: 'center' }); }); }
      if (t.dataset.act === 'copiar') { p.semanas[w] = [...p.semanas[w - 1]]; render().then(() => scrollTo(0, sy)); }
      if (t.dataset.act === 'del-w') { p.semanas.splice(w, 1); render().then(() => scrollTo(0, sy)); }
    };
    f.onsubmit = ev => {
      ev.preventDefault();
      const er = C.$('#pr-err');
      if (!p.nombre.trim()) { er.textContent = 'Poné un nombre al programa.'; er.hidden = false; return; }
      C.busy(f.querySelector('[type=submit]'), async () => {
        const datos = limpio({ ...p, nombre: p.nombre.trim(), semanas: p.semanas.map(dias => ({ dias })) });
        const s = await C.store.saveLib('programas', datos);
        C.toast('Programa guardado');
        if (!p.id) location.hash = `#/programa/${s.id}`; else { p.nombre = datos.nombre; render(); }
      });
    };
    const del = C.$('#pr-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('programas', p.id); C.toast('Programa borrado'); location.hash = '#/biblioteca/programas'; });
    function refrescarBoton() { const b = C.$('#pa-go'), n = p.semanas.flat().filter(Boolean).length; if (b) { b.disabled = !n; b.textContent = `Asignar ${plural(n, 'entrenamiento', 'entrenamientos')}`; } }
    const go = C.$('#pa-go');
    if (go) {
      C.$('#pa-ini').onchange = ev => { inicio = ev.target.value; };
      C.view.querySelectorAll('input[name="pa-dia"]').forEach(i => i.onchange = () => { diasSel = [...C.view.querySelectorAll('input[name="pa-dia"]:checked')].map(x => Number(x.value)); });
      go.onclick = () => {
        const er = C.$('#pa-err'), fail = t => { er.textContent = t; er.hidden = false; }; er.hidden = true;
        if (diasSel.length !== p.porSemana) return fail(`Elegí ${plural(p.porSemana, 'día', 'días')} de la semana (marcaste ${diasSel.length}).`);
        if (!inicio) return fail('Elegí cuándo empieza.');
        const alumnoId = C.$('#pa-al').value, dias = [...diasSel].sort((a, b) => a - b), lunes = lunesDe(inicio), items = [];
        p.semanas.forEach((s, w) => dias.forEach((dia, i) => {
          const rut = rutinas.find(r => r.id === s[i]); if (!rut) return;
          const fecha = addDays(lunes, w * 7 + dia); if (fecha < inicio) return;
          items.push({ fecha, rutinaId: rut.id, rutina: rutinaDeSemana(rut, w), estado: 'pendiente', programa: { id: p.id, nombre: p.nombre, semana: w + 1 } });
        }));
        if (!items.length) return fail('No quedó ningún entrenamiento para asignar desde esa fecha.');
        C.busy(go, async () => {
          await C.store.addAsignaciones(alumnoId, items);
          sumarUso('programas', p); p.usos = (p.usos || 0) + 1;
          const al = alumnos.find(a => a.id === alumnoId);
          C.toast(`${plural(items.length, 'entrenamiento asignado', 'entrenamientos asignados')} a ${al?.nombre || 'el alumno'}`);
          location.hash = `#/calendario/${alumnoId}`;
        });
      };
    }
  }
  render();
}

/* ---------- Cuestionario ---------- */
export async function viewCuestionario(id) {
  C.setNav('biblioteca'); C.view.className = 'view';
  const volver = back('#/biblioteca/cuestionarios', 'Cuestionarios');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const todos = await C.store.listLib('cuestionarios');
  let q = id === 'nuevo' ? { nombre: '', carpeta: '', tags: [], descripcion: '', preguntas: Object.keys(PREGUNTAS_BASE).map(k => ({ id: k, base: k, activa: ['sueno', 'dolor', 'cansancio', 'estres', 'energia'].includes(k) })) }
    : todos.find(x => x.id === id);
  if (!q) { C.view.innerHTML = vacio('#/biblioteca/cuestionarios', 'No se encontró ese cuestionario.'); return; }
  q = limpio(q);
  // Suma las preguntas base que falten (por si se agregan nuevas a la app).
  Object.keys(PREGUNTAS_BASE).forEach(k => { if (!q.preguntas.some(p => p.base === k)) q.preguntas.push({ id: k, base: k, activa: false }); });
  let vista = false;
  const texto = p => p.base ? PREGUNTAS_BASE[p.base][0] : p.texto;
  const tipo = p => p.base ? PREGUNTAS_BASE[p.base][1] : p.tipo;
  const control = (p, i) => {
    const t = tipo(p);
    if (t === 'escala5' || t === 'escala10') { const ini = t === 'escala5' ? 1 : 0, fin = t === 'escala5' ? 5 : 10; return `<div class="escala">${Array.from({ length: fin - ini + 1 }, (_, k) => `<span>${ini + k}</span>`).join('')}</div>`; }
    if (t === 'sino') return `<div class="escala"><span>Sí</span><span>No</span></div>`;
    return `<input disabled placeholder="${t === 'numero' ? 'Número' : 'Respuesta'}" aria-label="Respuesta ${i + 1}">`;
  };
  function render() {
    const activas = q.preguntas.filter(p => p.activa !== false);
    C.view.innerHTML = volver + C.head(q.id ? 'Editar cuestionario' : 'Nuevo cuestionario', 'Biblioteca') + `
      <div class="seg" role="group" aria-label="Modo"><button type="button" data-vista="0" aria-pressed="${!vista}">Editar</button><button type="button" data-vista="1" aria-pressed="${vista}">Cómo lo ve el alumno</button></div>
      ${vista ? `<section class="panel"><h2>${C.esc(q.nombre || 'Cuestionario')}</h2>${q.descripcion ? `<p class="hint">${C.esc(q.descripcion)}</p>` : ''}
        ${activas.map((p, i) => `<div class="preg"><p><b>${i + 1}.</b> ${C.esc(texto(p))}</p>${control(p, i)}</div>`).join('') || '<p class="hint">No hay preguntas activas.</p>'}</section>` : `
      <form class="form" id="f-cu" novalidate>
        <section class="panel">
          <div class="field"><label for="cu-nombre">Nombre</label><input id="cu-nombre" data-k="nombre" value="${C.esc(q.nombre)}" placeholder="Ej: Wellness diario" autocomplete="off"></div>
          <div class="field"><label for="cu-desc">Mensaje para el alumno (opcional)</label><input id="cu-desc" data-k="descripcion" value="${C.esc(q.descripcion)}" placeholder="Ej: Completalo antes de entrenar" autocomplete="off"></div>
          <div class="grid2">${campoCarpeta(q, todos)}${campoTags(q)}</div>
        </section>
        <section class="panel">
          <h2>Preguntas <span class="sub">(${activas.length} activas)</span></h2>
          <ul class="preguntas">${q.preguntas.map((p, i) => `<li>
            <label class="check grow"><input type="checkbox" data-i="${i}" data-k="activa" ${p.activa !== false ? 'checked' : ''}>
              ${p.base ? `<span>${C.esc(texto(p))}<br><span class="sub">${TIPOS_PREG[tipo(p)]}</span></span>` : ''}</label>
            ${p.base ? '' : `<div class="grow form inner"><input aria-label="Texto de la pregunta" data-i="${i}" data-k="texto" value="${C.esc(p.texto)}" placeholder="Escribí la pregunta">
              <select aria-label="Tipo de respuesta" data-i="${i}" data-k="tipo">${Object.entries(TIPOS_PREG).map(([k, l]) => `<option value="${k}" ${k === p.tipo ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`}
            <span class="mover"><button type="button" class="btn small ghost" data-act="up" data-i="${i}" aria-label="Subir pregunta" ${i ? '' : 'disabled'}>↑</button>
              ${p.base ? '' : `<button type="button" class="btn small ghost" data-act="del" data-i="${i}" aria-label="Quitar pregunta">✕</button>`}</span>
          </li>`).join('')}</ul>
          <button class="btn" type="button" data-act="add">+ Pregunta propia</button>
        </section>
        <p class="error" id="cu-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar cuestionario</button>
        ${q.id ? `<button class="btn ghost block" type="button" id="cu-del">Borrar cuestionario</button>` : ''}
        <p class="hint">Los alumnos lo van a poder completar cuando esté lista su parte de la app.</p>
      </form>`}`;
    C.view.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { vista = b.dataset.vista === '1'; render(); });
    const f = C.$('#f-cu'); if (!f) return;
    f.oninput = ev => {
      const t = ev.target, k = t.dataset.k; if (!k) return;
      const val = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.i !== undefined) q.preguntas[t.dataset.i][k] = val; else q[k] = val;
      leerComunes(q);
    };
    f.onclick = ev => {
      const t = ev.target.closest('[data-act]'); if (!t) return;
      const i = Number(t.dataset.i), sy = scrollY;
      if (t.dataset.act === 'add') { q.preguntas.push({ id: C.uid(), texto: '', tipo: 'escala5', activa: true }); render(); const ins = C.view.querySelectorAll('[data-k="texto"]'); ins[ins.length - 1]?.focus(); return; }
      if (t.dataset.act === 'up') { const [x] = q.preguntas.splice(i, 1); q.preguntas.splice(i - 1, 0, x); }
      if (t.dataset.act === 'del') q.preguntas.splice(i, 1);
      render(); scrollTo(0, sy);
    };
    f.onsubmit = ev => {
      ev.preventDefault();
      const er = C.$('#cu-err'), fail = t => { er.textContent = t; er.hidden = false; };
      const n = { ...q, nombre: q.nombre.trim(), preguntas: q.preguntas.filter(p => p.base || p.texto.trim()) };
      if (!n.nombre) return fail('Poné un nombre al cuestionario.');
      if (!n.preguntas.some(p => p.activa !== false)) return fail('Dejá al menos una pregunta activa.');
      C.busy(f.querySelector('[type=submit]'), async () => { await C.store.saveLib('cuestionarios', limpio(n)); C.toast('Cuestionario guardado'); location.hash = '#/biblioteca/cuestionarios'; });
    };
    const del = C.$('#cu-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('cuestionarios', q.id); C.toast('Cuestionario borrado'); location.hash = '#/biblioteca/cuestionarios'; });
  }
  render();
}

/* ---------- Combo de hábitos ---------- */
export async function viewHabito(id) {
  C.setNav('biblioteca'); C.view.className = 'view';
  const volver = back('#/biblioteca/habitos', 'Hábitos');
  C.view.innerHTML = volver + `<p class="hint">Cargando…</p>`;
  const todos = await C.store.listLib('habitos');
  let h = id === 'nuevo' ? { nombre: '', carpeta: '', tags: [], semanasSug: 4, habitos: [], alarma: 'habito', horaDia: '09:00', aviso: false, horaAviso: '21:00', indicaciones: '' }
    : todos.find(x => x.id === id);
  if (!h) { C.view.innerHTML = vacio('#/biblioteca/habitos', 'No se encontró ese combo.'); return; }
  h = limpio(h); h.habitos = h.habitos || [];
  function render(foco) {
    const n = h.habitos.length;
    C.view.innerHTML = volver + C.head(h.id ? 'Editar combo' : 'Nuevo combo de hábitos', 'Biblioteca') + `
      <form class="form" id="f-ha" novalidate>
        <section class="panel">
          <div class="field"><label for="ha-nombre">Nombre del combo</label><input id="ha-nombre" data-k="nombre" value="${C.esc(h.nombre)}" placeholder="Ej: Base saludable" autocomplete="off"></div>
          <div class="grid2">${campoCarpeta(h, todos)}
            <div class="field"><label for="ha-sem">Duración sugerida</label><select id="ha-sem" data-k="semanasSug">${[1, 2, 3, 4, 6, 8, 12].map(s => `<option value="${s}" ${s === Number(h.semanasSug) ? 'selected' : ''}>${plural(s, 'semana', 'semanas')}</option>`).join('')}</select></div></div>
        </section>
        <section class="panel">
          <h2>Hábitos del combo <span class="sub">(${n})</span></h2>
          <p class="hint">Conviene que sean entre 3 y 5.${n > 5 ? ' Ya tenés más de 5: puede ser mucho para sostener.' : ''}</p>
          ${h.habitos.map((x, i) => `<div class="ejercicio">
            <div class="field"><label for="hb-${i}">Hábito ${i + 1}${x.grupo ? ` · ${C.esc(x.grupo)}` : ''}</label><input id="hb-${i}" data-i="${i}" data-k="nombre" value="${C.esc(x.nombre)}" autocomplete="off"></div>
            <div class="grid4">
              <div class="field"><label for="hb-${i}-m">Meta</label><input id="hb-${i}-m" data-i="${i}" data-k="meta" inputmode="decimal" value="${C.esc(x.meta)}" placeholder="Opcional"></div>
              <div class="field"><label for="hb-${i}-u">Unidad</label><input id="hb-${i}-u" data-i="${i}" data-k="unidad" value="${C.esc(x.unidad)}" placeholder="Ej: litros"></div>
              <div class="field"><label for="hb-${i}-f">Frecuencia</label><select id="hb-${i}-f" data-i="${i}" data-k="veces"><option value="7">Todos los días</option>${[6, 5, 4, 3, 2, 1].map(v => `<option value="${v}" ${Number(x.veces) === v ? 'selected' : ''}>${v} ${v === 1 ? 'vez' : 'veces'} por semana</option>`).join('')}</select></div>
              ${h.alarma === 'habito' ? `<div class="field"><label for="hb-${i}-h">Recordatorio</label><input id="hb-${i}-h" data-i="${i}" data-k="hora" type="time" value="${C.esc(x.hora)}"></div>` : ''}
            </div>
            <button class="linkbtn danger" type="button" data-act="del" data-i="${i}">Quitar hábito</button>
          </div>`).join('') || '<p class="hint">Todavía no agregaste hábitos.</p>'}
          <div class="field"><label for="ha-cat">Agregar del catálogo</label><select id="ha-cat" data-act="cat"><option value="">Elegir hábito…</option>
            ${Object.entries(CATALOGO_HABITOS).map(([g, l]) => `<optgroup label="${g}">${l.map(([nom], j) => `<option value="${g}|${j}">${nom}</option>`).join('')}</optgroup>`).join('')}</select></div>
          <button class="btn small" type="button" data-act="propio">+ Hábito propio</button>
        </section>
        <section class="panel">
          <h2>Recordatorios</h2>
          <div class="seg" role="group" aria-label="Recordatorios"><button type="button" data-alarma="habito" aria-pressed="${h.alarma === 'habito'}">Uno por hábito</button><button type="button" data-alarma="dia" aria-pressed="${h.alarma === 'dia'}">Uno al día</button></div>
          ${h.alarma === 'dia' ? `<div class="field"><label for="ha-hd">Hora del recordatorio</label><input id="ha-hd" data-k="horaDia" type="time" value="${C.esc(h.horaDia)}"></div>` : `<p class="hint">Cada hábito avisa a su hora. Si no le ponés hora, no avisa.</p>`}
          <label class="check"><input type="checkbox" data-k="aviso" ${h.aviso ? 'checked' : ''}> <span>Aviso de cierre si quedan hábitos sin marcar</span></label>
          ${h.aviso ? `<div class="field"><label for="ha-ha">Hora del aviso de cierre</label><input id="ha-ha" data-k="horaAviso" type="time" value="${C.esc(h.horaAviso)}"></div>` : ''}
          <p class="hint">Los avisos van a llegar cuando esté lista la parte del alumno.</p>
        </section>
        <section class="panel">
          <div class="field"><label for="ha-ind">Indicaciones para el alumno</label><textarea id="ha-ind" class="short" data-k="indicaciones">${C.esc(h.indicaciones)}</textarea></div>
          ${campoTags(h)}
        </section>
        <p class="error" id="ha-err" hidden></p>
        <button class="btn primary block" type="submit">Guardar combo</button>
        ${h.id ? `<button class="btn ghost block" type="button" id="ha-del">Borrar combo</button>` : ''}
      </form>`;
    const f = C.$('#f-ha');
    f.oninput = ev => {
      const t = ev.target, k = t.dataset.k; if (!k) return;
      const val = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.i !== undefined) h.habitos[t.dataset.i][k] = val; else h[k] = val;
      leerComunes(h);
      if (k === 'aviso') { const sy = scrollY; render(); scrollTo(0, sy); }
    };
    f.onchange = ev => {
      const t = ev.target;
      if (t.dataset.act === 'cat' && t.value) {
        const [g, j] = t.value.split('|'), [nombre, meta, unidad] = CATALOGO_HABITOS[g][j];
        h.habitos.push({ id: C.uid(), nombre, grupo: g, meta, unidad, veces: 7, hora: '' }); render(`#hb-${h.habitos.length - 1}`);
      }
    };
    f.onclick = ev => {
      const t = ev.target.closest('[data-act],[data-alarma]'); if (!t || t.tagName === 'SELECT') return;
      const sy = scrollY;
      if (t.dataset.alarma) { h.alarma = t.dataset.alarma; render(); scrollTo(0, sy); }
      if (t.dataset.act === 'del') { h.habitos.splice(Number(t.dataset.i), 1); render(); scrollTo(0, sy); }
      if (t.dataset.act === 'propio') { h.habitos.push({ id: C.uid(), nombre: '', grupo: '', meta: '', unidad: '', veces: 7, hora: '' }); render(`#hb-${h.habitos.length - 1}`); }
    };
    f.onsubmit = ev => {
      ev.preventDefault();
      const er = C.$('#ha-err'), fail = t => { er.textContent = t; er.hidden = false; };
      const n = { ...h, nombre: h.nombre.trim(), semanasSug: Number(h.semanasSug) || 4, habitos: h.habitos.filter(x => x.nombre.trim()).map(x => ({ ...x, nombre: x.nombre.trim(), veces: Number(x.veces) || 7 })) };
      if (!n.nombre) return fail('Poné un nombre al combo.');
      if (!n.habitos.length) return fail('Agregá al menos un hábito.');
      C.busy(f.querySelector('[type=submit]'), async () => { await C.store.saveLib('habitos', limpio(n)); C.toast('Combo guardado'); location.hash = '#/biblioteca/habitos'; });
    };
    const del = C.$('#ha-del');
    if (del) del.onclick = () => confirmar(del, 'Tocá de nuevo para borrar', async () => { await C.store.deleteLib('habitos', h.id); C.toast('Combo borrado'); location.hash = '#/biblioteca/habitos'; });
    if (foco) { const el = C.$(foco); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  render();
}
