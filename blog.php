<?php
require __DIR__ . '/config.php';
require_once __DIR__ . '/partials/blog.php';

$SECTION = $SECTION ?? 'writing';          // notes.php la cambia a 'blog'
$here    = $SECTION === 'blog' ? 'notes.php' : 'blog.php';
$only    = section_sql($SECTION);

$cat = trim($_GET['cat'] ?? '');
$tag = trim($_GET['tag'] ?? '');

$sql = "SELECT DISTINCT p.*, c.name AS cat_name, c.slug AS cat_slug
        FROM posts p
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN post_tags pt ON pt.post_id = p.id
        LEFT JOIN tags t ON t.id = pt.tag_id
        WHERE p.status = 'published'" . $only;
$params = [];
if ($cat !== '') { $sql .= ' AND c.slug = :cat'; $params[':cat'] = $cat; }
if ($tag !== '') { $sql .= ' AND t.slug = :tag'; $params[':tag'] = $tag; }
$sql .= ' ORDER BY p.created_at DESC';

$st = db()->prepare($sql);
$st->execute($params);
$posts = $st->fetchAll();

// Solo se ofrecen filtros que tienen al menos un post publicado.
$categories = db()->query(
    "SELECT c.name, c.slug, COUNT(*) AS n FROM categories c
     JOIN posts p ON p.category_id = c.id AND p.status = 'published' $only
     GROUP BY c.id, c.name, c.slug ORDER BY c.name"
)->fetchAll();
$tags = db()->query(
    "SELECT t.name, t.slug, COUNT(*) AS n FROM tags t
     JOIN post_tags pt ON pt.tag_id = t.id
     JOIN posts p ON p.id = pt.post_id AND p.status = 'published' $only
     GROUP BY t.id, t.name, t.slug ORDER BY t.name"
)->fetchAll();
$filters = [];
foreach ($categories as $c) { $filters[] = ['cat', $c['slug'], $c['name'], $cat === $c['slug']]; }
foreach ($tags as $t) {
    // Una etiqueta que se llama igual que una categoría no se repite.
    if (in_array(strtolower($t['name']), array_map(fn($c) => strtolower($c['name']), $categories), true)) continue;
    $filters[] = ['tag', $t['slug'], $t['name'], $tag === $t['slug']];
}

$heading    = $SECTION === 'blog' ? 'Blog' : 'Writing';
$intro      = $SECTION === 'blog' ? 'Short, useful notes about safety, technology and learning. No jargon.' : "What I'm building, step by step, with the code included.";
$meta_title = $heading . ' — ' . setting('site_title');
$meta_desc  = $SECTION === 'blog' ? 'Short, useful notes about online safety, everyday technology and learning.' : 'Build logs, research notes and field notes.';
$canonical  = $here;
// Las vistas filtradas por categoría/etiqueta repiten posts: que Google indexe solo el listado principal.
$noindex    = ($cat !== '' || $tag !== '');
$NAV        = $SECTION;
require __DIR__ . '/partials/header.php';
?>
<main id="top" class="wrap page">
<h1><?= e($heading) ?></h1>
<p class="lead"><?= e($intro) ?></p>
<?php if ($filters): ?>
<nav class="filters" aria-label="Filter posts">
<a href="<?= e(url($here)) ?>"<?= ($cat === '' && $tag === '') ? ' aria-current="true"' : '' ?>>All</a>
<?php foreach ($filters as [$k, $slug, $name, $on]): ?>
<a href="<?= e(url($here . '?' . $k . '=' . urlencode($slug))) ?>"<?= $on ? ' aria-current="true"' : '' ?>><?= e($name) ?></a>
<?php endforeach; ?>
</nav>
<?php endif; ?>
<?php if (!$posts): ?>
<p class="empty">No posts here yet. <a class="link" href="<?= e(url($here)) ?>">See everything</a></p>
<?php endif; ?>
<ol class="posts">
<?php foreach ($posts as $po): $cv = img_src((string) $po['cover_image']); ?>
<li>
<time datetime="<?= e(date('Y-m-d', strtotime($po['created_at']))) ?>"><?= e(date('M d Y', strtotime($po['created_at']))) ?></time>
<div>
<h2><a href="<?= e(url('post.php?slug=' . urlencode($po['slug']))) ?>"><?= e($po['title']) ?></a></h2>
<p><?= e($po['excerpt']) ?></p>
</div>
<?php if ($cv): ?><div class="thumb"><img src="<?= e($cv) ?>" alt="" loading="lazy" width="1200" height="630"></div><?php endif; ?>
</li>
<?php endforeach; ?>
</ol>
</main>
<?php require __DIR__ . '/partials/footer.php'; ?>
