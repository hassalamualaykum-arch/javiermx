<footer class="foot">
<div class="wrap foot-in">
<span>© <?= date('Y') ?> Javier. Built in Toronto.</span>
<nav aria-label="Footer">
<a href="<?= e(url('')) ?>">Home</a>
<a href="<?= e(url('blog.php')) ?>">Writing</a>
<a href="#top">Back to top</a>
</nav>
</div>
</footer>
<script>
(function () {
  // Cierra el menú del celular al elegir un enlace o tocar fuera
  var m = document.querySelector('.menu-sm');
  document.addEventListener('click', function (ev) {
    if (m.open && (!m.contains(ev.target) || ev.target.closest('a'))) m.open = false;
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') m.open = false; });
  if (location.hash === '#contact') {
    window.addEventListener('load', function () {
      var el = document.getElementById('contact');
      if (el) el.scrollIntoView({ block: 'start' });
    });
  }
})();
</script>
</body>
</html>
