/* Presentación al abrir la app: la corredora hace un salto en largo y el levantador, un empuje de fuerza.
   Los personajes son las piezas del logo (img/intro/piezas.webp) unidas por articulaciones y dibujadas
   sobre el escudo limpio (img/intro/fondo.webp). Al final se funde con el logo original.
   Todas las medidas están en puntos del logo (512 x 512). Se saltea tocando. */
(function () {
  var el = document.getElementById('intro'); if (!el) return;
  if (document.documentElement.classList.contains('sin-intro')) { el.remove(); return; }
  try { sessionStorage.setItem('fdc-intro', '1'); } catch (e) {}
  var DURA = 4, FUNDE = 3.05, CICLO = .6;           // segundos: total, cuándo vuelve al logo, dos zancadas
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
    return pata(h, k, h - k + 52.2 + t, cad);
  }
  // Una pierna a partir de sus ángulos: cadera, rodilla y pie
  function pata(h, k, gr, cad) {
    var rod = punto(cad, h, 0, 65.4), tob = punto(rod, h - k, 0, 62);
    var gp = gr * R;
    function pie(x, y) { x -= 180; y -= 357; return tob[1] + x * Math.sin(gp) + y * Math.cos(gp); }
    return { h: h, k: k, gr: gr, rod: rod, tob: tob, gp: gp, bajo: Math.max(pie(168, 394), pie(200, 364), pie(186, 386)) };
  }
  // Altura de la cadera para que el pie que apoya toque el piso, suavizada a lo largo del ciclo
  var ALT = [], N = 60;
  (function () {
    var a = [], i, j;
    for (i = 0; i < N; i++) a.push(clamp(399 - Math.max(pierna(i / N, [188, 287]).bajo, pierna(i / N + .5, [188, 287]).bajo), -24, 2));
    for (i = 0; i < N; i++) { var s = 0, w = 0; for (j = -5; j <= 5; j++) { var g = 6 - Math.abs(j); s += a[(i + j + N) % N] * g; w += g; } ALT.push(s / w); }
  })();
  function altura(p) { p = ((p % 1) + 1) % 1 * N; var i = Math.floor(p), f = p - i; return ALT[i % N] * (1 - f) + ALT[(i + 1) % N] * f; }
  function dibPierna(q, cad, lejos) {
    pieza('pie', 180, 357, q.tob, q.gp, lejos);
    pieza('pierna', 131, 319, q.rod, (q.h - q.k + 52.2) * R, lejos);
    pieza('muslo', 188, 287, cad, (q.h - 60.7) * R, lejos);
  }
  // Curva que pasa por los puntos sin frenar en cada uno (para el salto)
  function fluida(k, t) {
    var n = k.length, i = 0; if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
    while (k[i + 1][0] <= t) i++;
    var a = k[Math.max(0, i - 1)], b = k[i], d = k[i + 1], e = k[Math.min(n - 1, i + 2)], h = d[0] - b[0], u = (t - b[0]) / h, u2 = u * u, u3 = u2 * u;
    var m1 = i ? (d[1] - a[1]) / (d[0] - a[0]) * h : 0, m2 = i + 2 < n ? (e[1] - b[1]) / (e[0] - b[0]) * h : 0;
    return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * d[1] + (u3 - u2) * m2;
  }

  /* ---- Salto en largo: corre, pica, vuela, cae como en un cajón de arena (que no se dibuja) y sale de vuelta a la pose del logo.
     Se queda siempre de su lado del escudo, sin tapar al levantador: el avance lo dan las rayas de velocidad.
     Cae a los 2 s, justo cuando el levantador traba la barra. ---- */
  var PICA = 1.2, CAE = 2, SALE = 2.36, FIN = 3.02, TOBI = 110, PISO = 399;
  function brazosDe(s) { return { a1: -45 - 57 * s, f1: 69 - 19 * s, a2: -26 + 51 * s, f2: 112 + 16 * s }; }
  function poseCorre(p) {
    var o = [0, 0], a = pierna(p, o), b = pierna(p + .5, o), s = Math.cos(2 * Math.PI * (p - .78)), s2 = Math.cos(4 * Math.PI * (p - .7)), q = brazosDe(s);
    return { h: a.h, k: a.k, g: a.gr, h2: b.h, k2: b.k, g2: b.gr, giro: 1.2 * s + .8 * s2 - 1, a1: q.a1, f1: q.f1, a2: q.a2, f2: q.f2 };
  }
  var T_ = [PICA, 1.46, 1.76, CAE, 2.15, SALE, 2.68, FIN];
  // Cada renglón: vuelo abierto, piernas adelante, caída, se hunde, abajo, empuja para salir (la primera y la última pose salen de la carrera)
  var SALTO = { h: [-6, 58, 60, 94, 96, 74], k: [72, 60, 14, 110, 114, 122], g: [-34, 40, 74, 50, 50, 14], h2: [54, 64, 65, 90, 92, 18], k2: [44, 54, 9, 104, 108, 44], g2: [36, 46, 74, 50, 50, 34],
    giro: [13, -3, -18, -25, -21, -8], a1: [70, 130, 78, -8, -46, -70], f1: [28, 14, 14, 30, 36, 50], a2: [132, 136, 84, 14, -14, 8], f2: [18, 14, 14, 40, 58, 104] };
  var curvas = null;
  function pose(t) {
    if (t < PICA) return poseCorre(.3 + (t - PICA) / CICLO);
    if (!curvas) { var a = poseCorre(.3), z = poseCorre(.78); curvas = {}; Object.keys(SALTO).forEach(function (n) { curvas[n] = [a[n]].concat(SALTO[n], z[n]).map(function (v, i) { return [T_[i], v]; }); }); }
    var o = {}; Object.keys(curvas).forEach(function (n) { o[n] = fluida(curvas[n], t); }); return o;
  }
  // Mientras corre y salta va un poco más chica, para entrar entera en su lado; crece al volver a la pose del logo
  function tamano(t) { return .86 + .14 * suave((t - 2.52) / .5); }
  // Lo que hay que bajar la cadera para que el pie más bajo toque el piso
  function apoyo(q) { return PISO - Math.max(pata(q.h, q.k, q.g, [0, 0]).bajo, pata(q.h2, q.k2, q.g2, [7, 3]).bajo); }
  function cadera(t, q) {
    var sube = 287 + altura(.3), xp = 148, cae = pose(CAE), xc = TOBI - tamano(CAE) * pata(cae.h, cae.k, cae.g, [0, 0]).tob[0];
    if (t < PICA) return [xp, 287 + altura(.3 + (t - PICA) / CICLO)];
    if (t < CAE) { var u = (t - PICA) / (CAE - PICA); return [xp + (xc - xp) * u, sube + (apoyo(cae) - sube) * u - 4 * 46 * u * (1 - u)]; }
    // en la arena los pies quedan clavados y el cuerpo pasa por encima
    var m = suave((t - SALE) / (FIN - SALE)), f = suave((t - FIN + .34) / .34), x = TOBI - tamano(CAE) * pata(q.h, q.k, q.g, [0, 0]).tob[0];
    if (t > SALE) { var qs = pose(SALE); x = TOBI - tamano(CAE) * pata(qs.h, qs.k, qs.g, [0, 0]).tob[0]; }
    return [x + (188 - x) * m, apoyo(q) * (1 - f) + (287 + altura(.78)) * f];
  }
  function corredora(t) {
    var q = pose(t), cad = cadera(t, q), giro = q.giro * R, vuela = t > PICA && t < CAE ? Math.sin((t - PICA) / (CAE - PICA) * Math.PI) : 0;
    function T(x, y) { x -= 188; y -= 287; return [cad[0] + x * Math.cos(giro) - y * Math.sin(giro), cad[1] + x * Math.sin(giro) + y * Math.cos(giro)]; }
    var c2 = [cad[0] + 7, cad[1] + 3], e = tamano(t);
    c.save(); c.translate(cad[0], PISO); c.scale(e, e); c.translate(-cad[0], -PISO);
    // brazo de atrás
    var h2 = T(124, 235), cod2 = punto(h2, q.a2, 0, 43);
    pieza('brazo2', 124, 235, h2, (q.a2 - 28) * R, true);
    pieza('ante2', 104, 272, cod2, (q.a2 + q.f2 - 152) * R, true);
    dibPierna(pata(q.h2, q.k2, q.g2, c2), c2, true);
    var late = t < PICA ? 9 * Math.sin(4 * Math.PI * (.3 + (t - PICA) / CICLO) - .6) + 2 : (-26 * vuela + 20 * Math.exp(-Math.pow((t - CAE - .14) / .13, 2))) * (1 - suave((t - 2.5) / .4)) + (9 * Math.sin(4 * Math.PI * .78 - .6) + 2) * suave((t - 2.4) / .5);
    pieza('cola', 132, 183, T(132, 183), giro + late * R);
    pieza('torso', 188, 287, cad, giro);
    dibPierna(pata(q.h, q.k, q.g, cad), cad, false);
    // brazo de adelante
    var h1 = T(160, 208), cod1 = punto(h1, q.a1, 0, 42);
    pieza('ante', 201, 199, cod1, (q.a1 + q.f1 + 54) * R);
    pieza('brazo', 160, 208, h1, (q.a1 + 102.4) * R);
    c.restore();
  }

  // Sombra en el piso: se achica cuando está en el aire. Al caer levanta apenas un polvo claro (la arena no se ve).
  function azar(n) { var v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }
  function sombra(t) {
    var vuela = t > PICA && t < CAE ? Math.sin((t - PICA) / (CAE - PICA) * Math.PI) : 0, x = cadera(t, pose(t))[0] - (t > PICA ? 34 * suave((t - PICA) / .7) * (1 - suave((t - SALE) / .5)) : 0), a = 1 - suave((t - FUNDE + .3) / .3);
    c.save(); c.translate(x, 400); c.scale(1, .09); var d = c.createRadialGradient(0, 0, 4, 0, 0, 74 - 26 * vuela); d.addColorStop(0, 'rgba(8,9,12,' + (.62 - .3 * vuela) * a + ')'); d.addColorStop(1, 'rgba(8,9,12,0)'); c.fillStyle = d; c.fillRect(-90, -90, 180, 180); c.restore();
  }
  function polvo(t) {
    var e = t - CAE; if (e < 0 || e > .7) return; var v = Math.pow(1 - e / .7, 1.6);
    for (var n = 0; n < 5; n++) { var q = 8 + e * (46 + n * 8), px = TOBI - 6 + (n - 2) * 16 * (.4 + e * 1.8), py = 396 - e * (10 + 6 * (n % 3)), d = c.createRadialGradient(px, py, 0, px, py, q); d.addColorStop(0, 'rgba(226,229,235,' + .3 * Math.min(1, e * 16) * v + ')'); d.addColorStop(1, 'rgba(226,229,235,0)'); c.fillStyle = d; c.fillRect(px - q, py - q, 2 * q, 2 * q); }
    for (var i = 0; i < 26; i++) { var w = 70 + azar(i) * 130, an = (98 + azar(i + 200) * 64) * R, x = TOBI - 10 + (azar(i + 90) - .5) * 30 + Math.cos(an) * w * e, y = 397 - Math.sin(an) * w * e + 270 * e * e; if (y > 402) continue; c.globalAlpha = v * .7; c.fillStyle = '#E2E5EB'; c.beginPath(); c.arc(x, y, .6 + azar(i + 31), 0, 7); c.fill(); }
    c.globalAlpha = 1;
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

  /* ---- El nombre, como un título de película: letras chicas de acero, casi a oscuras, que una luz cálida
     va encendiendo de izquierda a derecha mientras la corredora toma carrera y salta. La última se enciende cuando el
     levantador traba la barra arriba (2 s) y ahí las cruza un reflejo. Las letras se separan de a poco. ---- */
  var lt = el.querySelector('.intro-letras'), g = lt.getContext('2d'), AN = 510, AL = 104, EJE = 38, PX = 37, letras = null, espejo = null, TRABA = 2;
  // Una letra pintada con un degradé; "filo" le deja una línea de luz en los bordes de arriba, como metal biselado.
  function lamina(ch, px, colores, filo) {
    var m = 4, k = lt.width / AN, o = document.createElement('canvas'), x = o.getContext('2d'), f = '600 ' + px + 'px "Barlow Condensed", "Arial Narrow", sans-serif', y = px * .9;
    x.font = f; var w = x.measureText(ch).width; o.width = Math.ceil((w + 2 * m) * k); o.height = Math.ceil(px * 1.1 * k);
    x.setTransform(k, 0, 0, k, 0, 0); x.font = f; var d = x.createLinearGradient(0, y - px * .7, 0, y);
    colores.forEach(function (q, n) { d.addColorStop(q[0], q[1]); });
    if (filo) { x.fillStyle = filo; x.fillText(ch, m, y); x.globalCompositeOperation = 'source-atop'; x.fillStyle = d; x.fillText(ch, m, y + .9); } else { x.fillStyle = d; x.fillText(ch, m, y); }
    return { im: o, w: w + 2 * m, h: px * 1.1, av: w };
  }
  function armarLetras() {
    lt.width = Math.round((lt.clientWidth || AN) * Math.min(3, window.devicePixelRatio || 1)); lt.height = Math.round(lt.width * AL / AN);
    espejo = document.createElement('canvas'); espejo.width = lt.width; espejo.height = lt.height;
    letras = 'FUERZA DE CALIDAD'.split('').map(function (ch, i) {
      var px = i === 7 || i === 8 ? PX * .62 : PX, uno = function (q) { return [[0, q], [1, q]]; }; // "DE" más chico, como en los afiches
      return { ch: ch, px: px, sube: (PX - px) * .35, sombra: lamina(ch, px, uno('#08090B')), noche: lamina(ch, px, [[0, '#3E414A'], [1, '#292C33']]),
        acero: lamina(ch, px, [[0, '#F7F8FA'], [.44, '#CDD1D8'], [.52, '#8E939E'], [.6, '#B9BEC7'], [1, '#EEF0F3']], '#FFFFFF'),
        calida: lamina(ch, px, [[0, '#FFF0D8'], [.5, '#FFB169'], [1, '#F47F2E']], '#FFFFFF'), blanca: lamina(ch, px, uno('#FFFFFF')) };
    });
  }
  function nombre(t) {
    if (!letras) return;
    var k = lt.width / AN, lento = 1 - Math.pow(1 - clamp(t / DURA, 0, 1), 2), sep = 8.5 + 4 * lento, esc = .985 + .015 * lento, ho = espejo.getContext('2d');
    var tot = letras.reduce(function (s, o) { return s + o.noche.av + sep; }, -sep), x = -tot / 2, nace = suave((t - .1) / .7);
    esc *= Math.min(1, (AN - 60) / tot); // entra siempre, aunque el celular use otra letra
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, lt.width, lt.height); g.imageSmoothingQuality = 'high';
    var base = PX * .33;
    function pon(L, o, cx, dy, a) { if (a < .01) return; g.globalAlpha = Math.min(1, a); g.setTransform(k * esc, 0, 0, k * esc, k * (AN / 2 + cx * esc), k * EJE); g.drawImage(L.im, -L.w / 2, base - o.sube - o.px * .9 + dy, L.w, L.h); }
    letras.forEach(function (o) {
      var cx = x + o.noche.av / 2, u = (cx + tot / 2) / tot, t0 = .45 + u * (TRABA - .75); x += o.noche.av + sep; if (o.ch === ' ') return;
      var luz = suave((t - t0) / .55), calor = Math.exp(-Math.pow((t - t0 - .2) / .2, 2)), reflejo = Math.exp(-Math.pow((t - TRABA - .1 - u * .7) / .075, 2)), brasa = calor * .2 + reflejo * .16;
      if (brasa > .01) { // resplandor detrás de la letra que se enciende
        g.globalAlpha = 1; g.setTransform(k, 0, 0, k * .8, k * (AN / 2 + cx * esc), k * EJE); var d = g.createRadialGradient(0, 0, 2, 0, 0, 40); d.addColorStop(0, 'rgba(255,' + (calor > reflejo ? '150,70,' : '240,225,') + brasa + ')'); d.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = d; g.fillRect(-40, -40, 80, 80);
      }
      pon(o.sombra, o, cx, 2, nace * .8); pon(o.sombra, o, cx, 1, nace);     // un canto fino, apenas de relieve
      pon(o.noche, o, cx, 0, nace); pon(o.acero, o, cx, 0, luz); pon(o.calida, o, cx, 0, calor * .92); pon(o.blanca, o, cx, 0, reflejo * .85);
    });
    // Reflejo en un piso oscuro: la misma línea dada vuelta, que se pierde enseguida.
    var piso = Math.round(k * (EJE + base * esc + 3.5)); ho.setTransform(1, 0, 0, 1, 0, 0); ho.globalCompositeOperation = 'source-over'; ho.clearRect(0, 0, espejo.width, espejo.height);
    ho.setTransform(1, 0, 0, -1, 0, piso); ho.drawImage(lt, 0, 0, lt.width, piso, 0, 0, lt.width, piso); ho.setTransform(1, 0, 0, 1, 0, 0);
    ho.globalCompositeOperation = 'destination-in'; var f = ho.createLinearGradient(0, 0, 0, k * 22); f.addColorStop(0, 'rgba(0,0,0,.3)'); f.addColorStop(1, 'rgba(0,0,0,0)'); ho.fillStyle = f; ho.fillRect(0, 0, espejo.width, espejo.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(espejo, 0, piso);
  }

  function cuadro(t) {
    nombre(t);
    var k = cv.width / 512;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high';
    c.drawImage(fondo, 0, 0, 512, 512);
    // rayas de velocidad detrás de la corredora
    c.lineCap = 'round';
    for (var i = 0; i < 7; i++) {
      var f = (((t * 1.9 + 1.5 * Math.pow(clamp(t - PICA, 0, CAE - PICA), 2)) + i * .37) % 1), y = [205, 226, 250, 281, 303, 332, 352][i], x = 150 + f * 85;
      c.globalAlpha = Math.sin(f * Math.PI) * .75 * suave((CAE + .1 - t) * 4); c.strokeStyle = '#F4F4F6'; c.lineWidth = i % 2 ? 1.6 : 2.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y); c.stroke();
    }
    c.globalAlpha = 1;
    levantador(t); sombra(Math.min(t, FUNDE)); corredora(Math.min(t, FUNDE)); polvo(t);
    logo.style.opacity = suave((t - FUNDE) / .22);
  }

  function arrancar() {
    if (empezo) return; empezo = true; armarLetras();
    if (quieto || !fondo || !piezas) { nombre(9); el.classList.add('go', 'quieta'); setTimeout(cerrar, 1300); return; }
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
  var letra = document.fonts && document.fonts.load ? document.fonts.load('600 37px "Barlow Condensed"', 'FUERZADCLI').catch(function () {}) : null;
  Promise.all([cargar(el.dataset.fondo), cargar(el.dataset.piezas), letra]).then(function (r) { fondo = r[0]; piezas = r[1]; arrancar(); }, arrancar);
  setTimeout(arrancar, 1800);
})();
