-- ============================================
--  SETUP DATABASE KOMENTAR - DPIB SMKN 1 Denpasar
--  Jalankan file ini di phpMyAdmin atau MySQL CLI
-- ============================================

-- 1. Buat database (jika belum ada)
CREATE DATABASE IF NOT EXISTS dpib_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dpib_db;

-- 2. Buat tabel komentar
CREATE TABLE IF NOT EXISTS komentar (
  id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  nama        VARCHAR(60)     NOT NULL,
  peran       VARCHAR(30)     NOT NULL DEFAULT 'Pengunjung',
  topik       VARCHAR(40)     NOT NULL DEFAULT 'Umum',
  rating      TINYINT         NOT NULL DEFAULT 5,
  pesan       TEXT            NOT NULL,
  waktu       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_address  VARCHAR(45)     NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Contoh data awal (opsional, boleh dihapus)
INSERT INTO komentar (nama, peran, topik, rating, pesan) VALUES
('Budi Santoso',  'Alumni DPIB',   'Prospek Karier',    5, 'Jurusan DPIB benar-benar membuka banyak peluang karier. Setelah lulus saya langsung diterima kerja di perusahaan konsultan bangunan!'),
('Ni Made Ayu',   'Siswa DPIB',    'Galeri Proyek',     5, 'Bangga sekali bisa belajar BIM di sini. Proyek-proyek yang kita buat keren-keren!'),
('Pak Wayan',     'Orang Tua',     'Informasi Jurusan', 4, 'Informasinya sangat lengkap dan jelas. Sangat membantu orang tua dalam memilih jurusan untuk anak.');
