/* Acceso al panel con el celular: dibuja el QR, espera la respuesta y pide la huella (WebAuthn). */
(function () {
  'use strict';
  var EP = 'qr.php';
  var b64 = function (buf) { var s = ''; new Uint8Array(buf).forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var bin = function (s) { s = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  function post(csrf, data) {
    var f = new FormData(); f.append('csrf', csrf); Object.keys(data).forEach(function (k) { f.append(k, data[k]); });
    return fetch(EP, { method: 'POST', body: f, credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { error: 'La página estuvo abierta mucho tiempo. Recárgala.' }; });
    }, function () { return { error: 'No hay conexión con el sitio. Inténtalo otra vez.' }; });
  }
  var can = !!(window.PublicKeyCredential && navigator.credentials);

  /** QR con los módulos redondos, como la tipografía del sitio. Los tres ojos van sólidos para que se lea fácil. */
  function draw(box, text) {
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), d = '', eye = function (r, c) { return (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7); };
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) {
      d += eye(r, c) ? 'M' + c + ' ' + r + 'h1.02v1.02h-1.02z' : 'M' + (c + .03) + ' ' + (r + .5) + 'a.47.47 0 1 0 .94 0a.47.47 0 1 0-.94 0';
    }
    box.innerHTML = '<svg viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" role="img" aria-label="Código QR"><path fill="#14171A" d="' + d + '"/></svg>';
  }

  /** Pide la huella para un reto y devuelve lo que hay que mandar al servidor. */
  function sign(rp, challenge, only) {
    return navigator.credentials.get({ publicKey: { challenge: bin(challenge), rpId: rp, allowCredentials: (only || []).map(function (k) { return { type: 'public-key', id: bin(k) }; }), userVerification: 'required', timeout: 90000 } }).then(function (c) {
      return { id: b64(c.rawId), client: b64(c.response.clientDataJSON), auth: b64(c.response.authenticatorData), sig: b64(c.response.signature) };
    });
  }
  var why = function (e) {
    if (e && e.name === 'NotAllowedError') return 'No se confirmó la huella. Vuelve a intentarlo.';
    return 'El celular no pudo usar la huella. Revisa que tenga bloqueo de pantalla activado.';
  };

  /* ── Página del celular ── */
  var phone = document.getElementById('phone');
  if (phone) {
    var info = JSON.parse(phone.dataset.info), msg = phone.querySelector('.flash');
    var say = function (t) { msg.textContent = t; msg.hidden = false; };
    var done = function (title, text) { phone.innerHTML = '<h1></h1><p></p>'; phone.firstChild.textContent = title; phone.lastChild.textContent = text; };
    var lock = function (on) { phone.querySelectorAll('button').forEach(function (b) { b.disabled = on; }); };
    var alta = phone.querySelector('[data-alta]'), no = phone.querySelector('[data-no]');
    if ((alta || no) && !can) say('Este navegador no permite usar la huella. Abre el enlace en Chrome o Safari.');
    var have = false;      // la llave ya está en este celular (la trajo la cuenta de Google): solo hay que firmar con ella
    var reuse = function () { have = true; return sign(info.rp, info.challenge, info.known).then(function (s) { s['do'] = 'alta'; s.token = info.token; s.name = document.getElementById('name').value; return post(info.csrf, s); }); };
    if (alta) alta.addEventListener('click', function () {
      if (!can) return; msg.hidden = true; lock(true);
      (have ? reuse() : navigator.credentials.create({ publicKey: {
        challenge: bin(info.challenge), rp: { id: info.rp, name: 'Panel javiermx' }, user: { id: bin(info.handle), name: info.user, displayName: info.user },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], timeout: 90000, attestation: 'none',
        authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
        excludeCredentials: info.known.map(function (k) { return { type: 'public-key', id: bin(k) }; }) } })
      .then(function (c) {
        return post(info.csrf, { 'do': 'alta', token: info.token, name: document.getElementById('name').value, id: b64(c.rawId), key: b64(c.response.getPublicKey()), client: b64(c.response.clientDataJSON) });
      }, function (e) { if (e && e.name === 'InvalidStateError') return reuse(); throw e; })).then(function (r) { if (r.ok) done('Celular listo', 'Ya puedes cerrar esta página. La próxima vez, escanea el código del login con la cámara.'); else { say(r.error); lock(false); } })
      .catch(function (e) { say(why(e)); lock(false); });
    });
    phone.querySelectorAll('[data-num]').forEach(function (b) { b.addEventListener('click', function () {
      if (!can) return; msg.hidden = true; lock(true);
      sign(info.rp, info.challenge).then(function (s) { s['do'] = 'aprobar'; s.token = info.token; s.num = b.dataset.num; return post(info.csrf, s); })
        .then(function (r) { if (r.ok) done('Listo', 'Tu panel se está abriendo en la computadora. Ya puedes cerrar esta página.'); else say(r.error); })
        .catch(function (e) { say(e && e.name === 'NotAllowedError' ? 'No se confirmó la huella. Si este celular no está dado de alta, no puede abrir el panel.' : why(e)); lock(false); });
    }); });
    if (no) no.addEventListener('click', function () { lock(true); post(info.csrf, { 'do': 'rechazar', token: info.token }).then(function () { done('Entrada cancelada', 'Nadie entró a tu panel.'); }); });
  }

  /* ── Login: pestañas, código y espera ── */
  var gate = document.getElementById('login');
  if (gate) {
    var csrf = gate.querySelector('[name=csrf]').value, tabs = [].slice.call(gate.querySelectorAll('[role=tab]')), panes = [].slice.call(gate.querySelectorAll('[role=tabpanel]'));
    var box = gate.querySelector('.qr'), line = gate.querySelector('.qr-line'), num = gate.querySelector('.qr-num'), again = gate.querySelector('[data-again]'), here = gate.querySelector('[data-here]');
    var timer = null, round = 0;
    var stop = function (t) { clearTimeout(timer); round++; box.classList.add('off'); num.hidden = true; line.textContent = t; again.hidden = false; };
    var fresh = function () {
      clearTimeout(timer); var me = ++round; again.hidden = true; num.hidden = true; line.textContent = 'Preparando el código…';
      post(csrf, { 'do': 'nuevo' }).then(function (r) {
        if (me !== round) return; if (r.error) return stop(r.error);
        draw(box, r.url); box.classList.remove('off'); line.textContent = 'Escanéalo con la cámara de tu celular y elige este número:'; num.textContent = r.num; num.hidden = false;
        var until = Date.now() + r.seconds * 1000;
        (function ask() {
          timer = setTimeout(function () {
            if (Date.now() > until) return stop('El código venció.');
            post(csrf, { 'do': 'estado' }).then(function (s) {
              if (me !== round) return;
              if (s.estado === 'listo') { line.textContent = 'Listo, entrando…'; num.hidden = true; location.href = s.ir; }
              else if (s.estado === 'rechazado') stop('Se canceló desde el celular.');
              else if (s.estado === 'vencido') stop('El código venció.');
              else ask();
            });
          }, 2000);
        })();
      });
    };
    var show = function (i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; });
      if (focus) tabs[i].focus();
      if (i === 1) fresh(); else { clearTimeout(timer); round++; }
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { if (t.getAttribute('aria-selected') !== 'true') show(i); });
      t.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(1 - i, true); } });
    });
    again.addEventListener('click', fresh);
    // En el propio celular no hace falta escanear: la huella entra directo
    if (can && matchMedia('(pointer: coarse)').matches) {
      here.hidden = false;
      here.addEventListener('click', function () {
        var err = gate.querySelector('[data-here-msg]'); err.hidden = true; here.disabled = true;
        post(csrf, { 'do': 'nuevo' }).then(function (r) {
          if (r.error) throw r;
          return sign(r.rp, r.challenge).then(function (s) { s['do'] = 'aprobar'; s.token = r.token; s.num = r.num; return post(csrf, s); });
        }).then(function (r) { if (r.error) throw r; return post(csrf, { 'do': 'estado' }); })
          .then(function (s) { if (s.ir) location.href = s.ir; else throw s; })
          .catch(function (e) { err.textContent = e.error || why(e); err.hidden = false; here.disabled = false; });
      });
    }
  }

  /* ── Dispositivos: muestra el QR de alta y recarga cuando el celular termina ── */
  var add = document.getElementById('alta-qr');
  if (add) {
    draw(add, add.dataset.url);
    var end = Date.now() + add.dataset.seconds * 1000, had = +add.dataset.last;
    (function look() {
      setTimeout(function () {
        if (Date.now() > end) { location.href = 'devices.php'; return; }
        fetch('devices.php?n=1', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) { if (+t > had) location.href = 'devices.php?listo=1'; else look(); }, look);
      }, 2500);
    })();
  }
})();
