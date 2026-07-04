<?php
require_once __DIR__ . '/../config.php';

if (requestMethod() !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireAuth();

jsonResponse(['user' => $_SESSION['user']]);
