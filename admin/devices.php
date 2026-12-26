<?php
/** Celulares que pueden abrir el panel con QR y huella. */
require __DIR__ . '/../config.php';
require_login();
require __DIR__ . '/_layout.php';
require __DIR__ . '/_devices.php';
require __DIR__ . '/_throttle.php';
$me = (int) current_user()['id'];
$list = devices($me);
if (isset($_GET['n'])) { header('Cache-Control: no-store'); exit((string) max(array_column($list, 'id') ?: [0])); }

$link = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_verify();
    if (($_POST['do'] ?? '') === 'delete') {
        db()->prepare('DELETE FROM admin_devices WHERE id = ? AND user_id = ?')->execute([(int) ($_POST['id'] ?? 0), $me]);
        flash('Celular quitado: ya no puede abrir el panel.');
        redirect(url('admin/devices.php'));
    }
    // Agregar un celular es dar una llave del panel: se confirma con la contraseña.
    $ip = client_ip(); $name = current_user()['username'];
    if (login_blocked_for($ip) > 0) { flash('Demasiados intentos fallidos. Espera unos minutos.', 'err'); redirect(url('admin/devices.php')); }
    $st = db()->prepare('SELECT password_hash FROM admin_users WHERE id = ?'); $st->execute([$me]);
    if (!password_verify((string) ($_POST['password'] ?? ''), (string) $st->fetchColumn())) {
        login_record($ip, $name, false); sleep(1);
        flash('La contraseña no es correcta.', 'err'); redirect(url('admin/devices.php'));
    }
    $link = link_create('alta', $me);
    if (!$link) { flash('Creaste muchos códigos seguidos. Espera unos minutos.', 'err'); redirect(url('admin/devices.php')); }
}
if (isset($_GET['listo'])) { flash('Celular dado de alta. En el login, elige «Código QR» y escanéalo.'); redirect(url('admin/devices.php')); }

admin_head('Dispositivos');
?>
<h1 class="page">Dispositivos</h1>
<?php if ($link): ?>
<div class="card pair">
<div class="qr" id="alta-qr" data-url="<?= e($link['url']) ?>" data-seconds="<?= (int) $link['seconds'] ?>" data-last="<?= (int) max(array_column($list, 'id') ?: [0]) ?>"></div>
<div>
<h2 class="sec">Escanéalo con tu celular</h2>
<p>Abre la cámara, apunta al código y toca el enlace. El celular te pedirá la huella y esta página se actualizará sola.</p>
<p class="muted">Sirve una sola vez y vence en 5 minutos. No lo compartas: quien lo escanee podrá entrar a tu panel.</p>
<a class="btn ghost" href="<?= e(url('admin/devices.php')) ?>">Cancelar</a>
</div>
</div>
<script src="<?= e(asset('vendor/qrcode.js')) ?>"></script>
<script src="<?= e(asset('acceso.js')) ?>"></script>
<?php else: ?>
<div class="card">
<table>
<tr><th>Celular</th><th>Alta</th><th>Última entrada</th><th></th></tr>
<?php foreach ($list as $d): ?>
<tr>
<td><?= e($d['name']) ?><?= $d['device_hash'] === '' ? ' <span class="badge bad">Dalo de alta otra vez</span>' : '' ?></td>
<td class="mono muted" data-l="Alta: "><?= e(date('Y-m-d', strtotime($d['created_at']))) ?></td>
<td class="mono muted" data-l="Última entrada: "><?= $d['last_used'] ? e(date('Y-m-d H:i', strtotime($d['last_used']))) : 'Todavía no' ?></td>
<td class="end">
<form method="post" class="inline" onsubmit="return confirm('¿Quitar este celular? Ya no podrá abrir el panel.')">
<?= csrf_field() ?><input type="hidden" name="do" value="delete"><input type="hidden" name="id" value="<?= (int) $d['id'] ?>">
<button class="btn danger mini">Quitar</button>
</form>
</td>
</tr>
<?php endforeach; ?>
<?php if (!$list): ?><tr><td colspan="4" class="muted">Todavía no hay celulares. Agrega el tuyo para entrar sin escribir la contraseña.</td></tr><?php endif; ?>
</table>
<p class="muted">Solo entran los celulares de esta lista, aunque otro tenga tu misma cuenta de Google. Si borras los datos del navegador en uno, dalo de alta otra vez.</p>
</div>
<form method="post" class="card" style="max-width:520px">
<?= csrf_field() ?>
<h2 class="sec">Agregar un celular</h2>
<label class="f" for="pw">Confirma tu contraseña</label>
<input class="in" id="pw" name="password" type="password" autocomplete="current-password" required>
<div class="actions"><button class="btn">Mostrar código</button></div>
</form>
<?php endif; ?>
<?php admin_foot(); ?>
