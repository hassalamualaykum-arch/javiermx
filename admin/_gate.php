<?php
/** Tarjeta de acceso: la usan el login y la página que abre el celular. */
require_once __DIR__ . '/../partials/format.php';

function gate_head(string $title): void { ?><!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?> · Panel javiermx</title>
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#E3E5E7">
<link rel="icon" href="<?= e(url('favicon.ico?v=2')) ?>" sizes="48x48">
<link rel="icon" href="<?= e(url('favicon.svg?v=2')) ?>" type="image/svg+xml">
<link rel="stylesheet" href="<?= e(asset('admin.css')) ?>">
</head>
<body class="gate-page">
<main class="gate">
<div class="gate-face" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="22" r="12"/><path d="M11 54c1-13 10-20 21-20s20 7 21 20"/></svg></div>
<?php }

function gate_foot(): void { ?>
</main>
</body>
</html>
<?php }
