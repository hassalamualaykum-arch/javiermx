/* RUTA NEÓN 86: carreras. Guion y pistas de Xavier. Los autos y el paisaje se modelaron en 3D y se pasaron a pixeles (assets/ruta).
   1) datos  2) pista  3) dibujo  4) carrera  5) pantallas  6) sonido */
(window.Cartuchos = window.Cartuchos || {}).ruta = function (api, done) {
  'use strict';
  var W = 320, H = 180, L = 5, HALF = 4.7, ZP = 5, F0 = 220, CAM = 2, FAR = 132, HOR = 74;
  var sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI, R = Math.round, rand = Math.random;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(s) { return function () { return (s = s * 16807 % 2147483647) / 2147483647; }; }
  /* ══ 1. DATOS ══ */
  var ATLAS = {"ch":"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?:./-><'+\u00c1\u00c9\u00cd\u00d3\u00da\u00d1&,","s":{"bridge":[0,0,116,211,58.0,211,8],"tw3":[117,0,34,167,17.0,166,6],"crane":[152,0,134,152,49.0,151,6],"tw2":[287,0,34,146,17.0,145,6],"tw1":[322,0,34,125,17.0,124,6],"snow1":[357,0,77,111,39.0,111,15],"snow2":[435,0,75,111,38.0,111,15],"pine1":[511,0,77,108,39.0,108,15],"pine2":[589,0,75,108,37.0,108,15],"oak1":[665,0,81,106,42.0,105,15],"palm1":[747,0,90,104,32.0,104,15],"oak2":[838,0,86,104,38.0,103,15],"tw0":[925,0,34,104,17.0,103,6],"palm2":[0,212,90,103,59.0,103,15],"box1":[91,212,127,103,63.0,102,10],"start":[219,212,186,102,93.0,102,14],"goal":[406,212,186,102,93.0,102,14],"check":[593,212,186,102,93.0,102,14],"lamp":[780,212,35,101,2.0,101,14],"stand":[816,212,172,95,86.0,100,10],"ramen":[0,316,70,92,35.0,92,16],"hotel":[71,316,70,92,35.0,92,16],"surf":[142,316,70,92,35.0,92,16],"cafe":[213,316,70,92,35.0,92,16],"fork":[284,316,124,90,62.0,90,14],"sag1":[409,316,44,85,22.0,85,18],"sag2":[454,316,28,85,6.0,85,18],"logo":[483,316,212,85,107.0,82,44],"t0":[696,316,84,82,42.0,89,44],"mesa":[781,316,100,78,45.0,77,12],"boat":[882,316,64,78,32.0,77,14],"box2":[0,409,127,77,64.0,76,10],"t2":[128,409,90,72,45.0,79,44],"t1":[219,409,76,69,38.0,76,44],"vanS":[296,409,145,65,71.0,61,30],"c0a2":[442,409,106,62,41.0,68,44],"c0b2":[549,409,106,62,41.0,68,44],"c1a2":[656,409,110,62,42.0,68,44],"c1b2":[767,409,110,62,42.0,68,44],"c0a1":[878,409,87,60,33.0,68,44],"c0b1":[0,487,87,60,33.0,68,44],"c3a2":[88,487,112,60,43.0,66,44],"c3b2":[201,487,112,60,43.0,66,44],"c0a0":[314,487,82,59,41.0,68,44],"c0b0":[397,487,82,59,41.0,68,44],"c1a1":[480,487,90,59,34.0,67,44],"c1b1":[571,487,90,59,34.0,67,44],"r0":[662,487,82,59,41.0,68,44],"r2":[745,487,82,59,41.0,68,44],"c1a0":[828,487,86,58,43.0,67,44],"c1b0":[915,487,86,58,43.0,67,44],"c2a2":[0,548,109,58,42.0,64,44],"c2b2":[110,548,109,58,42.0,64,44],"c3a1":[220,548,93,58,35.0,66,44],"c3b1":[314,548,93,58,35.0,66,44],"r1":[408,548,86,58,43.0,67,44],"c3a0":[495,548,88,57,44.0,66,44],"c3b0":[584,548,88,57,44.0,66,44],"c2a1":[673,548,90,56,34.0,64,44],"c2b1":[764,548,90,56,34.0,64,44],"c2a0":[855,548,86,55,43.0,64,44],"c2b0":[0,607,86,55,43.0,64,44],"r3":[87,607,86,55,43.0,64,44],"lava1":[174,607,88,55,44.0,51,22],"lava2":[263,607,57,55,27.0,51,22],"taxS":[321,607,137,53,68.0,49,30],"chevR":[459,607,48,45,24.0,45,22],"chevL":[508,607,48,45,24.0,45,22],"nitro":[557,607,26,41,13.0,49,30],"rock1":[584,607,95,40,48.0,36,24],"rock2":[680,607,62,38,34.0,34,24],"rock3":[743,607,63,33,33.0,29,24],"log":[807,607,80,20,40.0,19,26],"font":[0,663,432,10,216.0,6,44]}};
  var BGS = ['coast', 'desert', 'storm', 'city', 'bridge', 'forest', 'lake', 'volcano', 'port'], GRS = ['coast', 'grass', 'desert', 'storm', 'city', 'forest', 'lake', 'volcano', 'port', 'sea'], RDS = ['coast', 'desert', 'storm', 'city', 'bridge', 'forest', 'lake', 'volcano', 'port', 'dirt'];
  // zona: fondo, suelo izquierdo y derecho, camino, bruma [r,g,b,fuerza], lo que hay a los lados [dibujo, desde, hasta, cada cuántos tramos]
  var ZONES = {
    coast: { bg: 'coast', l: 'coast', r: 'grass', rd: 'coast', haze: [190, 228, 240, .5], side: [['palm1', 7.5, 15, 6], ['palm2', 7.5, 18, 7], ['rock2', 10, 22, 19], ['surf', 9, 9.5, 53], ['oak1', 15, 30, 9, 1]] },
    desert: { bg: 'desert', l: 'desert', r: 'desert', rd: 'desert', haze: [255, 190, 110, .55], side: [['sag1', 7.5, 20, 8], ['sag2', 7.5, 24, 9], ['rock1', 7.5, 16, 11], ['mesa', 17, 34, 23], ['cafe', 9, 9.5, 71]] },
    canyon: { bg: 'desert', l: 'desert', r: 'desert', rd: 'dirt', haze: [240, 150, 90, .6], side: [['mesa', 8.5, 10, 4], ['rock1', 6, 7, 5]], half: 3.5 },
    storm: { bg: 'storm', l: 'storm', r: 'storm', rd: 'storm', haze: [28, 42, 62, .92], side: [['pine1', 7.5, 18, 4], ['pine2', 7.5, 24, 5], ['rock2', 7, 12, 13]], rain: 1, dark: .3 },
    city: { bg: 'city', l: 'city', r: 'city', rd: 'city', haze: [86, 34, 110, .72], side: [['tw0', 12, 15, 7], ['tw1', 12, 20, 8], ['tw2', 13, 22, 9], ['tw3', 14, 24, 11], ['ramen', 8, 8.5, 31], ['hotel', 8, 8.5, 37], ['lamp', 5.9, 5.9, 8]] },
    dawn: { bg: 'bridge', l: 'grass', r: 'coast', rd: 'bridge', haze: [255, 214, 170, .6], side: [['palm1', 7.5, 15, 6], ['oak2', 9, 24, 7], ['palm2', 8, 16, 9], ['rock2', 8, 18, 17]] },
    bridge: { bg: 'bridge', l: 'sea', r: 'sea', rd: 'bridge', haze: [255, 220, 180, .6], side: [['boat', 34, 60, 29]], bridge: 1 },
    forest: { bg: 'forest', l: 'forest', r: 'forest', rd: 'forest', haze: [205, 222, 212, .97], side: [['oak1', 7.5, 16, 4], ['pine1', 7.5, 22, 4], ['oak2', 8, 20, 5], ['pine2', 9, 26, 5]], fog: 1 },
    trail: { bg: 'forest', l: 'forest', r: 'forest', rd: 'dirt', haze: [205, 222, 212, .97], side: [['oak1', 6, 10, 3], ['pine1', 6, 12, 3]], fog: 1, half: 3.6, slip: .75 },
    lake: { bg: 'lake', l: 'lake', r: 'lake', rd: 'lake', haze: [226, 240, 247, .62], side: [['snow1', 7.5, 18, 5], ['snow2', 8, 26, 5], ['rock3', 7.5, 16, 9]], snow: 1, slip: .7 },
    ice: { bg: 'lake', l: 'sea', r: 'sea', rd: 'lake', haze: [226, 240, 247, .7], side: [['rock3', 7, 13, 6]], snow: 1, slip: .42 },
    volcano: { bg: 'volcano', l: 'volcano', r: 'volcano', rd: 'volcano', haze: [70, 26, 22, .8], side: [['lava1', 7, 14, 6], ['lava2', 7, 16, 7], ['rock2', 9, 22, 12]], ash: 1 },
    port: { bg: 'port', l: 'port', r: 'port', rd: 'port', haze: [205, 212, 208, .55], side: [['box1', 11.5, 14, 6], ['box2', 11.5, 15, 7], ['crane', 20, 28, 33], ['lamp', 5.9, 5.9, 14]] }
  };
  // Cada pista: puntos calcados del mapa, en orden de carrera. h = alturas. gem/bad/chk = dónde van nitros, peligros y checkpoints (0 a 1)
  var MAPS = [
    { n: 'BAHÍA MAREA', diff: 1, laps: 3, km: 3.1, z: [['coast', 1]], loop: 1, h: [4, 6, 9, 14, 12, 8, 5, 4], hill: 3, p: [140, 178, 190, 165, 240, 158, 300, 153, 350, 178, 400, 200, 450, 190, 500, 178, 530, 195, 548, 235, 540, 285, 500, 308, 440, 335, 390, 318, 340, 308, 290, 330, 235, 354, 185, 344, 130, 325, 115, 290, 120, 240, 125, 200], gem: [.08, .5], bad: [['sand', .72]], chk: [.32, .64], cars: 6 },
    { n: 'CAÑÓN ROJO', diff: 2, laps: 1, km: 7.6, z: [['desert', 1]], h: [20, 45, 90, 60, 50, 70, 130, 160], hill: 5, p: [730, 368, 790, 368, 820, 335, 838, 295, 865, 262, 910, 255, 950, 260, 975, 300, 1010, 338, 1070, 347, 1115, 325, 1140, 280, 1145, 235, 1110, 200, 1082, 175, 1100, 158, 1140, 150, 1215, 132], gem: [.52, .58, .63], bad: [['rocks', .68]], chk: [.3, .86], alt: { a: [950, 260], b: [1082, 175], z: 'canyon', p: [950, 245, 965, 215, 1000, 190, 1040, 178] }, cars: 7 },
    { n: 'PASO DEL TRUENO', diff: 4, laps: 1, km: 8.9, z: [['storm', 1]], h: [80, 160, 250, 340, 430, 520, 620, 700], hill: 4, p: [1380, 404, 1500, 403, 1620, 402, 1740, 402, 1800, 397, 1832, 370, 1800, 350, 1700, 350, 1580, 350, 1490, 342, 1430, 310, 1432, 292, 1500, 290, 1620, 290, 1740, 285, 1810, 270, 1820, 240, 1770, 235, 1640, 232, 1530, 228, 1475, 190, 1490, 170, 1560, 165, 1680, 155, 1780, 138, 1850, 128], gem: [.1, .62], bad: [['puddle', .19], ['puddle', .4], ['puddle', .585], ['puddle', .77]], chk: [.31, .52, .87], cars: 5 },
    { n: 'CENTRO NEÓN', diff: 3, laps: 3, km: 3.9, z: [['city', 1]], loop: 1, h: [9, 10, 12, 11, 9, 10, 12, 9], hill: 1, p: [2075, 148, 2140, 148, 2210, 148, 2224, 160, 2224, 225, 2240, 238, 2340, 238, 2358, 225, 2358, 160, 2370, 148, 2465, 148, 2474, 160, 2474, 260, 2474, 365, 2462, 378, 2370, 378, 2280, 378, 2268, 365, 2268, 335, 2255, 322, 2145, 322, 2133, 335, 2133, 365, 2120, 378, 2055, 378, 2043, 365, 2043, 260, 2043, 160, 2055, 148], gem: [.06, .4], bad: [['taxi', .2], ['taxi', .72]], chk: [.55, .86], alt: { a: [2340, 238], b: [2474, 260], z: 'city', p: [2400, 238, 2440, 240] }, volta: 1, cars: 5 },
    { n: 'PUENTE ALBA', diff: 3, laps: 1, km: 5.5, z: [['dawn', .44], ['bridge', .72], ['dawn', 1]], h: [5, 10, 22, 48, 60, 40, 16, 5], hill: 3, p: [80, 155, 140, 165, 175, 195, 190, 240, 210, 280, 250, 305, 300, 300, 360, 268, 420, 232, 460, 222, 500, 240, 530, 290, 550, 330, 568, 370], gem: [.4, .62], bad: [['wind', .52]], chk: [.3, .72], volta: 1, cars: 6 },
    { n: 'BOSQUE NIEBLA', diff: 3, laps: 3, km: 3.5, z: [['forest', 1]], loop: 1, h: [38, 55, 48, 64, 82, 60, 44, 38], hill: 5, p: [780, 165, 830, 148, 895, 145, 925, 175, 965, 195, 1010, 175, 1060, 158, 1110, 160, 1165, 180, 1175, 215, 1150, 262, 1080, 270, 1062, 285, 1085, 335, 1080, 365, 1020, 375, 960, 368, 940, 320, 910, 300, 860, 330, 815, 350, 775, 325, 750, 280, 750, 220], gem: [.2, .9], bad: [['logs', .1], ['logs', .68]], chk: [.28, .62], alt: { a: [1175, 215], b: [1080, 365], z: 'trail', p: [1158, 275, 1145, 310, 1115, 345] }, cars: 5 },
    { n: 'LAGO HELADO', diff: 4, laps: 3, km: 3.5, z: [['lake', 1]], loop: 1, h: [205, 212, 226, 220, 212, 208, 212, 205], hill: 2, p: [1425, 185, 1480, 158, 1550, 143, 1620, 140, 1690, 148, 1760, 172, 1815, 215, 1828, 260, 1815, 310, 1760, 365, 1690, 390, 1620, 396, 1540, 390, 1470, 370, 1410, 320, 1395, 270, 1400, 220], gem: [.38, .74], bad: [['ice', .26], ['ice', .5]], chk: [.1, .63], alt: { a: [1620, 140], b: [1760, 365], z: 'ice', p: [1640, 190, 1670, 250, 1705, 310] }, cars: 5 },
    { n: 'VOLCÁN CENIZA', diff: 5, laps: 1, km: 7.4, z: [['volcano', 1]], h: [60, 140, 260, 380, 500, 620, 740, 850], hill: 5, p: [2015, 400, 2140, 400, 2260, 395, 2380, 388, 2440, 350, 2480, 290, 2478, 220, 2450, 165, 2380, 140, 2290, 125, 2170, 133, 2090, 165, 2060, 230, 2075, 300, 2130, 332, 2220, 335, 2310, 330, 2380, 300, 2395, 250, 2370, 205, 2300, 185, 2230, 190, 2170, 222], gem: [.12, .47, .88], bad: [['lava', .32], ['lava', .66], ['lava', .83]], chk: [.24, .55, .77], cars: 4 },
    { n: 'PUERTO CRUZADO', diff: 4, laps: 4, km: 3.5, z: [['port', 1]], loop: 1, h: [3, 4, 3, 3, 4, 4, 3, 3], hill: 1, p: [255, 292, 370, 292, 480, 292, 530, 335, 620, 460, 720, 590, 770, 636, 890, 636, 1000, 636, 1040, 600, 1040, 470, 1040, 345, 1000, 300, 800, 300, 740, 345, 620, 470, 500, 610, 440, 660, 330, 660, 240, 660, 200, 620, 200, 470, 200, 340, 215, 305], gem: [.34, .9], bad: [['cross', .16], ['cross', .65]], chk: [.41, .72], cars: 5 },
    { n: 'GRAN RUTA 86', diff: 5, laps: 1, km: 19.2, z: [['coast', .22], ['desert', .42], ['forest', .6], ['lake', .8], ['city', 1]], h: [5, 30, 120, 210, 190, 300, 450, 610, 420, 200], hill: 5, p: [1370, 680, 1480, 712, 1545, 690, 1565, 600, 1575, 520, 1530, 440, 1490, 370, 1520, 320, 1640, 270, 1700, 320, 1755, 400, 1765, 500, 1740, 620, 1780, 690, 1890, 735, 1950, 680, 1980, 590, 1985, 500, 1940, 420, 1920, 350, 1960, 310, 2070, 265, 2120, 300, 2165, 400, 2170, 500, 2130, 620, 2160, 680, 2230, 735, 2290, 680, 2340, 560, 2345, 450, 2320, 350, 2315, 270], gem: [.1, .33, .53, .74, .95], bad: [['sand', .12], ['rocks', .31], ['logs', .5], ['ice', .7], ['taxi', .9]], chk: [.2, .42, .6, .8], volta: 1, cars: 6 }
  ];
  var CARS = [{ n: 'CHISPA', vmax: 66, acc: .62, grip: 1, nitro: 1, bars: [.8, .55, .7], hue: '#ff4a34' }, { n: 'MAREA', vmax: 63.5, acc: .58, grip: 1.17, nitro: .9, bars: [.6, .95, .55], hue: '#3f8cff' }, { n: 'RAYO', vmax: 69, acc: .68, grip: .89, nitro: 1.12, bars: [1, .35, .85], hue: '#ffc531' }];

  /* ══ 2. PISTA ══ */
  function spline(p, loop) {                      // curva suave por los puntos
    var q = [], n = p.length / 2, i, k, at = function (i) { i = loop ? (i + n) % n : clamp(i, 0, n - 1); return [p[i * 2], p[i * 2 + 1]]; };
    for (i = 0; i < (loop ? n : n - 1); i++) for (k = 0; k < 16; k++) { var t = k / 16, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); }; q.push([f(0), f(1)]); }
    if (!loop) q.push(at(n - 1)); return q;
  }
  function resample(q, n, loop) { var d = [0], i, tot = 0, m = q.length + (loop ? 1 : 0), out = [], j = 0; for (i = 1; i < m; i++) { var a = q[i - 1], b = q[i % q.length]; tot += Math.hypot(b[0] - a[0], b[1] - a[1]); d.push(tot); } for (i = 0; i < n; i++) { var s = tot * i / n; while (j < m - 2 && d[j + 1] < s) j++; var t = (s - d[j]) / (d[j + 1] - d[j] || 1), u = q[j], v = q[(j + 1) % q.length]; out.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } out.len = tot; return out; }
  function bend(pts, loop) {                      // cuánto gira en cada tramo, suavizado y con tope
    var n = pts.length, k = [], i, j, at = function (i) { return pts[loop ? (i + n) % n : clamp(i, 0, n - 1)]; };
    for (i = 0; i < n; i++) { var a = at(i - 2), b = at(i), c = at(i + 2), r = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); while (r > PI) r -= 2 * PI; while (r < -PI) r += 2 * PI; k.push(a === b || b === c ? 0 : r / 2 / L); }
    return k.map(function (v, i) { var s = 0, w = 0; for (j = -7; j <= 7; j++) { var q = 8 - abs(j), z = loop ? k[(i + j + n) % n] : k[clamp(i + j, 0, n - 1)]; s += z * q; w += q; } s /= w; return s / Math.sqrt(1 + Math.pow(s * 78, 2)); });
  }
  function near(pts, q) { var b = 0, d = 1e9; pts.forEach(function (p, i) { var e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; b = i; } }); return b; }
  function profile(h, t) { t = clamp(t, 0, .99999) * (h.length - 1); var i = t | 0, f = t - i; f = f * f * (3 - 2 * f); return h[i] + (h[i + 1] - h[i]) * f; }
  function zoneAt(m, t) { for (var i = 0; i < m.z.length; i++) if (t <= m.z[i][1]) return m.z[i][0]; return m.z[0][0]; }
  function dress(seg, i, z, r) {
    if (ZONES[z].bridge) { var u = ((i + 24) % 44) / 44; seg.cable = 4 + 21 * Math.pow(2 * u - 1, 2); if ((i + 24) % 44 === 0) seg.o.push({ id: 'bridge', x: 0, s: 1, solid: 6 }); }                  // pone el paisaje
    ZONES[z].side.forEach(function (s, k) { for (var d = -1; d < 2; d += 2) if ((i + k * 3 + (d > 0 ? 2 : 0)) % s[3] === 0 && r() < .86 && !(s[4] && d < 0)) seg.o.push({ id: s[0], x: d * (s[1] + r() * (s[2] - s[1])), s: .85 + r() * .4, flip: s[0] === 'lamp' ? d > 0 : r() < .5 && !/surf|cafe|ramen|hotel/.test(s[0]) }); });
  }
  function section(m, pts, k, t0, t1, zone, r) {
    var wave = R(m.km * 112 * .085 / 2 / PI);
    return pts.map(function (p, i) {
      var t = t0 + (t1 - t0) * i / pts.length, z = zone || zoneAt(m, t), y = profile(m.h, t) * .8 + sin(t * wave * 2 * PI + 1) * m.hill + sin(t * (wave * .37 | 0) * 2 * PI + 2) * m.hill * 1.3, s = { k: k[i], y: y, z: z, o: [], p: p, half: ZONES[z].half || HALF, t: t }; dress(s, i, z, r);
      if (abs(k[i]) > .0052 && i % 7 === 0) s.o.push({ id: k[i] > 0 ? 'chevR' : 'chevL', x: k[i] > 0 ? -6.6 : 6.6, s: 1.1 }); return s;
    });
  }
  function build(m) {
    var one = R(m.km * 1000 * .56 / L), pts = resample(spline(m.p, m.loop), one, m.loop), k = bend(pts, m.loop), all = [], forks = [], r = rnd(m.km * 1000 | 0), lap, i;
    var A = m.alt ? near(pts, m.alt.a) : 0, B = m.alt ? near(pts, m.alt.b) : 0, alt = null;
    if (m.alt) { var ap = resample(spline([m.alt.a[0], m.alt.a[1]].concat(m.alt.p, m.alt.b), 0), 400, 0), unit = pts.len / one; ap = resample(ap, max(46, R(ap.len / unit)), 0); alt = { p: ap, k: bend(ap, 0) }; }
    for (lap = 0; lap < m.laps; lap++) {
      var S = section(m, pts, k, 0, 1, null, r), base = all.length, at = function (t) { return S[clamp(R(t * one), 0, one - 1)]; };
      m.gem.forEach(function (t, q) { var x = (q + lap) % 2 ? 2.4 : -2.4; for (i = 0; i < 3; i++) at(t + i * 5 / one).o.push({ id: 'nitro', x: x, s: 1, gem: 1 }); });
      m.chk.forEach(function (t) { var s = at(t); s.chk = 1; s.o.push({ id: 'check', x: 0, s: 1, solid: 6 }); s.o = s.o.filter(function (o) { return abs(o.x) > 7 || o.solid || o.gem; }); });
      m.bad.forEach(function (b, q) {
        var t = b[1], c = R(t * one), type = b[0]; for (i = -34; i < -20; i += 7) if (S[c + i]) S[c + i].warn = type;
        if (type === 'rocks' || type === 'logs') [[-2.8, 0], [2.8, 14], [-2.4, 29]].slice(0, type === 'logs' && lap % 2 ? 2 : 3).forEach(function (g) { var s = S[clamp(c + g[1], 0, one - 1)]; s.o.push({ id: type === 'logs' ? 'log' : 'rock1', x: g[0] * (lap % 2 ? -1 : 1), s: type === 'logs' ? .8 : .62, hit: 1 }); });
        else if (type === 'taxi' || type === 'cross') { S[c].cross = type; }
        else for (i = 0; i < (type === 'wind' ? 60 : type === 'lava' ? 5 : 16); i++) if (S[c + i]) S[c + i].bad = type;
      });
      for (i = 0; i < one; i++) S[i].lap = lap;
      if (alt) { var cut = S.slice(0, A), main = S.slice(A, B), tail = S.slice(B), short = section(m, alt.p, alt.k, A / one, B / one, m.alt.z, r); short.forEach(function (s, i) { s.lap = lap; var u = i / short.length; s.y += (S[A].y - short[0].y) * 0; var e = min(1, i / 14, (short.length - 1 - i) / 14); s.y = s.y * e + (i < short.length / 2 ? S[A].y : S[B].y) * (1 - e); });
        main.forEach(function (s) { s.main = 1; }); for (i = 0; i < 44; i++) { var f = cut[cut.length - 44 + i]; f.o = f.o.filter(function (o) { return o.gem || abs(o.x) > 16; }); f.fork = i / 44; f.k = 0; }
        cut[cut.length - 60].warn = 'fork'; cut[cut.length - 1].o.push({ id: 'fork', x: 0, s: 1.25, hit: 1, wide: 3.4 }, { id: 'rock2', x: 0, s: 1, hit: 1 });
        forks.push({ end: base + A, main: main, alt: short, on: 'main' }); S = cut.concat(main, tail); }
      all = all.concat(S);
    }
    var first = all[8]; first.o = [{ id: 'start', x: 0, s: 1, solid: 6 }, { id: 'stand', x: -17, s: 1 }, { id: 'stand', x: 17, s: 1, flip: 1 }]; all[2].o = []; for (i = 0; i < 26; i++) all[i].o = all[i].o.filter(function (o) { return abs(o.x) < 9 && i === 8 || o.id === 'stand' || abs(o.x) > 24; });
    var fin = all[all.length - 12]; fin.o = [{ id: 'finish', x: 0, s: 1, solid: 6 }, { id: 'stand', x: -17, s: 1 }, { id: 'stand', x: 17, s: 1, flip: 1 }]; fin.fin = 1;
    var end = all[all.length - 1]; for (i = 0; i < 190; i++) { var e = { k: 0, y: end.y, z: end.z, o: [], p: end.p, half: end.half, lap: end.lap, t: 1 }; dress(e, i, end.z, r); all.push(e); }
    return { m: m, s: all, forks: forks, pts: pts, alt: alt, finish: all.indexOf(fin), one: one };
  }

  /* ══ 3. DIBUJO ══ */
  var cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
  var IMG = {}, TEX = {}, INKS = {};
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /* Suelo y camino a tres distancias: de lejos se usa una versión ya suavizada, para que no parpadee */
  function levels(img, row, w, road) {
    var out = [], a = canvas(w, 64), q = a.getContext('2d'); q.drawImage(img, 0, row * 64, w, 64, 0, 0, w, 64); out.push({ c: a, w: w, h: 64, n: 1 });
    [[4, 16], [16, 4]].forEach(function (d, i) { var sw = w / d[0], prev = out[i], n = road ? 1 : i ? 16 : 4, c = canvas(sw * n, d[1]), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (road) { sw = i ? 64 : 128; c.width = sw; x.imageSmoothingQuality = 'high'; } for (var k = 0; k < n; k++) x.drawImage(out[0].c, k * sw, 0, sw, d[1]); out.push({ c: c, w: sw, h: d[1], n: n }); });
    return out;
  }
  function ink(col) { if (INKS[col]) return INKS[col]; var f = ATLAS.s.font, c = canvas(f[2], f[3]), q = c.getContext('2d'); q.drawImage(IMG.sprites, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, f[2], f[3]); return INKS[col] = c; }
  function txt(s, x, y, col, k, sh) { s = String(s); k = k || 1; if (sh !== 0) put(s, x + k, y + k, sh || '#10131c', k); put(s, x, y, col || '#fff', k); }
  function put(s, x, y, col, k) { var c = ink(col), i, n; g.imageSmoothingEnabled = false; for (i = 0; i < s.length; i++) { n = ATLAS.ch.indexOf(s[i]); if (n >= 0) g.drawImage(c, n * 8, 0, 8, 10, R(x + i * 8 * k), R(y - 2 * k), 8 * k, 10 * k); } }
  function mid(s, y, col, k, sh, x) { txt(s, R((x === undefined ? 160 : x) - String(s).length * 4 * (k || 1)), y, col, k, sh); }
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function sprite(id, x, y, sc, flip, clip, alpha, s) {   // y = suelo; clip = línea del cerro que lo tapa
    var a = ATLAS.s[id]; if (!a) return; var k = sc / a[6] * (s || 1), w = a[2] * k, h = a[3] * k, top = y - a[5] * k, left = flip ? x - (a[2] - a[4]) * k : x - a[4] * k, vis = clip === undefined ? 1 : min(1, (clip - top) / h); if (vis <= 0 || w < 1 || left > W || left + w < 0 || top > H) return;
    g.imageSmoothingEnabled = k < .7; g.globalAlpha = alpha === undefined ? 1 : alpha; var sh = max(1, a[3] * vis);
    if (flip) { g.save(); g.translate(R(left * 2 + w) / 2, 0); g.scale(-1, 1); g.drawImage(IMG.sprites, a[0], a[1], a[2], sh, -w / 2, R(top), w, h * vis); g.restore(); } else g.drawImage(IMG.sprites, a[0], a[1], a[2], sh, R(left), R(top), w, h * vis); g.globalAlpha = 1;
  }
  // El suelo de cada vehículo es la última fila de sus llantas: así ninguno flota
  Object.keys(ATLAS.s).forEach(function (n) { if (/^(c\d[ab]\d|r\d|t\d|taxS|vanS)$/.test(n)) ATLAS.s[n][5] = ATLAS.s[n][3] - 1; });
  var OFF = 8.4, sx = [], sy = [], sc = [], cx = [], clips = [], hz = [];
  function ease(f) { return f * f * (3 - 2 * f); }
  /* Pinta el mundo visto desde detrás de la posición z, x */
  function world(T, z, x, F, shake) {
    var S = T.s, camz = max(0, z - ZP), b = camz / L | 0, fr = camz / L - b, pi = z / L | 0, pf = z / L - pi, here = S[min(pi, S.length - 2)], nx = S[min(pi + 1, S.length - 1)], cy = here.y + (nx.y - here.y) * pf + CAM, Z = ZONES[here.z], n, i;
    var slope = (S[min(pi + 5, S.length - 1)].y - here.y) / 25; world.sl += (slope - world.sl) * .12; var hor = HOR + clamp(world.sl * 70, -14, 16) + (shake || 0), X = 0, dx = -S[b].k * L * L * fr, near = null;
    // cielo: se desliza con las curvas
    var bi = BGS.indexOf(Z.bg), off = ((world.pan * 1 % 1024) + 1024) % 1024 | 0, by = R(hor - 126); g.imageSmoothingEnabled = false; g.drawImage(IMG.bg, 0, bi * 128, 1, 2, 0, 0, W, max(0, by) + 1); g.drawImage(IMG.bg, off, bi * 128, min(W, 1024 - off), 128, 0, by, min(W, 1024 - off), 128); if (off > 1024 - W) g.drawImage(IMG.bg, 0, bi * 128, W, 128, 1024 - off, by, W, 128);
    rect(0, by + 128, W, H, 'rgb(' + Z.haze.slice(0, 3) + ')');
    var fk = T.forks.find(function (f) { return f.end > pi && f.end - pi < FAR + 50; }), side = x >= 0 ? 1 : -1, top = H;
    for (n = 0; n <= FAR; n++) { var s = S[min(b + n, S.length - 1)], zz = max(.6, (n - fr) * L); sc[n] = F / zz; cx[n] = X; sx[n] = 160 + (X - x) * sc[n]; sy[n] = hor + (cy - s.y) * sc[n]; hz[n] = Math.pow(min(1, n / FAR), 1.5) * ZONES[s.z].haze[3]; X += dx; dx += s.k * L * L; }
    for (n = 0; n < FAR; n++) {
      clips[n] = top; var y0 = sy[n], y1 = sy[n + 1], a = S[min(b + n, S.length - 1)], q = S[min(b + n + 1, S.length - 1)], za = ZONES[a.z]; if (n === 0) y0 = max(y0, H + 40); if (y1 >= top) continue;
      var lv = n < 9 ? 0 : n < 26 ? 1 : 2, GL = TEX.g[za.l][lv], GR = TEX.g[za.r][lv], RD = TEX.r[za.rd][lv], yb = min(top, Math.ceil(y0)), ya = max(0, Math.ceil(y1)), i0 = b + n, z0 = max(.6, (n - fr) * L), z1 = max(.7, (n + 1 - fr) * L), e0 = hor + (cy - a.y) * F / z0, off0 = 0, off1 = 0, two = 0;
      if (a.fork !== undefined && fk && i0 < fk.end) { off0 = ease(a.fork) * OFF; off1 = ease(q.fork === undefined ? 1 : q.fork) * OFF; two = 1; } else if (fk && i0 >= fk.end) { off0 = off1 = side * OFF; two = i0 < fk.end + 46 ? 2 : 0; }
      for (var y = yb - 1; y >= ya; y--) {
        var t = clamp((e0 - y) / (e0 - y1 || 1), 0, 1), iz = 1 / z0 + (1 / z1 - 1 / z0) * t, zv = 1 / iz, k = F * iz, u = (zv - z0) / (z1 - z0), c = 160 + (cx[n] + (cx[n + 1] - cx[n]) * u - x) * k, wz = (i0 + u) * L * 4, half = (a.half + (q.half - a.half) * u), o = off0 + (off1 - off0) * u;
        g.imageSmoothingEnabled = lv > 0; var m = c + (two === 1 ? 0 : o * k), row = (wz * GL.h / 64 | 0) % GL.h, tw = GL.w * GL.n, dw = 30 * GL.n * k, p;
        if (za.l === za.r) { for (p = m - Math.ceil(m / dw) * dw; p < W; p += dw) g.drawImage(GL.c, 0, row, tw, 1, p, y, dw + 1, 1); }
        else { for (p = m; p > 0; p -= dw) g.drawImage(GL.c, 0, row, tw, 1, p - dw, y, dw + 1, 1); for (p = m; p < W; p += dw) g.drawImage(GR.c, 0, row, tw, 1, p, y, dw + 1, 1); }
        var rh = half * 1.18 * k, rr = (wz * RD.h / 64 | 0) % RD.h, lane = function (m) { if (m + rh > 0 && m - rh < W) g.drawImage(RD.c, 0, rr, RD.w, 1, m - rh, y, rh * 2, 1); };
        if (two === 1) { lane(c - o * k); lane(c + o * k); } else { if (two === 2) { var away = (i0 - fk.end + u) * .05; lane(c - o * k - side * away * away * k * 1.6); } lane(m); }
        if (a.bad && a.bad !== 'wind') { var B = a.bad, m0 = m, wob = sin(wz * .13) * .5; if (B === 'sand') { g.globalAlpha = .82; g.drawImage(TEX.g.coast[lv].c, 0, row, tw / 3, 1, m0 + (-.6 + wob) * k, y, (half + 1.6 - wob) * k, 1); g.globalAlpha = 1; } else if (B === 'puddle') rect(m0 + (-3.4 + wob * 1.6) * k, y, (4.6 - wob) * k, 1, (wz | 0) % 9 < 2 ? 'rgba(190,220,240,.75)' : 'rgba(92,130,166,.72)'); else if (B === 'ice') rect(m0 + (-4.4 + wob) * k, y, (6.2 + wob) * k, 1, (wz | 0) % 11 < 3 ? 'rgba(255,255,255,.9)' : 'rgba(150,214,244,.72)'); else if (B === 'lava') { rect(m0 - 30 * k, y, (31.6 + wob) * k, 1, '#ff6a14'); rect(m0 - 30 * k, y, (30.6 + wob * 1.6) * k, 1, (wz * .5 | 0) % 5 < 2 ? '#ffe06a' : '#ffa526'); } }
        if (a.cross) rect(m - half * k, y, half * 2 * k, 1, (wz | 0) % 8 < 4 ? 'rgba(255,255,255,.75)' : 'rgba(20,22,30,.5)');
        if (a.fin || a.o.length && a.o[0].id === 'start') { for (p = 0; p < 12; p++) if ((p + (u * 4 | 0)) % 2) rect(m + (-half + p * half / 6) * k, y, half / 6 * k + 1, 1, '#fff'); else rect(m + (-half + p * half / 6) * k, y, half / 6 * k + 1, 1, '#14171a'); }
        var hh = hz[n] + (hz[n + 1] - hz[n]) * u; if (hh > .02) { g.fillStyle = 'rgba(' + za.haze[0] + ',' + za.haze[1] + ',' + za.haze[2] + ',' + hh.toFixed(3) + ')'; g.fillRect(0, y, W, 1); }
      }
      top = min(top, ya);
    }
    world.v = { S: S, b: b, fr: fr, x: x, fk: fk, side: side, F: F, hor: hor, cy: cy };
  }
  world.sl = 0; world.pan = 200;
  function shift(i) { var v = world.v, s = v.S[i]; if (!v.fk || !s) return 0; if (i >= v.fk.end) return v.side * OFF; return s.fork !== undefined ? ease(s.fork) * OFF * v.side : 0; }
  /* Todo lo que está de pie, de lejos a cerca. cars = [{z, x, id, flip}] ; me = se dibuja aparte */
  function things(cars) {
    var v = world.v, S = v.S, n, by = {}; cars.forEach(function (c) { var i = c.z / L | 0; (by[i - v.b] = by[i - v.b] || []).push(c); });
    for (n = FAR - 1; n >= 0; n--) {
      var i = v.b + n, s = S[i]; if (!s) continue; var al = 1 - Math.pow(hz[n], 1.4) * .92, o = shift(i), out = v.fk && s.fork !== undefined ? abs(o) : 0; if (n < 2 && (n - v.fr) * L < 1.5) continue;
      if (s.cable && S[i + 1] && S[i + 1].cable) for (var d = -1; d < 2; d += 2) { var xa = sx[n] + d * 6.6 * sc[n], xb = sx[n + 1] + d * 6.6 * sc[n + 1], ya = sy[n] - s.cable * sc[n], yb = sy[n + 1] - S[i + 1].cable * sc[n + 1], w = max(1, .22 * sc[n]); g.strokeStyle = '#d8442e'; g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke(); g.lineWidth = max(1, w * .5); g.beginPath(); g.moveTo(xa, sy[n] - 1.1 * sc[n]); g.lineTo(xb, sy[n + 1] - 1.1 * sc[n + 1]); g.moveTo(xa, min(clips[n], sy[n])); g.lineTo(xa, ya); g.stroke(); g.globalAlpha = 1; }
      s.o.forEach(function (q) { if (q.got) return; var x = sx[n] + (q.x + (out ? (q.x > 0 ? out : q.x < 0 ? -out : 0) : o)) * sc[n]; if (n < 60 && sy[n] <= clips[n] + 2 && FLAT.test(q.id)) flatShadow(q.id, x, sy[n], sc[n], q.flip, q.s, al); var bob = q.gem ? sin(clock * .1 + i) * .12 * sc[n] : 0; sprite(q.id, x, sy[n] - bob, sc[n], q.flip, clips[n], al, q.s); });
      (by[n] || []).forEach(function (c) { var u = c.z / L - i, z = max(1, (n + u - v.fr) * L), k = v.F / z, x = 160 + (cx[n] + (cx[n + 1] - cx[n]) * u + c.x + o - v.x) * k, y = v.hor + (v.cy - (s.y + (S[i + 1].y - s.y) * u)) * k; if (z < 2.4) return; if (y <= clips[n] + 1) { if (c.side) carShadow(x, y, k, z, 0, 2, 1.6, c.id === 'vanS' ? 2 : 1.4, al); else carShadow(x, y, k, z, 0, .9, 3.4, { t0: 2, t1: 1.6, t2: 1.7 }[c.id] || 1.2, al); } sprite(c.id, x, y, k, c.flip, clips[n], al, 1); });
    }
  }
  /* ── Luz: cada zona tiene su sol. Las sombras son la forma real de cada cosa, proyectada sobre el camino ──
     [hacia la derecha, hacia adelante, fuerza] por cada metro de altura. En el atardecer el sol está en el cielo y la sombra gira con él */
  var SUN = { coast: [.62, -.2, .46], forest: [.2, -.12, .34], trail: [.2, -.12, .34], lake: [.6, -.2, .34], ice: [.6, -.2, .34], port: [.4, -.15, .38], storm: [.12, -.08, .5], city: [.1, -.08, .55], volcano: [.1, -.08, .5] }, sun = [0, 0, 0];
  function light(z) {
    var S = SUN[z]; if (!S) { var x = z === 'desert' || z === 'canyon' ? 330 : 512, a = (x - 160 - world.pan) / 1024 * 2 * PI; S = [-sin(a) * 1.05, -.3 - max(0, cos(a)) * .5, .44]; }
    for (var i = 0; i < 3; i++) sun[i] += (S[i] - sun[i]) * (sun[2] ? .08 : 1);
  }
  function hull(p) { p.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var half = function (q) { var h = []; q.forEach(function (c) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c); }); h.pop(); return h; }; return half(p).concat(half(p.slice().reverse())); }
  function carShadow(x, y, k, z, yaw, wide, long, tall, al) {   // x, y = donde pisan las llantas traseras; k = pixeles por metro ahí
    var pts = [], C = cos(yaw), N = sin(yaw), wx = (x - 160) / k, at = function (X, Z, h) { var rx = X * C - Z * N + h * sun[0], rz = Z * C + X * N + h * sun[1], q = k * z / max(1, z + rz); return [160 + (wx + rx) * q, y + CAM * (q - k)]; };
    [[wide, -.3, long, .12], [wide, -.3, long, tall * .58], [wide * .74, long * .12, long * .6, tall]].forEach(function (b) { [-1, 1].forEach(function (d) { pts.push(at(d * b[0], b[1], b[3]), at(d * b[0], b[2], b[3])); }); });
    g.fillStyle = 'rgba(8,10,22,' + sun[2] * al + ')'; g.beginPath(); hull(pts).forEach(function (p) { g.lineTo(p[0], p[1]); }); g.fill();
    var a = at(-wide * .97, 0, 0), b = at(wide * .97, 0, 0); g.fillStyle = 'rgba(4,5,12,' + .6 * al + ')'; g.beginPath(); g.moveTo(a[0], a[1] + .02 * k); g.lineTo(b[0], b[1] + .02 * k); g.lineTo(b[0], b[1] - .34 * k); g.lineTo(a[0], a[1] - .34 * k); g.fill();
  }
  function flatShadow(id, x, y, sc, flip, s, al) {              // árboles, letreros y rocas: su silueta acostada en el suelo
    var a = ATLAS.s[id]; if (!a || sc < 3) return; var m = (s || 1) / a[6], k = m * sc, up = sun[0] * k, dn = (.32 - sun[1] * 1.6) * CAM * sc * sc / (world.v.F) * m, d = flip ? -1 : 1;
    g.save(); g.globalAlpha = sun[2] * al * .85; g.transform(k * d, 0, -up, -dn, x, y); g.imageSmoothingEnabled = true; g.drawImage(IMG.black, a[0], a[1], a[2], a[5], -a[4], -a[5], a[2], a[5]); g.restore();
  }
  var FLAT = /^(palm|sag|pine|snow|oak|rock|mesa|ramen|hotel|surf|cafe|chev|lamp|lava|log|nitro|fork|stand|box)/;
  function mini(T, x, y, w, h, me, cars, big) {   // mapa de la pista
    var p = T.pts, a = [1e9, 1e9], b = [-1e9, -1e9]; p.concat(T.alt ? T.alt.p : []).forEach(function (q) { for (var i = 0; i < 2; i++) { a[i] = min(a[i], q[i]); b[i] = max(b[i], q[i]); } }); var k = min(w / (b[0] - a[0]), h / (b[1] - a[1])), ox = x + (w - (b[0] - a[0]) * k) / 2, oy = y + (h - (b[1] - a[1]) * k) / 2, at = function (q) { return [ox + (q[0] - a[0]) * k, oy + (q[1] - a[1]) * k]; };
    var path = function (p, loop, c, lw, dash) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.setLineDash(dash || []); g.beginPath(); p.forEach(function (q, i) { if (i % 3 && i < p.length - 1) return; var r = at(q); i ? g.lineTo(r[0], r[1]) : g.moveTo(r[0], r[1]); }); if (loop) g.closePath(); g.stroke(); g.setLineDash([]); };
    if (T.alt) { path(T.alt.p, 0, '#10131c', big ? 7 : 3); path(T.alt.p, 0, big ? '#b98a5a' : '#7d8794', big ? 4 : 1, big ? [3, 5] : 0); } path(p, T.m.loop, '#10131c', big ? 11 : 4); if (big) path(p, T.m.loop, '#fff', 8); path(p, T.m.loop, big ? '#59626d' : '#fff', big ? 6 : 1.6); if (big) path(p, T.m.loop, '#ffc531', 1, [4, 6]);
    if (big) { T.m.chk.forEach(function (t) { var q = at(p[R(t * T.one) % T.one]); rect(q[0] - 3, q[1] - 3, 7, 7, '#10131c'); rect(q[0] - 2, q[1] - 2, 5, 5, '#ffc531'); }); T.m.gem.forEach(function (t) { var q = at(p[R(t * T.one) % T.one]); rect(q[0] - 2, q[1] - 2, 5, 5, '#10131c'); rect(q[0] - 1, q[1] - 1, 3, 3, '#5fe6f2'); }); T.m.bad.forEach(function (t) { var q = at(p[R(t[1] * T.one) % T.one]); rect(q[0] - 3, q[1] - 3, 7, 7, '#10131c'); rect(q[0] - 2, q[1] - 2, 5, 5, '#ff4a34'); }); }
    var s = at(p[0]); rect(s[0] - 2, s[1] - 3, 4, 6, '#fff'); rect(s[0] - 2, s[1] - 3, 2, 3, '#10131c'); rect(s[0], s[1], 2, 3, '#10131c');
    (cars || []).concat(me || []).forEach(function (c) { var q = T.s[clamp(c.z / L | 0, 0, T.s.length - 1)].p, r = at(q), d = c === me ? 2 : 1; rect(r[0] - d - 1, r[1] - d - 1, d * 2 + 2, d * 2 + 2, '#10131c'); rect(r[0] - d, r[1] - d, d * 2, d * 2, c.dot); });
  }

  /* ══ 4. CARRERA ══ */
  var mode = 'title', clock = 0, car = 0, map = 0, T = null, demo = null, me, foes = [], time = 0, race = 0, phase = '', pt = 0, note = '', noteT = 0, parts = [], stage = '', FF = F0, shake = 0, result = null, name = [23, 0, 21], slot = 0, flash = 0, boost = 0, lastBeep = 0, input = api.input, cache = {};
  function track(i) { return cache[i] || (cache[i] = build(MAPS[i])); }
  function say(s, t) { note = s; noteT = t || 90; }
  function start(i) {
    delete cache[i]; T = track(i); var m = T.m; me = { z: 30, x: -2.2, v: 0, lat: 0, st: 0, nitro: 35, spin: 0, drift: 0, burn: 0, yaw: 0, dot: CARS[car].hue, px: 0, trail: [], gas: 0, slow: 0 }; foes = []; parts = [];
    var ids = [['r0', '#fff'], ['r1', '#3ddc84'], ['r2', '#ff9a3c'], ['r3', '#4fe0ea'], ['c0a0', '#ff4a34'], ['c1a0', '#3f8cff'], ['c2a0', '#ffc531']].filter(function (q) { return q[0] !== 'c' + car + 'a0'; }), n = m.volta ? 6 : 7; ids = ids.concat([['r0', '#fff']]);
    for (var k = 0; k < 7; k++) { var v = m.volta && k === 6, id = ids[k % ids.length]; foes.push({ z: 38 + k * 8, x: k % 2 ? 2.3 : -2.3, v: 0, id: v ? 'c3a0' : id[0], dot: v ? '#a06bff' : id[1], volta: v, race: 1, lane: k % 2 ? 2.3 : -2.3, base: v ? 64.5 + m.diff * .35 : 50 + k * 1.9 + m.diff * .7, r: rand() }); }
    for (k = 0; k < m.cars; k++) { var tot = T.finish * L; foes.push({ z: 420 + (tot - 700) * (k + rand() * .5) / m.cars, x: k % 2 ? 2.6 : -2.6, v: 26, id: m.z[0][0] === 'city' ? (k % 2 ? 't1' : 't0') : ['t0', 't2', 't1'][k % 3], lane: k % 2 ? 2.6 : -2.6, base: 25 + rand() * 6, r: rand() }); }
    var chk = T.s.filter(function (s) { return s.chk; }).length; race = 0; T.legs = chk + 1; T.pace = 52; time = T.finish * L / T.pace / T.legs + 15; phase = 'grid'; pt = 0; stage = ''; note = ''; result = null; boost = 0; FF = F0; world.sl = 0; world.pan = 200; mode = 'race'; music(m.z[0][0]);
  }
  function swap(f, to) {                          // cambia el tramo que sigue después de la bifurcación
    if (f.on === to) return; var a = f[f.on], b = f[to], d = b.length - a.length, S = T.s; T.s = S.slice(0, f.end).concat(b, S.slice(f.end + a.length)); f.on = to; T.finish += d; T.forks.forEach(function (q) { if (q.end > f.end) q.end += d; });
    foes.forEach(function (c) { var i = c.z / L; if (i >= f.end + a.length) c.z += d * L; else if (i > f.end) c.z = (f.end + (i - f.end) * b.length / a.length) * L; });
  }
  function rank() { return 1 + foes.filter(function (c) { return c.race && c.z > me.z; }).length; }
  function crash(big) { if (me.spin > 0) return; me.spin = big ? 74 : 34; me.v *= big ? .12 : .45; shake = big ? 12 : 7; me.burn = 0; api.hiss(.5, .3, 900); api.beep(160, 40, .4, .09, 'sawtooth'); api.rumble(big ? 14 : 8); for (var i = 0; i < 14; i++) parts.push({ x: 160, y: 150, vx: (rand() - .5) * 7, vy: -rand() * 4, t: 26, c: i % 2 ? '#ffd25a' : '#d6dade', g: .25 }); }
  function drive() {
    var C = CARS[car], S = T.s, i = me.z / L | 0, s = S[i], Z = ZONES[s.z], run = phase === 'go', gas = run && me.spin <= 0 && (input.u || input.p), brake = run && (input.d || input.k), steer = run && me.spin <= 0 ? input.r - input.l : 0, slip = (Z.slip || 1) * (Z.rain ? .86 : 1);
    var f = T.forks.find(function (q) { return q.end > i; }), split = f && s.fork !== undefined ? ease(s.fork) * OFF : 0, sd = me.x >= 0 ? 1 : -1, rx = split > 1 ? me.x - sd * split : me.x, inBad = s.bad;
    if (inBad === 'sand' && rx > -.6) { me.v += (38 - me.v) * .02; slip *= .8; dust('#f3dba0'); } if (inBad === 'puddle' && rx > -3.4 && rx < 1.2 && me.v > 20) { slip *= .4; dust('#bfe0f4'); if (clock % 9 === 0) api.hiss(.12, .1, 2600); } if (inBad === 'ice' && rx < 1.8) slip *= .34; if (inBad === 'wind') me.x += (sin(clock * .03) * .5 + .75) * .045;
    if (inBad === 'lava' && rx < 1.3) { me.v *= .965; if (clock % 8 === 0) { shake = 4; api.hiss(.12, .14, 500); } dust('#ff8a22'); }
    // nitro
    if (run && input.s && me.nitro > 0 && me.spin <= 0) { if (!me.burn) { api.hiss(.5, .22, 3500); api.beep(120, 700, .4, .06, 'sawtooth'); } me.burn = 1; me.nitro = max(0, me.nitro - .52 / C.nitro); } else me.burn = 0;
    var top = C.vmax * (me.burn ? 1.24 : 1) + (boost > 0 ? 8 : 0), pull = C.acc * .36; boost = max(0, boost - 1);
    var out = abs(rx) - s.half; if (split > s.half) out = min(abs(me.x - split), abs(me.x + split)) - s.half; if (out > .5) { top = min(top, 27); me.v -= me.v > 27 ? .5 : 0; shake = max(shake, me.v > 12 ? 2 : 0); if (me.v > 8) dust(Z.bg === 'lake' ? '#fff' : Z.bg === 'volcano' ? '#8a6f6a' : '#c9a468'); }
    if (gas || me.burn) me.v += max(0, 1 - me.v / top) * pull * (me.burn ? 2.1 : 1) + (me.v < top ? .02 : -.06); else me.v -= .07; if (brake) me.v -= .62; if (me.v > top) me.v -= .12; me.v = max(0, me.v);
    // derrape: frena un instante mientras giras en una curva
    if (brake && steer && me.v > 34 && abs(s.k) > .003) me.drift = 44; if (me.drift > 0) { me.drift--; if (!steer) me.drift = min(me.drift, 8); if (clock % 3 === 0) dust('#e6eaee'); if (clock % 7 === 0) api.hiss(.1, .07, 5200); }
    var want = steer * C.grip * (me.drift ? 1.5 : 1); me.st += (want - me.st) * (.16 * slip + .015); var bite = min(1, me.v / 26);
    me.lat = me.st * 14.5 * bite * (.45 + .55 * slip) - s.k * me.v * me.v * .235 * (me.drift ? .8 : 1) / (.72 + .28 * C.grip); if (me.spin > 0) { me.spin--; me.lat *= .2; if (me.v < 6 && gas) me.v = 6; }
    me.x += me.lat / 60; me.x = clamp(me.x, -15 - split, 15 + split); me.z += me.v / 60; world.pan += s.k * me.v * .42 + me.lat * .006; me.gas = gas; me.brake = brake;
    var yaw = me.st * .38 + s.k * 8 + (me.drift ? steer * .5 : 0); me.yaw += (yaw - me.yaw) * .2;
    if (abs(s.k) > .0085 && me.v > 50 && clock % 11 === 0) api.hiss(.09, .035, 5600);
    // lo que hay entre la posición anterior y la nueva
    for (var j = i; j <= (me.z / L | 0); j++) { var q = S[j]; if (!q) break; if (j > i || !q.seen) {
      q.seen = 1; q.o.forEach(function (o) { if (o.got) return; var ox = o.x + (q.fork !== undefined && f ? (o.x > 0 ? 1 : -1) * ease(q.fork) * OFF : 0), d = abs(me.x - ox); if (o.gem && d < 1.9) { o.got = 1; me.nitro = min(100, me.nitro + 16); api.beep(700, 1400, .12, .05); for (var k = 0; k < 6; k++) parts.push({ x: 160 + (rand() - .5) * 50, y: 128, vx: (rand() - .5) * 3, vy: -1 - rand() * 2, t: 18, c: '#7ff0f8' }); }
        else if (o.solid && abs(d - o.solid) < .9 && me.v > 14) crash(1); else if (o.hit && d < (o.wide || (o.id === 'log' ? 1.75 : 1.55)) && me.v > 8) { crash(1); if (o.id !== 'fork') o.got = 1; else me.x = sd * OFF; } else if (!o.solid && !o.gem && !o.hit && abs(o.x) > 5.5 && d < 1.1 && me.v > 24 && o.id !== 'stand') { crash(0); me.x += me.x > 0 ? -2 : 2; } });
      if (q.chk) { time += T.finish * L / T.pace / T.legs + 5; say('CHECKPOINT!', 100); api.beep(660, 660, .1, .06); setTimeout(function () { api.beep(990, 990, .22, .06); }, 110); } if (q.warn) { say({ sand: 'SAND AHEAD', rocks: 'FALLEN ROCKS', puddle: 'SHARP CURVE!', taxi: 'WATCH FOR TAXIS', wind: 'SIDE WIND', logs: 'LOGS ON THE ROAD', ice: 'ICE!', lava: 'LAVA! KEEP RIGHT', cross: 'CROSSING! LOOK', fork: 'PICK A SIDE' }[q.warn], 110); api.beep(880, 880, .08, .05); }
      if (q.lap && S[j - 1] && S[j - 1].lap !== q.lap) { say(q.lap === T.m.laps - 1 ? 'FINAL LAP!' : 'LAP ' + (q.lap + 1) + '/' + T.m.laps, 110); api.beep(520, 1040, .25, .06); }
      if (q.z !== stage) { stage = q.z; if (!q.lap && j > 12 && T.m.z.length > 1) say({ coast: 'COAST', desert: 'DESERT', forest: 'FOREST', lake: 'SNOW', city: 'CITY', bridge: 'THE BRIDGE', dawn: 'LAST ISLAND' }[stage] || '', 120); if (j > 12) music(stage); } } }
    var hard = out > .5 || Z.bg === 'lake' || s.half < 4 || (inBad === 'sand' && rx > -.6); me.trail.unshift({ z: me.z, x: me.x, m: hard ? (Z.bg === 'lake' ? 'rgba(90,130,160,.42)' : 'rgba(50,30,18,.38)') : me.drift || (brake && me.v > 12) || boost > 60 || me.spin ? 'rgba(10,10,14,.6)' : Z.rain ? 'rgba(170,200,225,.26)' : 'rgba(10,10,14,.12)' }); while (me.trail.length > 2 && me.trail[me.trail.length - 2].z < me.z - 6 || me.trail.length > 90) me.trail.pop(); if (Z.rain && me.v > 20) dust('#a9c0d4');
    // bifurcación: el lado en el que vas es el camino que sigue
    if (f && s.fork !== undefined) swap(f, me.x < 0 ? 'alt' : 'main'); var pass = T.forks.find(function (q) { return q.end > i && q.end <= (me.z / L | 0); }); if (pass) { me.x -= sd * OFF; me.trail.forEach(function (q) { q.x -= sd * OFF; }); pass.end = -1; T.forks = T.forks.filter(function (q) { return q.end >= 0; }); say(pass.on === 'alt' ? 'SHORTCUT!' : 'LONG WAY', 90); }
    // cruces
    for (j = i; j < i + 34; j++) if (S[j] && S[j].cross && !S[j].sent) { S[j].sent = 1; var dir = rand() < .5 ? 1 : -1; foes.push({ z: j * L + 2, x: -dir * 15, v: 0, vx: dir * 13, id: S[j].cross === 'taxi' ? 'taxS' : 'vanS', flip: dir > 0, side: 1, cross: 1, dot: '#fff' }); }
  }
  function dust(c) { if (clock % 2) return; for (var i = -1; i < 2; i += 2) parts.push({ x: 160 + me.px + i * 34 + (rand() - .5) * 8, y: 163, vx: i * rand() * 1.6 - me.lat * .06, vy: -.5 - rand(), t: 16, c: c, r: 2 + rand() * 3 }); }
  function rivals() {
    var S = T.s, mi = me.z / L | 0;
    foes.forEach(function (c) {
      if (c.cross) { c.x += c.vx / 60; hitCar(c); return; }
      var i = clamp(c.z / L | 0, 0, S.length - 2), s = S[i], gap = c.z - me.z, top = c.base; if (phase === 'grid') { c.v = 0; return; }
      if (c.race) { top *= 1 - min(.2, abs(s.k) * 12); if (!c.done) { if (gap > 150) top *= .86; else if (gap > 60) top *= .95; else if (gap < -90) top *= 1.1; } if (c.volta) { top = c.base * (1 - abs(s.k) * 6); if (gap > 90) top = min(top, me.v * .96 + 2); if (gap < -25) top *= 1.16; if (gap > 4 && gap < 46) { c.lane += (clamp(me.x - shift2(i), -3, 3) - c.lane) * .022; } } }
      if (c.z / L > T.finish + 40) top = 20; c.v += clamp(top - c.v, -.5, c.race ? .3 : .1); if (clock % 160 === (c.r * 160 | 0) && !(c.volta && gap < 46 && gap > 0)) c.lane = c.race ? (rand() - .5) * 6 : -c.lane;
      foes.forEach(function (o) { if (o !== c && !o.cross && o.z > c.z && o.z - c.z < 6 + c.v * .4 && abs(o.x - c.x) < 2 && o.v < c.v) { c.lane = o.x > 0 ? o.x - 2.7 : o.x + 2.7; if (o.z - c.z < 6) c.v = min(c.v, o.v * .97); } });
      c.x += clamp(c.lane - c.x, -.055, .055) - s.k * c.v * .012; c.x = clamp(c.x, -s.half + .8, s.half - .8); var was = c.z; c.z += c.v / 60; hitCar(c, was);
    });
    foes = foes.filter(function (c) { return !c.cross || abs(c.x) < 17 && c.z > me.z - 30; });
  }
  function shift2(i) { var s = T.s[i], f = T.forks[0]; return s && s.fork !== undefined && f ? ease(s.fork) * OFF * (me.x < 0 ? -1 : 1) : 0; }
  function hitCar(c) {
    var dz = c.z - me.z, dx = me.x - (c.x + shift2(c.z / L | 0)), wide = c.side ? 3 : 1.75; if (phase !== 'go' || me.spin > 20) return;
    if (abs(dz) < 4.2 && abs(dx) < wide) {
      if (c.cross) { crash(1); return; }
      if (dz > 0 && me.v > c.v + 1 && abs(dx) < 1.35) { var hard = me.v - c.v > 26; if (hard) crash(1); else { me.v = c.v * .82; shake = 6; api.hiss(.2, .22, 1100); api.rumble(8); } c.v += 5; c.z += 1.5; }
      else { var p = dx > 0 ? 1 : -1; me.x += p * .16; c.x -= p * .1; me.v *= .992; if (clock % 6 === 0) { api.hiss(.08, .14, 2400); shake = 3; parts.push({ x: 160 - p * 40, y: 140, vx: -p * 2, vy: -2, t: 14, c: '#ffd25a', g: .2 }); } } c.near = 2;
    } else if (!c.near && dz < 0 && dz > -5 && me.v > c.v + 3) { c.near = 1; if (abs(dx) < 3.1) { me.nitro = min(100, me.nitro + 14); say('CLOSE PASS +NITRO', 50); api.beep(300, 900, .14, .05, 'sawtooth'); } } else if (dz > 8) c.near = 0;
  }
  function finish() { phase = 'end'; pt = 0; result = { pos: rank(), t: race }; me.burn = 0; music(''); if (result.pos === 1) api.tune([523, 659, 784, 1047, 784, 1047]); else api.tune([392, 440, 523]); }
  function racing() {
    pt++; clock2(); if (phase === 'grid') { [40, 100, 160].forEach(function (t) { if (pt === t) api.beep(220, 220, .18, .08); }); if (pt > 150) { if ((input.u || input.p) && !me.early && pt < 206) me.early = pt; if (!(input.u || input.p) && pt < 220) me.early = 0; } if (pt === 220) { phase = 'go'; pt = 0; api.beep(880, 880, .5, .09); } }
    if (phase === 'go' && pt === 1) { say('GO!', 50); me.early = me.early || 0; if (me.early > 196) { boost = 90; me.v = 16; say('PERFECT START!', 80); } else if (me.early) { me.slow = 24; say('WHEELSPIN!', 60); } } if (phase === 'go' && pt < 20 && !me.early && pt > 1 && (input.u || input.p)) { me.early = 1; if (pt < 12) { boost = 60; me.v = 12; say('GOOD START!', 70); } }
    if (me.slow > 0) { me.slow--; me.v = min(me.v, 3); dust('#e6eaee'); }
    var left = (T.finish - me.z / L) * L, slowmo = phase === 'go' && left < 50 && left > 0 && clock % 3; if (slowmo) return;
    drive(); rivals(); parts = parts.filter(function (p) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; return --p.t > 0; }); shake = max(0, shake - 1); noteT = max(0, noteT - 1); flash = max(0, flash - 1);
    if (phase === 'go') { race += 1 / 60; time -= 1 / 60; if (time < 10 && time > 0 && Math.ceil(time) !== lastBeep) { lastBeep = Math.ceil(time); api.beep(1200, 1200, .05, .05); } if (me.z / L >= T.finish) finish(); else if (time <= 0) { time = 0; phase = 'out'; pt = 0; api.beep(300, 80, .8, .08); } if (left < 220 && left > 200) say('FINISH 200 M', 90); }
    else if (phase === 'out') { me.v *= .985; if (pt > 130) { mode = 'again'; clock = 0; music(''); } }
    else if (phase === 'end') { me.v = max(16, me.v * .99); me.x += (0 - me.x) * .02; if (pt > 190) { mode = 'podium'; clock = 0; result.rows = table(map); result.top = result.rows.findIndex(function (r) { return result.t < r[1]; }); slot = result.top >= 0 ? 0 : 3; } }
    if (ZONES[T.s[me.z / L | 0].z].rain && clock % 340 === 330) { flash = 12; setTimeout(function () { api.hiss(1, .3, 300); shake = 8; }, 260); }
    FF += (F0 * (me.burn ? .8 : 1) - FF) * .07; api.engine(me.v / 82, me.gas, me.burn);
  }
  function clock2() { if (mode === 'race') beat(); }
  function table(i) { var d = [['VOL', 0], ['RAY', 0], ['MAR', 0], ['CHI', 0]].map(function (r, k) { return [r[0], T.one * T.m.laps * L / 57 * (1 + k * .045)]; }); try { d = JSON.parse(localStorage.getItem('ruta86-' + i)) || d; } catch (e) {} return d; }
  function save() { var r = result.rows.slice(); r.splice(result.top, 0, [name.map(function (n) { return ATLAS.ch[n]; }).join(''), result.t]); r = r.slice(0, 5); result.rows = r; try { localStorage.setItem('ruta86-' + map, JSON.stringify(r)); } catch (e) {} }
  function clockText(t) { var m = t / 60 | 0, s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }

  /* ══ 5. PANTALLAS ══ */
  /* Tu auto en dos partes: las llantas pegadas al camino y girando, y la carrocería que se mece encima */
  var TIRES = [[[3, 16], [-16, 16]], [[6, 15], [-24, 15]], [[23, 19]]], roll = 0, dip = 0, TURN = [0, .17, .36], HUB = [null, null, [26, 15]],
    PIPES = [[[-17, -6], [16, -6]], [[0, -7], [31, -8]], [[18, -10], [45, -13]]], AXLE = [0, 7, 17];
  function tracks(y) {                            // huellas: lo que las llantas acaban de pisar, en perspectiva con el camino
    var z0 = FF / 44, cam = me.x - me.px / 44, p = me.trail; for (var d = -1; d < 2; d += 2) for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1], za = z0 - (me.z - a.z), zb = z0 - (me.z - b.z); if (zb < 1.2 || !a.m) continue; var ka = FF / za, kb = FF / zb, xa = 160 + (a.x + d * .74 - cam) * ka, xb = 160 + (b.x + d * .74 - cam) * kb, ya = y + CAM * (ka - 44), yb = y + CAM * (kb - 44); g.fillStyle = a.m; g.beginPath(); g.moveTo(xa - .13 * ka, ya); g.lineTo(xa + .13 * ka, ya); g.lineTo(xb + .13 * kb, yb + 1); g.lineTo(xb - .13 * kb, yb + 1); g.fill(); }
  }
  function player(x, y, o) {
    var a = abs(o.yaw), f = o.yaw > 0, t = a > .6 ? 2 : a > .22 ? 1 : 0; if (o.spin > 0) { var q = (o.spin / 5 | 0) % 8; t = [0, 1, 2, 2, 1, 0, 1, 2][q]; f = q > 3; }
    var s = ATLAS.s['c' + o.car + (o.brake && !o.spin ? 'b' : 'a') + t], w = s[2], h = s[3], cut = 13, left = -s[4], i, k, bump = o.v > 4 ? (sin(clock3 * .21) * sin(clock3 * .37) > .62 ? -1 : 0) + (o.rough ? -(rand() * 3 | 0) : 0) : 0; roll += (clamp(o.lat || 0, -14, 14) * .0028 - roll) * .2;
    x = R(x); y = R(y); dip += ((o.brake ? 1.6 : o.burn ? -1.2 : 0) - dip) * .15; if (o.road) tracks(y); carShadow(x + (f ? -1 : 1) * AXLE[t], y, 44, FF / 44, (f ? 1 : -1) * -TURN[t], .9, 3.4, 1.2, 1); g.save(); g.translate(x, y); if (f) g.scale(-1, 1); g.imageSmoothingEnabled = false;
    g.drawImage(IMG.sprites, s[0], s[1] + h - cut, w, cut, left, 1 - cut, w, cut);
    if (o.v > 1) TIRES[t].forEach(function (b) { var bx = b[0] < 0 ? w + b[0] - 3 : b[0]; for (k = 0; k < 3; k++) { i = (clock3 * (o.v > 30 ? 1.7 : .6) + k * 3.4) % 10 | 0; g.fillStyle = 'rgba(190,200,210,' + (i > 7 ? .1 : .24) + ')'; g.fillRect(left + bx + 1, -9 + i, b[1] - 3, 1); } });
    if (HUB[t] && o.v > 1) for (k = 0; k < 3; k++) { i = clock3 * 1.3 + k * 2.1; g.fillStyle = 'rgba(30,34,40,.85)'; g.fillRect(R(left + HUB[t][0] + cos(i) * 1.6), R(-HUB[t][1] + sin(i) * 4), 1, 2); }
    if (o.burn) for (i = -1; i < 2; i += 2) { var m = 9 + rand() * 11, E = PIPES[t][i < 0 ? 0 : 1], X = E[0], Y = E[1]; g.fillStyle = '#3fa8ff'; g.beginPath(); g.moveTo(X - 5, Y); g.lineTo(X + 5, Y); g.lineTo(X + i * 2, Y + m); g.fill(); g.fillStyle = '#d8fbff'; g.beginPath(); g.moveTo(X - 2.5, Y); g.lineTo(X + 2.5, Y); g.lineTo(X + i, Y + m * .6); g.fill(); }
    g.translate(0, -cut - R(dip)); g.rotate(f ? -roll : roll); g.drawImage(IMG.sprites, s[0], s[1], w, h - cut + 2, left, 1 - h + cut + bump, w, h - cut + 2); g.restore();
  }
  function weather(Z, v) {
    var i, r, n, x, y; if (Z.dark) { var l = g.createRadialGradient(160, 118, 12, 160, 128, 165); l.addColorStop(0, 'rgba(255,240,200,.10)'); l.addColorStop(.5, 'rgba(6,10,24,.12)'); l.addColorStop(1, 'rgba(6,10,24,.66)'); g.fillStyle = l; g.fillRect(0, 0, W, H); }
    if (Z.rain) { g.strokeStyle = 'rgba(200,222,244,.5)'; g.lineWidth = 1; g.beginPath(); for (i = 0; i < 46; i++) { x = (i * 71 + clock * (3 + i % 3)) % 340 - 10; y = (i * 47 + clock * (9 + i % 4)) % 190; g.moveTo(x, y); g.lineTo(x - 3 - v * .03, y + 9); } g.stroke(); }
    if (Z.snow || Z.ash) for (i = 0; i < 40; i++) { n = i % 3 + 1; x = (i * 83 + sin(clock * .02 + i) * 12 + (i * 37 % 320 - 160) * ((clock * (1 + v * .03) + i * 23) % 120) / 90 + 640) % 320; y = (i * 59 + clock * n * .8) % 180; rect(x | 0, y | 0, n > 2 ? 2 : 1, n > 2 ? 2 : 1, Z.ash ? i % 4 ? '#8d7f7c' : '#ff9a3c' : '#fff'); }
    if (flash > 0) { rect(0, 0, W, H, 'rgba(230,240,255,' + (flash % 4 < 2 ? .5 : .15) + ')'); if (flash > 5) { g.strokeStyle = '#fff6c8'; g.lineWidth = 2; g.beginPath(); x = 90 + clock % 150; g.moveTo(x, 16); g.lineTo(x - 8, 34); g.lineTo(x + 4, 36); g.lineTo(x - 10, 62); g.stroke(); } }
  }
  function hud() {
    rect(0, 0, W, 17, 'rgba(12,16,26,.82)'); txt('TIME ' + (time < 9.5 ? '0' : '') + Math.ceil(time - .001), 6, 5, time < 10 && clock % 20 < 10 ? '#ff4a34' : '#ffc531'); mid('POS ' + rank() + '/8', 5, '#fff', 1, undefined, 158); var kmh = R(me.v * 3.55) + ' KM/H'; txt(kmh, 314 - kmh.length * 8, 5, me.burn ? '#7ff0f8' : '#fff');
    rect(6, 21, 74, 9, 'rgba(12,16,26,.82)'); rect(8, 23, 70, 5, '#2c3a4c'); rect(8, 23, 70 * me.nitro / 100, 5, me.burn ? '#fff' : '#5fe6f2'); if (T.m.laps > 1) txt('LAP ' + min(T.m.laps, T.s[me.z / L | 0].lap + 1) + '/' + T.m.laps, 6, 34, '#fff');
    mini(T, 272, 22, 42, 34, me, foes.filter(function (c) { return c.race; }));
    if (noteT > 0 && note) { var w = note.length * 8 + 12; rect(160 - w / 2, 36, w, 15, /CHECK|GO|LAP|PASS|START|SHORT|FINISH/.test(note) ? 'rgba(12,16,26,.8)' : '#e2392a'); mid(note, 40, /CHECK|PERFECT|FINAL/.test(note) ? '#ffc531' : '#fff'); }
  }
  function beams(y) {                             // de noche: faros sobre el camino y brillo rojo de las calaveras
    var z0 = FF / 44, X = me.px / 44; g.globalCompositeOperation = 'lighter'; [-.6, .6].forEach(function (d) { for (var i = 0; i < 3; i++) { var za = z0 + 3.4, zb = z0 + 12 + i * 7, w = 1.5 + i * .5, ka = FF / za, kb = FF / zb; g.fillStyle = 'rgba(255,232,170,.075)'; g.beginPath(); g.moveTo(160 + (X + d - .3) * ka, y + CAM * (ka - 44)); g.lineTo(160 + (X + d + .3) * ka, y + CAM * (ka - 44)); g.lineTo(160 + (X + d + w) * kb, y + CAM * (kb - 44)); g.lineTo(160 + (X + d - w) * kb, y + CAM * (kb - 44)); g.fill(); } }); g.fillStyle = 'rgba(255,40,24,' + (me.brake ? .2 : .09) + ')'; g.beginPath(); g.ellipse(160 + me.px, y + 3, 46, 7, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  }
  function raceView() {
    var s = T.s[min(me.z / L | 0, T.s.length - 2)], Z = ZONES[s.z], cam = me.x - clamp(me.x * .3, -1.6, 1.6); world(T, me.z, cam, FF, shake ? (clock % 2 ? 1 : -1) * min(3, shake * .4) : 0); me.px = (me.x - cam) * 44;
    var list = foes.map(function (c) { var d = c.side ? 0 : (c.lane - c.x) * .5 + T.s[clamp(c.z / L | 0, 0, T.s.length - 1)].k * 8; return { z: c.z, x: c.x, id: c.volta ? 'c3' + (c.v < c.base * .8 ? 'b' : 'a') + (abs(d) > .32 ? 1 : 0) : c.id, flip: c.side ? c.flip : c.volta && d > 0, side: c.side }; }), y = min(172, world.v.hor + CAM * 44 + 2);
    light(s.z); if (Z.dark || Z.bg === 'city' || Z.bg === 'volcano') beams(y); things(list.filter(function (c) { return c.z > me.z - 1.2; })); player(160 + me.px, y, { road: 1, car: car, yaw: me.yaw, brake: me.brake, v: me.v, burn: me.burn, spin: me.spin, lat: me.lat, rough: abs(me.x) > s.half + .5 && !s.fork });
    parts.forEach(function (p) { if (p.r) { g.globalAlpha = p.t / 20; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1.6 - p.t / 16), 0, 7); g.fill(); g.globalAlpha = 1; } else rect(p.x | 0, p.y | 0, 2, 2, p.c); });
    if (me.burn) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); for (var i = 0; i < 18; i++) { var a = i * 2.4 + clock * .37, r = 95 + (i * 53 + clock * 9) % 90; g.moveTo(160 + cos(a) * r * 1.5, 80 + sin(a) * r); g.lineTo(160 + cos(a) * (r + 26) * 1.5, 80 + sin(a) * (r + 26)); } g.stroke(); }
    weather(Z, me.v); hud();
    if (phase === 'grid') { rect(134, 40, 52, 20, '#10131c'); for (i = 0; i < 3; i++) { g.fillStyle = pt > 40 + i * 60 ? ['#ff3a24', '#ffb31a', '#ffb31a'][i] : '#33404f'; g.beginPath(); g.arc(146 + i * 14, 50, 5, 0, 7); g.fill(); } var n = 3 - ((pt - 40) / 60 | 0); if (pt > 40 && n > 0) mid(n, 66, '#fff', 4); if (pt < 40) mid(T.m.n, 24, '#ffc531'); }
    if (phase === 'out') mid('TIME UP', 70, '#ff4a34', 3); if (phase === 'end') { mid(['', '1ST', '2ND', '3RD'][result.pos] || result.pos + 'TH', 58, '#ffc531', 4); mid(clockText(result.t), 98, '#fff', 2); }
  }
  function view(out) {
    var i, k; clock3++;
    if (mode === 'title') {
      demo = demo || track(0); var z = 40 + (clock3 * .62) % 1500; world.pan += demo.s[z / L | 0].k * 22; world(demo, z, sin(clock3 * .006) * 1.4, F0); light('coast'); things([]); var s = demo.s[z / L | 0]; player(160, world.v.hor + 90, { car: (clock3 / 600 | 0) % 3, yaw: s.k * 20, v: 37, lat: 0 });
      k = min(1, clock3 / 34); var y = k < 1 ? -90 + 104 * k * k : 14 - abs(sin(min(1, (clock3 - 34) / 26) * PI)) * (clock3 < 60 ? 14 : 0), a = ATLAS.s.logo; g.imageSmoothingEnabled = false; g.drawImage(IMG.sprites, a[0], a[1], a[2], a[3], R(160 - a[2] / 2), R(y), a[2], a[3]); if (clock3 > 60 && clock3 % 60 < 40) { rect(108, 112, 104, 14, 'rgba(12,16,26,.85)'); mid('PRESS START', 115, '#fff'); }
    } else if (mode === 'garage') {
      var l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#121c2b'); l.addColorStop(.62, '#24374a'); l.addColorStop(.63, '#4a5a68'); l.addColorStop(1, '#27323d'); g.fillStyle = l; g.fillRect(0, 0, W, H); for (i = 0; i < 9; i++) rect(0, 14 + i * 11, W, 1, 'rgba(0,0,0,.28)'); for (i = 0; i < 7; i++) { rect(14 + i * 9, 44 - (i * 5 % 11), 7, 8 + i * 5 % 11, ['#d8432c', '#e0a81e', '#2f7fc9', '#2f9a62'][i % 4]); rect(246 + i * 9, 40 - (i * 7 % 9), 7, 12 + i * 7 % 9, ['#2f7fc9', '#c9d1d6', '#d8432c'][i % 3]); } rect(8, 52, 74, 3, '#8a5a34'); rect(240, 52, 74, 3, '#8a5a34');
      g.fillStyle = 'rgba(255,240,190,.15)'; g.beginPath(); g.moveTo(134, 0); g.lineTo(186, 0); g.lineTo(256, 126); g.lineTo(64, 126); g.fill(); rect(134, 0, 52, 4, '#fff3c4'); g.fillStyle = '#10131c'; g.beginPath(); g.ellipse(160, 122, 84, 14, 0, 0, 7); g.fill(); g.fillStyle = '#ffc531'; g.beginPath(); g.ellipse(160, 119, 80, 12, 0, 0, 7); g.fill(); g.fillStyle = '#e09a1c'; g.beginPath(); g.ellipse(160, 119, 66, 9, 0, 0, 7); g.fill();
      [-1, 1].forEach(function (d) { sprite('c' + (car + d + 3) % 3 + 'a0', 160 + d * 118, 112, 27); }); k = sin(clock3 * .025); sprite('c' + car + 'a' + (abs(k) > .75 ? 2 : abs(k) > .3 ? 1 : 0), 160, 121, 62, k > 0); mid('CHOOSE YOUR CAR', 8, '#ffe9a8'); if (clock3 % 40 < 28) { txt('<', 86, 88, '#fff', 2); txt('>', 218, 88, '#fff', 2); }
      rect(0, 137, W, 43, '#10131c'); txt(CARS[car].n, 14, 152, CARS[car].hue, 2); ['SPEED', 'GRIP', 'NITRO'].forEach(function (q, i) { txt(q, 134, 142 + i * 12, '#fff'); rect(186, 142 + i * 12, 120, 7, '#2c3a4c'); rect(186, 142 + i * 12, 120 * CARS[car].bars[i], 7, '#ffc531'); });
    } else if (mode === 'map') {
      var t = track(map), m = t.m, zn = ZONES[m.z[0][0]]; rect(0, 0, W, H, '#10131c'); g.imageSmoothingEnabled = false; g.drawImage(IMG.bg, 200, BGS.indexOf(zn.bg) * 128, 320, 128, 0, 0, 320, 128); rect(0, 0, W, H, 'rgba(12,16,26,.5)'); rect(8, 26, 168, 122, 'rgba(12,16,26,.62)'); mini(t, 24, 40, 136, 94, null, null, 1); mid(m.n, 9, '#ffc531', 1); txt((map + 1) + '/10', 276, 9, '#fff');
      txt('LEVEL', 184, 32, '#9fb0c2'); for (i = 0; i < 5; i++) rect(236 + i * 12, 32, 9, 7, i < m.diff ? '#ff4a34' : '#3a4759'); txt((m.km * m.laps).toFixed(1) + ' KM', 184, 48); txt(m.laps > 1 ? m.laps + ' LAPS' : 'POINT TO', 184, 62); if (m.laps < 2) txt('POINT', 184, 73); txt('BEST', 184, 92, '#9fb0c2'); T = T && T.m === m ? T : t; txt(clockText(table(map)[0][1]), 184, 104, '#7ff0f8'); if (m.volta) txt('VS VOLTA', 184, 122, '#c39aff');
      rect(6, 152, W - 12, 1, '#3a4759'); var u = m.h, w = 308 / 60; for (i = 0; i < 60; i++) { k = (profile(u, i / 60) - min.apply(0, u)) / (max.apply(0, u) - min.apply(0, u) + 1); rect(6 + i * w, 174 - k * 16, w + 1, 6 + k * 16, '#3f8fb8'); } if (clock3 % 40 < 28) { txt('<', 2, 82, '#fff', 2); txt('>', 160, 82, '#fff', 2); }
    } else if (mode === 'race') raceView();
    else if (mode === 'again') { raceView(); rect(0, 0, W, H, 'rgba(12,16,26,.6)'); mid('CONTINUE?', 52, '#fff', 3); mid(max(0, 9 - (clock / 60 | 0)), 88, '#ffc531', 4); mid('PRESS START', 134, '#fff'); }
    else if (mode === 'podium') {
      rect(0, 0, W, H, '#1f6fa8'); g.fillStyle = '#2f8ac2'; for (i = 0; i < 12; i++) { var q = i * PI / 6 + clock3 * .003; g.beginPath(); g.moveTo(100, 96); g.lineTo(100 + cos(q) * 400, 96 + sin(q) * 400); g.lineTo(100 + cos(q + .26) * 400, 96 + sin(q + .26) * 400); g.fill(); } rect(0, 146, W, 34, '#22344a'); rect(0, 0, W, 22, '#10131c'); mid(result.pos === 1 ? 'FIRST PLACE!' : result.pos < 4 ? 'ON THE PODIUM' : 'YOU FINISHED ' + result.pos + 'TH', 7, '#ffc531', 1);
      var all = foes.filter(function (c) { return c.race; }).sort(function (a, b) { return b.z - a.z; }), win = [], p = result.pos; for (i = 1; i <= 3; i++) win.push(i === p ? 'c' + car + 'a0' : (all[i < p ? i - 1 : i - 2] || all[0]).id); [[24, 122, 48, '#c98a4a', 2], [80, 96, 52, '#ffc531', 0], [140, 108, 48, '#c3ccd4', 1]].forEach(function (b) { rect(b[0], b[1], b[2], 158 - b[1], b[3]); rect(b[0], b[1], b[2], 3, 'rgba(255,255,255,.5)'); txt(b[4] + 1, b[0] + b[2] / 2 - 8, b[1] + 14, '#10131c', 2, 0); sprite(win[b[4]], b[0] + b[2] / 2, b[1] + 1, b[4] ? 23 : 27); });
      if (p < 4) for (i = 0; i < 44; i++) rect((i * 67 + sin(clock3 * .05 + i) * 9) % 200, (i * 41 + clock3 * (1 + i % 3 * .4)) % 160 + 20, 3, 2, ['#ff4fa0', '#ffc531', '#fff', '#5fe6f2'][i % 4]);
      rect(206, 28, 108, 114, '#10131c'); txt('RECORDS', 232, 34, '#ffc531'); var rows = result.rows.slice(0, 5), ins = slot < 3; if (ins) { rows = rows.slice(); rows.splice(result.top, 0, [name.map(function (n) { return ATLAS.ch[n]; }).join(''), result.t]); rows = rows.slice(0, 5); } rows.forEach(function (r, i) { var mine = i === result.top; txt(r[0], 212, 52 + i * 17, mine ? '#7ff0f8' : '#fff'); txt(clockText(r[1]), 258, 52 + i * 17, mine ? '#7ff0f8' : '#fff'); if (mine && ins && clock3 % 24 < 14) rect(212 + slot * 8, 61 + i * 17, 7, 2, '#ffc531'); });
      mid(ins ? 'WRITE YOUR INITIALS' : 'START: RACE AGAIN', 166, '#fff'); if (!ins && result.top < 0) txt('YOU ' + clockText(result.t), 212, 132, '#9fb0c2');
    }
    out.drawImage(cv, 0, 0);
  }
  var clock3 = 0;
  function tick() { clock++; if (mode === 'race') racing(); else { api.engine(0); if (mode === 'again' && clock > 600) { mode = 'map'; clock = 0; } if (mode === 'title' || mode === 'garage') beat(); } }
  function press(k) {
    var ok = k === 'go' || k === 'p', side = k === 'l' ? -1 : k === 'r' ? 1 : 0;
    if (mode === 'title') { if (ok) { mode = 'garage'; clock3 = 0; api.beep(90, 420, .5, .07, 'sawtooth'); } return; }
    if (mode === 'garage') { if (side) { car = (car + side + 3) % 3; api.beep(520, 520, .05, .04); } if (ok) { mode = 'map'; api.beep(420, 840, .14, .05); } if (k === 'k') mode = 'title'; return; }
    if (mode === 'map') { if (side) { map = (map + side + 10) % 10; api.beep(520, 520, .05, .04); } if (ok) { api.beep(420, 840, .14, .05); start(map); } if (k === 'k') mode = 'garage'; return; }
    if (mode === 'again') { if (ok && clock > 20) { mode = 'race'; phase = 'go'; pt = 30; time = 26; say('GO!', 50); music(stage); } return; }
    if (mode === 'podium') { if (slot < 3) { if (k === 'u' || k === 'd') { name[slot] = (name[slot] + (k === 'u' ? 1 : 25)) % 26; api.beep(520, 520, .04, .04); } if (k === 'l') slot = max(0, slot - 1); if (k === 'r' && slot < 2) slot++; if (ok) { api.beep(640, 640, .07, .05); if (++slot === 3) { save(); api.tune([659, 784, 1047]); } } } else if (ok && clock > 40) { mode = 'map'; clock = 0; } }
  }

  /* ══ 6. SONIDO ══ bajo, melodía y batería por zona; todo sale de ondas simples */
  var SONG = { coast: [130, [0, 0, 7, 5], [0, 4, 7, 11, 12, 11, 7, 4]], dawn: [126, [0, 5, 3, 7], [0, 7, 12, 14, 12, 7, 3, 7]], desert: [104, [0, 0, 1, 0], [0, 1, 4, 5, 7, 5, 4, 1]], storm: [124, null, null], city: [136, [0, 0, 3, 5], [0, 12, 10, 7, 3, 7, 10, 12]], bridge: [66, null, null], forest: [112, [0, 5, 3, 0], [0, 3, 7, 10, 7, 3, 0, 3]], lake: [120, [0, 7, 5, 3], [12, 7, 10, 14, 12, 7, 5, 7]], volcano: [140, [0, 1, 0, 6], [0, 0, 1, 0, 6, 0, 3, 1]], port: [118, [0, 3, 5, 0], [0, 7, 5, 3, 0, 3, 5, 10]], title: [112, [0, 5, 3, 7], [0, 7, 12, 7, 14, 12, 7, 3]] }, song = SONG.title, step = 0, due = 0;
  function music(z) { song = z === '' ? null : SONG[{ canyon: 'desert', trail: 'forest', ice: 'lake' }[z] || z] || SONG.title; step = 0; due = 0; }
  function beat() {
    if (!song || !api.loud()) return; due -= 1; if (due > 0) return; due += 3600 / song[0] / 4; var s = step++ % 64, b = s >> 4, f = 55, hz = function (n) { return f * Math.pow(2, n / 12); };
    if (song === SONG.bridge) { if (s % 4 < 2) api.beep(70, 42, .16, .16, 'sine'); return; }
    if (s % 8 === 0) api.beep(130, 42, .12, .1, 'sine'); if (s % 8 === 4) api.hiss(.09, .06, 5000); if (s % 2 === 0) api.hiss(.025, .018, 9000); if (!song[1]) return;
    if (s % 2 === 0) { var n = hz(song[1][b]); api.beep(n, n, .13, .055, 'sawtooth'); } var q = song[2][(s >> 1) % 8]; if (s % 2 === 0 && (s & 12) !== 12) { q = hz(song[1][b] + q + 36); api.beep(q, q, .1, .02, 'square'); }
  }
  var wait = 0; ['bg', 'ground', 'road', 'sprites'].forEach(function (n) { var i = new Image(); wait++; i.onload = function () { IMG[n] = i; if (--wait) return; var bk = canvas(IMG.sprites.width, IMG.sprites.height), bq = bk.getContext('2d'); bq.drawImage(IMG.sprites, 0, 0); bq.globalCompositeOperation = 'source-in'; bq.fillStyle = '#080a16'; bq.fillRect(0, 0, bk.width, bk.height); IMG.black = bk; TEX = { g: {}, r: {} }; GRS.forEach(function (k, j) { TEX.g[k] = levels(IMG.ground, j, 512); }); RDS.forEach(function (k, j) { TEX.r[k] = levels(IMG.road, j, 256, 1); }); done(null); }; i.onerror = function () { done(1); }; i.src = api.art[n]; });
  return { w: W, h: H, view: view, tick: tick, press: press, live: function () { return mode === 'race'; }, reset: function () { api.engine(0); music('title'); }/*@@PRUEBA@@*/ };
};
