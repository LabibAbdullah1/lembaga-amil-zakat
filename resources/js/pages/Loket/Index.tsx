import * as React from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Ban,
    Calculator,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    FileDown,
    HandCoins,
    MessageSquare,
    Search,
} from 'lucide-react';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { MuzakiSearchPicker } from '@/components/zis/MuzakiSearchPicker';
import { RdbmsAlert } from '@/components/zis/RdbmsAlert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatBerasKg, formatRupiah, formatTanggalIndonesia } from '@/lib/format';
import type { JenisDana, MetodeBayar, Muzaki, PeriodeRamadhan, SharedProps } from '@/types';

interface MuzakiWithJiwa extends Muzaki {
    jumlah_jiwa: number;
}

interface DanaOperasionalRow extends JenisDana {
    nama_induk?: string | null;
}

interface KwitansiRow {
    id: number;
    no_kwitansi: string;
    muzaki_id: number;
    nik_muzaki: string;
    nama_muzaki: string;
    hp_muzaki?: string | null;
    wa_url?: string | null;
    periode_id: number;
    tahun_hijriah: string;
    tahun_masehi: number;
    amil_id: number;
    nama_amil: string;
    tanggal_transaksi: string;
    metode_bayar: MetodeBayar;
    total_nominal: number | string;
    total_beras_kg: number | string;
    status_transaksi: 'Sah' | 'Dibatalkan';
    alasan_batal: string | null;
    jenis_dana_id?: number;
    kode_dana?: string;
    nama_dana?: string;
    jumlah_jiwa?: number;
}

interface LoketIndexProps {
    daftarMuzaki: MuzakiWithJiwa[];
    selectedMuzakiId?: number;
    daftarDanaOperasional: DanaOperasionalRow[];
    periodeAktif: PeriodeRamadhan | null;
    riwayatKwitansi: KwitansiRow[];
    pagination: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
    filters: {
        status: string;
        q: string;
        per_page?: number;
    };
    saranNoKwitansi: string;
    rdbmsError?: string | null;
}

const METODE_BAYAR_LIST: MetodeBayar[] = ['Tunai', 'Transfer', 'QRIS', 'Beras', 'Campuran'];

export default function LoketIndex({
    daftarMuzaki = [],
    selectedMuzakiId = 0,
    daftarDanaOperasional = [],
    periodeAktif,
    riwayatKwitansi = [],
    pagination,
    filters,
    saranNoKwitansi,
    rdbmsError,
}: LoketIndexProps) {
    const { flash } = usePage<SharedProps>().props;
    const [isOnline, setIsOnline] = React.useState<boolean>(() =>
        typeof navigator !== 'undefined' ? navigator.onLine : true
    );
    const [searchQuery, setSearchQuery] = React.useState<string>(filters?.q ?? '');
    const [statusFilter, setStatusFilter] = React.useState<string>(filters?.status ?? 'SEMUA');
    const [perPageLimit, setPerPageLimit] = React.useState<number>(
        filters?.per_page ?? pagination?.per_page ?? 15
    );
    const [voidTarget, setVoidTarget] = React.useState<KwitansiRow | null>(null);

    React.useEffect(() => {
        const onOnline = () => setIsOnline(true);
        const onOffline = () => setIsOnline(false);
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
        };
    }, []);

    const defaultMuzaki = React.useMemo(() => {
        if (selectedMuzakiId && selectedMuzakiId > 0) {
            const matched = daftarMuzaki.find((m) => Number(m.id) === Number(selectedMuzakiId));
            if (matched) return matched;
        }
        return daftarMuzaki[0] ?? null;
    }, [daftarMuzaki, selectedMuzakiId]);

    const defaultDana = daftarDanaOperasional[0] ?? null;
    const tarifFitrah = Number(periodeAktif?.nominal_fitrah_per_jiwa ?? 45000);
    const takaranBeras = Number(periodeAktif?.beras_per_jiwa_kg ?? 2.5);

    const { data, setData, post, processing, errors } = useForm<{
        no_kwitansi: string;
        muzaki_id: number;
        periode_id: number;
        metode_bayar: MetodeBayar;
        jenis_dana_id: number;
        jumlah_jiwa: string;
        nominal: string;
        berat_beras_kg: string;
        kirim_wa: boolean;
    }>({
        no_kwitansi: saranNoKwitansi,
        muzaki_id: defaultMuzaki ? Number(defaultMuzaki.id) : 0,
        periode_id: periodeAktif ? Number(periodeAktif.id) : 0,
        metode_bayar: 'Tunai',
        jenis_dana_id: defaultDana ? Number(defaultDana.id) : 0,
        jumlah_jiwa: String(defaultMuzaki ? Math.max(1, Number(defaultMuzaki.jumlah_jiwa)) : 1),
        nominal: String((defaultMuzaki ? Math.max(1, Number(defaultMuzaki.jumlah_jiwa)) : 1) * tarifFitrah),
        berat_beras_kg: '',
        kirim_wa: true,
    });

    // Pastikan jika pengguna berpindah dari halaman Detail Muzaki (/loket?muzaki_id=...),
    // Muzaki tersebut otomatis terpilih beserta jumlah jiwa dan saran nominalnya
    React.useEffect(() => {
        if (selectedMuzakiId && selectedMuzakiId > 0) {
            const matched = daftarMuzaki.find((m) => Number(m.id) === Number(selectedMuzakiId));
            if (matched) {
                const jiwa = Math.max(1, Number(matched.jumlah_jiwa));
                setData((prev) => ({
                    ...prev,
                    muzaki_id: Number(matched.id),
                    jumlah_jiwa: String(jiwa),
                    nominal:
                        prev.metode_bayar === 'Beras'
                            ? ''
                            : String(jiwa * tarifFitrah),
                    berat_beras_kg:
                        prev.metode_bayar === 'Beras'
                            ? (jiwa * takaranBeras).toFixed(2)
                            : '',
                }));
            }
        }
    }, [selectedMuzakiId, daftarMuzaki, tarifFitrah, takaranBeras]);

    const voidForm = useForm<{ alasan_batal: string }>({
        alasan_batal: '',
    });

    const selectedMuzaki = React.useMemo(
        () => daftarMuzaki.find((m) => Number(m.id) === Number(data.muzaki_id)) ?? null,
        [daftarMuzaki, data.muzaki_id]
    );

    const selectedDana = React.useMemo(
        () => daftarDanaOperasional.find((d) => d.id === data.jenis_dana_id) ?? null,
        [daftarDanaOperasional, data.jenis_dana_id]
    );

    const isFitrahDana = React.useMemo(() => {
        if (!selectedDana) return false;
        const namaLower = selectedDana.nama_dana.toLowerCase();
        const kodeLower = selectedDana.kode_dana.toLowerCase();
        return namaLower.includes('fitrah') || kodeLower.includes('ftr');
    }, [selectedDana]);

    const applySaranKalkulasi = (
        jiwaRaw: number | string,
        metode: MetodeBayar,
        fitrahMode: boolean
    ) => {
        const jiwa = Math.max(1, Number.parseInt(String(jiwaRaw), 10) || 1);
        if (!fitrahMode) return;

        if (metode === 'Beras') {
            setData((prev) => ({
                ...prev,
                jumlah_jiwa: String(jiwa),
                metode_bayar: metode,
                nominal: '',
                berat_beras_kg: (jiwa * takaranBeras).toFixed(2),
            }));
        } else if (metode === 'Campuran') {
            const separuhJiwa = Math.max(1, Math.floor(jiwa / 2));
            const sisaJiwa = Math.max(0, jiwa - separuhJiwa);
            setData((prev) => ({
                ...prev,
                jumlah_jiwa: String(jiwa),
                metode_bayar: metode,
                nominal: String(separuhJiwa * tarifFitrah),
                berat_beras_kg: sisaJiwa > 0 ? (sisaJiwa * takaranBeras).toFixed(2) : '',
            }));
        } else {
            setData((prev) => ({
                ...prev,
                jumlah_jiwa: String(jiwa),
                metode_bayar: metode,
                nominal: String(jiwa * tarifFitrah),
                berat_beras_kg: '',
            }));
        }
    };

    const handleSelectMuzaki = (idNum: number) => {
        const found = daftarMuzaki.find((m) => Number(m.id) === Number(idNum));
        const jiwa = found ? Math.max(1, Number(found.jumlah_jiwa)) : 1;

        setData('muzaki_id', idNum);
        setData('jumlah_jiwa', String(jiwa));
        applySaranKalkulasi(jiwa, data.metode_bayar, isFitrahDana);
    };

    const handleSelectMetode = (metode: MetodeBayar) => {
        setData('metode_bayar', metode);
        applySaranKalkulasi(data.jumlah_jiwa, metode, isFitrahDana);
    };

    const handleSubmitSetoran = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isOnline) return;
        post('/loket', {
            preserveScroll: true,
        });
    };

    const [isSearchingRiwayat, setIsSearchingRiwayat] = React.useState<boolean>(false);
    const isFirstLoketSearchRef = React.useRef<boolean>(true);

    const applyRiwayatFilters = React.useCallback(
        (qVal: string, statusVal: string, limitVal: number) => {
            setIsSearchingRiwayat(true);
            router.get(
                '/loket',
                {
                    q: qVal,
                    status: statusVal,
                    per_page: limitVal,
                    muzaki_id: selectedMuzakiId || undefined,
                    page: 1,
                },
                {
                    only: ['riwayatKwitansi', 'pagination', 'filters'],
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    onFinish: () => setIsSearchingRiwayat(false),
                }
            );
        },
        [selectedMuzakiId]
    );

    React.useEffect(() => {
        if (isFirstLoketSearchRef.current) {
            isFirstLoketSearchRef.current = false;
            return;
        }
        const timer = window.setTimeout(() => {
            applyRiwayatFilters(searchQuery, statusFilter, perPageLimit);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    const handlePageChange = (newPage: number) => {
        router.get(
            '/loket',
            {
                q: searchQuery,
                status: statusFilter,
                per_page: perPageLimit,
                muzaki_id: selectedMuzakiId || undefined,
                page: newPage,
            },
            { preserveState: true }
        );
    };

    const handleConfirmVoid = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!voidTarget || !isOnline) return;
        voidForm.post(`/loket/${voidTarget.id}/batalkan`, {
            preserveScroll: true,
            onSuccess: () => {
                setVoidTarget(null);
                voidForm.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Loket Penerimaan Zakat"
            subtitle="Pencatatan setoran zakat fitrah dan zakat mal beserta kwitansi resmi"
        >
            <Head title="Loket Penerimaan Zakat" />

            <div className="space-y-8">
                <RdbmsAlert message={rdbmsError} />

                {/* Banner Notifikasi & Tautan Cepat WhatsApp */}
                {flash?.notif_wa && (
                    <div className="rounded-xl border border-emerald-600/30 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 sm:p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate">
                                        Kwitansi {flash.notif_wa.no_kwitansi} tersimpan
                                    </p>
                                    <p className="text-xs text-muted-foreground break-words">
                                        {flash.notif_wa.nama_muzaki}{' '}
                                        {flash.notif_wa.hp_muzaki ? `(${flash.notif_wa.hp_muzaki})` : '(tanpa nomor HP)'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                                {flash.notif_wa.wa_url && (
                                    <Button asChild size="sm" className="min-h-[44px] sm:min-h-[36px] bg-emerald-600 hover:bg-emerald-700 text-white">
                                        <a href={flash.notif_wa.wa_url} target="_blank" rel="noopener noreferrer">
                                            <MessageSquare className="h-4 w-4" aria-hidden="true" />
                                            <span>Buka WhatsApp</span>
                                        </a>
                                    </Button>
                                )}
                                {flash.notif_wa.id && (
                                    <Button asChild variant="outline" size="sm" className="min-h-[44px] sm:min-h-[36px]">
                                        <a href={`/loket/${flash.notif_wa.id}/pdf`} target="_blank" rel="noopener noreferrer">
                                            <FileDown className="h-4 w-4" aria-hidden="true" />
                                            <span>Cetak PDF</span>
                                        </a>
                                    </Button>
                                )}
                            </div>
                        </div>
                        {flash.notif_wa.wa_status?.message && (
                            <p className="text-xs text-muted-foreground border-t border-emerald-200/50 dark:border-emerald-900/50 pt-2 break-words">
                                Status WhatsApp: <span className="text-foreground">{flash.notif_wa.wa_status.message}</span>
                            </p>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Form Entri Cepat Loket */}
                    <section className="min-w-0 lg:col-span-5">
                        <Card className="overflow-hidden">
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    Catat setoran zakat
                                </CardTitle>
                                <CardDescription>
                                    Pilih muzaki untuk mengisi otomatis jumlah jiwa dan saran nominal fitrah
                                </CardDescription>
                            </CardHeader>

                            <CardContent>
                                {!periodeAktif ? (
                                    <div className="rounded-lg border border-dashed p-6 text-center space-y-2">
                                        <p className="text-sm font-semibold text-destructive">
                                            Belum Ada Periode Ramadhan Aktif
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Hubungi Administrator untuk mengaktifkan periode Ramadhan sebelum mencatat transaksi loket.
                                        </p>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmitSetoran} className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="space-y-1.5 min-w-0">
                                                <Label htmlFor="no_kwitansi">Nomor Kwitansi (Otomatis)</Label>
                                                <Input
                                                    id="no_kwitansi"
                                                    readOnly
                                                    disabled
                                                    value={data.no_kwitansi}
                                                    className="font-mono text-xs bg-muted/60 cursor-not-allowed"
                                                />
                                                <p className="text-[11px] text-muted-foreground">
                                                    Dibuat otomatis oleh sistem dan tidak dapat diubah manual.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5 min-w-0">
                                                <Label>Periode Aktif</Label>
                                                <div className="flex h-11 items-center rounded-md border bg-muted/50 px-3 text-xs font-semibold truncate">
                                                    {periodeAktif.tahun_hijriah} H ({periodeAktif.tahun_masehi})
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-1.5 min-w-0">
                                            <MuzakiSearchPicker
                                                id="muzaki_search_loket"
                                                label="Pilih Muzaki / Kepala Keluarga"
                                                daftarMuzaki={daftarMuzaki}
                                                selectedId={data.muzaki_id}
                                                onSelect={handleSelectMuzaki}
                                                isPreselectedFromDetail={
                                                    Boolean(selectedMuzakiId) &&
                                                    Number(selectedMuzakiId) === Number(data.muzaki_id)
                                                }
                                            />
                                            {errors.muzaki_id && (
                                                <p className="text-xs text-destructive">{errors.muzaki_id}</p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5 min-w-0">
                                            <Label htmlFor="dana_loket_select">
                                                Kantong Jenis Dana (Sub-Dana Operasional / Leaf)
                                            </Label>
                                            <Select
                                                value={data.jenis_dana_id ? String(data.jenis_dana_id) : ''}
                                                onValueChange={(val) => {
                                                    const idNum = Number.parseInt(val, 10);
                                                    setData('jenis_dana_id', idNum);
                                                    const target = daftarDanaOperasional.find((d) => d.id === idNum);
                                                    const fitrah = Boolean(
                                                        target &&
                                                            (target.nama_dana.toLowerCase().includes('fitrah') ||
                                                                target.kode_dana.toLowerCase().includes('ftr'))
                                                    );
                                                    applySaranKalkulasi(data.jumlah_jiwa, data.metode_bayar, fitrah);
                                                }}
                                            >
                                                <SelectTrigger id="dana_loket_select" className="w-full min-w-0 [&>span]:truncate">
                                                    <SelectValue placeholder="Pilih kantong dana" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {daftarDanaOperasional.map((dana) => (
                                                        <SelectItem key={dana.id} value={String(dana.id)}>
                                                            [{dana.kode_dana}] {dana.nama_dana} ({dana.kategori_utama.replace('_', ' ')})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="space-y-1.5 min-w-0">
                                                <Label htmlFor="metode_bayar_select">Metode Pembayaran</Label>
                                                <Select
                                                    value={data.metode_bayar}
                                                    onValueChange={(val) => handleSelectMetode(val as MetodeBayar)}
                                                >
                                                    <SelectTrigger id="metode_bayar_select" className="w-full min-w-0">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {METODE_BAYAR_LIST.map((m) => (
                                                            <SelectItem key={m} value={m}>
                                                                {m}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-1.5 min-w-0">
                                                <Label htmlFor="jumlah_jiwa_loket">Jumlah Jiwa</Label>
                                                <div className="flex gap-2">
                                                    <Input
                                                        id="jumlah_jiwa_loket"
                                                        type="number"
                                                        inputMode="numeric"
                                                        min={1}
                                                        placeholder="1"
                                                        value={data.jumlah_jiwa}
                                                        onChange={(e) => {
                                                            const raw = e.target.value;
                                                            setData('jumlah_jiwa', raw);
                                                            const parsed = Number.parseInt(raw, 10);
                                                            if (!Number.isNaN(parsed) && parsed >= 1 && isFitrahDana) {
                                                                applySaranKalkulasi(parsed, data.metode_bayar, true);
                                                            }
                                                        }}
                                                        className="min-w-0 flex-1"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-11 w-11 shrink-0"
                                                        title="Hitung saran nominal/beras otomatis sesuai tarif periode aktif"
                                                        aria-label="Hitung saran nominal atau beras"
                                                        onClick={() =>
                                                            applySaranKalkulasi(
                                                                data.jumlah_jiwa,
                                                                data.metode_bayar,
                                                                true
                                                            )
                                                        }
                                                    >
                                                        <Calculator className="h-4 w-4" aria-hidden="true" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="space-y-1.5 min-w-0">
                                                <Label htmlFor="nominal_loket">Nominal Uang (Rp)</Label>
                                                <Input
                                                    id="nominal_loket"
                                                    type="number"
                                                    inputMode="numeric"
                                                    min="0"
                                                    placeholder="0"
                                                    value={data.nominal}
                                                    onChange={(e) => setData('nominal', e.target.value)}
                                                    className="tabular-nums font-semibold"
                                                />
                                                {errors.nominal && (
                                                    <p className="text-xs text-destructive">{errors.nominal}</p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5 min-w-0">
                                                <Label htmlFor="beras_loket">Berat Beras (Kg)</Label>
                                                <Input
                                                    id="beras_loket"
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.01"
                                                    min="0"
                                                    placeholder="0"
                                                    value={data.berat_beras_kg}
                                                    onChange={(e) => setData('berat_beras_kg', e.target.value)}
                                                    className="tabular-nums font-semibold"
                                                />
                                                {errors.berat_beras_kg && (
                                                    <p className="text-xs text-destructive">{errors.berat_beras_kg}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="rounded-lg border bg-accent/50 p-3 text-xs space-y-1.5">
                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                <span className="text-muted-foreground">Ringkasan Setoran:</span>
                                                <span className="font-semibold">
                                                    {Number.parseInt(String(data.jumlah_jiwa), 10) || 1} jiwa
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                <span className="text-muted-foreground">Total Uang & Beras:</span>
                                                <span className="font-bold tabular-nums text-accent-foreground">
                                                    {formatRupiah(data.nominal)} + {formatBerasKg(data.berat_beras_kg)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="rounded-lg border border-border/80 bg-muted/20 p-3 space-y-1.5">
                                            <label className="flex min-h-[40px] items-center gap-2.5 cursor-pointer text-xs font-medium">
                                                <input
                                                    type="checkbox"
                                                    checked={data.kirim_wa}
                                                    onChange={(e) => setData('kirim_wa', e.target.checked)}
                                                    className="h-4 w-4 shrink-0 rounded border-border text-emerald-600 focus:ring-emerald-500"
                                                />
                                                <span className="flex items-center gap-1.5 font-semibold text-foreground leading-snug">
                                                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                                    <span>Kirim Tanda Terima via WhatsApp ke Muzaki</span>
                                                </span>
                                            </label>
                                            <p className="text-[11px] text-muted-foreground pl-6 leading-relaxed">
                                                {selectedMuzaki?.no_hp
                                                    ? `Nomor HP Muzaki: ${selectedMuzaki.no_hp} (Format doa syar'i & link unduh PDF resmi).`
                                                    : 'Muzaki belum memiliki nomor HP. Masukkan nomor HP di data Muzaki untuk pengiriman via WA.'}
                                            </p>
                                        </div>

                                        <Button
                                            type="submit"
                                            className="w-full min-h-[44px]"
                                            disabled={processing || !isOnline || daftarMuzaki.length === 0}
                                        >
                                            <HandCoins className="h-4 w-4" aria-hidden="true" />
                                            <span>
                                                {!isOnline
                                                    ? 'Perangkat Offline (Transaksi Dikunci)'
                                                    : processing
                                                      ? 'Menyimpan Kwitansi...'
                                                      : 'Simpan Kwitansi Setoran'}
                                            </span>
                                        </Button>
                                    </form>
                                )}
                            </CardContent>
                        </Card>
                    </section>

                    {/* Riwayat Kwitansi Penghimpunan + Cetak PDF + Void */}
                    <section className="min-w-0 lg:col-span-7">
                        <Card className="overflow-hidden">
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    Riwayat kwitansi ({pagination?.total ?? 0})
                                </CardTitle>
                                <CardDescription>
                                    Kwitansi sah dan riwayat pembatalan beserta cetak PDF atau kirim WhatsApp
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                                    <div className="sm:col-span-2 lg:col-span-6">
                                        <Label htmlFor="cari-kwitansi" className="sr-only">
                                            Cari nomor kwitansi atau nama muzaki
                                        </Label>
                                        <div className="relative">
                                            <Search
                                                className={
                                                    isSearchingRiwayat
                                                        ? 'absolute left-3 top-3.5 h-4 w-4 text-primary'
                                                        : 'absolute left-3 top-3.5 h-4 w-4 text-muted-foreground'
                                                }
                                                aria-hidden="true"
                                            />
                                            <Input
                                                id="cari-kwitansi"
                                                type="search"
                                                placeholder="Ketik No. Kwitansi, NIK, atau Nama Muzaki..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="pl-9"
                                            />
                                        </div>
                                    </div>

                                    <div className="lg:col-span-4">
                                        <Select
                                            value={statusFilter}
                                            onValueChange={(val) => {
                                                setStatusFilter(val);
                                                router.get(
                                                    '/loket',
                                                    {
                                                        q: searchQuery,
                                                        status: val,
                                                        per_page: perPageLimit,
                                                        muzaki_id: selectedMuzakiId || undefined,
                                                        page: 1,
                                                    },
                                                    { preserveState: true, replace: true }
                                                );
                                            }}
                                        >
                                            <SelectTrigger aria-label="Filter Status Kwitansi">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="SEMUA">Semua Status</SelectItem>
                                                <SelectItem value="Sah">Sah</SelectItem>
                                                <SelectItem value="Dibatalkan">Dibatalkan (Void)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="lg:col-span-2">
                                        <Select
                                            value={String(perPageLimit)}
                                            onValueChange={(val) => {
                                                const limitNum = Number.parseInt(val, 10) || 15;
                                                setPerPageLimit(limitNum);
                                                router.get(
                                                    '/loket',
                                                    {
                                                        q: searchQuery,
                                                        status: statusFilter,
                                                        per_page: limitNum,
                                                        muzaki_id: selectedMuzakiId || undefined,
                                                        page: 1,
                                                    },
                                                    { preserveState: true, replace: true }
                                                );
                                            }}
                                        >
                                            <SelectTrigger aria-label="Batas tampilan baris kwitansi">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="10">10 baris</SelectItem>
                                                <SelectItem value="15">15 baris</SelectItem>
                                                <SelectItem value="25">25 baris</SelectItem>
                                                <SelectItem value="50">50 baris</SelectItem>
                                                <SelectItem value="100">100 baris</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {riwayatKwitansi.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-8 text-center space-y-1">
                                        <p className="text-sm font-semibold">Belum ada data kwitansi penghimpunan</p>
                                        <p className="text-xs text-muted-foreground">
                                            Kwitansi penerimaan yang baru disimpan akan langsung tampil pada daftar ini.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="hidden md:block max-h-[540px] overflow-y-auto overflow-x-auto rounded-lg border">
                                            <Table>
                                                <TableHeader className="sticky top-0 z-10 bg-card shadow-2xs">
                                                    <TableRow>
                                                        <TableHead>No. Kwitansi & Tanggal</TableHead>
                                                        <TableHead>Muzaki & Kantong Dana</TableHead>
                                                        <TableHead className="text-right">Nominal & Beras</TableHead>
                                                        <TableHead>Status</TableHead>
                                                        <TableHead className="text-right">Tindakan</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {riwayatKwitansi.map((row) => (
                                                        <TableRow key={row.id}>
                                                            <TableCell>
                                                                <p className="font-mono text-xs font-bold">
                                                                    {row.no_kwitansi}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatTanggalIndonesia(row.tanggal_transaksi)} • {row.metode_bayar}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell>
                                                                <p className="font-semibold text-sm">{row.nama_muzaki}</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {row.kode_dana ? `[${row.kode_dana}] ${row.nama_dana}` : '-'} ({row.jumlah_jiwa ?? 1} jiwa)
                                                                </p>
                                                                {row.status_transaksi === 'Dibatalkan' && row.alasan_batal && (
                                                                    <p className="mt-1 text-xs font-medium text-destructive">
                                                                        Alasan Void: {row.alasan_batal}
                                                                    </p>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums">
                                                                <p className="font-bold text-sm">
                                                                    {formatRupiah(row.total_nominal)}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatBerasKg(row.total_beras_kg)}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge
                                                                    variant={
                                                                        row.status_transaksi === 'Sah'
                                                                            ? 'success'
                                                                            : 'destructive'
                                                                    }
                                                                >
                                                                    {row.status_transaksi}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                <div className="inline-flex items-center gap-1.5">
                                                                    <Button asChild variant="outline" size="sm">
                                                                        <a
                                                                            href={`/loket/${row.id}/pdf`}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                        >
                                                                            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                                                                            <span>PDF</span>
                                                                        </a>
                                                                    </Button>
                                                                    {row.wa_url && (
                                                                        <Button
                                                                            asChild
                                                                            variant="outline"
                                                                            size="sm"
                                                                            className="text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 border-emerald-600/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                                                        >
                                                                            <a
                                                                                href={row.wa_url}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                title={`Kirim WA ke ${row.nama_muzaki} (${row.hp_muzaki ?? ''})`}
                                                                            >
                                                                                <MessageSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                                                                <span className="hidden xl:inline">WA</span>
                                                                            </a>
                                                                        </Button>
                                                                    )}
                                                                    {row.status_transaksi === 'Sah' && (
                                                                        <Button
                                                                            type="button"
                                                                            variant="destructive"
                                                                            size="sm"
                                                                            disabled={!isOnline}
                                                                            onClick={() => {
                                                                                voidForm.reset();
                                                                                setVoidTarget(row);
                                                                            }}
                                                                        >
                                                                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                                                            <span>Void</span>
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>

                                        <div className="grid gap-3 md:hidden">
                                            {riwayatKwitansi.map((row) => (
                                                <div
                                                    key={row.id}
                                                    className="rounded-lg border bg-card p-4 space-y-3 min-w-0"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-mono text-xs font-bold truncate">
                                                                {row.no_kwitansi}
                                                            </p>
                                                            <p className="text-sm font-bold truncate">{row.nama_muzaki}</p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {formatTanggalIndonesia(row.tanggal_transaksi)} • {row.metode_bayar}
                                                            </p>
                                                        </div>
                                                        <Badge
                                                            variant={
                                                                row.status_transaksi === 'Sah'
                                                                    ? 'success'
                                                                    : 'destructive'
                                                            }
                                                            className="shrink-0"
                                                        >
                                                            {row.status_transaksi}
                                                        </Badge>
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-muted/40 p-2.5 text-xs">
                                                        <span className="text-muted-foreground">{row.nama_dana ?? 'Setoran ZIS'}</span>
                                                        <span className="font-bold tabular-nums text-foreground">
                                                            {formatRupiah(row.total_nominal)} / {formatBerasKg(row.total_beras_kg)}
                                                        </span>
                                                    </div>

                                                    {row.status_transaksi === 'Dibatalkan' && row.alasan_batal && (
                                                        <p className="text-xs text-destructive font-medium break-words">
                                                            Alasan Void: {row.alasan_batal}
                                                        </p>
                                                    )}

                                                    <div className="grid grid-cols-2 gap-2 pt-1">
                                                        <Button asChild variant="outline" size="sm" className="min-h-[44px] w-full">
                                                            <a
                                                                href={`/loket/${row.id}/pdf`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            >
                                                                <FileDown className="h-4 w-4" aria-hidden="true" />
                                                                <span>Unduh PDF</span>
                                                            </a>
                                                        </Button>
                                                        {row.wa_url && (
                                                            <Button
                                                                asChild
                                                                variant="outline"
                                                                size="sm"
                                                                className="min-h-[44px] w-full text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 border-emerald-600/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                                            >
                                                                <a
                                                                    href={row.wa_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                >
                                                                    <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                                                    <span>WhatsApp</span>
                                                                </a>
                                                            </Button>
                                                        )}
                                                        {row.status_transaksi === 'Sah' && (
                                                            <Button
                                                                type="button"
                                                                variant="destructive"
                                                                size="sm"
                                                                className={`min-h-[44px] w-full ${row.wa_url ? 'col-span-2' : ''}`}
                                                                disabled={!isOnline}
                                                                onClick={() => {
                                                                    voidForm.reset();
                                                                    setVoidTarget(row);
                                                                }}
                                                            >
                                                                <Ban className="h-4 w-4" aria-hidden="true" />
                                                                <span>Batalkan (Void)</span>
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {pagination && pagination.last_page > 1 && (
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 text-xs">
                                                <span className="text-muted-foreground tabular-nums">
                                                    Halaman {pagination.current_page} dari {pagination.last_page}
                                                </span>
                                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[36px]"
                                                        disabled={pagination.current_page <= 1}
                                                        onClick={() =>
                                                            handlePageChange(pagination.current_page - 1)
                                                        }
                                                    >
                                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                                        <span>Sebelumnya</span>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[36px]"
                                                        disabled={pagination.current_page >= pagination.last_page}
                                                        onClick={() =>
                                                            handlePageChange(pagination.current_page + 1)
                                                        }
                                                    >
                                                        <span>Berikutnya</span>
                                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </section>
                </div>
            </div>

            {/* Dialog Konfirmasi Pembatalan (Void) Kwitansi via sp_batalkan_penghimpunan */}
            <Dialog open={Boolean(voidTarget)} onOpenChange={(open) => !open && setVoidTarget(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Batalkan (Void) Kwitansi {voidTarget?.no_kwitansi}
                        </DialogTitle>
                        <DialogDescription>
                            Pembatalan kwitansi akan membalikkan saldo uang atau beras pada kantong dana terkait dan menyimpan alasan pembatalan ke dalam riwayat audit.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleConfirmVoid} className="space-y-4">
                        {voidTarget && (
                            <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1">
                                <p>
                                    Muzaki: <strong>{voidTarget.nama_muzaki}</strong>
                                </p>
                                <p className="tabular-nums">
                                    Nominal Dibayar: <strong>{formatRupiah(voidTarget.total_nominal)}</strong> /{' '}
                                    <strong>{formatBerasKg(voidTarget.total_beras_kg)}</strong>
                                </p>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="alasan_batal_input">Alasan Pembatalan / Void (Wajib)</Label>
                            <Input
                                id="alasan_batal_input"
                                required
                                minLength={5}
                                placeholder="Contoh: Salah input nominal atau jenis dana oleh kasir"
                                value={voidForm.data.alasan_batal}
                                onChange={(e) => voidForm.setData('alasan_batal', e.target.value)}
                            />
                            {voidForm.errors.alasan_batal && (
                                <p className="text-xs text-destructive">{voidForm.errors.alasan_batal}</p>
                            )}
                        </div>

                        <Separator />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setVoidTarget(null)}
                            >
                                Tutup
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={voidForm.processing || !isOnline}
                            >
                                {voidForm.processing ? 'Memproses Void...' : 'Konfirmasi Void Kwitansi'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
