<?php
require_once __DIR__ . '/config.php';

// Webhooks viennent des serveurs SharePay — pas de CSRF ni session nécessaire
$raw  = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!$data) {
    http_response_code(400);
    exit('Bad Request');
}

$event   = $data['event']  ?? '';
$payload = $data['data']   ?? $data;
$status  = $payload['status'] ?? '';

// Traiter uniquement les paiements réussis
if (in_array($status, ['COMPLETED', 'SUCCESS', 'PAID'], true)
    || str_contains($event, 'success')
    || str_contains($event, 'completed')
) {
    $reference = $payload['reference'] ?? '';
    $amount    = $payload['amount']    ?? 0;
    $currency  = $payload['currency']  ?? 'XAF';
    $method    = $payload['paymentMethod'] ?? $payload['provider'] ?? 'sharepay';
    $custName  = $payload['customerName']  ?? $payload['name']  ?? 'Donateur';
    $custEmail = $payload['customerEmail'] ?? $payload['email'] ?? '';

    if ($reference !== '') {
        try {
            $db    = getDb();
            $check = $db->prepare("SELECT id FROM donations WHERE message LIKE ? LIMIT 1");
            $check->execute(["%ref:$reference%"]);

            if (!$check->fetch()) {
                $stmt = $db->prepare(
                    'INSERT INTO donations (name, email, amount, currency, method, message)
                     VALUES (?, ?, ?, ?, ?, ?)'
                );
                $stmt->execute([
                    $custName,
                    $custEmail,
                    $amount,
                    $currency,
                    $method,
                    "via webhook SharePay | ref:$reference",
                ]);
            }
        } catch (Exception $e) {
            error_log('SharePay webhook DB error: ' . $e->getMessage());
        }
    }
}

http_response_code(200);
echo json_encode(['ok' => true]);
