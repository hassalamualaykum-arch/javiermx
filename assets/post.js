/* Post: colores y botón de copiar en el código, y el QR de la demo. */
(function () {
  'use strict';
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
      document.body.removeChild(ta);
    });
  }
  var names = { js: 'JavaScript', javascript: 'JavaScript', html: 'HTML', css: 'CSS', json: 'JSON', php: 'PHP', python: 'Python', java: 'Java', bash: 'Shell', sh: 'Shell', arduino: 'Arduino', ino: 'Arduino', sql: 'SQL', txt: 'Text', code: 'Code' };
  document.querySelectorAll('.article .body pre').forEach(function (pre) {
    var code = pre.querySelector('code') || pre;
    if (window.hljs && code !== pre) { try { hljs.highlightElement(code); } catch (e) {} }
    var lang = pre.getAttribute('data-lang') || 'code';
    var box = document.createElement('div'), bar = document.createElement('div'),
        label = document.createElement('span'), btn = document.createElement('button');
    box.className = 'code-box'; bar.className = 'code-bar'; label.className = 'code-lang';
    btn.type = 'button'; btn.className = 'code-copy'; btn.textContent = 'Copy';
    label.textContent = names[lang] || lang;
    pre.tabIndex = 0;
    bar.append(label, btn);
    pre.parentNode.insertBefore(box, pre);
    box.append(bar, pre);
    var timer;
    btn.addEventListener('click', function () {
      copyText(code.innerText).then(function () { btn.textContent = 'Copied'; }, function () { btn.textContent = 'Select and copy'; });
      clearTimeout(timer);
      timer = setTimeout(function () { btn.textContent = 'Copy'; }, 1800);
    });
  });
  var qrBox = document.querySelector('.demo-qr');
  if (qrBox && window.qrcode) {
    var qr = qrcode(0, 'M'); qr.addData(qrBox.dataset.url); qr.make();
    qrBox.innerHTML = qr.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
  }
})();
