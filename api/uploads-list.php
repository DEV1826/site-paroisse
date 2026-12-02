<?php
require_once __DIR__ . '/config.php';

if (requestMethod() !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

requireAuth();

$uploadsDir = __DIR__ . '/../assets/uploads';
$files = is_dir($uploadsDir) ? scandir($uploadsDir) : [];
if ($files === false) {
    jsonResponse(['error' => 'Impossible de lire le dossier uploads'], 500);
}

$groups  = [];
$allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

foreach ($files as $f) {
    if ($f === '.' || $f === '..') continue;
    $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed, true)) continue;

    $fullPath = $uploadsDir . '/' . $f;
    $stat     = stat($fullPath);
    $mtime    = $stat ? $stat['mtime'] : 0;

    // Détecter les variantes (ex: name-480.jpg)
    if (preg_match('/^(.+)-(\d+)\.' . preg_quote($ext, '/') . '$/i', $f, $m)) {
        $baseFile = $m[1] . '.' . $ext;
        if (!isset($groups[$baseFile])) {
            $groups[$baseFile] = [
                'filename' => $baseFile,
                'url'      => '/assets/uploads/' . $baseFile,
                'size'     => 0,
                'mtime'    => 0,
                'variants' => [],
            ];
        }
        $groups[$baseFile]['variants'][] = ['w' => (int) $m[2], 'url' => '/assets/uploads/' . $f];
        if ($mtime > $groups[$baseFile]['mtime']) {
            $groups[$baseFile]['mtime'] = $mtime;
        }
    } else {
        if (!isset($groups[$f])) {
            $groups[$f] = [
                'filename' => $f,
                'url'      => '/assets/uploads/' . $f,
                'size'     => $stat ? $stat['size'] : 0,
                'mtime'    => $mtime,
                'variants' => [],
            ];
        }
    }
}

// Trier les variantes et convertir mtime en chaîne ISO
$out = array_values($groups);
foreach ($out as &$item) {
    usort($item['variants'], fn($a, $b) => $a['w'] - $b['w']);
    $item['mtime'] = $item['mtime'] ? date('c', $item['mtime']) : null;
}

usort($out, fn($a, $b) => strcmp($b['mtime'] ?? '', $a['mtime'] ?? ''));

// Images livrées avec le site (assets/images), proposées dans la médiathèque de l'éditeur
$siteDir = realpath(__DIR__ . '/../assets/images');
if ($siteDir) {
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($siteDir, FilesystemIterator::SKIP_DOTS));
    $builtin = [];
    foreach ($it as $file) {
        $ext = strtolower($file->getExtension());
        if (!in_array($ext, $allowed, true)) continue;
        $rel = str_replace('\\', '/', substr($file->getPathname(), strlen($siteDir) + 1));
        $builtin[] = [
            'filename' => $rel,
            'url'      => '/assets/images/' . implode('/', array_map('rawurlencode', explode('/', $rel))),
            'size'     => $file->getSize(),
            'mtime'    => date('c', $file->getMTime()),
            'variants' => [],
            'builtin'  => true,
        ];
    }
    usort($builtin, fn($a, $b) => strcmp($a['filename'], $b['filename']));
    $out = array_merge($out, $builtin);
}

jsonResponse($out);
