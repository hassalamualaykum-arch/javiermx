<?php
/** Requiere config.php ya incluido. */

/** Genera un slug único en una tabla (nombres de tabla son internos, no del usuario). */
function unique_slug(string $table, string $base, int $excludeId = 0): string {
    $allowed = ['categories', 'tags', 'posts', 'projects'];
    if (!in_array($table, $allowed, true)) { return $base; }
    $slug = $base; $i = 2;
    $sql = "SELECT COUNT(*) FROM `$table` WHERE slug = ? AND id <> ?";
    $st = db()->prepare($sql);
    while (true) {
        $st->execute([$slug, $excludeId]);
        if ((int) $st->fetchColumn() === 0) { return $slug; }
        $slug = $base . '-' . $i;
        $i++;
    }
}

/** Menú del panel, por grupos. */
function admin_menu(): void {
    $groups = [
        ''          => ['index.php' => 'Inicio', 'stats.php' => 'Estadísticas', 'messages.php' => 'Mensajes'],
        'Contenido' => ['posts.php' => 'Posts', 'projects.php' => 'Proyectos', 'currently.php' => 'Currently', 'categories.php' => 'Categorías', 'tags.php' => 'Etiquetas'],
        'Tienda'    => ['shop.php' => 'Productos', 'sales.php' => 'Ventas'],
        'Cuenta'    => ['settings.php' => 'Ajustes', 'devices.php' => 'Dispositivos'],
    ];
    $here = basename($_SERVER['PHP_SELF']);
    foreach ($groups as $title => $links) {
        echo '<div class="side-group">' . ($title !== '' ? '<p>' . e($title) . '</p>' : '');
        foreach ($links as $file => $label) {
            echo '<a href="' . e(url('admin/' . $file)) . '"' . ($file === $here ? ' aria-current="page"' : '') . '>' . e($label) . '</a>';
        }
        echo '</div>';
    }
    echo '<div class="side-group side-end"><a href="' . e(url('')) . '" target="_blank" rel="noopener">Ver sitio</a>'
       . '<a href="' . e(url('admin/logout.php')) . '">Salir (' . e(current_user()['username'] ?? '') . ')</a></div>';
}

function admin_head(string $title): void {
    require_once __DIR__ . '/../partials/format.php';
    ?><!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title) ?> · Panel javiermx</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#E3E5E7">
<link rel="icon" href="<?= e(url('favicon.ico?v=2')) ?>" sizes="48x48">
<link rel="icon" href="<?= e(url('favicon.svg?v=2')) ?>" type="image/svg+xml">
<link rel="stylesheet" href="<?= e(asset('admin.css')) ?>">
</head>
<body>
<div class="desk">
<aside class="side">
<a class="brand" href="<?= e(url('admin/index.php')) ?>">javiermx</a>
<nav class="side-nav" aria-label="Panel"><?php admin_menu(); ?></nav>
<details class="side-sm"><summary>Menú</summary><nav aria-label="Panel, pantallas chicas"><?php admin_menu(); ?></nav></details>
</aside>
<main class="adm">
<?php foreach (take_flashes() as $f): ?>
<div class="flash <?= e($f['type']) ?>" role="status"><?= e($f['msg']) ?></div>
<?php endforeach; ?>
<?php
}

function admin_foot(): void {
    echo "</main></div></body></html>";
}
