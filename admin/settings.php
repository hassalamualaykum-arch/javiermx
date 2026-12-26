<?php
require __DIR__ . '/../config.php';
require_login();
require __DIR__ . '/_layout.php';

$fields = [
    'site_title'       => ['SEO — Título del sitio', 'text'],
    'site_description' => ['SEO — Descripción del sitio', 'area'],
    'hero_heading'     => ['Portada — titular', 'area'],
    'hero_lead'        => ['Sobre mí — párrafos', 'area'],
    'contact_email'    => ['Correo de contacto', 'text'],
    'location_line'    => ['Portada — línea de ubicación', 'text'],
    'github_url'       => ['URL de GitHub', 'text'],
    'linkedin_url'     => ['URL de LinkedIn', 'text'],
    'x_url'            => ['URL de X', 'text'],
    'signal_color'     => ['Color de la luz (perilla, aguja y lámpara)', 'color'],
    'portrait_image'   => ['Tu retrato (vertical 4:5, ideal 1600 × 2000, máx. 5 MB; se pone solo en blanco y negro)', 'image'],
    '_focus'           => ['Temas (sección "About me")', 'section'],
    'focus_heading'    => ['Temas — titular', 'text'],
    'focus_1_title'    => ['Tema 1 — título', 'text'],
    'focus_1_desc'     => ['Tema 1 — descripción', 'area'],
    'focus_2_title'    => ['Tema 2 — título', 'text'],
    'focus_2_desc'     => ['Tema 2 — descripción', 'area'],
    'focus_3_title'    => ['Tema 3 — título', 'text'],
    'focus_3_desc'     => ['Tema 3 — descripción', 'area'],
    'focus_4_title'    => ['Tema 4 — título', 'text'],
    'focus_4_desc'     => ['Tema 4 — descripción', 'area'],
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_verify();
    $up = db()->prepare('INSERT INTO settings (skey, svalue) VALUES (?, ?) ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)');
    foreach ($fields as $key => [, $type]) {
        if ($type === 'section') { continue; }
        $val = trim($_POST[$key] ?? '');
        if ($type === 'image') { $val = handle_image($key . '_file', $val); }
        $up->execute([$key, $val]);
    }
    flash('Ajustes guardados.');
    redirect(url('admin/settings.php'));
}

$s = settings();
admin_head('Ajustes');
?>
<h1 class="page">Ajustes</h1>
<form method="post" enctype="multipart/form-data" class="card" style="max-width:720px;">
<?= csrf_field() ?>
<?php foreach ($fields as $key => [$label, $type]): $val = $s[$key] ?? setting_defaults()[$key] ?? ($key === 'signal_color' ? '#FFB31A' : ''); ?>
<?php if ($type === 'section'): ?>
<h2 style="font-size:17px;margin:34px 0 0;padding-top:20px;border-top:1px solid var(--line);"><?= e($label) ?></h2>
<?php continue; endif; ?>
<label class="f" for="<?= e($key) ?>"><?= e($label) ?></label>
<?php if ($type === 'area'): ?>
<textarea class="in" id="<?= e($key) ?>" name="<?= e($key) ?>" rows="2"><?= e($val) ?></textarea>
<?php elseif ($type === 'image'): ?>
<input class="in" id="<?= e($key) ?>" name="<?= e($key) ?>" value="<?= e($val) ?>" placeholder="Pega un link o sube un archivo aquí abajo">
<input class="in" style="margin-top:8px" name="<?= e($key) ?>_file" type="file" accept="image/*" aria-label="Subir retrato">
<?php if ($val !== ''): ?><div style="margin-top:10px"><img class="thumb" style="width:120px;height:120px" src="<?= e(img_src($val)) ?>" alt=""></div><?php endif; ?>
<?php elseif ($type === 'color'): ?>
<input class="in" id="<?= e($key) ?>" name="<?= e($key) ?>" type="text" value="<?= e($val) ?>" placeholder="#FFB31A" style="max-width:180px">
<?php else: ?>
<input class="in" id="<?= e($key) ?>" name="<?= e($key) ?>" value="<?= e($val) ?>">
<?php endif; ?>
<?php endforeach; ?>
<div class="actions"><button class="btn">Guardar ajustes</button></div>
</form>
<?php admin_foot(); ?>
