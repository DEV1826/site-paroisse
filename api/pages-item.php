<?php
require_once __DIR__ . '/config.php';

$method = requestMethod();
$id     = filter_var($_GET['id'] ?? '', FILTER_VALIDATE_INT);

if (!$id) {
    jsonResponse(['error' => 'ID invalide'], 400);
}

// GET /api/pages/:id
if ($method === 'GET') {
    requireAuth();
    try {
        $stmt = getDb()->prepare('SELECT * FROM pages WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) jsonResponse(['error' => 'Page introuvable'], 404);
        jsonResponse($row);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

// PUT /api/pages/:id
if ($method === 'PUT') {
    requireAuth();
    requireCsrf();

    $body    = jsonBody();
    $slug    = sanitize($body['slug']    ?? '');
    $title   = sanitize($body['title']   ?? '');
    $content = $body['content'] ?? '';

    if ($slug === '' || $title === '') {
        jsonResponse(['error' => 'Slug et titre obligatoires'], 400);
    }

    try {
        $stmt = getDb()->prepare(
            'UPDATE pages SET slug = ?, title = ?, content = ?, updated_at = NOW() WHERE id = ?'
        );
        $stmt->execute([$slug, $title, $content, $id]);
        jsonResponse(['changed' => $stmt->rowCount()]);
    } catch (Exception $e) {
        if ($e->getCode() === '23000') {
            jsonResponse(['error' => 'Ce slug existe déjà'], 409);
        }
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

// DELETE /api/pages/:id
if ($method === 'DELETE') {
    requireAuth();
    requireCsrf();
    try {
        $stmt = getDb()->prepare('DELETE FROM pages WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['deleted' => $stmt->rowCount()]);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

jsonResponse(['error' => 'Method not allowed'], 405);
