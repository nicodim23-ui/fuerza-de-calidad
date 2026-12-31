# Fuerza de Calidad — Notas del proyecto

> Este archivo es la base común del proyecto. Cada uno se lo pasa a su Claude antes de trabajar,
> y se actualiza cada vez que se toma una decisión nueva.
>
> Última actualización: 25-12-2026 (entrenar sin señal)

## 1. Qué es

**Fuerza de Calidad** es una app para que un entrenador arme rutinas, se las asigne a sus alumnos
y vea cómo responden (si entrenaron, cuánto esfuerzo les costó y cómo se sienten).

Está pensada para todos: alumnos de gimnasio, equipos y clientes particulares.

Referencia que usamos para sacar ideas: BuilderPro (solo como inspiración de funciones,
no copiamos diseño, textos ni contenido).

## 2. Quiénes la usan

| Rol | Qué hace |
|---|---|
| Entrenador | Carga alumnos, ejercicios y rutinas. Asigna rutinas por día. Ve reportes y wellness. |
| Alumno | Ve la rutina del día, la marca como hecha y completa el reporte y el wellness. |

**Cómo entra el alumno:** el entrenador le manda un link de invitación y el alumno crea su cuenta
con su mail.

**Varios entrenadores:** un alumno puede tener más de un entrenador. Cada entrenador ve a ese
alumno en su lista y le puede asignar rutinas. Los entrenadores que comparten un alumno ven todo
de ese alumno: rutinas, notas, lesiones, reportes y wellness, sin importar quién lo cargó.

## 3. Primera versión (v1)

Solo tres partes. Todo lo demás queda para después.

### 3.1 Ficha de alumno
- Datos: nombre, edad, estatura, peso, contacto.
- Objetivo (texto libre).
- Lesiones: tipo, zona, fecha, si puede entrenar, fecha de alta, comentario.
- Implementos que tiene disponibles (mancuernas, barra, bandas, etc.).
- Notas del entrenador.

### 3.2 Biblioteca y rutinas por bloques
- Ejercicios: nombre, agrupación (ver decisiones del 14-12-2026), tipo, equipamiento, link de video.
- Bloques: grupo de ejercicios con series, repeticiones, descanso y carga
  (ej.: activación, movilidad, bloque principal).
- Rutinas: combinación de bloques en una sesión.
- Resumen automático de la rutina: series totales, repeticiones totales y tiempo estimado.
- Asignar una rutina a un alumno en una fecha.

### 3.3 Reporte del alumno
- Al terminar: duración (min), esfuerzo percibido (1 a 10), comentario.
- Carga calculada sola: duración × esfuerzo.
- Wellness diario, del 1 al 5: cansancio, energía, estrés, dolor muscular, sueño.

## 4. Pantallas de la v1

**Entrenador**
1. Inicio: lista de alumnos con la semana en círculos de colores
   (hecho / no hecho / pendiente) y las rutinas asignadas para hoy.
2. Alumnos: lista y ficha de cada uno, con su historial de reportes y wellness.
3. Biblioteca: ejercicios, bloques y rutinas.
4. Asignar: elegir alumno, rutina y fecha.

**Alumno**
1. Hoy: la rutina del día, bloque por bloque.
2. Reporte: formulario al terminar.
3. Wellness: cinco preguntas rápidas.

## 5. Datos que se guardan

- `entrenadores`: nombre, email.
- `alumnos`: datos personales, objetivo, implementos, notas.
- `vinculos`: une alumno y entrenador (un alumno puede tener varios entrenadores).
- `invitaciones`: el id del documento es el código del link. Guarda alumno, nombre del alumno y del entrenador, mail (opcional), estado (enviada / aceptada) y quién la aceptó.
- En `alumnos`: `invitacionToken` (link vigente), `alumnoUid` y `cuentaEmail` (cuando el alumno ya tiene cuenta).
- En `usuarios`: `rol` (entrenador o alumno) y, para los alumnos, `alumnoId`.
- `lesiones`: alumno, tipo, zona, fechas, condición, comentario.
- `ejercicios`: entrenador que lo cargó, `entrenadores` con quienes se comparte, nombre, categorías, tipo, equipamiento, etiquetas, video, indicaciones, visible.
- `plantillas`: plantillas de series (series con reps y lo que se quiera controlar: carga, %, RPE, RIR, velocidad, tempo, tiempo, distancia).
- `bloques`: nombre, carpeta, etiquetas, lista de ejercicios con series, reps, descanso y carga.
- `rutinas`: nombre, carpeta, etiquetas, lista de bloques.
- `programas`: nombre, categoría, entrenamientos por semana y una rutina por entrenamiento de cada semana.
- `cuestionarios`: preguntas (de la lista base o propias, con tipo de respuesta).
- `habitos`: combos de hábitos con meta, frecuencia y recordatorios.
- `asignaciones`: alumno, rutina, fecha, entrenador que la asignó, estado (pendiente / hecha / no hecha).
- `reportes`: alumno, fecha, duración, esfuerzo, carga, comentario.
- `wellness`: dentro de cada alumno (`alumnos/{id}/wellness/{fecha}`): sueño, energía, cansancio, dolor muscular, estrés (1 a 5, 5 = lo mejor), `escala: 5`, comentario y puntaje.
- En cada asignación, lo que carga el alumno: `inicio`, `registro`, `reporte`, `fin` y `estado`. Las reglas no le dejan cambiar nada más.

## 6. Qué queda afuera de la v1

- Programas por semanas y mesociclos.
- Estadísticas y gráficos avanzados, exportar.
- Cuestionarios a medida y hábitos.
- Generación de rutinas con IA.
- Tests y evaluaciones físicas.

## 7. Cómo la construimos (propuesta)

- Web app instalable en el celular (funciona en iPhone y Android sin pasar por las tiendas).
- Firebase para usuarios y base de datos.
- Código en un repositorio de GitHub compartido, privado.
- Pensada primero para celular.

### Colores y estilo

Salen del logo de Fuerza de Calidad (escudo redondo, gris oscuro y plateado, con letras naranjas).

| Uso | Color | Código |
|---|---|---|
| Fondo principal (crema) | Claro cálido | `#F5F3EF` |
| Tarjetas, campos y barras | Blanco | `#FFFFFF` |
| Texto principal | Gris carbón (del escudo) | `#20232A` |
| Acento: botón principal y lo importante | Naranja | `#E66923` (texto naranja chico: `#B4480F`) |
| Pendiente, detalles y logros | Dorado | `#C9932F` (texto: `#7A5618`) |
| Texto secundario | Gris medio | `#686A6E` |
| Hecho / no pudo | Verde / rojo | `#3E9F74` / `#D4534D` (textos `#22684A` / `#A9322D`) |

- Tema claro cálido desde el 17-12-2026 (antes era oscuro, con fondo `#20232A`), con el naranja reservado para lo importante. Los textos de color usan la versión oscura de cada color (`--accent-text`, `--gold-text`, etc.) para que se lean sobre claro.
- Tipografía: Barlow Condensed para títulos y números, Inter para el texto (desde 25-12-2026), en minúscula; sin mayúsculas en etiquetas ni chapitas (desde 17-12-2026).
- Superficies con profundidad suave en vez de bordes marcados; chapitas con fondo tenue del color; la pestaña o sección elegida va en naranja tenue. Las reglas están al final de `css/app.css` ("Capa premium").
- El logo va en la pantalla de ingreso, la cabecera y el ícono de la app.

## 8. Cómo trabajamos entre los dos

- Cada uno usa su Claude con este archivo como contexto.
- Antes de empezar: bajar la última versión del repositorio.
- Al terminar: subir los cambios y anotar acá las decisiones nuevas.
- No tocar los dos la misma parte al mismo tiempo.
- Las partes se reparten sobre la marcha: antes de empezar una, avisarle al otro.

## 9. Pendiente por definir

- [x] Subir el archivo del logo al repositorio.
- [x] Crear el repositorio en GitHub y el proyecto en Firebase.
- [x] Biblioteca de ejercicios y bloques sueltos para reusar.
- [ ] Generar bloques y rutinas con IA (necesita un servicio pago con clave; no puede ir en el código público).

## 10. Decisiones tomadas

| Fecha | Decisión |
|---|---|
| 11-11-2026 | La v1 tiene tres partes: ficha de alumno, biblioteca con rutinas por bloques y reporte del alumno. |
| 11-11-2026 | El código se comparte por GitHub; cada uno trabaja con su propio Claude. |
| 11-11-2026 | La app se llama Fuerza de Calidad. |
| 11-11-2026 | Es para todos: gimnasio, equipos y particulares. |
| 11-11-2026 | El alumno entra por link de invitación y crea su cuenta con su mail. |
| 11-11-2026 | Un alumno puede tener varios entrenadores. |
| 11-11-2026 | Los colores son los del logo de Fuerza de Calidad. |
| 11-11-2026 | Los entrenadores que comparten un alumno ven todo de ese alumno. |
| 11-11-2026 | Las partes del trabajo se reparten sobre la marcha, de común acuerdo. |
| 02-12-2026 | El repositorio es público y la app se publica con GitHub Pages. |
| 29-12-2026 | La app se muda a https://fuerza-de-calidad.web.app (gratis, Firebase Hosting). La dirección de GitHub redirige sola a la nueva, conservando el destino del link. Al mudarse, cada uno vuelve a entrar con su cuenta y a activar los avisos. |
| 02-12-2026 | Un alumno se comparte sumando al otro entrenador por su mail, desde la ficha. Para encontrarlo, tiene que haber creado su cuenta en la app. |
| 02-12-2026 | Por ahora los bloques y ejercicios se cargan dentro de cada rutina. Los nombres de ejercicios ya usados aparecen como sugerencia. |
| 02-12-2026 | Cada entrenador tiene su propia biblioteca de rutinas (`rutinas`, con el campo `entrenador`). |
| 02-12-2026 | Las asignaciones se guardan dentro de cada alumno (`alumnos/{id}/asignaciones`), así las ven todos sus entrenadores. |
| 02-12-2026 | Al asignar se guarda una copia de la rutina: si después se edita o se borra la rutina, lo ya asignado no cambia. |
| 02-12-2026 | Se asigna desde un calendario mensual: se tocan los días y se puede repetir los mismos días hasta 8 semanas. |
| 02-12-2026 | La biblioteca tiene 7 pestañas: Ejercicios, Plantillas (de series), Bloques, Rutinas, Programas, Cuestionarios y Hábitos. La IA queda para después. Se adelantan programas, cuestionarios y hábitos, que estaban afuera de la v1. |
| 02-12-2026 | La app trae una base de 42 ejercicios propios ("Base de la app"). Se usan directo o se copian a "Míos" para editarlos y sumarles video. |
| 02-12-2026 | Cada ejercicio de un bloque puede tener RPE, RIR, % del máximo, tempo, "cada lado", escala de dolor, comentario y series distintas (reps y carga por serie). |
| 02-12-2026 | Al sumar un bloque de la biblioteca a una rutina se copia: si después se cambia el bloque, la rutina no cambia. Lo mismo al aplicar una plantilla. |
| 02-12-2026 | Asignar un programa: alumno, semana de inicio y días que entrena. Carga cada rutina como asignación en el calendario (con copia, igual que el calendario). |
| 02-12-2026 | "Más usados" cuenta cuántas veces se usó cada plantilla, bloque, rutina y programa (campo `usos`). |
| 02-12-2026 | Los ejercicios propios se comparten solos con los entrenadores con los que se comparte algún alumno (campo `entrenadores`). Los dos los ven y editan; solo quien lo cargó lo puede borrar. El resto de la biblioteca sigue siendo de cada uno. |
| 02-12-2026 | Los videos de YouTube se reproducen dentro de la app (ficha del ejercicio, detalle y editor de rutinas). |
| 02-12-2026 | Tiempo estimado de la rutina: unos 4 segundos por repetición más las pausas; "30 s" o "1 min" se toman como tiempo. |
| 03-12-2026 | Las rutinas se arman en formato planilla, como la que usa Fer: cada rutina es un día, cada bloque es una tabla con una fila por ejercicio y, por cada semana, KG, Rep y Series. Se edita tocando el casillero. |
| 03-12-2026 | Una rutina puede tener de 1 a 8 semanas (las nuevas arrancan con 4). Se guarda en `semanas` de la rutina y en `sem` de cada ejercicio (una fila por semana); la semana 1 se copia también a `series`, `reps` y `carga`. |
| 03-12-2026 | Ejercicios "unidos al de arriba" (campo `junto`): superserie, circuito o EMOM. Comparten el casillero de Series, que acepta texto (ej.: "EMOM 2'X6"). |
| 03-12-2026 | Al asignar una rutina de varias semanas, la semana 1 va en el día elegido y las siguientes cada 7 días; cada asignación guarda la copia con los números de su semana. Los programas usan la semana del programa. |
| 03-12-2026 | Tocando el número del ejercicio se abre una hoja con subir/bajar, unir, pausa, RPE, RIR, tempo, cada lado, plantilla, comentario, video y quitar. "Series distintas" deja de estar en el editor: se escriben en el casillero (ej.: "10-8-6"). |
| 14-12-2026 | El Calendario pasa a ser un panel por alumno (vista Semana o Mes): cada día muestra sus sesiones con los ejercicios, series×reps y una marca de color por bloque. Desde cada día: "+ Nueva" (sesión armada ahí, en planilla de 1 semana), "Biblioteca" (asignar una rutina), y en cada sesión Editar, Copiar a otra fecha y Quitar. |
| 14-12-2026 | Editar una sesión del calendario cambia solo esa sesión del alumno, no la rutina de la biblioteca. Opcional: "Guardarla también como rutina en mi biblioteca". |
| 14-12-2026 | Colores de los bloques por orden: naranja, verde, azul, dorado, violeta y plateado. En la compu el calendario usa todo el ancho (hasta 1440 px); en el celular es una lista de días. |
| 14-12-2026 | El calendario suma la vista Día: a la izquierda las sesiones con sus bloques plegables (ejercicios que se suben y bajan, bloques que se suman, mueven y quitan); al medio el historial del ejercicio elegido en ese alumno o grupo; a la derecha el resumen: series, reps y volumen (kg × reps) contra el mismo día de la semana anterior, carga planificada de la semana (minutos × RPE) contra la semana pasada, distribución por categoría y series por bloque. Los cambios del día se guardan solos. |
| 14-12-2026 | Editor de ejercicio por serie (S1, S2…): reps, KG, RPE, RIR y tempo en cada serie, más pausa, cada lado, escala de dolor, comentario y video. Un casillero vacío repite el de la serie anterior. Si las series son distintas se guarda la lista `filas`; si son iguales, queda en `series`, `reps`, `carga`, etc. como siempre. |
| 14-12-2026 | Filtro por estado en el calendario (pendiente, hecha, no hecha) y botones de deshacer y rehacer (también Ctrl/Cmd + Z). El historial de deshacer dura mientras la pantalla está abierta. En la vista Día se puede marcar el estado de cada sesión. |
| 14-12-2026 | Grupos y equipos (colección `grupos`, con `tipo` grupo o equipo y la lista `alumnos`): cada entrenador tiene los suyos. Una sesión asignada a un grupo se copia a cada integrante con los campos `grupo` y `lote`; el lote une esas copias para verlas, editarlas o quitarlas juntas. Quien se suma después no recibe las sesiones anteriores. |
| 14-12-2026 | En la vista Día, tocar la miniatura de un ejercicio abre su video (si la sesión no tiene link, usa el del ejercicio de la biblioteca con el mismo nombre). En el editor de ejercicio se ve el video mientras se elige. |
| 14-12-2026 | El reproductor usa youtube.com (ya no el modo sin cookies) y nunca arranca solo: así las reproducciones que inicia la persona pueden sumar vistas en el canal. Lo decide YouTube; abrirlo en YouTube con "Si no se ve, abrilo en YouTube" también cuenta. Cuando se haga el lado del alumno, usar el mismo reproductor. |
| 14-12-2026 | Las categorías de los ejercicios (Fuerza, Velocidad, Movilidad, Estabilidad, Resistencia) se reemplazan por 10 agrupaciones: Rodilla dominante dos pies, Rodilla dominante un pie, Cadera dominante dos pies, Cadera dominante un pie, Tracción de miembros superiores, Empuje de miembros superiores, Zona media, Potencia, Balísticos y Lanzamientos. Se guardan en el mismo campo `categorias` (puede tener más de una). Los ejercicios cargados antes con categorías viejas toman la agrupación según su tipo hasta que se editen. Carrera y cardio quedan "Sin agrupación". Las plantillas y los programas siguen con las categorías de antes. |
| 14-12-2026 | La pestaña Ejercicios es una tabla (miniatura, nombre, agrupación, tipo, etiquetas, equipamiento, visible) con una fila de agrupaciones con su cantidad, buscador, filtro por tipo o equipamiento y 25 por página. En el celular es una lista. Tocar la miniatura abre el video. La base de la app pasa a 60 ejercicios, con ejemplos de cadera a un pie, potencia, balísticos y lanzamientos. La torta del resumen usa las agrupaciones. |
| 14-12-2026 | Se suman 4 agrupaciones de movilidad: Movilidad de tobillo, Movilidad de cadera, Movilidad de tórax y Movilidad general (14 en total). Los ejercicios viejos con tipo "Movilidad articular" o "Elongación" van a Movilidad general hasta que se editen. La base suma ejercicios de cada una (67 en total). |
| 14-12-2026 | Se suman las agrupaciones Flexibilidad y Automasajes (16 en total), el tipo "Autoliberación" y el equipamiento "Pelota de masaje". Los estiramientos de la base pasan a Flexibilidad; los ejercicios viejos con tipo "Elongación" también. La base suma estiramientos y autoliberación con rodillo y pelota. |
| 14-12-2026 | En la vista Día, al costado se ve "El resto de la semana": una tira de lunes a domingo (con punto en los días que tienen sesión) y, en chiquito, los ejercicios de los otros días de esa semana, para no repetir. Los ejercicios que coinciden con el día que se edita (mismo nombre) se marcan en dorado en los dos lados, con "↻ También el mié 16". |
| 14-12-2026 | "El resto de la semana" también aparece en la planilla de una sesión del calendario ("Editar en planilla" y "+ Nueva"): a la derecha en la compu y arriba en el celular. Se actualiza mientras se escribe, y los ejercicios repetidos se marcan en dorado en la planilla. |
| 14-12-2026 | Invitación del alumno: en la ficha, pestaña "Cuenta", el entrenador crea un link y lo copia o lo manda por WhatsApp o mail. El alumno lo abre, crea su cuenta con mail y contraseña (o ingresa con una de alumno que ya tenga) y queda unido a su ficha. Generar un link nuevo invalida el anterior; un link sirve una sola vez. El entrenador le puede quitar el acceso. |
| 14-12-2026 | Al guardar un alumno nuevo se crea su invitación y se muestra una pantalla para mandarla por WhatsApp (directo a su teléfono, pasado a formato 549…), mail o copiando el link. En la pestaña Cuenta el botón de WhatsApp también va directo al número del alumno. |
| 14-12-2026 | Una cuenta de entrenador no puede aceptar una invitación: el alumno tiene que usar otro mail. Las cuentas de alumno no entran al directorio de mails, así nadie las suma como entrenador. |
| 14-12-2026 | Primera pantalla del alumno ("Mis rutinas"): la sesión de hoy con sus bloques y ejercicios (tocar la miniatura abre el video) y los próximos 7 días. Sin barra de secciones. El reporte y el wellness siguen pendientes. |
| 17-12-2026 | Avisos de mensajes más rápidos: GitHub no respeta el "cada 5 minutos" (corría cada 5 a 7 horas). Ahora un cronjob externo gratis (cron-job.org) dispara el workflow `avisos-mensajes.yml` cada 1 minuto con la API de GitHub; el horario de GitHub queda de respaldo. Con la app cerrada el aviso tarda 1 o 2 minutos. |
| 15-12-2026 | Avisos de mensajes: botón "🔔 Avisarme…" en Mensajes (entrenador y alumno). Con la app abierta en segundo plano la notificación sale al instante; con la app cerrada la manda GitHub Actions cada 5 minutos (`.github/workflows/avisos-mensajes.yml` y `scripts/avisos-mensajes.js`) a los tokens guardados en `avisos/{uid}`. La app marca `pendAl` / `pendEnt` en el chat. Hace falta: la clave pública de Cloud Messaging en `vapidKey` (`js/firebase-config.js`) y el secreto `FIREBASE_SA` (cuenta de servicio del proyecto) en GitHub. `sw.js` solo muestra notificaciones, no guarda archivos. |
| 15-12-2026 | Mensajes (chat básico) entre el alumno y sus entrenadores, para avisar si le duele algo o preguntar algo de la rutina (`js/chat.js`). Entrenador: sección "Mensajes" en el menú (con el número de chats sin leer), lista por último mensaje, "Escribirle a un alumno" y botón "💬 Mensajes" en la ficha. Alumno: tarjeta "Escribile a tu entrenador" en Mis rutinas (con aviso de nuevos) y botones rápidos (Me duele algo, No entiendo un ejercicio…). Se guarda en `chats/{alumnoId}` (resumen con copia de `entrenadores`, `sinEnt` y `sinAl`) y `chats/{alumnoId}/msgs`. Se ve en vivo. Al eliminar un alumno también se borran sus mensajes. |
| 15-12-2026 | Wellness del alumno paso a paso: una pregunta por pantalla con la carita grande, cinco botones grandes con carita y texto (de arriba "lo mejor" a abajo "lo peor", con un borde de verde a rojo), pasa solo a la siguiente al tocar; arriba, cinco puntitos que muestran la carita elegida; al final, un resumen con el total (de 5 a 25) y su carita, para revisar, agregar un comentario y guardar. Todas las preguntas usan la misma escala: Muy mal, Mal, Bien, Muy bien, Excelente (😫 😕 🙂 😄 🤩). Preguntas: ¿Cómo dormiste? · ¿Cómo te sentís de energía? · ¿Cómo te recuperaste del último entrenamiento? · ¿Cómo están tus músculos? · ¿Cómo está tu ánimo? (la de ánimo se guarda en la clave `estres`, para no perder lo cargado). Los datos se guardan igual que antes. |
| 15-12-2026 | Se puede eliminar un alumno desde su ficha (pestaña Datos) o eligiendo varios en la lista. Si es solo tuyo se borran su ficha, sus sesiones, su wellness y su invitación, todo junto (si algo falla no se borra nada). Si lo compartís, solo dejás de verlo vos. |
| 15-12-2026 | En la lista de Alumnos, los integrantes de cada equipo quedan plegados en una carpeta con el nombre del equipo; los alumnos sin equipo quedan a la vista. El buscador abre las carpetas donde encuentra. Lo mismo en el Inicio (panel): cada equipo es una carpeta plegada con el resumen de cómo vienen hoy (hicieron, pendientes, etc.); con búsqueda o filtro se abren solas. |
| 15-12-2026 | Sesiones adaptadas: si a una integrante de un grupo o equipo se le cambia su copia desde su calendario (o en planilla), queda marcada `adaptada` y los cambios que se hagan después desde el grupo no la pisan. En el grupo, la vista Día muestra quiénes la tienen adaptada ("Ver la suya", "Volver a la del equipo") y un menú "Adaptar para una integrante". Pensado para rehabilitaciones o cargas distintas. |
| 15-12-2026 | El Club Unión (hockey) usa la app para el gimnasio de Plantel Superior + Sub 19: equipo "Unión · Plantel Superior + Sub 19" en la cuenta de Fer, 51 alumnas con `deporte` Hockey, `club` y `clubId` (el id de la jugadora en la app del club, que muestra a cada una su link de invitación). |
| 15-12-2026 | La app se puede instalar en el celular y en la compu (PWA). Android y compu (Chrome/Edge): aviso flotante "Instalá Fuerza de Calidad" con botón Instalar ("Ahora no" lo esconde 14 días) y bloque "Instalar la app" en Perfil (entrenador) y en Mis rutinas (alumno). iPhone: en Safari se explica Compartir → Agregar a inicio. `js/instalar.js` registra `sw.js` al abrir; `sw.js` suma un manejo de páginas que va siempre a internet (no guarda nada) y, sin conexión, muestra "Sin conexión" con Reintentar. El manifiesto suma `id`, `scope`, descripción e íconos `maskable` (`img/icon-maskable-192.png` y `-512.png`, con margen para Android). |
| 14-12-2026 | Los archivos se cargan con un número de versión (`?v=`) para que los navegadores no muestren una versión vieja guardada. Antes de cada subida se corre `./version.sh`. Abajo de todo, en chiquito, se ve qué actualización está cargada ("Actualización del 14/12/2026 a las 20:27"). |
| 14-12-2026 | En la compu (900 px o más) la app usa toda la pantalla: la barra de secciones pasa a la izquierda con el logo, el contenido llega hasta 1320 px (calendario, ejercicios y planilla hasta 1680 px), las listas se ven en columnas y las ventanas emergentes aparecen centradas. En el celular queda igual. |
| 14-12-2026 | Lado del alumno: en "Mis rutinas" ve hoy, esta semana y la que viene. "Comenzar rutina" abre el modo entrenamiento: cada ejercicio con sus series (lo indicado y casilleros de kg y reps); tocando ✓ la serie queda hecha (si no escribió nada, toma lo indicado) y arranca la pausa. Se guarda solo en `registro` de la asignación (por id del ejercicio: kg, reps, ok). Al terminar carga duración, esfuerzo 1 a 10 y comentario (`reporte`: duracion, rpe, carga = duración × esfuerzo, comentario) y la sesión pasa a "hecha". Puede entrenar cualquier sesión de la semana y avisar "No pude entrenar". |
| 14-12-2026 | Wellness: los días que tiene rutina, antes de comenzar, el alumno responde 5 preguntas del 1 al 5 (sueño, energía, cansancio, dolor muscular, estrés) y un comentario opcional. Se guarda en `alumnos/{id}/wellness/{fecha}` con un puntaje de bienestar de 5 a 25 (más alto es mejor). |
| 14-12-2026 | Wellness con caritas y 5 siempre = lo mejor en las cinco preguntas (ej.: sin dolor muscular = 5, muy tranquilo = 5). Las preguntas de cansancio, dolor y estrés se dieron vuelta (descansado, sin dolor, tranquilo). Los wellness nuevos se guardan con `escala: 5`; los viejos (sin ese campo) se dan vuelta solos al mostrarlos y al calcular el puntaje. |
| 14-12-2026 | El entrenador ve en la vista Día del calendario el reporte de cada sesión, lo que hizo en cada ejercicio ("Hizo: 20 kg×10 · …", también en el historial), el wellness del día (los valores malos en rojo) y la carga real de la semana junto a la planificada. |
| 14-12-2026 | El Inicio del entrenador es un panel con todos sus alumnos (`js/panel.js`): arriba, cuántos están entrenando ahora, no pudieron, empezaron y no terminaron, tienen pendiente, ya hicieron o no tienen rutina hoy (tocando uno se filtra). Cada alumno es una tarjeta con su estado de hoy (series hechas mientras entrena; minutos, esfuerzo, carga y comentario si terminó; motivo si no pudo), la semana en puntos de colores, el bienestar de hoy con lo que dio mal, y avisos de lesión, sin cuenta o sesiones pasadas sin marcar. Al costado, los últimos reportes de los 7 días. Se toma "entrenando ahora" si arrancó hace menos de 3 horas. La pantalla se actualiza sola cada 2 minutos. Tocar un alumno abre su calendario. Solo lee datos: no cambia las reglas. |
| 14-12-2026 | Al crear un alumno, el entrenador pone solo el nombre (y, si quiere, con quién lo comparte). Edad, estatura, peso, teléfono, mail, objetivo y deporte los completa el alumno en la pantalla de la invitación, al crear su cuenta (son obligatorios salvo el deporte). Después los puede corregir desde "Mis datos"; si le falta alguno, en su inicio le aparece "Completá tus datos". El entrenador los sigue pudiendo editar en la ficha. Se suma el campo `deporte` a la ficha. Las reglas dejan que el alumno con cuenta cambie solo esos campos de su ficha. |
| 17-12-2026 | Rediseño visual "premium" sin cambiar cómo funciona: tipografía Inter en minúscula, superficies con profundidad, campos y botones más finos, barra de abajo translúcida, días libres del calendario más callados y animaciones cortas al cambiar de pantalla. Los colores del logo no cambian. |
| 19-12-2026 | Los 100 Shorts del canal de YouTube (@fuerzadecalidad) pasan a la base de la app con su video: 92 ejercicios nuevos y 8 que ya estaban (Press Pallof, Movilidad torácica en cuadrupedia, Rueda abdominal, Drop jump, Salto horizontal a un pie, Dominadas, Sentadilla con barra y Caminata del granjero) reciben su video. La base queda en 170. Todos llevan la etiqueta "Canal de YouTube"; las sesiones y promos, además, "Sesión"; los dos educativos, "Educativo"; los 4 videos sin título, "Sin título"; y los de título genérico, "Revisar nombre". Están en `CANAL` y `VIDEO_BASE` de `js/biblioteca.js`. La ficha de un ejercicio de la base ahora muestra su video y sus etiquetas. |
| 19-12-2026 | Se borran de la base los 70 ejercicios que no tenían video (de acuerdo Nico y Fer). La base queda solo con los 100 del canal de YouTube. Las rutinas, bloques y sesiones ya armadas no cambian porque guardan su propia copia de cada ejercicio, y los ejercicios copiados a "Míos" siguen estando. |
| 19-12-2026 | Eliminar ejercicios desde la lista: botón "Elegir para eliminar" en Míos (casillas, "elegir todos los de la página" y confirmación con doble toque). Solo se pueden borrar los que cargó uno; los compartidos por el otro entrenador aparecen sin casilla. Las rutinas y sesiones ya armadas no cambian. |
| 19-12-2026 | Los ejercicios de la base no se borran (vienen con la app y son de los dos): cada entrenador los puede quitar de su base, eligiendo varios ("Elegir para quitar") o desde la ficha ("Quitar de mi base"). Dejan de aparecer en su lista y en las sugerencias. "Ver quitados" los muestra para volver a mostrarlos. Se guarda en `usuarios/{uid}` campo `baseOculta` (las reglas ya dejan que cada uno escriba su usuario, no hay que pegar reglas nuevas). Mientras se elige, tocar la fila marca la casilla. |
| 19-12-2026 | Quitar ejercicios de la base pasa a ser compartido: lo que quita un entrenador deja de aparecer también para los entrenadores con los que comparte algún alumno (igual que los ejercicios propios), y cualquiera de ellos lo puede volver a mostrar. Se guarda en la colección `baseOculta` (un documento por ejercicio quitado: `base`, `entrenador`, `entrenadores`). Lo quitado antes en `usuarios/{uid}.baseOculta` se pasa solo a la colección nueva. Hay que pegar las reglas nuevas de `firestore.rules`. |
| 19-12-2026 | Herramienta "✎ Cambiar nombres" en la lista de Ejercicios (Míos y Base): cada nombre pasa a ser un casillero de texto y se guardan todos juntos (los cambios se mantienen al buscar o cambiar de página). En Míos se cambia el ejercicio. En la base, el nombre nuevo se guarda en la colección `baseNombres` (un documento por entrenador y ejercicio, compartido con los entrenadores con quienes se comparten alumnos; si hay varios, vale el último) y la ficha muestra el nombre original. Dejar vacío el casillero de un ejercicio de la base vuelve al nombre original. El id del ejercicio de la base no cambia. Las rutinas y sesiones ya armadas siguen con el nombre de antes. Hay que pegar las reglas nuevas de `firestore.rules`. |
| 19-12-2026 | Se saca "Míos" de la lista de Ejercicios: se usan solo los de la base de la app. Ya no están el selector Míos / Base, ni "+ Crear ejercicio", ni "Copiar a mis ejercicios" en la ficha. Los ejercicios propios que ya existían no se borran (siguen en Firestore y en las rutinas armadas), solo dejan de mostrarse en la lista. |
| 19-12-2026 | Al armar rutinas, bloques y sesiones del calendario hay un desplegable "Tipo de ejercicio" (por agrupación, con la cantidad de ejercicios) que achica las sugerencias del casillero "Ejercicio". En el calendario se recuerda el último elegido. Al tocar el casillero "Ejercicio" se vacía y abre la lista entera, para cambiar de ejercicio sin borrar a mano; si no se elige nada, vuelve el que estaba. |
| 19-12-2026 | Dos agrupaciones nuevas: "Auxiliares de miembros superiores" (tríceps en polea, patada de tríceps, bíceps, face pull, aperturas) y "Auxiliares de miembros inferiores" (patada lateral en polea, caminata lateral con bandas, isquiotibiales, cuádriceps sin cargar el rotuliano, finalizador de cuádriceps y glúteos, puente de glúteos con marcha). En la base se suman como segunda agrupación (lista `AUXILIARES` en `biblioteca.js`), sin sacarles la que tenían. |
| 17-12-2026 | La app pasa a tema claro cálido: fondo crema, tarjetas blancas y texto carbón, con los colores del logo. También cambian a claro el color de la barra del celular, el de la app instalada y la pantalla sin conexión. |
| 22-12-2026 | Alumnos → "Invitar con un link" (`#/invitar`), dos links. **Equipo** (`#/equipo/<código>`): cada integrante elige su nombre de la lista y crea su cuenta; los nombres con cuenta ya no se pueden elegir. Se guarda en `invitaciones` con `tipo: 'equipo'` y `jugadoras` (nombre y código de la invitación de cada una); el código queda en el grupo (`linkEquipo`) y la lista se actualiza sola al abrir Invitar. La app del club de hockey manda a este link, con la jugadora ya sugerida. **Gente de afuera** (`#/unirse/<uid del entrenador>/<nombre>`): la persona crea su propio perfil y su ficha queda a cargo de ese entrenador; no ve ninguna lista. No hacen falta reglas nuevas. |
| 22-12-2026 | El link de equipo se puede poner en pausa desde Alumnos → Invitar (`linkPausado` en el grupo, `pronto` en la invitación del equipo): quien lo abre ve "PRÓXIMAMENTE…" y no puede crear su cuenta. El Unión queda en pausa hasta 2027; por ahora Fer suma solo a sus alumnos personalizados. |
| 22-12-2026 | Aviso de alumnos que se quedan sin rutina: quien tuvo sesiones esta semana o la anterior y no tiene nada la semana que viene. En el Inicio aparece de jueves a domingo, con un botón al calendario de cada uno (los equipos, en una sola línea). Al celular llega jueves y viernes, una vez por día desde las 8 (`scripts/avisos-rutinas.js`, corre junto con los avisos de mensajes; la marca del día queda en `sistema/avisosRutinas`). |
| 22-12-2026 | Mensajes por ejercicio: en el modo entrenamiento, cada ejercicio tiene "💬 Dejar un mensaje sobre este ejercicio" (también con la rutina terminada). Se guarda en `registro._msj` (por ejercicio: `t`, `ts`) y sale por el chat con el nombre del ejercicio y la fecha, así avisa al entrenador y se responde desde Mensajes. El entrenador lo ve bajo el ejercicio en la vista Día y en el historial. No hacen falta reglas nuevas. |
| 22-12-2026 | Tomado de Builder Pro (revisado por Fer): **Progresión**, cuarta vista del Calendario (ejercicios en filas, cinco semanas en columnas, peso más alto de cada semana y diferencia con la anterior; se filtra por día y tocando se abre ese día). **Estadísticas** (`#/estadisticas/<alumno>`): cumplimiento, carga por semana, duración, esfuerzo, wellness y kilos por ejercicio, en 4 semanas, 3 o 6 meses. No se usa la relación aguda/crónica. **Informe del mes** (`#/informe/<alumno>/<AAAA-MM>`): imagen con el resumen y un mensaje del entrenador, para compartir o descargar; no se manda nada solo. En el Inicio, los últimos 7 wellness de cada alumno. |
| 22-12-2026 | **Zapping** (`#/zapping`, `js/zapping.js`): el entrenador carga en vivo las series de hasta 20 alumnos con rutina hoy y puede terminarles la rutina. Guarda por ejercicio en el mismo `registro` y escucha los cambios del alumno. |
| 22-12-2026 | **Evaluaciones** (`#/evaluaciones`): plantillas de tests editables (vienen "Rendimiento" y "Medidas"), carga por fecha y comparación. Las evaluaciones van en la ficha (`evaluaciones`) y las plantillas en `usuarios/{uid}.plantillasEval`: cada entrenador tiene las suyas y no hacen falta reglas nuevas. Los tests de hockey siguen en la app del club. |
| 22-12-2026 | "La última vez": al entrenar (y en Zapping) cada ejercicio muestra kilos y repeticiones de la vez anterior. Si la carga es "2 x 12 kg", al tocar ✓ se anotan 24 kg (antes anotaba 2), igual que en el volumen del calendario. |
| 27-12-2026 | Se suman a la base los 70 videos de ejercicios que Fer filmó y subió hoy al canal (videos comunes, no Shorts), con agrupación, tipo, equipamiento y la etiqueta "Canal de YouTube". La base queda en 170. Están en `CANAL_VIDEOS` de `js/biblioteca.js`; ahí la agrupación y el equipamiento pueden ser una lista. Se suma el equipamiento "Máquina" (sillón de cuádriceps). |
| 25-12-2026 | **Entrenar sin señal** (`js/respaldo.js`): lo que carga el alumno se anota al instante en su celular (`localStorage`, `fdc-pend:<alumno>:<sesión>`) y se borra recién cuando la nube lo confirma. Si se corta internet o el celular cierra la app, se manda solo al volver la señal o al abrirla de nuevo (hasta 14 días). También sirve para "Terminar rutina". Para abrir la app sigue haciendo falta internet. Se manda solo lo que cambió el alumno, así no pisa lo que el entrenador carga desde Zapping. No hacen falta reglas nuevas. |
| 25-12-2026 | Modo entrenamiento: la pantalla no se apaga mientras se entrena (si el celular lo permite); la pausa suma "+30 s" y al terminar se pone verde con "¡Dale!" unos segundos, porque el iPhone no vibra desde la web. Los títulos de los bloques van en texto oscuro con un cuadradito de color. El gris secundario (`--dim`) pasa de `#6F7174` a `#686A6E` para que se lea mejor. El logo de las pantallas usa `img/logo.webp` (55 KB en vez de 425 KB). |
| 25-12-2026 | Rutina compacta en el modo entrenamiento: cada ejercicio es un renglón (miniatura, nombre, lo indicado y lo que hizo) y queda abierto solo el que toca. Al completar sus series se cierra y se abre el siguiente; tocando cualquiera se abre o se cierra. Los ejercicios unidos (superserie, circuito) se abren y cierran juntos. Zapping no cambia. |
| 25-12-2026 | Armado compacto (rutinas, bloques y sesiones en planilla; clase `armar`): la planilla aparece casi arriba de todo. Nombre y semanas van en un renglón; descripción, carpeta y etiquetas quedan plegadas en "más datos" (se ve lo cargado); el resumen y el tipo de ejercicio van en un renglón cada uno; las filas y los botones de cada bloque son más bajos y el nombre del ejercicio tiene más lugar. En el celular la letra de los casilleros sigue en 16 px para que el iPhone no haga zoom. |
| 25-12-2026 | Calendario compacto (clase `calcomp`): título, alumno, fecha, vista y filtros en renglones finos; en la vista Día, los ejercicios son más bajos y las flechas de subir y bajar van una al lado de la otra. Funciona igual que antes. |
| 25-12-2026 | Estética "acero y carbón" (`css/premium.css`, se carga después de `app.css`; para volver a lo anterior alcanza con sacarlo de `index.html`, salvo los bloques nuevos del Inicio). Un bloque de acero oscuro, como el escudo, es el protagonista de cada pantalla: la rutina de hoy (alumno), cómo viene el día (entrenador), la barra de avance y la pausa. El naranja queda para lo que se toca o está en curso. Títulos y números en Barlow Condensed (libre, guardada en `fonts/`); textos en Inter. Los emojis de botones y títulos pasan a íconos de línea propios (`js/iconos.js`); las caritas del wellness quedan. El alumno ve su semana en una tira y la sesión de hoy primero. Referencias miradas (solo ideas, nada copiado): Ladder, Hevy, Strong, WHOOP, Gentler Streak y Everfit. |
| 26-12-2026 | Presentación al abrir la app (unos 4 s, una vez por apertura; tocando se saltea): la corredora corre en el lugar y el levantador baja la barra a los hombros, flexiona, empuja y traba arriba; al final se funde con el logo original. El movimiento está en `js/intro.js` (ángulos y tiempos en las tablas CADERA, RODILLA, TOBILLO, BARRA y FLEX), las piezas del logo en `img/intro/piezas.webp`, el escudo limpio en `img/intro/fondo.webp` y los estilos al final de `css/premium.css`. Con "reducir movimiento" se ve el logo quieto. |
| 29-12-2026 | **Recuperar rutinas:** lo que el alumno no hizo (sin marcar o "No pude entrenar") queda en "Para recuperar" hasta el domingo de la semana siguiente, con el botón "Hacerla hoy". La sesión conserva su día (`fecha`) y el día en que se hizo es `reporte.fecha` (`fechaReal` en `js/registro.js`). El entrenador la ve en el Inicio el día que la hace, "Recuperada el…" en el calendario, y las Estadísticas y el Informe usan el día real. La Progresión sigue por el día planificado y Zapping solo muestra las de hoy. No hacen falta reglas nuevas. |
| 29-12-2026 | **Kilos semana a semana (alumno):** al entrenar, cada ejercicio muestra los kilos de la semana pasada (si no hay, la última vez) y el botón "Historial" abre una ventana con el peso más alto y las series de cada semana. Une los ejercicios por nombre, aunque estén en rutinas distintas. |
| 29-12-2026 | **Carpetas de rutinas** (`js/carpetas.js`): la pestaña Rutinas de la Biblioteca se recorre por carpetas, una por alumno o con otro nombre, y adentro otras (Meso 1, Meso 2…). La ubicación va en `carpeta` de la rutina ("Facu / Meso 1"); las carpetas creadas, en `usuarios/{uid}.carpetasRutinas`, así que cada entrenador tiene las suyas y no hacen falta reglas nuevas. Borrar una carpeta no borra rutinas: pasan a la de arriba. Botón "Carpeta de rutinas" en la ficha del alumno. Al guardar una sesión en la biblioteca se elige la carpeta (viene la del alumno) y al asignar desde la biblioteca aparecen primero las suyas. |
| 29-12-2026 | **Elegir ejercicio en dos pasos** (`js/elegir.js`): al tocar el casillero "Ejercicio" o "+ Ejercicio" se abre una ventana con los tipos y, al elegir uno, todos los ejercicios de ese tipo con su miniatura. También se puede buscar por nombre o usar uno que no está en la biblioteca. Reemplaza al desplegable "Tipo de ejercicio" y a la lista del navegador, en rutinas, bloques, sesiones y la hoja de ejercicio del calendario. Al cambiar un ejercicio por otro, cambia también su video. |
| 30-12-2026 | **Cambiar el tipo de un ejercicio** (la agrupación: Rodilla dominante un pie, etc.): "Cambiar tipo" en la lista y en la ficha del ejercicio, y el lápiz en la ventana de elegir ejercicio. En la base se guarda en `baseNombres` (campo `categorias`, junto al nombre cambiado; vacío = como vino) y lo ven los entrenadores con quienes se comparten alumnos. No hacen falta reglas nuevas. "Finalizador de cuádriceps y glúteos" (hoy "Step Down atras sostenido") pasa a Rodilla dominante un pie. |
| 30-12-2026 | **Guardar rutinas ya armadas en carpetas:** en el detalle de la rutina, el botón "Guardar en carpeta" (o "Cambiar de carpeta") la mueve sin entrar a editarla; adentro de una carpeta, "Agregar rutinas" deja marcar varias y traerlas juntas. Usa el mismo campo `carpeta`: no hacen falta reglas nuevas. |
| 30-12-2026 | **Planilla en la compu:** al armar rutinas, bloques y sesiones, KG, Rep y Series ocupan lo justo y el lugar que sobra va al nombre del ejercicio (mínimo 350 px). Con muchas semanas la tabla se desliza al costado y el nombre queda fijo. En el celular no cambia. |
| 30-12-2026 | **Los saltos son Balísticos, no Potencia** (decisión de Fer): "Drop jump", "Salto horizontal a un pie" y "Saltos para potenciar el sprint" (hoy "Saltos asistidos c/banda") pasan a Balísticos en la base. Un ejercicio propio de tipo "Pliometría y saltos" sin agrupación también cuenta como Balístico. |
| 30-12-2026 | **Qué va en Potencia** (decisión de Fer): solo los derivados del levantamiento de pesas (cargadas, arranques, segundos tiempos, empujes de fuerza) con sus regresiones y progresiones. Los saltos y el swing van en Balísticos. "Potencia para la aceleración" (hoy "Swing") pasa a Balísticos. |
| 30-12-2026 | **Insertar bloques armados** (`elegirBloques` en `js/elegir.js`): al armar una rutina o una sesión, el botón abre una ventana con los bloques guardados y los de las otras rutinas, con sus ejercicios, filtros por parte (Entrada en calor, Potencia, Parte principal, Zona media, Vuelta a la calma) y buscador. Se marcan varios y entran en ese orden; si hay un bloque vacío de esa parte, ocupan su lugar. Se insertan como copia: cambiarlos no toca el original. La parte se deduce del nombre del bloque (`parteDe`), no se guarda nada nuevo. Reemplaza al desplegable "Bloque guardado…". |
| 30-12-2026 | **Planilla como Excel** (`planillaConTeclado` en `js/biblioteca.js`): las flechas mueven entre casilleros, Enter baja (Shift+Enter sube) y ya no guarda la rutina; al llegar, el casillero queda elegido y escribir reemplaza (F2 o segundo clic para corregir adentro). Lo que se escribe en la semana 1 se copia solo en las siguientes, menos en las que ya se cambiaron a mano. Vale para rutinas, bloques y sesiones. |
| 30-12-2026 | **Unir ejercicios desde la planilla:** el eslabón al lado del nombre une el ejercicio con el de arriba (campo `junto`, como antes) y combina sus casilleros de Series; tocándolo de nuevo se separan. El alumno ve "Estos 2 van juntos, uno atrás del otro" arriba de los unidos, en la lista y al entrenar. |
| 30-12-2026 | **Ejercicios A1, A2, B1…** (`letrasDe` y `codigoHtml` en `js/biblioteca.js`): la letra es el bloque y el número, el orden. La entrada en calor (por el nombre del bloque: calor, activación, movilidad) no lleva letra, así que el primer bloque de trabajo es el A. Se calcula solo, no se guarda. Se ve en la planilla, el calendario, Zapping y lo que ve el alumno. |
| 30-12-2026 | **Vista Día más limpia:** la sesión muestra solo los bloques y sus ejercicios. "Editar bloques" saca a la vista los controles (+ Ejercicio, nombre, subir, bajar, quitar, + Bloque) y "Listo" los esconde; una sesión sin ejercicios arranca editándose. Los títulos llevan la letra (`tituloBloque`): "A · Potencia". |
| 30-12-2026 | **Insertar bloques desde el calendario:** en la vista Día, "+ Insertar bloques" suma a la sesión bloques guardados o de otras rutinas, y "+ Sesión con bloques" crea una sesión con ellos. Usa la misma ventana que la planilla, que suma el filtro "Solo mis bloques guardados". La entrada en calor entra adelante y el resto al final (`ponerBloques`); en el calendario entra la semana 1. |
| 30-12-2026 | **"Editar bloques" del calendario abre la planilla** de esa sesión (KG, Rep y Series, unir, mover, insertar), también para grupos y equipos (`viewSesionGrupo`, ruta `#/sesion-grupo/…`): guarda para todos los integrantes menos los adaptados y se puede deshacer. Reemplaza a los controles que aparecían dentro de la vista Día. Tocar un ejercicio sigue abriendo su ventana. |
| 30-12-2026 | **Planificar desde la vista Día:** el nombre de cada bloque se cambia ahí mismo (Enter o salir del casillero guarda); la flechita muestra u oculta. "+ Ejercicio", al lado de Copiar y Quitar sesión, suma de a uno eligiendo el bloque o "+ Bloque nuevo". La planilla de un equipo o grupo muestra al costado el resto de la semana, como la de un alumno (`restoSemana`). |
| 30-12-2026 | **Guardar en biblioteca desde el calendario:** en la vista Día, el botón guarda una copia de la sesión como rutina de 1 semana, con nombre y carpeta (viene la del alumno). Vale para alumnos, grupos y equipos (`guardarComoRutina` en `js/carpetas.js`). |
| 31-12-2026 | **El alumno no ve el nombre de la rutina**, solo el día que le toca (`diaDe` en `js/alumno.js`). El nombre queda para los entrenadores. |
| 31-12-2026 | **Avisos de rutinas al celular del alumno** (`scripts/avisos-alumnos.js`, corre con los avisos de mensajes): "Tenés rutina nueva" 10 minutos después de la última asignación (la app marca `chats/{alumnoId}.pendRutina`; no hacen falta reglas nuevas) y "Hoy te toca entrenar" una vez por día desde las 8, si no empezó. Entre las 22 y las 8 no se manda nada. En la pantalla principal del alumno hay un botón "Activar avisos". **Para que lleguen a tiempo hace falta el cronjob externo** (ver "Avisos de mensajes rápidos"): sin él corren unas 4 veces por día. |
| 31-12-2026 | **Inicio del entrenador renovado** (`js/panel.js`, estilos al final de `css/premium.css`): el encabezado de acero sigue al de la barra de secciones y lo claro es una hoja apoyada encima. Ahí van el saludo, quiénes entrenan ahora con su avance (o el próximo entrenamiento), las herramientas y la semana de todos en discos de pesas vistos de frente, uno por día (el aro naranja es la parte de las sesiones ya hecha; `discosSemana`). El aro de cada alumno es lo que lleva hecho de la semana. Las tarjetas de los alumnos son chicas (nombre, qué pasa hoy, avisos, último bienestar y la semana en circulitos con la letra del día). Los filtros muestran solo los que tienen a alguien y se suma "Sin marcar". "Últimos reportes" aparece cuando hay alguno. En la barra de la izquierda va el escudo solo y grande, porque ya dice el nombre. |
| 31-12-2026 | **Presentación con título de película** (`nombre` y `armarLetras` en `js/intro.js`): el nombre va chico, en acero con filo de luz, letras separadas, "DE" más chico y un reflejo en el piso. Arranca casi a oscuras y una luz cálida lo enciende de izquierda a derecha mientras la corredora toma carrera; cuando el levantador traba la barra lo cruza un reflejo. La corredora hace un **salto en largo** (`SALTO`, `cadera` y `polvo`): pica a los 1,2 s, cae a los 2 s, justo cuando el levantador traba arriba, y sale de vuelta a la pose del logo. El cajón de arena no se dibuja, a pedido de Fer; solo se levanta un polvo leve. Corre y salta de su lado, un poco más chica (`tamano`), para no taparse con el levantador. Se probó una versión en 3D grande y quedó infantil. Con "reducir movimiento" se ve quieto. Dura 4 s. |
| 31-12-2026 | **La rutina, más chica en el celular** (pedido de Fer; final de `css/premium.css`, solo hasta 899 px): al entrenar, en la lista de ejercicios del alumno y en la vista Día, los renglones, miniaturas y textos son más chicos y van más juntos, para ver casi toda la rutina sin bajar. Los casilleros de kilos y reps siguen con letra de 16px: con menos, el iPhone agranda la pantalla al tocarlos. |
| 31-12-2026 | **Los kilos se completan solos** (pedido de Fer; `copiarKilos` en `js/registro.js`): lo que se escribe en la primera serie pasa a las siguientes del mismo ejercicio, al entrenar y en Zapping. Cambiar otra serie a mano cambia solo esa. Si las series tienen cargas indicadas distintas (40/50/60), no se copia. El ✓ sigue siendo de cada serie. |
| 31-12-2026 | **Zapping compacto** (pedido de Fer; final de `css/premium.css`): las series van de a dos por renglón y el nombre con su indicación en uno solo. En la compu, con un solo alumno, los ejercicios van en dos columnas. |
| 31-12-2026 | **Saludo con apodo** (`nombreSaludo` en `js/registro.js`): el alumno ve "Hola, " + el campo `apodo` de su ficha ("Nombre para saludar", lo carga el entrenador en Datos). Si está vacío va el primer nombre; en las jugadoras del club (con `clubId`), que están como "Apellido Nombre", lo que sigue al apellido. Los apodos se copiaron una vez de la app del club: si cambian allá, hay que cambiarlos también acá. |

## 11. Estado de la app

| Parte | Estado |
|---|---|
| Base: ingreso, menú y colores | Hecha |
| Ficha de alumno (datos, objetivo, lesiones, implementos, notas) | Hecha |
| Conexión con Firebase (cuentas y datos en la nube) | Hecha |
| Publicación de la app | Hecha (29-12-2026): **https://fuerza-de-calidad.web.app** (Firebase Hosting, se publica sola con cada subida a main). La dirección vieja de GitHub Pages queda activa solo para redirigir a la nueva |
| Compartir alumno con otro entrenador (pestaña Entrenadores de la ficha) | Hecha |
| Elegir con quién compartir al crear un alumno | Hecha |
| Rutinas y asignaciones en Firebase | Hay que pegar las reglas nuevas de `firestore.rules` en la consola (02-12-2026) |
| Invitación al alumno por link (ficha → Cuenta) | Hecha (14-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola |
| El alumno completa sus datos al aceptar la invitación y en "Mis datos" | Hecha (14-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola |
| Link de equipo (eligen su nombre) y link abierto (crean su perfil) | Hecha (22-12-2026) |
| Invitación por WhatsApp al crear un alumno | Hecha (14-12-2026). Al guardar un alumno nuevo se crea el link y aparece "Enviar invitación por WhatsApp", que abre el chat con su número |
| Biblioteca: rutinas por bloques con resumen (series, reps y tiempo) | Hecha |
| Rutinas en formato planilla, por semanas, con ejercicios unidos | Hecha (03-12-2026) |
| Biblioteca completa: ejercicios, plantillas, bloques, rutinas con detalle y gráfico, programas, cuestionarios y hábitos (`js/biblioteca.js`) | Hecha. Hay que pegar las reglas nuevas de `firestore.rules` en la consola |
| Cuestionarios y hábitos: que el alumno los complete y reciba avisos | Pendiente (depende del lado del alumno) |
| Asignar rutinas por día (calendario, con repetición semanal) | Hecha |
| Panel de calendario por alumno: semana/mes, sesiones por día, crear, editar, copiar y quitar (14-12-2026) | Hecha |
| Calendario: vista Día con historial y resumen, editor por serie, filtro por estado, deshacer/rehacer, grupos y equipos (`js/calendario.js`) | Hecha (14-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola para que funcionen los grupos |
| Rutinas de hoy en Inicio | Reemplazada por el panel del entrenador |
| Panel del entrenador en Inicio: resumen de todos los alumnos (hoy, semana, bienestar y últimos reportes) | Hecha (14-12-2026) |
| Lado del alumno: ver sus rutinas (hoy y próximos 7 días) | Hecha (14-12-2026) |
| Lado del alumno: modo entrenamiento con kg y reps por serie, reporte y wellness | Hecha (14-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola |
| Eliminar alumnos (ficha y varios desde la lista) | Hecha (15-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola: hasta entonces, eliminar da "No tenés permiso" y no borra nada |
| Carpetas por equipo en la lista de Alumnos y en el Inicio | Hecha (15-12-2026) |
| Wellness del alumno paso a paso con caritas | Hecha (15-12-2026) |
| Mensajes entre alumno y entrenadores | Hecha (15-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola |
| Notificaciones de mensajes al celular | Hecha (15-12-2026). `vapidKey` y secreto `FIREBASE_SA` cargados. Para que lleguen en 1 o 2 minutos con la app cerrada falta configurar el cronjob externo (ver "Avisos de mensajes rápidos") |
| Sesiones adaptadas para una integrante de un grupo o equipo | Hecha (15-12-2026) |
| Aviso de alumnos que se quedan sin rutina (Inicio y celular) | Hecha (22-12-2026) |
| Mensajes del alumno en cada ejercicio | Hecha (22-12-2026) |
| Progresión, Estadísticas, Informe del mes, Zapping, Evaluaciones y "La última vez" | Hecha (22-12-2026) |
| Entrenar sin señal: respaldo en el celular y envío automático | Hecha (25-12-2026) |
| Instalar la app en celular y compu (PWA) | Hecha (15-12-2026) |
| Cambiar nombres de ejercicios (Míos y base, compartido) | Hecha (19-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola: hasta entonces, cambiar nombres de la base da error |
| Eliminar ejercicios propios desde la lista y quitar ejercicios de la base para los dos | Hecha (19-12-2026). Hay que pegar las reglas nuevas de `firestore.rules` en la consola: hasta entonces, quitar de la base da error |

**Archivos**
- `index.html`: la página de la app.
- `css/app.css`: colores y estilos.
- `js/app.js`: las pantallas (ingreso, inicio, alumnos, perfil) y las rutas.
- `js/calendario.js`: el calendario de alumnos, grupos y equipos (día, semana y mes).
- `js/panel.js`: el Inicio del entrenador, con el resumen de todos los alumnos.
- `js/alumno.js`: el lado del alumno (invitación para crear la cuenta y su pantalla de rutinas).
- `js/biblioteca.js`: todas las pantallas de la biblioteca.
- `js/seguimiento.js`: Estadísticas, Informe del mes y Evaluaciones.
- `js/zapping.js`: carga en vivo de varios alumnos.
- `js/registro.js`: lectura de lo que cargó el alumno (kilos, series, la última vez).
- `css/premium.css`: la capa visual (acero y carbón, tipografía, botones).
- `js/iconos.js`: íconos de línea y anillo de avance.
- `js/respaldo.js`: respaldo en el celular de lo que carga el alumno, hasta que llega a la nube.
- `js/instalar.js`: instalar la app (aviso, botón e instrucciones para iPhone).
- `js/store.js`: guardado de datos (modo de prueba o Firebase).
- `js/firebase-config.js`: configuración de Firebase.
- `firestore.rules`: reglas de seguridad. Cada vez que cambian, hay que pegarlas en Firebase → Firestore Database → Reglas → Publicar.

Mientras Firebase no esté conectado, la app funciona en modo de prueba: guarda los datos solo
en el dispositivo y muestra dos alumnos de ejemplo.

## Avisos de mensajes rápidos (cronjob externo)
1. En GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
   Solo el repositorio `fuerza-de-calidad`, permiso **Actions: Read and write**. Copiar el token.
2. En https://cron-job.org (cuenta gratis) → Create cronjob:
   - URL: `https://api.github.com/repos/nicodim23-ui/fuerza-de-calidad/actions/workflows/avisos-mensajes.yml/dispatches`
   - Cada 1 minuto. Avanzado → método **POST**, cuerpo `{"ref":"main"}`.
   - Encabezados: `Authorization: Bearer EL_TOKEN`, `Accept: application/vnd.github+json`, `Content-Type: application/json`.
3. Probar: en GitHub → Actions → "Avisos de mensajes" tienen que aparecer corridas cada minuto (respuesta 204 en cron-job.org).
El token vence: cuando venza, generar otro y cambiarlo en cron-job.org.
