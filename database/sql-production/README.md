# Panduan Import Database Production (Hosting 1 User & VPS)

Folder ini berisi skrip SQL bersih siap produksi tanpa perintah `USE`, `GRANT`, maupun klausa `DEFINER`, sehingga dapat diimpor langsung ke shared hosting (cPanel / Hostinger / phpMyAdmin) dengan **1 user database** maupun ke **VPS**.

## Urutan Import (Wajib Berurutan)

Pilih database tujuan Anda terlebih dahulu di phpMyAdmin atau MySQL CLI, lalu impor file berikut secara berurutan:

1. **`01_ddl_production.sql`**: Membuat seluruh 15 tabel utama (termasuk partisi `log_audit_zis` dan tabel `galeri_kegiatan`) beserta seluruh indeks.
2. **`02_objek_production.sql`**: Membuat 4 VIEW, 3 FUNCTION, 15 TRIGGER, 6 STORED PROCEDURE, dan 1 EVENT (`evt_kedaluwarsa_verifikasi_mustahik`).
3. **Pilih salah satu file seed:**
   * **`03_seed_production.sql`**: Untuk production murni tanpa data dummy (hanya 8 Asnaf, hierarki dana bersaldo `0,00`, periode awal, dan 1 akun `admin_laz`).
   * **`04_seed_demo_dosen.sql`**: Untuk demo/presentasi dosen dengan data contoh ringkas (12 Muzaki, 10 Mustahik, 16 Kwitansi, 7 BKK). Saldo **Zakat Fitrah Ramadhan (`ZKT-FTR`) habis 100% (`Rp 0` dan `0,00 kg`)** karena bukan bulan Ramadhan, sementara **Zakat Profesi & Perniagaan** tetap memiliki saldo untuk demo transaksi berjalan.

## Pengaturan `.env` untuk 1 User Database di Hosting

Isi kedua koneksi (`DB_*` dan `DB_LAPORAN_*`) dengan user database yang sama dari panel hosting Anda:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://domain-masjid-anda.id

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nama_db_hosting
DB_USERNAME=user_db_hosting
DB_PASSWORD=password_db_hosting

DB_LAPORAN_HOST=127.0.0.1
DB_LAPORAN_PORT=3306
DB_LAPORAN_DATABASE=nama_db_hosting
DB_LAPORAN_USERNAME=user_db_hosting
DB_LAPORAN_PASSWORD=password_db_hosting

SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
```

## Checklist Pasca-Import

1. Login pertama kali menggunakan akun awal (`admin_laz` / `password123`).
2. **Segera ubah kata sandi** akun `admin_laz` melalui menu **Master Data -> Pengguna Sistem**.
3. Tambahkan akun pengurus lain sesuai peran (`Ketua_DKM`, `Amil_Penerima`, `Verifikator`, `Staf_Penyaluran`).
4. Sesuaikan tarif Zakat Fitrah dan periode aktif di menu **Master Data -> Periode Ramadhan**.
5. Pastikan `event_scheduler` aktif di MySQL agar `evt_kedaluwarsa_verifikasi_mustahik` berjalan otomatis setiap hari.
