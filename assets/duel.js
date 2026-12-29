/* Juego de peleas en 4 tonos. Todo se dibuja por código, pixel por pixel: no usa imágenes ni librerías.
   Peleadores y escenarios originales, sin nombres. 1) dibujo  2) peleadores  3) escenarios  4) pelea  5) consola */
(function () {
  'use strict';
  var root = document.querySelector('.duel');
  if (!root) return;
  var W = 240, H = 135, FLOOR = 116, WORLD = 320, X = 255;
  var TONES = [[222, 225, 224], [158, 164, 166], [82, 89, 93], [17, 20, 23]];
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + .5) / 16 - .5; });
  var sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;

  /* ══ 1. DIBUJO ══ */
  function layer(w, h) { var b = new Uint8Array(w * h); b.fill(X); return { w: w, h: h, b: b }; }
  var fb = layer(W, H), body = layer(132, 112), T = body, SUN = -1;
  function dot(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < T.w && y < T.h) T.b[y * T.w + x] = c; }
  function box(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) dot(x + i, y + j, c); }
  function line(x0, y0, x1, y1, c) { var n = max(abs(x1 - x0), abs(y1 - y0), 1), i; for (i = 0; i <= n; i++) dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); }
  function pick(ramp, dark, x, y) { dark += BAYER[(y & 3) * 4 + (x & 3)] * .3; return ramp[dark < .4 ? 0 : dark < .74 ? 1 : 2]; }
  /* Miembro redondo con volumen: la luz viene de arriba y de un lado; grow = contorno negro */
  function cap(x0, y0, r0, x1, y1, r1, ramp, grow, pat) {
    var m = max(r0, r1) + (grow || 0), ax = Math.floor(min(x0, x1) - m), bx = Math.ceil(max(x0, x1) + m), ay = Math.floor(min(y0, y1) - m), by = Math.ceil(max(y0, y1) + m);
    var ux = x1 - x0, uy = y1 - y0, L = ux * ux + uy * uy || 1e-6;
    for (var y = ay; y <= by; y++) for (var x = ax; x <= bx; x++) {
      var t = max(0, min(1, ((x - x0) * ux + (y - y0) * uy) / L)), dx = x - x0 - ux * t, dy = y - y0 - uy * t, r = r0 + (r1 - r0) * t + (grow || 0), d = dx * dx + dy * dy;
      if (d > r * r) continue;
      if (grow) { dot(x, y, 3); continue; }
      var dark = .46 + (dx * .42 * -SUN + dy * .62) / (r + .01), c = pat && pat(x, y, t, dx / r, dy / r);
      dot(x, y, c >= 0 && c !== null && c !== undefined && c !== false ? c : pick(ramp, dark, x, y));
    }
  }
  function limb(parts) { parts.forEach(function (p) { cap(p[0], p[1], p[2], p[3], p[4], p[5], 0, 1.1); }); parts.forEach(function (p) { cap(p[0], p[1], p[2], p[3], p[4], p[5], p[6], 0, p[7]); }); }
  function stamp(src, ox, oy, flip, white) {
    for (var y = 0; y < src.h; y++) for (var x = 0; x < src.w; x++) { var c = src.b[y * src.w + (flip ? src.w - 1 - x : x)]; if (c !== X) dot(ox + x, oy + y, white ? (c === 3 ? 3 : 0) : c); }
  }
  var GLYPH = { A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '7111e', K: 'hisih', L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u', T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v',
    0: 'ejlpe', 1: '4c44e', 2: 'u1egv', 3: 'u1e1u', 4: 'hhv11', 5: 'vgu1u', 6: 'fguhe', 7: 'v1244', 8: 'ehehe', 9: 'ehf1u', '!': '44404', '.': '00004', '-': '00e00', '?': 'eh604', '/': '1248g', ':': '04040', '>': '84248' };
  function text(s, x, y, c, k, edge) {
    s = String(s).toUpperCase(); k = k || 1;
    if (edge !== undefined) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if (a || b) text(s, x + a, y + b, edge, k); }
    for (var i = 0; i < s.length; i++) { var g = GLYPH[s[i]]; if (g) for (var r = 0; r < 5; r++) { var v = parseInt(g[r], 36); for (var q = 0; q < 5; q++) if (v >> (4 - q) & 1) box(x + (i * 6 + q) * k, y + r * k, k, k, c); } }
  }
  function mid(s, y, c, k, edge, cx) { text(s, Math.round((cx || W / 2) - (String(s).length * 6 - 1) * (k || 1) / 2), y, c, k, edge); }
  /* Dibuja con curvas en un lienzo normal y lo reduce a 4 tonos con trama */
  function etch(w, h, fn, soft) {
    var c = document.createElement('canvas'), g; c.width = w; c.height = h; g = c.getContext('2d', { willReadFrequently: true }); fn(g, w, h);
    var px = g.getImageData(0, 0, w, h).data, out = layer(w, h), i;
    for (i = 0; i < w * h; i++) if (px[i * 4 + 3] > 127) out.b[i] = max(0, min(3, Math.round((1 - px[i * 4] / 255) * 3 + BAYER[((i / w | 0) & 3) * 4 + (i % w & 3)] * (soft === undefined ? .9 : soft))));
    return out;
  }
  var G = ['#fff', '#aaa', '#555', '#000'];

  /* ══ 2. PELEADORES ══ */
  var SKIN = [0, 1, 2], LIGHT = [0, 0, 1], MIDT = [1, 1, 2], DARK = [2, 2, 3], INK = [2, 3, 3], TAN = [1, 1, 2];
  function plaid(x, y) { return (x % 5 === 0) !== (y % 5 === 0) ? 3 : (x % 5 === 0) ? 3 : null; }
  var CAST = [
    { from: 'PAGODA', speed: 1.28, power: 1, shot: 'WAVE', arm: [4.8, 4.1, 3.6], leg: [6.6, 6.8, 3.8], trunk: [9.4, 7.4], top: INK, sleeve: INK, fore: SKIN, thigh: LIGHT, shin: LIGHT, foot: INK, hand: SKIN, belt: 1 },
    { from: 'DESERT', speed: 1.02, power: 1.2, shot: 'THORN', arm: [6, 5.3, 4.4], leg: [7, 5.8, 4.6], trunk: [11.2, 8.4], top: TAN, sleeve: TAN, fore: TAN, thigh: INK, shin: LIGHT, foot: LIGHT, hand: LIGHT, belt: 0 },
    { from: 'NORTH', speed: 1.16, power: 1.08, shot: 'SNOW', arm: [4.6, 4.1, 3.5], leg: [6.2, 5.2, 4.4], trunk: [9.2, 7.4], top: MIDT, sleeve: MIDT, fore: MIDT, thigh: DARK, shin: DARK, foot: INK, hand: SKIN, belt: 3, pat: plaid },
    { from: 'WORKSHOP', speed: 1.08, power: 1.12, shot: 'SPARK', arm: [4, 5, 4.2], leg: [4.6, 6, 5], trunk: [10.4, 7.8], top: LIGHT, sleeve: DARK, fore: LIGHT, thigh: DARK, shin: LIGHT, foot: INK, hand: INK, belt: 2, robot: true }
  ];
  /* Posturas: hip/hand/foot en pixeles respecto al piso o al hombro, mirando a la derecha. Entre una y otra el cuerpo se mueve solo. */
  function P(hx, hy, lean, ax, ay, bx, by, fx, fy, gx, gy) { return [hx, hy, lean, ax, ay, bx, by, fx, fy, gx, gy]; }
  var POSE = {
    idle: P(0, 28, .12, 15, 0, 9, 4, 11, 0, -13, 0), crouch: P(-2, 15, .34, 12, 0, 8, 3, 10, 0, -9, 0), jump: P(0, 32, .1, 10, 5, -4, 7, 8, 12, -5, 9), block: P(-3, 26, -.14, 9, 8, 7, 4, 8, 0, -12, 0), cblock: P(-4, 14, .16, 9, 8, 7, 4, 9, 0, -10, 0),
    punch0: P(-3, 27, -.1, 3, -1, 9, 3, 9, 0, -11, 0), punch: P(5, 26, .34, 21, 1, 1, -3, 13, 0, -12, 0), cpunch0: P(-1, 14, .5, 4, -8, 8, 0, 9, 0, -9, 0), cpunch: P(3, 24, .1, 11, 19, -2, -6, 9, 0, -10, 0),
    kick0: P(-2, 30, -.12, 9, 3, -4, 1, 8, 16, -6, 0), kick: P(1, 30, -.42, 2, 7, -8, -4, 31, 39, -5, 0), sweep0: P(-4, 15, .3, 8, 0, 2, -8, 6, 2, -9, 0), sweep: P(-4, 13, -.2, 6, -6, -9, -10, 27, 1, -8, 0), jkick: P(2, 30, -.16, 8, 7, -7, 5, 21, 12, -3, 17),
    cast0: P(-3, 24, -.08, -2, -7, -4, -5, 9, 0, -12, 0), cast: P(4, 23, .36, 19, 1, 17, -3, 13, 0, -12, 0), hit: P(-6, 26, -.42, 6, 10, -2, 11, 6, 0, -11, 0), low: P(-5, 16, -.2, 6, 8, -2, 9, 7, 0, -10, 0),
    fall: P(-4, 17, -1.05, 4, 13, -8, 8, 15, 14, 9, 7), ko: P(-2, 5, -1.5, -7, -1, -9, 0, 21, 1, 19, 3), win: P(0, 30, -.04, 5, 20, -5, 19, 7, 0, -7, 0), win2: P(0, 29, .02, 8, -9, -7, -9, 8, 0, -8, 0)
  };
  function knee(ax, ay, bx, by, l1, l2, side) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy) || .01, m = l1 + l2 - .2;
    if (d > m) { bx = ax + dx * m / d; by = ay + dy * m / d; dx = bx - ax; dy = by - ay; d = m; }
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - a * a)) * side;
    return [ax + dx * a / d - dy * h / d, ay + dy * a / d + dx * h / d, bx, by];
  }
  function head(n, x, y, lean, mood, t) {        // mood: 0 normal, 1 ataca, 2 dolor
    var k = -lean * 5, R = Math.round; x = R(x); y = R(y);
    var eye = function (ex, ey) { if (mood === 2) { line(ex - 1, ey, ex + 1, ey, 3); } else { dot(ex, ey, 3); dot(ex, ey + 1, 3); line(ex - 2, ey - 2, ex + 1, ey - 1, 3); } };
    var mouth = function (mx, my) { if (mood) { box(mx - 1, my, 3, 2, 3); dot(mx, my, 0); } else line(mx - 1, my, mx + 1, my, 3); };
    if (n === 0) {                                // moño alto, sienes rapadas, cicatriz y barba corta
      limb([[x - 3, y - 6, 1.6, x - 7 + k, y - 11 + sin(t) * .6, 2.6, INK]]); cap(x, y, 6.6, x + .5, y + 1, 6.6, 0, 1.1); cap(x, y, 6.6, x + .5, y + 1, 6.6, SKIN); cap(x - 2.4, y - 3.4, 5, x + 1.4, y - 5, 3.4, INK); dot(x + 8, y + 1, 1); dot(x + 7, y + 2, 1);
      line(x - 9 + k, y - 10, x - 5 + k, y - 9, 0); dot(x - 5, y - 1, 2); dot(x - 3, y - 1, 2); dot(x - 4, y, 2); cap(x + 2, y + 6, 1.8, x + 5, y + 6, 1.4, [2, 2, 3]); eye(x + 4, y + 1); mouth(x + 4, y + 5); box(x - 3, y + 1, 2, 3, 2); dot(x + 2, y - 2, 0); dot(x + 1, y + 3, 2);
    } else if (n === 1) {                         // la máscara es una penca de nopal, con tunas arriba y espinas
      [[-6, -6], [-2, -9], [3, -9], [7, -6]].forEach(function (s) { limb([[x + s[0] * .8, y + s[1] * .8, 1.2, x + s[0], y + s[1] - 1, 1.6, LIGHT]]); }); cap(x, y - 1, 7.6, x, y + 1.6, 6.8, 0, 1.1); cap(x, y - 1, 7.6, x, y + 1.6, 6.8, MIDT);
      [[-3, -3], [-4, 4], [-6, 1], [0, -5], [3, -9], [-7, -8]].forEach(function (s) { dot(x + s[0], y + s[1], 0); dot(x + s[0], y + s[1] + 1, 3); });
      cap(x + 4, y, 2.6, x + 5, y, 2, [0, 0, 0]); eye(x + 5, y); cap(x + 3, y + 5, 2, x + 5, y + 5, 1.6, [0, 0, 1]); mouth(x + 4, y + 5);
    } else if (n === 2) {                         // gorro con borla y trenza larga
      limb([[x - 5, y + 2, 2.6, x - 10 + k, y + 8 + sin(t) * .8, 2.4, LIGHT], [x - 10 + k, y + 8 + sin(t) * .8, 2.4, x - 13 + k * 2, y + 16 + sin(t + .6) * 1.6, 1.8, LIGHT]]); line(x - 8, y + 5, x - 7, y + 7, 2); line(x - 11 + k, y + 9, x - 9 + k, y + 11, 2);
      cap(x, y, 6.4, x + .5, y + 1, 6.2, 0, 1.1); cap(x, y, 6.4, x + .5, y + 1, 6.2, SKIN); cap(x - 4, y - 1, 3, x - 5, y + 2, 2.4, LIGHT); cap(x - .5, y - 5, 6, x, y - 6, 4.6, 0, 1.1); cap(x - .5, y - 5, 6, x, y - 6, 4.6, DARK); box(x - 7, y - 4, 14, 3, 0); line(x - 7, y - 1, x + 6, y - 1, 3); for (var i = -6; i < 7; i += 3) dot(x + i, y - 3, 2);
      cap(x - 2, y - 12, 2.8, x - 2, y - 12, 2.8, 0, 1); cap(x - 2, y - 12, 2.8, x - 2, y - 12, 2.8, LIGHT); eye(x + 4, y + 2); mouth(x + 4, y + 5); dot(x + 7, y + 2, 1);
    } else {                                      // caja con antena, pantalla en la cara
      line(x - 2, y - 7, x - 4 + k, y - 13, 3); cap(x - 4 + k, y - 14, 1.6, x - 4 + k, y - 14, 1.6, 0, 1); dot(x - 4 + k, y - 14, sin(t * 3) > 0 ? 0 : 2);
      box(x - 8, y - 7, 16, 14, 3); box(x - 7, y - 6, 14, 12, 0); box(x - 7, y + 4, 14, 2, 1); box(x - 7, y - 6, 2, 12, 1); box(x - 3, y - 4, 10, 7, 3); box(x - 10, y - 2, 2, 5, 3); dot(x - 5, y + 4, 3); dot(x - 2, y + 4, 3);
      if (mood === 2) { line(x + 1, y - 2, x + 3, y, 0); line(x + 3, y - 2, x + 1, y, 0); } else { box(x + 1, y - 2, 2, mood ? 2 : 3, 0); box(x + 5, y - 2, 1, mood ? 2 : 3, 0); }
    }
  }
  /* Arma el cuerpo completo en la capa «body»; los pies quedan en (66, 104) */
  function draw(n, p, mood, t) {
    var c = CAST[n], ox = 66, fy = 104; T = body; body.b.fill(X);
    var hx = ox + p[0], hy = fy - p[1], L = 19, sx = hx + sin(p[2]) * L, sy = hy - cos(p[2]) * L, nx = sx + sin(p[2]) * 8 + 1.5, ny = sy - cos(p[2]) * 8.5 - 1, th = 15.5;
    var foot = function (x, y, dir) { return [x - 1, y - 2.4, 3.2, x + 5, y - 2, 2.5, c.foot]; };
    var leg = function (tx, ty, shade) {
      var k = knee(hx, hy, ox + tx, fy - ty - 3, th, th, -1), up = p[1] < 9, air = ty > 24;
      var f = air ? [k[2], k[3], 2.8, k[2] + 2, k[3] - 4, 2.2, c.foot] : up ? [k[2], k[3], 2.4, k[2] + 2, k[3] - 3, 2, c.foot] : foot(k[2], k[3] + 3);
      limb([[hx, hy, c.leg[0], k[0], k[1], c.leg[1] * .9, shade || c.thigh], [k[0], k[1], c.leg[1], k[2], k[3], c.leg[2], shade ? (c.shin === LIGHT ? MIDT : c.shin) : c.shin], f]);
      if (c.robot) { cap(k[0], k[1], 1.6, k[0], k[1], 1.6, [3, 3, 3]); }
      if (n === 1) line(k[2] - 4, k[3] - 4, k[2] + 4, k[3] - 4, 3);
    };
    var arm = function (tx, ty, back) {
      var ax = sx + (back ? 3 : -3), ay = sy + 3, k = knee(ax, ay, sx + tx + (back ? 3 : 0), sy + 3 - ty, 11.5, 11, 1), dim = function (r) { return back && r === LIGHT ? MIDT : r; };
      limb([[ax, ay, c.arm[0], k[0], k[1], c.arm[1], dim(c.sleeve), c.pat], [k[0], k[1], c.arm[1], k[2], k[3], c.arm[2] * .8, dim(c.fore), c.pat], [k[2], k[3], c.arm[2], k[2] + 1, k[3], c.arm[2] - .2, dim(c.hand)]]);
      if (n === 0) limb([[ax, ay, 5.2, ax + (k[0] - ax) * .8, ay + (k[1] - ay) * .8, 5.8, INK]]);
      if (c.robot) cap(k[0], k[1], 1.5, k[0], k[1], 1.5, [3, 3, 3]);
    };
    arm(p[5], p[6], true); leg(p[9], p[10], c.thigh === INK ? INK : DARK);
    limb([[hx, hy - 1, c.trunk[1], sx, sy + 3, c.trunk[0], c.top, c.pat]]);
    var R = Math.round;
    if (n === 0) { line(R(sx - 1), R(sy - 1), R(hx + 2), R(hy - 6), 0); line(R(sx + 5), R(sy - 1), R(hx + 1), R(hy - 6), 0); }
    if (n === 1) { line(R(sx + 1), R(sy + 4), R(sx + 6), R(sy + 4), 2); line(R(hx + 2), R(hy - 9), R(hx + 2), R(hy - 4), 2); }
    if (c.robot) { box(R(sx - 2), R(sy + 2), 7, 5, 3); dot(R(sx), R(sy + 4), 0); dot(R(sx + 2), R(sy + 3), 0); dot(R(sx + 3), R(sy + 5), 0); }
    if (p[1] > 9) { cap(hx - 6, hy - 3, 1.7, hx + 6, hy - 3, 1.7, [c.belt, c.belt, c.belt]); if (n === 1) box(R(hx + 1), R(hy - 6), 6, 6, 3), box(R(hx + 2), R(hy - 5), 4, 4, 0); }
    leg(p[7], p[8]); head(n, nx, ny, p[2], mood, t); arm(p[3], p[4]);
    T = fb;
  }
  /* Retratos de 52×46, dibujados con curvas */
  function portrait(n) {
    return etch(52, 46, function (g) {
      var sh = function (d, fill, lw) { var q = new Path2D(d); g.fillStyle = fill; g.fill(q); if (lw !== 0) { g.strokeStyle = '#000'; g.lineWidth = lw || 1.7; g.stroke(q); } }, st = function (d, lw, c) { g.strokeStyle = c || '#000'; g.lineWidth = lw || 1.4; g.stroke(new Path2D(d)); };
      var gr = function (x0, y0, x1, y1, a, b) { var l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
      g.lineCap = g.lineJoin = 'round'; g.fillStyle = gr(0, 0, 0, 46, '#c4c4c4', '#6a6a6a'); g.fillRect(0, 0, 52, 46);
      var skin = gr(16, 8, 38, 34, '#fff', '#a8a8a8');
      if (n === 0) {
        sh('M0 47 C3 37 13 35 20 34 L34 35 C43 37 49 41 51 47Z', gr(0, 34, 51, 47, '#444', '#111')); sh('M20 34 L27 47 H33 L34 35 L30 41Z', '#fff', 1.3); st('M20 34 L31 47 M34 35 L25 47', 2.2, '#000'); sh('M17 25 L18 35 L27 41 L32 36 L31 28Z', gr(17, 25, 31, 36, '#777', '#ccc'));
        sh('M12 9 C4 9 1 4 5 0 C9 -4 17 -2 19 5Z', '#1a1a1a'); st('M11 9 L18 3', 2.4, '#fff'); sh('M14 14 C14 6 22 3 29 4 C36 5 39 11 38 17 L41 23 L38 25 L38 30 C36 35 31 37 27 35 C19 32 14 25 14 14Z', skin);
        sh('M14 13 C14 4 22 1 29 2 C36 3 39 7 38 12 C32 7 24 8 18 11 L16 16Z', '#1a1a1a'); for (var z = 0; z < 5; z++) st('M' + (16 + z) + ' ' + (15 + z % 2 * 2) + 'v4', .8, '#777'); sh('M24 32 C28 29 34 29 38 28 L38 31 C36 36 31 38 27 35.500Z', '#4a4a4a', 1); st('M29.500 31.500 L36 31', 1.5);
        st('M25 18 L32 20.500 M36 20 L39 18', 2.4); g.fillStyle = '#000'; g.fillRect(29, 22, 3, 2); g.fillRect(36, 22, 2, 2); st('M34 21 L36.500 26 L33.500 27', 1.2); st('M28 12 L31 17 M28.500 24.500 L27 29', 1.3, '#666'); st('M19 20 C16 19 16 26 20 26', 1.2);
      } else if (n === 1) {
        sh('M-1 47 C2 34 12 33 18 32 L36 32 C45 34 51 38 53 47Z', gr(0, 32, 50, 47, '#ddd', '#777')); st('M14 39 C20 43 24 43 28 40 C32 43 37 42 41 39', 1.3);
        [[13, 9, -.5], [22, 4, -.15], [32, 4, .15], [40, 9, .5]].forEach(function (q) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); sh('M-3 5 C-5 0 -3 -4 0 -4 C3 -4 5 0 3 5Z', '#fff', 1.4); st('M-1.500 -4L-2 -6M1.500 -4L2 -6', 1); g.restore(); }); sh('M12 20 C11 12 18 9 27 9 C37 9 42 13 41 21 C41 30 37 37 28 38 C18 38 13 30 12 20Z', gr(12, 6, 42, 34, '#b8b8b8', '#4a4a4a'));
        [[17, 13], [22, 12], [29, 13], [16, 25], [18, 31], [23, 35], [33, 35], [37, 13], [27, 16], [39, 26]].forEach(function (q) { st('M' + (q[0] - 1.6) + ' ' + (q[1] - 1.6) + 'l3.200 3.200m0-3.200l-3.200 3.200', 1, '#fff'); });
        sh('M20 16 C24 14 28 16 29 20 C28 24 22 24 20 21Z', '#fff'); sh('M33 20 C34 16 38 15 40 17 C40 21 37 24 34 23Z', '#fff'); st('M20 16 L29 19.500 M33 19.500 L40 16', 2.2); g.fillStyle = '#000'; g.fillRect(25, 19, 3, 3); g.fillRect(35, 19, 3, 3);
        sh('M24 28 C28 26 35 26 37 28 C37 33 34 34 30 34 C26 34 24 32 24 28Z', '#eee'); sh('M26 29.500 H35 V32 H27Z', '#fff', 1.3); st('M29 29.500V32M32 29.500V32', .9);
      } else if (n === 2) {
        sh('M2 47 C5 37 13 35 19 34 L35 34 C43 36 48 40 50 47Z', '#999'); for (var i = 6; i < 50; i += 7) st('M' + i + ' 36V47', 1.4); st('M3 42H50', 1.4); sh('M18 26 L18 35 L26 40 L33 35 L32 28Z', gr(17, 26, 32, 36, '#888', '#ddd'));
        sh('M15 18 C8 22 9 28 12 30 C6 33 7 40 11 41 C7 43 8 47 10 49 L19 48 C20 43 18 41 16 40 C20 37 20 32 17 30 C20 26 20 22 19 18Z', '#fff'); st('M11 30C14 31 16 29 18 28M10 41C13 41 16 39 18 37', 1.3);
        sh('M16 15 C16 8 22 6 29 7 C36 8 39 13 38 19 L40 23.500 L38 25.500 L37 30 C35 35 31 36 27 34 C20 31 16 25 16 15Z', skin); sh('M16 15 C15 20 17 25 20 27 L22 17Z', '#fff', 1.2);
        sh('M14 13 C13 4 20 0 28 0 C36 1 40 5 40 12Z', gr(14, 0, 40, 12, '#666', '#222')); sh('M12 11 C20 8 33 8 41 11 L41 17 C32 14 21 14 13 17Z', '#fff'); for (i = 16; i < 41; i += 4) st('M' + i + ' 10.500V14.500', 1, '#777'); sh('M22 0 A5 5 0 1 0 32 0Z', '#fff');
        st('M25 20 L32 21.500 M36 21 L39 19.500', 1.8); g.fillStyle = '#000'; g.fillRect(28, 22, 3, 3); g.fillRect(36, 22, 2, 3); st('M27 22.500H31', 1.2); st('M34 23 L36 27 L33.500 28', 1.1); st('M30 31.500 C32 32 34 31.500 35.500 30.500', 1.5); g.fillStyle = '#999'; g.fillRect(24, 27, 1, 1); g.fillRect(26, 28, 1, 1); g.fillRect(27, 26, 1, 1);
      } else {
        sh('M3 47 V39 L13 34 H40 L50 39 V47Z', gr(3, 34, 50, 47, '#eee', '#888')); sh('M21 29 H33 V36 H21Z', '#333'); st('M22 32H32', 1, '#aaa'); st('M17 5 L11 -1', 2); sh('M7 -3 h6 v6 h-6Z', '#fff');
        sh('M9 15 H13 V25 H9Z', '#555'); sh('M42 15 H46 V25 H42Z', '#555'); sh('M12 8 C12 5 14 4 17 4 H38 C41 4 43 5 43 8 V28 C43 30 41 31 38 31 H17 C14 31 12 30 12 28Z', gr(12, 4, 43, 31, '#fff', '#999')); sh('M17 9 H40 V24 H17Z', '#111');
        g.fillStyle = '#fff'; g.fillRect(22, 14, 4, 5); g.fillRect(32, 14, 4, 5); st('M20 11.500L27 13.500M38 11.500L31 13.500', 1.6, '#fff'); st('M24 21.500h2l1.500-1.500 1.500 2.500 1.500-1h4', 1, '#fff'); [17, 21, 25].forEach(function (q) { g.fillStyle = '#000'; g.fillRect(q, 27, 2, 2); }); g.fillStyle = '#555'; g.fillRect(31, 27, 9, 2); st('M20 40H33M36 40l3 3', 1.4); g.fillStyle = '#000'; g.fillRect(42, 40, 3, 3);
      }
    }, .75);
  }
  /* ══ 3. ESCENARIOS ══ cada uno: fondo lejano (se mueve menos) y suelo cercano. Tonos claros, para que resalten los peleadores */
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var PLACES = [
    { name: 'PAGODA', far: function (g, w, h) {
      var l = g.createLinearGradient(0, 0, 0, 100); l.addColorStop(0, '#a2a2a2'); l.addColorStop(.75, '#fff'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(196, 40, 21, 0, 7); g.fill();
      g.fillStyle = '#c6c6c6'; g.beginPath(); g.moveTo(0, 92); g.lineTo(52, 50); g.lineTo(76, 66); g.lineTo(118, 34); g.lineTo(176, 82); g.lineTo(224, 58); g.lineTo(280, 92); g.fill();
      g.fillStyle = '#8c8c8c'; for (var i = 0; i < 4; i++) { var y = 46 + i * 14, q = 13 + i * 3; g.fillRect(150 - q + 4, y, q * 2 - 8, 14); g.beginPath(); g.moveTo(150 - q - 7, y + 3); g.quadraticCurveTo(150 - q + 4, y, 150 - q + 5, y - 5); g.lineTo(150 + q - 5, y - 5); g.quadraticCurveTo(150 + q - 4, y, 150 + q + 7, y + 3); g.fill(); } g.fillRect(149, 30, 2, 12);
    }, near: function (g, w) { floor(g, w, '#b4b4b4', 1); g.fillStyle = '#6e6e6e'; g.fillRect(0, 82, w, 2); g.fillRect(0, 90, w, 2); for (var i = 6; i < w; i += 26) g.fillRect(i, 78, 4, 24); [40, 262].forEach(function (x) { g.fillStyle = '#4a4a4a'; g.fillRect(x - 2, 72, 5, 30); g.fillRect(x - 8, 58, 17, 14); g.beginPath(); g.moveTo(x - 13, 59); g.lineTo(x, 48); g.lineTo(x + 14, 59); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 4, 61, 9, 8); }); } },
    { name: 'DESERT', far: function (g, w, h) {
      var l = g.createLinearGradient(0, 0, 0, 96); l.addColorStop(0, '#c4c4c4'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(70, 34, 15, 0, 7); g.fill();
      g.fillStyle = '#b8b8b8'; g.fillRect(140, 48, 52, 50); g.fillRect(132, 62, 68, 40); g.fillRect(16, 66, 46, 30); g.fillStyle = '#969696'; g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(60, 70, 120, 88); g.quadraticCurveTo(190, 72, 280, 92); g.lineTo(280, 110); g.lineTo(0, 110); g.fill();
    }, near: function (g, w) { floor(g, w, '#c2c2c2', 2); [[34, 1], [284, 1.15], [226, .62]].forEach(function (q) { cactus(g, q[0], 101, q[1]); }); } },
    { name: 'NORTH', far: function (g, w, h) {
      var l = g.createLinearGradient(0, 0, 0, 92); l.addColorStop(0, '#808080'); l.addColorStop(1, '#f4f4f4'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.strokeStyle = '#dcdcdc'; g.lineWidth = 7; g.beginPath(); g.moveTo(-5, 34); g.bezierCurveTo(60, 4, 110, 52, 180, 22); g.bezierCurveTo(215, 8, 240, 26, 290, 14); g.stroke();
      g.fillStyle = '#d2d2d2'; g.beginPath(); g.moveTo(0, 92); g.lineTo(44, 44); g.lineTo(88, 82); g.lineTo(136, 38); g.lineTo(196, 86); g.lineTo(238, 56); g.lineTo(280, 90); g.fill(); g.fillStyle = '#fff'; [[44, 44], [136, 38], [238, 56]].forEach(function (q) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - 13, q[1] + 14); g.lineTo(q[0] - 3, q[1] + 10); g.lineTo(q[0] + 4, q[1] + 15); g.lineTo(q[0] + 14, q[1] + 13); g.fill(); });
    }, near: function (g, w) { var r = rnd(9); floor(g, w, '#f2f2f2', 0); for (var i = 0; i < 17; i++) { var x = i * 20 + r() * 9, s = .7 + r() * .6; g.fillStyle = i % 3 ? '#868686' : '#6a6a6a'; for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, 100 - (46 - k * 11) * s); g.lineTo(x - (6 + k * 4) * s, 100 - (22 - k * 10) * s); g.lineTo(x + (6 + k * 4) * s, 100 - (22 - k * 10) * s); g.fill(); } } } },
    { name: 'WORKSHOP', far: function (g, w, h) {
      g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#969696'; g.lineWidth = 1; for (var i = 10; i < w; i += 22) { g.beginPath(); g.moveTo(i, 24); g.lineTo(i, 56 + i % 9); g.lineTo(i + 13, 68 + i % 9); g.lineTo(i + 13, 100); g.stroke(); g.fillStyle = '#969696'; g.fillRect(i - 2, 21, 5, 5); }
      g.fillStyle = '#e6e6e6'; g.fillRect(84, 30, 74, 40); g.fillStyle = '#707070'; g.fillRect(87, 33, 68, 34); g.strokeStyle = '#fff'; g.beginPath(); for (i = 0; i < 64; i++) g.lineTo(89 + i, 50 + sin(i * .42) * 10 * sin(i * .05)); g.stroke();
    }, near: function (g, w) { floor(g, w, '#aeaeae', 3); g.fillStyle = '#8a8a8a'; g.fillRect(0, 82, w, 5); g.fillStyle = '#5c5c5c'; for (var i = 8; i < w; i += 78) g.fillRect(i, 87, 5, 15); [[24, 26], [240, 34], [292, 20]].forEach(function (q) { g.fillStyle = '#6c6c6c'; g.fillRect(q[0], 82 - q[1] * .6, q[1], q[1] * .6); g.fillStyle = '#d6d6d6'; g.fillRect(q[0] + 3, 85 - q[1] * .6, q[1] - 6, q[1] * .6 - 7); }); } }
  ];
  function floor(g, w, tone, kind) {
    g.fillStyle = tone; g.fillRect(0, 101, w, 40); g.fillStyle = '#4a4a4a'; g.fillRect(0, 101, w, 1); g.fillStyle = kind === 0 ? '#c4c4c4' : '#8e8e8e'; var r = rnd(5), i;
    if (kind === 1 || kind === 3) { for (i = -300; i < w + 300; i += 26) { g.beginPath(); g.moveTo(w / 2 + (i - w / 2) * .8, 102); g.lineTo(w / 2 + (i - w / 2) * 1.35, 136); g.strokeStyle = '#8e8e8e'; g.lineWidth = 1; g.stroke(); } g.fillRect(0, 109, w, 1); g.fillRect(0, 121, w, 1); }
    else for (i = 0; i < 60; i++) g.fillRect(r() * w, 104 + r() * 28, 3 + r() * 8, 1);
  }
  function cactus(g, x, y, s) { var pad = function (dx, dy, rx, ry, a, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, a, 0, 7); g.fill(); g.strokeStyle = '#4a4a4a'; g.lineWidth = 1; g.stroke(); }; pad(0, -12, 9, 13, 0, '#7c7c7c'); pad(-11, -29, 7, 11, -.5, '#929292'); pad(9, -31, 7, 11, .4, '#7c7c7c'); pad(18, -46, 5, 8, .5, '#929292'); pad(-15, -45, 5, 7, -.1, '#7c7c7c'); }
  PLACES.forEach(function (p) { p.farL = etch(280, H, p.far); p.nearL = etch(WORLD, H, p.near, .8); });
  var FACES = CAST.map(function (c, i) { return portrait(i); });
  function place(n, cam) {
    var a = PLACES[n].farL, b = PLACES[n].nearL, o = cam * .5 | 0; cam |= 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var c = b.b[y * WORLD + x + cam]; fb.b[y * W + x] = c === X ? a.b[y * 280 + x + o] : c; }
  }

  /* ══ 4. PELEA ══ 60 pasos por segundo */
  // inicio, activo, regreso, alcance, altura del golpe, daño, empuje
  var HIT = { punch: [4, 4, 9, 31, 48, 6, 2], kick: [7, 5, 14, 40, 46, 9, 2.8], sweep: [7, 5, 17, 36, 4, 8, 2.4], cpunch: [5, 6, 19, 22, 58, 9, 2.4], jkick: [3, 40, 0, 30, 24, 9, 2.6], cast: [14, 4, 20, 0, 0, 0, 0] };
  function fighter(n, x, dir) { return { n: n, c: CAST[n], x: x, y: 0, vx: 0, vy: 0, dir: dir, hp: 100, bar: 100, st: 'idle', t: 0, act: '', done: 0, wins: 0, pose: POSE.idle.slice(), pad: {}, log: [], think: 0, plan: {}, walk: 0 }; }
  var mode = 'title', clock = 0, me = 0, foe = 1, A, B, shots = [], bits = [], cam = 40, shake = 0, stop = 0, phase = '', pt = 0, round = 1, time = 60, rung = 0, order = [], where = 0, slow = 0, cur = 0, note = '';
  var input = { l: 0, r: 0, u: 0, d: 0, p: 0, k: 0, s: 0 };

  /* Sonido: ondas cuadradas y ruido, como los aparatos de antes. Empieza apagado. */
  var ac = null, loud = false;
  function beep(f, to, len, vol, type) { if (!loud || !ac) return; var o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type || 'square'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(max(20, to), n + len); g.gain.setValueAtTime(vol || .06, n); g.gain.exponentialRampToValueAtTime(.0001, n + len); o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + len); }
  function hiss(len, vol, f) { if (!loud || !ac) return; var b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0), i, s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); for (i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); q.type = 'lowpass'; q.frequency.value = f || 1800; g.gain.value = vol || .16; s.buffer = b; s.connect(q); q.connect(g); g.connect(ac.destination); s.start(); }
  var SND = { swing: function () { hiss(.07, .05, 3200); }, hit: function () { hiss(.13, .22, 1500); beep(190, 60, .12, .07); }, block: function () { hiss(.06, .12, 700); beep(120, 90, .06, .05); }, jump: function () { beep(180, 420, .1, .035); }, cast: function () { beep(300, 900, .2, .05); hiss(.18, .06, 4000); }, move: function () { beep(520, 520, .04, .035); }, ok: function () { beep(420, 840, .14, .05); }, bell: function () { beep(880, 870, .35, .05, 'triangle'); }, ko: function () { hiss(.5, .3, 900); beep(420, 40, .7, .08); }, win: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, f, .14, .05); }, i * 110); }); } };

  function free(f) { return f.st === 'idle' && f.y === 0; }
  function begin(f, act) { f.st = 'act'; f.act = act; f.t = 0; f.done = 0; if (act === 'cast') SND.cast(); else SND.swing(); }
  function spark(x, y, big) { for (var i = 0; i < (big ? 9 : 5); i++) bits.push({ x: x, y: y, vx: (Math.random() - .5) * 4, vy: (Math.random() - .7) * 3.4, t: 14 + Math.random() * 10 }); bits.push({ x: x, y: y, boom: big ? 9 : 6, t: 7 }); }
  function hurt(f, by, dmg, push, low, air, sx, sy) {
    var back = f.dir > 0 ? f.pad.l : f.pad.r, guard = f.y === 0 && (f.st === 'idle' || f.st === 'guard') && back && (low ? f.pad.d : true) && !(air && f.pad.d && by.act === 'jkick'), way = by.x < f.x ? 1 : -1;
    if (guard) { f.st = 'guard'; f.t = 0; f.low = f.pad.d; f.vx = way * push * .8; f.hp = max(1, f.hp - (by.act === 'cast' ? 2 : 0)); SND.block(); stop = 4; bits.push({ x: sx, y: sy, boom: 4, t: 5 }); return; }
    f.hp = max(0, f.hp - dmg); f.vx = way * push; f.t = 0; stop = 7; shake = dmg > 8 ? 5 : 3; spark(sx, sy, dmg > 8); SND.hit(); if (f === A) rumble(dmg);
    if (f.hp <= 0) { f.st = 'fall'; f.vy = 3.4; f.vx = way * 2.2; f.y = max(f.y, 1); slow = 50; SND.ko(); }
    else if (f.y > 0 || low) { f.st = 'fall'; f.vy = low ? 2 : 2.8; f.y = max(f.y, 1); }
    else { f.st = 'hit'; f.len = 13 + dmg * .8; }
  }
  function rumble(dmg) { if (navigator.getGamepads) [].forEach.call(navigator.getGamepads(), function (g) { var v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: 90 + dmg * 10, strongMagnitude: .5, weakMagnitude: .8 }).catch(function () {}); }); }
  function act(f, o) {
    var p = f.pad, fwd = f.dir > 0 ? p.r : p.l, back = f.dir > 0 ? p.l : p.r, live = phase === 'fight';
    f.t++; f.bar += (f.hp - f.bar) * .06;
    // cuarto de vuelta (abajo, adelante) + golpe también lanza el poder
    f.log.push(p.d ? 2 : fwd ? 6 : 5); if (f.log.length > 20) f.log.shift();
    var quarter = function () { var i = f.log.lastIndexOf(2); return i >= 0 && i < f.log.length - 1 + (fwd ? 1 : 0) && f.log.indexOf(6, i) > 0; };
    if (free(f)) f.dir = o.x > f.x ? 1 : -1;
    if (live && free(f)) {
      var mine = shots.some(function (s) { return s.by === f; });
      if ((p.s || (p.p && quarter())) && !mine) begin(f, 'cast');
      else if (p.p) begin(f, p.d ? 'cpunch' : 'punch'); else if (p.k) begin(f, p.d ? 'sweep' : 'kick');
      else if (p.u) { f.vy = 4.75; f.y = .1; f.vx = (fwd ? 1.75 : back ? -1.55 : 0) * f.dir * f.c.speed; f.st = 'jump'; f.t = 0; SND.jump(); }
      else if (p.d) f.vx = 0; else f.vx = (fwd ? 1.22 : back ? -.92 : 0) * f.dir * f.c.speed;
      if (free(f)) f.walk += f.vx * f.dir * .16;
    }
    p.p = p.k = p.s = 0;
    if (f.st === 'jump') { if (f.wantKick && f.t > 2) { f.st = 'act'; f.act = 'jkick'; f.t = 0; f.done = 0; SND.swing(); } }
    f.wantKick = 0;
    if (f.st === 'act') {
      var h = HIT[f.act], on = f.t > h[0] && f.t <= h[0] + h[1];
      if (f.y === 0) f.vx *= .8; if (f.act === 'punch' && f.t === h[0]) f.vx = f.dir * 1.6;
      if (f.act === 'cast' && f.t === h[0]) shots.push({ by: f, x: f.x + f.dir * 22, y: 46, dir: f.dir, t: 0, n: f.n });
      if (on && !f.done && h[3] && o.st !== 'fall' && o.st !== 'down') {
        var gap = (o.x - f.x) * f.dir, hy = h[4] + f.y, tall = o.y === 0 && (o.pad.d || o.st === 'guard' && o.low || o.act === 'sweep' && o.st === 'act') ? 44 : 66;
        if (gap > -6 && gap < h[3] + 9 && hy > o.y - 6 && hy < o.y + tall) { f.done = 1; hurt(o, f, h[5] * f.c.power, h[6], f.act === 'sweep', f.act === 'jkick', (f.x + f.dir * min(gap, h[3]) + o.x) / 2, FLOOR - hy); if (f.y === 0) f.vx = -f.dir * 1.1; }
      }
      if (f.t > h[0] + h[1] + h[2] && f.y === 0) f.st = 'idle';
    }
    if (f.st === 'hit') { f.vx *= .86; if (f.t > f.len) f.st = 'idle'; }
    if (f.st === 'guard') { f.vx *= .84; if (f.t > 13) f.st = 'idle'; }
    if (f.st === 'down') { f.vx *= .8; if (f.hp > 0 && f.t > 34) f.st = 'idle'; }
    if (f.y > 0) { f.y += f.vy; f.vy -= .27; if (f.y <= 0) { f.y = 0; if (f.st === 'fall') { f.st = 'down'; f.t = 0; hiss(.12, .14, 500); bits.push({ x: f.x - 10, y: FLOOR, puff: 1, t: 12 }, { x: f.x + 10, y: FLOOR, puff: 1, t: 12 }); } else { f.st = 'idle'; f.vx = 0; } } }
    f.x += f.vx;
    var gapx = abs(o.x - f.x); if (gapx < 31 && abs(o.y - f.y) < 44 && f.st !== 'down' && o.st !== 'down') { var s = (31 - gapx) / 2 * (f.x < o.x ? -1 : 1); f.x += s; o.x -= s; }
    f.x = max(cam + 14, min(cam + W - 14, max(14, min(WORLD - 14, f.x))));
  }
  function brain(f, o) {                          // el rival: mira la distancia y decide cada tanto; sube con cada pelea
    var p = f.pad, d = abs(o.x - f.x), wit = .34 + rung * .2, r = Math.random, fw = f.dir > 0 ? 'r' : 'l', bk = f.dir > 0 ? 'l' : 'r', q = f.plan;
    var danger = o.st === 'act' && o.t < 12 && d < 62 || shots.some(function (s) { return s.by !== f && abs(s.x - f.x) < 48; });
    if (danger && !q.seen) { q.seen = 1; if (r() < wit) { if (shots.length && r() < .4) q.go = 'u' + fw, f.think = 12; else q.go = bk + (o.act === 'sweep' ? 'd' : ''), f.think = 20; } } else if (!danger) q.seen = 0;
    if (--f.think <= 0) {
      f.think = 10 + r() * (34 - rung * 7) | 0; var v = r();
      if (d > 120) q.go = v < .24 ? 's' : v < .82 ? fw : v < .92 ? 'u' + fw : ''; else if (d > 52) q.go = v < .5 ? fw : v < .62 ? 'u' + fw + 'k' : v < .74 ? 's' : v < .88 ? bk : ''; else q.go = v < .24 + rung * .05 ? 'p' : v < .5 + rung * .05 ? 'k' : v < .64 ? 'dk' : v < .72 ? 'dp' : v < .9 ? bk : '';
    }
    'lrud'.split('').forEach(function (k) { p[k] = q.go && q.go.indexOf(k) >= 0 ? 1 : 0; });
    if (free(f)) { p.p = q.go && q.go.indexOf('p') >= 0 ? 1 : 0; p.k = q.go && q.go.indexOf('k') >= 0 && q.go[0] !== 'u' ? 1 : 0; p.s = q.go === 's' ? 1 : 0; if (p.p || p.k || p.s) { q.go = ''; f.think = 8 + r() * (26 - rung * 6); } }
    if (f.st === 'jump' && q.go && q.go[0] === 'u' && q.go.indexOf('k') > 0 && d < 60 && f.vy < 1) f.wantKick = 1;
  }
  function pose(f) {                              // elige postura y deja que el cuerpo llegue a ella en saltos de 2 cuadros
    var q = POSE.idle, fast = .34, a = f.act, h = HIT[a], k = 0;
    if (phase === 'over' && f.hp > 0 && f.st === 'idle' && f.won) { q = pt % 40 < 20 ? POSE.win : POSE.win2; fast = .25; }
    else if (f.st === 'act') { q = a === 'jkick' ? POSE.jkick : f.t <= h[0] ? POSE[a + '0'] : f.t <= h[0] + h[1] + 3 ? POSE[a] : a === 'sweep' || a === 'cpunch' && f.t > 18 ? POSE.crouch : POSE.idle; fast = f.t <= h[0] + h[1] + 3 ? .72 : .3; }
    else if (f.st === 'hit') { q = POSE.hit; fast = .6; } else if (f.st === 'fall') { q = POSE.fall; fast = .4; } else if (f.st === 'down') { q = POSE.ko; fast = .5; } else if (f.st === 'guard') { q = f.low ? POSE.cblock : POSE.block; fast = .6; }
    else if (f.st === 'jump') q = POSE.jump; else if (f.pad.d && phase === 'fight') { q = POSE.crouch; fast = .5; }
    else if (abs(f.vx) > .2) { q = POSE.idle.slice(); k = f.walk * 2; q[7] = 1 + cos(k) * 12; q[8] = max(0, -sin(k)) * 5; q[9] = 1 - cos(k) * 12; q[10] = max(0, sin(k)) * 5; q[1] = 28 + abs(sin(k)); fast = .6; }
    else { q = POSE.idle.slice(); k = sin(clock * .11 + f.x) * 1.1; q[1] -= k; q[4] += k; q[6] += k; }
    if (clock % 2 === 0) for (var i = 0; i < 11; i++) f.pose[i] += (q[i] - f.pose[i]) * (1 - Math.pow(1 - fast, 2));
  }
  function show(f, cx) {
    var mood = f.st === 'hit' || f.st === 'fall' || f.st === 'down' ? 2 : f.st === 'act' ? 1 : 0, x = Math.round(f.x - cx); SUN = -f.dir; draw(f.n, f.pose, mood, clock * .12);
    var w = f.st === 'down' ? 30 : 17 - min(9, f.y * .16); for (var i = -w; i <= w; i++) for (var j = -2; j <= 2; j++) if (i * i / (w * w) + j * j / 7 < 1 && ((x + i + j) & 1)) dot(x + i, FLOOR + j, 3);
    stamp(body, x - 66, FLOOR - 104 - Math.round(f.y), f.dir < 0, stop > 3 && (f.st === 'hit' || f.st === 'fall'));
  }
  function shotArt(s, cx) {
    var x = Math.round(s.x - cx), y = FLOOR - s.y, d = s.dir, k = sin(s.t * .5); SUN = -1;
    if (s.n === 0) { cap(x, y - 7, 1.4, x + d * 6, y, 3, 0, 1); cap(x + d * 6, y, 3, x, y + 7, 1.4, 0, 1); cap(x, y - 7, 1.2, x + d * 6, y, 3, [0, 0, 0]); cap(x + d * 6, y, 3, x, y + 7, 1.2, [0, 0, 1]); for (var i = 1; i < 4; i++) line(x - d * i * 5, y - 4 + i * 2, x - d * (i * 5 + 4), y - 4 + i * 2, 0); }
    else if (s.n === 1) { cap(x, y, 5.6, x, y, 5.6, 0, 1); cap(x, y, 5.6, x, y, 5.6, MIDT); for (i = 0; i < 8; i++) { var a = i * PI / 4 + s.t * .25; line(x + cos(a) * 6, y + sin(a) * 6, x + cos(a) * 9, y + sin(a) * 9, 3); } dot(x - 2, y - 2, 0); dot(x + 2, y + 1, 0); }
    else if (s.n === 2) { cap(x, y, 6, x, y, 6, 0, 1); cap(x, y, 6, x, y, 6, LIGHT); for (i = 1; i < 5; i++) dot(x - d * (6 + i * 4), y + sin(s.t + i * 2) * 4, 0), dot(x - d * (6 + i * 4), y + 1 + sin(s.t + i * 2) * 4, 3); }
    else { cap(x, y, 4.4, x, y, 4.4, 0, 1.4); cap(x, y, 4.4, x, y, 4.4, [0, 0, 0]); for (i = 0; i < 5; i++) { a = i * 1.26 + (s.t >> 1) * 1.7; var mx = x + cos(a) * 7, my = y + sin(a) * 7; line(x + cos(a) * 4, y + sin(a) * 4, mx, my, 3); line(mx, my, mx + cos(a + .9) * 4, my + sin(a + .9) * 4, 3); } }
  }
  function startFight() { where = CAST.indexOf(CAST[order[rung]]); A = fighter(me, 105, 1); B = fighter(order[rung], 215, -1); round = 1; startRound(); mode = 'fight'; }
  function startRound() { [A, B].forEach(function (f, i) { var w = f.wins, n = f.n; Object.assign(f, fighter(n, i ? 215 : 105, i ? -1 : 1)); f.wins = w; }); shots = []; bits = []; time = 60; phase = 'intro'; pt = 0; cam = 40; slow = 0; }
  function finish(w) { phase = 'over'; pt = 0; if (w) { w.wins++; w.won = 1; } note = !w ? 'DRAW' : (w === A ? B : A).hp <= 0 ? (w.hp >= 100 ? 'PERFECT' : 'K.O.') : 'TIME'; }
  function fight() {
    pt++;
    if (phase === 'intro' && pt === 62) SND.bell(); if (phase === 'intro' && pt > 95) { phase = 'fight'; pt = 0; }
    if (stop > 0) { stop--; shake = max(0, shake - 1); return; }
    if (slow > 0 && slow-- && clock % 3) return;
    if (phase === 'fight' && !B.dummy) brain(B, A);
    act(A, B); act(B, A); pose(A); pose(B); shake = max(0, shake - 1);
    shots = shots.filter(function (s) {
      s.t++; s.x += s.dir * 2.5; var o = s.by === A ? B : A, hit = shots.find(function (z) { return z !== s && z.by !== s.by && abs(z.x - s.x) < 11 && !z.gone; });
      if (s.gone) return false; if (hit) { hit.gone = 1; spark(s.x, FLOOR - s.y, 1); SND.block(); return false; }
      if (abs(o.x - s.x) < 13 && s.y > o.y - 4 && s.y < o.y + (o.pad.d && o.y === 0 ? 43 : 64) && o.st !== 'down' && o.st !== 'fall' && phase === 'fight') { var by = { x: s.x - s.dir, act: 'cast' }; hurt(o, by, 11 * s.by.c.power, 2.6, 0, 0, s.x, FLOOR - s.y); return false; }
      return s.x > cam - 12 && s.x < cam + W + 12;
    });
    bits = bits.filter(function (b) { if (b.vx !== undefined) { b.x += b.vx; b.y += b.vy; b.vy += .22; } return --b.t > 0; });
    var c = max(0, min(WORLD - W, (A.x + B.x) / 2 - W / 2)); cam += (c - cam) * .12;
    if (phase === 'fight') { if (pt % 60 === 0) time--; if (A.hp <= 0 || B.hp <= 0) finish(A.hp <= 0 && B.hp <= 0 ? null : A.hp > 0 ? A : B); else if (time <= 0) finish(A.hp === B.hp ? null : A.hp > B.hp ? A : B); }
    if (phase === 'over') {
      if (pt === 80 && A.won) SND.win();
      if (pt > 190) { if (A.wins > 1) { rung++; if (rung >= order.length) { mode = 'end'; clock = 0; } else { mode = 'versus'; clock = 0; } } else if (B.wins > 1) { mode = 'again'; clock = 0; cur = 0; } else { round++; startRound(); } }
    }
  }
  function hud() {
    [[A, 0], [B, 1]].forEach(function (q) { var f = q[0], r = q[1], x = r ? 131 : 8, w = 101; box(x - 1, 7, w + 2, 9, 3); box(x, 8, w, 7, 1); var a = Math.round(w * f.bar / 100), b = Math.round(w * f.hp / 100); box(r ? x : x + w - a, 8, a, 7, 2); box(r ? x : x + w - b, 8, b, 7, 0); if (b > 2) box(r ? x : x + w - b, 13, b, 2, 1);
      text(r ? 'CPU' : 'YOU', r ? 215 : 8, 19, 3, 1, 0); for (var i = 0; i < 2; i++) { var u = r ? 134 + i * 8 : 101 - i * 8; box(u, 19, 5, 5, 3); if (f.wins <= i) box(u + 1, 20, 3, 3, 0); } });
    box(111, 5, 18, 13, 3); mid(time < 10 ? '0' + time : time, 9, 0, 1, undefined, 120.5);
  }
  function fightView() {
    var sx = shake ? (clock % 2 ? 1 : -1) * min(3, shake) : 0, cx = max(0, min(WORLD - W, Math.round(cam) + sx)); T = fb; place(where, cx);
    var first = A.st === 'act' ? B : A, last = first === A ? B : A; show(first, cx); show(last, cx); shots.forEach(function (s) { shotArt(s, cx); });
    bits.forEach(function (b) { var x = b.x - cx, y = b.y; if (b.boom) { for (var i = 0; i < 8; i++) { var a = i * PI / 4 + .3, r = b.boom * (1.5 - b.t / 14); line(x + cos(a) * r * .5, y + sin(a) * r * .5, x + cos(a) * r * 1.7, y + sin(a) * r * 1.7, 3); } cap(x, y, b.boom * b.t / 9, x, y, b.boom * b.t / 9, [0, 0, 0]); } else if (b.puff) { cap(x, y - 2, 4 - b.t / 5, x, y - 2, 4 - b.t / 5, LIGHT); } else { box(x, y, 2, 2, 3); dot(x, y, 0); } });
    hud();
    if (phase === 'intro') { if (pt < 60) mid('ROUND ' + round, 31, 0, 3, 3); else mid('FIGHT!', 29, 0, 4, 3); }
    if (phase === 'over') { if (pt < 76) mid(note, 29, 0, 4, 3); else if (A.won || B.won) mid(A.won ? 'YOU WIN' : 'YOU LOSE', 31, 0, 3, 3); }
  }
  function frame(x, y, n, on, flip) { box(x - 2, y - 2, 56, 50, 3); box(x - 1, y - 1, 54, 48, on ? 0 : 1); stamp(FACES[n], x, y, flip); }
  function bands(y) { box(0, y, W, 3, 3); box(0, y + 5, W, 1, 3); }
  function paper(c) { for (var i = 0; i < fb.b.length; i++) { var x = i % W, y = i / W | 0; fb.b[i] = c + (BAYER[(y & 3) * 4 + (x & 3)] + .5 < (y / H) * .55 ? 1 : 0); } }
  var idle = [fighter(0, 0, 1), fighter(3, 0, -1)];
  function view() {
    T = fb; SUN = -1; var i;
    if (mode === 'title') {
      place((clock / 420 | 0) % 4, 40 + sin(clock * .006) * 34); idle.forEach(function (f, k) { f.n = ((clock / 420 | 0) + (k ? 2 : 0)) % 4; phase = ''; pose(f); f.x = k ? 186 : 54; show(f, 0); });
      mid('READY?', 11, 0, 5, 3); if (clock % 60 < 38) mid('PRESS START', 58, 3, 1, 0); mid('4 FIGHTERS  4 PLACES', 123, 3, 1, 0);
    } else if (mode === 'pick') {
      paper(0); bands(17); mid('CHOOSE YOUR FIGHTER', 6, 3, 1); for (i = 0; i < 4; i++) { var x = 7 + i * 58; frame(x, 32, i, i === cur); if (i === cur && clock % 24 < 17) { box(x - 4, 28, 60, 2, 3); box(x - 4, 80, 60, 2, 3); box(x - 4, 28, 2, 54, 3); box(x + 54, 28, 2, 54, 3); } if (i === cur) mid('YOU', 87, 3, 1, undefined, x + 26); }
      box(7, 98, 226, 30, 3); text(CAST[cur].from, 13, 104, 0); text('POWER', 13, 117, 1); bar(49, 117, CAST[cur].power - .9); text('SPEED', 125, 117, 1); bar(161, 117, CAST[cur].speed - .92); text('SPECIAL ' + CAST[cur].shot, 125, 104, 0);
    } else if (mode === 'versus') {
      paper(1); bands(17); mid('MATCH ' + (rung + 1) + '/3', 6, 3, 1); frame(26, 36, me, true); frame(162, 36, order[rung], true, true); mid('VS', 50, 0, 4, 3); mid('YOU', 90, 3, 1, 0, 52); mid('CPU', 90, 3, 1, 0, 188); mid(PLACES[order[rung]].name, 112, 0, 2, 3);
    } else if (mode === 'fight') fightView();
    else if (mode === 'again') { paper(1); bands(17); frame(94, 28, me, false); mid('YOU LOSE', 84, 0, 2, 3); mid((cur === 0 ? '> ' : '  ') + 'TRY AGAIN', 104, 3); mid((cur === 1 ? '> ' : '  ') + 'NEW FIGHTER', 116, 3); }
    else if (mode === 'end') { place(me, 40); A.pad = {}; A.x = 120; A.y = 0; A.dir = 1; phase = 'over'; pt = clock; A.won = 1; A.st = 'idle'; pose(A); show(A, 0); mid('CHAMPION', 14, 0, 4, 3); mid('THREE WINS OUT OF THREE', 40, 3, 1, 0); if (clock > 90 && clock % 60 < 38) mid('THANKS FOR PLAYING', 124, 3, 1, 0); }
  }
  function bar(x, y, v) { for (var i = 0; i < 8; i++) box(x + i * 7, y, 5, 5, i < 2 + v * 17 ? 0 : 2); }

  /* ══ 5. CONSOLA ══ */
  var cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), Z = 4, small = document.createElement('canvas'), sg, img, mesh, i;
  small.width = W; small.height = H; sg = small.getContext('2d'); img = sg.createImageData(W, H); cv.width = W * Z; cv.height = H * Z; ctx.imageSmoothingEnabled = false;
  var PAL = new Uint32Array(TONES.map(function (t) { return (255 << 24) | (t[2] << 16) | (t[1] << 8) | t[0]; })), out = new Uint32Array(img.data.buffer);
  mesh = document.createElement('canvas'); mesh.width = mesh.height = Z; (function (g) { g.fillStyle = 'rgba(235,240,240,.2)'; g.fillRect(0, 0, Z, 1); g.fillRect(0, 0, 1, Z); })(mesh.getContext('2d')); mesh = ctx.createPattern(mesh, 'repeat');
  function paint() { view(); for (var i = 0; i < out.length; i++) out[i] = PAL[fb.b[i]]; sg.putImageData(img, 0, 0); ctx.drawImage(small, 0, 0, W * Z, H * Z); ctx.fillStyle = mesh; ctx.fillRect(0, 0, W * Z, H * Z); }

  function press(k) {                             // toques: menús y golpes
    if (mode === 'title') { if (k === 'go' || k === 'p') { mode = 'pick'; cur = me; clock = 0; SND.ok(); } return; }
    if (mode === 'pick') { if (k === 'l' || k === 'r') { cur = (cur + (k === 'r' ? 1 : 3)) % 4; SND.move(); } if (k === 'go' || k === 'p') { me = cur; rung = 0; order = [0, 1, 2, 3].filter(function (n) { return n !== me; }).sort(function () { return Math.random() - .5; }); mode = 'versus'; clock = 0; SND.ok(); } return; }
    if (mode === 'versus') { if (clock > 20 && (k === 'go' || k === 'p')) startFight(); return; }
    if (mode === 'again') { if (k === 'u' || k === 'd') { cur = 1 - cur; SND.move(); } if (clock > 25 && (k === 'go' || k === 'p')) { SND.ok(); if (cur) { mode = 'pick'; cur = me; } else startFight(); clock = 0; } return; }
    if (mode === 'end') { if (clock > 60 && (k === 'go' || k === 'p')) { mode = 'title'; clock = 0; } return; }
    if (k === 'go') { pause(!held); return; }
    if (k === 'p' || k === 'k' || k === 's') { A.pad[k] = 1; buffer = { k: k, t: 7 }; }
  }
  var buffer = null, held = false, started = false, seen = false, raf = 0, before = 0, bank = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches, lid = root.querySelector('.duel-lid');
  function pause(v) { held = v; lid.hidden = !v; if (!v) wake(); }
  function tick() {
    clock++; if (mode === 'versus' && clock > 150) startFight();
    if (mode !== 'fight') return;
    ['l', 'r', 'u', 'd'].forEach(function (k) { A.pad[k] = input[k]; });
    if (buffer) { if (A.st === 'jump' && buffer.k !== 's') { A.wantKick = 1; buffer = null; } else if (free(A) && phase === 'fight') { A.pad[buffer.k] = 1; buffer = null; } else if (--buffer.t < 0) buffer = null; }
    fight();
  }
  function loop(now) { raf = requestAnimationFrame(loop); bank += min(100, now - before); before = now; var n = 0; while (bank >= 1000 / 60 && n < 5) { tick(); bank -= 1000 / 60; n++; } if (n) paint(); if (held || !seen) sleep(); }
  function sleep() { cancelAnimationFrame(raf); raf = 0; }
  function wake() { if (!raf && seen && !held && !(still && !started)) { before = performance.now(); bank = 0; raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (!seen && mode === 'fight' && !held) pause(true); if (seen) wake(); else sleep(); }, { threshold: .2 }).observe(cv);
  document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'fight') pause(true); });
  paint();

  function down(k) { started = true; if (held && k !== 'go') { pause(false); return; } if (k in input) { if (input[k]) return; input[k] = 1; } press(k); wake(); if (navigator.vibrate && k !== 'go' && touch) navigator.vibrate(8); light(k, true); }
  function up(k) { if (k in input) input[k] = 0; light(k, false); }
  function light(k, v) { var b = root.querySelector('[data-k="' + k + '"]'); if (b) b.classList.toggle('in', v); if ('lrud'.indexOf(k) >= 0) tilt(); }
  var disc = root.querySelector('.duel-pad'), touch = false;
  function tilt() { disc.style.setProperty('--tx', (input.r - input.l) * 1); disc.style.setProperty('--ty', (input.d - input.u) * 1); }
  // El teclado solo se usa mientras la consola tiene el foco: fuera de ella, las flechas siguen moviendo la página
  var KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'p', KeyZ: 'p', KeyS: 'k', KeyX: 'k', KeyD: 's', KeyC: 's' };
  root.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; var btn = e.target.closest('button');
    if (e.code === 'Escape') { if (mode === 'fight') pause(true); document.activeElement.blur(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && btn) return;
    var k = e.code === 'Enter' || e.code === 'Space' ? 'go' : KEY[e.code]; if (!k) return; e.preventDefault(); touch = false; if (!e.repeat) down(k);
  });
  root.addEventListener('keyup', function (e) { var k = KEY[e.code]; if (k) up(k); });
  function clear() { Object.keys(input).forEach(up); }
  root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) clear(); });
  addEventListener('blur', clear);
  root.querySelectorAll('[data-k]').forEach(function (b) {
    var k = b.dataset.k, by = 0;
    b.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); by = 1; touch = e.pointerType === 'touch'; root.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); down(k); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (by) { by = 0; up(k); } }); });
    b.addEventListener('click', function (e) { if (e.detail === 0) { down(k); setTimeout(up, 60, k); } });   // con teclado o lector de pantalla
  });
  cv.addEventListener('pointerdown', function () { root.focus({ preventScroll: true }); if (mode !== 'fight' || held) down('go'), up('go'); });
  lid.addEventListener('click', function () { root.focus({ preventScroll: true }); pause(false); });
  // Mando redondo: ocho direcciones según dónde esté el dedo
  function steer(e) {
    var r = disc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, far = Math.sqrt(x * x + y * y) > .22, a = Math.atan2(y, x), want = { l: far && abs(a) > PI * .64, r: far && abs(a) < PI * .36, u: far && a < -PI * .16 && a > -PI * .84, d: far && a > PI * .16 && a < PI * .84 };
    ['l', 'r', 'u', 'd'].forEach(function (k) { if (want[k] && !input[k]) down(k); else if (!want[k] && input[k]) up(k); });
  }
  var finger = null; disc.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); finger = e.pointerId; touch = e.pointerType === 'touch'; root.focus({ preventScroll: true }); disc.setPointerCapture(finger); steer(e); });
  disc.addEventListener('pointermove', function (e) { if (e.pointerId === finger) steer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { disc.addEventListener(n, function (e) { if (e.pointerId === finger) { finger = null; ['l', 'r', 'u', 'd'].forEach(up); } }); });
  root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var sw = root.querySelector('.duel-sound'); sw.addEventListener('click', function () { loud = !loud; if (loud) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); SND.ok(); } sw.setAttribute('aria-pressed', loud); sw.classList.toggle('on', loud); });
  /* Mando de Xbox, PlayStation o genérico. El navegador lo muestra hasta que se presiona un botón, y solo maneja el juego si la consola está a la vista. */
  var had = {}, polling = 0, hint = document.querySelector('[data-pad]');
  function readPad() {
    var all = navigator.getGamepads ? [].slice.call(navigator.getGamepads()) : [], w = { l: 0, r: 0, u: 0, d: 0, p: 0, k: 0, s: 0, go: 0 }, any = false;
    all.forEach(function (g) {
      if (!g || !g.connected) return; any = true;
      var on = function (n) { var b = g.buttons[n]; return b ? b.pressed || b.value > .5 : false; }, x = g.axes[0] || 0, y = g.axes[1] || 0, hat = g.mapping === 'standard' ? 9 : g.axes[9], turn = hat === undefined || hat > 1.05 || hat === 0 ? -1 : Math.round((hat + 1) * 3.5);   // cruceta de mandos genéricos: 0 arriba, 2 derecha, 4 abajo, 6 izquierda
      if (x < -.45 || on(14) || turn >= 5) w.l = 1; if (x > .45 || on(15) || turn >= 1 && turn <= 3) w.r = 1; if (y < -.5 || on(12) || turn === 7 || turn === 0 || turn === 1) w.u = 1; if (y > .5 || on(13) || turn >= 3 && turn <= 5) w.d = 1;
      if (on(2)) w.p = 1; if (on(1) || on(3) || on(5) || on(7)) w.s = 1; if (on(9)) w.go = 1;
      if (on(0)) { if (mode === 'fight' && !held) w.k = 1; else w.go = 1; }
    });
    return any ? w : null;
  }
  function poll() {
    polling = 0; var w = readPad(); if (!w) { Object.keys(had).forEach(function (k) { if (had[k]) up(k); }); had = {}; return; }
    if (seen && !document.hidden) Object.keys(w).forEach(function (k) {
      if (w[k] && !had[k]) { touch = false; if (document.activeElement !== root) root.focus({ preventScroll: true }); down(k); } else if (!w[k] && had[k]) up(k);
      had[k] = w[k];
    });
    polling = requestAnimationFrame(poll);
  }
  function plugged() { if (hint) hint.textContent = 'Controller connected.'; if (!polling) poll(); }
  addEventListener('gamepadconnected', plugged); if (readPad()) plugged();
  addEventListener('gamepaddisconnected', function () { if (hint && !readPad()) hint.textContent = 'Controller disconnected.'; if (mode === 'fight' && !held) pause(true); });
/*@@PRUEBA@@*/
})();
