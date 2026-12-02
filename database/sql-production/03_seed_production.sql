-- ============================================================================
-- PRODUCTION SEED: 03_seed_production.sql (Data Master Awal Bersih)
-- Proyek: SI-LAZ Masjid Istiqamah Rumbai
-- Catatan:
--   1. Hanya memuat data master wajib agar sistem langsung bisa dipakai.
--   2. TIDAK memuat data dummy muzaki, mustahik, maupun transaksi palsu.
--   3. PENTING: Segera ubah kata sandi akun Admin setelah login pertama kali.
-- ============================================================================

-- ============================================================================
-- 1. DATA MASTER KATEGORI ASNAF (8 Golongan Wajib QS. At-Taubah: 60)
-- ============================================================================
INSERT IGNORE INTO kategori_asnaf (id, kode_asnaf, nama_asnaf, deskripsi) VALUES
(1, 'ASN-01', 'Fakir', 'Orang yang hampir tidak memiliki apa-apa sehingga tidak mampu memenuhi kebutuhan pokok hidup.'),
(2, 'ASN-02', 'Miskin', 'Orang yang memiliki harta namun tidak cukup untuk memenuhi kebutuhan dasar sehari-hari.'),
(3, 'ASN-03', 'Amil', 'Panitia yang mengumpulkan dan mendistribusikan zakat (hak maksimal 12,5% per kategori zakat).'),
(4, 'ASN-04', 'Mualaf', 'Orang yang baru masuk Islam dan membutuhkan penguatan iman serta dukungan sosial.'),
(5, 'ASN-05', 'Riqab', 'Pembebasan dari belenggu penindasan atau jeratan yang membatasi kebebasan.'),
(6, 'ASN-06', 'Gharimin', 'Orang yang berutang untuk kebutuhan halal dan tidak sanggup melunasinya.'),
(7, 'ASN-07', 'Fisabilillah', 'Orang atau lembaga yang berjuang di jalan Allah (dakwah, pendidikan Islam, masjid).'),
(8, 'ASN-08', 'Ibnu Sabil', 'Musafir yang kehabisan bekal dalam perjalanan ketaatan.');

-- ============================================================================
-- 2. DATA MASTER HIERARKI JENIS DANA (Saldo Awal 0,00)
-- ============================================================================
INSERT IGNORE INTO jenis_dana (id, parent_id, kode_dana, nama_dana, kategori_utama, is_terikat, saldo_tersedia, saldo_beras_kg) VALUES
(1, NULL, 'ZKT-00', 'Dana Zakat (Induk)', 'Zakat', 1, 0.00, 0.00),
(2, NULL, 'INF-00', 'Dana Infak & Sedekah (Induk)', 'Infak_Sedekah', 0, 0.00, 0.00),
(3, NULL, 'WKF-00', 'Dana Wakaf (Induk)', 'Wakaf', 1, 0.00, 0.00),
(4, 1, 'ZKT-FTR', 'Zakat Fitrah Ramadhan', 'Zakat', 1, 0.00, 0.00),
(5, 1, 'ZKT-MAL', 'Zakat Mal (Induk)', 'Zakat', 1, 0.00, 0.00),
(9, 5, 'ZKT-PRF', 'Zakat Profesi / Penghasilan', 'Zakat', 1, 0.00, 0.00),
(10, 5, 'ZKT-PRN', 'Zakat Perniagaan & Simpanan', 'Zakat', 1, 0.00, 0.00);

-- ============================================================================
-- 3. DATA MASTER PERIODE RAMADHAN AWAL (Sesuaikan tarif lewat menu Master Periode)
-- ============================================================================
INSERT IGNORE INTO periode_ramadhan (id, tahun_hijriah, tahun_masehi, beras_per_jiwa_kg, nominal_fitrah_per_jiwa, status_aktif) VALUES
(1, '1447 H', 2026, 2.50, 45000.00, 1);

-- ============================================================================
-- 4. AKUN ADMINISTRATOR AWAL
--    Username : admin_laz
--    Email    : admin@lazmasjid.id
--    Password : password123  <-- WAJIB SEGERA DIGANTI SETELAH LOGIN PERTAMA
--    Akun Ketua DKM, Amil Penerima, Verifikator, dan Staf Penyaluran dapat
--    ditambahkan langsung melalui menu Master Data -> Pengguna Sistem.
-- ============================================================================
INSERT IGNORE INTO pengguna_sistem (id, nama_lengkap, username, email, no_hp, password_hash, peran, status_aktif) VALUES
(1, 'Administrator LAZ Masjid Istiqamah', 'admin_laz', 'admin@lazmasjid.id', '081275000001', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Admin', 1);
