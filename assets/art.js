/* Arte del sitio: corrientes de polvo detrás del vidrio y polvo que se ordena en figuras. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!still && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // El texto se enciende palabra por palabra al bajar
    gsap.utils.toArray('.say p').forEach(function (p) {
      p.innerHTML = p.textContent.trim().split(/\s+/).map(function (w) { var s = document.createElement('span'); s.textContent = w; return s.outerHTML; }).join(' ');
      gsap.fromTo(p.children, { opacity: .16 }, { opacity: 1, ease: 'none', stagger: .12, scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 48%', scrub: .5 } });
    });
    // Los títulos se encienden: los puntos de la letra crecen (la tipografía Doto lo trae en su grosor)
    gsap.utils.toArray('h2, .contact .mail').forEach(function (h) {
      if (h.closest('.body, .posts, .demo')) return;
      gsap.fromTo(h, { fontWeight: 100 }, { fontWeight: 900, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    addEventListener('load', function () { ScrollTrigger.refresh(); });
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

/* ── Apertura: columnas de píxeles que se apagan hacia abajo ── */
  var root = document.documentElement;
  if (root.classList.contains('opening')) (function () {
    var c = document.createElement('canvas'), x = c.getContext('2d'), cell = innerWidth < 760 ? 22 : 30;
    c.className = 'pixels'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    var cols = [], n = Math.ceil(c.width / cell), rows = Math.ceil(c.height / cell), k, start = null, LONG = 1050;
    for (k = 0; k < n; k++) cols.push({ late: Math.random() * .45, amber: Math.random() < .2 });
    function paint(p) {
      x.clearRect(0, 0, c.width, c.height);
      for (k = 0; k < n; k++) {
        var q = Math.max(0, Math.min(1, (p - cols[k].late) / .55)), edge = q * q * (rows + 5);
        for (var r = Math.max(0, Math.floor(edge) - 5); r < rows; r++) {
          var near = r - edge;                                   // cerca del borde, los píxeles se encogen
          var s = near >= 0 ? cell + 1 : Math.max(0, (near + 5) / 5) * cell * .8;
          if (s < 1) continue;
          x.fillStyle = near < 0 && cols[k].amber ? signal : '#0C0E10';
          x.fillRect(k * cell + (cell - s) / 2, r * cell + (cell - s) / 2, s, s);
        }
      }
    }
    paint(0); root.classList.remove('opening');
    requestAnimationFrame(function go(ts) {
      if (start === null) start = ts;
      var p = (ts - start) / LONG; paint(p);
      if (p < 1) requestAnimationFrame(go); else c.remove();
    });
  })();

  /* ── Fotos que se revelan con puntos, como la pantalla: de matriz a foto ── */
  function develop(img, box) {
    if (still || !img.complete || !img.naturalWidth) return;
    var W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    var old = box.querySelector('.matrix'); if (old) old.remove();
    var c = document.createElement('canvas'), x = c.getContext('2d'), tiny = document.createElement('canvas'), y = tiny.getContext('2d');
    var cell = 12, cw = Math.ceil(W / cell), ch = Math.ceil(H / cell);
    c.className = 'matrix'; c.width = cw * cell; c.height = ch * cell; c.style.width = c.width + 'px'; c.style.height = c.height + 'px';
    tiny.width = cw; tiny.height = ch;
    // mismo encuadre que object-fit: cover
    var iw = img.naturalWidth, ih = img.naturalHeight, z = Math.max(W / iw, H / ih), sw = W / z, sh = H / z;
    y.imageSmoothingQuality = 'high'; y.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cw, ch);
    box.appendChild(c);
    var start = null;
    requestAnimationFrame(function go(ts) {
      if (!c.isConnected) return;
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / 1100);
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); x.beginPath();
      for (var r = 0; r < ch; r++) for (var q = 0; q < cw; q++) {
        var lag = (q / cw + r / ch) * .22, s = Math.max(.12, Math.min(1, (p - lag) / .45)) * cell;
        x.rect(q * cell + (cell - s) / 2, r * cell + (cell - s) / 2, s, s);
      }
      x.fill(); x.globalCompositeOperation = 'source-in'; x.imageSmoothingEnabled = false; x.drawImage(tiny, 0, 0, c.width, c.height);
      if (p < 1) requestAnimationFrame(go);
      else { c.style.opacity = 0; setTimeout(function () { c.remove(); }, 420); }
    });
  }
  window.develop = develop;
  if (!still && 'IntersectionObserver' in window) {
    var once = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        once.unobserve(e.target);
        var img = e.target.querySelector('img'), run = function () { develop(img, e.target); };
        img.complete ? run() : img.addEventListener('load', run, { once: true });
      });
    }, { threshold: .35 });
    document.querySelectorAll('.work-img > span').forEach(function (b) { once.observe(b); });
  }

  /* ── Pie: el nombre se ilumina donde pasa el mouse ── */
  var mark = document.querySelector('.wordmark');
  if (mark) mark.addEventListener('pointermove', function (ev) {
    var r = mark.getBoundingClientRect();
    mark.style.setProperty('--x', ev.clientX - r.left + 'px'); mark.style.setProperty('--y', ev.clientY - r.top + 'px');
  });

  /* ── Corriente de polvo: una cinta que ondula, pasa detrás del vidrio y se aparta del mouse ── */
  document.querySelectorAll('.drift').forEach(function (cv) {
    var g = cv.getContext('2d'), dark = false, box = cv.parentNode, W = 0, H = 0, dpr = 1;
    var base = sprites(dark ? '#F1F3F2' : '#14171A'), amber = sprites(signal), white = sprites(dark ? '#8B949B' : '#FFFFFF');
    var small = innerWidth < 760, n = small ? 800 : dark ? 1200 : 2100, dots = [], i;
    function bell() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; } // más granos al centro de la cinta
    for (i = 0; i < n; i++) {
      var c = Math.random();
      dots.push({ u: Math.random(), v: bell(), w: bell(), s: .55 + Math.pow(Math.random(), 4) * 2.6, q: .6 + Math.random() * .8, ox: 0, oy: 0,
        set: c < .16 ? amber : c < .34 ? white : base });
    }
    var edge = small && cv.dataset.typing === undefined ? .68 : small ? .3 : cv.dataset.typing === undefined ? .56 : .47;
    var t = Math.random() * 20, mx = -999, my = -999, energy = 0, shift = 0;
    function resize() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.25);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
    }
    function frame() {
      t += .006 + energy * .012; energy *= .965;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (var i = 0; i < n; i++) {
        var d = dots[i];
        d.u += (.00022 + energy * .0008) * d.q; if (d.u > 1) d.u -= 1;
        var u = d.u, a = u * 5.2 - t * .55, twist = Math.sin(u * 3.4 + t * .4);
        var wide = H * (.13 + .15 * Math.abs(Math.cos(u * 2.6 + t * .28)));
        var x = W * (1.08 - u * 1.16) + Math.cos(a) * W * .035 + d.w * 26;
        var y = H * .5 + Math.sin(a) * H * .2 + Math.sin(a * 2.1 + 1) * H * .05 + d.v * wide * (.35 + Math.abs(twist)) + shift * (.4 + d.q * .6);
        var z = Math.cos(a + d.v * 2.4) * .7 + d.w * .8;
        var dx = x + d.ox - mx, dy = y + d.oy - my, q = dx * dx + dy * dy;
        if (q < 12100) { var k = (1 - q / 12100) * 5 / (Math.sqrt(q) + 6); d.ox += dx * k; d.oy += dy * k; }
        d.ox *= .94; d.oy *= .94;
        var blur = Math.min(4, Math.abs(z) * 4.2 | 0), rad = d.s * (1 + z * .3) * (1 + blur * .8) * (small ? .85 : 1);
        // Se disuelve hacia el texto (izquierda) y en las orillas
        var fade = dark ? 1 : Math.max(0, Math.min(1, (x / W - edge) / .16));
        fade *= Math.min(1, u * 9, (1 - u) * 9);
        if (fade <= .02) continue;
        g.globalAlpha = fade * (.95 - blur * .19) * (dark ? .62 : 1);
        g.drawImage(d.set[blur], x + d.ox - rad, y + d.oy - rad, rad * 2, rad * 2);
      }
    }
    resize();
    if (still) { frame(); addEventListener('resize', function () { resize(); frame(); }); return; }
    addEventListener('resize', resize);
    var raf = 0;
    // Si la computadora va justa, dibuja menos granos en vez de trabarse
    var before = 0, slow = 0;
    function loop(ts) {
      if (before && ts - before > 26) { if (++slow > 24 && n > 500) { n = n * .7 | 0; slow = 0; } } else if (slow) slow -= .5;
      before = ts; frame(); raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(function (en) {
      cancelAnimationFrame(raf); before = 0; if (en[en.length - 1].isIntersecting) raf = requestAnimationFrame(loop);
    }).observe(cv);
    addEventListener('pointermove', function (ev) { var r = cv.getBoundingClientRect(); mx = ev.clientX - r.left; my = ev.clientY - r.top; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { mx = my = -999; });
    // Parallax: al bajar la página, los granos cercanos se quedan atrás
    addEventListener('scroll', function () { var r = cv.getBoundingClientRect(); shift = dark ? 0 : Math.max(-H, Math.min(H, (cv.dataset.typing === undefined ? -r.top + cv.offsetTop : innerHeight / 2 - r.top - H / 2))) * .22; }, { passive: true });
    // En el formulario, escribir agita el polvo
    if (cv.dataset.typing !== undefined) box.addEventListener('input', function () { energy = Math.min(1, energy + .22); });
  });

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
      s: .7 + Math.pow(Math.random(), 3) * 1.7, k: .012 + Math.random() * .02, p: Math.random() * 6.28, tone: Math.random() });
  }
  var ink = sprites('#101315'), white = sprites('#FFFFFF'), amber = sprites(signal);

  var now = 0, mouse = { x: 9, y: 9, tx: 0, ty: 0 }, ry = 0, rx = 0, t = 0;
  function resize() {
    var r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = r.width * dpr; cv.height = r.height * dpr; size = Math.min(cv.width, cv.height);
  }
  /* El vidrio llega hasta la nariz. Al cambiar de tema barre toda la foto, la cambia mientras la tapa y regresa. */
  var viewer = document.querySelector('.viewer'), faces = [].slice.call(viewer.querySelectorAll('.scene img')), turn = 0;
  function cut(el) {
    var box = viewer.querySelector('.scene').getBoundingClientRect(), wide = Math.max(box.width, box.height * 1.6); // object-fit: cover, pegada a la derecha
    return box.width - (1 - el.dataset.cut) * wide;
  }
  function settle() { viewer.style.setProperty('--cut', cut(topics[now]) + 'px'); }
  function swap(el) { faces.forEach(function (im) { im.classList.toggle('on', im.dataset.face === el.dataset.face); }); }
  function pick(n) {
    if (n === now && topics[n].classList.contains('on')) return;
    now = n; var el = topics[n], mine = ++turn;
    topics.forEach(function (x, i) { x.classList.toggle('on', i === n); x.querySelector('button').setAttribute('aria-pressed', i === n); });
    if (still) { swap(el); settle(); return; }
    viewer.style.setProperty('--cut', viewer.clientWidth + 'px');
    setTimeout(function () { if (mine === turn) { swap(el); settle(); } }, 430);
  }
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
      var blur = Math.min(4, Math.abs(z) * 8 | 0), rad = d.s * size / 330 * w * (1 + blur * .75);
      ctx.globalAlpha = Math.max(.14, .92 - blur * .2);
      ctx.drawImage((d.tone < .16 ? amber : d.tone < .5 ? white : ink)[blur], cv.width / 2 + X * size - rad, cv.height / 2 + Y * size - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
  }
  resize(); topics[0].classList.add('on'); topics.forEach(function (x, i) { x.querySelector('button').setAttribute('aria-pressed', i === 0); }); swap(topics[0]); settle();
  if (still) {
    var redraw = function () { resize(); settle(); step(true); }; redraw(); addEventListener('resize', redraw);
    topics.forEach(function (el, n) { el.querySelector('button').addEventListener('click', function () { pick(n); step(true); }); });
    return;
  }
  addEventListener('resize', function () { resize(); settle(); });
  var raf = 0, auto = 0, used = false;
  function loop() { step(false); raf = requestAnimationFrame(loop); }
  new IntersectionObserver(function (en) {
    var on = en[en.length - 1].isIntersecting; cancelAnimationFrame(raf); clearInterval(auto);
    if (!on) return;
    raf = requestAnimationFrame(loop);
    // Avanza solo hasta que alguien toca un botón; desde ahí manda la persona
    if (!used) auto = setInterval(function () { pick((now + 1) % topics.length); }, 7000);
  }, { threshold: .25 }).observe(cv);
  topics.forEach(function (el, n) {
    var go = function () { used = true; clearInterval(auto); pick(n); }, wait;
    el.addEventListener('click', go);
    el.querySelector('button').addEventListener('focus', go);
    // Con mouse basta pasar por encima; la pausa corta evita que cambie al ir de paso
    el.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') wait = setTimeout(go, 140); });
    el.addEventListener('pointerleave', function () { clearTimeout(wait); });
  });
  // La foto se mueve apenas al revés que el mouse: da profundidad
  viewer.addEventListener('pointermove', function (ev) {
    if (!window.gsap || ev.pointerType !== 'mouse') return; var r = viewer.getBoundingClientRect();
    gsap.to(faces, { x: -((ev.clientX - r.left) / r.width - .5) * 18, y: -((ev.clientY - r.top) / r.height - .5) * 14, duration: 1, ease: 'power3.out', overwrite: true });
  });
  viewer.addEventListener('pointermove', function (ev) {
    var r = cv.getBoundingClientRect(), m = Math.min(r.width, r.height);
    mouse.x = (ev.clientX - r.left - r.width / 2) / m; mouse.y = (ev.clientY - r.top - r.height / 2) / m;
    mouse.tx = mouse.x; mouse.ty = mouse.y;
  }, { passive: true });
  ['pointerleave', 'pointercancel'].forEach(function (k) { viewer.addEventListener(k, function () { mouse.x = mouse.y = 9; mouse.tx = mouse.ty = 0; }); });
})();
