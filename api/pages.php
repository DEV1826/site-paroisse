<?php
require_once __DIR__ . '/config.php';

$method = requestMethod();

// GET /api/pages — liste (admin)
if ($method === 'GET') {
    requireAuth();
    try {
        $rows = getDb()->query(
            'SELECT id, slug, title, updated_at FROM pages ORDER BY updated_at DESC'
        )->fetchAll();
        jsonResponse($rows);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

// POST /api/pages — créer une page (admin)
if ($method === 'POST') {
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
            'INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)'
        );
        $stmt->execute([$slug, $title, $content]);
        jsonResponse(['id' => (int) getDb()->lastInsertId()], 201);
    } catch (Exception $e) {
        // Doublon de slug
        if ($e->getCode() === '23000') {
            jsonResponse(['error' => 'Ce slug existe déjà'], 409);
        }
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

jsonResponse(['error' => 'Method not allowed'], 405);
