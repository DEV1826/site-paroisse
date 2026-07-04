<?php
require_once __DIR__ . '/config.php';

$method = requestMethod();

// GET /api/donations — liste admin (authentifié)
if ($method === 'GET') {
    requireAuth();
    try {
        $rows = getDb()->query(
            'SELECT id, name, email, amount, currency, method, message, created_at
             FROM donations ORDER BY created_at DESC LIMIT 500'
        )->fetchAll();
        jsonResponse($rows);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

// POST /api/donations — soumission publique
if ($method === 'POST') {
    requireCsrf();

    $body    = jsonBody();
    $name    = sanitize($body['name']    ?? '');
    $email   = filter_var($body['email'] ?? '', FILTER_VALIDATE_EMAIL) ? trim($body['email']) : '';
    $amount  = filter_var($body['amount'] ?? 0, FILTER_VALIDATE_FLOAT);
    $currency = sanitize($body['currency'] ?? 'FCFA');
    $meth    = sanitize($body['method']  ?? '');
    $message = sanitize($body['message'] ?? '');

    if ($name === '' || $amount === false || $amount <= 0) {
        jsonResponse(['error' => 'Données invalides'], 400);
    }

    try {
        $stmt = getDb()->prepare(
            'INSERT INTO donations (name, email, amount, currency, method, message)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$name, $email, $amount, $currency, $meth, $message]);
        jsonResponse(['id' => (int) getDb()->lastInsertId()], 201);
    } catch (Exception $e) {
        jsonResponse(['error' => 'Erreur base de données'], 500);
    }
}

jsonResponse(['error' => 'Method not allowed'], 405);
