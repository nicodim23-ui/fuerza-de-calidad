# Fuerza de Calidad — instrucciones para Claude

Esta app la arman dos personas, Nico y Fer, cada uno con su propio Claude, sobre este mismo
repositorio. Seguí estas reglas para no pisarse.

## Antes de empezar
- Leé `NOTAS.md`: tiene qué es la app, las decisiones tomadas y el estado de cada parte.
- Traé la última versión: `git pull` sobre `main` antes de cambiar cualquier cosa.
- Preguntá qué parte va a trabajar la persona y recordale avisarle al otro.

## Mientras trabajás
- Hablá en español rioplatense, en palabras simples: quienes usan esto son entrenadores, no programadores.
- La app es una web app sin herramientas de compilación: HTML, CSS y JavaScript en módulos.
  - `index.html`, `css/app.css`, `js/app.js` (pantallas), `js/store.js` (datos), `js/firebase-config.js`.
- Pensada primero para celular (iPhone). Probá a 390 px de ancho.
- Respetá los colores del logo definidos en `css/app.css` y en `NOTAS.md`.
- Los datos van a Firebase (Authentication + Firestore). Si cambiás qué se guarda o quién lo ve,
  actualizá también `firestore.rules` y avisá que hay que pegarlas en la consola de Firebase.
- Cambios chicos y probados. No borres partes que hizo el otro sin preguntar.

## Al terminar
- Actualizá la tabla "Estado de la app" y "Decisiones tomadas" en `NOTAS.md` si corresponde.
- Antes de subir, corré `./version.sh`: cambia el número de versión de los archivos para que los
  navegadores bajen la última y no muestren una vieja guardada. Si agregás un archivo `.js` nuevo,
  importalo con `?v=` igual que los demás.
- Subí los cambios a `main` con un mensaje claro en español (`git pull` antes del `git push`).
- La app se publica sola en Firebase Hosting: https://fuerza-de-calidad.web.app
  (workflow `.github/workflows/publicar-firebase.yml`). Puede tardar uno o dos minutos en verse el cambio.
- La dirección vieja de GitHub Pages sigue activa solo para mandar a la nueva: no la desactives
  y no saques la redirección del comienzo de `index.html`.
