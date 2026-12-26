<?php
require __DIR__ . '/../config.php';

if (current_user()) redirect(url('admin/index.php'));

// ¿Ya existe algún admin? Si no, manda a setup.
$count = (int) db()->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
if ($count === 0) redirect(url('admin/setup.php'));

require __DIR__ . '/_throttle.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_verify();
    $ip   = client_ip();
    $wait = login_blocked_for($ip);
    if ($wait > 0) {
        flash('Demasiados intentos fallidos. Espera ' . ceil($wait / 60) . ' min y vuelve a intentarlo.', 'err');
        redirect(url('admin/login.php'));
    }
    $user = trim($_POST['username'] ?? '');
    $pass = $_POST['password'] ?? '';
    if (login_user($user, $pass)) {
        login_record($ip, $user, true);
        redirect(url('admin/index.php'));
    }
    login_record($ip, $user, false);
    sleep(1); // frena a los bots que prueban contraseñas en serie
    $wait = login_blocked_for($ip);
    flash($wait > 0
        ? 'Demasiados intentos fallidos. Espera ' . ceil($wait / 60) . ' min y vuelve a intentarlo.'
        : 'Usuario o contraseña incorrectos.', 'err');
    redirect(url('admin/login.php'));
}
require_once __DIR__ . '/../partials/format.php';
?><!doctype html>
<html lang="es" class="js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Entrar · Panel javiermx</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="<?= e(url('favicon.ico')) ?>" sizes="48x48">
<link rel="icon" href="<?= e(url('favicon.svg')) ?>" type="image/svg+xml">
<meta name="theme-color" content="#E3E5E7">
<style>
@font-face{font-family:'Host Grotesk';src:url('<?= e(url('assets/fonts/host-grotesk.woff2')) ?>') format('woff2');font-weight:300 800;font-display:swap}
@font-face{font-family:'Doto';src:url('<?= e(url('assets/fonts/doto.woff2')) ?>') format('woff2');font-weight:100 900;font-display:swap}
<?php readfile(__DIR__ . '/../assets/site.css'); /* mismos colores, letras y vidrio que el sitio */ ?>
body::after{background-image:url('<?= e(asset('grain.png')) ?>')}
.scene::after,.slab::after{background-image:url('<?= e(asset('film.png')) ?>')}
@view-transition{navigation:none}
/* Acceso: el retrato a pantalla completa y el formulario sobre el vidrio */
.viewer{min-height:100vh;min-height:100dvh;margin:0;box-shadow:none}
.gate{width:min(440px,42%);margin-left:clamp(32px,8vw,130px);padding:48px 0}
.gate .brand{display:inline-block;padding:0;font-size:clamp(46px,5.4vw,74px)}
.gate .sub{margin:10px 0 34px;color:var(--soft)}
.gate label{display:block;margin:0 0 8px;font:900 21px/1.1 var(--dots);letter-spacing:-.02em;-webkit-text-stroke:.45px currentColor}
.gate .btn{width:100%;margin-top:6px}
.gate .back{margin:26px 0 0;font-size:17px}
.gate .notice{color:var(--ink)}
@media (max-width:820px){
  .viewer{min-height:0} .scene,.dust{height:min(64vw,440px)} .slab{height:min(64vw,440px)}
  .gate{width:auto;margin:0;padding:30px 22px 40px}
}
</style>
</head>
<body>
<main>
<div class="viewer">
<div class="scene"><img class="on" src="<?= e(asset('javier-1.webp')) ?>" data-face="javier-1.webp" alt="" width="2000" height="1250"></div>
<div class="slab" aria-hidden="true"></div>
<canvas class="dust" aria-hidden="true"></canvas>
<!-- art.js forma con el polvo la figura de este tema: 1 = escudo -->
<div class="topic" data-shape="1" data-face="javier-1.webp" hidden><button type="button" tabindex="-1"></button></div>
<div class="gate">
<h1 class="brand">javiermx</h1>
<p class="sub">Panel de administración</p>
<?php foreach (take_flashes() as $f): ?>
<p class="notice <?= e($f['type']) ?>" role="alert"><?= e($f['msg']) ?></p>
<?php endforeach; ?>
<form method="post">
<?= csrf_field() ?>
<label for="u">Usuario</label>
<input class="input" id="u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>
<label for="p">Contraseña</label>
<input class="input" id="p" name="password" type="password" autocomplete="current-password" required>
<button type="submit" class="btn">Entrar</button>
</form>
<p class="back"><a class="link" href="<?= e(url('')) ?>">Volver al sitio</a></p>
</div>
</div>
</main>
<script src="<?= e(asset('art.js')) ?>" defer></script>
</body>
</html>
