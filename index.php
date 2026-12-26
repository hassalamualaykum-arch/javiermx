<?php
require __DIR__ . '/config.php';
require_once __DIR__ . '/partials/common.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['do'] ?? '') === 'contact_send') {
    csrf_verify();
    $name     = trim($_POST['name'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $message  = trim($_POST['message'] ?? '');
    $honeypot = trim($_POST['website'] ?? '');
    $ip       = client_ip();

    if ($honeypot === '') {
        if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            flash('Please check the form: it needs your name, a valid email and a message.', 'err');
        } else {
            $blocked = db()->prepare(
                'SELECT COUNT(*) FROM blocked_senders WHERE (type = "email" AND value = ?) OR (type = "ip" AND value = ?)'
            );
            $blocked->execute([$email, $ip]);
            $recent = db()->prepare(
                'SELECT COUNT(*) FROM contact_messages WHERE ip_address = ? AND created_at > (NOW() - INTERVAL 1 MINUTE)'
            );
            $recent->execute([$ip]);

            if ((int) $blocked->fetchColumn() > 0) {
                // Remitente bloqueado: no revelamos el bloqueo, se comporta como un envío exitoso.
            } elseif ((int) $recent->fetchColumn() > 0) {
                flash('You just sent a message. Wait a minute before sending another one.', 'err');
            } else {
                db()->prepare('INSERT INTO contact_messages (name, email, message, ip_address) VALUES (?, ?, ?, ?)')
                    ->execute([$name, $email, $message, $ip]);
                flash('Message sent. Thanks, I will reply soon.');
            }
        }
    }
    redirect(url() . '#contact');
}

$projects = db()->query('SELECT * FROM projects ORDER BY sort_order, id')->fetchAll();
$currently = db()->query('SELECT * FROM currently ORDER BY sort_order, id')->fetchAll();
$posts = db()->query(
    "SELECT p.*, c.name AS cat_name FROM posts p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.status = 'published'
     ORDER BY p.created_at DESC, p.id DESC LIMIT 7"
)->fetchAll();

require_once __DIR__ . '/partials/format.php';

// Los proyectos de relleno ("[ Project name ]") no se muestran hasta que les pongas nombre.
$projects = array_values(array_filter($projects, fn($p) => !preg_match('/^\W*project name\W*$/i', $p['title'])));

// Si todas las fotos tienen la misma nota ("Home base."), solo se muestra en la ciudad actual.
$sameNote = count($currently) > 1 && count(array_unique(array_column($currently, 'note'))) === 1;
$places = array_values(array_filter($currently, fn($c) => img_src((string) $c['image']) !== ''));
$active = 0;
foreach ($places as $i => $c) { if ($c['is_now']) $active = $i; }

$socials = array_filter([
    'GitHub'   => real_link(setting('github_url')),
    'LinkedIn' => real_link(setting('linkedin_url')),
    'X'        => real_link(setting('x_url')),
]);

$meta_title = setting('site_title');
$meta_desc  = setting('site_description');
$ON_HOME = true;
$canonical = '';   // la portada canónica es https://javiermx.com/ (no /index.php)
$json_ld = [
    '@context' => 'https://schema.org',
    '@type'    => 'WebSite',
    'name'     => setting('site_title'),
    'url'      => 'https://javiermx.com/',
    'author'   => ['@type' => 'Person', 'name' => 'Javier', 'url' => 'https://javiermx.com/'],
];
require __DIR__ . '/partials/header.php';
?>
<main id="top">

<section class="intro wrap">
<canvas class="drift" aria-hidden="true"></canvas>
<h1><?= e(setting('hero_heading')) ?></h1>
<p class="lamp"><?= e(setting('location_line')) ?></p>
</section>

<!-- SINTONIZADOR: la perilla enfoca un post. Sin JavaScript queda como lista normal. -->
<section class="wrap" id="writing" aria-label="Latest writing">
<?php if (!$posts): ?>
<p class="empty">The first post is on its way.</p>
<?php else: $first = $posts[0]; ?>
<div class="tuner">
<div class="screen">
<div class="readout" aria-hidden="true"><span data-date><?= e(strtoupper(date('M d Y', strtotime($first['created_at'])))) ?></span><span data-count>1/<?= count($posts) ?></span></div>
<div class="dial-window">
<ol class="titles">
<?php foreach ($posts as $po): ?>
<li><a href="<?= e(url('post.php?slug=' . urlencode($po['slug']))) ?>" data-date="<?= e(strtoupper(date('M d Y', strtotime($po['created_at'])))) ?>" data-excerpt="<?= e($po['excerpt']) ?>"><?= e($po['title']) ?></a></li>
<?php endforeach; ?>
</ol>
</div>
<p class="excerpt" data-excerpt-out><?= e($first['excerpt']) ?></p>
<div class="scale" aria-hidden="true"><i class="needle"></i></div>
</div>
<div class="deck">
<div class="knob-seat"><div class="knob" role="slider" tabindex="0" aria-label="Tune to a post" aria-valuemin="1" aria-valuemax="<?= count($posts) ?>" aria-valuenow="1" aria-valuetext="<?= e($first['title']) ?>"><i></i></div></div>
<div class="keys">
<button type="button" class="key" data-step="-1" aria-label="Newer post"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button>
<button type="button" class="key" data-step="1" aria-label="Older post"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
</div>
<a class="key key-read" data-read href="<?= e(url('post.php?slug=' . urlencode($first['slug']))) ?>">Read post</a>
</div>
</div>
<p class="after"><a class="link" href="<?= e(url('blog.php')) ?>">See all writing</a></p>
<?php endif; ?>
</section>

<section class="section wrap" id="focus">
<h2>About me</h2>
<div class="say">
<?php foreach (preg_split('/\R+/', trim(setting('hero_lead'))) as $par): if (trim($par) === '') continue; ?>
<p><?= e(trim($par)) ?></p>
<?php endforeach; ?>
</div>
<?php
// Retrato: se sube en Ajustes. Mientras no haya uno, se usa una foto que ya está en el sitio.
$portrait = trim(setting('portrait_image'));
$temp = $portrait === '';
$portrait = img_src($temp ? 'uploads/326f5798a0ebb851.jpg' : $portrait);
?>
<div class="viewer">
<div class="viewer-deck">
<h3><?= e(setting('focus_heading')) ?></h3>
<?php for ($i = 1; $i <= 4; $i++): if (trim(setting("focus_{$i}_title")) === '') continue; ?>
<div class="topic" data-shape="<?= $i ?>">
<h4><button type="button"><i></i><span><?= e(setting("focus_{$i}_title")) ?></span></button></h4>
<div class="topic-text"><p><strong aria-hidden="true"><?= e(setting("focus_{$i}_title")) ?></strong><?= e(setting("focus_{$i}_desc")) ?></p></div>
</div>
<?php endfor; ?>
</div>
<div class="bezel">
<div class="portrait<?= $temp ? ' temp' : '' ?>" data-on="1">
<?php foreach ([1, 2, 3, 4] as $w): /* cuatro ventanas a la misma foto: la del tema elegido se enfoca */ ?>
<div class="pane pane-<?= $w ?>"><div class="photo"><img src="<?= e($portrait) ?>" alt="<?= $w === 1 ? 'Portrait of Javier' : '' ?>" loading="lazy"></div></div><i class="rim rim-<?= $w ?>"></i>
<?php endforeach; ?>
<canvas class="dust" aria-hidden="true"></canvas>
</div>
</div>
</div>
</section>

<?php if ($projects): ?>
<section class="section wrap" id="projects">
<h2>Work</h2>
<div class="works">
<?php foreach ($projects as $pr):
    $img  = img_src((string) $pr['image']);
    $link = real_link($pr['link']);
    $name = trim($pr['title'], " \t[]");
    // Solo el primer párrafo: la portada resume, no reproduce la pantalla del sistema.
    $desc = trim(strtok(str_replace("\r", '', trim((string) $pr['description'])) . "\n", "\n"));
?>
<article class="work<?= $img ? '' : ' no-img' ?>">
<?php if ($img): ?><div class="work-img"><span><img src="<?= e($img) ?>" alt="<?= e($name) ?>" loading="lazy"></span></div><?php endif; ?>
<div class="work-text">
<h3><?= e($name) ?></h3>
<p class="kind"><?= e($pr['kind']) ?></p>
<p><?= e($desc) ?></p>
<?php if ($link): ?><p><a class="link" href="<?= e($link) ?>">Visit <?= e($name) ?></a></p><?php endif; ?>
</div>
</article>
<?php endforeach; ?>
</div>
</section>
<?php endif; ?>

<?php if ($places): ?>
<section class="section wrap" id="currently">
<h2>Places</h2>
<div class="strip" role="group" aria-label="Photos by city">
<?php foreach ($places as $i => $c): $note = $sameNote && !$c['is_now'] ? '' : $c['note']; ?>
<button type="button" class="slice<?= $i === $active ? ' on' : '' ?>" aria-pressed="<?= $i === $active ? 'true' : 'false' ?>" data-note="<?= e($note) ?>" data-now="<?= (int) $c['is_now'] ?>">
<img src="<?= e(img_src($c['image'])) ?>" alt="" loading="lazy">
<span><?= e($c['city']) ?></span>
</button>
<?php endforeach; ?>
</div>
<p class="strip-cap" aria-live="polite"><strong><?= e($places[$active]['city']) ?></strong> <span><?= e($sameNote && !$places[$active]['is_now'] ? '' : $places[$active]['note']) ?></span></p>
</section>
<?php endif; ?>

<section class="section wrap contact" id="contact">
<canvas class="drift" data-typing aria-hidden="true"></canvas>
<div>
<h2>Wherever you are, let's talk.</h2>
<p>I work across time zones and I'm open to projects, collaborations and the occasional contract. Email is the fastest way to reach me.</p>
<p><a class="mail" href="mailto:<?= e(setting('contact_email')) ?>"><?= e(setting('contact_email')) ?></a></p>
<?php if ($socials): ?>
<p class="socials"><?php foreach ($socials as $n => $u): ?><a class="link" href="<?= e($u) ?>" rel="me noopener"><?= e($n) ?></a> <?php endforeach; ?></p>
<?php endif; ?>
</div>
<form class="form" method="post" action="<?= e(url()) ?>#contact">
<?= csrf_field() ?>
<input type="hidden" name="do" value="contact_send">
<div class="hp"><label for="cwebsite">Website</label><input type="text" id="cwebsite" name="website" tabindex="-1" autocomplete="off"></div>
<?php foreach (take_flashes() as $f): ?>
<p class="notice <?= e($f['type']) ?>" role="status"><?= e($f['msg']) ?></p>
<?php endforeach; ?>
<label for="cname">Name</label><input class="input" id="cname" name="name" type="text" autocomplete="name" required>
<label for="cemail">Email</label><input class="input" id="cemail" name="email" type="email" autocomplete="email" required>
<label for="cmsg">Message</label><textarea class="input" id="cmsg" name="message" rows="5" required></textarea>
<button type="submit" class="btn">Send message</button>
</form>
</section>

</main>
<script src="<?= e(asset('vendor/gsap.min.js')) ?>" defer></script>
<script src="<?= e(asset('vendor/Draggable.min.js')) ?>" defer></script>
<script src="<?= e(asset('vendor/ScrollTrigger.min.js')) ?>" defer></script>
<script src="<?= e(asset('home.js')) ?>" defer></script>
<?php require __DIR__ . '/partials/footer.php'; ?>
