<?php
/**
 * Espera: $meta_title, $meta_desc.
 * Opcionales: $ON_HOME (bool), $og_image (url), $canonical (ruta, ej. "blog.php"),
 *             $og_type ("website" | "article"), $json_ld (array → JSON-LD para Google), $noindex (bool),
 *             $NAV ("writing" | "blog" | "store") para marcar la página actual en el menú.
 */
require_once __DIR__ . '/seo.php';
require_once __DIR__ . '/visits.php';
require_once __DIR__ . '/format.php';
track_visit(isset($track_post_id) ? (int) $track_post_id : null);
$meta_title = $meta_title ?? setting('site_title', 'javiermx');
$meta_desc  = $meta_desc  ?? setting('site_description', '');
$ON_HOME    = $ON_HOME ?? false;
$NAV        = $NAV ?? '';
$og_image   = isset($og_image) && $og_image !== '' ? abs_url($og_image) : '';
$canonical  = isset($canonical) ? abs_url($canonical) : '';
$og_type    = $og_type ?? 'website';
$json_ld    = $json_ld ?? null;
$noindex    = $noindex ?? false;
$signal     = setting('signal_color', '#FFB31A');
if (!preg_match('/^#[0-9a-f]{3,8}$/i', $signal)) { $signal = '#FFB31A'; }
$anchor = function (string $id) use ($ON_HOME) {
    return $ON_HOME ? '#' . $id : url('') . '#' . $id;
};
$menu = [
    [url('blog.php'), 'Writing', $NAV === 'writing'],
    [url('notes.php'), 'Blog', $NAV === 'blog'],
    [$anchor('focus'), 'About', false],
    [$anchor('projects'), 'Work', false],
    [$anchor('currently'), 'Places', false],
    [url('store.php'), 'Store', $NAV === 'store'],
    [$anchor('contact'), 'Contact', false],
];
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($meta_title) ?></title>
<meta name="description" content="<?= e($meta_desc) ?>">
<meta name="robots" content="<?= $noindex ? 'noindex, follow' : 'max-image-preview:large, max-snippet:-1' ?>">
<?php if ($canonical): ?><link rel="canonical" href="<?= e($canonical) ?>">
<meta property="og:url" content="<?= e($canonical) ?>">
<?php endif; ?>
<meta property="og:site_name" content="<?= e(SITE_NAME) ?>">
<meta property="og:type" content="<?= e($og_type) ?>">
<?php if (!empty($og_dates)): ?><meta property="article:published_time" content="<?= e($og_dates[0]) ?>">
<meta property="article:modified_time" content="<?= e($og_dates[1]) ?>">
<?php endif; ?>
<meta property="og:title" content="<?= e($meta_title) ?>">
<meta property="og:description" content="<?= e($meta_desc) ?>">
<?php if ($og_image): ?><meta property="og:image" content="<?= e($og_image) ?>">
<meta name="twitter:image" content="<?= e($og_image) ?>">
<?php if (!empty($og_size)): ?><meta property="og:image:width" content="<?= (int) $og_size[0] ?>">
<meta property="og:image:height" content="<?= (int) $og_size[1] ?>">
<?php endif; ?>
<?php if (!empty($og_alt)): ?><meta property="og:image:alt" content="<?= e($og_alt) ?>">
<?php endif; ?>
<?php endif; ?>
<meta name="twitter:card" content="<?= $og_image ? 'summary_large_image' : 'summary' ?>">
<meta name="twitter:title" content="<?= e($meta_title) ?>">
<meta name="twitter:description" content="<?= e($meta_desc) ?>">
<meta name="google-site-verification" content="O6NqFELxwcIkl7ryo9Wbw0rE-6LiETVcy3yAKBpg-Ps">
<link rel="icon" href="<?= e(url('favicon.ico?v=2')) ?>" sizes="48x48">
<link rel="icon" href="<?= e(url('favicon.svg?v=2')) ?>" type="image/svg+xml">
<link rel="apple-touch-icon" href="<?= e(url('apple-touch-icon.png?v=2')) ?>">
<link rel="manifest" href="<?= e(url('site.webmanifest')) ?>">
<meta name="theme-color" content="#E3E5E7">
<?php if ($json_ld): ?><script type="application/ld+json"><?= json_encode($json_ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?></script>
<?php endif; ?>
<link rel="preload" href="<?= e(url('assets/fonts/host-grotesk.woff2')) ?>" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?= e(url('assets/fonts/doto.woff2')) ?>" as="font" type="font/woff2" crossorigin>
<script>(function (h) {
  h.className = 'js';
<?php if ($ON_HOME): ?>
  // Apertura de píxeles: una sola vez por visita, y nunca si la persona pidió menos movimiento
  try { if (!sessionStorage.seen && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) { sessionStorage.seen = 1; h.className += ' opening'; } } catch (e) {}
<?php endif; ?>
})(document.documentElement);</script>
<style>
<?php foreach ([['host-grotesk.woff2', 'Host Grotesk', '300 800', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
                ['host-grotesk-ext.woff2', 'Host Grotesk', '300 800', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0'],
                ['doto.woff2', 'Doto', '100 900', 'U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20AC'],
                ['jetbrains-mono.woff2', 'JetBrains Mono', '100 800', 'U+0000-00FF,U+2000-206F']] as [$f, $fam, $w, $r]): ?>
@font-face{font-family:'<?= $fam ?>';src:url('<?= e(url('assets/fonts/' . $f)) ?>') format('woff2');font-weight:<?= $w ?>;font-display:swap;unicode-range:<?= $r ?>}
<?php endforeach; ?>
<?php $__css = __DIR__ . '/../assets/site.css'; if (is_file($__css)) { readfile($__css); } ?>
:root{--signal:<?= e($signal) ?>;}
body::after{background-image:url('<?= e(asset('grain.png')) ?>')}
.scene::after,.slab::after,.atlas::before{background-image:url('<?= e(asset('film.png')) ?>')}
.print-photo::after{background-image:url('<?= e(asset('grain-photo.png')) ?>')}
</style>
</head>
<body>
<a class="skip" href="#top">Skip to content</a>
<header class="nav wrap">
<div class="nav-in">
<a href="<?= e(url('')) ?>" class="brand">javiermx</a>
<nav class="menu" aria-label="Main">
<?php foreach ($menu as [$href, $label, $on]): ?>
<a href="<?= e($href) ?>"<?= $on ? ' aria-current="page"' : '' ?>><?= e($label) ?></a>
<?php endforeach; ?>
</nav>
<details class="menu-sm">
<summary>Menu</summary>
<nav aria-label="Main, small screens">
<?php foreach ($menu as [$href, $label, $on]): ?>
<a href="<?= e($href) ?>"<?= $on ? ' aria-current="page"' : '' ?>><?= e($label) ?></a>
<?php endforeach; ?>
</nav>
</details>
</div>
</header>
