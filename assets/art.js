/* Arte de la portada: parallax de las formas (GSAP + ScrollTrigger) y polvo que se ordena en figuras. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Parallax: cada forma tiene su profundidad; sigue al mouse y sube distinto al bajar la página ── */
  if (!still && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    var movers = [];
    gsap.utils.toArray('.forms').forEach(function (box) {
      gsap.utils.toArray('i', box).forEach(function (el) {
        gsap.fromTo(el, { y: box.closest('.contact') ? -el.dataset.rise * .6 : 0 }, {
          y: Number(el.dataset.rise), ease: 'none',
          scrollTrigger: { trigger: box.parentNode, start: box.closest('.contact') ? 'top bottom' : 'top top', end: box.closest('.contact') ? 'bottom bottom' : '+=900', scrub: .8 }
        });
        movers.push({ d: Number(el.dataset.depth), x: gsap.quickTo(el, 'xPercent', { duration: 1.1, ease: 'power3.out' }) });
      });
    });
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', function (ev) {
        var k = ev.clientX / innerWidth - .5;
        movers.forEach(function (m) { m.x(-k * m.d); });
      }, { passive: true });
    }
    gsap.utils.toArray('.work-img img').forEach(function (img) {
      gsap.fromTo(img, { scale: 1.1, yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ── Polvo ── */
  var cv = document.querySelector('.dust'), topics = [].slice.call(document.querySelectorAll('.topic'));
  if (!cv || !topics.length) return;
  var ctx = cv.getContext('2d'), N = innerWidth < 760 ? 1100 : 2000, size = 0, dpr = 1;
  // Trazos dibujados en una cuadrícula de 24: escudo, código, chip y pulso
  var art = {
    1: ['M12 2.5l8 3v6c0 5-3.4 8.400-8 10-4.600-1.600-8-5-8-10v-6z', 'M8.600 12l2.500 2.500 4.500-5'],
    2: ['M7.500 6l-6 6 6 6', 'M16.500 6l6 6-6 6', 'M14 3.500l-4 17'],
    3: ['M6 6h12v12H6z', 'M10 10h4v4h-4z', 'M9 6V2M15 6V2M9 22v-4M15 22v-4M6 9H2M6 15H2M22 9h-4M22 15h-4'],
    4: ['M1 12.500h5l2.500-7 4 14 3-9.500 1.500 2.500H23']
  };
  function sample(paths) {
    var S = 240, c = document.createElement('canvas'), g; c.width = c.height = S; g = c.getContext('2d', { willReadFrequently: true });
    g.scale(S / 24, S / 24); g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round';
    paths.forEach(function (p) { g.stroke(new Path2D(p)); });
    var px = g.getImageData(0, 0, S, S).data, on = [], out = [], i;
    for (i = 3; i < px.length; i += 4) if (px[i] > 120) on.push((i - 3) / 4);
    for (i = 0; i < N; i++) {
      var q = on[Math.random() * on.length | 0];
      out.push([(q % S + Math.random()) / S - .5, ((q / S | 0) + Math.random()) / S - .5, (Math.random() - .5) * .16]);
    }
    return out;
  }
  var shapes = topics.map(function (t) { return sample(art[t.dataset.shape] || art[2]); });
  var dots = [], i;
  for (i = 0; i < N; i++) {
    // 1 de cada 6 granos queda suelto flotando: da aire y profundidad
    var free = i % 6 === 0;
    dots.push({ x: (Math.random() - .5) * 1.3, y: (Math.random() - .5) * 1.3, z: (Math.random() - .5) * 1.2, vx: 0, vy: 0, vz: 0, free: free,
      fx: (Math.random() - .5) * 1.25, fy: (Math.random() - .5) * 1.15, fz: (Math.random() - .5) * 1.3,
      s: .7 + Math.pow(Math.random(), 3) * 1.7, k: .012 + Math.random() * .02, p: Math.random() * 6.28, lit: Math.random() < .07 });
  }
  // Granos ya desenfocados en 5 niveles: lejos del foco se ven borrosos, como en una foto
  var signal = getComputedStyle(document.documentElement).getPropertyValue('--signal').trim() || '#FFB31A';
  function sprites(color) {
    return [0, 1, 2, 3, 4].map(function (b) {
      var c = document.createElement('canvas'), g; c.width = c.height = 64; g = c.getContext('2d');
      var r = g.createRadialGradient(32, 32, 0, 32, 32, 32), solid = .82 - b * .19;
      r.addColorStop(0, color); r.addColorStop(Math.max(solid, .04), color); r.addColorStop(1, 'transparent');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
    });
  }
  var ink = sprites('#14171A'), amber = sprites(signal);

  var now = 0, mouse = { x: 9, y: 9, tx: 0, ty: 0 }, ry = 0, rx = 0, t = 0;
  function resize() {
    var r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = r.width * dpr; cv.height = r.height * dpr; size = Math.min(cv.width, cv.height);
  }
  function pick(n) { now = n; topics.forEach(function (el, i) { el.classList.toggle('on', i === n); }); }
  function step(jump) {
    t += .016;
    ry += (mouse.tx * .7 + Math.sin(t * .35) * .22 - ry) * .05; rx += (mouse.ty * .4 - rx) * .05;
    var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), goal = shapes[now];
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (var i = 0; i < N; i++) {
      var d = dots[i], g = goal[i];
      var gx = d.free ? d.fx + Math.sin(t * .3 + d.p) * .05 : g[0] * .82, gy = d.free ? d.fy + Math.cos(t * .25 + d.p) * .05 : g[1] * .82, gz = d.free ? d.fz : g[2];
      if (jump) { d.x = gx; d.y = gy; d.z = gz; }
      else {
        d.vx = (d.vx + (gx - d.x) * d.k) * .88; d.vy = (d.vy + (gy - d.y) * d.k) * .88; d.vz = (d.vz + (gz - d.z) * d.k) * .88;
        d.x += d.vx; d.y += d.vy; d.z += d.vz;
      }
      var x = d.x * cy + d.z * sy, z = d.z * cy - d.x * sy, y = d.y * cx - z * sx; z = z * cx + d.y * sx;
      var w = 1.7 / (1.7 + z), X = x * w, Y = y * w, dx = X - mouse.x, dy = Y - mouse.y, q = dx * dx + dy * dy;
      if (q < .022 && !jump) { var f = (.022 - q) * .32 / (Math.sqrt(q) + .02); d.vx += dx * f; d.vy += dy * f; } // el dedo aparta el polvo
      var blur = Math.min(4, Math.abs(z) * 8 | 0), rad = d.s * size / 260 * w * (1 + blur * .75);
      ctx.globalAlpha = Math.max(.14, .92 - blur * .2);
      ctx.drawImage((d.lit ? amber : ink)[blur], cv.width / 2 + X * size - rad, cv.height / 2 + Y * size - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
  }
  resize(); pick(0);
  if (still) {
    var redraw = function () { resize(); step(true); }; redraw(); addEventListener('resize', redraw);
    topics.forEach(function (el, n) { el.addEventListener('pointerenter', function () { pick(n); step(true); }); });
    return;
  }
  addEventListener('resize', resize);
  var raf = 0, auto = 0, touched = 0;
  function loop() { step(false); raf = requestAnimationFrame(loop); }
  new IntersectionObserver(function (en) {
    var on = en[en.length - 1].isIntersecting; cancelAnimationFrame(raf); clearInterval(auto);
    if (!on) return;
    raf = requestAnimationFrame(loop);
    auto = setInterval(function () { if (Date.now() - touched > 9000) pick((now + 1) % topics.length); }, 5000);
  }).observe(document.getElementById('focus'));
  topics.forEach(function (el, n) {
    var hit = function () { touched = Date.now(); pick(n); };
    el.addEventListener('pointerenter', hit); el.addEventListener('click', hit);
  });
  cv.addEventListener('pointermove', function (ev) {
    var r = cv.getBoundingClientRect(), m = Math.min(r.width, r.height);
    mouse.x = (ev.clientX - r.left - r.width / 2) / m; mouse.y = (ev.clientY - r.top - r.height / 2) / m;
    mouse.tx = mouse.x; mouse.ty = mouse.y;
  }, { passive: true });
  ['pointerleave', 'pointercancel'].forEach(function (k) { cv.addEventListener(k, function () { mouse.x = mouse.y = 9; mouse.tx = mouse.ty = 0; }); });
})();
