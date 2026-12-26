<?php
/**
 * Página que abre el celular al escanear, y respuestas para el login y para Dispositivos.
 * Toda la seguridad está en _devices.php.
 */
require __DIR__ . '/../config.php';
require __DIR__ . '/_devices.php';
require __DIR__ . '/_throttle.php';
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_verify();
    header('Content-Type: application/json; charset=utf-8');
    $out = function (array $a) { exit(json_encode($a, JSON_UNESCAPED_UNICODE)); };
    $phone = agent_name($_SERVER['HTTP_USER_AGENT'] ?? '');
    $do = $_POST['do'] ?? ''; $token = (string) ($_POST['token'] ?? '');

    // ── Lo pide el login: un QR nuevo, atado a esta sesión
    if ($do === 'nuevo') {
        $l = link_create('login');
        if (!$l) $out(['error' => 'Pediste muchos códigos seguidos. Espera unos minutos o entra con tu contraseña.']);
        $_SESSION['qr_link'] = $l['id'];
        $out(['url' => $l['url'], 'token' => $l['token'], 'challenge' => $l['challenge'], 'num' => $l['num'], 'seconds' => $l['seconds'], 'rp' => rp_id()]);
    }
    // ── Lo pregunta el login cada 2 segundos: ¿ya lo aprobó el celular?
    if ($do === 'estado') {
        $id = (int) ($_SESSION['qr_link'] ?? 0);
        if (!$id) $out(['estado' => 'vencido']);
        $st = db()->prepare("SELECT l.*, u.username FROM admin_links l LEFT JOIN admin_users u ON u.id = l.user_id WHERE l.id = ? AND l.kind = 'login'");
        $st->execute([$id]); $l = $st->fetch();
        if (!$l || (int) $l['expires_ts'] <= time()) $out(['estado' => 'vencido']);
        if ($l['status'] === 'ok' && $l['username'] !== null && link_move($id, 'ok', 'used')) {
            session_regenerate_id(true);
            unset($_SESSION['qr_link']);
            $_SESSION['user'] = ['id' => (int) $l['user_id'], 'username' => $l['username']];
            login_record(client_ip(), $l['username'] . ' (celular)', true);
            $out(['estado' => 'listo', 'ir' => url('admin/index.php')]);
        }
        $out(['estado' => $l['status'] === 'pending' ? 'espera' : 'rechazado']);
    }
    // ── Lo manda el celular: número elegido y firma con la huella
    if ($do === 'aprobar') {
        $l = link_find('login', $token);
        if (!$l) $out(['error' => 'Este código ya venció. Pide otro en la computadora.']);
        if ((int) ($_POST['num'] ?? 0) !== (int) $l['num']) {
            if (link_move((int) $l['id'], 'pending', 'denied')) qr_note((int) $l['id'], "Número equivocado, $phone", client_ip());
            $out(['error' => 'Ese no era el número. Cancelé la entrada por seguridad: pide otro código.']);
        }
        $key = assertion_key($_POST, $l['challenge']);
        $dev = $key ? sealed_device($key['cred_hash']) : null;
        if (!$dev) {
            if (link_move((int) $l['id'], 'pending', 'denied')) qr_note((int) $l['id'], ($key ? 'Tu llave en un celular sin alta, ' : 'Celular desconocido, ') . $phone, client_ip());
            $out(['error' => 'Este celular no está dado de alta. Entra con tu contraseña y agrégalo en Dispositivos.']);
        }
        if (!link_move((int) $l['id'], 'pending', 'ok', (int) $dev['user_id'])) $out(['error' => 'Este código ya se usó.']);
        qr_forget((int) $l['id']);
        seal_put($_COOKIE[DEVICE_COOKIE]);
        db()->prepare('UPDATE admin_devices SET last_used = ? WHERE id = ?')->execute([date('Y-m-d H:i:s'), $dev['id']]);
        $out(['ok' => true]);
    }
    if ($do === 'rechazar') {
        // Aquí interesa quién abrió el login, no el celular que lo rechazó
        if (($l = link_find('login', $token)) && link_move((int) $l['id'], 'pending', 'denied')) qr_note((int) $l['id'], 'Rechazado con «No soy yo», pedido desde ' . agent_name($l['agent']), $l['ip']);
        $out(['ok' => true]);
    }
    // ── Alta: el celular entrega su llave pública
    if ($do === 'alta') {
        $l = link_find('alta', $token);
        if (!$l) $out(['error' => 'Este código ya venció. Crea otro en Dispositivos.']);
        $cred = b64u_decode($_POST['id'] ?? ''); $key = b64u_decode($_POST['key'] ?? '');
        $pem = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($key), 64, "\n") . "-----END PUBLIC KEY-----\n";
        $pub = $key === '' ? false : openssl_pkey_get_public($pem);
        // Si la cuenta de Google o Apple ya tenía la llave en este celular, basta con firmar con ella
        $old = isset($_POST['sig']) ? assertion_key($_POST, $l['challenge']) : null;
        if (isset($_POST['sig'])) {
            if (!$old || (int) $old['user_id'] !== (int) $l['user_id']) $out(['error' => 'No reconocí la llave de este celular. Inténtalo de nuevo.']);
            $pem = $old['public_key'];
        } elseif ($cred === '' || strlen($cred) > 1023 || !$pub || !client_data_ok(b64u_decode($_POST['client'] ?? ''), 'webauthn.create', $l['challenge'])) {
            $out(['error' => 'El celular no mandó una llave válida. Inténtalo de nuevo.']);
        }
        if (!link_move((int) $l['id'], 'pending', 'used')) $out(['error' => 'Este código ya se usó.']);
        $name = mb_substr(trim((string) ($_POST['name'] ?? '')), 0, 80) ?: 'Mi celular';
        ensure_devices();
        $seal = b64u(random_bytes(32)); $ch = hash('sha256', $cred);
        // Se reemplaza el alta anterior de este mismo celular, y la de la primera versión, que no tenía sello
        db()->prepare("DELETE FROM admin_devices WHERE user_id = ? AND ((cred_hash = ? AND device_hash = '') OR (device_hash <> '' AND device_hash = ?))")->execute([$l['user_id'], $ch, seal_hash()]);
        db()->prepare('INSERT INTO admin_devices (user_id, name, cred_hash, device_hash, cred_id, public_key, created_at) VALUES (?,?,?,?,?,?,?)')
            ->execute([$l['user_id'], $name, $ch, hash('sha256', $seal), b64u($cred), $pem, date('Y-m-d H:i:s')]);
        seal_put($seal);
        $out(['ok' => true]);
    }
    http_response_code(400);
    $out(['error' => 'Petición desconocida.']);
}

// ── Página del celular ──
require __DIR__ . '/_gate.php';
$alta = isset($_GET['a']); $token = (string) ($_GET['a'] ?? $_GET['c'] ?? '');
$l = $token === '' ? null : link_find($alta ? 'alta' : 'login', $token);
$data = ['csrf' => csrf_token(), 'token' => $token, 'rp' => rp_id(), 'challenge' => $l['challenge'] ?? ''];
if ($l && !$alta) qr_note((int) $l['id'], 'Escaneó el código y no entró, ' . agent_name($_SERVER['HTTP_USER_AGENT'] ?? ''), client_ip());
if ($l && $alta) {
    $st = db()->prepare('SELECT username FROM admin_users WHERE id = ?'); $st->execute([$l['user_id']]);
    $data += ['user' => (string) $st->fetchColumn(), 'handle' => b64u(hash('sha256', 'javiermx-admin-' . $l['user_id'], true)),
              'known' => array_values(array_unique(array_column(devices((int) $l['user_id']), 'cred_id')))];
}
gate_head($alta ? 'Dar de alta' : 'Confirmar entrada');
?>
<div id="phone" data-info="<?= e(json_encode($data)) ?>">
<?php if (!$l): ?>
<h1>Código vencido</h1>
<p>Este código ya se usó o pasó su tiempo. Pide uno nuevo en la computadora y vuelve a escanear.</p>
<?php elseif ($alta): ?>
<h1>Dar de alta este celular</h1>
<p>Después podrás entrar al panel escaneando un código y poniendo tu huella.</p>
<label class="f" for="name">Nombre del celular</label>
<input class="in" id="name" maxlength="80" value="<?= e(preg_match('/Android [\d.]+; ([^;)]{2,40}?)(?: Build|[;)])/', $_SERVER['HTTP_USER_AGENT'] ?? '', $m) && $m[1] !== 'K' ? $m[1] : 'Mi celular') ?>">
<button class="btn wide" type="button" data-alta>Usar mi huella</button>
<?php else:
    $nums = [(int) $l['num']];
    while (count($nums) < 3) { $n = random_int(10, 99); if (!in_array($n, $nums, true)) $nums[] = $n; }
    sort($nums); ?>
<h1>¿Eres tú?</h1>
<p>Quieren entrar a tu panel desde <strong><?= e(agent_name($l['agent'])) ?></strong>. Toca el número que ves en esa pantalla.</p>
<div class="nums"><?php foreach ($nums as $n): ?><button class="btn ghost" type="button" data-num="<?= $n ?>"><?= $n ?></button><?php endforeach; ?></div>
<button class="btn danger wide" type="button" data-no>No soy yo</button>
<p class="fine">Aprueba solo si tú abriste el panel en este momento. Si alguien te mandó este código, toca «No soy yo».</p>
<?php endif; ?>
<p class="flash err" role="alert" hidden></p>
</div>
<script src="<?= e(asset('acceso.js')) ?>"></script>
<?php gate_foot();
