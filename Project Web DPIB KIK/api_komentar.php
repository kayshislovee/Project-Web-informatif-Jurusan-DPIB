<?php
// ============================================
//  API KOMENTAR - DPIB SMKN 1 Denpasar
//  GET  /api_komentar.php          → ambil semua komentar
//  GET  /api_komentar.php?topik=X  → filter per topik
//  POST /api_komentar.php          → tambah komentar baru
//  DELETE /api_komentar.php?id=X   → hapus komentar
// ============================================

require_once 'config.php';

// ── CORS: izinkan request dari halaman yang sama ──
$origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
header("Access-Control-Allow-Origin: $origin");
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

// Preflight OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── Helper: kirim JSON ──
function respond(bool $success, $data = null, string $message = '', int $code = 200): void {
    http_response_code($code);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// ── Helper: sanitasi string ──
function clean(string $str, int $max = 500): string {
    return mb_substr(trim(strip_tags($str)), 0, $max);
}

// ============================================
//  GET — Ambil komentar
// ============================================
if ($method === 'GET') {
    $topik  = isset($_GET['topik']) ? clean($_GET['topik'], 40) : '';
    $limit  = min((int)($_GET['limit']  ?? 100), 200);
    $offset = max((int)($_GET['offset'] ?? 0), 0);

    if ($topik && $topik !== 'Semua') {
        $stmt = $db->prepare(
            'SELECT id, nama, peran, topik, rating, pesan, waktu
             FROM komentar
             WHERE topik = :topik
             ORDER BY waktu DESC
             LIMIT :limit OFFSET :offset'
        );
        $stmt->bindValue(':topik',  $topik,  PDO::PARAM_STR);
    } else {
        $stmt = $db->prepare(
            'SELECT id, nama, peran, topik, rating, pesan, waktu
             FROM komentar
             ORDER BY waktu DESC
             LIMIT :limit OFFSET :offset'
        );
    }

    $stmt->bindValue(':limit',  $limit,  PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    // Hitung total
    if ($topik && $topik !== 'Semua') {
        $total = $db->prepare('SELECT COUNT(*) FROM komentar WHERE topik = :topik');
        $total->execute([':topik' => $topik]);
    } else {
        $total = $db->query('SELECT COUNT(*) FROM komentar');
    }

    respond(true, [
        'komentar' => $rows,
        'total'    => (int)$total->fetchColumn(),
    ]);
}

// ============================================
//  POST — Tambah komentar baru
// ============================================
if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    if (!$body) {
        respond(false, null, 'Data tidak valid.', 400);
    }

    // Ambil & bersihkan input
    $nama   = clean($body['nama']   ?? '', 60);
    $peran  = clean($body['peran']  ?? 'Pengunjung', 30);
    $topik  = clean($body['topik']  ?? 'Umum', 40);
    $rating = (int)($body['rating'] ?? 0);
    $pesan  = clean($body['pesan']  ?? '', 500);

    // Validasi server-side
    if (mb_strlen($nama) < 2)  respond(false, null, 'Nama terlalu pendek.', 422);
    if ($rating < 1 || $rating > 5) respond(false, null, 'Rating tidak valid (1–5).', 422);
    if (mb_strlen($pesan) < 5) respond(false, null, 'Komentar terlalu singkat.', 422);

    // Whitelist peran & topik
    $peranValid = ['Pengunjung','Siswa DPIB','Alumni DPIB','Orang Tua','Guru'];
    $topikValid = ['Umum','Prospek Karier','Prestasi','Galeri Proyek','Dokumentasi','Informasi Jurusan'];
    if (!in_array($peran, $peranValid)) $peran = 'Pengunjung';
    if (!in_array($topik, $topikValid)) $topik = 'Umum';

    // Simpan IP (opsional, untuk anti-spam sederhana)
    $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? null;
    if ($ip) $ip = substr($ip, 0, 45);

    // Rate limiting sederhana: max 5 komentar per IP per jam
    if ($ip) {
        $check = $db->prepare(
            'SELECT COUNT(*) FROM komentar
             WHERE ip_address = :ip AND waktu > DATE_SUB(NOW(), INTERVAL 1 HOUR)'
        );
        $check->execute([':ip' => $ip]);
        if ((int)$check->fetchColumn() >= 5) {
            respond(false, null, 'Terlalu banyak komentar. Coba lagi nanti.', 429);
        }
    }

    // Insert
    $stmt = $db->prepare(
        'INSERT INTO komentar (nama, peran, topik, rating, pesan, ip_address)
         VALUES (:nama, :peran, :topik, :rating, :pesan, :ip)'
    );
    $stmt->execute([
        ':nama'   => $nama,
        ':peran'  => $peran,
        ':topik'  => $topik,
        ':rating' => $rating,
        ':pesan'  => $pesan,
        ':ip'     => $ip,
    ]);

    $newId = $db->lastInsertId();

    // Kembalikan data komentar yang baru dibuat
    $new = $db->prepare('SELECT id, nama, peran, topik, rating, pesan, waktu FROM komentar WHERE id = :id');
    $new->execute([':id' => $newId]);

    respond(true, $new->fetch(), 'Komentar berhasil disimpan.', 201);
}

// ============================================
//  DELETE — Hapus komentar (berdasarkan ID)
// ============================================
if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respond(false, null, 'ID tidak valid.', 400);

    $stmt = $db->prepare('DELETE FROM komentar WHERE id = :id');
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() > 0) {
        respond(true, null, 'Komentar berhasil dihapus.');
    } else {
        respond(false, null, 'Komentar tidak ditemukan.', 404);
    }
}

// Method lain tidak didukung
respond(false, null, 'Method tidak didukung.', 405);
