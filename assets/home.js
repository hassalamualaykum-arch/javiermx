/* Portada: la perilla sintoniza un post (GSAP + Draggable) y la tira de lugares. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Sintonizador ── */
  var tuner = document.querySelector('.tuner');
  if (tuner && window.gsap && window.Draggable) {
    gsap.registerPlugin(Draggable);
    var win = tuner.querySelector('.dial-window'),
        list = tuner.querySelector('.titles'),
        items = gsap.utils.toArray('.titles li', tuner),
        links = items.map(function (li) { return li.querySelector('a'); }),
        knob = tuner.querySelector('.knob'), mark = knob.querySelector('i'),
        needle = tuner.querySelector('.needle'),
        outDate = tuner.querySelector('[data-date]'), outCount = tuner.querySelector('[data-count]'),
        outExcerpt = tuner.querySelector('[data-excerpt-out]'), read = tuner.querySelector('[data-read]'),
        steps = tuner.querySelectorAll('[data-step]'),
        last = items.length - 1, sweep = 270, step = last ? sweep / last : 0,
        pos = { v: 0 }, current = -1, centers = [];

    function measure() {
      centers = items.map(function (li) { return li.offsetTop + li.offsetHeight / 2; });
      draw();
    }
    function draw() {
      var v = pos.v, a = Math.floor(v), b = Math.min(a + 1, last), t = v - a;
      gsap.set(list, { y: win.clientHeight / 2 - (centers[a] + (centers[b] - centers[a]) * t) });
      items.forEach(function (li, i) {
        var d = Math.abs(i - v);
        li.style.filter = d < .04 ? 'none' : 'blur(' + Math.min(d * 5, 9).toFixed(2) + 'px)';
        li.style.opacity = Math.max(1 - d * .42, .18).toFixed(3);
        li.style.transform = 'scale(' + (1 - Math.min(d, 2) * .07).toFixed(3) + ')';
      });
      gsap.set(mark, { rotation: -sweep / 2 + v * step });
      needle.style.left = (last ? v / last * 100 : 50) + '%';
      show(Math.round(v));
    }
    function show(i) {
      if (i === current) return;
      current = i;
      var a = links[i];
      outDate.textContent = a.dataset.date;
      outCount.textContent = (i + 1) + '/' + items.length;
      outExcerpt.textContent = a.dataset.excerpt;
      read.href = a.href;
      links.forEach(function (l, n) { n === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); });
      knob.setAttribute('aria-valuenow', i + 1);
      knob.setAttribute('aria-valuetext', a.textContent);
      steps[0].disabled = i === 0; steps[1].disabled = i === last;
    }
    function go(i, dur) {
      i = gsap.utils.clamp(0, last, i);
      gsap.to(pos, { v: i, duration: still ? 0 : dur || .5, ease: 'power3.out', overwrite: true, onUpdate: draw, onComplete: draw });
    }

    // Girar: se mide el ángulo del dedo alrededor de la perilla y se suelta en la marca más cercana.
    var proxy = document.createElement('div'), from = 0;
    Draggable.create(proxy, {
      trigger: knob, type: 'x,y', cursor: 'grab', activeCursor: 'grabbing', minimumMovement: 2,
      onPress: function () { gsap.killTweensOf(pos); from = angle(this); knob.focus({ preventScroll: true }); },
      onDrag: function () {
        var now = angle(this), d = now - from;
        if (d > 180) d -= 360; if (d < -180) d += 360;
        from = now;
        if (step) { pos.v = gsap.utils.clamp(0, last, pos.v + d / step); draw(); }
      },
      onRelease: function () { go(Math.round(pos.v), .3); }
    });
    function angle(dr) {
      var r = knob.getBoundingClientRect();
      return Math.atan2(dr.pointerY - scrollY - r.top - r.height / 2, dr.pointerX - scrollX - r.left - r.width / 2) * 180 / Math.PI;
    }

    knob.addEventListener('keydown', function (ev) {
      var to = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: last }[ev.key];
      if (ev.key === 'Enter') { location.href = read.href; return; }
      if (to === undefined) return;
      ev.preventDefault(); go(to);
    });
    steps.forEach(function (b) { b.addEventListener('click', function () { go(current + Number(b.dataset.step)); }); });
    links.forEach(function (a, i) {
      // Un título desenfocado primero se enfoca; el que ya está nítido se abre.
      a.addEventListener('click', function (ev) {
        if (i !== current && !ev.metaKey && !ev.ctrlKey && ev.detail) { ev.preventDefault(); go(i); }
      });
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) { win.scrollTop = 0; go(i, .3); } });
    });
    win.addEventListener('scroll', function () { win.scrollTop = 0; });

    measure();
    addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    // Al llegar, la aguja barre hasta el post más nuevo (una sola vez).
    if (!still && last > 0) { pos.v = Math.min(last, 3); draw(); go(0, 1.5); }
  }

  /* ── Lugares ── */
  var strip = document.querySelector('.strip');
  if (strip) {
    var slices = [].slice.call(strip.children), cap = document.querySelector('.strip-cap'),
        small = matchMedia('(max-width: 760px)');
    var pick = function (s) {
      if (s.classList.contains('on')) return;
      slices.forEach(function (x) { x.classList.toggle('on', x === s); x.setAttribute('aria-pressed', x === s); });
      cap.querySelector('strong').textContent = s.querySelector('span').textContent;
      cap.querySelector('span').textContent = s.dataset.note;
      if (!small.matches && window.develop) setTimeout(function () { if (s.classList.contains('on')) develop(s.querySelector('img'), s); }, 330);
    };
    var center = function (s, smooth) {
      strip.scrollTo({ left: s.offsetLeft - (strip.clientWidth - s.offsetWidth) / 2, behavior: smooth && !still ? 'smooth' : 'auto' });
    };
    slices.forEach(function (s) { s.addEventListener('click', function () { small.matches ? center(s, true) : pick(s); }); });
    var wait;
    strip.addEventListener('scroll', function () {
      if (!small.matches) return;
      cancelAnimationFrame(wait);
      wait = requestAnimationFrame(function () {
        var mid = strip.scrollLeft + strip.clientWidth / 2;
        pick(slices.reduce(function (a, b) {
          return Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - mid) ? b : a;
        }));
      });
    }, { passive: true });
    if (small.matches) center(strip.querySelector('.on'), false);
  }
})();
