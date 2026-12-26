<?php
require_once __DIR__ . '/format.php';
$foot_social = array_filter(['GitHub' => real_link(setting('github_url')), 'LinkedIn' => real_link(setting('linkedin_url')), 'X' => real_link(setting('x_url'))]);
?>
<footer class="foot wrap">
<a class="wordmark" href="<?= e(url('')) ?>" aria-label="javiermx, home">javiermx</a>
<div class="foot-end">
<nav aria-label="Footer">
<a href="<?= e(url('blog.php')) ?>">Writing</a>
<a href="<?= e(url('notes.php')) ?>">Blog</a>
<a href="<?= e(url('store.php')) ?>">Store</a>
<a href="<?= e(url('')) ?>#contact">Contact</a>
<?php foreach ($foot_social as $n => $u): ?><a href="<?= e($u) ?>" rel="me noopener"><?= e($n) ?></a>
<?php endforeach; ?>
</nav>
<p>© <?= date('Y') ?> Javier</p>
</div>
</footer>
<script src="<?= e(asset('art.js')) ?>" defer></script>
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
