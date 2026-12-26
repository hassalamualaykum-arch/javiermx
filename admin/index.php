<?php
require __DIR__ . '/../config.php';
require_login();
require __DIR__ . '/_layout.php';
require __DIR__ . '/../partials/visits.php';

$counts = [
    'Visitas hoy' => with_table(VISITS_TABLE_SQL, function () {
        $st = db()->prepare('SELECT COUNT(DISTINCT visitor) FROM visits WHERE day = ?');
        $st->execute([date('Y-m-d')]);
        return (int) $st->fetchColumn();
    }),
    'Posts'      => (int) db()->query('SELECT COUNT(*) FROM posts')->fetchColumn(),
    'Proyectos'  => (int) db()->query('SELECT COUNT(*) FROM projects')->fetchColumn(),
    'Currently'  => (int) db()->query('SELECT COUNT(*) FROM currently')->fetchColumn(),
    'Categorías' => (int) db()->query('SELECT COUNT(*) FROM categories')->fetchColumn(),
    'Etiquetas'  => (int) db()->query('SELECT COUNT(*) FROM tags')->fetchColumn(),
];
$links = [
    'Visitas hoy' => 'stats.php', 'Posts' => 'posts.php', 'Proyectos' => 'projects.php', 'Currently' => 'currently.php',
    'Categorías' => 'categories.php', 'Etiquetas' => 'tags.php',
];

$today = $counts['Visitas hoy']; unset($counts['Visitas hoy']);
$byDay = with_table(VISITS_TABLE_SQL, function () {
    $st = db()->prepare('SELECT day, COUNT(DISTINCT visitor) AS v FROM visits WHERE day >= ? GROUP BY day');
    $st->execute([date('Y-m-d', strtotime('-29 days'))]);
    return $st->fetchAll(PDO::FETCH_KEY_PAIR);
});
$days = [];
for ($i = 29; $i >= 0; $i--) { $d = date('Y-m-d', strtotime("-$i days")); $days[$d] = (int) ($byDay[$d] ?? 0); }
$top = max(1, max($days));

admin_head('Inicio');
?>
<h1 class="page">Hola, <?= e(current_user()['username']) ?></h1>
<a class="card screen today-screen" href="<?= e(url('admin/stats.php')) ?>">
<span><span class="big"><?= $today ?></span><span class="s"><?= $today === 1 ? 'visita hoy' : 'visitas hoy' ?></span></span>
<span class="mini-bars" role="img" aria-label="Visitas de los últimos 30 días"><?php foreach ($days as $d => $v): ?><i<?= $d === date('Y-m-d') ? ' class="now"' : '' ?> style="height:<?= max(2, round($v / $top * 100)) ?>%"></i><?php endforeach; ?></span>
</a>
<div class="tiles">
<?php foreach ($counts as $label => $n): ?>
<a class="card tile" href="<?= e(url('admin/' . $links[$label])) ?>"><span class="n"><?= $n ?></span><span class="k"><?= e($label) ?></span></a>
<?php endforeach; ?>
</div>
<div class="actions"><a class="btn" href="<?= e(url('admin/posts.php?action=form')) ?>">Nuevo post</a><a class="btn ghost" href="<?= e(url('admin/messages.php')) ?>">Ver mensajes</a></div>
<p class="muted">Para una nota nueva, elige primero la <a href="<?= e(url('admin/categories.php')) ?>">categoría</a>: ella decide si sale en Writing o en Blog. Los textos de la portada, el correo y las redes se cambian en <a href="<?= e(url('admin/settings.php')) ?>">Ajustes</a>.</p>
<?php admin_foot(); ?>
