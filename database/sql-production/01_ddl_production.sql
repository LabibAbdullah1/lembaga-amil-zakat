-- ============================================================================
-- PRODUCTION DDL: 01_ddl_production.sql (Single-User Hosting & VPS Ready)
-- Catatan: Pilih database tujuan terlebih dahulu di phpMyAdmin/CLI sebelum import.
-- ============================================================================

-- ============================================================================
-- DELIVERABLE TAHAP 1: 02_ddl-v4.sql (VERSI AUDIT-HARDENED & LARAVEL-READY)
-- Proyek 10: Sistem Informasi Lembaga Amil Zakat (ZIS) & Zakat Fitrah Masjid
-- RDBMS Target: MariaDB 10.6+ / MySQL 8.0+ (Collation: utf8mb4_unicode_ci)
-- Pembaruan Hasil Audit & Pengembangan Aplikasi:
--   1. Eksplisit COLLATE=utf8mb4_unicode_ci pada seluruh tabel (anti-bentrok collation)
--   2. Dukungan kolom standar Laravel Auth (email, no_hp, remember_token) pada pengguna_sistem
--   3. Dukungan Void/Reversal kwitansi (status_transaksi, alasan_batal) pada transaksi_penghimpunan
--   4. Dukungan alasan penolakan BKK (catatan_penolakan) & log serah terima fisik (waktu_serah_terima, petugas_serah_id)
--   5. Constraint UNIQUE (penyaluran_id, mustahik_id) mencegah santunan ganda dalam 1 BKK
--   6. Index B-Tree alamat_rt_rw pada mustahik & muzaki untuk indeks pembagian per Ketua RT/RW
-- ============================================================================
-- ============================================================================
-- KLASTER A: MASTER & HIERARKI DANA
-- ============================================================================

-- 1. Tabel jenis_dana (Self-referencing untuk hierarki dana bertingkat)
CREATE TABLE jenis_dana (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    parent_id BIGINT UNSIGNED NULL,
    kode_dana VARCHAR(25) NOT NULL,
    nama_dana VARCHAR(100) NOT NULL,
    kategori_utama ENUM('Zakat', 'Infak_Sedekah', 'Wakaf') NOT NULL,
    is_terikat TINYINT(1) NOT NULL DEFAULT 0,
    saldo_tersedia DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    saldo_beras_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_jenis_dana_kode UNIQUE (kode_dana),
    CONSTRAINT chk_jenis_dana_saldo_uang CHECK (saldo_tersedia >= 0),
    CONSTRAINT chk_jenis_dana_saldo_beras CHECK (saldo_beras_kg >= 0),
    CONSTRAINT fk_jenis_dana_parent FOREIGN KEY (parent_id)
        REFERENCES jenis_dana(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel kategori_asnaf (8 Golongan Mustahik sesuai syariat)
CREATE TABLE kategori_asnaf (
    id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_asnaf VARCHAR(15) NOT NULL,
    nama_asnaf VARCHAR(50) NOT NULL,
    deskripsi TEXT NULL,
    CONSTRAINT uq_kategori_asnaf_kode UNIQUE (kode_asnaf)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel periode_ramadhan (Acuan takaran zakat fitrah & laporan YoY)
CREATE TABLE periode_ramadhan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tahun_hijriah VARCHAR(15) NOT NULL,
    tahun_masehi YEAR NOT NULL,
    beras_per_jiwa_kg DECIMAL(5, 2) NOT NULL DEFAULT 2.50,
    nominal_fitrah_per_jiwa DECIMAL(12, 2) NOT NULL,
    status_aktif TINYINT(1) NOT NULL DEFAULT 0,
    CONSTRAINT uq_periode_hijriah UNIQUE (tahun_hijriah),
    CONSTRAINT chk_periode_beras CHECK (beras_per_jiwa_kg > 0),
    CONSTRAINT chk_periode_nominal CHECK (nominal_fitrah_per_jiwa > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel pengguna_sistem (5 Peran Internal Panitia / Pengurus Masjid — Laravel Auth Ready)
CREATE TABLE pengguna_sistem (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama_lengkap VARCHAR(120) NOT NULL,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(120) NULL,
    no_hp VARCHAR(20) NULL,
    password_hash VARCHAR(255) NOT NULL,
    remember_token VARCHAR(100) NULL,
    peran ENUM('Admin', 'Amil_Penerima', 'Verifikator', 'Staf_Penyaluran', 'Ketua_DKM') NOT NULL DEFAULT 'Amil_Penerima',
    status_aktif TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_pengguna_username UNIQUE (username),
    CONSTRAINT uq_pengguna_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- KLASTER B: AKTOR (MUZAKI & MUSTAHIK)
-- ============================================================================

-- 5. Tabel muzaki (Donatur / Kepala Keluarga)
CREATE TABLE muzaki (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nik CHAR(16) NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    no_hp VARCHAR(20) NULL,
    alamat_rt_rw VARCHAR(150) NOT NULL,
    jenis_muzaki ENUM('Individu', 'KK_Keluarga') NOT NULL DEFAULT 'KK_Keluarga',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_muzaki_nik UNIQUE (nik)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel anggota_keluarga_muzaki (Rincian jiwa Zakat Fitrah per KK)
CREATE TABLE anggota_keluarga_muzaki (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    muzaki_id BIGINT UNSIGNED NOT NULL,
    nama_anggota VARCHAR(120) NOT NULL,
    status_hubungan ENUM('Kepala_Keluarga', 'Istri', 'Anak', 'Tanggungan_Lain') NOT NULL DEFAULT 'Anak',
    CONSTRAINT fk_anggota_muzaki FOREIGN KEY (muzaki_id)
        REFERENCES muzaki(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel mustahik (Penerima manfaat zakat)
CREATE TABLE mustahik (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nik CHAR(16) NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    kategori_asnaf_id TINYINT UNSIGNED NOT NULL,
    alamat_rt_rw VARCHAR(150) NOT NULL,
    status_verifikasi ENUM('Menunggu', 'Layak', 'Tidak_Layak', 'Kedaluwarsa') NOT NULL DEFAULT 'Menunggu',
    tanggal_verifikasi_terakhir DATE NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_mustahik_nik UNIQUE (nik),
    CONSTRAINT fk_mustahik_asnaf FOREIGN KEY (kategori_asnaf_id)
        REFERENCES kategori_asnaf(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel verifikasi_mustahik (Riwayat survei kelayakan tahunan)
CREATE TABLE verifikasi_mustahik (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    mustahik_id BIGINT UNSIGNED NOT NULL,
    verifikator_id BIGINT UNSIGNED NOT NULL,
    tanggal_verifikasi DATE NOT NULL,
    hasil ENUM('Layak', 'Tidak_Layak') NOT NULL,
    catatan_survei TEXT NULL,
    CONSTRAINT fk_verifikasi_mustahik FOREIGN KEY (mustahik_id)
        REFERENCES mustahik(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_verifikasi_pengguna FOREIGN KEY (verifikator_id)
        REFERENCES pengguna_sistem(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- KLASTER C: TRANSAKSI PENGHIMPUNAN (INFLOW & VOID SUPPORT)
-- ============================================================================

-- 9. Tabel transaksi_penghimpunan (Header kwitansi setoran)
CREATE TABLE transaksi_penghimpunan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_kwitansi VARCHAR(35) NOT NULL,
    muzaki_id BIGINT UNSIGNED NOT NULL,
    periode_id INT UNSIGNED NOT NULL,
    amil_id BIGINT UNSIGNED NOT NULL,
    tanggal_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    metode_bayar ENUM('Tunai', 'Transfer', 'QRIS', 'Beras', 'Campuran') NOT NULL DEFAULT 'Tunai',
    total_nominal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_beras_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    status_transaksi ENUM('Sah', 'Dibatalkan') NOT NULL DEFAULT 'Sah',
    alasan_batal VARCHAR(255) NULL,
    CONSTRAINT uq_penghimpunan_kwitansi UNIQUE (no_kwitansi),
    CONSTRAINT chk_penghimpunan_total_uang CHECK (total_nominal >= 0),
    CONSTRAINT chk_penghimpunan_total_beras CHECK (total_beras_kg >= 0),
    CONSTRAINT fk_penghimpunan_muzaki FOREIGN KEY (muzaki_id)
        REFERENCES muzaki(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penghimpunan_periode FOREIGN KEY (periode_id)
        REFERENCES periode_ramadhan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penghimpunan_amil FOREIGN KEY (amil_id)
        REFERENCES pengguna_sistem(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Tabel detail_penghimpunan (Rincian multi-item pos dana per kwitansi)
CREATE TABLE detail_penghimpunan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    transaksi_id BIGINT UNSIGNED NOT NULL,
    jenis_dana_id BIGINT UNSIGNED NOT NULL,
    jumlah_jiwa INT UNSIGNED NOT NULL DEFAULT 1,
    nominal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    berat_beras_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT chk_detail_himpun_jiwa CHECK (jumlah_jiwa >= 1),
    CONSTRAINT chk_detail_himpun_nominal CHECK (nominal >= 0),
    CONSTRAINT chk_detail_himpun_beras CHECK (berat_beras_kg >= 0),
    CONSTRAINT chk_detail_himpun_nilai_ada CHECK (nominal > 0 OR berat_beras_kg > 0),
    CONSTRAINT fk_detail_himpun_transaksi FOREIGN KEY (transaksi_id)
        REFERENCES transaksi_penghimpunan(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detail_himpun_dana FOREIGN KEY (jenis_dana_id)
        REFERENCES jenis_dana(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- KLASTER D: PROGRAM, PENYALURAN (OUTFLOW), & AUDIT LOG
-- ============================================================================

-- 11. Tabel program_penyaluran (Rencana program distribusi)
CREATE TABLE program_penyaluran (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode_program VARCHAR(30) NOT NULL,
    nama_program VARCHAR(150) NOT NULL,
    jenis_dana_id BIGINT UNSIGNED NOT NULL,
    periode_id INT UNSIGNED NOT NULL,
    anggaran_rencana DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    target_beras_kg DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    target_penerima_kk INT UNSIGNED NOT NULL DEFAULT 0,
    khusus_amil TINYINT(1) NOT NULL DEFAULT 0,
    status_program ENUM('Draft', 'Berjalan', 'Selesai') NOT NULL DEFAULT 'Draft',
    CONSTRAINT uq_program_kode UNIQUE (kode_program),
    CONSTRAINT chk_program_anggaran CHECK (anggaran_rencana >= 0),
    CONSTRAINT chk_program_target_beras CHECK (target_beras_kg >= 0),
    CONSTRAINT fk_program_dana FOREIGN KEY (jenis_dana_id)
        REFERENCES jenis_dana(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_program_periode FOREIGN KEY (periode_id)
        REFERENCES periode_ramadhan(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Tabel penyaluran_dana (Header Bukti Kas Keluar / BKK)
CREATE TABLE penyaluran_dana (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_bkk VARCHAR(35) NOT NULL,
    program_id BIGINT UNSIGNED NOT NULL,
    jenis_dana_id BIGINT UNSIGNED NOT NULL,
    pembuat_id BIGINT UNSIGNED NOT NULL,
    penyetuju_id BIGINT UNSIGNED NULL,
    tanggal_penyaluran DATE NOT NULL,
    total_disalurkan DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_beras_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    status_persetujuan ENUM('Draft', 'Disetujui', 'Disalurkan', 'Ditolak') NOT NULL DEFAULT 'Draft',
    catatan_penolakan VARCHAR(255) NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_penyaluran_bkk UNIQUE (no_bkk),
    CONSTRAINT chk_penyaluran_total_uang CHECK (total_disalurkan >= 0),
    CONSTRAINT chk_penyaluran_total_beras CHECK (total_beras_kg >= 0),
    CONSTRAINT fk_penyaluran_program FOREIGN KEY (program_id)
        REFERENCES program_penyaluran(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penyaluran_dana FOREIGN KEY (jenis_dana_id)
        REFERENCES jenis_dana(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penyaluran_pembuat FOREIGN KEY (pembuat_id)
        REFERENCES pengguna_sistem(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penyaluran_penyetuju FOREIGN KEY (penyetuju_id)
        REFERENCES pengguna_sistem(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Tabel detail_penyaluran_mustahik (Daftar multi-penerima per BKK & log serah terima fisik)
CREATE TABLE detail_penyaluran_mustahik (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    penyaluran_id BIGINT UNSIGNED NOT NULL,
    mustahik_id BIGINT UNSIGNED NOT NULL,
    nominal_diterima DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    beras_diterima_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    status_serah_terima ENUM('Belum', 'Sudah') NOT NULL DEFAULT 'Belum',
    waktu_serah_terima DATETIME NULL,
    petugas_serah_id BIGINT UNSIGNED NULL,
    CONSTRAINT uq_bkk_mustahik UNIQUE (penyaluran_id, mustahik_id),
    CONSTRAINT chk_detail_salur_nominal CHECK (nominal_diterima >= 0),
    CONSTRAINT chk_detail_salur_beras CHECK (beras_diterima_kg >= 0),
    CONSTRAINT chk_detail_salur_nilai_ada CHECK (nominal_diterima > 0 OR beras_diterima_kg > 0),
    CONSTRAINT fk_detail_salur_header FOREIGN KEY (penyaluran_id)
        REFERENCES penyaluran_dana(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detail_salur_mustahik FOREIGN KEY (mustahik_id)
        REFERENCES mustahik(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_detail_salur_petugas FOREIGN KEY (petugas_serah_id)
        REFERENCES pengguna_sistem(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13B. Tabel catatan_penerimaan_mustahik (Rekap frekuensi & total penerimaan per mustahik, periode, tahun, & jenis zakat)
CREATE TABLE catatan_penerimaan_mustahik (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tahun_masehi YEAR NOT NULL,
    periode_id INT UNSIGNED NOT NULL,
    mustahik_id BIGINT UNSIGNED NOT NULL,
    jenis_dana_id BIGINT UNSIGNED NOT NULL,
    jumlah_diterima_kali INT UNSIGNED NOT NULL DEFAULT 0,
    total_nominal_diterima DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_beras_diterima_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    terakhir_diterima_pada DATETIME NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_catatan_mustahik_periode_dana UNIQUE (tahun_masehi, periode_id, mustahik_id, jenis_dana_id),
    CONSTRAINT fk_catatan_periode FOREIGN KEY (periode_id)
        REFERENCES periode_ramadhan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_catatan_mustahik FOREIGN KEY (mustahik_id)
        REFERENCES mustahik(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_catatan_jenis_dana FOREIGN KEY (jenis_dana_id)
        REFERENCES jenis_dana(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Tabel log_audit_zis (Desain Fisik: PARTITION BY RANGE per tahun)
CREATE TABLE log_audit_zis (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama_tabel VARCHAR(60) NOT NULL,
    record_id BIGINT UNSIGNED NOT NULL,
    aksi ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    data_lama LONGTEXT NULL,
    data_baru LONGTEXT NULL,
    dilakukan_oleh VARCHAR(100) NOT NULL,
    waktu_kejadian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id, waktu_kejadian)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
PARTITION BY RANGE (YEAR(waktu_kejadian)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p2027 VALUES LESS THAN (2028),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- ============================================================================
-- INDEXING (Optimasi Query Laporan, Indeks RT/RW & Uji EXPLAIN 52.000+ Baris)
-- ============================================================================

CREATE INDEX idx_penghimpunan_periode_tgl
    ON transaksi_penghimpunan (periode_id, status_transaksi, tanggal_transaksi);

CREATE INDEX idx_detail_himpun_dana_trx
    ON detail_penghimpunan (jenis_dana_id, transaksi_id);

CREATE INDEX idx_mustahik_status_asnaf
    ON mustahik (status_verifikasi, kategori_asnaf_id);

CREATE INDEX idx_mustahik_rt_rw
    ON mustahik (alamat_rt_rw, kategori_asnaf_id, status_verifikasi);

CREATE INDEX idx_muzaki_rt_rw
    ON muzaki (alamat_rt_rw);

CREATE INDEX idx_penyaluran_status_tgl
    ON penyaluran_dana (status_persetujuan, tanggal_penyaluran);
-- ============================================================================
-- KLASTER E: GALERI DOKUMENTASI KEGIATAN PUBLIK
-- ============================================================================

-- 15. Tabel galeri_kegiatan (Bukti visual dokumentasi penyaluran & layanan amil)
CREATE TABLE IF NOT EXISTS galeri_kegiatan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    judul VARCHAR(150) NOT NULL,
    kategori ENUM('Zakat_Fitrah', 'Zakat_Mal', 'Santunan_Dhuafa', 'Pemberdayaan', 'Tanggap_Bencana', 'Kegiatan_Amil') NOT NULL DEFAULT 'Zakat_Fitrah',
    deskripsi TEXT NULL,
    gambar_url VARCHAR(255) NOT NULL,
    tanggal_kegiatan DATE NOT NULL,
    lokasi VARCHAR(100) NULL,
    jumlah_penerima INT UNSIGNED NULL DEFAULT 0,
    is_tampil TINYINT(1) NOT NULL DEFAULT 1,
    urutan INT NOT NULL DEFAULT 0,
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_galeri_tampil (is_tampil, urutan, tanggal_kegiatan),
    INDEX idx_galeri_kategori (kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
