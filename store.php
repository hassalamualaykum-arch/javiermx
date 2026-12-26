<?php
/**
 * store.php — tienda pública de javiermx.com
 *
 * Ubicación:  public_html/store.php   (súbelo también a tu repositorio: no lleva secretos)
 * Catálogo:   ../private_files/products.json   (lo edita el panel: admin/shop.php)
 *
 * Muestra los productos activos en dos secciones (digitales y físicos).
 * Cada botón "Buy" lleva al Payment Link de Stripe del producto.
 */
require __DIR__ . '/config.php';

// ---------- cargar el catálogo (products.json, que edita el panel admin/shop.php) ----------
require_once __DIR__ . '/partials/catalog.php';
$products = catalog_load();

// ---------- helpers ----------
function store_is_buy_link($u): bool
{
    return is_string($u) && preg_match('#^https://buy\.stripe\.com/[A-Za-z0-9_\-]+$#', $u) === 1 && stripos($u, 'PEGA_AQUI') === false;
}

function store_price(array $p): string
{
    $amount = (float) ($p['price'] ?? 0);
    $cur    = strtoupper((string) ($p['currency'] ?? 'CAD'));
    return '$' . number_format($amount, 2) . ' ' . $cur;
}

function store_img(array $p): string
{
    $img = trim((string) ($p['image'] ?? ''));
    if ($img === '') {
        return '';
    }
    return img_src($img); // link https:// o archivo local (uploads/…), igual que en el resto del sitio
}

// ---------- agrupar por tipo ----------
$groups   = ['digital' => [], 'physical' => []];
$testMode = false;

foreach ($products as $p) {
    if (!is_array($p) || ($p['active'] ?? true) === false) {
        continue;
    }
    if (trim((string) ($p['name'] ?? '')) === '') {
        continue;
    }
    $type = (($p['type'] ?? '') === 'physical') ? 'physical' : 'digital';
    $groups[$type][] = $p;

    if (store_is_buy_link($p['link'] ?? '') && strpos($p['link'], '/test_') !== false) {
        $testMode = true;
    }
}

$sections = [
    'digital'  => ['Digital',  'Download right after payment.'],
    'physical' => ['Hardware', 'Circuits and kits for your Arduino projects.'],
];

$meta_title = 'Store — ' . setting('site_title');
$meta_desc  = 'Digital guides, code and hardware kits.';
$canonical  = 'store.php';
$noindex    = $testMode; // mientras sea modo prueba, que Google no lo indexe
$NAV        = 'store';
require __DIR__ . '/partials/header.php';
?>
<main id="top" class="wrap page">
<h1>Store</h1>
<p class="lead">Guides, code and hardware from my workshop.</p>

<?php if ($testMode): ?>
<p class="notice">This store is in test mode, so no real charges are made. Pay with card 4242 4242 4242 4242, any future date and any CVC.</p>
<?php endif; ?>

<?php if (!$groups['digital'] && !$groups['physical']): ?>
<p class="empty">The store is opening soon.</p>
<?php endif; ?>

<?php foreach ($sections as $type => [$title, $lead]): if (!$groups[$type]) { continue; } ?>
<section class="shelf" id="<?= e($type) ?>">
<h2><?= e($title) ?></h2>
<p><?= e($lead) ?></p>
<div class="products">
<?php foreach ($groups[$type] as $p):
    $img  = store_img($p);
    $link = $p['link'] ?? '';
    $tags = is_array($p['tags'] ?? null) ? $p['tags'] : [];
?>
<article class="product">
<?php if ($img !== ''): ?><div class="product-img"><img src="<?= e($img) ?>" alt="" loading="lazy"></div><?php endif; ?>
<h3><?= e($p['name']) ?></h3>
<?php if (trim((string) ($p['summary'] ?? '')) !== ''): ?><p><?= e($p['summary']) ?></p><?php endif; ?>
<?php if ($tags): ?><p class="kind"><?= e(implode(', ', array_map('strval', $tags))) ?></p><?php endif; ?>
<div class="product-foot">
<span class="price"><?= e(store_price($p)) ?></span>
<?php if (store_is_buy_link($link)): ?>
<a class="btn" href="<?= e($link) ?>" rel="noopener" aria-label="Buy <?= e($p['name']) ?>">Buy</a>
<?php else: ?>
<span class="soon">Coming soon</span>
<?php endif; ?>
</div>
</article>
<?php endforeach; ?>
</div>
</section>
<?php endforeach; ?>

<p class="after">Questions before you buy? <a class="link" href="<?= e(url('') . '#contact') ?>">Get in touch</a></p>
</main>
<?php require __DIR__ . '/partials/footer.php'; ?>
