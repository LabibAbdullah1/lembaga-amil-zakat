import * as React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpen,
    Calculator,
    Compass,
    Database,
    HandCoins,
    Home,
    KeyRound,
    Lock,
    Phone,
    RefreshCw,
    RotateCcw,
    ServerCrash,
    ShieldAlert,
    Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface ErrorProps {
    status?: number;
    pesan?: string | null;
}

interface ErrorDetail {
    kode: string;
    labelBadge: string;
    judul: string;
    deskripsi: string;
    ikon: React.ReactNode;
}

export default function ErrorPage({ status = 404, pesan }: ErrorProps) {
    const errorDetails: Record<number, ErrorDetail> = {
        400: {
            kode: '400',
            labelBadge: 'Permintaan Tidak Valid',
            judul: 'Format Tautan Tidak Dikenali',
            deskripsi:
                pesan ||
                'Alamat URL yang Anda masukkan mengandung karakter atau format yang tidak valid sehingga ditolak oleh sistem keamanan portal SI-LAZ Masjid Istiqamah.',
            ikon: <ShieldAlert className="h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden="true" />,
        },
        404: {
            kode: '404',
            labelBadge: 'Halaman Tidak Ditemukan',
            judul: 'Tautan yang Anda Tuju Tidak Tersedia',
            deskripsi:
                pesan ||
                'Halaman yang Anda cari mungkin telah dipindahkan, tautan yang diketik keliru, atau alamat web tersebut belum pernah didaftarkan pada portal SI-LAZ Masjid Istiqamah.',
            ikon: <Compass className="h-10 w-10 text-primary" aria-hidden="true" />,
        },
        405: {
            kode: '405',
            labelBadge: 'Metode Tidak Diizinkan',
            judul: 'Permintaan Tidak Dapat Diproses',
            deskripsi:
                pesan ||
                'Metode permintaan yang digunakan untuk membuka alamat ini tidak diizinkan. Silakan akses halaman melalui menu navigasi resmi.',
            ikon: <ShieldAlert className="h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden="true" />,
        },
        403: {
            kode: '403',
            labelBadge: 'Akses Ditolak',
            judul: 'Hak Akses Anda Dibatasi',
            deskripsi:
                pesan ||
                'Akun Anda saat ini tidak memiliki izin otorisasi untuk membuka halaman operasional atau modul data ini. Silakan hubungi Administrator DKM bila Anda memerlukan akses.',
            ikon: <Lock className="h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden="true" />,
        },
        401: {
            kode: '401',
            labelBadge: 'Perlu Otentikasi',
            judul: 'Silakan Masuk Terlebih Dahulu',
            deskripsi:
                pesan ||
                'Halaman ini dikhususkan bagi panitia dan pengurus amil zakat terdaftar. Silakan masuk menggunakan akun resmi Anda.',
            ikon: <KeyRound className="h-10 w-10 text-primary" aria-hidden="true" />,
        },
        419: {
            kode: '419',
            labelBadge: 'Sesi Kedaluwarsa',
            judul: 'Sesi Keamanan Formulir Berakhir',
            deskripsi:
                pesan ||
                'Demi melindungi transaksi dan integritas kas dari penyalahgunaan, sesi formulir otomatis ditutup karena tidak ada aktivitas dalam waktu tertentu. Muat ulang halaman untuk melanjutkan.',
            ikon: <RotateCcw className="h-10 w-10 text-primary" aria-hidden="true" />,
        },
        500: {
            kode: '500',
            labelBadge: 'Kendala Server',
            judul: 'Terjadi Kendala Teknis Sementara',
            deskripsi:
                pesan ||
                'Sistem sedang mengalami kendala internal saat memproses permintaan Anda. Seluruh saldo kas dan transaksi tetap aman di tingkat basis data. Tim teknis telah mencatat kejadian ini.',
            ikon: <ServerCrash className="h-10 w-10 text-destructive" aria-hidden="true" />,
        },
        503: {
            kode: '503',
            labelBadge: 'Pemeliharaan Sistem',
            judul: 'Layanan Sedang Dalam Pemeliharaan',
            deskripsi:
                pesan ||
                'Sistem Informasi LAZ sedang menjalani proses sinkronisasi dan peningkatan keandalan rutin. Mohon tunggu sejenak dan coba akses kembali.',
            ikon: <Wrench className="h-10 w-10 text-primary" aria-hidden="true" />,
        },
    };

    const currentError = errorDetails[status] || {
        kode: String(status),
        labelBadge: 'Terjadi Kesalahan',
        judul: 'Permintaan Tidak Dapat Diproses',
        deskripsi:
            pesan ||
            'Terjadi kendala saat membuka halaman yang Anda tuju. Silakan kembali ke beranda transparansi.',
        ikon: <ShieldAlert className="h-10 w-10 text-destructive" aria-hidden="true" />,
    };

    const handleGoBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = '/';
        }
    };

    const handleReload = () => {
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/25 selection:text-foreground">
            <Head title={`${currentError.kode} - ${currentError.labelBadge} | LAZ Masjid Istiqamah`} />

            {/* Header Ringkas Bertema Editorial */}
            <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 rounded-lg p-1 focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded border border-border bg-card shadow-2xs">
                            <img
                                src="/icons/icon-192x192.png"
                                alt="Logo Yayasan Istiqamah Rumbai Pesisir"
                                width={28}
                                height={28}
                                className="h-7 w-7 object-contain"
                            />
                        </div>
                        <div className="leading-tight min-w-0">
                            <p className="font-serif text-base font-medium tracking-tight text-foreground truncate">
                                LAZ Masjid Istiqamah
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate hidden sm:block">
                                Rumbai • Portal Transparansi ZIS
                            </p>
                        </div>
                    </Link>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <ThemeToggle className="h-10 w-10 sm:h-9 sm:w-9" />
                        <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex h-9">
                            <Link href="/">
                                <Home className="h-4 w-4 mr-1.5" aria-hidden="true" />
                                <span>Beranda Publik</span>
                            </Link>
                        </Button>
                        <Button asChild size="sm" className="h-10 sm:h-9 px-3">
                            <Link href="/login">
                                <KeyRound className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
                                <span className="hidden sm:inline">Masuk Panitia</span>
                                <span className="sm:hidden">Masuk</span>
                            </Link>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Konten Utama Pesan Error */}
            <main className="mx-auto flex-1 w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-16 lg:py-20 flex flex-col justify-center laz-page-enter space-y-10 sm:space-y-12">
                <div className="rounded-xl border border-border bg-card p-6 sm:p-10 space-y-8">
                    <div className="flex items-start gap-4 border-b border-border pb-6">
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-background shrink-0">
                            {currentError.ikon}
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs text-primary">
                                    Kesalahan {currentError.kode}
                                </span>
                                <Badge
                                    variant={
                                        status === 404
                                            ? 'outline'
                                            : status === 400 || status === 401 || status === 403 || status === 405
                                              ? 'warning'
                                              : 'destructive'
                                    }
                                >
                                    {currentError.labelBadge}
                                </Badge>
                            </div>
                            <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                                {currentError.judul}
                            </h1>
                        </div>
                    </div>

                    <p className="max-w-2xl text-base leading-[1.7] text-muted-foreground">
                        {currentError.deskripsi}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                        <Button asChild size="lg" className="w-full sm:w-auto min-h-[44px]">
                            <Link href="/">
                                <Home className="h-4 w-4" aria-hidden="true" />
                                <span>Kembali ke beranda</span>
                            </Link>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="lg"
                            className="w-full sm:w-auto min-h-[44px]"
                            onClick={handleGoBack}
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>Halaman sebelumnya</span>
                        </Button>

                        {(status === 419 || status === 500 || status === 503) && (
                            <Button
                                type="button"
                                variant="secondary"
                                size="lg"
                                className="w-full sm:w-auto min-h-[44px]"
                                onClick={handleReload}
                            >
                                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                                <span>Muat ulang</span>
                            </Button>
                        )}

                        {(status === 403 || status === 401) && (
                            <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto min-h-[44px]">
                                <Link href="/login">
                                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                                    <span>Ganti akun</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Jalur Navigasi Alternatif */}
                <div className="space-y-4">
                    <h2 className="font-serif text-xl font-medium text-foreground">
                        Menu utama portal
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Link
                            href="/#transparansi"
                            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 space-y-2"
                        >
                            <Database className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" aria-hidden="true" />
                            <p className="font-medium text-sm text-foreground">
                                Transparansi dana
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Saldo kas, stok beras, dan rekap penyaluran 8 Asnaf.
                            </p>
                        </Link>

                        <Link
                            href="/#kalkulator"
                            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 space-y-2"
                        >
                            <Calculator className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" aria-hidden="true" />
                            <p className="font-medium text-sm text-foreground">
                                Kalkulator zakat
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Hitung zakat fitrah dan zakat profesi nisab 2026.
                            </p>
                        </Link>

                        <Link
                            href="/dasar-hukum"
                            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 space-y-2"
                        >
                            <BookOpen className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" aria-hidden="true" />
                            <p className="font-medium text-sm text-foreground">
                                Dasar hukum syariat
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Dalil QS. At-Taubah, Fatwa MUI, dan UU Zakat.
                            </p>
                        </Link>

                        <Link
                            href="/#layanan"
                            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 space-y-2"
                        >
                            <HandCoins className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" aria-hidden="true" />
                            <p className="font-medium text-sm text-foreground">
                                Cara menunaikan
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Lokasi loket, jam layanan, dan kontak sekretariat.
                            </p>
                        </Link>
                    </div>
                </div>
            </main>

            {/* Footer Minimalis */}
            <footer className="border-t border-border bg-card/60 py-6">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
                    <p>
                        &copy; {new Date().getFullYear()} LAZ Masjid Istiqamah, Rumbai. Sistem Informasi ZIS & Zakat Fitrah Terpadu.
                    </p>
                    <div className="flex items-center gap-4">
                        <Link href="/#kontak" className="hover:text-foreground transition-colors flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-primary" />
                            <span>Kontak Sekretariat</span>
                        </Link>
                        <span>•</span>
                        <Link href="/dasar-hukum" className="hover:text-foreground transition-colors">
                            Pedoman Fiqih
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
