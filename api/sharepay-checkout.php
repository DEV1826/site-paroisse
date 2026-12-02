<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'POST') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireCsrf();

$body        = jsonBody();
$name        = sanitize($body['name']         ?? '');
$email       = filter_var($body['email'] ?? '', FILTER_VALIDATE_EMAIL) ? trim($body['email']) : '';
$amount      = filter_var($body['amount']      ?? 0, FILTER_VALIDATE_FLOAT);
$donationType = sanitize($body['donationType'] ?? '');
$method      = sanitize($body['method']        ?? '');
$phone       = sanitize($body['phone']         ?? '');
$prayer      = sanitize($body['prayer']        ?? '');

if ($name === '' || $amount === false || $amount < 100) {
    jsonResponse(['error' => 'Données invalides (nom et montant minimum 100 XAF requis)'], 400);
}

// Stocker les infos du donateur en session pour récupération après paiement
$_SESSION['pending_donation'] = [
    'name'        => $name,
    'email'       => $email,
    'amount'      => $amount,
    'currency'    => 'XAF',
    'method'      => $method ?: 'sharepay',
    'donationType'=> $donationType,
    'message'     => "Type: $donationType | Tel: $phone" . ($prayer ? " | Intention: $prayer" : ''),
];

// Créer la session de paiement SharePay
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => SHAREPAY_BASE_URL . '/pay-in/checkout',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'X-API-KEY: ' . SHAREPAY_API_KEY,
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'amount'      => (int) $amount,
        'currency'    => 'XAF',
        'description' => "Don " . $donationType . " - " . $name,
        'successUrl'  => SITE_URL . '/don.html?payment=success',
        'cancelUrl'   => SITE_URL . '/don.html?payment=cancel',
    ]),
    CURLOPT_TIMEOUT => 30,
]);

$response   = curl_exec($ch);
$curlError  = curl_error($ch);
$httpStatus = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($curlError) {
    jsonResponse(['error' => 'Impossible de contacter SharePay : ' . $curlError], 503);
}

$data = json_decode($response, true);

if (!$data || empty($data['success'])) {
    // Temporaire : renvoyer la réponse brute pour diagnostic
    jsonResponse([
        'error'       => $data['message'] ?? 'Erreur SharePay',
        'code'        => $data['code']    ?? null,
        'raw'         => $response,
        'http_status' => $httpStatus ?? null,
    ], 502);
}

// Sauvegarder la référence en session
$_SESSION['pending_donation']['reference'] = $data['data']['reference'] ?? '';

jsonResponse([
    'paymentUrl' => $data['data']['paymentUrl'],
    'reference'  => $data['data']['reference'] ?? '',
]);
