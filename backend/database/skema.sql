
CREATE DATABASE IF NOT EXISTS penyewaan_lapangan;
USE penyewaan_lapangan;

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100),
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('penyewa', 'petugas', 'admin') NOT NULL,
    no_hp VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. JENIS LAPANGAN
CREATE TABLE IF NOT EXISTS jenis_lapangan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama_jenis VARCHAR(100)
);

-- 3. LAPANGAN
CREATE TABLE IF NOT EXISTS lapangan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jenis_lapangan_id INT,
    nama_lapangan VARCHAR(100),
    deskripsi TEXT,
    gambar VARCHAR(255),
    status ENUM('tersedia', 'tidak_tersedia')
        DEFAULT 'tersedia',
    jam_buka TIME,
    jam_tutup TIME,
    jam_mulai_lampu TIME,
    FOREIGN KEY (jenis_lapangan_id)
        REFERENCES jenis_lapangan(id)
);

-- 4. TARIF
CREATE TABLE IF NOT EXISTS tarif (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lapangan_id INT,
    tipe_hari ENUM('weekday', 'weekend'),
    harga_per_jam DECIMAL(12,2),
    pakai_lampu TINYINT(1),
    FOREIGN KEY (lapangan_id)
        REFERENCES lapangan(id)
);

-- 5. BOOKING
CREATE TABLE IF NOT EXISTS booking (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NULL,
    nama_pelanggan VARCHAR(100),
    no_hp_pelanggan VARCHAR(20),
    lapangan_id INT,
    tanggal DATE,
    jam_mulai TIME,
    jam_selesai TIME,
    durasi INT,
    total_harga DECIMAL(12,2),
    status ENUM(
        'menunggu_pembayaran',
        'dikonfirmasi',
        'dibatalkan',
        'selesai'
    ) DEFAULT 'menunggu_pembayaran',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (lapangan_id) REFERENCES lapangan(id)
);

-- 6. AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    aksi VARCHAR(100),
    keterangan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    booking_id INT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (booking_id) REFERENCES booking(id)
);
