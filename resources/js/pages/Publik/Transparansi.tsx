import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LazySection } from '@/components/zis/LazySection';
import { RdbmsAlert } from '@/components/zis/RdbmsAlert';
import { UserGuideDialog } from '@/components/zis/UserGuideDialog';
import { formatBerasKg, formatPercentage, formatRupiah, formatTanggalIndonesia } from '@/lib/format';
import type {
    GaleriKegiatanItem,
    KategoriGaleri,
    KategoriUtamaDana,
    SharedProps,
    ViewLaporanPenyaluranPublik,
    ViewRekapPenghimpunanMuzaki,
    ViewRekapPenyaluranAsnaf,
    ViewSaldoJenisDana,
} from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUp,
    BookOpen,
    Building2,
    Calculator,
    Camera,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Database,
    Expand,
    HandCoins,
    Images,
    KeyRound,
    LayoutDashboard,
    Mail,
    MapPin,
    Menu,
    Minus,
    Phone,
    Plus,
    RefreshCw,
    Search,
    Smartphone,
} from 'lucide-react';
import * as React from 'react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface TransparansiProps {
    saldoDana: ViewSaldoJenisDana[];
    rekapAsnaf: ViewRekapPenyaluranAsnaf[];
    laporanPenyaluranPublik: ViewLaporanPenyaluranPublik[];
    rekapMuzaki?: ViewRekapPenghimpunanMuzaki[];
    galeriKegiatan?: GaleriKegiatanItem[];
    rdbmsError?: string | null;
}

const KATEGORI_LABEL_MAP: Record<string, string> = {
    Zakat_Fitrah: 'Zakat Fitrah',
    Zakat_Mal: 'Zakat Mal & Profesi',
    Santunan_Dhuafa: 'Santunan Yatim & Dhuafa',
    Pemberdayaan: 'Pemberdayaan Usaha',
    Tanggap_Bencana: 'Tanggap Bencana',
    Kegiatan_Amil: 'Layanan Amil',
};

const GALERI_KATEGORI_FILTERS = [
    { key: 'SEMUA', label: 'Semua Bukti' },
    { key: 'Zakat_Fitrah', label: 'Zakat Fitrah' },
    { key: 'Zakat_Mal', label: 'Zakat Mal' },
    { key: 'Santunan_Dhuafa', label: 'Santunan Yatim' },
    { key: 'Pemberdayaan', label: 'Pemberdayaan' },
    { key: 'Kegiatan_Amil', label: 'Layanan Amil' },
] as const;

const ASNAF_DESCRIPTIONS: Record<string, string> = {
    'ASN-01': 'Warga yang tidak memiliki harta maupun penghasilan untuk kebutuhan pokok.',
    'ASN-02': 'Warga berpenghasilan rendah yang belum mencukupi kebutuhan dasar keluarga.',
    'ASN-03': 'Pengurus dan panitia zakat, dibatasi syariat paling tinggi 12,50% per kategori.',
    'ASN-04': 'Saudara baru yang membutuhkan pendampingan dan dukungan sosial.',
    'ASN-05': 'Pembebasan dari belenggu penindasan atau jeratan yang membatasi kebebasan.',
    'ASN-06': 'Warga yang terlilit utang untuk memenuhi kebutuhan hidup yang halal.',
    'ASN-07': 'Kegiatan dakwah, pendidikan Islam, dan kemaslahatan umat.',
    'ASN-08': 'Musafir yang kehabisan bekal dalam perjalanan yang baik.',
};

const PROFIL_PILLARS = [
    {
        id: 'audit',
        title: 'Pencatatan rapi dan dapat diperiksa',
        subtitle: 'Akuntabilitas kas',
        summary:
            'Setiap setoran zakat dan penyaluran tercatat otomatis bersama nomor kwitansi, sehingga saldo uang maupun beras selalu sesuai kondisi lapangan.',
        points: [
            'Saldo uang dan stok beras terhitung otomatis pada setiap transaksi.',
            'Persetujuan penyaluran tercatat jelas bersama nama pengurus terkait.',
            'Koreksi kwitansi hanya lewat pembatalan resmi yang terekam riwayatnya.',
        ],
    },
    {
        id: 'syariat',
        title: 'Tepat sasaran 8 Asnaf dan batas Amil',
        subtitle: 'Pedoman QS. At-Taubah: 60',
        summary:
            'Penyaluran hanya diberikan kepada delapan golongan penerima zakat. Bagian operasional Amil dijaga ketat paling tinggi 12,50% per kategori.',
        points: [
            'Penerima manfaat diverifikasi lewat survei lapangan yang diperbarui tiap tahun.',
            'Riwayat penerimaan per keluarga dipantau agar bantuan terbagi merata.',
            'Beras Zakat Fitrah disalurkan habis sebelum Shalat Idul Fitri.',
        ],
    },
    {
        id: 'privasi',
        title: 'Terbuka untuk jamaah, menjaga privasi',
        subtitle: 'Transparansi bermartabat',
        summary:
            'Jamaah dapat memeriksa saldo dan arus penyaluran secara langsung tanpa menampilkan data pribadi warga penerima maupun muzaki.',
        points: [
            'NIK dan nama lengkap penerima disamarkan pada tampilan publik.',
            'Rekap penyaluran per golongan Asnaf diperbarui mengikuti realisasi.',
            'Riwayat kontribusi jamaah ditampilkan tanpa membuka kontak pribadi.',
        ],
    },
] as const;

const NAV_ITEMS = [
    { id: 'profil', label: 'Profil Lembaga' },
    { id: 'galeri', label: 'Galeri Kegiatan' },
    { id: 'kalkulator', label: 'Kalkulator Zakat' },
    { id: 'transparansi', label: 'Transparansi Dana' },
    { id: 'layanan', label: 'Cara Tunaikan' },
    { id: 'kontak', label: 'Kontak' },
] as const;

export default function TransparansiPublik({
    saldoDana = [],
    rekapAsnaf = [],
    laporanPenyaluranPublik = [],
    rekapMuzaki = [],
    galeriKegiatan = [],
    rdbmsError,
}: TransparansiProps) {
    const { auth, periodeAktif } = usePage<SharedProps>().props;
    const isAuthenticated = Boolean(auth?.user);
    const isAdmin = auth?.user?.peran === 'Admin';

    const [installPrompt, setInstallPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
    const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState<boolean>(false);
    const [activeSection, setActiveSection] = React.useState<string>('profil');
    const [showBackToTop, setShowBackToTop] = React.useState<boolean>(false);
    const [activePillarId, setActivePillarId] = React.useState<string>('audit');

    // Filter & Lightbox Galeri Dokumentasi Kegiatan
    const [galeriKategori, setGaleriKategori] = React.useState<string>('SEMUA');
    const [activeFotoModal, setActiveFotoModal] = React.useState<GaleriKegiatanItem | null>(null);
    const [activeFotoIndex, setActiveFotoIndex] = React.useState<number>(0);

    const filteredGaleri = React.useMemo(() => {
        if (galeriKategori === 'SEMUA') return galeriKegiatan;
        return galeriKegiatan.filter((item) => item.kategori === galeriKategori);
    }, [galeriKegiatan, galeriKategori]);

    const openLightbox = (item: GaleriKegiatanItem) => {
        const idx = filteredGaleri.findIndex((g) => g.id === item.id);
        setActiveFotoIndex(idx >= 0 ? idx : 0);
        setActiveFotoModal(item);
    };

    const nextFoto = () => {
        if (filteredGaleri.length === 0) return;
        const nextIdx = (activeFotoIndex + 1) % filteredGaleri.length;
        setActiveFotoIndex(nextIdx);
        setActiveFotoModal(filteredGaleri[nextIdx]);
    };

    const prevFoto = () => {
        if (filteredGaleri.length === 0) return;
        const prevIdx = (activeFotoIndex - 1 + filteredGaleri.length) % filteredGaleri.length;
        setActiveFotoIndex(prevIdx);
        setActiveFotoModal(filteredGaleri[prevIdx]);
    };

    // Filter Tabel Publik
    const [cariDana, setCariDana] = React.useState<string>('');
    const [filterKategoriDana, setFilterKategoriDana] = React.useState<string>('SEMUA');
    const [cariPenyaluran, setCariPenyaluran] = React.useState<string>('');

    // Simulasi Kalkulator Zakat Jamaah Interaktif
    const [modeFitrah, setModeFitrah] = React.useState<'uang' | 'beras'>('uang');
    const [jiwaKalkulator, setJiwaKalkulator] = React.useState<number>(4);
    const [penghasilanBulanan, setPenghasilanBulanan] = React.useState<string>('10000000');
    const tarifFitrah = Number(periodeAktif?.nominal_fitrah_per_jiwa ?? 45000);
    const takaranBeras = Number(periodeAktif?.beras_per_jiwa_kg ?? 2.5);
    const penghasilanNumeric = Math.max(0, Number.parseFloat(penghasilanBulanan) || 0);
    const nishabTahunanReferensi = 91681728; // SK Ketua BAZNAS RI Nomor 15 Tahun 2026 setara 85 gram emas
    const nishabBulananReferensi = 7640144; // Rp91.681.728 / 12 bulan = Rp7.640.144 per bulan
    const wajibZakatProfesi = penghasilanNumeric >= nishabBulananReferensi;
    const zakatProfesiBulanan = wajibZakatProfesi ? Math.round(penghasilanNumeric * 0.025) : 0;

    React.useEffect(() => {
        const handler = (event: Event) => {
            event.preventDefault();
            setInstallPrompt(event as BeforeInstallPromptEvent);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    React.useEffect(() => {
        const onScroll = () => {
            setShowBackToTop(window.scrollY > 420);
            if (window.scrollY < 260) {
                setActiveSection('');
                return;
            }
            const offset = 180;
            for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
                const el = document.getElementById(NAV_ITEMS[i].id);
                if (el && el.getBoundingClientRect().top <= offset) {
                    setActiveSection(NAV_ITEMS[i].id);
                    break;
                }
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleInstallPwa = async () => {
        if (!installPrompt) return;
        await installPrompt.prompt();
        setInstallPrompt(null);
    };

    const headerRef = React.useRef<HTMLElement | null>(null);

    const scrollToSection = React.useCallback(
        (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
            const el = document.getElementById(sectionId);
            if (!el) return;
            e.preventDefault();
            setMobileMenuOpen(false);
            const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 96;
            const targetTop = el.getBoundingClientRect().top + window.scrollY - headerHeight - 24;
            window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
            window.history.replaceState(null, '', `#${sectionId}`);
        },
        []
    );

    const handleRefreshData = () => {
        setIsRefreshing(true);
        router.reload({
            only: ['saldoDana', 'rekapAsnaf', 'laporanPenyaluranPublik', 'rekapMuzaki', 'rdbmsError'],
            onFinish: () => setIsRefreshing(false),
        });
    };

    const agregatPublik = React.useMemo(() => {
        let totalSaldoUang = 0;
        let totalSaldoBeras = 0;

        for (const item of saldoDana) {
            totalSaldoUang += Number(item.saldo_tersedia) || 0;
            totalSaldoBeras += Number(item.saldo_beras_kg) || 0;
        }

        const totalMustahikTerbantu = rekapAsnaf.reduce(
            (acc, row) => acc + (Number(row.jumlah_mustahik_terbantu) || 0),
            0
        );

        const totalAsnafUang = rekapAsnaf.reduce(
            (acc, row) => acc + (Number(row.total_nominal_disalurkan) || 0),
            0
        );

        return {
            totalSaldoUang,
            totalSaldoBeras,
            totalSalurUang: totalAsnafUang,
            totalMustahikTerbantu,
            totalAsnafUang,
        };
    }, [saldoDana, rekapAsnaf]);

    const filteredSaldoDana = React.useMemo(() => {
        const q = cariDana.trim().toLowerCase();
        return saldoDana.filter((row) => {
            const cocokKategori =
                filterKategoriDana === 'SEMUA' || row.kategori_utama === filterKategoriDana;
            if (!cocokKategori) return false;
            if (q === '') return true;
            return (
                row.kode_dana.toLowerCase().includes(q) ||
                row.nama_dana.toLowerCase().includes(q)
            );
        });
    }, [saldoDana, cariDana, filterKategoriDana]);

    const filteredPenyaluran = React.useMemo(() => {
        const q = cariPenyaluran.trim().toLowerCase();
        if (q === '') return laporanPenyaluranPublik;
        return laporanPenyaluranPublik.filter(
            (row) =>
                row.no_bkk.toLowerCase().includes(q) ||
                row.nama_program.toLowerCase().includes(q) ||
                (row.golongan_asnaf ?? row.nama_asnaf ?? '').toLowerCase().includes(q) ||
                (row.sumber_dana ?? row.nama_dana ?? '').toLowerCase().includes(q)
        );
    }, [laporanPenyaluranPublik, cariPenyaluran]);

    const tahunHijriahLabel = periodeAktif?.tahun_hijriah ?? rekapMuzaki[0]?.tahun_hijriah ?? '1447 H';
    const tahunMasehiLabel = periodeAktif?.tahun_masehi ?? rekapMuzaki[0]?.tahun_masehi ?? 2026;
    const selectedPillar = PROFIL_PILLARS.find((p) => p.id === activePillarId) ?? PROFIL_PILLARS[0];

    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/25 selection:text-foreground">
            <Head title="LAZ Masjid Istiqamah Rumbai | Portal Transparansi Zakat" />
            <OfflineBanner />

            {/* Navigasi Minimalis 64px Editorial Anthropic dengan Link Terfokus & Dropdown */}
            <header
                ref={headerRef}
                className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs"
            >
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                    {/* Brand / Logo */}
                    <Link
                        href="/"
                        onClick={(e) => {
                            if (window.location.pathname === '/' || window.location.pathname === '/transparansi') {
                                e.preventDefault();
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                        }}
                        className="flex items-center gap-2.5 min-h-[44px] shrink-0 focus:outline-none focus:ring-2 focus:ring-ring rounded-lg p-1"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded border border-border bg-card shadow-2xs">
                            <img
                                src="/icons/icon-192x192.png"
                                alt="Logo Yayasan Istiqamah Rumbai Pesisir"
                                width={28}
                                height={28}
                                fetchPriority="high"
                                className="h-7 w-7 object-contain"
                            />
                        </div>
                        <div className="leading-tight min-w-0">
                            <p className="font-serif text-base font-medium tracking-tight text-foreground truncate">
                                LAZ Masjid Istiqamah
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate hidden sm:block">
                                Rumbai • Transparansi ZIS
                            </p>
                        </div>
                    </Link>

                    {/* Navigasi Desktop: Ramping, Berurutan & Ringkas dengan Pengelompokan Dropdown */}
                    <nav aria-label="Navigasi Ruang Publik" className="hidden lg:flex items-center gap-1 xl:gap-2">
                        {/* 1. Dropdown: Profil & Galeri (Section 01 & 02) */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 xl:px-3 text-[13px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                                        ['profil', 'galeri'].includes(activeSection)
                                            ? 'bg-accent/70 text-primary font-semibold'
                                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                                    }`}
                                >
                                    <Building2 className="h-4 w-4" aria-hidden="true" />
                                    <span>Profil<span className="hidden xl:inline"> &amp; Galeri</span></span>
                                    <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-60 p-1.5 space-y-0.5">
                                <DropdownMenuLabel className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                                    Profil dan dokumentasi
                                </DropdownMenuLabel>
                                <DropdownMenuItem asChild>
                                    <a
                                        href="#profil"
                                        onClick={(e) => scrollToSection(e, 'profil')}
                                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                    >
                                        <Building2 className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">Profil lembaga</span>
                                            <span className="text-[11px] text-muted-foreground">Tata kelola dan prinsip syariat</span>
                                        </div>
                                    </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <a
                                        href="#galeri"
                                        onClick={(e) => scrollToSection(e, 'galeri')}
                                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                    >
                                        <Images className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">Galeri kegiatan</span>
                                            <span className="text-[11px] text-muted-foreground">Dokumentasi penyaluran nyata</span>
                                        </div>
                                    </a>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {/* 2. Tombol Langsung: Kalkulator Zakat (Section 03) */}
                        <a
                            href="#kalkulator"
                            onClick={(e) => scrollToSection(e, 'kalkulator')}
                            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 xl:px-3 text-[13px] font-medium transition-colors ${
                                activeSection === 'kalkulator'
                                    ? 'bg-accent/70 text-primary font-semibold'
                                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                            }`}
                        >
                            <Calculator className="h-4 w-4" aria-hidden="true" />
                            <span>Kalkulator</span>
                        </a>

                        {/* 3. Tombol Langsung: Transparansi Dana (Section 04) */}
                        <a
                            href="#transparansi"
                            onClick={(e) => scrollToSection(e, 'transparansi')}
                            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 xl:px-3 text-[13px] font-medium transition-colors ${
                                activeSection === 'transparansi'
                                    ? 'bg-accent/70 text-primary font-semibold'
                                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                            }`}
                        >
                            <Database className="h-4 w-4" aria-hidden="true" />
                            <span>Transparansi<span className="hidden xl:inline"> Dana</span></span>
                        </a>

                        {/* 4. Dropdown: Layanan, Syariat & Kontak (Section 05 & 06) */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 xl:px-3 text-[13px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                                        ['layanan', 'kontak'].includes(activeSection)
                                            ? 'bg-accent/70 text-primary font-semibold'
                                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                                    }`}
                                >
                                    <HandCoins className="h-4 w-4" aria-hidden="true" />
                                    <span>Layanan<span className="hidden xl:inline"> &amp; Kontak</span></span>
                                    <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-60 p-1.5 space-y-0.5">
                                <DropdownMenuLabel className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                                    Layanan dan informasi
                                </DropdownMenuLabel>
                                <DropdownMenuItem asChild>
                                    <a
                                        href="#layanan"
                                        onClick={(e) => scrollToSection(e, 'layanan')}
                                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                    >
                                        <HandCoins className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">Cara menunaikan zakat</span>
                                            <span className="text-[11px] text-muted-foreground">Loket masjid dan jam layanan</span>
                                        </div>
                                    </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link
                                        href="/dasar-hukum"
                                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                    >
                                        <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">Dasar hukum syariat</span>
                                            <span className="text-[11px] text-muted-foreground">Dalil Al-Qur&apos;an, Hadits, dan UU</span>
                                        </div>
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <a
                                        href="#kontak"
                                        onClick={(e) => scrollToSection(e, 'kontak')}
                                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                    >
                                        <MapPin className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">Kontak dan lokasi</span>
                                            <span className="text-[11px] text-muted-foreground">Sekretariat Masjid Istiqamah</span>
                                        </div>
                                    </a>
                                </DropdownMenuItem>
                                {installPrompt && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleInstallPwa}
                                            className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer"
                                        >
                                            <Smartphone className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                            <div className="flex flex-col">
                                                <span className="font-medium text-foreground">Pasang aplikasi</span>
                                                <span className="text-[11px] text-muted-foreground">Akses cepat dari layar utama</span>
                                            </div>
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </nav>

                    {/* Utilitas & Tombol Masuk Desktop (Hanya 3 elemen bersih) */}
                    <div className="hidden lg:flex items-center gap-2 shrink-0">
                        <UserGuideDialog
                            currentRole={auth?.user?.peran ?? 'Publik'}
                            triggerVariant="outline"
                            triggerLabel="Panduan"
                        />
                        <ThemeToggle className="h-9 w-9" />
                        {isAuthenticated ? (
                            <Button asChild size="sm">
                                <Link href="/dashboard">
                                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                                    <span>Beranda Panitia</span>
                                </Link>
                            </Button>
                        ) : (
                            <Button asChild size="sm">
                                <Link href="/login">
                                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                                    <span>Masuk Panitia</span>
                                </Link>
                            </Button>
                        )}
                    </div>

                    {/* Tampilan Mobile & Tablet (< lg): ThemeToggle + Tombol Menu berlabel */}
                    <div className="flex lg:hidden items-center gap-2">
                        <ThemeToggle className="h-11 w-11 sm:h-10 sm:w-10" />

                        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    aria-label="Buka Menu Navigasi"
                                    className="min-h-[44px] px-3 gap-2 border-border text-sm font-medium"
                                >
                                    <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Menu</span>
                                </Button>
                            </SheetTrigger>
                            <SheetContent
                                side="right"
                                className="flex w-80 max-w-[85vw] flex-col justify-between overflow-y-auto border-l border-border bg-background p-5 text-foreground"
                            >
                                <div className="space-y-5">
                                    <SheetHeader className="border-b border-border pb-4 text-left">
                                        <div className="flex items-center gap-2.5">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border bg-card">
                                                <img
                                                    src="/icons/icon-192x192.png"
                                                    alt="Logo Yayasan Istiqamah Rumbai Pesisir"
                                                    width={28}
                                                    height={28}
                                                    className="h-7 w-7 object-contain"
                                                />
                                            </div>
                                            <div>
                                                <SheetTitle className="font-serif text-base font-medium text-foreground">
                                                    LAZ Masjid Istiqamah
                                                </SheetTitle>
                                                <p className="text-[11px] text-muted-foreground">
                                                    Portal Transparansi &amp; ZIS Rumbai
                                                </p>
                                            </div>
                                        </div>
                                    </SheetHeader>

                                    <div className="space-y-1">
                                        <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                                            Navigasi
                                        </p>
                                        <a
                                            href="#profil"
                                            onClick={(e) => scrollToSection(e, 'profil')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'profil'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Profil lembaga</span>
                                        </a>
                                        <a
                                            href="#galeri"
                                            onClick={(e) => scrollToSection(e, 'galeri')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'galeri'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Galeri kegiatan</span>
                                        </a>
                                        <a
                                            href="#kalkulator"
                                            onClick={(e) => scrollToSection(e, 'kalkulator')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'kalkulator'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Kalkulator zakat</span>
                                        </a>
                                        <a
                                            href="#transparansi"
                                            onClick={(e) => scrollToSection(e, 'transparansi')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'transparansi'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Transparansi dana</span>
                                        </a>
                                        <a
                                            href="#layanan"
                                            onClick={(e) => scrollToSection(e, 'layanan')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'layanan'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <HandCoins className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Cara menunaikan</span>
                                        </a>
                                        <a
                                            href="#kontak"
                                            onClick={(e) => scrollToSection(e, 'kontak')}
                                            className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                                                activeSection === 'kontak'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>Kontak dan lokasi</span>
                                        </a>
                                    </div>

                                    <div className="space-y-1 pt-3 border-t border-border">
                                        <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                                            Syariat dan panduan
                                        </p>
                                        <Link
                                            href="/dasar-hukum"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted"
                                        >
                                            <BookOpen className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                                            <span>Dasar Hukum Syariat</span>
                                        </Link>
                                        <div className="px-1 py-1">
                                            <UserGuideDialog
                                                currentRole={auth?.user?.peran ?? 'Publik'}
                                                triggerVariant="outline"
                                                triggerLabel="Buka Panduan Jamaah"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-4 border-t border-border">
                                    {installPrompt && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full justify-center min-h-[44px]"
                                            onClick={handleInstallPwa}
                                        >
                                            <Smartphone className="h-4 w-4 mr-2" aria-hidden="true" />
                                            <span>Pasang Aplikasi di HP</span>
                                        </Button>
                                    )}

                                    <Link
                                        href={isAuthenticated ? '/dashboard' : '/login'}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                                    >
                                        {isAuthenticated ? (
                                            <>
                                                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                                                <span>Buka Beranda Panitia</span>
                                            </>
                                        ) : (
                                            <>
                                                <KeyRound className="h-4 w-4" aria-hidden="true" />
                                                <span>Masuk Akun Panitia</span>
                                            </>
                                        )}
                                    </Link>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            <main className="mx-auto flex-1 w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:py-20 space-y-14 sm:space-y-20 lg:space-y-24 laz-page-enter">
                <RdbmsAlert message={rdbmsError} />

                {/* Hero & Ringkasan Saldo */}
                <section className="grid gap-8 sm:gap-10 lg:gap-12 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-7 space-y-5 sm:space-y-6 laz-stagger-1">
                        <p className="text-sm text-muted-foreground">
                            LAZ Masjid Istiqamah Rumbai · Periode {tahunHijriahLabel} ({tahunMasehiLabel} M)
                        </p>

                        <h1 className="font-serif text-3xl sm:text-5xl lg:text-[56px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground max-w-2xl">
                            Transparansi dan layanan <span className="text-primary">zakat</span> Masjid Istiqamah Rumbai
                        </h1>

                        <p className="max-w-xl text-base sm:text-lg leading-[1.65] text-muted-foreground">
                            Pantau saldo kas dan stok beras, hitung kewajiban zakat keluarga, dan lihat bukti penyaluran untuk delapan golongan penerima di Rumbai.
                        </p>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                            <a
                                href="#kalkulator"
                                onClick={(e) => scrollToSection(e, 'kalkulator')}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 active:scale-[0.98]"
                            >
                                <Calculator className="h-4 w-4" aria-hidden="true" />
                                <span>Hitung zakat</span>
                            </a>
                            <a
                                href="#transparansi"
                                onClick={(e) => scrollToSection(e, 'transparansi')}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary/70 active:scale-[0.98]"
                            >
                                <span>Lihat laporan kas</span>
                            </a>
                        </div>
                    </div>

                    {/* 4 Kartu Angka Utama */}
                    <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5 laz-stagger-2">
                        <div className="rounded-xl border border-border bg-card p-6 space-y-2">
                            <p className="text-xs text-muted-foreground">Saldo zakat uang</p>
                            <p className="font-mono text-2xl font-medium tabular-nums text-primary">
                                {formatRupiah(agregatPublik.totalSaldoUang)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Siap disalurkan
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 space-y-2">
                            <p className="text-xs text-muted-foreground">Stok beras fitrah</p>
                            <p className="font-mono text-2xl font-medium tabular-nums text-foreground">
                                {formatBerasKg(agregatPublik.totalSaldoBeras)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Disalurkan sebelum Idul Fitri
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 space-y-2">
                            <p className="text-xs text-muted-foreground">Tersalurkan ({tahunMasehiLabel})</p>
                            <p className="font-mono text-2xl font-medium tabular-nums text-foreground">
                                {formatRupiah(agregatPublik.totalSalurUang)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Total penyaluran tahun berjalan
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 space-y-2">
                            <p className="text-xs text-muted-foreground">Mustahik terbantu</p>
                            <p className="font-mono text-2xl font-medium tabular-nums text-foreground">
                                {agregatPublik.totalMustahikTerbantu} KK
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Penerima terverifikasi di Rumbai
                            </p>
                        </div>
                    </div>
                </section>

                {/* Profil & Pilar Pengelolaan */}
                <LazySection id="profil" className="scroll-mt-28 space-y-10">
                    <div className="space-y-3 max-w-2xl">
                        <p className="text-sm font-medium text-primary">
                            Profil lembaga
                        </p>
                        <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] text-foreground">
                            Prinsip pengelolaan zakat Masjid Istiqamah
                        </h2>
                        <p className="text-base leading-[1.65] text-muted-foreground">
                            Pencatatan rapi dan laporan terbuka agar setiap muzaki yakin amanahnya sampai kepada yang berhak.
                        </p>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-5 flex flex-col gap-4">
                            {PROFIL_PILLARS.map((pillar) => {
                                const isSelected = pillar.id === activePillarId;
                                return (
                                    <button
                                        key={pillar.id}
                                        type="button"
                                        onClick={() => setActivePillarId(pillar.id)}
                                        className={`w-full rounded-xl border p-5 text-left transition-colors ${isSelected
                                            ? 'border-primary bg-card'
                                            : 'border-border bg-background hover:bg-card/70'
                                            }`}
                                    >
                                        <p className="text-xs text-muted-foreground">
                                            {pillar.subtitle}
                                        </p>
                                        <p className="mt-1.5 font-serif text-lg font-medium text-foreground">
                                            {pillar.title}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="lg:col-span-7 rounded-xl border border-border bg-card p-6 sm:p-8 flex flex-col justify-between space-y-6">
                            <div className="space-y-3">
                                <p className="text-xs font-medium text-primary">
                                    {selectedPillar.subtitle}
                                </p>
                                <h3 className="font-serif text-2xl font-medium text-foreground">
                                    {selectedPillar.title}
                                </h3>
                                <p className="max-w-xl text-base leading-[1.7] text-muted-foreground">
                                    {selectedPillar.summary}
                                </p>
                            </div>

                            <ul className="space-y-3 border-t border-border pt-6">
                                {selectedPillar.points.map((pt, idx) => (
                                    <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/90">
                                        <CheckCircle2
                                            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                                            aria-hidden="true"
                                        />
                                        <span>{pt}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </LazySection>

                {/* Galeri Dokumentasi Kegiatan */}
                <LazySection id="galeri" className="scroll-mt-28 space-y-8" minHeightClass="min-h-[400px]">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-sm font-medium text-primary">
                                Dokumentasi kegiatan
                            </p>
                            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] text-foreground">
                                Penyaluran zakat dan layanan amil
                            </h2>
                            <p className="text-base leading-[1.65] text-muted-foreground">
                                Foto penyerahan bantuan kepada mustahik serta aktivitas penerimaan zakat di Masjid Istiqamah Rumbai.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <span className="text-xs font-mono text-muted-foreground tabular-nums">
                                {filteredGaleri.length} dokumentasi
                            </span>
                            {isAdmin && (
                                <Button asChild size="sm" variant="outline">
                                    <Link href="/master/galeri">
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                        <span>Kelola galeri</span>
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Filter Kategori Galeri */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
                        {GALERI_KATEGORI_FILTERS.map((kat) => {
                            const count =
                                kat.key === 'SEMUA'
                                    ? galeriKegiatan.length
                                    : galeriKegiatan.filter((g) => g.kategori === kat.key).length;
                            return (
                                <button
                                    key={kat.key}
                                    type="button"
                                    onClick={() => setGaleriKategori(kat.key)}
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                                        galeriKategori === kat.key
                                            ? 'bg-primary text-primary-foreground'
                                            : 'border border-border bg-card text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                                    }`}
                                >
                                    <span>{kat.label}</span>
                                    <span className="font-mono text-[11px] opacity-80 tabular-nums">
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Grid Kartu Dokumentasi Visual */}
                    {filteredGaleri.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border bg-card/50 p-12 text-center space-y-2">
                            <p className="font-serif text-lg font-medium text-foreground">
                                Belum ada dokumentasi pada kategori ini
                            </p>
                            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                Pilih kategori lain di atas untuk melihat bukti penyaluran lainnya.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {filteredGaleri.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => openLightbox(item)}
                                    className="group relative overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-primary/60 active:scale-[0.99] flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-ring"
                                >
                                    <div className="w-full">
                                        <div className="relative aspect-video w-full overflow-hidden bg-muted">
                                            <img
                                                src={item.gambar_url}
                                                alt={item.judul}
                                                width={640}
                                                height={360}
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 hidden sm:flex items-end justify-between p-3 text-white">
                                                <span className="text-xs font-medium flex items-center gap-1.5">
                                                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Lihat foto
                                                </span>
                                                <span className="text-[11px] font-mono">
                                                    {formatTanggalIndonesia(item.tanggal_kegiatan)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-4 sm:p-5 space-y-2">
                                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                <span className="truncate">
                                                    {KATEGORI_LABEL_MAP[item.kategori] ?? item.kategori}
                                                </span>
                                                <span className="font-mono text-[11px] shrink-0">
                                                    {formatTanggalIndonesia(item.tanggal_kegiatan)}
                                                </span>
                                            </div>
                                            <h3 className="font-serif text-base font-medium text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
                                                {item.judul}
                                            </h3>
                                            {item.deskripsi && (
                                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                    {item.deskripsi}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="w-full px-4 sm:px-5 py-3.5 border-t border-border text-xs text-muted-foreground flex items-center justify-between gap-2">
                                        <span className="truncate">{item.lokasi ?? 'Masjid Istiqamah'}</span>
                                        {Number(item.jumlah_penerima) > 0 && (
                                            <span className="font-mono text-foreground shrink-0 tabular-nums">
                                                {item.jumlah_penerima} jiwa
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </LazySection>

                {/* Kalkulator Zakat */}
                <LazySection id="kalkulator" className="scroll-mt-28 space-y-8">
                    <div className="space-y-3 max-w-2xl">
                        <p className="text-sm font-medium text-primary">
                            Kalkulator zakat
                        </p>
                        <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] text-foreground">
                            Hitung zakat fitrah dan zakat profesi
                        </h2>
                        <p className="text-base leading-[1.65] text-muted-foreground">
                            Perkirakan besaran kewajiban zakat keluarga Anda sebelum datang ke loket masjid.
                        </p>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Kalkulator Zakat Fitrah */}
                        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <h3 className="font-serif text-xl font-medium text-foreground">
                                        Zakat fitrah Ramadhan
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {formatRupiah(tarifFitrah)} atau {formatBerasKg(takaranBeras)} per jiwa ({tahunHijriahLabel})
                                    </p>
                                </div>
                                <div className="inline-flex rounded-lg border border-border bg-background p-1">
                                    <button
                                        type="button"
                                        onClick={() => setModeFitrah('uang')}
                                        className={`min-h-[40px] sm:min-h-[34px] rounded-md px-3.5 text-xs font-medium transition-colors ${modeFitrah === 'uang'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        Uang
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setModeFitrah('beras')}
                                        className={`min-h-[40px] sm:min-h-[34px] rounded-md px-3.5 text-xs font-medium transition-colors ${modeFitrah === 'beras'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        Beras
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <Label htmlFor="kalk_jiwa" className="text-sm text-foreground">
                                        Jumlah jiwa dalam keluarga
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            aria-label="Kurangi jumlah jiwa"
                                            onClick={() => setJiwaKalkulator((v) => Math.max(1, v - 1))}
                                            className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-secondary/70 active:scale-95"
                                        >
                                            <Minus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <Input
                                            id="kalk_jiwa"
                                            type="number"
                                            min={1}
                                            max={30}
                                            value={jiwaKalkulator}
                                            onChange={(e) =>
                                                setJiwaKalkulator(
                                                    Math.max(1, Math.min(30, Number.parseInt(e.target.value, 10) || 1))
                                                )
                                            }
                                            className="h-11 sm:h-9 w-16 rounded-lg border-border bg-background text-center font-mono text-sm text-foreground"
                                        />
                                        <button
                                            type="button"
                                            aria-label="Tambah jumlah jiwa"
                                            onClick={() => setJiwaKalkulator((v) => Math.min(30, v + 1))}
                                            className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-secondary/70 active:scale-95"
                                        >
                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                <input
                                    type="range"
                                    min={1}
                                    max={15}
                                    value={Math.min(15, jiwaKalkulator)}
                                    onChange={(e) => setJiwaKalkulator(Number.parseInt(e.target.value, 10) || 1)}
                                    aria-label="Geser jumlah jiwa"
                                    className="w-full accent-primary cursor-pointer"
                                />
                            </div>

                            <div className="rounded-lg border border-border bg-background p-5 space-y-2">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Estimasi zakat ({jiwaKalkulator} jiwa)</span>
                                    <span className="font-mono text-primary">
                                        {modeFitrah === 'uang' ? 'Uang' : 'Beras'}
                                    </span>
                                </div>
                                <p className="font-mono text-2xl font-medium tabular-nums text-foreground">
                                    {modeFitrah === 'uang'
                                        ? formatRupiah(jiwaKalkulator * tarifFitrah)
                                        : formatBerasKg(jiwaKalkulator * takaranBeras)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Setara:{' '}
                                    {modeFitrah === 'uang'
                                        ? formatBerasKg(jiwaKalkulator * takaranBeras)
                                        : formatRupiah(jiwaKalkulator * tarifFitrah)}
                                </p>
                            </div>
                        </div>

                        {/* Kalkulator Zakat Profesi */}
                        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
                            <div className="space-y-1">
                                <h3 className="font-serif text-xl font-medium text-foreground">
                                    Zakat profesi (2,5%)
                                </h3>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    Nisab SK BAZNAS RI No. 15/2026 setara 85 gram emas: Rp91.681.728/tahun ({formatRupiah(nishabBulananReferensi)}/bulan).
                                </p>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="kalk_penghasilan" className="text-sm text-foreground">
                                        Penghasilan bersih per bulan (Rp)
                                    </Label>
                                    <span className="text-xs text-muted-foreground font-mono tabular-nums">
                                        Nisab {formatRupiah(nishabBulananReferensi)}
                                    </span>
                                </div>
                                <Input
                                    id="kalk_penghasilan"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    step={500000}
                                    value={penghasilanBulanan}
                                    onChange={(e) => setPenghasilanBulanan(e.target.value)}
                                    className="h-10 rounded-lg border-border bg-background font-mono text-base text-foreground focus-visible:border-primary"
                                />
                            </div>

                            <div className="rounded-lg border border-border bg-background p-5 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="text-muted-foreground">Status kewajiban</span>
                                    <span
                                        className={`font-medium ${wajibZakatProfesi ? 'text-emerald-700 dark:text-[#4cc38a]' : 'text-amber-800 dark:text-amber-300'
                                            }`}
                                    >
                                        {wajibZakatProfesi ? 'Mencapai nisab (2,5%)' : 'Belum mencapai nisab'}
                                    </span>
                                </div>
                                <p className="font-mono text-2xl font-medium tabular-nums text-primary">
                                    {formatRupiah(zakatProfesiBulanan)}
                                </p>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    {wajibZakatProfesi
                                        ? 'Dapat ditunaikan setiap bulan atau diakumulasikan setahun sekali.'
                                        : 'Penghasilan di bawah nisab bulanan belum wajib zakat, namun tetap dapat bersedekah sukarela.'}
                                </p>
                            </div>
                        </div>
                    </div>
                </LazySection>

                {/* Laporan Transparansi Dana & Penyaluran */}
                <LazySection id="transparansi" className="scroll-mt-28 space-y-8" minHeightClass="min-h-[360px]">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-sm font-medium text-primary">
                                Laporan transparansi
                            </p>
                            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] text-foreground">
                                Posisi saldo dan riwayat penyaluran
                            </h2>
                            <p className="text-base leading-[1.65] text-muted-foreground">
                                Ringkasan dana masuk dan penyaluran tahun {tahunMasehiLabel} M ({tahunHijriahLabel}) dengan identitas penerima yang disamarkan.
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isRefreshing}
                            onClick={handleRefreshData}
                            className="min-h-[44px] sm:min-h-[40px] w-full sm:w-auto shrink-0"
                        >
                            <RefreshCw
                                className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                                aria-hidden="true"
                            />
                            <span>{isRefreshing ? 'Memuat...' : 'Segarkan data'}</span>
                        </Button>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
                        <Tabs defaultValue="saldo">
                            <TabsList className="flex flex-wrap h-auto gap-1.5 bg-background p-1.5 border border-border rounded-lg">
                                <TabsTrigger
                                    value="saldo"
                                    className="min-h-[40px] sm:min-h-[36px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-muted-foreground rounded-md"
                                >
                                    Saldo dana ({saldoDana.length})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="asnaf"
                                    className="min-h-[40px] sm:min-h-[36px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-muted-foreground rounded-md"
                                >
                                    8 Asnaf ({rekapAsnaf.length})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="penyaluran"
                                    className="min-h-[40px] sm:min-h-[36px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-muted-foreground rounded-md"
                                >
                                    Riwayat penyaluran ({laporanPenyaluranPublik.length})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="muzaki"
                                    className="min-h-[40px] sm:min-h-[36px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-muted-foreground rounded-md"
                                >
                                    Kontribusi muzaki ({rekapMuzaki.length})
                                </TabsTrigger>
                            </TabsList>

                            {/* TAB 1: Saldo Kantong Dana */}
                            <TabsContent value="saldo" className="space-y-4 pt-6">
                                <div className="grid gap-3 sm:grid-cols-12">
                                    <div className="sm:col-span-8">
                                        <Label htmlFor="cari_dana_publik" className="sr-only">
                                            Cari kantong dana
                                        </Label>
                                        <div className="relative">
                                            <Search
                                                className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <Input
                                                id="cari_dana_publik"
                                                type="search"
                                                placeholder="Cari kode atau nama dana"
                                                value={cariDana}
                                                onChange={(e) => setCariDana(e.target.value)}
                                                className="rounded-lg border-border bg-background pl-9 text-foreground placeholder:text-muted-foreground focus-visible:border-primary"
                                            />
                                        </div>
                                    </div>
                                    <div className="sm:col-span-4">
                                        <Select
                                            value={filterKategoriDana}
                                            onValueChange={setFilterKategoriDana}
                                        >
                                            <SelectTrigger
                                                aria-label="Filter kategori dana"
                                                className="rounded-lg border-border bg-background text-foreground"
                                            >
                                                <SelectValue placeholder="Semua kategori" />
                                            </SelectTrigger>
                                            <SelectContent className="border-border bg-card text-foreground">
                                                <SelectItem value="SEMUA">Semua kategori dana</SelectItem>
                                                <SelectItem value="Zakat">Dana Zakat</SelectItem>
                                                <SelectItem value="Infak_Sedekah">Infak &amp; Sedekah</SelectItem>
                                                <SelectItem value="Wakaf">Dana Wakaf</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {filteredSaldoDana.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                                        Tidak ada kantong dana yang cocok dengan pencarian.
                                    </div>
                                ) : (
                                    <>
                                        {/* Kartu Mobile (< 768px) */}
                                        <div className="grid gap-3 md:hidden">
                                            {filteredSaldoDana.map((row, idx) => (
                                                <div
                                                    key={row.id ?? `${row.kode_dana}-${idx}`}
                                                    className="rounded-lg border border-border bg-background p-4 space-y-3"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="font-mono text-xs text-primary">
                                                                {row.kode_dana}
                                                            </p>
                                                            <p className="text-sm font-medium text-foreground">
                                                                {row.nama_dana}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                {row.induk_dana ?? 'Induk utama'}
                                                                {row.sifat_dana ? ` · ${row.sifat_dana}` : ''}
                                                            </p>
                                                        </div>
                                                        <span className="shrink-0 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] text-foreground">
                                                            {(row.kategori_utama as KategoriUtamaDana).replace('_', ' ')}
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Saldo uang</p>
                                                            <p className="font-mono font-medium tabular-nums text-primary mt-0.5">
                                                                {formatRupiah(row.saldo_tersedia)}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-muted-foreground">Saldo beras</p>
                                                            <p className="font-mono tabular-nums text-foreground mt-0.5">
                                                                {formatBerasKg(row.saldo_beras_kg)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Tabel Desktop (>= 768px) */}
                                        <div className="hidden md:block rounded-lg border border-border overflow-x-auto">
                                            <Table>
                                                <TableHeader className="bg-background">
                                                    <TableRow className="border-border hover:bg-transparent">
                                                        <TableHead className="text-muted-foreground">Kantong dana</TableHead>
                                                        <TableHead className="text-muted-foreground">Induk dan sifat</TableHead>
                                                        <TableHead className="text-muted-foreground">Kategori</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Saldo uang</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Saldo beras</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {filteredSaldoDana.map((row, idx) => (
                                                        <TableRow key={row.id ?? `${row.kode_dana}-${idx}`} className="border-border hover:bg-muted/50">
                                                            <TableCell>
                                                                <span className="font-mono text-xs text-primary">
                                                                    {row.kode_dana}
                                                                </span>
                                                                <p className="text-sm font-medium text-foreground">
                                                                    {row.nama_dana}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-xs text-muted-foreground">
                                                                <p>{row.induk_dana ?? 'Induk utama'}</p>
                                                                {row.sifat_dana && (
                                                                    <span className="font-mono text-[11px] text-muted-foreground">
                                                                        {row.sifat_dana}
                                                                    </span>
                                                                )}
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="inline-block rounded-md border border-border bg-background px-2.5 py-0.5 text-xs text-foreground">
                                                                    {(row.kategori_utama as KategoriUtamaDana).replace('_', ' ')}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs font-medium tabular-nums text-primary">
                                                                {formatRupiah(row.saldo_tersedia)}
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                                                                {formatBerasKg(row.saldo_beras_kg)}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </>
                                )}
                            </TabsContent>

                            {/* TAB 2: Distribusi 8 Asnaf */}
                            <TabsContent value="asnaf" className="space-y-4 pt-6">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                    <span>Realisasi penyaluran berdasarkan delapan golongan penerima</span>
                                    <span className="font-mono text-foreground">
                                        {tahunMasehiLabel} M ({tahunHijriahLabel})
                                    </span>
                                </div>
                                <div className="grid gap-4 md:grid-cols-2">
                                    {rekapAsnaf.map((asnaf) => {
                                        const nominal = Number(asnaf.total_nominal_disalurkan) || 0;
                                        const porsi =
                                            agregatPublik.totalAsnafUang > 0
                                                ? (nominal / agregatPublik.totalAsnafUang) * 100
                                                : 0;
                                        return (
                                            <div
                                                key={asnaf.kode_asnaf}
                                                className="rounded-xl border border-border bg-background p-5 space-y-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <h3 className="font-serif text-lg font-medium text-foreground">
                                                            {asnaf.nama_asnaf}
                                                        </h3>
                                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                            {ASNAF_DESCRIPTIONS[asnaf.kode_asnaf] ?? ''}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono text-xs text-muted-foreground shrink-0 tabular-nums">
                                                        {asnaf.jumlah_mustahik_terbantu} KK
                                                    </span>
                                                </div>
                                                <div className="space-y-1.5">
                                                    <div className="flex justify-between text-xs font-mono text-muted-foreground tabular-nums">
                                                        <span>Porsi</span>
                                                        <span className="text-primary">{formatPercentage(porsi)}</span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-card">
                                                        <div
                                                            className="h-full bg-primary transition-[width] duration-300"
                                                            style={{ width: `${Math.min(100, porsi)}%` }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                                                    <span className="font-mono font-medium tabular-nums text-primary">
                                                        {formatRupiah(asnaf.total_nominal_disalurkan)}
                                                    </span>
                                                    <span className="font-mono tabular-nums text-foreground">
                                                        {formatBerasKg(asnaf.total_beras_disalurkan_kg)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </TabsContent>

                            {/* TAB 3: Riwayat Penyaluran */}
                            <TabsContent value="penyaluran" className="space-y-4 pt-6">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative w-full max-w-md">
                                        <Search
                                            className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <Input
                                            type="search"
                                            aria-label="Cari riwayat penyaluran"
                                            placeholder="Cari nomor dokumen, program, atau golongan"
                                            value={cariPenyaluran}
                                            onChange={(e) => setCariPenyaluran(e.target.value)}
                                            className="rounded-lg border-border bg-background pl-9 text-foreground placeholder:text-muted-foreground focus-visible:border-primary"
                                        />
                                    </div>
                                    <span className="font-mono text-xs text-muted-foreground">
                                        Tahun {tahunMasehiLabel} M
                                    </span>
                                </div>

                                {filteredPenyaluran.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                                        Belum ada riwayat penyaluran yang cocok dengan pencarian.
                                    </div>
                                ) : (
                                    <>
                                        {/* Kartu Mobile (< 768px) */}
                                        <div className="grid gap-3 md:hidden max-h-[28rem] overflow-y-auto pr-0.5">
                                            {filteredPenyaluran.map((row, idx) => (
                                                <div
                                                    key={`${row.no_bkk}-${idx}`}
                                                    className="rounded-lg border border-border bg-background p-4 space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="font-mono text-xs font-medium text-primary">
                                                            {row.no_bkk}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground shrink-0">
                                                            {formatTanggalIndonesia(row.tanggal_penyaluran)}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-foreground">
                                                            {row.nama_program}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {row.sumber_dana ?? row.nama_dana ?? '-'} · {row.golongan_asnaf ?? row.nama_asnaf ?? '-'}
                                                        </p>
                                                    </div>
                                                    <div className="text-xs">
                                                        <p className="font-medium text-foreground">
                                                            {row.nama_mustahik_masked}
                                                        </p>
                                                        <p className="font-mono text-[11px] text-muted-foreground">
                                                            {row.nik_mustahik_masked} · {row.alamat_rt_rw || '-'}
                                                        </p>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Uang</p>
                                                            <p className="font-mono font-medium tabular-nums text-primary mt-0.5">
                                                                {formatRupiah(row.nominal_diterima)}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-muted-foreground">Beras</p>
                                                            <p className="font-mono tabular-nums text-foreground mt-0.5">
                                                                {formatBerasKg(row.beras_diterima_kg)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Tabel Desktop (>= 768px) */}
                                        <div className="hidden md:block max-h-96 overflow-y-auto overflow-x-auto rounded-lg border border-border">
                                            <Table>
                                                <TableHeader className="sticky top-0 z-10 bg-background">
                                                    <TableRow className="border-border hover:bg-transparent">
                                                        <TableHead className="text-muted-foreground">Dokumen dan tanggal</TableHead>
                                                        <TableHead className="text-muted-foreground">Program dan dana</TableHead>
                                                        <TableHead className="text-muted-foreground">Penerima</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Uang</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Beras</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {filteredPenyaluran.map((row, idx) => (
                                                        <TableRow key={`${row.no_bkk}-${idx}`} className="border-border hover:bg-muted/50">
                                                            <TableCell>
                                                                <p className="font-mono text-xs text-primary">
                                                                    {row.no_bkk}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatTanggalIndonesia(row.tanggal_penyaluran)}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell>
                                                                <p className="text-xs font-medium text-foreground">
                                                                    {row.nama_program}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {row.sumber_dana ?? row.nama_dana ?? '-'} · {row.golongan_asnaf ?? row.nama_asnaf ?? '-'}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell>
                                                                <p className="text-xs font-medium text-foreground">
                                                                    {row.nama_mustahik_masked}
                                                                </p>
                                                                <p className="font-mono text-xs text-muted-foreground">
                                                                    {row.nik_mustahik_masked} · {row.alamat_rt_rw || '-'}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs tabular-nums text-primary">
                                                                {formatRupiah(row.nominal_diterima)}
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                                                                {formatBerasKg(row.beras_diterima_kg)}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </>
                                )}
                            </TabsContent>

                            {/* TAB 4: Rekap Kontribusi Muzaki (Anonim) */}
                            <TabsContent value="muzaki" className="space-y-4 pt-6">
                                <p className="text-xs text-muted-foreground">
                                    Nama muzaki disamarkan menjadi Hamba Allah untuk menjaga privasi dan keikhlasan ibadah.
                                </p>
                                {rekapMuzaki.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                                        Belum ada rekap penghimpunan muzaki pada periode berjalan.
                                    </div>
                                ) : (
                                    <>
                                        {/* Kartu Mobile (< 768px) */}
                                        <div className="grid gap-3 md:hidden max-h-[28rem] overflow-y-auto pr-0.5">
                                            {rekapMuzaki.map((m, idx) => (
                                                <div
                                                    key={idx}
                                                    className="rounded-lg border border-border bg-background p-4 space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <p className="text-sm font-medium text-foreground">
                                                                {m.nama_muzaki_masked ?? 'Hamba Allah'}
                                                            </p>
                                                            <p className="font-mono text-xs text-muted-foreground">
                                                                {m.kode_anonim ?? `Muzaki #${String(idx + 1).padStart(3, '0')}`}
                                                            </p>
                                                        </div>
                                                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                                                            {m.tahun_hijriah} ({m.tahun_masehi})
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Total uang</p>
                                                            <p className="font-mono font-medium tabular-nums text-primary mt-0.5">
                                                                {formatRupiah(Number(m.total_donasi_uang ?? m.total_nominal ?? 0))}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-muted-foreground">Total beras</p>
                                                            <p className="font-mono tabular-nums text-foreground mt-0.5">
                                                                {formatBerasKg(Number(m.total_donasi_beras_kg ?? m.total_beras_kg ?? 0))}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Tabel Desktop (>= 768px) */}
                                        <div className="hidden md:block max-h-96 overflow-y-auto overflow-x-auto rounded-lg border border-border">
                                            <Table>
                                                <TableHeader className="sticky top-0 z-10 bg-background">
                                                    <TableRow className="border-border hover:bg-transparent">
                                                        <TableHead className="text-muted-foreground">Periode</TableHead>
                                                        <TableHead className="text-muted-foreground">Muzaki (Anonim)</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Total uang</TableHead>
                                                        <TableHead className="text-right text-muted-foreground">Total beras</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {rekapMuzaki.map((m, idx) => (
                                                        <TableRow key={idx} className="border-border hover:bg-muted/50">
                                                            <TableCell className="font-mono text-xs text-muted-foreground">
                                                                {m.tahun_hijriah} ({m.tahun_masehi})
                                                            </TableCell>
                                                            <TableCell>
                                                                <p className="text-xs font-medium text-foreground">
                                                                    {m.nama_muzaki_masked ?? 'Hamba Allah'}
                                                                </p>
                                                                <p className="font-mono text-xs text-muted-foreground">
                                                                    {m.kode_anonim ?? `Muzaki #${String(idx + 1).padStart(3, '0')}`}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs tabular-nums text-primary">
                                                                {formatRupiah(Number(m.total_donasi_uang ?? m.total_nominal ?? 0))}
                                                            </TableCell>
                                                            <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                                                                {formatBerasKg(Number(m.total_donasi_beras_kg ?? m.total_beras_kg ?? 0))}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </>
                                )}
                            </TabsContent>
                        </Tabs>
                    </div>
                </LazySection>

                {/* Layanan Jamaah: Komposisi Asimetris 2 Kolom (Alur + Informasi Loket) */}
                <LazySection id="layanan" className="scroll-mt-28">
                    <div className="rounded-2xl bg-secondary/70 border border-border p-6 sm:p-10 text-foreground">
                        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                            <div className="lg:col-span-7 space-y-8">
                                <div className="space-y-3 max-w-xl">
                                    <p className="text-sm font-medium text-primary">
                                        Cara menunaikan zakat
                                    </p>
                                    <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] text-foreground">
                                        Layanan langsung di loket Masjid Istiqamah
                                    </h2>
                                    <p className="text-base leading-[1.65] text-muted-foreground">
                                        Penunaian didampingi langsung oleh amil di meja loket agar niat, data keluarga, dan kwitansi tercatat jelas.
                                    </p>
                                </div>

                                <ol className="divide-y divide-border border-t border-border">
                                    <li className="py-5 flex items-start gap-4">
                                        <span className="font-mono text-sm text-primary pt-0.5 tabular-nums">01</span>
                                        <div className="space-y-1">
                                            <h3 className="font-serif text-lg font-medium text-foreground">
                                                Datang ke loket atau konsultasi nisab
                                            </h3>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                Temui amil di teras utama Masjid Istiqamah Rumbai untuk konfirmasi jumlah jiwa fitrah atau hitungan zakat mal.
                                            </p>
                                        </div>
                                    </li>
                                    <li className="py-5 flex items-start gap-4">
                                        <span className="font-mono text-sm text-primary pt-0.5 tabular-nums">02</span>
                                        <div className="space-y-1">
                                            <h3 className="font-serif text-lg font-medium text-foreground">
                                                Penyerahan dan ijab kabul bersama amil
                                            </h3>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                Pembayaran dapat dilakukan dengan uang tunai, beras, transfer, atau pindai QRIS langsung di meja amil, lalu dilanjutkan doa bersama.
                                            </p>
                                        </div>
                                    </li>
                                    <li className="pt-5 flex items-start gap-4">
                                        <span className="font-mono text-sm text-primary pt-0.5 tabular-nums">03</span>
                                        <div className="space-y-1">
                                            <h3 className="font-serif text-lg font-medium text-foreground">
                                                Terima kwitansi cetak atau WhatsApp
                                            </h3>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                Anda menerima kwitansi resmi beserta tautan PDF melalui WhatsApp dan setoran langsung masuk ke laporan publik ini.
                                            </p>
                                        </div>
                                    </li>
                                </ol>
                            </div>

                            <div className="lg:col-span-5 rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
                                <div className="space-y-1.5">
                                    <h3 className="font-serif text-xl font-medium text-foreground">
                                        Informasi loket masjid
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        Melayani zakat fitrah, zakat profesi, dan zakat perniagaan.
                                    </p>
                                </div>

                                <div className="space-y-4 text-sm text-muted-foreground border-t border-border pt-5">
                                    <div className="flex items-start gap-3">
                                        <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <span>Kompleks Masjid Istiqamah, Kec. Rumbai, Kota Pekanbaru, Riau 28265</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Clock className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <span>Setiap hari, 08.00 - 21.00 WIB</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Phone className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                        <span className="font-mono text-xs text-foreground">+62 812-7500-0001</span>
                                    </div>
                                </div>

                                <div className="border-t border-border pt-5">
                                    <Button asChild variant="outline" className="w-full justify-between">
                                        <Link href="/dasar-hukum">
                                            <span>Pelajari dasar hukum syariat</span>
                                            <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </LazySection>

                {/* Lightbox Modal Dialog */}
                <Dialog open={Boolean(activeFotoModal)} onOpenChange={(open) => !open && setActiveFotoModal(null)}>
                    <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 bg-card border-border rounded-xl">
                        {activeFotoModal && (
                            <div className="space-y-5">
                                <div className="space-y-1.5 border-b border-border pb-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <Badge variant="secondary" className="text-xs">
                                            {KATEGORI_LABEL_MAP[activeFotoModal.kategori] ?? activeFotoModal.kategori}
                                        </Badge>
                                        <span className="text-xs font-mono text-muted-foreground tabular-nums">
                                            {activeFotoIndex + 1} / {filteredGaleri.length}
                                        </span>
                                    </div>
                                    <DialogTitle className="font-serif text-xl sm:text-2xl font-medium text-foreground leading-snug">
                                        {activeFotoModal.judul}
                                    </DialogTitle>
                                    <DialogDescription className="text-xs text-muted-foreground">
                                        Dokumentasi kegiatan LAZ Masjid Istiqamah Rumbai
                                    </DialogDescription>
                                </div>

                                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black/90 flex items-center justify-center border border-border">
                                    <img
                                        src={activeFotoModal.gambar_url}
                                        alt={activeFotoModal.judul}
                                        className="max-h-full max-w-full object-contain"
                                    />

                                    {filteredGaleri.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={prevFoto}
                                            aria-label="Lihat foto sebelumnya"
                                            className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg bg-black/65 text-white hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                                        >
                                            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                        </button>
                                    )}

                                    {filteredGaleri.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={nextFoto}
                                            aria-label="Lihat foto berikutnya"
                                            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg bg-black/65 text-white hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                                        >
                                            <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg border border-border bg-background text-xs">
                                    <div className="space-y-0.5">
                                        <p className="text-muted-foreground">Tanggal</p>
                                        <p className="font-medium text-foreground">
                                            {formatTanggalIndonesia(activeFotoModal.tanggal_kegiatan)}
                                        </p>
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-muted-foreground">Lokasi</p>
                                        <p className="font-medium text-foreground">
                                            {activeFotoModal.lokasi ?? 'Masjid Istiqamah, Rumbai'}
                                        </p>
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-muted-foreground">Penerima</p>
                                        <p className="font-medium text-foreground font-mono tabular-nums">
                                            {Number(activeFotoModal.jumlah_penerima) > 0
                                                ? `${activeFotoModal.jumlah_penerima} jiwa`
                                                : 'Tercatat pada laporan'}
                                        </p>
                                    </div>
                                </div>

                                {activeFotoModal.deskripsi && (
                                    <div className="space-y-1.5">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Catatan kegiatan
                                        </p>
                                        <p className="text-sm leading-relaxed text-foreground/90">
                                            {activeFotoModal.deskripsi}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </main>

            {/* Footer */}
            <footer id="kontak" className="scroll-mt-28 border-t border-border bg-secondary/60">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
                    <div className="grid gap-10 md:grid-cols-12">
                        <div className="md:col-span-5 space-y-4">
                            <div className="flex items-center gap-3">
                                <img
                                    src="/icons/icon-192x192.png"
                                    alt="Logo Yayasan Istiqamah Rumbai Pesisir"
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    className="h-9 w-9 object-contain rounded-lg border border-border bg-card p-0.5"
                                />
                                <div>
                                    <p className="font-serif text-lg font-medium text-foreground">
                                        LAZ Masjid Istiqamah, Rumbai
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Unit Pengumpul Zakat Masjid
                                    </p>
                                </div>
                            </div>
                            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                                Pengelolaan Zakat Fitrah, Zakat Profesi, dan Zakat Perniagaan jamaah sesuai tuntunan syariat dan UU No. 23 Tahun 2011.
                            </p>
                        </div>

                        <div className="md:col-span-4 space-y-3 text-sm">
                            <p className="font-medium text-foreground">
                                Sekretariat dan loket
                            </p>
                            <div className="space-y-2.5 text-xs text-muted-foreground">
                                <p className="flex items-start gap-2.5">
                                    <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                    <span>Kompleks Masjid Istiqamah, Kec. Rumbai, Kota Pekanbaru, Riau 28265</span>
                                </p>
                                <p className="flex items-center gap-2.5">
                                    <Phone className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                    <span>+62 812-7500-0001 (WhatsApp Sekretariat)</span>
                                </p>
                                <p className="flex items-center gap-2.5">
                                    <Mail className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                    <span>laz.istiqamah.rumbai@masjid.id</span>
                                </p>
                                <p className="flex items-center gap-2.5">
                                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                                    <span>Setiap hari, 08.00 - 21.00 WIB</span>
                                </p>
                            </div>
                        </div>

                        <div className="md:col-span-3 space-y-3 text-sm">
                            <p className="font-medium text-foreground">
                                Navigasi
                            </p>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                {NAV_ITEMS.map((item) => (
                                    <li key={item.id}>
                                        <a
                                            href={`#${item.id}`}
                                            onClick={(e) => scrollToSection(e, item.id)}
                                            className="hover:text-foreground transition-colors"
                                        >
                                            {item.label}
                                        </a>
                                    </li>
                                ))}
                                <li>
                                    <Link href="/dasar-hukum" className="hover:text-foreground transition-colors">
                                        Dasar hukum syariat
                                    </Link>
                                </li>
                                <li>
                                    <Link href={isAuthenticated ? '/dashboard' : '/login'} className="hover:text-foreground transition-colors">
                                        {isAuthenticated ? 'Beranda panitia' : 'Masuk panitia'}
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-12 border-t border-border pt-6 text-xs text-muted-foreground">
                        <p>© {tahunMasehiLabel} LAZ Masjid Istiqamah, Rumbai</p>
                    </div>
                </div>
            </footer>

            {/* Tombol Kembali ke Atas */}
            {showBackToTop && (
                <button
                    type="button"
                    aria-label="Kembali ke atas halaman"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 sm:bottom-6 sm:right-6 z-40 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-xs transition-colors hover:bg-secondary active:scale-95"
                >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
            )}
        </div>
    );
}
