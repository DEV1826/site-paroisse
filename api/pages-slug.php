<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

$slug = trim($_GET['slug'] ?? '');
if ($slug === '') {
    jsonResponse(['error' => 'Slug manquant'], 400);
}

try {
    $stmt = getDb()->prepare('SELECT * FROM pages WHERE slug = ?');
    $stmt->execute([$slug]);
    $row = $stmt->fetch();
    if (!$row) jsonResponse(['error' => 'Page introuvable'], 404);
    jsonResponse($row);
} catch (Exception $e) {
    jsonResponse(['error' => 'Erreur base de données'], 500);
}
