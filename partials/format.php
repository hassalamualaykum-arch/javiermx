<?php
/**
 * Da formato a los posts escritos como texto simple.
 *
 * En el panel puedes escribir así, sin HTML:
 *   - deja una línea en blanco entre párrafos;
 *   - una línea corta sin punto final se vuelve subtítulo;
 *   - varias líneas seguidas se vuelven una lista.
 * Si el post ya trae sus propias etiquetas (<p>, <h2>, <ul>…), se respeta tal cual.
 */

/** ¿La línea parece un subtítulo? Corta, empieza con mayúscula o número (o como "iPhone") y no termina en puntuación. */
function is_heading_line(string $line): bool {
    $plain = trim(html_entity_decode(strip_tags($line), ENT_QUOTES, 'UTF-8'));
    return $plain !== '' && mb_strlen($plain) <= 60
        && preg_match('/^(?:[\p{Lu}\p{N}]|\p{Ll}\p{Lu})/u', $plain) === 1
        && preg_match('/[.,:;!…)]$/u', $plain) !== 1;
}

function format_text(string $text): string {
    $out = '';
    foreach (preg_split('/\n\s*\n/', trim($text)) as $block) {
        $lines = array_values(array_filter(array_map('trim', explode("\n", $block)), fn($l) => $l !== ''));
        $run = [];
        $flush = function () use (&$run, &$out) {
            if (!$run) return;
            $long = max(array_map(fn($l) => mb_strlen(strip_tags($l)), $run)) > 220;
            if (count($run) === 1 || $long) {
                foreach ($run as $l) $out .= '<p>' . $l . "</p>\n";
            } else {
                $out .= "<ul>\n";
                foreach ($run as $l) {
                    $l = preg_replace('/^(?:[-*•]\s+)/u', '', $l);
                    // "Installable: it opens…" → el término va en negrita
                    $l = preg_replace('/^([^<>:.]{1,28}):\s/u', '<strong>$1:</strong> ', $l);
                    $out .= '<li>' . $l . "</li>\n";
                }
                $out .= "</ul>\n";
            }
            $run = [];
        };
        foreach ($lines as $line) {
            if (is_heading_line($line)) { $flush(); $out .= '<h2>' . $line . "</h2>\n"; }
            elseif (preg_match('/^<img\b[^>]*>$/i', $line)) { $flush(); $out .= '<p>' . $line . "</p>\n"; }
            else { $run[] = $line; }
        }
        $flush();
    }
    return $out;
}

/** Cuerpo del post listo para mostrar: bloques de código + párrafos, subtítulos y listas. */
function format_body(string $body): string {
    $html  = render_body($body);
    $parts = preg_split('#(<pre\b.*?</pre>)#s', $html, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$html];
    foreach ($parts as $i => $part) {
        if ($i % 2 === 0 && preg_match('#<(p|h[1-6]|ul|ol|div|table|figure|blockquote|section|iframe|br)\b#i', $part)) {
            return $html; // el autor ya puso su propio HTML
        }
    }
    foreach ($parts as $i => $part) {
        if ($i % 2 === 0) $parts[$i] = trim($part) === '' ? '' : format_text($part);
    }
    return implode("\n", $parts);
}

/** Ruta de un archivo de /assets con su versión, para que el navegador no use uno viejo. */
function asset(string $path): string {
    $file = __DIR__ . '/../assets/' . $path;
    return url('assets/' . $path) . (is_file($file) ? '?v=' . filemtime($file) : '');
}

/** Link real, o '' si está vacío o es el "#" de relleno. */
function real_link(?string $u): string {
    $u = trim((string) $u);
    return ($u === '' || $u[0] === '#') ? '' : $u;
}
