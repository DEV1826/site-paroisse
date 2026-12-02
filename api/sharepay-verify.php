<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

// Référence : depuis session (checkout direct) ou paramètre GET (collecte)
$pending   = $_SESSION['pending_donation'] ?? null;
$reference = $pending['reference']
          ?? trim($_GET['ref'] ?? $_GET['reference'] ?? $_GET['tx'] ?? '');

if ($reference === '') {
    // Aucune référence — retourner statut générique (reçu minimal)
    jsonResponse(['status' => 'UNKNOWN', 'name' => 'Donateur', 'method' => 'SharePay']);
}

// Vérifier le statut auprès de SharePay
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => SHAREPAY_BASE_URL . '/pay-in/check_status/' . urlencode($reference),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'X-API-KEY: ' . SHAREPAY_API_KEY,
    ],
    CURLOPT_TIMEOUT => 15,
]);
$response = curl_exec($ch);
curl_close($ch);

$data   = json_decode($response, true);
$status = $data['data']['status'] ?? 'UNKNOWN';
$amount = $data['data']['amount'] ?? ($pending['amount'] ?? null);
$method = $data['data']['paymentMethod'] ?? $data['data']['provider'] ?? ($pending['method'] ?? 'SharePay');
$name   = $data['data']['customerName']  ?? $data['data']['name']  ?? ($pending['name'] ?? 'Donateur');
$email  = $data['data']['customerEmail'] ?? $data['data']['email'] ?? ($pending['email'] ?? '');

if (in_array($status, ['COMPLETED', 'SUCCESS', 'PAID'], true)) {
    // Enregistrer en BDD si pas encore fait
    $savedId = null;
    try {
        $db    = getDb();
        $check = $db->prepare("SELECT id FROM donations WHERE message LIKE ? LIMIT 1");
        $check->execute(["%ref:$reference%"]);
        $existing = $check->fetch();

        if (!$existing) {
            $msg = ($pending['message'] ?? '') . " | ref:$reference";
            $stmt = $db->prepare(
                'INSERT INTO donations (name, email, amount, currency, method, message)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $name, $email,
                $amount ?? 0,
                $data['data']['currency'] ?? ($pending['currency'] ?? 'XAF'),
                $method,
                trim($msg, ' |'),
            ]);
            $savedId = (int) $db->lastInsertId();
        } else {
            $savedId = (int) $existing['id'];
        }
    } catch (Exception $e) {
        error_log('SharePay verify DB error: ' . $e->getMessage());
    }

    if ($pending) unset($_SESSION['pending_donation']);

    jsonResponse([
        'status'  => 'COMPLETED',
        'id'      => $savedId,
        'amount'  => $amount,
        'currency'=> $data['data']['currency'] ?? 'XAF',
        'name'    => $name,
        'method'  => $method,
        'ref'     => $reference,
    ]);
}

// Statut non final — retourner quand même les infos disponibles pour le reçu
jsonResponse([
    'status' => $status,
    'name'   => $name,
    'amount' => $amount,
    'method' => $method,
    'ref'    => $reference,
]);
