-- Schéma MySQL pour le site Ministère ETE Koutaba
-- À importer via phpMyAdmin > Onglet "Importer" sur LWS

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(100) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at`    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `donations` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(255)          DEFAULT NULL,
  `email`      VARCHAR(255)          DEFAULT NULL,
  `amount`     DOUBLE                DEFAULT NULL,
  `currency`   VARCHAR(20)           DEFAULT 'FCFA',
  `method`     VARCHAR(50)           DEFAULT NULL,
  `message`    TEXT                  DEFAULT NULL,
  `created_at` DATETIME NOT NULL     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contacts` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(255)          DEFAULT NULL,
  `email`      VARCHAR(255)          DEFAULT NULL,
  `message`    TEXT                  DEFAULT NULL,
  `created_at` DATETIME NOT NULL     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pages` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(255) NOT NULL,
  `title`      VARCHAR(500)          DEFAULT NULL,
  `content`    LONGTEXT              DEFAULT NULL,
  `updated_at` DATETIME NOT NULL     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `events` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title`       VARCHAR(500)          DEFAULT NULL,
  `description` TEXT                  DEFAULT NULL,
  `start_date`  VARCHAR(50)           DEFAULT NULL,
  `end_date`    VARCHAR(50)           DEFAULT NULL,
  `created_at`  DATETIME NOT NULL     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
