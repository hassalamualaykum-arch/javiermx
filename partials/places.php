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

/**
 * Dónde va cada cinta: [x %, y %, giro, x % en celular, y % en celular] y cuántas caben a la vez.
 * Hasta 12 lugares: cintas grandes. De 13 a 16: un poco más chicas. Más de 16: 15 por grupo y una cinta "More places".
 */
function tape_layout(int $total): array {
    if ($total <= 12) {
        return [[
            [63, 9, -5, 23, 3],    [80, 5, 3, 64, 2.5],   [93, 14, -4, 84, 12],  [62, 25, 4, 13, 20],
            [92.5, 32, 5, 85, 30], [63.5, 41, -3, 17, 37], [92, 51, -6, 84, 49], [63, 58, 5, 16, 55],
            [92.5, 69, 4, 85, 67], [64, 75, -5, 17, 73],  [91.5, 86, -3, 84, 84], [65, 91, 3, 18, 89],
        ], 12];
    }
    $spots = [
        [63, 5, -4, 22, 2],     [79.5, 3, 3, 64, 1.5],  [93, 8, -4, 83, 11],    [62, 17, 3, 17, 14],
        [92.5, 20, 4, 84, 23],  [63.5, 29, -4, 19, 26], [93, 32, -3, 83, 35],   [62, 41, 4, 16, 38],
        [92, 44, 5, 84, 47],    [63.5, 53, -3, 19, 50], [92.5, 56, -5, 83, 59], [62.5, 65, 5, 17, 62],
        [92.5, 68, 3, 84, 71],  [63.5, 77, -4, 19, 74], [92, 80, -4, 83, 83],   [64, 90, 3, 22, 87],
    ];
    return [$spots, $total <= 16 ? 16 : 15];
}
