<?php

namespace App\Http\Controllers;

use App\Support\RdbmsErrorHandler;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class TransparansiPublikController extends Controller
{
    public function index(): Response
    {
        $saldoDana = [];
        $rekapAsnaf = [];
        $laporanPenyaluranPublik = [];
        $rekapMuzaki = [];
        $galeriKegiatan = [];
        $rdbmsError = null;

        // ATURAN MUTLAK (rules.md #1.5 & design.md #2.1):
        // WAJIB menggunakan DB::connection('mysql_laporan') (akun zis_laporan) secara eksklusif
        // yang HANYA memiliki hak SELECT pada VIEW dan galeri kegiatan dengan data tersamar.
        try {
            $saldoDana = DB::connection('mysql_laporan')
                ->select("SELECT * FROM v_saldo_jenis_dana WHERE kategori_utama = 'Zakat'");

            $rekapAsnaf = DB::connection('mysql_laporan')
                ->select('SELECT * FROM v_rekap_penyaluran_asnaf');

            $laporanPenyaluranPublik = DB::connection('mysql_laporan')
                ->select('SELECT * FROM v_laporan_penyaluran_publik LIMIT 100');

            $rawMuzaki = DB::connection('mysql_laporan')
                ->select('SELECT * FROM v_rekap_penghimpunan_muzaki ORDER BY tanggal_transaksi_terakhir DESC, transaksi_terakhir_id DESC LIMIT 50');

            // Samarkan identitas muzaki sepenuhnya di tampilan publik untuk menjaga privasi dan keikhlasan ibadah.
            $rekapMuzaki = array_map(function (object $row, int $index): object {
                $kodeAnonim = str_pad((string) ($row->transaksi_terakhir_id ?? ($index + 1)), 3, '0', STR_PAD_LEFT);
                $frekuensi = (int) ($row->frekuensi_setoran ?? $row->frekuensi_transaksi ?? 1);

                return (object) [
                    'tahun_hijriah' => $row->tahun_hijriah,
                    'tahun_masehi' => $row->tahun_masehi,
                    'nama_muzaki_masked' => 'Hamba Allah',
                    'kode_anonim' => sprintf('Muzaki #%s · %dx setoran', $kodeAnonim, $frekuensi),
                    'total_donasi_uang' => $row->total_donasi_uang ?? $row->total_nominal ?? 0,
                    'total_donasi_beras_kg' => $row->total_donasi_beras_kg ?? $row->total_beras_kg ?? 0,
                    'tanggal_transaksi_terakhir' => $row->tanggal_transaksi_terakhir ?? null,
                ];
            }, $rawMuzaki, array_keys($rawMuzaki));

            $galeriKegiatan = DB::connection('mysql_laporan')
                ->select('SELECT id, judul, kategori, deskripsi, gambar_url, tanggal_kegiatan, lokasi, jumlah_penerima FROM galeri_kegiatan WHERE is_tampil = 1 ORDER BY urutan ASC, tanggal_kegiatan DESC LIMIT 12');
        } catch (Throwable) {
            $saldoDana = [];
            $rekapAsnaf = [];
            $laporanPenyaluranPublik = [];
            $rekapMuzaki = [];
            $galeriKegiatan = [];
        }

        return Inertia::render('Publik/Transparansi', [
            'saldoDana' => $saldoDana,
            'rekapAsnaf' => $rekapAsnaf,
            'laporanPenyaluranPublik' => $laporanPenyaluranPublik,
            'rekapMuzaki' => $rekapMuzaki,
            'galeriKegiatan' => $galeriKegiatan,
            'rdbmsError' => $rdbmsError,
        ]);
    }
}
