<?php
/**
 * Configuration centrale (session, base de données, CSRF, utilitaires).
 * Les secrets sont chargés depuis api/config.local.php (non versionné).
 */

// ======================================================
// CONFIGURATION
// Les secrets (MySQL, clé SharePay) sont dans api/config.local.php,
// qui n'est PAS dans git. Modèle : api/config.local.example.php
// ======================================================
$localConfig = __DIR__ . '/config.local.php';
if (!is_file($localConfig)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    exit(json_encode(['error' => 'Configuration manquante : créez api/config.local.php (voir config.local.example.php).']));
}
require $localConfig;
defined('SESSION_NAME') || define('SESSION_NAME', 'ete_admin');
defined('SHAREPAY_BASE_URL') || define('SHAREPAY_BASE_URL', 'https://sharepay-api.te-sea.com');
defined('SITE_URL') || define('SITE_URL', 'https://etekoutaba.com');
// ======================================================

// --- Session sécurisée ---
ini_set('session.cookie_httponly', 1);
ini_set('session.cookie_samesite', 'Lax');
ini_set('session.use_strict_mode', 1);
ini_set('session.name', SESSION_NAME);
// Activer cookie secure uniquement si HTTPS est configuré :
// ini_set('session.cookie_secure', 1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// --- Connexion PDO MySQL ---
function getDb(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

// --- CSRF (Synchronizer Token) ---
function generateCsrfToken(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrfToken(): bool
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    return !empty($_SESSION['csrf_token'])
        && is_string($token)
        && hash_equals($_SESSION['csrf_token'], $token);
}

// --- Helpers ---
function jsonResponse(mixed $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function requireAuth(): void
{
    if (empty($_SESSION['user'])) {
        jsonResponse(['error' => 'Not authenticated'], 401);
    }
}

function requireCsrf(): void
{
    if (!verifyCsrfToken()) {
        jsonResponse(['error' => 'Invalid CSRF token'], 403);
    }
}

function requestMethod(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function jsonBody(): array
{
    $raw = file_get_contents('php://input');
    return json_decode($raw, true) ?? [];
}

function sanitize(string $val): string
{
    return htmlspecialchars(strip_tags(trim($val)), ENT_QUOTES, 'UTF-8');
}
