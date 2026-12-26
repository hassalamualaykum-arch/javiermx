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
require __DIR__ . '/_gate.php';
gate_head('Entrar');
?>
<div id="login">
<h1 class="sr">Entrar al panel de javiermx</h1>
<div class="tabs" role="tablist" aria-label="Forma de entrar">
<button type="button" role="tab" id="t-pass" aria-controls="p-pass" aria-selected="true">Contraseña</button>
<button type="button" role="tab" id="t-qr" aria-controls="p-qr" aria-selected="false" tabindex="-1">Código QR</button>
</div>
<?php foreach (take_flashes() as $f): ?>
<p class="flash <?= e($f['type']) ?>" role="alert"><?= e($f['msg']) ?></p>
<?php endforeach; ?>
<div role="tabpanel" id="p-pass" aria-labelledby="t-pass">
<form method="post">
<?= csrf_field() ?>
<label class="f" for="u">Usuario</label>
<input class="in" id="u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>
<label class="f" for="p">Contraseña</label>
<input class="in" id="p" name="password" type="password" autocomplete="current-password" required>
<button type="submit" class="btn ghost wide">Entrar</button>
</form>
<button type="button" class="btn ghost wide" data-here hidden>Entrar con mi huella</button>
<p class="flash err" role="alert" data-here-msg hidden></p>
</div>
<div role="tabpanel" id="p-qr" aria-labelledby="t-qr" hidden>
<div class="qr off"></div>
<p class="qr-line" aria-live="polite"></p>
<p class="qr-num" hidden></p>
<button type="button" class="btn ghost wide" data-again hidden>Pedir otro código</button>
<p class="fine">Funciona con celulares dados de alta. Agrega el tuyo dentro del panel, en Dispositivos.</p>
</div>
<p class="back"><a href="<?= e(url('')) ?>">Volver al sitio</a></p>
</div>
<script src="<?= e(asset('vendor/qrcode.js')) ?>"></script>
<script src="<?= e(asset('acceso.js')) ?>"></script>
<?php gate_foot();
