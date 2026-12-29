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

  /* ── Consola del blog: el deslizador se detiene en cada tema y cambia las tarjetas ── */
  var con = document.querySelector('.console');
  if (con && window.gsap && window.Draggable) {
    var cap = con.querySelector('.fader-cap'), rail = con.querySelector('.fader'), names = [].slice.call(con.querySelectorAll('.stops a')),
        decks = [].slice.call(con.querySelectorAll('.cards')), topic = con.querySelector('[data-topic]'), amount = con.querySelector('[data-n]'),
        at = 0, end = names.length - 1, change, view = con.querySelector('.console-view'), PAGE = 3, from = 0,
        arrows = [].slice.call(con.querySelectorAll('[data-page]')), phone = matchMedia('(max-width:760px)');
    var gapY = function () { return rail.clientHeight / (end + 1); };
    /* Páginas de 3 notas. La última siempre va llena: con 4 notas se ven 1–3 y luego 2–4. En el celular se pasa de una en una. */
    var notes = function () { return [].slice.call(decks[at].children); };
    var label = function () {
      var all = notes(), n = all.length, first = from, seen = phone.matches ? 1 : PAGE, top = Math.max(0, n - seen);
      if (phone.matches) { var mid = decks[at].getBoundingClientRect(), x = mid.left + mid.width / 2, best = 1e9;
        all.forEach(function (c, k) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); if (d < best) { best = d; first = k; } }); from = first; }
      var span = first + 1 + (seen > 1 && n > 1 ? '\u2013' + Math.min(n, first + seen) : '') + '/' + decks[at].dataset.n;
      amount.textContent = n > seen ? span : decks[at].dataset.n;
      var held = document.activeElement;
      arrows[0].disabled = first <= 0; arrows[1].disabled = first >= top;
      if (held && held.disabled) { var other = arrows[held === arrows[0] ? 1 : 0]; if (arrows.indexOf(held) >= 0 && !other.disabled) other.focus(); }
    };
    var lay = function () { notes().forEach(function (c, k) { c.hidden = !phone.matches && (k < from || k >= from + PAGE); }); label(); };
    var swap = function (fn) { view.classList.add('away'); clearTimeout(change); change = setTimeout(function () { fn(); void view.offsetWidth; view.classList.remove('away'); }, still ? 0 : 200); };
    // La consola toma la altura de la nota más larga, para que no brinque al pasar de página
    var fit = function () {
      var d = decks[at]; decks.forEach(function (x) { x.style.minHeight = ''; });
      if (!phone.matches) {
        decks.forEach(function (x, k) { x.hidden = k !== 0; }); d = decks[0]; [].forEach.call(d.children, function (c) { c.hidden = false; });
        d.style.alignItems = 'start'; var h = Math.max.apply(null, [].map.call(d.children, function (c) { return c.offsetHeight; })); d.style.alignItems = '';
        decks.forEach(function (x, k) { x.style.minHeight = h + 'px'; x.hidden = k !== at; });
      }
      from = Math.min(from, Math.max(0, notes().length - PAGE)); lay();
    };
    decks.forEach(function (d) { d.classList.add('paged'); d.addEventListener('scroll', function () { if (phone.matches && d === decks[at]) label(); }, { passive: true }); });
    arrows.forEach(function (b) { b.addEventListener('click', function () {
      var way = +b.dataset.page, all = notes();
      if (phone.matches) { var c = all[Math.max(0, Math.min(all.length - 1, from + way))], d = decks[at]; d.scrollTo({ left: c.offsetLeft - d.offsetLeft - (d.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); return; }
      from = way > 0 ? Math.min(Math.max(0, all.length - PAGE), from + PAGE) : Math.max(0, (Math.ceil(from / PAGE) - 1) * PAGE); label(); swap(lay);
    }); });
    fit(); if (document.fonts) document.fonts.ready.then(fit);
    var slide = function (i, keep) {
      i = Math.max(0, Math.min(end, i));
      if (!keep) gsap.to(cap, { y: i * gapY(), duration: still ? 0 : .38, ease: 'power3.out', overwrite: true });
      if (i === at) return;
      at = i; from = 0;
      names.forEach(function (n, k) { n.classList.toggle('on', k === i); });
      cap.setAttribute('aria-valuenow', i + 1); cap.setAttribute('aria-valuetext', names[i].textContent);
      topic.textContent = decks[i].dataset.name;
      swap(function () { decks.forEach(function (d, k) { d.hidden = k !== i; }); decks[i].scrollLeft = 0; lay(); });
    };
    var drag = Draggable.create(cap, { type: 'y', bounds: { minY: 0, maxY: end * gapY() }, cursor: 'grab', activeCursor: 'grabbing',
      onDrag: function () { slide(Math.round(this.y / gapY()), true); }, onRelease: function () { slide(Math.round(this.y / gapY())); } })[0];
    cap.addEventListener('keydown', function (ev) {
      var to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: end }[ev.key];
      if (to === undefined) return; ev.preventDefault(); slide(to);
    });
    names.forEach(function (n, k) { n.addEventListener('click', function (ev) { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); slide(k); }); });
    addEventListener('resize', function () { gsap.set(cap, { y: at * gapY() }); drag.applyBounds({ minY: 0, maxY: end * gapY() }); fit(); });
  }

  /* ── Lugares: cada cinta cambia la foto pegada, que toma foco sobre la anterior ── */
  var atlas = document.querySelector('.atlas');
  if (atlas) {
    var spots = [].slice.call(atlas.querySelectorAll('.spot[data-img]')), frame = atlas.querySelector('.print-photo'),
        visit = atlas.querySelector('.visit'), out = {}, turn = 0;
    ['city', 'year', 'note', 'region', 'count'].forEach(function (k) { out[k] = atlas.querySelector('[data-' + k + ']:not(.spot)'); });
    var load = function (s) {
      if (!s.photo) { s.photo = new Image(); s.photo.src = s.dataset.img; s.photo.alt = 'Javier in ' + s.textContent; s.photo.style.objectPosition = '50% ' + s.dataset.focus + '%'; }
      return s.photo;
    };
    var choose = function (s) {
      if (s.classList.contains('on')) return;
      var mine = ++turn, img = load(s);
      spots.forEach(function (x) { x.classList.toggle('on', x === s); x.setAttribute('aria-pressed', x === s); });
      visit.classList.add('away');
      setTimeout(function () {
        if (mine !== turn) return;
        out.city.textContent = s.textContent; out.year.textContent = s.dataset.year; out.note.textContent = s.dataset.note;
        out.region.textContent = s.dataset.region || s.textContent; out.count.textContent = spots.indexOf(s) + 1 + ' of ' + spots.length;
        visit.classList.remove('away');
      }, still ? 0 : 220);
      var show = function () {
        if (mine !== turn) return;
        img.classList.remove('on'); frame.appendChild(img); void img.offsetWidth; img.classList.add('on');
        setTimeout(function () { if (mine === turn) [].slice.call(frame.querySelectorAll('img')).forEach(function (x) { if (x !== img) x.remove(); }); }, still ? 0 : 900);
      };
      (img.decode ? img.decode() : Promise.resolve()).then(show, show);
    };
    spots.forEach(function (s) {
      s.addEventListener('click', function () { choose(s); });
      s.addEventListener('pointerenter', function () { load(s); });
    });
    // Si hay muchos lugares, la cinta "More places" cambia el grupo de cintas
    var more = atlas.querySelector('.spot-more'), group = atlas.querySelector('.spots');
    if (more) more.addEventListener('click', function () {
      var page = (Number(group.dataset.page) + 1) % Number(more.dataset.pages);
      group.classList.add('away');
      setTimeout(function () {
        group.dataset.page = page;
        spots.forEach(function (s) { s.hidden = Number(s.dataset.page) !== page; });
        group.classList.remove('away');
      }, still ? 0 : 240);
    });
  }
})();
