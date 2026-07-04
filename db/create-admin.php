<?php
/**
 * Script d'initialisation du compte administrateur.
 *
 * UTILISATION (une seule fois après installation) :
 *   1. Modifier $adminUser et $adminPass ci-dessous
 *   2. Uploader ce fichier sur LWS
 *   3. Appeler via le navigateur : https://votre-site.fr/db/create-admin.php
 *   4. SUPPRIMER ce fichier immédiatement après création du compte !
 *
 * NE PAS laisser ce fichier accessible en production.
 */

// ======================================================
// MODIFIER CES VALEURS AVANT D'EXÉCUTER
// ======================================================
$adminUser = 'admin';
$adminPass = 'ChangeZ-ce-mot-de-passe!';
// ======================================================

require_once __DIR__ . '/../api/config.php';

// Vérification basique : ne pas exécuter sur un serveur en production si le mot de passe n'a pas été changé
if ($adminPass === 'ChangeZ-ce-mot-de-passe!') {
    echo '<p style="color:red;font-family:sans-serif">⛔ Modifiez le mot de passe dans ce fichier avant de l\'exécuter !</p>';
    exit;
}

try {
    $db   = getDb();
    $hash = password_hash($adminPass, PASSWORD_BCRYPT, ['cost' => 12]);

    $stmt = $db->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$adminUser]);
    $exists = $stmt->fetch();

    if ($exists) {
        // Mettre à jour le mot de passe si l'utilisateur existe déjà
        $upd = $db->prepare('UPDATE users SET password_hash = ? WHERE username = ?');
        $upd->execute([$hash, $adminUser]);
        echo '<p style="color:orange;font-family:sans-serif">✅ Mot de passe mis à jour pour l\'utilisateur : <strong>' . htmlspecialchars($adminUser) . '</strong></p>';
    } else {
        $ins = $db->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
        $ins->execute([$adminUser, $hash]);
        echo '<p style="color:green;font-family:sans-serif">✅ Compte admin créé : <strong>' . htmlspecialchars($adminUser) . '</strong></p>';
    }

    echo '<p style="color:red;font-weight:bold;font-family:sans-serif">⚠️ SUPPRIMEZ ce fichier immédiatement via le gestionnaire de fichiers LWS !</p>';
} catch (Exception $e) {
    echo '<p style="color:red;font-family:sans-serif">Erreur : ' . htmlspecialchars($e->getMessage()) . '</p>';
}
