<?php
/**
 * El sitio tiene dos secciones de posts:
 *   Writing (blog.php):  guías técnicas y bitácoras.
 *   Blog    (notes.php): notas de interés público.
 * La categoría decide en cuál sale cada post. Se elige en Panel → Categorías.
 */

/** Crea la columna categories.section la primera vez. Devuelve false si la base de datos no lo permite. */
function ensure_blog_section(): bool {
    static $ok = null;
    if ($ok !== null) return $ok;
    try {
        db()->query('SELECT section FROM categories LIMIT 1');
        return $ok = true;
    } catch (PDOException $ex) {
        try {
            db()->exec("ALTER TABLE categories ADD COLUMN section VARCHAR(10) NOT NULL DEFAULT 'writing'");
            return $ok = true;
        } catch (PDOException $ex2) {
            return $ok = false;
        }
    }
}

/** Ids de las categorías que van en el Blog. */
function blog_category_ids(): array {
    static $ids = null;
    if ($ids !== null) return $ids;
    if (!ensure_blog_section()) return $ids = [];
    return $ids = array_map('intval', array_column(db()->query("SELECT id FROM categories WHERE section = 'blog'")->fetchAll(), 'id'));
}

/** Condición SQL para quedarse con los posts de una sección. Los ids son enteros propios, no vienen del usuario. */
function section_sql(string $section): string {
    $in = implode(',', blog_category_ids());
    if ($section === 'blog') return $in === '' ? ' AND 1 = 0' : " AND p.category_id IN ($in)";
    return $in === '' ? '' : " AND (p.category_id IS NULL OR p.category_id NOT IN ($in))";
}

/** Grupos para la consola de la portada: "All" y una entrada por categoría, con sus 3 notas más nuevas. */
function blog_groups(): array {
    $all = db()->query("SELECT p.*, c.name AS cat_name, c.slug AS cat_slug FROM posts p JOIN categories c ON c.id = p.category_id
        WHERE p.status = 'published'" . section_sql('blog') . ' ORDER BY p.created_at DESC, p.id DESC')->fetchAll();
    if (!$all) return [];
    $groups = ['' => ['name' => 'All notes', 'posts' => $all]];
    foreach ($all as $p) {
        $groups[$p['cat_slug']]['name'] = $p['cat_name'];
        $groups[$p['cat_slug']]['posts'][] = $p;
    }
    // "All" muestra una nota de cada categoría primero, para que se vea la variedad.
    $mix = []; $rest = []; $seen = [];
    foreach ($all as $p) { if (isset($seen[$p['cat_slug']])) $rest[] = $p; else { $mix[] = $p; $seen[$p['cat_slug']] = 1; } }
    $groups['']['posts'] = array_merge($mix, $rest);
    return array_slice($groups, 0, 7, true);
}
