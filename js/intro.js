/* Presentación al abrir la app: la corredora corre en el lugar y el levantador hace un empuje de fuerza.
   Los personajes son las piezas del logo (img/intro/piezas.webp) unidas por articulaciones y dibujadas
   sobre el escudo limpio (img/intro/fondo.webp). Al final se funde con el logo original.
   Todas las medidas están en puntos del logo (512 x 512). Se saltea tocando. */
(function () {
  var el = document.getElementById('intro'); if (!el) return;
  if (document.documentElement.classList.contains('sin-intro')) { el.remove(); return; }
  try { sessionStorage.setItem('fdc-intro', '1'); } catch (e) {}
  var DURA = 3.7, FUNDE = 3.05, CICLO = .6;           // segundos: total, cuándo vuelve al logo, dos zancadas
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, fin = false, empezo = false;
  var cv = el.querySelector('canvas'), logo = el.querySelector('.il-logo'), c = cv.getContext('2d');
  function cerrar() { if (fin) return; fin = true; el.classList.add('out'); setTimeout(function () { el.remove(); }, 450); }
  el.addEventListener('click', cerrar);
  setTimeout(cerrar, 6500);

  // Pieza: [x, y en la lámina, x, y en el logo, ancho, alto], al doble de tamaño
  var P = {"lcuerpo":[0,0,513,406,345,410],"torso":[349,0,189,339,225,275],"barra":[0,414,477,270,485,189],"muslo":[489,414,234,526,179,138],"ante2":[672,414,143,441,85,127],"brazo2":[761,414,194,446,66,119],"ante":[831,414,388,375,119,111],"pierna":[0,607,237,618,141,111],"lbrazo":[145,607,653,407,71,109],"pie":[220,607,334,703,67,86],"lante":[291,607,630,366,52,79],"brazo":[347,607,294,373,127,71],"rbrazo":[478,607,776,433,63,71],"rante":[545,607,807,392,47,68],"cola":[596,607,255,330,109,62]};
  var R = Math.PI / 180, piezas, fondo, oscuras;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function suave(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  // Curva suave que pasa por varios puntos [momento, valor]
  function curva(k, t) {
    if (t <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * suave((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
    return k[k.length - 1][1];
  }
  // Curva cerrada (Catmull-Rom) para el ciclo de carrera
  function ciclo(k, p) {
    p = ((p % 1) + 1) % 1; var n = k.length, i = 0;
    while (i < n - 1 && k[i + 1][0] <= p) i++;
    function q(j) { var v = Math.floor(j / n), a = k[((j % n) + n) % n]; return [a[0] + v, a[1]]; }
    var a = q(i - 1), b = q(i), d = q(i + 1), e = q(i + 2), h = d[0] - b[0], u = (p - b[0]) / h;
    var m1 = (d[1] - a[1]) / (d[0] - a[0]) * h, m2 = (e[1] - b[1]) / (e[0] - b[0]) * h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * d[1] + (u3 - u2) * m2;
  }
  // Dibuja una pieza llevando su articulación (px, py) al punto a, girada
  function pieza(n, px, py, a, giro, lejos) {
    var q = P[n]; c.save(); c.translate(a[0], a[1]); c.rotate(giro); c.translate(-px, -py);
    c.drawImage(lejos ? oscuras : piezas, q[0], q[1], q[4], q[5], q[2] / 2, q[3] / 2, q[4] / 2, q[5] / 2); c.restore();
  }
  function ang(a, b) { return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  function punto(o, a, g, l) { return [o[0] - Math.sin(a * R) * l, o[1] + Math.cos(a * R) * l]; }

  /* ---- Corredora: ángulos desde la vertical, positivo hacia adelante ---- */
  var CADERA = [[0, 30], [.14, 8], [.3, -36], [.45, -28], [.62, 18], [.78, 62], [.88, 56]];
  var RODILLA = [[0, 20], [.14, 40], [.3, 16], [.45, 72], [.62, 118], [.78, 112], [.88, 62]];
  var TOBILLO = [[0, 4], [.14, 30], [.3, 8], [.45, -4], [.62, 0], [.78, 4], [.88, 8]];
  function pierna(p, cad) {
    var h = ciclo(CADERA, p), k = ciclo(RODILLA, p), t = ciclo(TOBILLO, p);
    var rod = punto(cad, h, 0, 65.4), tob = punto(rod, h - k, 0, 62);
    var gp = (h - k + 52.2 + t) * R;
    function pie(x, y) { x -= 180; y -= 357; return tob[1] + x * Math.sin(gp) + y * Math.cos(gp); }
    return { h: h, k: k, rod: rod, tob: tob, gp: gp, bajo: Math.max(pie(168, 394), pie(200, 364), pie(186, 386)) };
  }
  // Altura de la cadera para que el pie que apoya toque el piso, suavizada a lo largo del ciclo
  var ALT = [], N = 60;
  (function () {
    var a = [], i, j;
    for (i = 0; i < N; i++) a.push(clamp(399 - Math.max(pierna(i / N, [188, 287]).bajo, pierna(i / N + .5, [188, 287]).bajo), -24, 2));
    for (i = 0; i < N; i++) { var s = 0, w = 0; for (j = -5; j <= 5; j++) { var g = 6 - Math.abs(j); s += a[(i + j + N) % N] * g; w += g; } ALT.push(s / w); }
  })();
  function altura(p) { p = ((p % 1) + 1) % 1 * N; var i = Math.floor(p), f = p - i; return ALT[i % N] * (1 - f) + ALT[(i + 1) % N] * f; }
  function dibPierna(p, cad, lejos) {
    var q = pierna(p, cad);
    pieza('pie', 180, 357, q.tob, q.gp, lejos);
    pieza('pierna', 131, 319, q.rod, (q.h - q.k + 52.2) * R, lejos);
    pieza('muslo', 188, 287, cad, (q.h - 60.7) * R, lejos);
  }
  function corredora(t) {
    var p = .78 + (t - FUNDE) / CICLO, s = Math.cos(2 * Math.PI * (p - .78)), s2 = Math.cos(4 * Math.PI * (p - .7));
    var cad = [188, 287 + altura(p)], giro = (1.2 * s + .8 * s2 - 1) * R;
    function T(x, y) { x -= 188; y -= 287; return [cad[0] + x * Math.cos(giro) - y * Math.sin(giro), cad[1] + x * Math.sin(giro) + y * Math.cos(giro)]; }
    // brazo de atrás
    var h2 = T(124, 235), a2 = -26 + 51 * s, f2 = 112 + 16 * s, cod2 = punto(h2, a2, 0, 43);
    pieza('brazo2', 124, 235, h2, (a2 - 28) * R, true);
    pieza('ante2', 104, 272, cod2, (a2 + f2 - 152) * R, true);
    dibPierna(p + .5, [cad[0] + 7, cad[1] + 3], true);
    pieza('cola', 132, 183, T(132, 183), giro + (9 * Math.sin(4 * Math.PI * p - .6) + 2) * R);
    pieza('torso', 188, 287, cad, giro);
    dibPierna(p, cad, false);
    // brazo de adelante
    var h1 = T(160, 208), a1 = -45 - 57 * s, f1 = 69 - 19 * s, cod1 = punto(h1, a1, 0, 42);
    pieza('ante', 201, 199, cod1, (a1 + f1 + 54) * R);
    pieza('brazo', 160, 208, h1, (a1 + 102.4) * R);
  }

  /* ---- Levantador: baja la barra, flexiona, empuja, pelea el punto difícil y traba arriba ---- */
  var BARRA = [[.35, 0], [.95, 1], [1.38, 1], [1.56, .42], [1.78, .3], [2.0, -.03], [2.15, 0]];
  var FLEX = [[.35, 0], [.95, 3], [1.12, 3], [1.36, 15], [1.52, -2], [1.7, 1], [2.1, 0]];
  function brazo(hom, mano, l1, l2, lado) {
    var dx = mano[0] - hom[0], dy = mano[1] - hom[1], d = Math.hypot(dx, dy), m = Math.min(d, (l1 + l2) * .999);
    var a = Math.acos(clamp((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m), -1, 1)), g = Math.atan2(dy, dx) + lado * a;
    return [hom[0] + Math.cos(g) * l1, hom[1] + Math.sin(g) * l1];
  }
  function levantador(t) {
    var b = curva(BARRA, t), d = curva(FLEX, t), q = P.lcuerpo;
    var tiembla = t > 1.5 && t < 2.5 ? Math.sin(t * 95) * .7 * (t < 2 ? 1 : (2.5 - t) * 2) : 0;
    // cuerpo: de la cadera para arriba baja entero; las piernas se comprimen contra el piso
    var x = q[2] / 2, y = q[3] / 2, w = q[4] / 2, corte = 325, piso = 404, sc = (corte - y) * 2, al = q[5] - sc;
    c.drawImage(piezas, q[0], q[1] + sc, q[4], al, x, corte + d, w, (piso - corte - d) * (al / 2) / (piso - corte));
    c.drawImage(piezas, q[0], q[1], q[4], sc + 1, x, y + d, w, corte - y + .5);
    var by = 63 * b + d * (b > .5 ? 1 : b * 2), giro = tiembla * .5 * R;
    function M(px, py) { px -= 371; py -= 181; return [371 + px * Math.cos(giro) - py * Math.sin(giro), 181 + by + tiembla * .5 + px * Math.sin(giro) + py * Math.cos(giro)]; }
    var hi = [350, 247 + d], hd = [394, 243 + d], mi = M(322, 184), md = M(421, 197);
    var ci = brazo(hi, mi, 38.5, 30.7, -1), cd = brazo(hd, md, 27.7, 26.6, 1);
    if (Math.abs(b) < .02) { ci = [332, 213 + d]; cd = [412, 222 + d]; }
    pieza('lbrazo', 350, 247, hi, ang(hi, ci) - ang([350, 247], [332, 213]));
    pieza('rbrazo', 394, 243, hd, ang(hd, cd) - ang([394, 243], [412, 222]));
    pieza('lante', 322, 184, mi, ang(mi, ci) - ang([322, 184], [332, 213]));
    pieza('rante', 421, 197, md, ang(md, cd) - ang([421, 197], [412, 222]));
    pieza('barra', 371, 181, [371, 181 + by + tiembla * .5], giro);
  }

  function cuadro(t) {
    var k = cv.width / 512;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high';
    c.drawImage(fondo, 0, 0, 512, 512);
    // rayas de velocidad detrás de la corredora
    c.lineCap = 'round';
    for (var i = 0; i < 7; i++) {
      var f = ((t * 1.9 + i * .37) % 1), y = [205, 226, 250, 281, 303, 332, 352][i], x = 150 + f * 85;
      c.globalAlpha = Math.sin(f * Math.PI) * .75 * suave((FUNDE - t) * 4); c.strokeStyle = '#F4F4F6'; c.lineWidth = i % 2 ? 1.6 : 2.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y); c.stroke();
    }
    c.globalAlpha = 1;
    levantador(t); corredora(Math.min(t, FUNDE + .12));
    logo.style.opacity = suave((t - FUNDE) / .22);
  }

  function arrancar() {
    if (empezo) return; empezo = true;
    if (quieto || !fondo || !piezas) { el.classList.add('go', 'quieta'); setTimeout(cerrar, 1100); return; }
    var lado = Math.round(Math.min(760, cv.clientWidth * Math.min(3, window.devicePixelRatio || 1))); cv.width = cv.height = lado;
    oscuras = document.createElement('canvas'); oscuras.width = piezas.width; oscuras.height = piezas.height;
    var o = oscuras.getContext('2d'); o.drawImage(piezas, 0, 0); o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(18,21,28,.45)'; o.fillRect(0, 0, oscuras.width, oscuras.height);
    cuadro(0); el.classList.add('go');
    if (window.__introCuadro) { window.__introCuadro = cuadro; return; }   // solo para las pruebas
    var t0 = 0;
    requestAnimationFrame(function paso(n) {
      if (!t0) t0 = n; var t = (n - t0) / 1000;
      cuadro(Math.min(t, DURA)); if (t >= DURA) cerrar(); if (!fin) requestAnimationFrame(paso);
    });
  }
  function cargar(src) { return new Promise(function (ok, mal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = mal; i.src = src; }); }
  Promise.all([cargar(el.dataset.fondo), cargar(el.dataset.piezas)]).then(function (r) { fondo = r[0]; piezas = r[1]; arrancar(); }, arrancar);
  setTimeout(arrancar, 1800);
})();
