<?php
// ============================================
//  KONFIGURASI DATABASE
//  Ganti nilai di bawah sesuai hosting Anda
// ============================================

define('DB_HOST', 'localhost');       // Biasanya 'localhost'
define('DB_NAME', 'dpib_db');         // Nama database yang dibuat di phpMyAdmin
define('DB_USER', 'root');            // Username MySQL (di hosting biasanya user cPanel)
define('DB_PASS', '');                // Password MySQL Anda
define('DB_CHARSET', 'utf8mb4');

// ── Koneksi PDO ──
function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'Koneksi database gagal.']);
            exit;
        }
    }
    return $pdo;
}
