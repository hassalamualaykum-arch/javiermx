<?php
/**
 * Lugares (tabla currently): datos extra de cada foto.
 * Las columnas region, year y focus se crean solas la primera vez que abres "Currently" en el panel.
 * Mientras tanto, el sitio usa estos datos iniciales.
 */

/** ciudad en minúsculas => [nombre corregido, región, qué parte de la foto se ve: 0 arriba, 100 abajo] */
const PLACE_SEEDS = [
    'san francisco' => ['San Francisco', 'California, USA', 45],
    'minesota'      => ['Minnesota', 'USA', 42],
    'minnesota'     => ['Minnesota', 'USA', 42],
    'la'            => ['LA', 'California, USA', 50],
    'montreal'      => ['Montreal', 'Quebec, Canada', 50],
    'portlan'       => ['Portland', '', 42],
    'rosarito'      => ['Rosarito', 'Baja California, Mexico', 45],
    'bacalar'       => ['Bacalar', 'Quintana Roo, Mexico', 38],
    'morelia'       => ['Morelia', 'Michoacán, Mexico', 14],
    'toronto'       => ['Toronto', 'Ontario, Canada', 60],
];

function place_info(array $c): array {
    $seed = PLACE_SEEDS[mb_strtolower(trim((string) $c['city']))] ?? [$c['city'], '', 42];
    return [
        'city'   => $seed[0],
        'region' => trim((string) ($c['region'] ?? $seed[1])),
        'year'   => trim((string) ($c['year'] ?? '')),
        'focus'  => max(0, min(100, (int) ($c['focus'] ?? $seed[2]))),
        'note'   => trim((string) $c['note']),
        'image'  => img_src((string) $c['image']),
        'is_now' => (int) $c['is_now'],
    ];
}

/** Crea las columnas nuevas si faltan y las llena con los datos iniciales. No borra nada. */
function ensure_place_columns(): void {
    $have = array_column(db()->query('SHOW COLUMNS FROM currently')->fetchAll(), 'Field');
    if (in_array('focus', $have, true)) return;
    if (!in_array('region', $have, true)) db()->exec("ALTER TABLE currently ADD COLUMN region VARCHAR(120) NOT NULL DEFAULT ''");
    if (!in_array('year', $have, true))   db()->exec("ALTER TABLE currently ADD COLUMN year VARCHAR(20) NOT NULL DEFAULT ''");
    db()->exec('ALTER TABLE currently MODIFY note VARCHAR(400) NULL');
    db()->exec('ALTER TABLE currently ADD COLUMN focus TINYINT UNSIGNED NOT NULL DEFAULT 42');
    $up = db()->prepare('UPDATE currently SET city = ?, region = ?, focus = ? WHERE id = ?');
    foreach (db()->query('SELECT id, city FROM currently')->fetchAll() as $r) {
        $s = PLACE_SEEDS[mb_strtolower(trim((string) $r['city']))] ?? null;
        if ($s) $up->execute([$s[0], $s[1], $s[2], $r['id']]);
    }
}
