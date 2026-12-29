<?php
require __DIR__ . '/config.php';

$slug = trim($_GET['slug'] ?? '');
$st = db()->prepare(
    "SELECT p.*, c.name AS cat_name, c.slug AS cat_slug
     FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.status = 'published' LIMIT 1"
);
$st->execute([$slug]);
$post = $st->fetch();

if (!$post) {
    http_response_code(404);
    $meta_title = 'Not found — ' . setting('site_title');
    $meta_desc = '';
    $noindex = true;
    require __DIR__ . '/partials/header.php';
    echo '<main id="top" class="wrap page"><h1>This post does not exist</h1><p class="lead">The link may be old or mistyped. <a class="link" href="' . e(url('blog.php')) . '">See all writing</a></p></main>';
    require __DIR__ . '/partials/footer.php';
    exit;
}

$tt = db()->prepare(
    'SELECT t.name, t.slug FROM tags t
     JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = ? ORDER BY t.name'
);
$tt->execute([(int) $post['id']]);
$ptags = $tt->fetchAll();

require_once __DIR__ . '/partials/seo.php';
$cover = img_src($post['cover_image']);
$meta_title = ($post['seo_title'] ?: $post['title']) . ' — ' . SITE_NAME;
$meta_desc  = $post['seo_description'] ?: $post['excerpt'];
if ($meta_desc === '') {
    // Sin extracto: usa el inicio del texto del post (sin HTML) como descripción.
    $plain = trim(preg_replace('/\s+/', ' ', strip_tags(render_body($post['body']))));
    $meta_desc = preg_match('/^.{156}/su', $plain) && preg_match('/^.{0,152}/su', $plain, $cut)
        ? rtrim($cut[0]) . '…' : $plain;
}
$og_image   = $cover;
$og_type    = 'article';
$track_post_id = (int) $post['id'];
$canonical  = 'post.php?slug=' . urlencode($post['slug']);
// Fechas para Google: nunca en el futuro, y la de cambio nunca antes que la de publicación
$pub = min(time(), strtotime($post['created_at']));
$mod = max($pub, min(time(), strtotime($post['updated_at'] ?? $post['created_at'])));
$og_dates = [date(DATE_ATOM, $pub), date(DATE_ATOM, $mod)];
$og_alt   = $cover ? $post['title'] : '';
$og_size  = $cover && !preg_match('#^https?://#i', $post['cover_image']) ? (@getimagesize(__DIR__ . '/' . ltrim($post['cover_image'], '/')) ?: null) : null;
$json_ld = [
    '@type'            => 'BlogPosting',
    'headline'         => $post['title'],
    'description'      => $meta_desc,
    'datePublished'    => $og_dates[0],
    'dateModified'     => $og_dates[1],
    'mainEntityOfPage' => abs_url($canonical),
    'url'              => abs_url($canonical),
    'author'           => ['@type' => 'Person', 'name' => 'Javier', 'url' => abs_url()],
    'publisher'        => ['@type' => 'Person', 'name' => 'Javier', 'url' => abs_url()],
    'inLanguage'       => 'en',
];
if ($cover) { $json_ld['image'] = abs_url($cover); }
if ($post['cat_name']) { $json_ld['articleSection'] = $post['cat_name']; }
if ($ptags) { $json_ld['keywords'] = implode(', ', array_column($ptags, 'name')); }
require_once __DIR__ . '/partials/blog.php';
$NAV  = in_array((int) $post['category_id'], blog_category_ids(), true) ? 'blog' : 'writing';
$here = $NAV === 'blog' ? 'notes.php' : 'blog.php';
// Ruta de la página (Inicio > sección > post): Google la muestra en lugar de la dirección larga
$json_ld = ['@context' => 'https://schema.org', '@graph' => [$json_ld, ['@type' => 'BreadcrumbList', 'itemListElement' => [
    ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => abs_url()],
    ['@type' => 'ListItem', 'position' => 2, 'name' => $NAV === 'blog' ? 'Blog' : 'Writing', 'item' => abs_url($here)],
    ['@type' => 'ListItem', 'position' => 3, 'name' => $post['title']],
]]]];
$only = section_sql($NAV);   // anterior y siguiente, dentro de la misma sección

// Post anterior y siguiente, para seguir leyendo la serie.
$nb = function (string $op, string $dir) use ($post, $only) {
    $st = db()->prepare("SELECT p.title, p.slug FROM posts p WHERE p.status = 'published' $only
        AND (p.created_at $op ? OR (p.created_at = ? AND p.id $op ?)) ORDER BY p.created_at $dir, p.id $dir LIMIT 1");
    $st->execute([$post['created_at'], $post['created_at'], (int) $post['id']]);
    return $st->fetch();
};
$older = $nb('<', 'DESC');
$newer = $nb('>', 'ASC');
require __DIR__ . '/partials/header.php';
?>
<main id="top" class="wrap">
<article class="article">
<header>
<h1><?= e($post['title']) ?></h1>
<p class="meta"><time datetime="<?= e(date('Y-m-d', strtotime($post['created_at']))) ?>"><?= e(date('F j, Y', strtotime($post['created_at']))) ?></time><?php if ($post['cat_name']): ?> in <a class="link" href="<?= e(url($here . '?cat=' . urlencode($post['cat_slug']))) ?>"><?= e($post['cat_name']) ?></a><?php endif; ?></p>
</header>
<?php if ($cover): ?><img class="cover" src="<?= e($cover) ?>" alt="<?= e($post['title']) ?>" width="<?= (int) ($og_size[0] ?? 1200) ?>" height="<?= (int) ($og_size[1] ?? 630) ?>" fetchpriority="high"><?php endif; ?>
<div class="body">
<?= format_body($post['body']) /* texto simple o HTML del autor + bloques ``` de código */ ?>
</div>
<?php $demo = $post['demo_url'] ?? ''; if ($demo !== ''): $demoAbs = abs_url($demo); ?>
<aside class="demo">
<div>
<h2>Try it on your phone</h2>
<?php if (($post['demo_note'] ?? '') !== ''): ?><p><?= e($post['demo_note']) ?></p><?php endif; ?>
<a class="key key-read" href="<?= e($demoAbs) ?>" target="_blank" rel="noopener">Open the demo</a>
</div>
<div class="demo-qr" data-url="<?= e($demoAbs) ?>" role="img" aria-label="QR code that opens the demo on your phone"></div>
</aside>
<script src="<?= e(asset('vendor/qrcode.js')) ?>" defer></script>
<?php endif; ?>
<?php if ($ptags): ?>
<p class="tags">Tagged <?php foreach ($ptags as $t): ?><a class="link" href="<?= e(url($here . '?tag=' . urlencode($t['slug']))) ?>"><?= e($t['name']) ?></a> <?php endforeach; ?></p>
<?php endif; ?>
<?php if ($older || $newer): ?>
<nav class="more" aria-label="More posts">
<?php if ($older): ?><a href="<?= e(url('post.php?slug=' . urlencode($older['slug']))) ?>"><span>Previous</span><?= e($older['title']) ?></a><?php endif; ?>
<?php if ($newer): ?><a href="<?= e(url('post.php?slug=' . urlencode($newer['slug']))) ?>"><span>Next</span><?= e($newer['title']) ?></a><?php endif; ?>
</nav>
<?php endif; ?>
</article>
</main>
<script src="<?= e(asset('vendor/highlight.min.js')) ?>" defer></script>
<script src="<?= e(asset('post.js')) ?>" defer></script>
<?php require __DIR__ . '/partials/footer.php'; ?>
