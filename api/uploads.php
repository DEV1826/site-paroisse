<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'POST') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireAuth();
requireCsrf();

if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $code = $_FILES['file']['error'] ?? -1;
    $msg  = $code === UPLOAD_ERR_INI_SIZE || $code === UPLOAD_ERR_FORM_SIZE
        ? 'Fichier trop volumineux (max 10 Mo)'
        : 'Aucun fichier reçu';
    jsonResponse(['error' => $msg], 400);
}

$file     = $_FILES['file'];
$maxSize  = 10 * 1024 * 1024; // 10 Mo
$allowed  = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

if ($file['size'] > $maxSize) {
    jsonResponse(['error' => 'Fichier trop volumineux (max 10 Mo)'], 400);
}

// Vérifier le type MIME réel (pas juste l'extension)
$finfo    = new finfo(FILEINFO_MIME_TYPE);
$mimeType = $finfo->file($file['tmp_name']);
if (!in_array($mimeType, $allowed, true)) {
    jsonResponse(['error' => 'Type de fichier non autorisé (JPEG, PNG, GIF, WebP uniquement)'], 400);
}

// Nom de fichier sécurisé
$ext      = match ($mimeType) {
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/gif'  => 'gif',
    'image/webp' => 'webp',
    default      => 'jpg',
};
$safeName = time() . '-' . preg_replace('/[^a-z0-9A-Z._-]/', '_', pathinfo($file['name'], PATHINFO_FILENAME)) . '.' . $ext;

$uploadsDir = __DIR__ . '/../assets/uploads';
if (!is_dir($uploadsDir)) {
    mkdir($uploadsDir, 0755, true);
}
$dest = $uploadsDir . '/' . $safeName;

if (!move_uploaded_file($file['tmp_name'], $dest)) {
    jsonResponse(['error' => 'Échec de l\'enregistrement du fichier'], 500);
}

// Redimensionner avec GD si disponible (variantes 480px et 768px)
$variants = [];
if (extension_loaded('gd')) {
    foreach ([480, 768] as $w) {
        $variantName = time() . '-' . preg_replace('/[^a-z0-9A-Z._-]/', '_', pathinfo($file['name'], PATHINFO_FILENAME)) . "-{$w}.{$ext}";
        $variantPath = $uploadsDir . '/' . $variantName;

        [$origW, $origH] = getimagesize($dest);
        if ($origW && $origW > $w) {
            $ratio  = $w / $origW;
            $newH   = (int) round($origH * $ratio);
            $canvas = imagecreatetruecolor($w, $newH);

            $src = match ($mimeType) {
                'image/jpeg' => imagecreatefromjpeg($dest),
                'image/png'  => imagecreatefrompng($dest),
                'image/gif'  => imagecreatefromgif($dest),
                'image/webp' => imagecreatefromwebp($dest),
                default      => null,
            };

            if ($src) {
                imagecopyresampled($canvas, $src, 0, 0, 0, 0, $w, $newH, $origW, $origH);
                $saved = match ($mimeType) {
                    'image/jpeg' => imagejpeg($canvas, $variantPath, 85),
                    'image/png'  => imagepng($canvas, $variantPath),
                    'image/gif'  => imagegif($canvas, $variantPath),
                    'image/webp' => imagewebp($canvas, $variantPath, 85),
                    default      => false,
                };
                imagedestroy($src);
                imagedestroy($canvas);
                if ($saved) {
                    $variants[] = ['w' => $w, 'url' => '/assets/uploads/' . $variantName];
                }
            }
        }
    }
}

jsonResponse([
    'url'      => '/assets/uploads/' . $safeName,
    'filename' => $safeName,
    'variants' => $variants,
], 201);
