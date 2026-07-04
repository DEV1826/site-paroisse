<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireAuth();

try {
    $rows = getDb()->query(
        'SELECT id, name, email, amount, currency, method, message, created_at
         FROM donations ORDER BY created_at DESC'
    )->fetchAll();
} catch (Exception $e) {
    jsonResponse(['error' => 'Erreur base de données'], 500);
}

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="dons-' . date('Y-m-d') . '.csv"');
header('Cache-Control: no-cache');

// BOM UTF-8 pour Excel
echo "\xEF\xBB\xBF";

$out = fopen('php://output', 'w');
fputcsv($out, ['ID', 'Nom', 'Email', 'Montant', 'Devise', 'Méthode', 'Message', 'Date'], ';');
foreach ($rows as $r) {
    fputcsv($out, [
        $r['id'],
        $r['name'],
        $r['email'],
        $r['amount'],
        $r['currency'],
        $r['method'],
        $r['message'],
        $r['created_at'],
    ], ';');
}
fclose($out);
exit;
