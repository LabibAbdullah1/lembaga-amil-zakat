-- ============================================================================
-- PRODUCTION OBJEK RDBMS: 02_objek_production.sql (Single-User Hosting & VPS Ready)
-- Isi: 4 VIEW, 3 FUNCTION, 15 TRIGGER, 6 STORED PROCEDURE, 1 EVENT
-- Catatan: Bebas USE, GRANT, dan DEFINER agar kompatibel dengan 1 user database.
-- ============================================================================

-- ============================================================================
-- DELIVERABLE TAHAP 1: 03_objek-v4.sql (VERSI AUDIT-HARDENED & LARAVEL-READY)
-- Proyek 10: Sistem Informasi Lembaga Amil Zakat (ZIS) & Zakat Fitrah Masjid
-- Objek: VIEW (4), FUNCTION (3), TRIGGER (15), STORED PROCEDURE (6), EVENT (1)
-- Pembaruan Hasil Audit Syariah & Pengembangan Aplikasi:
--   1. Hak Amil 12,5% (1/8) dihitung PER KATEGORI ZAKAT (ZKT-FTR, ZKT-PRF, ZKT-PRN)
--   2. Perlindungan Porsi 8 Asnaf: 7 Asnaf Non-Amil maksimal 87,5% (7/8) agar jatah Amil 12,5% terlindungi
--   3. ZKT-FTR terikat Periode Ramadhan (periode aktif dilarang ditutup sebelum ZKT-FTR habis sebelum Idul Fitri);
--      ZKT-PRF & ZKT-PRN berlaku sepanjang tahun (lintas periode)
--   4. Sinkronisasi otomatis header-detail multi-item pada INSERT, UPDATE, dan DELETE detail_penyaluran_mustahik
--   5. Kunci kecocokan jenis_dana_id antara penyaluran_dana dan program_penyaluran
--   6. Mekanisme Void/Reversal kwitansi penghimpunan (status_transaksi = 'Dibatalkan')
--   7. JSON_OBJECT() pada seluruh trigger audit + pemantauan manipulasi saldo jenis_dana
-- ============================================================================
-- ============================================================================
-- BAGIAN 1: VIEW (4 VIEW, termasuk Data Masking & filter transaksi 'Sah')
-- ============================================================================

-- VIEW 1: Laporan Penyaluran Publik (Menyamarkan NIK & Nama Lengkap Mustahik)
CREATE OR REPLACE VIEW v_laporan_penyaluran_publik AS
SELECT
    pd.no_bkk,
    pd.tanggal_penyaluran,
    pr.nama_program,
    jd.nama_dana AS sumber_dana,
    jd.kategori_utama,
    ka.nama_asnaf AS golongan_asnaf,
    CONCAT(LEFT(m.nik, 4), '********', RIGHT(m.nik, 4)) AS nik_mustahik_masked,
    CONCAT(LEFT(m.nama_lengkap, 3), '***') AS nama_mustahik_masked,
    m.alamat_rt_rw,
    dpm.nominal_diterima,
    dpm.beras_diterima_kg,
    dpm.status_serah_terima
FROM detail_penyaluran_mustahik dpm
JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
JOIN program_penyaluran pr ON pd.program_id = pr.id
JOIN jenis_dana jd ON pd.jenis_dana_id = jd.id
JOIN mustahik m ON dpm.mustahik_id = m.id
JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
WHERE pd.status_persetujuan = 'Disalurkan'
  AND YEAR(COALESCE(pd.tanggal_penyaluran, pd.created_at)) = COALESCE(
      (SELECT tahun_masehi FROM periode_ramadhan WHERE status_aktif = 1 LIMIT 1),
      YEAR(CURDATE())
  )
ORDER BY pd.tanggal_penyaluran DESC, pd.id DESC;

-- VIEW 2: Rekap Saldo & Mutasi Per Jenis Dana
CREATE OR REPLACE VIEW v_saldo_jenis_dana AS
SELECT
    jd.id,
    jd.kode_dana,
    jd.nama_dana,
    COALESCE(induk.nama_dana, 'INDUK UTAMA') AS induk_dana,
    jd.kategori_utama,
    IF(jd.is_terikat = 1, 'Terikat', 'Tidak Terikat') AS sifat_dana,
    jd.saldo_tersedia,
    jd.saldo_beras_kg,
    jd.updated_at AS terakhir_diperbarui
FROM jenis_dana jd
LEFT JOIN jenis_dana induk ON jd.parent_id = induk.id;

-- VIEW 3: Porsi Penyaluran Per Golongan 8 Asnaf
CREATE OR REPLACE VIEW v_rekap_penyaluran_asnaf AS
SELECT
    ka.kode_asnaf,
    ka.nama_asnaf,
    COUNT(DISTINCT CASE WHEN pd.id IS NOT NULL THEN dpm.mustahik_id END) AS jumlah_mustahik_terbantu,
    COALESCE(SUM(CASE WHEN pd.id IS NOT NULL THEN dpm.nominal_diterima ELSE 0.00 END), 0.00) AS total_nominal_disalurkan,
    COALESCE(SUM(CASE WHEN pd.id IS NOT NULL THEN dpm.beras_diterima_kg ELSE 0.00 END), 0.00) AS total_beras_disalurkan_kg
FROM kategori_asnaf ka
LEFT JOIN mustahik m ON ka.id = m.kategori_asnaf_id
LEFT JOIN detail_penyaluran_mustahik dpm ON m.id = dpm.mustahik_id
LEFT JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
    AND pd.status_persetujuan = 'Disalurkan'
    AND YEAR(COALESCE(pd.tanggal_penyaluran, pd.created_at)) = COALESCE(
        (SELECT tahun_masehi FROM periode_ramadhan WHERE status_aktif = 1 LIMIT 1),
        YEAR(CURDATE())
    )
GROUP BY ka.id, ka.kode_asnaf, ka.nama_asnaf;

-- VIEW 4: Rekap Penghimpunan Per Muzaki & Periode (Hanya transaksi Sah, Identitas Disamarkan Total)
CREATE OR REPLACE VIEW v_rekap_penghimpunan_muzaki AS
SELECT
    pr.tahun_hijriah,
    pr.tahun_masehi,
    'Dirahasiakan' AS nik_muzaki_masked,
    'Hamba Allah' AS nama_muzaki,
    NULL AS alamat_rt_rw,
    COUNT(tp.id) AS frekuensi_setoran,
    SUM(tp.total_nominal) AS total_donasi_uang,
    SUM(tp.total_beras_kg) AS total_donasi_beras_kg,
    MAX(tp.tanggal_transaksi) AS tanggal_transaksi_terakhir,
    MAX(tp.id) AS transaksi_terakhir_id
FROM transaksi_penghimpunan tp
JOIN muzaki mz ON tp.muzaki_id = mz.id
JOIN periode_ramadhan pr ON tp.periode_id = pr.id
WHERE tp.status_transaksi = 'Sah'
GROUP BY pr.id, pr.tahun_hijriah, pr.tahun_masehi, mz.id
ORDER BY tanggal_transaksi_terakhir DESC, transaksi_terakhir_id DESC;
-- ============================================================================
-- BAGIAN 2: FUNCTION (3 FUNCTION untuk Validasi Syariat & Otomasi Loket)
-- ============================================================================

DELIMITER //

-- FUNCTION 1: Menghitung Persentase Realisasi Hak Amil (Uang + Konversi Beras Zakat Fitrah)
DROP FUNCTION IF EXISTS fn_persentase_hak_amil //
CREATE FUNCTION fn_persentase_hak_amil(p_periode_id INT UNSIGNED)
RETURNS DECIMAL(6, 2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_total_zakat_himpun DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_total_hak_amil DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_beras_per_jiwa DECIMAL(5, 2) DEFAULT 2.50;
    DECLARE v_nominal_per_jiwa DECIMAL(12, 2) DEFAULT 45000.00;

    SELECT beras_per_jiwa_kg, nominal_fitrah_per_jiwa
    INTO v_beras_per_jiwa, v_nominal_per_jiwa
    FROM periode_ramadhan
    WHERE id = p_periode_id;

    -- Total penghimpunan zakat (uang + nilai setara rupiah dari beras zakat fitrah)
    SELECT COALESCE(SUM(
        dp.nominal + ((dp.berat_beras_kg / v_beras_per_jiwa) * v_nominal_per_jiwa)
    ), 0.00)
    INTO v_total_zakat_himpun
    FROM detail_penghimpunan dp
    JOIN transaksi_penghimpunan tp ON dp.transaksi_id = tp.id
    JOIN jenis_dana jd ON dp.jenis_dana_id = jd.id
    WHERE tp.periode_id = p_periode_id
      AND tp.status_transaksi = 'Sah'
      AND jd.kategori_utama = 'Zakat';

    -- Total hak amil (uang + nilai setara beras yang disalurkan ke ASN-03)
    SELECT COALESCE(SUM(
        dpm.nominal_diterima + ((dpm.beras_diterima_kg / v_beras_per_jiwa) * v_nominal_per_jiwa)
    ), 0.00)
    INTO v_total_hak_amil
    FROM detail_penyaluran_mustahik dpm
    JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
    JOIN program_penyaluran pr ON pd.program_id = pr.id
    JOIN jenis_dana jd ON pd.jenis_dana_id = jd.id
    JOIN mustahik m ON dpm.mustahik_id = m.id
    JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
    WHERE pr.periode_id = p_periode_id
      AND jd.kategori_utama = 'Zakat'
      AND ka.kode_asnaf = 'ASN-03'
      AND pd.status_persetujuan IN ('Disetujui', 'Disalurkan');

    IF v_total_zakat_himpun = 0 THEN
        RETURN 0.00;
    END IF;

    RETURN ROUND((v_total_hak_amil / v_total_zakat_himpun) * 100, 2);
END //

-- FUNCTION 2: Mengecek Validitas Kelayakan Mustahik (Status = Layak & Verifikasi <= 365 hari)
DROP FUNCTION IF EXISTS fn_cek_kelayakan_mustahik //
CREATE FUNCTION fn_cek_kelayakan_mustahik(p_mustahik_id BIGINT UNSIGNED)
RETURNS TINYINT(1)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_valid TINYINT(1) DEFAULT 0;

    SELECT COUNT(*)
    INTO v_valid
    FROM mustahik
    WHERE id = p_mustahik_id
      AND status_verifikasi = 'Layak'
      AND tanggal_verifikasi_terakhir IS NOT NULL
      AND DATEDIFF(CURDATE(), tanggal_verifikasi_terakhir) <= 365;

    RETURN IF(v_valid > 0, 1, 0);
END //

-- FUNCTION 3: Menghitung Otomatis Jumlah Jiwa Tanggungan Keluarga Muzaki (Untuk Loket Fitrah)
DROP FUNCTION IF EXISTS fn_hitung_jiwa_muzaki //
CREATE FUNCTION fn_hitung_jiwa_muzaki(p_muzaki_id BIGINT UNSIGNED)
RETURNS INT UNSIGNED
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_jml INT UNSIGNED DEFAULT 0;

    SELECT COUNT(*)
    INTO v_jml
    FROM anggota_keluarga_muzaki
    WHERE muzaki_id = p_muzaki_id;

    RETURN IF(v_jml > 0, v_jml, 1);
END //

-- ============================================================================
-- BAGIAN 3: TRIGGER (Saldo, Void, Sinkronisasi Header, Perlindungan Syariat & Audit)
-- ============================================================================

-- TRIGGER 1: Kunci Maksimal 1 Periode Ramadhan Aktif saat INSERT
DROP TRIGGER IF EXISTS trg_before_insert_periode_ramadhan //
CREATE TRIGGER trg_before_insert_periode_ramadhan
BEFORE INSERT ON periode_ramadhan
FOR EACH ROW
BEGIN
    DECLARE v_aktif_count INT DEFAULT 0;
    IF NEW.status_aktif = 1 THEN
        SELECT COUNT(*) INTO v_aktif_count FROM periode_ramadhan WHERE status_aktif = 1;
        IF v_aktif_count > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Sudah ada Periode Ramadhan yang berstatus Aktif. Tutup periode lama terlebih dahulu.';
        END IF;
    END IF;
END //

-- TRIGGER 2: Kunci Maksimal 1 Periode Ramadhan Aktif & Larang Penutupan sebelum ZKT-FTR Habis
DROP TRIGGER IF EXISTS trg_before_update_periode_ramadhan //
CREATE TRIGGER trg_before_update_periode_ramadhan
BEFORE UPDATE ON periode_ramadhan
FOR EACH ROW
BEGIN
    DECLARE v_aktif_count INT DEFAULT 0;
    DECLARE v_saldo_fitrah_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_saldo_fitrah_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_bkk_fitrah_pending INT DEFAULT 0;

    IF NEW.status_aktif = 1 AND OLD.status_aktif = 0 THEN
        SELECT COUNT(*) INTO v_aktif_count FROM periode_ramadhan WHERE status_aktif = 1 AND id <> NEW.id;
        IF v_aktif_count > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Sudah ada Periode Ramadhan lain yang berstatus Aktif.';
        END IF;
    END IF;

    -- Periode Ramadhan aktif tidak boleh dinonaktifkan sebelum seluruh Dana Zakat Fitrah Ramadhan (ZKT-FTR) habis disalurkan sebelum Idul Fitri
    IF NEW.status_aktif = 0 AND OLD.status_aktif = 1 THEN
        SELECT COALESCE(saldo_tersedia, 0.00), COALESCE(saldo_beras_kg, 0.00)
        INTO v_saldo_fitrah_uang, v_saldo_fitrah_beras
        FROM jenis_dana
        WHERE kode_dana = 'ZKT-FTR'
        LIMIT 1;

        SELECT COUNT(*)
        INTO v_bkk_fitrah_pending
        FROM penyaluran_dana pd
        INNER JOIN jenis_dana jd ON jd.id = pd.jenis_dana_id
        WHERE jd.kode_dana = 'ZKT-FTR'
          AND pd.status_persetujuan IN ('Draft', 'Disetujui');

        IF v_saldo_fitrah_uang > 0 OR v_saldo_fitrah_beras > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Periode Ramadhan aktif TIDAK BOLEH dinonaktifkan karena saldo Dana Zakat Fitrah Ramadhan (ZKT-FTR) belum habis disalurkan seluruhnya sebelum Hari Raya Idul Fitri.';
        END IF;

        IF v_bkk_fitrah_pending > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Masih ada dokumen BKK Zakat Fitrah Ramadhan (ZKT-FTR) berstatus Draft/Disetujui yang belum dicairkan.';
        END IF;
    END IF;
END //

-- TRIGGER 3: Tambah Saldo Jenis Dana & Sinkronkan Header Kwitansi saat Detail Penghimpunan Masuk
DROP TRIGGER IF EXISTS trg_after_insert_detail_penghimpunan //
CREATE TRIGGER trg_after_insert_detail_penghimpunan
AFTER INSERT ON detail_penghimpunan
FOR EACH ROW
BEGIN
    DECLARE v_status_trx VARCHAR(20);
    SELECT status_transaksi INTO v_status_trx FROM transaksi_penghimpunan WHERE id = NEW.transaksi_id;

    IF v_status_trx = 'Sah' THEN
        UPDATE jenis_dana
        SET saldo_tersedia = saldo_tersedia + NEW.nominal,
            saldo_beras_kg = saldo_beras_kg + NEW.berat_beras_kg
        WHERE id = NEW.jenis_dana_id;
    END IF;

    UPDATE transaksi_penghimpunan
    SET total_nominal = (SELECT COALESCE(SUM(nominal), 0.00) FROM detail_penghimpunan WHERE transaksi_id = NEW.transaksi_id),
        total_beras_kg = (SELECT COALESCE(SUM(berat_beras_kg), 0.00) FROM detail_penghimpunan WHERE transaksi_id = NEW.transaksi_id)
    WHERE id = NEW.transaksi_id;
END //

-- TRIGGER 4: Tangani Pembatalan / Void Kwitansi Penghimpunan (Reversal Saldo + Audit Log)
DROP TRIGGER IF EXISTS trg_after_update_transaksi_penghimpunan //
CREATE TRIGGER trg_after_update_transaksi_penghimpunan
AFTER UPDATE ON transaksi_penghimpunan
FOR EACH ROW
BEGIN
    IF OLD.status_transaksi = 'Sah' AND NEW.status_transaksi = 'Dibatalkan' THEN
        UPDATE jenis_dana jd
        JOIN (
            SELECT jenis_dana_id, SUM(nominal) AS sum_uang, SUM(berat_beras_kg) AS sum_beras
            FROM detail_penghimpunan
            WHERE transaksi_id = NEW.id
            GROUP BY jenis_dana_id
        ) d ON jd.id = d.jenis_dana_id
        SET jd.saldo_tersedia = jd.saldo_tersedia - d.sum_uang,
            jd.saldo_beras_kg = jd.saldo_beras_kg - d.sum_beras;

        INSERT INTO log_audit_zis (nama_tabel, record_id, aksi, data_lama, data_baru, dilakukan_oleh, waktu_kejadian)
        VALUES (
            'transaksi_penghimpunan',
            OLD.id,
            'UPDATE',
            JSON_OBJECT('no_kwitansi', OLD.no_kwitansi, 'status', OLD.status_transaksi, 'total_nominal', OLD.total_nominal, 'total_beras_kg', OLD.total_beras_kg),
            JSON_OBJECT('no_kwitansi', NEW.no_kwitansi, 'status', NEW.status_transaksi, 'alasan_batal', COALESCE(NEW.alasan_batal, '-')),
            COALESCE(@app_user, USER()),
            NOW()
        );
    END IF;
END //

-- TRIGGER 5: Kunci Kesesuaian Kantong Dana BKK dengan Program Penyaluran (Cegah Kebocoran Zakat)
DROP TRIGGER IF EXISTS trg_before_insert_penyaluran_dana //
CREATE TRIGGER trg_before_insert_penyaluran_dana
BEFORE INSERT ON penyaluran_dana
FOR EACH ROW
BEGIN
    DECLARE v_program_dana_id BIGINT UNSIGNED;

    SELECT jenis_dana_id INTO v_program_dana_id
    FROM program_penyaluran
    WHERE id = NEW.program_id;

    IF v_program_dana_id IS NULL OR NEW.jenis_dana_id <> v_program_dana_id THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'PENOLAKAN SYARIAT: Kantong jenis dana pada BKK harus identik dengan sumber dana pada Program Penyaluran.';
    END IF;
END //

-- TRIGGER 6: Validasi Kelayakan Mustahik, Batas Hak Amil 12,5% PER KATEGORI ZAKAT, & Perlindungan Porsi 8 Asnaf saat INSERT
DROP TRIGGER IF EXISTS trg_before_insert_detail_penyaluran //
CREATE TRIGGER trg_before_insert_detail_penyaluran
BEFORE INSERT ON detail_penyaluran_mustahik
FOR EACH ROW
BEGIN
    DECLARE v_jenis_dana_id BIGINT UNSIGNED;
    DECLARE v_kode_dana VARCHAR(25);
    DECLARE v_nama_dana VARCHAR(100);
    DECLARE v_kategori_dana VARCHAR(20);
    DECLARE v_periode_id INT UNSIGNED;
    DECLARE v_kode_asnaf VARCHAR(15);
    DECLARE v_nama_asnaf VARCHAR(50);
    DECLARE v_status_verif VARCHAR(20);
    DECLARE v_tgl_verif DATE;
    DECLARE v_beras_per_jiwa DECIMAL(5, 2) DEFAULT 2.50;
    DECLARE v_nominal_per_jiwa DECIMAL(12, 2) DEFAULT 45000.00;

    DECLARE v_saldo_uang_kini DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_saldo_beras_kini DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_disalurkan_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_disalurkan_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_himpun_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_himpun_beras DECIMAL(12, 2) DEFAULT 0.00;

    DECLARE v_pool_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_pool_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_pool_setara_rp DECIMAL(15, 2) DEFAULT 0.00;

    DECLARE v_amil_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_amil_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_amil_setara_rp DECIMAL(15, 2) DEFAULT 0.00;

    DECLARE v_non_amil_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_non_amil_beras DECIMAL(12, 2) DEFAULT 0.00;

    DECLARE v_baru_setara_rp DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_persen_baru DECIMAL(6, 2) DEFAULT 0.00;
    DECLARE v_pesan_error VARCHAR(255);

    SELECT pd.jenis_dana_id, jd.kode_dana, jd.nama_dana, jd.kategori_utama,
           jd.saldo_tersedia, jd.saldo_beras_kg, pr.periode_id
    INTO v_jenis_dana_id, v_kode_dana, v_nama_dana, v_kategori_dana,
         v_saldo_uang_kini, v_saldo_beras_kini, v_periode_id
    FROM penyaluran_dana pd
    JOIN jenis_dana jd ON pd.jenis_dana_id = jd.id
    JOIN program_penyaluran pr ON pd.program_id = pr.id
    WHERE pd.id = NEW.penyaluran_id;

    SELECT ka.kode_asnaf, ka.nama_asnaf, m.status_verifikasi, m.tanggal_verifikasi_terakhir
    INTO v_kode_asnaf, v_nama_asnaf, v_status_verif, v_tgl_verif
    FROM mustahik m
    JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
    WHERE m.id = NEW.mustahik_id;

    IF v_kategori_dana = 'Zakat' THEN
        IF v_status_verif <> 'Layak' OR v_tgl_verif IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Mustahik belum berstatus Layak menerima zakat.';
        END IF;

        IF DATEDIFF(CURDATE(), v_tgl_verif) > 365 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Masa verifikasi kelayakan mustahik sudah kedaluwarsa (> 1 tahun).';
        END IF;

        SELECT beras_per_jiwa_kg, nominal_fitrah_per_jiwa
        INTO v_beras_per_jiwa, v_nominal_per_jiwa
        FROM periode_ramadhan
        WHERE id = v_periode_id;

        -- ZKT-FTR terikat periode Ramadhan; sedangkan ZKT-PRF & ZKT-PRN berlaku sepanjang tahun (lintas periode)
        IF v_kode_dana = 'ZKT-FTR' THEN
            SELECT COALESCE(SUM(dp.nominal), 0.00), COALESCE(SUM(dp.berat_beras_kg), 0.00)
            INTO v_himpun_uang, v_himpun_beras
            FROM detail_penghimpunan dp
            JOIN transaksi_penghimpunan tp ON dp.transaksi_id = tp.id
            WHERE tp.periode_id = v_periode_id
              AND tp.status_transaksi = 'Sah'
              AND dp.jenis_dana_id = v_jenis_dana_id;
        ELSE
            SELECT COALESCE(SUM(dp.nominal), 0.00), COALESCE(SUM(dp.berat_beras_kg), 0.00)
            INTO v_himpun_uang, v_himpun_beras
            FROM detail_penghimpunan dp
            JOIN transaksi_penghimpunan tp ON dp.transaksi_id = tp.id
            WHERE tp.status_transaksi = 'Sah'
              AND dp.jenis_dana_id = v_jenis_dana_id;
        END IF;

        SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
        INTO v_disalurkan_uang, v_disalurkan_beras
        FROM detail_penyaluran_mustahik dpm
        JOIN penyaluran_dana pd ON pd.id = dpm.penyaluran_id
        WHERE pd.jenis_dana_id = v_jenis_dana_id
          AND pd.status_persetujuan = 'Disalurkan';

        SET v_pool_uang = GREATEST(v_himpun_uang, v_saldo_uang_kini + v_disalurkan_uang);
        SET v_pool_beras = GREATEST(v_himpun_beras, v_saldo_beras_kini + v_disalurkan_beras);
        SET v_pool_setara_rp = v_pool_uang + ((v_pool_beras / v_beras_per_jiwa) * v_nominal_per_jiwa);

        SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
        INTO v_amil_uang, v_amil_beras
        FROM detail_penyaluran_mustahik dpm
        JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
        JOIN mustahik m ON dpm.mustahik_id = m.id
        JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
        WHERE pd.jenis_dana_id = v_jenis_dana_id
          AND ka.kode_asnaf = 'ASN-03'
          AND pd.status_persetujuan IN ('Draft', 'Disetujui', 'Disalurkan');

        SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
        INTO v_non_amil_uang, v_non_amil_beras
        FROM detail_penyaluran_mustahik dpm
        JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
        JOIN mustahik m ON dpm.mustahik_id = m.id
        JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
        WHERE pd.jenis_dana_id = v_jenis_dana_id
          AND ka.kode_asnaf <> 'ASN-03'
          AND pd.status_persetujuan IN ('Draft', 'Disetujui', 'Disalurkan');

        SET v_amil_setara_rp = v_amil_uang + ((v_amil_beras / v_beras_per_jiwa) * v_nominal_per_jiwa);
        SET v_baru_setara_rp = NEW.nominal_diterima + ((NEW.beras_diterima_kg / v_beras_per_jiwa) * v_nominal_per_jiwa);

        IF v_kode_asnaf = 'ASN-03' THEN
            IF v_pool_setara_rp <= 0 THEN
                SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Belum ada dana pada kategori ', v_nama_dana, ' untuk alokasi hak amil.');
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_pesan_error;
            END IF;

            SET v_persen_baru = ((v_amil_setara_rp + v_baru_setara_rp) / v_pool_setara_rp) * 100;

            IF v_persen_baru > 12.50 OR (v_pool_uang > 0 AND (v_amil_uang + NEW.nominal_diterima) > ROUND(v_pool_uang * 0.125, 2)) OR (v_pool_beras > 0 AND (v_amil_beras + NEW.beras_diterima_kg) > ROUND(v_pool_beras * 0.125, 2)) THEN
                SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Akumulasi Hak Amil (ASN-03) pada kategori ', v_nama_dana, ' melebihi batas maksimal syariat 12,50% (1/8 bagian).');
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_pesan_error;
            END IF;
        ELSE
            -- Perlindungan Porsi 8 Asnaf: 7 Asnaf Non-Amil maksimal 87,50% (7/8) agar cadangan wajib 12,50% Hak Amil tidak habis terpakai
            IF (v_pool_uang > 0 AND NEW.nominal_diterima > 0 AND (v_non_amil_uang + NEW.nominal_diterima) > ROUND(v_pool_uang * 0.875, 2)) THEN
                SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Perlindungan Porsi 8 Asnaf — Alokasi uang ke ', v_nama_asnaf, ' memakan cadangan wajib 12,50% (1/8) Hak Amil pada ', v_nama_dana, '.');
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_pesan_error;
            END IF;

            IF (v_pool_beras > 0 AND NEW.beras_diterima_kg > 0 AND (v_non_amil_beras + NEW.beras_diterima_kg) > ROUND(v_pool_beras * 0.875, 2)) THEN
                SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Perlindungan Porsi 8 Asnaf — Alokasi beras ke ', v_nama_asnaf, ' memakan cadangan wajib 12,50% (1/8) Hak Amil pada ', v_nama_dana, '.');
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_pesan_error;
            END IF;
        END IF;
    END IF;
END //

-- TRIGGER 6B: Validasi Syariat & Perlindungan Porsi 8 Asnaf saat UPDATE nilai penerima BKK Draft
DROP TRIGGER IF EXISTS trg_before_update_detail_penyaluran //
CREATE TRIGGER trg_before_update_detail_penyaluran
BEFORE UPDATE ON detail_penyaluran_mustahik
FOR EACH ROW
BEGIN
    DECLARE v_jenis_dana_id BIGINT UNSIGNED;
    DECLARE v_kode_dana VARCHAR(25);
    DECLARE v_nama_dana VARCHAR(100);
    DECLARE v_kategori_dana VARCHAR(20);
    DECLARE v_periode_id INT UNSIGNED;
    DECLARE v_kode_asnaf VARCHAR(15);
    DECLARE v_nama_asnaf VARCHAR(50);
    DECLARE v_beras_per_jiwa DECIMAL(5, 2) DEFAULT 2.50;
    DECLARE v_nominal_per_jiwa DECIMAL(12, 2) DEFAULT 45000.00;

    DECLARE v_saldo_uang_kini DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_saldo_beras_kini DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_disalurkan_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_disalurkan_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_himpun_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_himpun_beras DECIMAL(12, 2) DEFAULT 0.00;

    DECLARE v_pool_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_pool_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_pool_setara_rp DECIMAL(15, 2) DEFAULT 0.00;

    DECLARE v_amil_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_amil_beras DECIMAL(12, 2) DEFAULT 0.00;
    DECLARE v_amil_setara_rp DECIMAL(15, 2) DEFAULT 0.00;

    DECLARE v_non_amil_uang DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_non_amil_beras DECIMAL(12, 2) DEFAULT 0.00;

    DECLARE v_baru_setara_rp DECIMAL(15, 2) DEFAULT 0.00;
    DECLARE v_persen_baru DECIMAL(6, 2) DEFAULT 0.00;
    DECLARE v_pesan_error VARCHAR(255);

    IF NEW.nominal_diterima <> OLD.nominal_diterima OR NEW.beras_diterima_kg <> OLD.beras_diterima_kg THEN
        SELECT pd.jenis_dana_id, jd.kode_dana, jd.nama_dana, jd.kategori_utama,
               jd.saldo_tersedia, jd.saldo_beras_kg, pr.periode_id
        INTO v_jenis_dana_id, v_kode_dana, v_nama_dana, v_kategori_dana,
             v_saldo_uang_kini, v_saldo_beras_kini, v_periode_id
        FROM penyaluran_dana pd
        JOIN jenis_dana jd ON pd.jenis_dana_id = jd.id
        JOIN program_penyaluran pr ON pd.program_id = pr.id
        WHERE pd.id = NEW.penyaluran_id;

        SELECT ka.kode_asnaf, ka.nama_asnaf
        INTO v_kode_asnaf, v_nama_asnaf
        FROM mustahik m
        JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
        WHERE m.id = NEW.mustahik_id;

        IF v_kategori_dana = 'Zakat' THEN
            SELECT beras_per_jiwa_kg, nominal_fitrah_per_jiwa
            INTO v_beras_per_jiwa, v_nominal_per_jiwa
            FROM periode_ramadhan
            WHERE id = v_periode_id;

            IF v_kode_dana = 'ZKT-FTR' THEN
                SELECT COALESCE(SUM(dp.nominal), 0.00), COALESCE(SUM(dp.berat_beras_kg), 0.00)
                INTO v_himpun_uang, v_himpun_beras
                FROM detail_penghimpunan dp
                JOIN transaksi_penghimpunan tp ON dp.transaksi_id = tp.id
                WHERE tp.periode_id = v_periode_id
                  AND tp.status_transaksi = 'Sah'
                  AND dp.jenis_dana_id = v_jenis_dana_id;
            ELSE
                SELECT COALESCE(SUM(dp.nominal), 0.00), COALESCE(SUM(dp.berat_beras_kg), 0.00)
                INTO v_himpun_uang, v_himpun_beras
                FROM detail_penghimpunan dp
                JOIN transaksi_penghimpunan tp ON dp.transaksi_id = tp.id
                WHERE tp.status_transaksi = 'Sah'
                  AND dp.jenis_dana_id = v_jenis_dana_id;
            END IF;

            SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
            INTO v_disalurkan_uang, v_disalurkan_beras
            FROM detail_penyaluran_mustahik dpm
            JOIN penyaluran_dana pd ON pd.id = dpm.penyaluran_id
            WHERE pd.jenis_dana_id = v_jenis_dana_id
              AND pd.status_persetujuan = 'Disalurkan';

            SET v_pool_uang = GREATEST(v_himpun_uang, v_saldo_uang_kini + v_disalurkan_uang);
            SET v_pool_beras = GREATEST(v_himpun_beras, v_saldo_beras_kini + v_disalurkan_beras);
            SET v_pool_setara_rp = v_pool_uang + ((v_pool_beras / v_beras_per_jiwa) * v_nominal_per_jiwa);

            SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
            INTO v_amil_uang, v_amil_beras
            FROM detail_penyaluran_mustahik dpm
            JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
            JOIN mustahik m ON dpm.mustahik_id = m.id
            JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
            WHERE pd.jenis_dana_id = v_jenis_dana_id
              AND ka.kode_asnaf = 'ASN-03'
              AND dpm.id <> OLD.id
              AND pd.status_persetujuan IN ('Draft', 'Disetujui', 'Disalurkan');

            SELECT COALESCE(SUM(dpm.nominal_diterima), 0.00), COALESCE(SUM(dpm.beras_diterima_kg), 0.00)
            INTO v_non_amil_uang, v_non_amil_beras
            FROM detail_penyaluran_mustahik dpm
            JOIN penyaluran_dana pd ON dpm.penyaluran_id = pd.id
            JOIN mustahik m ON dpm.mustahik_id = m.id
            JOIN kategori_asnaf ka ON m.kategori_asnaf_id = ka.id
            WHERE pd.jenis_dana_id = v_jenis_dana_id
              AND ka.kode_asnaf <> 'ASN-03'
              AND dpm.id <> OLD.id
              AND pd.status_persetujuan IN ('Draft', 'Disetujui', 'Disalurkan');

            SET v_amil_setara_rp = v_amil_uang + ((v_amil_beras / v_beras_per_jiwa) * v_nominal_per_jiwa);
            SET v_baru_setara_rp = NEW.nominal_diterima + ((NEW.beras_diterima_kg / v_beras_per_jiwa) * v_nominal_per_jiwa);

            IF v_kode_asnaf = 'ASN-03' THEN
                SET v_persen_baru = ((v_amil_setara_rp + v_baru_setara_rp) / v_pool_setara_rp) * 100;
                IF v_persen_baru > 12.50 OR (v_pool_uang > 0 AND (v_amil_uang + NEW.nominal_diterima) > ROUND(v_pool_uang * 0.125, 2)) OR (v_pool_beras > 0 AND (v_amil_beras + NEW.beras_diterima_kg) > ROUND(v_pool_beras * 0.125, 2)) THEN
                    SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Akumulasi Hak Amil (ASN-03) pada kategori ', v_nama_dana, ' melebihi batas maksimal syariat 12,50% (1/8 bagian).');
                    SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = v_pesan_error;
                END IF;
            ELSE
                IF (v_pool_uang > 0 AND NEW.nominal_diterima > 0 AND (v_non_amil_uang + NEW.nominal_diterima) > ROUND(v_pool_uang * 0.875, 2)) THEN
                    SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Perlindungan Porsi 8 Asnaf — Alokasi uang ke ', v_nama_asnaf, ' memakan cadangan wajib 12,50% (1/8) Hak Amil pada ', v_nama_dana, '.');
                    SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = v_pesan_error;
                END IF;

                IF (v_pool_beras > 0 AND NEW.beras_diterima_kg > 0 AND (v_non_amil_beras + NEW.beras_diterima_kg) > ROUND(v_pool_beras * 0.875, 2)) THEN
                    SET v_pesan_error = CONCAT('PENOLAKAN SISTEM: Perlindungan Porsi 8 Asnaf — Alokasi beras ke ', v_nama_asnaf, ' memakan cadangan wajib 12,50% (1/8) Hak Amil pada ', v_nama_dana, '.');
                    SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = v_pesan_error;
                END IF;
            END IF;
        END IF;
    END IF;
END //

-- TRIGGER 7: Sinkronisasi Otomatis Total Header BKK saat Multi-Mustahik Ditambahkan / Diubah / Dihapus
DROP TRIGGER IF EXISTS trg_after_insert_detail_penyaluran //
CREATE TRIGGER trg_after_insert_detail_penyaluran
AFTER INSERT ON detail_penyaluran_mustahik
FOR EACH ROW
BEGIN
    UPDATE penyaluran_dana
    SET total_disalurkan = (SELECT COALESCE(SUM(nominal_diterima), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = NEW.penyaluran_id),
        total_beras_kg = (SELECT COALESCE(SUM(beras_diterima_kg), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = NEW.penyaluran_id)
    WHERE id = NEW.penyaluran_id;
END //

DROP TRIGGER IF EXISTS trg_after_update_detail_penyaluran //
CREATE TRIGGER trg_after_update_detail_penyaluran
AFTER UPDATE ON detail_penyaluran_mustahik
FOR EACH ROW
BEGIN
    UPDATE penyaluran_dana
    SET total_disalurkan = (SELECT COALESCE(SUM(nominal_diterima), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = NEW.penyaluran_id),
        total_beras_kg = (SELECT COALESCE(SUM(beras_diterima_kg), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = NEW.penyaluran_id)
    WHERE id = NEW.penyaluran_id;
END //

DROP TRIGGER IF EXISTS trg_after_delete_detail_penyaluran //
CREATE TRIGGER trg_after_delete_detail_penyaluran
AFTER DELETE ON detail_penyaluran_mustahik
FOR EACH ROW
BEGIN
    UPDATE penyaluran_dana
    SET total_disalurkan = (SELECT COALESCE(SUM(nominal_diterima), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = OLD.penyaluran_id),
        total_beras_kg = (SELECT COALESCE(SUM(beras_diterima_kg), 0.00) FROM detail_penyaluran_mustahik WHERE penyaluran_id = OLD.penyaluran_id)
    WHERE id = OLD.penyaluran_id;
END //

-- TRIGGER 8: Validasi Alur Persetujuan Penyaluran (Wajib Disetujui Sebelum Disalurkan)
DROP TRIGGER IF EXISTS trg_before_update_penyaluran_dana //
CREATE TRIGGER trg_before_update_penyaluran_dana
BEFORE UPDATE ON penyaluran_dana
FOR EACH ROW
BEGIN
    DECLARE v_saldo_uang DECIMAL(15, 2);
    DECLARE v_saldo_beras DECIMAL(10, 2);

    IF OLD.status_persetujuan = 'Draft' AND NEW.status_persetujuan = 'Disalurkan' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Penyaluran berstatus Draft harus melalui tahap Disetujui terlebih dahulu sebelum Disalurkan.';
    END IF;

    IF OLD.status_persetujuan IN ('Disalurkan', 'Ditolak') AND NEW.status_persetujuan <> OLD.status_persetujuan THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Transaksi penyaluran yang sudah final (Disalurkan/Ditolak) tidak dapat diubah statusnya.';
    END IF;

    IF OLD.status_persetujuan = 'Disetujui' AND NEW.status_persetujuan = 'Disalurkan' THEN
        IF NEW.penyetuju_id IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Identitas penyetuju (Ketua DKM) wajib diisi sebelum dana disalurkan.';
        END IF;

        IF NEW.total_disalurkan <= 0 AND NEW.total_beras_kg <= 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: BKK tidak memiliki rincian penerima manfaat (total nominal dan beras bernilai nol).';
        END IF;

        SELECT saldo_tersedia, saldo_beras_kg
        INTO v_saldo_uang, v_saldo_beras
        FROM jenis_dana
        WHERE id = NEW.jenis_dana_id;

        IF v_saldo_uang < NEW.total_disalurkan OR v_saldo_beras < NEW.total_beras_kg THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Saldo dana tidak mencukupi untuk melakukan penyaluran ini (saldo tidak boleh negatif).';
        END IF;
    END IF;
END //

-- TRIGGER 9: Pemotongan Saldo Dana, Catatan Penerimaan Mustahik, & Audit Log JSON_OBJECT saat Penyaluran Berubah
DROP TRIGGER IF EXISTS trg_after_update_penyaluran_dana //
CREATE TRIGGER trg_after_update_penyaluran_dana
AFTER UPDATE ON penyaluran_dana
FOR EACH ROW
BEGIN
    DECLARE v_periode_id INT UNSIGNED;

    IF OLD.status_persetujuan = 'Disetujui' AND NEW.status_persetujuan = 'Disalurkan' THEN
        UPDATE jenis_dana
        SET saldo_tersedia = saldo_tersedia - NEW.total_disalurkan,
            saldo_beras_kg = saldo_beras_kg - NEW.total_beras_kg
        WHERE id = NEW.jenis_dana_id;

        SELECT periode_id INTO v_periode_id
        FROM program_penyaluran
        WHERE id = NEW.program_id
        LIMIT 1;

        INSERT INTO catatan_penerimaan_mustahik (
            tahun_masehi, periode_id, mustahik_id, jenis_dana_id,
            jumlah_diterima_kali, total_nominal_diterima, total_beras_diterima_kg, terakhir_diterima_pada
        )
        SELECT
            YEAR(NEW.tanggal_penyaluran),
            v_periode_id,
            dpm.mustahik_id,
            NEW.jenis_dana_id,
            1,
            dpm.nominal_diterima,
            dpm.beras_diterima_kg,
            NOW()
        FROM detail_penyaluran_mustahik dpm
        WHERE dpm.penyaluran_id = NEW.id
        ON DUPLICATE KEY UPDATE
            jumlah_diterima_kali = jumlah_diterima_kali + 1,
            total_nominal_diterima = total_nominal_diterima + VALUES(total_nominal_diterima),
            total_beras_diterima_kg = total_beras_diterima_kg + VALUES(total_beras_diterima_kg),
            terakhir_diterima_pada = NOW();
    END IF;

    IF OLD.status_persetujuan <> NEW.status_persetujuan OR OLD.total_disalurkan <> NEW.total_disalurkan OR OLD.total_beras_kg <> NEW.total_beras_kg THEN
        INSERT INTO log_audit_zis (nama_tabel, record_id, aksi, data_lama, data_baru, dilakukan_oleh, waktu_kejadian)
        VALUES (
            'penyaluran_dana',
            OLD.id,
            'UPDATE',
            JSON_OBJECT('no_bkk', OLD.no_bkk, 'status', OLD.status_persetujuan, 'total_disalurkan', OLD.total_disalurkan, 'total_beras_kg', OLD.total_beras_kg),
            JSON_OBJECT('no_bkk', NEW.no_bkk, 'status', NEW.status_persetujuan, 'total_disalurkan', NEW.total_disalurkan, 'total_beras_kg', NEW.total_beras_kg, 'catatan_penolakan', NEW.catatan_penolakan),
            COALESCE(@app_user, USER()),
            NOW()
        );
    END IF;
END //

-- TRIGGER 10: Audit Trail Perubahan Data Mustahik (UPDATE - JSON_OBJECT)
DROP TRIGGER IF EXISTS trg_after_update_mustahik //
CREATE TRIGGER trg_after_update_mustahik
AFTER UPDATE ON mustahik
FOR EACH ROW
BEGIN
    INSERT INTO log_audit_zis (nama_tabel, record_id, aksi, data_lama, data_baru, dilakukan_oleh, waktu_kejadian)
    VALUES (
        'mustahik',
        OLD.id,
        'UPDATE',
        JSON_OBJECT('nama', OLD.nama_lengkap, 'asnaf_id', OLD.kategori_asnaf_id, 'status', OLD.status_verifikasi),
        JSON_OBJECT('nama', NEW.nama_lengkap, 'asnaf_id', NEW.kategori_asnaf_id, 'status', NEW.status_verifikasi),
        COALESCE(@app_user, USER()),
        NOW()
    );
END //

-- TRIGGER 11: Audit Trail Penghapusan Data Mustahik (DELETE - JSON_OBJECT)
DROP TRIGGER IF EXISTS trg_after_delete_mustahik //
CREATE TRIGGER trg_after_delete_mustahik
AFTER DELETE ON mustahik
FOR EACH ROW
BEGIN
    INSERT INTO log_audit_zis (nama_tabel, record_id, aksi, data_lama, data_baru, dilakukan_oleh, waktu_kejadian)
    VALUES (
        'mustahik',
        OLD.id,
        'DELETE',
        JSON_OBJECT('nik', OLD.nik, 'nama', OLD.nama_lengkap, 'status', OLD.status_verifikasi),
        NULL,
        COALESCE(@app_user, USER()),
        NOW()
    );
END //

-- TRIGGER 12: Audit Trail Perubahan Saldo pada jenis_dana (Mendeteksi Manipulasi Saldo Manual)
DROP TRIGGER IF EXISTS trg_after_update_jenis_dana //
CREATE TRIGGER trg_after_update_jenis_dana
AFTER UPDATE ON jenis_dana
FOR EACH ROW
BEGIN
    IF OLD.saldo_tersedia <> NEW.saldo_tersedia OR OLD.saldo_beras_kg <> NEW.saldo_beras_kg THEN
        INSERT INTO log_audit_zis (nama_tabel, record_id, aksi, data_lama, data_baru, dilakukan_oleh, waktu_kejadian)
        VALUES (
            'jenis_dana',
            OLD.id,
            'UPDATE',
            JSON_OBJECT('kode_dana', OLD.kode_dana, 'saldo_tersedia', OLD.saldo_tersedia, 'saldo_beras_kg', OLD.saldo_beras_kg),
            JSON_OBJECT('kode_dana', NEW.kode_dana, 'saldo_tersedia', NEW.saldo_tersedia, 'saldo_beras_kg', NEW.saldo_beras_kg),
            COALESCE(@app_user, USER()),
            NOW()
        );
    END IF;
END //

-- ============================================================================
-- BAGIAN 4: STORED PROCEDURE (6 Buah: Transaksi Atomik, Multi-Mustahik, Konkurensi)
-- ============================================================================

-- SP 1: Proses Penerimaan ZIS / Zakat Fitrah (Multi-tabel dalam Transaksi)
DROP PROCEDURE IF EXISTS sp_terima_zis_fitrah //
CREATE PROCEDURE sp_terima_zis_fitrah(
    IN p_no_kwitansi VARCHAR(35),
    IN p_muzaki_id BIGINT UNSIGNED,
    IN p_periode_id INT UNSIGNED,
    IN p_amil_id BIGINT UNSIGNED,
    IN p_metode_bayar VARCHAR(20),
    IN p_jenis_dana_id BIGINT UNSIGNED,
    IN p_jumlah_jiwa INT UNSIGNED,
    IN p_nominal DECIMAL(15, 2),
    IN p_berat_beras_kg DECIMAL(8, 2)
)
BEGIN
    DECLARE v_trx_id BIGINT UNSIGNED;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        INSERT INTO transaksi_penghimpunan (
            no_kwitansi, muzaki_id, periode_id, amil_id, tanggal_transaksi, metode_bayar, total_nominal, total_beras_kg, status_transaksi
        ) VALUES (
            p_no_kwitansi, p_muzaki_id, p_periode_id, p_amil_id, NOW(), p_metode_bayar, 0.00, 0.00, 'Sah'
        );

        SET v_trx_id = LAST_INSERT_ID();

        INSERT INTO detail_penghimpunan (
            transaksi_id, jenis_dana_id, jumlah_jiwa, nominal, berat_beras_kg
        ) VALUES (
            v_trx_id, p_jenis_dana_id, p_jumlah_jiwa, p_nominal, p_berat_beras_kg
        );

    COMMIT;
END //

-- SP 2: Pembatalan / Void Kwitansi Penghimpunan secara Aman
DROP PROCEDURE IF EXISTS sp_batalkan_penghimpunan //
CREATE PROCEDURE sp_batalkan_penghimpunan(
    IN p_transaksi_id BIGINT UNSIGNED,
    IN p_alasan_batal VARCHAR(255)
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        SELECT status_transaksi INTO v_status
        FROM transaksi_penghimpunan
        WHERE id = p_transaksi_id
        FOR UPDATE;

        IF v_status IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Transaksi penghimpunan tidak ditemukan.';
        END IF;

        IF v_status = 'Dibatalkan' THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Kwitansi ini sudah berstatus Dibatalkan sebelumnya.';
        END IF;

        UPDATE transaksi_penghimpunan
        SET status_transaksi = 'Dibatalkan',
            alasan_batal = p_alasan_batal
        WHERE id = p_transaksi_id;

    COMMIT;
END //

-- SP 3: Proses Verifikasi Kelayakan Mustahik (Multi-tabel dalam Transaksi)
DROP PROCEDURE IF EXISTS sp_verifikasi_mustahik //
CREATE PROCEDURE sp_verifikasi_mustahik(
    IN p_mustahik_id BIGINT UNSIGNED,
    IN p_verifikator_id BIGINT UNSIGNED,
    IN p_hasil VARCHAR(20),
    IN p_catatan TEXT
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        INSERT INTO verifikasi_mustahik (
            mustahik_id, verifikator_id, tanggal_verifikasi, hasil, catatan_survei
        ) VALUES (
            p_mustahik_id, p_verifikator_id, CURDATE(), p_hasil, p_catatan
        );

        UPDATE mustahik
        SET status_verifikasi = p_hasil,
            tanggal_verifikasi_terakhir = CURDATE()
        WHERE id = p_mustahik_id;

    COMMIT;
END //

-- SP 4: Membuat Pengajuan BKK Penyaluran Beserta Penerima Manfaat Pertama
DROP PROCEDURE IF EXISTS sp_buat_pengajuan_penyaluran //
CREATE PROCEDURE sp_buat_pengajuan_penyaluran(
    IN p_no_bkk VARCHAR(35),
    IN p_program_id BIGINT UNSIGNED,
    IN p_jenis_dana_id BIGINT UNSIGNED,
    IN p_pembuat_id BIGINT UNSIGNED,
    IN p_mustahik_id BIGINT UNSIGNED,
    IN p_nominal DECIMAL(15, 2),
    IN p_beras_kg DECIMAL(8, 2)
)
BEGIN
    DECLARE v_bkk_id BIGINT UNSIGNED;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        INSERT INTO penyaluran_dana (
            no_bkk, program_id, jenis_dana_id, pembuat_id, tanggal_penyaluran, total_disalurkan, total_beras_kg, status_persetujuan
        ) VALUES (
            p_no_bkk, p_program_id, p_jenis_dana_id, p_pembuat_id, CURDATE(), 0.00, 0.00, 'Draft'
        );

        SET v_bkk_id = LAST_INSERT_ID();

        INSERT INTO detail_penyaluran_mustahik (
            penyaluran_id, mustahik_id, nominal_diterima, beras_diterima_kg, status_serah_terima
        ) VALUES (
            v_bkk_id, p_mustahik_id, p_nominal, p_beras_kg, 'Belum'
        );

    COMMIT;
END //

-- SP 5: Menambahkan Penerima Manfaat Tambahan ke BKK yang Masih Berstatus Draft (Multi-Mustahik)
DROP PROCEDURE IF EXISTS sp_tambah_mustahik_bkk //
CREATE PROCEDURE sp_tambah_mustahik_bkk(
    IN p_penyaluran_id BIGINT UNSIGNED,
    IN p_mustahik_id BIGINT UNSIGNED,
    IN p_nominal DECIMAL(15, 2),
    IN p_beras_kg DECIMAL(8, 2)
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        SELECT status_persetujuan INTO v_status
        FROM penyaluran_dana
        WHERE id = p_penyaluran_id
        FOR UPDATE;

        IF v_status <> 'Draft' THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: Penerima manfaat hanya dapat ditambahkan pada BKK berstatus Draft.';
        END IF;

        INSERT INTO detail_penyaluran_mustahik (
            penyaluran_id, mustahik_id, nominal_diterima, beras_diterima_kg, status_serah_terima
        ) VALUES (
            p_penyaluran_id, p_mustahik_id, p_nominal, p_beras_kg, 'Belum'
        );

    COMMIT;
END //

-- SP 6: Proses Eksekusi Penyaluran Dana (Dengan Pessimistic Locking FOR UPDATE)
DROP PROCEDURE IF EXISTS sp_eksekusi_penyaluran //
CREATE PROCEDURE sp_eksekusi_penyaluran(
    IN p_penyaluran_id BIGINT UNSIGNED,
    IN p_penyetuju_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_jenis_dana_id BIGINT UNSIGNED;
    DECLARE v_total_uang DECIMAL(15, 2);
    DECLARE v_total_beras DECIMAL(8, 2);
    DECLARE v_status_saat_ini VARCHAR(20);
    DECLARE v_saldo_uang DECIMAL(15, 2);
    DECLARE v_saldo_beras DECIMAL(10, 2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

        SELECT jenis_dana_id, total_disalurkan, total_beras_kg, status_persetujuan
        INTO v_jenis_dana_id, v_total_uang, v_total_beras, v_status_saat_ini
        FROM penyaluran_dana
        WHERE id = p_penyaluran_id
        FOR UPDATE;

        IF v_status_saat_ini <> 'Disetujui' THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN SISTEM: BKK tidak dalam status Disetujui sehingga tidak dapat dicairkan.';
        END IF;

        SELECT saldo_tersedia, saldo_beras_kg
        INTO v_saldo_uang, v_saldo_beras
        FROM jenis_dana
        WHERE id = v_jenis_dana_id
        FOR UPDATE;

        IF v_saldo_uang < v_total_uang OR v_saldo_beras < v_total_beras THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'PENOLAKAN KONKURENSI: Saldo dana tidak mencukupi karena telah terpakai oleh penyaluran lain.';
        END IF;

        UPDATE penyaluran_dana
        SET penyetuju_id = p_penyetuju_id,
            status_persetujuan = 'Disalurkan',
            tanggal_penyaluran = CURDATE()
        WHERE id = p_penyaluran_id;

        UPDATE detail_penyaluran_mustahik
        SET status_serah_terima = 'Sudah',
            waktu_serah_terima = NOW(),
            petugas_serah_id = p_penyetuju_id
        WHERE penyaluran_id = p_penyaluran_id;

    COMMIT;
END //

-- ============================================================================
-- BAGIAN 5: EVENT SCHEDULER (Verifikasi Mustahik > 1 Tahun Kedaluwarsa)
-- ============================================================================

DROP EVENT IF EXISTS evt_kedaluwarsa_verifikasi_mustahik //
CREATE EVENT evt_kedaluwarsa_verifikasi_mustahik
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    UPDATE mustahik
    SET status_verifikasi = 'Kedaluwarsa'
    WHERE status_verifikasi = 'Layak'
      AND tanggal_verifikasi_terakhir IS NOT NULL
      AND DATEDIFF(CURDATE(), tanggal_verifikasi_terakhir) > 365;
END //

DELIMITER ;
