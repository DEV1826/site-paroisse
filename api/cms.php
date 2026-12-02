<?php
/**
 * API du CMS par sections.
 *
 * Une page = JSON { title, meta, menu, status, sections[] } stocké dans pages.content.
 * Les 7 pages du site ont un contenu par défaut dans /cms/pages/{slug}.json :
 * tant qu'elles n'ont pas été modifiées dans l'admin, c'est ce fichier qui est servi.
 *
 * Routes (voir .htaccess) :
 *   GET    /api/cms/page/{slug}    public  → { page, menu }
 *   GET    /api/cms/pages          admin   → liste des pages
 *   POST   /api/cms/pages          admin   → créer une page   { title, slug }
 *   GET    /api/cms/pages/{slug}   admin   → { page, customized }
 *   PUT    /api/cms/pages/{slug}   admin   → enregistrer      { page }
 *   DELETE /api/cms/pages/{slug}   admin   → supprimer (nouvelle page) / réinitialiser (page du site)
 */
require_once __DIR__ . '/config.php';

const CMS_DEFAULTS_DIR = __DIR__ . '/../cms/pages';
const CMS_MAX_BYTES    = 600000;
const CMS_MAX_SECTIONS = 60;
const CMS_SECTION_TYPES = [
    'hero', 'page-header', 'intro', 'text', 'features', 'text-image', 'timeline', 'stats', 'cards-media',
    'highlight', 'checklist', 'schedule', 'events', 'cost-cards', 'table', 'gallery', 'cta', 'contact', 'donation',
];
const CMS_RESERVED = ['api', 'admin', 'assets', 'cms', 'p', 'page', 'db', 'server', 'logs', 'index', '404'];

// ---------------------------------------------------------------- helpers

function cmsSlugValid(string $slug): bool
{
    return (bool) preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) && strlen($slug) <= 80;
}

/** Contenus par défaut livrés avec le site, indexés par slug. */
function cmsDefaults(): array
{
    static $cache = null;
    if ($cache !== null) return $cache;
    $cache = [];
    foreach (glob(CMS_DEFAULTS_DIR . '/*.json') ?: [] as $file) {
        $data = json_decode((string) file_get_contents($file), true);
        if (is_array($data) && !empty($data['slug'])) {
            $data['system'] = true;
            $cache[$data['slug']] = $data;
        }
    }
    return $cache;
}

/** Transforme une ligne de la table pages en page CMS (gère les anciennes pages HTML). */
function cmsFromRow(array $row): array
{
    $data = json_decode((string) ($row['content'] ?? ''), true);
    if (!is_array($data) || !isset($data['sections']) || !is_array($data['sections'])) {
        // Ancienne page créée avec l'éditeur HTML : convertie en une section « Texte »
        $text = trim(html_entity_decode(strip_tags(str_replace(['</p>', '<br>', '<br/>', '<br />'], "\n\n", (string) ($row['content'] ?? ''))), ENT_QUOTES, 'UTF-8'));
        $data = [
            'status'   => 'published',
            'meta'     => ['description' => ''],
            'menu'     => ['show' => false, 'label' => $row['title'] ?? '', 'order' => 50, 'icon' => '', 'highlight' => false],
            'sections' => [['id' => 'texte', 'type' => 'text', 'data' => ['title' => $row['title'] ?? '', 'body' => $text]]],
        ];
    }
    $data['slug']       = $row['slug'];
    $data['title']      = html_entity_decode((string) ($row['title'] ?? ''), ENT_QUOTES, 'UTF-8');
    $data['updated_at'] = $row['updated_at'] ?? null;
    return $data;
}

/** Toutes les pages : défauts + versions en base. Retourne [slug => [page, customized]]. */
function cmsAllPages(): array
{
    $pages = [];
    foreach (cmsDefaults() as $slug => $p) {
        $pages[$slug] = ['page' => $p, 'customized' => false];
    }
    $rows = getDb()->query('SELECT slug, title, content, updated_at FROM pages')->fetchAll();
    foreach ($rows as $row) {
        $page = cmsFromRow($row);
        $default = cmsDefaults()[$row['slug']] ?? null;
        if ($default) {
            $page['system'] = true;
            $page['path']   = $default['path'];
        } else {
            $page['system'] = false;
            $page['path']   = '/p/' . $row['slug'];
        }
        $pages[$row['slug']] = ['page' => $page, 'customized' => (bool) $default];
    }
    return $pages;
}

function cmsMenu(array $all): array
{
    $items = [];
    foreach ($all as $slug => $entry) {
        $p = $entry['page'];
        $m = $p['menu'] ?? [];
        if (($p['status'] ?? 'published') !== 'published' || empty($m['show'])) continue;
        $items[] = [
            'slug'      => $slug,
            'href'      => $p['path'] ?? '/p/' . $slug,
            'label'     => (string) ($m['label'] ?? $p['title'] ?? $slug),
            'icon'      => (string) ($m['icon'] ?? ''),
            'highlight' => !empty($m['highlight']),
            'order'     => (int) ($m['order'] ?? 50),
        ];
    }
    usort($items, fn($a, $b) => $a['order'] <=> $b['order'] ?: strcmp($a['label'], $b['label']));
    return $items;
}

function cmsSummary(string $slug, array $entry): array
{
    $p = $entry['page'];
    return [
        'slug'       => $slug,
        'title'      => $p['title'] ?? $slug,
        'path'       => $p['path'] ?? '/p/' . $slug,
        'system'     => !empty($p['system']),
        'customized' => $entry['customized'],
        'status'     => $p['status'] ?? 'published',
        'inMenu'     => !empty($p['menu']['show']),
        'sections'   => count($p['sections'] ?? []),
        'order'      => (int) ($p['menu']['order'] ?? 50),
        'updated_at' => $p['updated_at'] ?? null,
    ];
}

/** Valide et normalise une page envoyée par l'admin. Lève une exception avec un message lisible. */
function cmsValidate(array $in): array
{
    $title = trim((string) ($in['title'] ?? ''));
    if ($title === '' || mb_strlen($title) > 200) throw new InvalidArgumentException('Le titre est obligatoire (200 caractères max).');

    $sections = $in['sections'] ?? [];
    if (!is_array($sections) || count($sections) > CMS_MAX_SECTIONS) throw new InvalidArgumentException('Liste de sections invalide.');
    $clean = [];
    foreach (array_values($sections) as $i => $s) {
        if (!is_array($s) || !in_array($s['type'] ?? '', CMS_SECTION_TYPES, true)) {
            throw new InvalidArgumentException('Type de section inconnu (section ' . ($i + 1) . ').');
        }
        $clean[] = [
            'id'     => preg_replace('/[^a-z0-9-]/i', '', (string) ($s['id'] ?? '')) ?: 's' . $i . '-' . bin2hex(random_bytes(3)),
            'type'   => $s['type'],
            'hidden' => !empty($s['hidden']),
            'data'   => is_array($s['data'] ?? null) ? $s['data'] : [],
        ];
    }

    $menu = is_array($in['menu'] ?? null) ? $in['menu'] : [];
    $page = [
        'title'    => $title,
        'status'   => ($in['status'] ?? 'published') === 'draft' ? 'draft' : 'published',
        'meta'     => ['description' => mb_substr(trim((string) ($in['meta']['description'] ?? '')), 0, 300)],
        'menu'     => [
            'show'      => !empty($menu['show']),
            'label'     => mb_substr(trim((string) ($menu['label'] ?? $title)), 0, 40),
            'order'     => max(0, min(999, (int) ($menu['order'] ?? 50))),
            'icon'      => preg_replace('/[^a-z0-9-]/', '', (string) ($menu['icon'] ?? '')),
            'highlight' => !empty($menu['highlight']),
        ],
        'sections' => $clean,
    ];
    $json = json_encode($page, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || strlen($json) > CMS_MAX_BYTES) throw new InvalidArgumentException('Page trop volumineuse.');
    return $page;
}

function cmsFind(string $slug): ?array
{
    $stmt = getDb()->prepare('SELECT id, slug, title, content, updated_at FROM pages WHERE slug = ? LIMIT 1');
    $stmt->execute([$slug]);
    return $stmt->fetch() ?: null;
}

// ---------------------------------------------------------------- routage

$method = requestMethod();
$route  = $_GET['route'] ?? '';
$slug   = strtolower(trim((string) ($_GET['slug'] ?? '')));

if ($slug !== '' && !cmsSlugValid($slug)) jsonResponse(['error' => 'Adresse de page invalide'], 400);

try {
    // ---------- Public : une page + le menu ----------
    if ($route === 'public') {
        if ($method !== 'GET') jsonResponse(['error' => 'Method not allowed'], 405);
        $all = cmsAllPages();
        $entry = $all[$slug] ?? null;
        $isAdmin = !empty($_SESSION['user']);
        if (!$entry || (($entry['page']['status'] ?? 'published') !== 'published' && !$isAdmin)) {
            jsonResponse(['error' => 'Page introuvable', 'menu' => cmsMenu($all)], 404);
        }
        header('Cache-Control: no-cache');
        jsonResponse(['page' => $entry['page'], 'menu' => cmsMenu($all)]);
    }

    // ---------- Admin ----------
    requireAuth();

    if ($route === 'pages' && $method === 'GET') {
        $out = [];
        foreach (cmsAllPages() as $s => $entry) $out[] = cmsSummary($s, $entry);
        // Même ordre que le menu du site, les nouvelles pages après les pages du site
        usort($out, fn($a, $b) => ($b['system'] <=> $a['system']) ?: ($a['order'] <=> $b['order']) ?: strcmp($a['title'], $b['title']));
        jsonResponse($out);
    }

    if ($route === 'pages' && $method === 'POST') {
        requireCsrf();
        $body  = jsonBody();
        $title = trim((string) ($body['title'] ?? ''));
        $new   = strtolower(trim((string) ($body['slug'] ?? '')));
        if ($title === '') jsonResponse(['error' => 'Le titre est obligatoire.'], 400);
        if (!cmsSlugValid($new)) jsonResponse(['error' => 'Adresse invalide : minuscules, chiffres et tirets uniquement.'], 400);
        if (in_array($new, CMS_RESERVED, true) || isset(cmsDefaults()[$new]) || cmsFind($new)) {
            jsonResponse(['error' => 'Cette adresse est déjà utilisée.'], 409);
        }
        $page = cmsValidate([
            'title'    => $title,
            'status'   => 'draft',
            'menu'     => ['show' => false, 'label' => $title, 'order' => 50],
            'sections' => [
                ['id' => 'entete', 'type' => 'page-header', 'data' => ['title' => $title, 'text' => '']],
                ['id' => 'texte', 'type' => 'text', 'data' => ['body' => 'Écrivez ici le contenu de la page.']],
            ],
        ]);
        $stmt = getDb()->prepare('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)');
        $stmt->execute([$new, $page['title'], json_encode($page, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
        jsonResponse(['slug' => $new], 201);
    }

    if ($route === 'page' && $slug !== '') {
        $default = cmsDefaults()[$slug] ?? null;
        $row     = cmsFind($slug);

        if ($method === 'GET') {
            if (!$row && !$default) jsonResponse(['error' => 'Page introuvable'], 404);
            $page = $row ? cmsFromRow($row) : $default;
            $page['system'] = (bool) $default;
            $page['path']   = $default ? $default['path'] : '/p/' . $slug;
            jsonResponse(['page' => $page, 'customized' => $row && $default]);
        }

        if ($method === 'PUT') {
            requireCsrf();
            if (!$row && !$default) jsonResponse(['error' => 'Page introuvable'], 404);
            $body = jsonBody();
            $page = cmsValidate(is_array($body['page'] ?? null) ? $body['page'] : []);

            // Changement d'adresse : seulement pour les nouvelles pages
            $target = $slug;
            $wanted = strtolower(trim((string) ($body['page']['slug'] ?? $slug)));
            if (!$default && $wanted !== $slug) {
                if (!cmsSlugValid($wanted)) jsonResponse(['error' => 'Adresse invalide : minuscules, chiffres et tirets uniquement.'], 400);
                if (in_array($wanted, CMS_RESERVED, true) || isset(cmsDefaults()[$wanted]) || cmsFind($wanted)) {
                    jsonResponse(['error' => 'Cette adresse est déjà utilisée.'], 409);
                }
                $target = $wanted;
            }

            $json = json_encode($page, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($row) {
                $stmt = getDb()->prepare('UPDATE pages SET slug = ?, title = ?, content = ?, updated_at = NOW() WHERE id = ?');
                $stmt->execute([$target, $page['title'], $json, $row['id']]);
            } else {
                $stmt = getDb()->prepare('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)');
                $stmt->execute([$target, $page['title'], $json]);
            }
            jsonResponse(['ok' => true, 'slug' => $target]);
        }

        if ($method === 'DELETE') {
            requireCsrf();
            if (!$row) {
                jsonResponse(['error' => $default ? 'Cette page est déjà dans sa version d\'origine.' : 'Page introuvable'], $default ? 400 : 404);
            }
            getDb()->prepare('DELETE FROM pages WHERE id = ?')->execute([$row['id']]);
            jsonResponse(['ok' => true, 'reset' => (bool) $default]);
        }
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (InvalidArgumentException $e) {
    jsonResponse(['error' => $e->getMessage()], 400);
} catch (Throwable $e) {
    error_log('CMS error: ' . $e->getMessage());
    jsonResponse(['error' => 'Erreur serveur'], 500);
}
