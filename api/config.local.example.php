<?php
/**
 * MODÈLE — copier ce fichier en « config.local.php » (même dossier) et remplir les valeurs.
 * config.local.php contient les secrets : il est ignoré par git et se dépose à la main sur LWS.
 * Valeurs MySQL : Panel LWS > Bases de données MySQL. Clé SharePay : tableau de bord SharePay.
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'nom_de_la_base');
define('DB_USER', 'utilisateur_mysql');
define('DB_PASS', 'mot_de_passe_mysql');
define('SESSION_NAME', 'ete_admin');
define('SHAREPAY_API_KEY', 'sk_live_...');
define('SHAREPAY_BASE_URL', 'https://sharepay-api.te-sea.com');
define('SITE_URL', 'https://etekoutaba.com');
