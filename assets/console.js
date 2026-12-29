/* Consola de juegos: pantalla, mando, botones, teclado, mandos de juego y sonido. Cada juego es un cartucho aparte (duel.js, ruta/ruta.js)
   que se baja hasta que alguien lo elige. Un cartucho da: w, h, view(ctx), tick(), press(tecla), live() y reset(). */
(function () {
  'use strict';
  var root = document.querySelector('.duel'); if (!root) return;
  var cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), lid = root.querySelector('.duel-lid'), disc = root.querySelector('.duel-pad'), hint = document.querySelector('[data-pad]'), carts = [].slice.call(document.querySelectorAll('[data-cart]'));
  var input = { l: 0, r: 0, u: 0, d: 0, p: 0, k: 0, s: 0 }, game = null, made = {}, which = '', turn = 0, held = false, started = false, seen = false, raf = 0, before = 0, bank = 0, touch = false, noise = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = document.createElement('canvas'), sg = small.getContext('2d'), mesh = null;
  var PADS = { duel: { p: [2], k: [0], s: [1, 3, 5, 7] }, ruta: { p: [0, 7], k: [2, 6], s: [1, 3, 5] } };

  /* ── Sonido: ondas simples y ruido. Empieza apagado ── */
  var ac = null, loud = false, hum = null, white = null;
  function audible() { return loud && ac && !held && seen; }
  function beep(f, to, len, vol, type) { if (!audible()) return; var o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type || 'square'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + len); g.gain.setValueAtTime(vol || .06, n); g.gain.exponentialRampToValueAtTime(.0001, n + len); o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + len); }
  function hiss(len, vol, f) { if (!audible()) return; if (!white) { white = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = white.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } var s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(), n = ac.currentTime; q.type = f > 4000 ? 'highpass' : 'lowpass'; q.frequency.value = f || 1800; g.gain.setValueAtTime(vol || .16, n); g.gain.exponentialRampToValueAtTime(.0001, n + len); s.buffer = white; s.loop = true; s.connect(q); q.connect(g); g.connect(ac.destination); s.start(n, Math.random()); s.stop(n + len); }
  function engine(rev, gas, extra) {               // motor continuo: sube con la velocidad y baja en cada cambio
    if (!ac) return; if (!hum) { var a = ac.createOscillator(), b = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); a.type = 'sawtooth'; b.type = 'square'; q.type = 'lowpass'; g.gain.value = 0; a.connect(q); b.connect(q); q.connect(g); g.connect(ac.destination); a.start(); b.start(); hum = { a: a, b: b, q: q, g: g }; }
    var on = rev > 0 && audible(), t = ac.currentTime, r = Math.min(1.2, rev || 0), gear = Math.min(4, r * 5 | 0), turns = .42 + (r * 5 - gear) * .5 + gear * .06, f = 46 + turns * 92 + (extra ? 26 : 0); hum.a.frequency.setTargetAtTime(f, t, .04); hum.b.frequency.setTargetAtTime(f * .502, t, .04); hum.q.frequency.setTargetAtTime(gas ? 900 + turns * 900 : 420, t, .06); hum.g.gain.setTargetAtTime(on ? (gas ? .034 : .018) : 0, t, .05);
  }
  function rumble(n) { if (navigator.getGamepads) [].forEach.call(navigator.getGamepads(), function (g) { var v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: 90 + n * 10, strongMagnitude: .5, weakMagnitude: .8 }).catch(function () {}); }); }
  var api = { input: input, beep: beep, hiss: hiss, engine: engine, rumble: rumble, loud: function () { return audible(); }, pause: function () { pause(!held); }, tune: function (a) { a.forEach(function (f, i) { setTimeout(beep, i * 110, f, f, .14, .05); }); }, art: null };

  /* ── Pantalla ── */
  function fit() { small.width = game.w; small.height = game.h; var z = 960 / game.w, m = document.createElement('canvas'), g; ctx.imageSmoothingEnabled = false; m.width = m.height = z; g = m.getContext('2d'); g.fillStyle = which === 'duel' ? 'rgba(235,240,240,.2)' : 'rgba(8,10,20,.13)'; g.fillRect(0, 0, z, 1); g.fillRect(0, 0, 1, z); mesh = which !== 'duel' && cv.clientWidth * (window.devicePixelRatio || 1) < 700 ? null : ctx.createPattern(m, 'repeat'); }
  function paint() {
    if (noise > 0 || !game) { noise--; for (var y = 0; y < 90; y++) { var v = Math.random() * 90 | 0; ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')'; ctx.fillRect(0, y * 6, 960, 6); } if (!game) { ctx.fillStyle = '#ffb31a'; ctx.font = '900 54px Doto, monospace'; ctx.textAlign = 'center'; ctx.fillText('LOADING', 480, 290); } return; }
    game.view(sg); ctx.drawImage(small, 0, 0, 960, 540); if (mesh) { ctx.fillStyle = mesh; ctx.fillRect(0, 0, 960, 540); }
  }
  function pause(v) { held = v; lid.hidden = !v; if (v) engine(0); else wake(); }
  function loop(now) { raf = requestAnimationFrame(loop); bank += Math.min(100, now - before); before = now; var n = 0; while (bank >= 1000 / 60 && n < 5) { if (game && noise <= 0) game.tick(); bank -= 1000 / 60; n++; } if (n) paint(); if (held || !seen) sleep(); }
  function sleep() { cancelAnimationFrame(raf); raf = 0; engine(0); }
  function wake() { if (!raf && seen && !held && !(still && !started)) { before = performance.now(); bank = 0; raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (!seen && game && game.live() && !held) pause(true); if (seen) { if (!which) insert(carts[0], true); wake(); } else sleep(); }, { threshold: .2 }).observe(cv);
  document.addEventListener('visibilitychange', function () { if (document.hidden && game && game.live()) pause(true); });

  /* ── Cartuchos ── */
  function insert(b, quiet) {
    var id = b.dataset.cart, mine = ++turn; if (id === which) return; if (game) game.reset(); clear(); which = id; game = null; held = false; lid.hidden = true; noise = still ? 0 : 16; carts.forEach(function (c) { c.classList.toggle('in', c === b); c.setAttribute('aria-pressed', c === b); });
    document.querySelectorAll('[data-for]').forEach(function (n) { n.hidden = n.dataset.for !== id; }); var names = JSON.parse(b.dataset.names); root.querySelectorAll('.duel-btns button').forEach(function (n) { n.lastChild.textContent = names[n.dataset.k]; }); if (!quiet) { beep(140, 60, .09, .12); hiss(.12, .12, 900); }
    var ready = function (bad) { if (mine !== turn) return; if (bad) { which = ''; hint.textContent = 'This game could not load. Check your connection and try again.'; return; } game = made[id]; fit(); paint(); wake(); };
    if (made[id] && made[id].ok) return ready();
    var make = function () { api.art = b.dataset.art ? JSON.parse(b.dataset.art) : null; var g = window.Cartuchos[id](Object.assign({}, api), function (bad) { g = g || made[id]; if (!bad) made[id].ok = true; else made[id] = null; ready(bad); }); made[id] = g; };
    if (window.Cartuchos && window.Cartuchos[id]) return make(); var s = document.createElement('script'); s.src = b.dataset.src; s.onload = make; s.onerror = function () { s.remove(); ready(1); }; document.head.appendChild(s); wake();
  }
  carts.forEach(function (b) { b.addEventListener('click', function () { started = true; insert(b); root.focus({ preventScroll: true }); }); });

  /* ── Botones ── */
  function down(k) { started = true; if (held && k !== 'go') { pause(false); return; } if (k in input) { if (input[k]) return; input[k] = 1; } if (game && noise <= 0) { if (k === 'go' && game.live()) pause(!held); else game.press(k); } wake(); if (navigator.vibrate && k !== 'go' && touch) navigator.vibrate(8); light(k, true); }
  function up(k) { if (k in input) input[k] = 0; light(k, false); }
  function light(k, v) { var b = root.querySelector('[data-k="' + k + '"]'); if (b) b.classList.toggle('in', v); if ('lrud'.indexOf(k) >= 0) { disc.style.setProperty('--tx', input.r - input.l); disc.style.setProperty('--ty', input.d - input.u); } }
  function clear() { Object.keys(input).forEach(up); }
  // El teclado solo se usa mientras la consola tiene el foco: fuera de ella, las flechas siguen moviendo la página
  var KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'p', KeyZ: 'p', KeyS: 'k', KeyX: 'k', KeyD: 's', KeyC: 's' };
  root.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; var btn = e.target.closest('button');
    if (e.code === 'Escape') { if (game && game.live()) pause(true); document.activeElement.blur(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && btn) return;
    var k = e.code === 'Enter' || e.code === 'Space' ? 'go' : KEY[e.code]; if (!k) return; e.preventDefault(); touch = false; if (!e.repeat) down(k);
  });
  root.addEventListener('keyup', function (e) { var k = KEY[e.code]; if (k) up(k); });
  root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) clear(); });
  addEventListener('blur', clear);
  root.querySelectorAll('[data-k]').forEach(function (b) {
    var k = b.dataset.k, by = 0;
    b.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); by = 1; touch = e.pointerType === 'touch'; root.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); down(k); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (by) { by = 0; up(k); } }); });
    b.addEventListener('click', function (e) { if (e.detail === 0) { down(k); setTimeout(up, 60, k); } });   // con teclado o lector de pantalla
  });
  cv.addEventListener('pointerdown', function () { root.focus({ preventScroll: true }); if (game && (!game.live() || held)) { down('go'); up('go'); } });
  lid.addEventListener('click', function () { root.focus({ preventScroll: true }); pause(false); });
  // Mando redondo: ocho direcciones según dónde esté el dedo
  function steer(e) {
    var r = disc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, far = Math.sqrt(x * x + y * y) > .22, a = Math.atan2(y, x), P = Math.PI, want = { l: far && Math.abs(a) > P * .64, r: far && Math.abs(a) < P * .36, u: far && a < -P * .16 && a > -P * .84, d: far && a > P * .16 && a < P * .84 };
    ['l', 'r', 'u', 'd'].forEach(function (k) { if (want[k] && !input[k]) down(k); else if (!want[k] && input[k]) up(k); });
  }
  var finger = null; disc.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); finger = e.pointerId; touch = e.pointerType === 'touch'; root.focus({ preventScroll: true }); disc.setPointerCapture(finger); steer(e); });
  disc.addEventListener('pointermove', function (e) { if (e.pointerId === finger) steer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { disc.addEventListener(n, function (e) { if (e.pointerId === finger) { finger = null; ['l', 'r', 'u', 'd'].forEach(up); } }); });
  root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var sw = root.querySelector('.duel-sound'); sw.addEventListener('click', function () { loud = !loud; if (loud) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); beep(420, 840, .14, .05); } else engine(0); sw.setAttribute('aria-pressed', loud); sw.classList.toggle('on', loud); });

  /* ── Mando de Xbox, PlayStation o genérico. El navegador lo muestra hasta que se presiona un botón, y solo juega si la consola está a la vista ── */
  var had = {}, polling = 0;
  function readPad() {
    var all = navigator.getGamepads ? [].slice.call(navigator.getGamepads()) : [], w = { l: 0, r: 0, u: 0, d: 0, p: 0, k: 0, s: 0, go: 0 }, any = false, map = PADS[which] || PADS.duel, live = game && game.live() && !held;
    all.forEach(function (g) {
      if (!g || !g.connected) return; any = true;
      var on = function (n) { var b = g.buttons[n]; return b ? b.pressed || b.value > .5 : false; }, x = g.axes[0] || 0, y = g.axes[1] || 0, hat = g.mapping === 'standard' ? 9 : g.axes[9], turn = hat === undefined || hat > 1.05 || hat === 0 ? -1 : Math.round((hat + 1) * 3.5);   // cruceta de mandos genéricos: 0 arriba, 2 derecha, 4 abajo, 6 izquierda
      if (x < -.45 || on(14) || turn >= 5) w.l = 1; if (x > .45 || on(15) || turn >= 1 && turn <= 3) w.r = 1; if (y < -.5 || on(12) || turn === 7 || turn === 0 || turn === 1) w.u = 1; if (y > .5 || on(13) || turn >= 3 && turn <= 5) w.d = 1;
      if (on(9)) w.go = 1; if (!live && on(0)) w.go = 1; else ['p', 'k', 's'].forEach(function (k) { if (map[k].some(on)) w[k] = 1; });
    });
    return any ? w : null;
  }
  function poll() {
    polling = 0; var w = readPad(); if (!w) { Object.keys(had).forEach(function (k) { if (had[k]) up(k); }); had = {}; return; }
    if (seen && !document.hidden) Object.keys(w).forEach(function (k) { if (w[k] && !had[k]) { touch = false; if (document.activeElement !== root) root.focus({ preventScroll: true }); down(k); } else if (!w[k] && had[k]) up(k); had[k] = w[k]; });
    polling = requestAnimationFrame(poll);
  }
  function plugged() { if (hint) hint.textContent = 'Controller connected.'; if (!polling) poll(); }
  addEventListener('gamepadconnected', plugged); if (readPad()) plugged();
  addEventListener('gamepaddisconnected', function () { if (hint && !readPad()) hint.textContent = 'Controller disconnected.'; if (game && game.live() && !held) pause(true); });
/*@@PRUEBA@@*/
})();
