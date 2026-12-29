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
require_once __DIR__ . '/partials/blog.php';
$groups = blog_groups();
$posts = db()->query(
    "SELECT p.*, c.name AS cat_name FROM posts p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.status = 'published'" . section_sql('writing') . "
     ORDER BY p.created_at DESC, p.id DESC LIMIT 7"
)->fetchAll();

require_once __DIR__ . '/partials/format.php';
require_once __DIR__ . '/partials/places.php';

// Los proyectos de relleno ("[ Project name ]") no se muestran hasta que les pongas nombre.
$projects = array_values(array_filter($projects, fn($p) => !preg_match('/^\W*project name\W*$/i', $p['title'])));

// Una nota repetida en varias ciudades ("Home base.") solo se muestra en la actual.
$noteUses = array_count_values(array_map(fn($c) => trim((string) $c['note']), $currently));
$places = array_values(array_filter(array_map('place_info', $currently), fn($c) => $c['image'] !== ''));
$active = 0;
foreach ($places as $i => $c) {
    if (!$c['is_now'] && ($noteUses[$c['note']] ?? 0) > 1) $places[$i]['note'] = '';
    if ($c['is_now']) $active = $i;
}
[$tapeSpots, $perPage] = tape_layout(count($places));
if (!isset($places[$active])) $active = 0;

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
// Foto de cada tema. Las tres están preparadas con la nariz a la misma altura, donde corta el vidrio.
$faces = [1 => 'javier-2.webp', 2 => 'javier-1.webp', 3 => 'javier-3.webp', 4 => 'javier-1.webp'];
?>
<div class="bezel">
<div class="viewer">
<div class="scene">
<?php foreach ([1, 2, 3] as $n): ?>
<img src="<?= e(asset("javier-$n.webp")) ?>" data-face="javier-<?= $n ?>.webp"<?= $n === 2 ? ' class="on"' : '' ?> alt="<?= $n === 1 ? 'Black and white portrait of Javier' : '' ?>" width="2000" height="1250" loading="lazy">
<?php endforeach; ?>
</div>
<div class="slab" aria-hidden="true"></div>
<canvas class="dust" aria-hidden="true"></canvas>
<div class="topics">
<h3><?= e(setting('focus_heading')) ?></h3>
<?php for ($i = 1; $i <= 4; $i++): if (trim(setting("focus_{$i}_title")) === '') continue; ?>
<div class="topic" data-shape="<?= $i ?>" data-face="<?= e($faces[$i]) ?>">
<h4><button type="button"><span class="sw" aria-hidden="true"></span><span><?= e(setting("focus_{$i}_title")) ?></span></button></h4>
<div class="topic-text"><p><?= e(setting("focus_{$i}_desc")) ?></p></div>
</div>
<?php endfor; ?>
</div>
</div>
</div>
</section>

<?php if ($groups): $keys = array_keys($groups); ?>
<!-- CONSOLA DEL BLOG: el deslizador elige la categoría. Sin JavaScript, los nombres son enlaces normales. -->
<section class="section wrap" id="blog">
<h2>Blog</h2>
<div class="console" style="--stops:<?= count($groups) ?>">
<div class="console-deck">
<p>Short, useful notes. Slide to pick a topic.</p>
<div class="fader-row">
<div class="fader"><div class="fader-cap" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Topic" aria-valuemin="1" aria-valuemax="<?= count($groups) ?>" aria-valuenow="1" aria-valuetext="<?= e($groups['']['name']) ?>"></div></div>
<ul class="stops">
<?php foreach ($groups as $slug => $g): ?>
<li><a href="<?= e(url('notes.php' . ($slug !== '' ? '?cat=' . urlencode($slug) : ''))) ?>"<?= $slug === '' ? ' class="on"' : '' ?>><?= e($g['name']) ?></a></li>
<?php endforeach; ?>
</ul>
</div>
</div>
<div class="console-view">
<div class="strip">
<div class="strip-screen" role="status"><span data-topic><?= e($groups['']['name']) ?></span><span data-n><?= count($groups['']['posts']) ?></span></div>
<button type="button" class="key" data-page="-1" aria-label="Previous notes" disabled><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
<button type="button" class="key" data-page="1" aria-label="Next notes"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
</div>
<?php foreach ($groups as $slug => $g): ?>
<div class="cards"<?= $slug === '' ? '' : ' hidden' ?> data-name="<?= e($g['name']) ?>" data-n="<?= count($g['posts']) ?>">
<?php foreach (array_slice($g['posts'], 0, 24) as $po):   // las flechas recorren hasta 24 por tema; el resto está en «See all notes»
    $cv = (string) $po['cover_image'];
    $small = preg_replace('/\.webp$/', '-s.webp', $cv);     // versión de tarjeta de las ilustraciones de puntos
    if (strpos($cv, 'assets/blog/') === 0 && is_file(__DIR__ . '/' . $small)) $cv = $small; ?>
<a class="note" href="<?= e(url('post.php?slug=' . urlencode($po['slug']))) ?>">
<?php if ($cv !== ''): ?><span class="note-img"><img src="<?= e(img_src($cv)) ?>" alt="" loading="lazy"></span><?php endif; ?>
<span class="note-text"><strong><?= preg_replace('/\w+-\w+/u', '<b>$0</b>', e($po['title'])) ?></strong><span><?= e($po['excerpt']) ?></span></span>
<time datetime="<?= e(date('Y-m-d', strtotime($po['created_at']))) ?>"><?= e(date('M d Y', strtotime($po['created_at']))) ?></time>
</a>
<?php endforeach; ?>
</div>
<?php endforeach; ?>
</div>
</div>
<p class="after"><a class="link" href="<?= e(url('notes.php')) ?>">See all notes</a></p>
</section>
<?php endif; ?>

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
<?php $now = $places[$active]; $total = count($places); ?>
<div class="atlas">
<img class="atlas-bg" src="<?= e(asset('places.webp')) ?>" alt="Javier standing on a mountain with a backpack, looking up at the sky" width="2000" height="1271" loading="lazy">
<div class="spots<?= $perPage > 12 ? ' many' : '' ?>" role="group" aria-label="Places I have been" data-page="<?= intdiv($active, $perPage) ?>">
<?php foreach ($places as $i => $c): [$x, $y, $rot, $mx, $my] = $tapeSpots[$i % $perPage]; $page = intdiv($i, $perPage); ?>
<button type="button" class="spot<?= $i === $active ? ' on' : '' ?>" style="--x:<?= $x ?>%;--y:<?= $y ?>%;--r:<?= $rot ?>deg;--mx:<?= $mx ?>%;--my:<?= $my ?>%" data-page="<?= $page ?>"<?= $page === intdiv($active, $perPage) ? '' : ' hidden' ?> aria-pressed="<?= $i === $active ? 'true' : 'false' ?>" data-img="<?= e($c['image']) ?>" data-region="<?= e($c['region']) ?>" data-year="<?= e($c['year']) ?>" data-note="<?= e($c['note']) ?>" data-focus="<?= $c['focus'] ?>"><?= e($c['city']) ?></button>
<?php endforeach; ?>
<?php if ($total > $perPage): [$x, $y, $rot, $mx, $my] = $tapeSpots[$perPage]; ?>
<button type="button" class="spot spot-more" style="--x:<?= $x ?>%;--y:<?= $y ?>%;--r:<?= $rot ?>deg;--mx:<?= $mx ?>%;--my:<?= $my ?>%" data-pages="<?= (int) ceil($total / $perPage) ?>">More places</button>
<?php endif; ?>
</div>
<div class="visit" aria-live="polite">
<h3><span data-city><?= e($now['city']) ?></span> <span class="visit-year" data-year><?= e($now['year']) ?></span></h3>
<p data-note><?= e($now['note']) ?></p>
</div>
<figure class="print">
<div class="print-photo"><img class="on" src="<?= e($now['image']) ?>" alt="Javier in <?= e($now['city']) ?>" style="object-position:50% <?= $now['focus'] ?>%" loading="lazy"></div>
<figcaption><strong data-region><?= e($now['region'] ?: $now['city']) ?></strong><span data-count><?= ($active + 1) . ' of ' . $total ?></span></figcaption>
<i class="tape t1"></i><i class="tape t2"></i><i class="tape t3"></i><i class="tape t4"></i>
</figure>
</div>
</section>
<?php endif; ?>

<!-- JUEGOS: consola con materiales del sitio (assets/console.js). Cada cartucho se baja solo cuando alguien lo elige -->
<section class="section wrap" id="play">
<h2>Play</h2>
<div class="arcade">
<div class="duel-set">
<div class="carts" role="group" aria-label="Choose a game">
<button type="button" class="cart cart-duel in" data-cart="duel" aria-pressed="true" data-src="<?= e(asset('duel.js')) ?>" data-names='{"p":"Punch","k":"Kick","s":"Special"}'><span>Fight</span></button>
<button type="button" class="cart cart-ruta" data-cart="ruta" aria-pressed="false" data-src="<?= e(asset('ruta/ruta.js')) ?>" data-names='{"p":"Gas","k":"Brake","s":"Nitro"}' data-art="<?= e(json_encode(['bg' => asset('ruta/bg.webp'), 'ground' => asset('ruta/ground.webp'), 'road' => asset('ruta/road.webp'), 'sprites' => asset('ruta/sprites.webp')], JSON_UNESCAPED_SLASHES)) ?>"><span>Ruta Neón 86</span></button>
</div>
<div class="duel" tabindex="0" role="application" aria-label="Game console. Press Enter to start, Escape to leave.">
<div class="duel-screen"><canvas width="960" height="540" role="img" aria-label="Game screen"></canvas><button type="button" class="duel-lid" tabindex="-1" hidden>Paused</button></div>
<div class="duel-deck">
<div class="duel-pad" aria-hidden="true"><i></i></div>
<div class="duel-mid">
<div class="duel-grille" aria-hidden="true"></div>
<div class="duel-row"><button type="button" class="key duel-start" data-k="go">Start</button><button type="button" class="duel-sound" aria-pressed="false"><span class="sw" aria-hidden="true"></span>Sound</button></div>
</div>
<div class="duel-btns">
<button type="button" data-k="s"><i></i>Special</button>
<button type="button" data-k="k"><i></i>Kick</button>
<button type="button" data-k="p"><i></i>Punch</button>
</div>
</div>
</div>
</div>
<div class="arcade-info">
<p data-for="duel">A small fighting game made for this page. Pick a fighter and win three matches.</p>
<p data-for="ruta" hidden>Ten roads, three cars and one rival. Pass close to other cars to fill your nitro.</p>
<dl data-for="duel">
<div><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Walk. Hold back to block.</dd></div>
<div><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>Jump and crouch</dd></div>
<div><dt><kbd>A</kbd></dt><dd>Punch</dd></div>
<div><dt><kbd>S</kbd></dt><dd>Kick</dd></div>
<div><dt><kbd>D</kbd></dt><dd>Special</dd></div>
<div><dt><kbd>Enter</kbd></dt><dd>Start and pause</dd></div>
</dl>
<dl data-for="ruta" hidden>
<div><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Steer</dd></div>
<div><dt><kbd>↑</kbd><kbd>A</kbd></dt><dd>Gas</dd></div>
<div><dt><kbd>↓</kbd><kbd>S</kbd></dt><dd>Brake. Tap it in a curve to drift.</dd></div>
<div><dt><kbd>D</kbd></dt><dd>Nitro</dd></div>
<div><dt><kbd>Enter</kbd></dt><dd>Start and pause</dd></div>
</dl>
<p class="arcade-pad" data-pad role="status">Game controllers work too. Connect one and press any button.</p>
</div>
</div>
</section>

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
<script src="<?= e(asset('console.js')) ?>" defer></script>
<?php require __DIR__ . '/partials/footer.php'; ?>
