import * as React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatBerasKg, formatPercentage, formatRupiah } from '@/lib/format';
import type { KategoriAsnaf, SharedProps } from '@/types';

interface DasarHukumProps {
    daftarAsnaf: KategoriAsnaf[];
}

const PASAL_SYARIAT = [
    {
        kode: 'QS. At-Taubah (9): 60',
        judul: 'Delapan golongan penerima zakat (Asnaf)',
        ringkasan:
            'Zakat diperuntukkan bagi delapan golongan: Fakir, Miskin, Amil, Mualaf, Riqab, Gharimin, Fisabilillah, dan Ibnu Sabil.',
        implementasi:
            'Penyaluran hanya diberikan kepada mustahik yang masuk delapan golongan tersebut dan lulus survei kelayakan tahunan.',
    },
    {
        kode: 'QS. At-Taubah (9): 103',
        judul: 'Kewenangan amil dalam menghimpun zakat',
        ringkasan:
            'Ambilah zakat dari sebagian harta mereka untuk membersihkan dan menyucikan mereka, serta berdoalah untuk mereka.',
        implementasi:
            'Setiap setoran dicatat resmi dengan nomor kwitansi dan rekam riwayat yang dapat diaudit.',
    },
    {
        kode: 'HR. Bukhari & Muslim',
        judul: 'Takaran Zakat Fitrah (1 Sha\')',
        ringkasan:
            'Zakat fitrah diwajibkan sebesar satu sha\' bahan makanan pokok (setara 2,5 kg beras) atas setiap jiwa Muslim.',
        implementasi:
            'Jumlah jiwa keluarga dihitung otomatis sesuai data anggota keluarga dan dikalikan ketetapan beras atau nominal periode aktif.',
    },
    {
        kode: 'HR. Abu Dawud & Ibnu Majah',
        judul: 'Batas waktu penyaluran Zakat Fitrah',
        ringkasan:
            'Zakat fitrah yang ditunaikan sebelum Shalat Idul Fitri diterima sebagai zakat, sedangkan sesudahnya dinilai sebagai sedekah biasa.',
        implementasi:
            'Periode Ramadhan tidak dapat ditutup sebelum seluruh saldo uang dan beras Zakat Fitrah habis disalurkan sebelum Idul Fitri.',
    },
];

const PASAL_REGULASI = [
    {
        kode: 'UU No. 23 Tahun 2011',
        judul: 'Asas dan distribusi pengelolaan zakat (Pasal 1-3, 25-26)',
        isi: 'Pengelolaan zakat berasaskan syariat Islam, amanah, keadilan, dan akuntabilitas. Distribusi dilakukan berdasarkan skala prioritas dengan memperhatikan pemerataan dan kewilayahan RT/RW.',
    },
    {
        kode: 'Fatwa MUI No. 8/2011 & PMA No. 52/2014',
        judul: 'Batas bagian Amil maksimal 12,5% per kategori',
        isi: 'Bagian Amil dibatasi paling tinggi 1/8 atau 12,50% dari dana zakat yang terhimpun pada masing-masing kategori (Fitrah, Profesi, Perniagaan), sementara tujuh golongan lainnya dijaga porsinya hingga 87,50%.',
    },
    {
        kode: 'SK Ketua BAZNAS RI No. 15/2026 & Fatwa MUI No. 3/2003',
        judul: 'Nisab Zakat Profesi dan Perniagaan',
        isi: 'Zakat Mal dikenakan tarif 2,5% bila mencapai nisab setara 85 gram emas, yaitu Rp91.681.728 per tahun atau Rp7.640.144 per bulan. Saldo Zakat Mal dikelola berkelanjutan lintas periode sepanjang tahun.',
    },
];

function DasarHukumBody({ daftarAsnaf }: DasarHukumProps) {
    const { hakAmilPerKategori = [] } = usePage<SharedProps>().props;

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl">
                        Landasan Al-Qur&apos;an dan Hadits
                    </CardTitle>
                    <CardDescription>
                        Dalil syariat yang menjadi acuan penghimpunan, verifikasi penerima, dan batas waktu penyaluran.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2">
                    {PASAL_SYARIAT.map((item) => (
                        <div key={item.kode} className="rounded-xl border border-border bg-background p-6 space-y-3">
                            <p className="font-mono text-xs text-primary">
                                {item.kode}
                            </p>
                            <h3 className="font-serif text-lg font-medium text-foreground">
                                {item.judul}
                            </h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {item.ringkasan}
                            </p>
                            <p className="border-t border-border pt-3 text-xs leading-relaxed text-foreground/85">
                                <span className="font-medium text-foreground">Penerapan: </span>
                                {item.implementasi}
                            </p>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl">
                        Regulasi nasional dan fatwa
                    </CardTitle>
                    <CardDescription>
                        Ketentuan batas hak amil 12,50%, acuan nisab 2026, serta pemisahan Zakat Fitrah dan Zakat Mal.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {PASAL_REGULASI.map((reg) => (
                        <div key={reg.kode} className="rounded-xl border border-border bg-background p-6 space-y-2">
                            <p className="font-mono text-xs text-primary">
                                {reg.kode}
                            </p>
                            <h3 className="font-serif text-lg font-medium text-foreground">
                                {reg.judul}
                            </h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {reg.isi}
                            </p>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-6">
                    <CardHeader>
                        <CardTitle className="text-xl">
                            Pemisahan dana dan kuota Hak Amil
                        </CardTitle>
                        <CardDescription>
                            Batas 12,50% untuk Amil dan 87,50% untuk tujuh Asnaf lainnya dihitung terpisah per kategori.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5 text-sm">
                        <div className="rounded-xl border border-border bg-background p-5 space-y-3">
                            <p className="font-medium text-foreground">
                                Zakat Fitrah vs Zakat Mal
                            </p>
                            <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                                <li>
                                    <span className="font-medium text-foreground">Zakat Fitrah: </span>
                                    Terikat periode Ramadhan dan wajib habis disalurkan sebelum Shalat Idul Fitri.
                                </li>
                                <li>
                                    <span className="font-medium text-foreground">Zakat Profesi dan Perniagaan: </span>
                                    Berlaku sepanjang tahun dan saldonya tetap terjaga lintas periode Ramadhan.
                                </li>
                            </ul>
                        </div>

                        {hakAmilPerKategori.length > 0 && (
                            <div className="space-y-3">
                                {hakAmilPerKategori.map((kat) => (
                                    <div key={kat.jenis_dana_id} className="rounded-xl border border-border p-4 space-y-3">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="font-medium text-foreground">
                                                {kat.nama_dana}
                                            </span>
                                            <span className="font-mono text-primary tabular-nums">
                                                {formatPercentage(kat.persentase_amil)} / 12,50%
                                            </span>
                                        </div>
                                        <Separator />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs tabular-nums">
                                            <div className="space-y-0.5">
                                                <span className="text-muted-foreground block">
                                                    Sisa kuota Amil (12,5%)
                                                </span>
                                                <span className="font-mono font-medium text-primary">
                                                    {formatRupiah(kat.sisa_kuota_amil_uang ?? 0)} /{' '}
                                                    {formatBerasKg(kat.sisa_kuota_amil_beras ?? 0)}
                                                </span>
                                            </div>
                                            <div className="space-y-0.5">
                                                <span className="text-muted-foreground block">
                                                    Kuota 7 Asnaf (87,5%)
                                                </span>
                                                <span className="font-mono font-medium text-foreground">
                                                    {formatRupiah(kat.sisa_kuota_non_amil_uang ?? 0)} /{' '}
                                                    {formatBerasKg(kat.sisa_kuota_non_amil_beras ?? 0)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-6">
                    <CardHeader>
                        <CardTitle className="text-xl">
                            Daftar 8 golongan Asnaf
                        </CardTitle>
                        <CardDescription>
                            Kriteria penerima zakat sesuai QS. At-Taubah ayat 60.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {daftarAsnaf.map((a) => (
                            <div
                                key={a.id}
                                className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-4 text-sm"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-foreground">{a.nama_asnaf}</span>
                                        {a.kode_asnaf === 'ASN-03' && (
                                            <Badge variant="secondary" className="text-[11px]">
                                                Maks 12,50%
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        {a.deskripsi || 'Golongan penerima zakat sesuai syariat Islam.'}
                                    </p>
                                </div>
                                <span className="font-mono text-xs text-muted-foreground shrink-0">
                                    {a.kode_asnaf}
                                </span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function DasarHukumPage({ daftarAsnaf = [] }: DasarHukumProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAuthenticated = Boolean(auth?.user);

    if (isAuthenticated) {
        return (
            <AuthenticatedLayout
                title="Dasar hukum syariat"
                subtitle="Pedoman Al-Qur'an, Hadits, UU No. 23/2011, dan Fatwa MUI tentang zakat"
            >
                <Head title="Dasar hukum syariat" />
                <DasarHukumBody daftarAsnaf={daftarAsnaf} />
            </AuthenticatedLayout>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title="Dasar hukum syariat | LAZ Masjid Istiqamah" />
            <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                            <img
                                src="/icons/icon-192x192.png"
                                alt="Logo Yayasan Istiqamah Rumbai Pesisir"
                                width={28}
                                height={28}
                                className="h-7 w-7 object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <p className="font-serif text-base font-medium text-foreground truncate">
                                Dasar hukum syariat
                            </p>
                            <p className="text-xs text-muted-foreground truncate hidden sm:block">
                                LAZ Masjid Istiqamah Rumbai
                            </p>
                        </div>
                    </Link>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <ThemeToggle className="h-10 w-10 sm:h-9 sm:w-9" />
                        <Button asChild variant="outline" size="sm" className="h-10 sm:h-9 px-2.5 sm:px-3">
                            <Link href="/">
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Transparansi publik</span>
                                <span className="sm:hidden">Beranda</span>
                            </Link>
                        </Button>
                        <Button asChild size="sm" className="h-10 sm:h-9 px-2.5 sm:px-3">
                            <Link href="/login">
                                <span className="hidden sm:inline">Masuk panitia</span>
                                <span className="sm:hidden">Masuk</span>
                            </Link>
                        </Button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
                <DasarHukumBody daftarAsnaf={daftarAsnaf} />
            </main>
        </div>
    );
}
