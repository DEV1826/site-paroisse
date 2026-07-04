<?php
require_once __DIR__ . '/../config.php';

if (requestMethod() !== 'POST') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireCsrf();

$body    = jsonBody();
$username = trim($body['username'] ?? '');
$password = $body['password'] ?? '';

if ($username === '' || $password === '') {
    jsonResponse(['error' => 'Identifiants manquants'], 400);
}

try {
    $db  = getDb();
    $stmt = $db->prepare('SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $user = $stmt->fetch();
} catch (Exception $e) {
    jsonResponse(['error' => 'Erreur base de données'], 500);
}

if (!$user || !password_verify($password, $user['password_hash'])) {
    jsonResponse(['error' => 'Identifiants incorrects'], 401);
}

// Régénérer l'ID de session après la connexion (protection fixation)
session_regenerate_id(true);

$_SESSION['user'] = [
    'id'       => $user['id'],
    'username' => $user['username'],
];

jsonResponse(['ok' => true, 'username' => $user['username']]);
