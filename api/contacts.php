<?php
require_once __DIR__ . '/config.php';

$method = requestMethod();

// GET /api/contacts — liste admin (authentifié)
if ($method === 'GET') {
    requireAuth();
    try {
        $rows = getDb()->query(
            'SELECT id, name, email, message, created_at
             FROM contacts ORDER BY created_at DESC LIMIT 500'
        )->fetchAll();
        jsonResponse($rows);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

// POST /api/contacts — soumission publique (formulaire de contact)
if ($method === 'POST') {
    requireCsrf();

    $body    = jsonBody();
    $name    = sanitize($body['name']    ?? '');
    $email   = filter_var($body['email'] ?? '', FILTER_VALIDATE_EMAIL) ? trim($body['email']) : '';
    $message = sanitize($body['message'] ?? '');

    if ($name === '' || $message === '') {
        jsonResponse(['error' => 'Nom et message obligatoires'], 400);
    }

    try {
        $stmt = getDb()->prepare(
            'INSERT INTO contacts (name, email, message) VALUES (?, ?, ?)'
        );
        $stmt->execute([$name, $email, $message]);
        jsonResponse(['ok' => true], 201);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

jsonResponse(['error' => 'Method not allowed'], 405);
