<?php
require_once __DIR__ . '/config.php';

$method = requestMethod();
$id     = filter_var($_GET['id'] ?? '', FILTER_VALIDATE_INT);

if (!$id) {
    jsonResponse(['error' => 'ID invalide'], 400);
}

// DELETE /api/contacts/:id
if ($method === 'DELETE') {
    requireAuth();
    requireCsrf();
    try {
        $stmt = getDb()->prepare('DELETE FROM contacts WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['deleted' => $stmt->rowCount()]);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

jsonResponse(['error' => 'Method not allowed'], 405);
