-- ============================================================================
-- PRODUCTION DEMO SEED (KHUSUS PRESENTASI / DOSEN): 04_seed_demo_dosen.sql
-- Proyek: SI-LAZ Masjid Istiqamah Rumbai
-- Catatan Penggunaan:
--   1. Pilih SALAH SATU saat import:
--      - Gunakan 03_seed_production.sql jika ingin database kosong bersih (production murni).
--      - Gunakan 04_seed_demo_dosen.sql (file ini) jika ingin contoh data ringkas untuk demo.
--   2. Jumlah data dibuat ringkas (12 Muzaki, 10 Mustahik, 16 Kwitansi, 8 BKK) agar mudah diperiksa.
--   3. Dana Zakat Fitrah Ramadhan (ZKT-FTR) tersalurkan 100% HABIS (Rp 0 & 0,00 kg)
--      karena saat ini bukan bulan Ramadhan.
--   4. Dana Zakat Profesi (ZKT-PRF) & Perniagaan (ZKT-PRN) tetap memiliki sisa saldo
--      karena berlaku sepanjang tahun (siap dipakai untuk demo pengajuan BKK baru).
--   5. Bebas USE, GRANT, dan DEFINER (kompatibel 1 user database di hosting & VPS).
-- ============================================================================

SET @app_user = 'admin_laz (Admin)';

-- ============================================================================
-- 1. DATA MASTER KATEGORI ASNAF (8 Golongan Wajib QS. At-Taubah: 60)
-- ============================================================================
INSERT INTO kategori_asnaf (id, kode_asnaf, nama_asnaf, deskripsi) VALUES
(1, 'ASN-01', 'Fakir', 'Orang yang hampir tidak memiliki apa-apa sehingga tidak mampu memenuhi kebutuhan pokok hidup.'),
(2, 'ASN-02', 'Miskin', 'Orang yang memiliki harta namun tidak cukup untuk memenuhi kebutuhan dasar sehari-hari.'),
(3, 'ASN-03', 'Amil', 'Panitia yang mengumpulkan dan mendistribusikan zakat (hak maksimal 12,5% per kategori zakat).'),
(4, 'ASN-04', 'Mualaf', 'Orang yang baru masuk Islam dan membutuhkan penguatan iman serta dukungan sosial.'),
(5, 'ASN-05', 'Riqab', 'Pembebasan dari belenggu penindasan atau jeratan yang membatasi kebebasan.'),
(6, 'ASN-06', 'Gharimin', 'Orang yang berutang untuk kebutuhan halal dan tidak sanggup melunasinya.'),
(7, 'ASN-07', 'Fisabilillah', 'Orang atau lembaga yang berjuang di jalan Allah (dakwah, pendidikan Islam, masjid).'),
(8, 'ASN-08', 'Ibnu Sabil', 'Musafir yang kehabisan bekal dalam perjalanan ketaatan.');

-- ============================================================================
-- 2. DATA MASTER HIERARKI JENIS DANA (Saldo awal 0, terisi otomatis via Trigger)
-- ============================================================================
INSERT INTO jenis_dana (id, parent_id, kode_dana, nama_dana, kategori_utama, is_terikat, saldo_tersedia, saldo_beras_kg) VALUES
(1, NULL, 'ZKT-00', 'Dana Zakat (Induk)', 'Zakat', 1, 0.00, 0.00),
(2, NULL, 'INF-00', 'Dana Infak & Sedekah (Induk)', 'Infak_Sedekah', 0, 0.00, 0.00),
(3, NULL, 'WKF-00', 'Dana Wakaf (Induk)', 'Wakaf', 1, 0.00, 0.00),
(4, 1, 'ZKT-FTR', 'Zakat Fitrah Ramadhan', 'Zakat', 1, 0.00, 0.00),
(5, 1, 'ZKT-MAL', 'Zakat Mal (Induk)', 'Zakat', 1, 0.00, 0.00),
(9, 5, 'ZKT-PRF', 'Zakat Profesi / Penghasilan', 'Zakat', 1, 0.00, 0.00),
(10, 5, 'ZKT-PRN', 'Zakat Perniagaan & Simpanan', 'Zakat', 1, 0.00, 0.00);

-- ============================================================================
-- 3. DATA MASTER PERIODE RAMADHAN (2025 Nonaktif untuk YoY, 2026 Aktif)
-- ============================================================================
INSERT INTO periode_ramadhan (id, tahun_hijriah, tahun_masehi, beras_per_jiwa_kg, nominal_fitrah_per_jiwa, status_aktif) VALUES
(1, '1446 H', 2025, 2.50, 40000.00, 0),
(2, '1447 H', 2026, 2.50, 45000.00, 1);

-- ============================================================================
-- 4. AKUN PANITIA DEMO (5 Peran RBAC - Password default: password123)
-- ============================================================================
INSERT INTO pengguna_sistem (id, nama_lengkap, username, email, no_hp, password_hash, peran, status_aktif) VALUES
(1, 'Labib Abdullah', 'admin_laz', 'admin@lazmasjid.id', '081275000001', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Admin', 1),
(2, 'Ustadz Ahmad Fauzi', 'ketua_dkm', 'ketua@lazmasjid.id', '081275000002', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Ketua_DKM', 1),
(3, 'Rizky Pratama', 'amil_loket1', 'amil1@lazmasjid.id', '081275000003', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Amil_Penerima', 1),
(4, 'Hendra Saputra', 'verifikator_rt', 'surveyor@lazmasjid.id', '081275000004', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Verifikator', 1),
(5, 'Fadlan Hakim', 'staf_penyaluran', 'penyaluran@lazmasjid.id', '081275000005', '$2y$12$c.Arqa0US8rFQC2JzeYKFuzB6Mi/yQHydzulPhbmL8/xjEB/1DAQe', 'Staf_Penyaluran', 1);

-- ============================================================================
-- 5. DATA MUZAKI CONTOH (12 Muzaki Ringkas + Anggota Keluarga KK)
-- ============================================================================
INSERT INTO muzaki (id, nik, nama_lengkap, no_hp, alamat_rt_rw, jenis_muzaki) VALUES
(1, '1471011402050001', 'H. Sulaiman Rasyid', '081275001101', 'RT 01 / RW 03 Kel. Umban Sari', 'KK_Keluarga'),
(2, '1471012205880002', 'Budi Santoso', '081365002202', 'RT 02 / RW 03 Kel. Umban Sari', 'KK_Keluarga'),
(3, '1471011011950003', 'dr. Siti Aminah', '085271003303', 'RT 03 / RW 03 Kel. Umban Sari', 'Individu'),
(4, '1471010508820004', 'Ir. Hendri Wijaya', '081268004404', 'RT 01 / RW 04 Kel. Umban Sari', 'KK_Keluarga'),
(5, '1471011903900005', 'Rahmat Hidayat', '082284005505', 'RT 04 / RW 03 Kel. Umban Sari', 'KK_Keluarga'),
(6, '1471012807790006', 'Drs. H. Zulkifli', '081175006606', 'RT 01 / RW 03 Kel. Umban Sari', 'KK_Keluarga'),
(7, '1471010409920007', 'Fajar Nugroho, S.T.', '085364007707', 'RT 02 / RW 04 Kel. Umban Sari', 'KK_Keluarga'),
(8, '1471011706850008', 'Hj. Fatimah Azzahra', '081276008808', 'RT 03 / RW 04 Kel. Umban Sari', 'Individu'),
(9, '1471013012800009', 'Agus Salim, M.Pd.', '081371009909', 'RT 04 / RW 04 Kel. Umban Sari', 'KK_Keluarga'),
(10, '1471011104960010', 'Muhammad Ilham', '082170001010', 'RT 01 / RW 03 Kel. Umban Sari', 'Individu'),
(11, '1471011508840011', 'H. Syamsul Bahri', '081277001111', 'RT 02 / RW 03 Kel. Umban Sari', 'KK_Keluarga'),
(12, '1471012403910012', 'Rina Marlina, S.E.', '081378001212', 'RT 03 / RW 03 Kel. Umban Sari', 'Individu');

INSERT INTO anggota_keluarga_muzaki (muzaki_id, nama_anggota, status_hubungan) VALUES
(1, 'H. Sulaiman Rasyid', 'Kepala_Keluarga'),
(1, 'Hj. Nurhayati', 'Istri'),
(1, 'Farhan Rasyid', 'Anak'),
(1, 'Nabila Rasyid', 'Anak'),
(2, 'Budi Santoso', 'Kepala_Keluarga'),
(2, 'Ratna Dewi', 'Istri'),
(2, 'Alif Santoso', 'Anak'),
(2, 'Zahra Santoso', 'Anak'),
(4, 'Ir. Hendri Wijaya', 'Kepala_Keluarga'),
(4, 'Sri Wahyuni', 'Istri'),
(4, 'Dina Wijaya', 'Anak'),
(4, 'Raka Wijaya', 'Anak'),
(4, 'Nenek Aminah', 'Tanggungan_Lain'),
(5, 'Rahmat Hidayat', 'Kepala_Keluarga'),
(5, 'Lestari Putri', 'Istri'),
(5, 'Arkan Hidayat', 'Anak'),
(6, 'Drs. H. Zulkifli', 'Kepala_Keluarga'),
(6, 'Hj. Rohimah', 'Istri'),
(6, 'Tariq Zulkifli', 'Anak'),
(6, 'Salma Zulkifli', 'Anak'),
(7, 'Fajar Nugroho, S.T.', 'Kepala_Keluarga'),
(7, 'Dewi Kartika', 'Istri'),
(7, 'Hafizh Nugroho', 'Anak'),
(7, 'Alya Nugroho', 'Anak');

-- ============================================================================
-- 6. DATA MUSTAHIK CONTOH (10 Mustahik - Mencakup Semua Status & Asnaf)
-- ============================================================================
INSERT INTO mustahik (id, nik, nama_lengkap, kategori_asnaf_id, alamat_rt_rw, status_verifikasi, tanggal_verifikasi_terakhir) VALUES
(1, '1471020101600001', 'Nenek Rohana', 1, 'RT 01 / RW 03', 'Layak', CURDATE() - INTERVAL 15 DAY),
(2, '1471021204720002', 'Pak Kardiman', 2, 'RT 02 / RW 03', 'Layak', CURDATE() - INTERVAL 20 DAY),
(3, '1471021809850003', 'Ibu Suryani (Janda)', 2, 'RT 03 / RW 03', 'Layak', CURDATE() - INTERVAL 10 DAY),
(4, '1471022512980004', 'Saudara Kevin (Mualaf)', 4, 'RT 04 / RW 03', 'Layak', CURDATE() - INTERVAL 5 DAY),
(5, '1471020303750005', 'Pak Junaidi', 2, 'RT 02 / RW 04', 'Layak', CURDATE() - INTERVAL 7 DAY),
(6, '1471021506800007', 'Panitia Amil Masjid Istiqamah', 3, 'RT 01 / RW 03', 'Layak', CURDATE() - INTERVAL 2 DAY),
(7, '1471021908770008', 'Pak Dedi (Gharimin)', 6, 'RT 03 / RW 03', 'Layak', CURDATE() - INTERVAL 12 DAY),
(8, '1471022103890009', 'Ustadz Hafiz (Guru TPQ)', 7, 'RT 01 / RW 03', 'Layak', CURDATE() - INTERVAL 8 DAY),
(9, '1471021411950010', 'Saudara Ridwan (Ibnu Sabil)', 8, 'RT 01 / RW 03', 'Layak', CURDATE() - INTERVAL 3 DAY),
(10, '1471020907680006', 'Pak Mulyadi (Calon Baru)', 1, 'RT 01 / RW 04', 'Menunggu', NULL);

INSERT INTO verifikasi_mustahik (mustahik_id, verifikator_id, tanggal_verifikasi, hasil, catatan_survei) VALUES
(1, 4, CURDATE() - INTERVAL 15 DAY, 'Layak', 'Lansia sebatang kara, tidak memiliki penghasilan tetap.'),
(2, 4, CURDATE() - INTERVAL 20 DAY, 'Layak', 'Buruh harian lepas dengan 4 tanggungan anak sekolah.'),
(3, 4, CURDATE() - INTERVAL 10 DAY, 'Layak', 'Janda dengan 3 anak kecil, rumah kontrakan petak.'),
(4, 4, CURDATE() - INTERVAL 5 DAY, 'Layak', 'Baru bersyahadat, membutuhkan pendampingan dan santunan.'),
(5, 4, CURDATE() - INTERVAL 7 DAY, 'Layak', 'Pekerja serabutan dengan tanggungan 2 balita.'),
(6, 2, CURDATE() - INTERVAL 2 DAY, 'Layak', 'SK Kepanitiaan Amil Zakat Masjid Istiqamah 1447 H.'),
(7, 4, CURDATE() - INTERVAL 12 DAY, 'Layak', 'Terlilit utang biaya pengobatan keluarga di rumah sakit.'),
(8, 4, CURDATE() - INTERVAL 8 DAY, 'Layak', 'Pengajar sukarela TPQ dan rumah tahfidz masjid.'),
(9, 4, CURDATE() - INTERVAL 3 DAY, 'Layak', 'Musafir kehabisan bekal dalam perjalanan pulang kampung.');

-- ============================================================================
-- 7. PROGRAM PENYALURAN
--    - Program Ramadhan 1446 H & 1447 H berstatus Selesai (bukan bulan Ramadhan)
--    - Program Zakat Mal (Profesi & Perniagaan) 2026 berstatus Berjalan
-- ============================================================================
INSERT INTO program_penyaluran (id, kode_program, nama_program, jenis_dana_id, periode_id, anggaran_rencana, target_beras_kg, target_penerima_kk, khusus_amil, status_program) VALUES
(1, 'PRG-FTR-25', 'Distribusi Zakat Fitrah Fakir Miskin 1446 H', 4, 1, 280000.00, 8.75, 2, 0, 'Selesai'),
(2, 'PRG-AML-25', 'Operasional Amil Zakat Fitrah 1446 H', 4, 1, 40000.00, 1.25, 1, 1, 'Selesai'),
(3, 'PRG-PRF-25', 'Santunan Gharimin & Mualaf Zakat Profesi 2025', 9, 1, 1500000.00, 0.00, 2, 0, 'Selesai'),
(4, 'PRG-FTR-26', 'Distribusi Zakat Fitrah Fakir Miskin 1447 H', 4, 2, 630000.00, 17.50, 4, 0, 'Selesai'),
(5, 'PRG-AML-26', 'Operasional Amil Zakat Fitrah 1447 H', 4, 2, 90000.00, 2.50, 1, 1, 'Selesai'),
(6, 'PRG-PRF-26', 'Santunan Mualaf & Gharimin Zakat Profesi 2026', 9, 2, 4000000.00, 0.00, 4, 0, 'Berjalan'),
(7, 'PRG-PRN-26', 'Kafalah Fisabilillah & Ibnu Sabil 2026', 10, 2, 5000000.00, 0.00, 4, 0, 'Berjalan');

-- ============================================================================
-- 8. TRANSAKSI PENGHIMPUNAN CONTOH (16 Kwitansi Ringkas - 2025 & 2026)
--    Ringkasan Pemasukan ZKT-FTR:
--      - 2025 (1446 H): Uang Rp 320.000 + Beras 10,00 kg
--      - 2026 (1447 H): Uang Rp 720.000 + Beras 20,00 kg
--    Ringkasan Pemasukan Zakat Mal (Sepanjang Tahun):
--      - ZKT-PRF: Rp 2.000.000 (2025) + Rp 4.500.000 (2026) = Rp 6.500.000
--      - ZKT-PRN: Rp 6.000.000 (2026)
-- ============================================================================

-- ---- Tahun 2025 (1446 H - Baseline YoY) ----
INSERT INTO transaksi_penghimpunan (id, no_kwitansi, muzaki_id, periode_id, amil_id, tanggal_transaksi, metode_bayar, total_nominal, total_beras_kg, status_transaksi) VALUES
(1, 'KWZ-202503-000001', 1, 1, 3, '2025-03-22 19:30:00', 'Tunai', 160000.00, 0.00, 'Sah'),
(2, 'KWZ-202503-000002', 2, 1, 3, '2025-03-24 20:00:00', 'QRIS', 160000.00, 0.00, 'Sah'),
(3, 'KWZ-202503-000003', 6, 1, 3, '2025-03-26 17:15:00', 'Beras', 0.00, 10.00, 'Sah'),
(4, 'KWZ-202506-000004', 3, 1, 1, '2025-06-12 10:00:00', 'Transfer', 2000000.00, 0.00, 'Sah');

INSERT INTO detail_penghimpunan (transaksi_id, jenis_dana_id, jumlah_jiwa, nominal, berat_beras_kg) VALUES
(1, 4, 4, 160000.00, 0.00),
(2, 4, 4, 160000.00, 0.00),
(3, 4, 4, 0.00, 10.00),
(4, 9, 1, 2000000.00, 0.00);

-- ---- Tahun 2026 (1447 H - Ramadhan telah selesai + Zakat Mal berjalan) ----
INSERT INTO transaksi_penghimpunan (id, no_kwitansi, muzaki_id, periode_id, amil_id, tanggal_transaksi, metode_bayar, total_nominal, total_beras_kg, status_transaksi) VALUES
(5,  'KWZ-202603-000005', 1,  2, 3, '2026-03-10 19:45:00', 'Tunai',    180000.00, 0.00, 'Sah'),
(6,  'KWZ-202603-000006', 2,  2, 3, '2026-03-12 20:10:00', 'QRIS',     180000.00, 0.00, 'Sah'),
(7,  'KWZ-202603-000007', 4,  2, 3, '2026-03-14 19:20:00', 'Transfer', 225000.00, 0.00, 'Sah'),
(8,  'KWZ-202603-000008', 5,  2, 3, '2026-03-15 20:30:00', 'Tunai',    135000.00, 0.00, 'Sah'),
(9,  'KWZ-202603-000009', 6,  2, 3, '2026-03-16 16:40:00', 'Beras',         0.00, 10.00, 'Sah'),
(10, 'KWZ-202603-000010', 7,  2, 3, '2026-03-17 17:10:00', 'Beras',         0.00, 10.00, 'Sah'),
(11, 'KWZ-202605-000011', 3,  2, 1, '2026-05-08 09:30:00', 'Transfer', 1500000.00, 0.00, 'Sah'),
(12, 'KWZ-202606-000012', 8,  2, 1, '2026-06-14 11:00:00', 'Transfer', 2000000.00, 0.00, 'Sah'),
(13, 'KWZ-202607-000013', 9,  2, 3, '2026-07-19 14:15:00', 'QRIS',     1000000.00, 0.00, 'Sah'),
(14, 'KWZ-202608-000014', 10, 2, 1, '2026-08-10 10:20:00', 'Transfer', 2500000.00, 0.00, 'Sah'),
(15, 'KWZ-202609-000015', 11, 2, 1, '2026-09-12 13:45:00', 'Transfer', 1500000.00, 0.00, 'Sah'),
(16, 'KWZ-202610-000016', 12, 2, 3, '2026-10-15 15:00:00', 'Transfer', 2000000.00, 0.00, 'Sah');

INSERT INTO detail_penghimpunan (transaksi_id, jenis_dana_id, jumlah_jiwa, nominal, berat_beras_kg) VALUES
(5,  4, 4, 180000.00, 0.00),
(6,  4, 4, 180000.00, 0.00),
(7,  4, 5, 225000.00, 0.00),
(8,  4, 3, 135000.00, 0.00),
(9,  4, 4,      0.00, 10.00),
(10, 4, 4,      0.00, 10.00),
(11, 9, 1, 1500000.00, 0.00),
(12, 9, 1, 2000000.00, 0.00),
(13, 9, 1, 1000000.00, 0.00),
(14, 10, 1, 2500000.00, 0.00),
(15, 10, 1, 1500000.00, 0.00),
(16, 10, 1, 2000000.00, 0.00);

-- ============================================================================
-- 9. PENYALURAN BKK (Zakat Fitrah HABIS 100% -> Sisa Rp 0 & 0,00 kg)
-- ============================================================================

-- ---- Penyaluran Ramadhan 1446 H (2025) - ZKT-FTR habis 100% ----
-- BKK-2025-001: 87,5% Non-Amil (Rp 280.000 + 8,75 kg)
CALL sp_buat_pengajuan_penyaluran('BKK-2025-001', 1, 4, 5, 1, 150000.00, 5.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2025-001'), 2, 130000.00, 3.75);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2025-001';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2025-001'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2025-03-29' WHERE no_bkk = 'BKK-2025-001';

-- BKK-2025-002: 12,5% Hak Amil (Rp 40.000 + 1,25 kg)
CALL sp_buat_pengajuan_penyaluran('BKK-2025-002', 2, 4, 5, 6, 40000.00, 1.25);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2025-002';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2025-002'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2025-03-29' WHERE no_bkk = 'BKK-2025-002';

-- BKK-2025-003: Zakat Profesi 2025 (Rp 1.500.000)
CALL sp_buat_pengajuan_penyaluran('BKK-2025-003', 3, 9, 5, 4, 750000.00, 0.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2025-003'), 7, 750000.00, 0.00);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2025-003';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2025-003'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2025-07-10' WHERE no_bkk = 'BKK-2025-003';

-- ---- Penyaluran Ramadhan 1447 H (2026) - ZKT-FTR HABIS 100% (Rp 0 & 0,00 kg) ----
-- BKK-2026-001: 87,5% Non-Amil (Rp 630.000 + 17,50 kg)
CALL sp_buat_pengajuan_penyaluran('BKK-2026-001', 4, 4, 5, 1, 200000.00, 5.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-001'), 2, 180000.00, 5.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-001'), 3, 150000.00, 5.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-001'), 5, 100000.00, 2.50);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2026-001';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-001'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2026-03-19' WHERE no_bkk = 'BKK-2026-001';

-- BKK-2026-002: 12,5% Hak Amil (Rp 90.000 + 2,50 kg) -> Sisa ZKT-FTR tepat Rp 0 & 0,00 kg
CALL sp_buat_pengajuan_penyaluran('BKK-2026-002', 5, 4, 5, 6, 90000.00, 2.50);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2026-002';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-002'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2026-03-19' WHERE no_bkk = 'BKK-2026-002';

-- ---- Penyaluran Zakat Mal 2026 (Sepanjang Tahun - masih ada sisa saldo untuk demo) ----
-- BKK-2026-003: Zakat Profesi (Rp 2.500.000 -> Sisa ZKT-PRF: Rp 2.500.000)
CALL sp_buat_pengajuan_penyaluran('BKK-2026-003', 6, 9, 5, 4, 1000000.00, 0.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-003'), 7, 1500000.00, 0.00);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2026-003';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-003'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2026-08-18' WHERE no_bkk = 'BKK-2026-003';

-- BKK-2026-004: Zakat Perniagaan (Rp 3.000.000 -> Sisa ZKT-PRN: Rp 3.000.000)
CALL sp_buat_pengajuan_penyaluran('BKK-2026-004', 7, 10, 5, 8, 2000000.00, 0.00);
CALL sp_tambah_mustahik_bkk((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-004'), 9, 1000000.00, 0.00);
UPDATE penyaluran_dana SET status_persetujuan = 'Disetujui', penyetuju_id = 2 WHERE no_bkk = 'BKK-2026-004';
CALL sp_eksekusi_penyaluran((SELECT id FROM penyaluran_dana WHERE no_bkk = 'BKK-2026-004'), 2);
UPDATE penyaluran_dana SET tanggal_penyaluran = '2026-10-20' WHERE no_bkk = 'BKK-2026-004';

-- ============================================================================
-- 10. SINKRONISASI CATATAN PENERIMAAN MUSTAHIK & GALERI CONTOH
-- ============================================================================
DELETE FROM catatan_penerimaan_mustahik;

INSERT INTO catatan_penerimaan_mustahik (
    tahun_masehi, periode_id, mustahik_id, jenis_dana_id,
    jumlah_diterima_kali, total_nominal_diterima, total_beras_diterima_kg, terakhir_diterima_pada
)
SELECT
    YEAR(pd.tanggal_penyaluran) AS tahun_masehi,
    pp.periode_id,
    dpm.mustahik_id,
    pd.jenis_dana_id,
    COUNT(*) AS jumlah_diterima_kali,
    SUM(dpm.nominal_diterima) AS total_nominal_diterima,
    SUM(dpm.beras_diterima_kg) AS total_beras_diterima_kg,
    MAX(pd.tanggal_penyaluran) AS terakhir_diterima_pada
FROM detail_penyaluran_mustahik dpm
INNER JOIN penyaluran_dana pd ON pd.id = dpm.penyaluran_id
INNER JOIN program_penyaluran pp ON pp.id = pd.program_id
WHERE pd.status_persetujuan = 'Disalurkan'
GROUP BY YEAR(pd.tanggal_penyaluran), pp.periode_id, dpm.mustahik_id, pd.jenis_dana_id;

INSERT INTO galeri_kegiatan (judul, kategori, deskripsi, gambar_url, tanggal_kegiatan, lokasi, jumlah_penerima, is_tampil, urutan) VALUES
('Distribusi Zakat Fitrah Ramadhan 1447 H', 'Zakat_Fitrah', 'Penyaluran tuntas 100% dana dan beras zakat fitrah kepada mustahik Fakir dan Miskin sebelum Shalat Idul Fitri.', '/images/galeri/distribusi-beras-fitrah.svg', '2026-03-19', 'Masjid Istiqamah Rumbai', 24, 1, 1),
('Santunan Pendidikan & Mualaf Zakat Profesi', 'Santunan_Dhuafa', 'Penyerahan bantuan tunai Zakat Profesi kepada penerima manfaat kategori Mualaf dan Gharimin.', '/images/galeri/santunan-pendidikan-yatim.svg', '2026-08-18', 'Aula Yayasan Istiqamah', 12, 1, 2),
('Kafalah Guru TPQ & Ibnu Sabil Zakat Perniagaan', 'Pemberdayaan', 'Penyaluran dana Zakat Perniagaan bagi pengajar TPQ (Fisabilillah) dan musafir (Ibnu Sabil).', '/images/galeri/pemberdayaan-modal-usaha.svg', '2026-10-20', 'Kec. Rumbai, Pekanbaru', 8, 1, 3),
('Pelayanan Loket Penerimaan Zakat Panitia Amil', 'Kegiatan_Amil', 'Pelayanan ijab kabul setoran zakat fitrah dan zakat mal jamaah di loket Masjid Istiqamah.', '/images/galeri/layanan-loket-amil.svg', '2026-03-15', 'Loket ZIS Masjid Istiqamah', 36, 1, 4);
