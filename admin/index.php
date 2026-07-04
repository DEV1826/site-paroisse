<?php
/**
 * Point d'entrée admin — redirige vers dashboard si connecté, sinon vers login.
 */
require_once __DIR__ . '/../api/config.php';

if (!empty($_SESSION['user'])) {
    header('Location: /admin/dashboard.html');
} else {
    header('Location: /admin/login.html');
}
exit;
