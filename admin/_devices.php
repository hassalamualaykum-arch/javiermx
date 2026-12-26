<?php
/**
 * Entrar al panel con el celular: QR + huella (passkey / WebAuthn).
 *
 *  Alta:   ya dentro del panel, Dispositivos muestra un QR de un solo uso. El celular lo abre y crea su llave.
 *          Aquí solo se guarda la llave pública. Google o Apple pueden copiar la privada a otros celulares de la misma
 *          cuenta, así que además cada celular recibe un sello propio (una cookie que no se copia). Se piden los dos.
 *  Acceso: el login muestra un QR. El celular lo abre, eliges el número que ves en la computadora y firmas con la huella.
 *          Solo la sesión que pidió ese QR puede usarlo, una vez, y dura 2 minutos.
 */
require_once __DIR__ . '/../partials/common.php';

const LINK_LOGIN_SECONDS = 120;
const LINK_ALTA_SECONDS  = 300;

const DEVICES_TABLE_SQL = "CREATE TABLE IF NOT EXISTS admin_devices (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    name VARCHAR(80) NOT NULL,
    cred_hash CHAR(64) NOT NULL,
    device_hash CHAR(64) NOT NULL DEFAULT '',
    cred_id VARCHAR(1400) CHARACTER SET ascii NOT NULL,
    public_key TEXT CHARACTER SET ascii NOT NULL,
    created_at DATETIME NOT NULL,
    last_used DATETIME NULL,
    UNIQUE KEY uq_cred_device (cred_hash, device_hash),
    KEY idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

const LINKS_TABLE_SQL = "CREATE TABLE IF NOT EXISTS admin_links (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kind VARCHAR(10) NOT NULL,
    token_hash CHAR(64) NOT NULL,
    user_id INT UNSIGNED NULL,
    challenge CHAR(43) NOT NULL,
    num TINYINT UNSIGNED NOT NULL DEFAULT 0,
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    ip VARCHAR(45) NOT NULL,
    agent VARCHAR(255) NOT NULL DEFAULT '',
    created_ts INT UNSIGNED NOT NULL,
    expires_ts INT UNSIGNED NOT NULL,
    UNIQUE KEY uq_token (token_hash),
    KEY idx_ip (ip, created_ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

function b64u(string $bin): string { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function b64u_decode($s): string { return is_string($s) ? (string) base64_decode(strtr($s, '-_', '+/'), true) : ''; }

/** Dominio al que quedan atadas las llaves, y origen exacto que debe firmar el celular. */
function rp_id(): string { return preg_replace('/:\d+$/', '', strtolower($_SERVER['HTTP_HOST'] ?? '')); }
function rp_origin(): string { return (rp_id() === 'localhost' ? 'http://' : 'https://') . strtolower($_SERVER['HTTP_HOST'] ?? ''); }

const DEVICE_COOKIE = 'jm_celular';

/** Crea la tabla, o le agrega el sello por celular si es la primera versión. */
function ensure_devices(): void {
    static $done = false;
    if ($done) return;
    try {
        with_table(DEVICES_TABLE_SQL, function () { db()->query('SELECT device_hash FROM admin_devices LIMIT 1'); });
    } catch (PDOException $ex) {
        if ($ex->getCode() !== '42S22') throw $ex;
        db()->exec("ALTER TABLE admin_devices ADD COLUMN device_hash CHAR(64) NOT NULL DEFAULT '' AFTER cred_hash,
                    DROP INDEX uq_cred, ADD UNIQUE KEY uq_cred_device (cred_hash, device_hash)");
    }
    $done = true;
}

/** Deja el sello en este celular. Se renueva en cada entrada; los navegadores lo guardan 400 días como máximo. */
function seal_put(string $seal): void {
    setcookie(DEVICE_COOKIE, $seal, ['expires' => time() + 400 * 86400, 'path' => url('admin/'), 'secure' => rp_id() !== 'localhost', 'httponly' => true, 'samesite' => 'Lax']);
}
function seal_hash(): string {
    $c = $_COOKIE[DEVICE_COOKIE] ?? '';
    return is_string($c) && $c !== '' ? hash('sha256', $c) : '';
}

/** El celular que tiene esta llave y además su propio sello. */
function sealed_device(string $credHash): ?array {
    if (seal_hash() === '') return null;
    $st = db()->prepare('SELECT * FROM admin_devices WHERE cred_hash = ? AND device_hash = ?');
    $st->execute([$credHash, seal_hash()]);
    return $st->fetch() ?: null;
}

/** Celulares dados de alta de un usuario. */
function devices(int $userId): array {
    ensure_devices();
    $st = db()->prepare('SELECT * FROM admin_devices WHERE user_id = ? ORDER BY created_at DESC, id DESC');
    $st->execute([$userId]);
    return $st->fetchAll();
}

/** Crea un enlace de un solo uso. Devuelve null si esa IP ya pidió demasiados. */
function link_create(string $kind, ?int $userId = null): ?array {
    return with_table(LINKS_TABLE_SQL, function () use ($kind, $userId) {
        $now = time(); $ip = client_ip();
        db()->prepare('DELETE FROM admin_links WHERE expires_ts < ?')->execute([$now - 900]);
        $st = db()->prepare('SELECT COUNT(*) FROM admin_links WHERE ip = ? AND created_ts > ?');
        $st->execute([$ip, $now - 600]);
        if ((int) $st->fetchColumn() >= 20) return null;
        $link = ['token' => b64u(random_bytes(24)), 'challenge' => b64u(random_bytes(32)), 'num' => random_int(10, 99),
                 'seconds' => $kind === 'alta' ? LINK_ALTA_SECONDS : LINK_LOGIN_SECONDS];
        db()->prepare('INSERT INTO admin_links (kind, token_hash, user_id, challenge, num, ip, agent, created_ts, expires_ts) VALUES (?,?,?,?,?,?,?,?,?)')
            ->execute([$kind, hash('sha256', $link['token']), $userId, $link['challenge'], $link['num'], $ip,
                       mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255), $now, $now + $link['seconds']]);
        $link['id']  = (int) db()->lastInsertId();
        $link['url'] = rp_origin() . url('admin/qr.php?' . ($kind === 'alta' ? 'a=' : 'c=') . $link['token']);
        return $link;
    });
}

/** Busca un enlace vigente y sin usar por el código que trae el QR. */
function link_find(string $kind, string $token): ?array {
    return with_table(LINKS_TABLE_SQL, function () use ($kind, $token) {
        $st = db()->prepare("SELECT * FROM admin_links WHERE token_hash = ? AND kind = ? AND status = 'pending' AND expires_ts > ?");
        $st->execute([hash('sha256', $token), $kind, time()]);
        return $st->fetch() ?: null;
    });
}

/** Cambia el estado una sola vez: si dos peticiones llegan juntas, solo una gana. */
function link_move(int $id, string $from, string $to, ?int $userId = null): bool {
    $st = db()->prepare('UPDATE admin_links SET status = ?, user_id = COALESCE(?, user_id) WHERE id = ? AND status = ? AND expires_ts > ?');
    $st->execute([$to, $userId, $id, $from, time()]);
    return $st->rowCount() === 1;
}

/** ¿Lo que firmó el navegador es para este sitio, esta operación y este reto? */
function client_data_ok(string $json, string $type, string $challenge): bool {
    $d = json_decode($json, true);
    return is_array($d) && ($d['type'] ?? '') === $type && is_string($d['challenge'] ?? null)
        && hash_equals($challenge, $d['challenge']) && ($d['origin'] ?? '') === rp_origin() && empty($d['crossOrigin']);
}

/** Verifica la firma de la huella. Devuelve la llave que firmó, o null si algo no coincide. No dice en qué celular está. */
function assertion_key(array $in, string $challenge): ?array {
    $client = b64u_decode($in['client'] ?? ''); $auth = b64u_decode($in['auth'] ?? ''); $sig = b64u_decode($in['sig'] ?? '');
    if (!client_data_ok($client, 'webauthn.get', $challenge)) return null;
    if (strlen($auth) < 37 || !hash_equals(hash('sha256', rp_id(), true), substr($auth, 0, 32))) return null;
    if ((ord($auth[32]) & 0x05) !== 0x05) return null;          // presente (1) y verificado con huella, rostro o PIN (4)
    ensure_devices();
    $st = db()->prepare('SELECT d.user_id, d.cred_hash, d.cred_id, d.public_key FROM admin_devices d JOIN admin_users u ON u.id = d.user_id WHERE d.cred_hash = ? LIMIT 1');
    $st->execute([hash('sha256', b64u_decode($in['id'] ?? ''))]);
    $dev = $st->fetch() ?: null;
    if (!$dev) return null;
    return openssl_verify($auth . hash('sha256', $client, true), $sig, $dev['public_key'], OPENSSL_ALGO_SHA256) === 1 ? $dev : null;
}

/** "Chrome en Linux", a partir de lo que dice el navegador. */
function agent_name(string $ua): string {
    $b = 'Navegador'; $o = '';
    foreach (['Edg/' => 'Edge', 'OPR/' => 'Opera', 'Firefox/' => 'Firefox', 'Chrome/' => 'Chrome', 'Safari/' => 'Safari'] as $k => $n) { if (strpos($ua, $k) !== false) { $b = $n; break; } }
    foreach (['Android' => 'Android', 'iPhone' => 'iPhone', 'iPad' => 'iPad', 'Windows' => 'Windows', 'Mac OS' => 'Mac', 'Linux' => 'Linux'] as $k => $n) { if (strpos($ua, $k) !== false) { $o = $n; break; } }
    return $b . ($o ? " en $o" : '');
}
