import * as React from 'react';
import { Head } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { BarChart3, FileDown, FolderTree, Medal, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { RdbmsAlert } from '@/components/zis/RdbmsAlert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatBerasKg, formatPercentage, formatRupiah } from '@/lib/format';
import type { KategoriUtamaDana, PeriodeRamadhan } from '@/types';

interface HierarkiDanaRow {
    id: number;
    kode_dana: string;
    nama_dana: string;
    kategori_utama: KategoriUtamaDana;
    induk_utama: string;
    jalur_hierarki: string;
    level_kedalaman: number;
    total_penghimpunan_uang: number | string;
    total_penghimpunan_beras_kg: number | string;
    total_penyaluran_uang: number | string;
    total_penyaluran_beras_kg: number | string;
    saldo_tersedia: number | string;
    saldo_beras_kg: number | string;
}

interface PertumbuhanYoyRow {
    tahun: number;
    bulan: number;
    jumlah_transaksi: number;
    total_nominal_bulan: number | string;
    total_beras_bulan_kg: number | string;
    nominal_tahun_lalu: number | string | null;
    pertumbuhan_yoy_persen: number | string | null;
}

interface DistribusiAsnafRow {
    kode_asnaf: string;
    nama_asnaf: string;
    jumlah_mustahik: number;
    total_nominal: number | string;
    total_beras_kg: number | string;
    grand_total_nominal: number | string;
    porsi_nominal_persen: number | string;
}

interface PeringkatMuzakiRow {
    peringkat: number;
    muzaki_id: number;
    nik_masked: string;
    nama_lengkap: string;
    jenis_muzaki: string;
    frekuensi_setoran: number;
    total_donasi_uang: number | string;
    total_donasi_beras_kg: number | string;
    running_total_uang: number | string;
}

interface PeriodeOption {
    id: number;
    tahun_hijriah: string;
    tahun_masehi: number;
    status_aktif: number | boolean;
}

interface LaporanIndexProps {
    hierarkiDana: HierarkiDanaRow[];
    pertumbuhanYoy: PertumbuhanYoyRow[];
    distribusiAsnaf: DistribusiAsnafRow[];
    peringkatMuzaki: PeringkatMuzakiRow[];
    periodeAktif: PeriodeRamadhan | null;
    daftarPeriode?: PeriodeOption[];
    daftarTahun?: number[];
    rdbmsError?: string | null;
}

const NAMA_BULAN = [
    '',
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

const WARNA_ASNAF = [
    '#059669',
    '#0d9488',
    '#d97706',
    '#2563eb',
    '#7c3aed',
    '#e11d48',
    '#475569',
    '#16a34a',
];

const formatShortRupiah = (val: number): string => {
    if (val >= 1_000_000_000) {
        return `Rp ${(val / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
    }
    if (val >= 1_000_000) {
        return `Rp ${(val / 1_000_000).toFixed(0)} Jt`;
    }
    if (val >= 1_000) {
        return `Rp ${(val / 1_000).toFixed(0)} Rb`;
    }
    return `Rp ${val}`;
};

export default function LaporanIndex({
    hierarkiDana = [],
    pertumbuhanYoy = [],
    distribusiAsnaf = [],
    peringkatMuzaki = [],
    periodeAktif,
    daftarPeriode = [],
    daftarTahun = [],
    rdbmsError,
}: LaporanIndexProps) {
    const [selectedPeriodeId, setSelectedPeriodeId] = React.useState<string>(() =>
        periodeAktif?.id ? String(periodeAktif.id) : daftarPeriode[0]?.id ? String(daftarPeriode[0].id) : ''
    );
    const [selectedTahun, setSelectedTahun] = React.useState<string>(() =>
        periodeAktif?.tahun_masehi
            ? String(periodeAktif.tahun_masehi)
            : daftarTahun[0]
              ? String(daftarTahun[0])
              : String(new Date().getFullYear())
    );
    const yoyChartData = React.useMemo(() => {
        return [...pertumbuhanYoy]
            .reverse()
            .map((row) => ({
                periode: `${NAMA_BULAN[row.bulan] ?? row.bulan} ${row.tahun}`,
                tahunBerjalan: Number(row.total_nominal_bulan) || 0,
                tahunLalu: Number(row.nominal_tahun_lalu) || 0,
            }));
    }, [pertumbuhanYoy]);

    const asnafChartData = React.useMemo(() => {
        return distribusiAsnaf.map((row) => ({
            name: `${row.kode_asnaf} (${row.nama_asnaf})`,
            kode: row.kode_asnaf,
            nama: row.nama_asnaf,
            kodeNama: `${row.kode_asnaf} · ${row.nama_asnaf}`,
            nominal: Number(row.total_nominal) || 0,
            porsi: Number(row.porsi_nominal_persen) || 0,
        }));
    }, [distribusiAsnaf]);

    return (
        <AuthenticatedLayout
            title="Laporan Analitik Keuangan & Distribusi ZIS"
            subtitle="Analisis berjenjang kantong dana, pertumbuhan tahunan (YoY), proporsi 8 golongan asnaf, dan peringkat kontribusi muzaki"
        >
            <Head title="Laporan Analitik ZIS" />

            <div className="space-y-6">
                <RdbmsAlert message={rdbmsError} />

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <FileDown className="h-5 w-5 text-primary" aria-hidden="true" />
                            <CardTitle className="text-lg">
                                Cetak Laporan Resmi PDF (Periode Ramadhan &amp; Tahunan)
                            </CardTitle>
                        </div>
                        <CardDescription>
                            Unduh laporan PDF resmi yang memuat dana terhimpun, jumlah muzaki, penerima manfaat (mustahik), dana disalurkan, hak amil (ASN-03), dan analisis penerimaan mustahik.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="flex flex-col justify-between gap-3 rounded-lg border bg-muted/30 p-4">
                                <div className="space-y-1">
                                    <h3 className="text-sm font-bold text-foreground">
                                        1. Laporan Periode Ramadhan (PDF)
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Rekapitulasi khusus satu periode Ramadhan (Zakat Fitrah &amp; ZIS periode berjalan).
                                    </p>
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <Select
                                        value={selectedPeriodeId}
                                        onValueChange={setSelectedPeriodeId}
                                    >
                                        <SelectTrigger className="sm:flex-1" aria-label="Pilih Periode Ramadhan">
                                            <SelectValue placeholder="Pilih Periode Ramadhan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {daftarPeriode.map((p) => (
                                                <SelectItem key={p.id} value={String(p.id)}>
                                                    {p.tahun_hijriah} ({p.tahun_masehi} M)
                                                    {Number(p.status_aktif) === 1 || p.status_aktif === true
                                                        ? ' - Aktif'
                                                        : ''}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button asChild size="sm" className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto shrink-0">
                                        <a
                                            href={`/laporan/pdf/periode-ramadhan${selectedPeriodeId ? `?periode_id=${selectedPeriodeId}` : ''}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <FileDown className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                            Unduh PDF Ramadhan
                                        </a>
                                    </Button>
                                </div>
                            </div>

                            <div className="flex flex-col justify-between gap-3 rounded-lg border bg-muted/30 p-4">
                                <div className="space-y-1">
                                    <h3 className="text-sm font-bold text-foreground">
                                        2. Laporan Tahunan Zakat Fitrah &amp; Mal (PDF)
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Laporan lengkap 1 tahun takwim mencakup Zakat Fitrah, Zakat Mal, dana amil, dan frekuensi penerima manfaat.
                                    </p>
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <Select value={selectedTahun} onValueChange={setSelectedTahun}>
                                        <SelectTrigger className="sm:flex-1" aria-label="Pilih Tahun Takwim">
                                            <SelectValue placeholder="Pilih Tahun" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {(daftarTahun.length > 0
                                                ? daftarTahun
                                                : [new Date().getFullYear()]
                                            ).map((th) => (
                                                <SelectItem key={th} value={String(th)}>
                                                    Tahun {th} M
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button asChild size="sm" variant="outline" className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto shrink-0">
                                        <a
                                            href={`/laporan/pdf/tahunan${selectedTahun ? `?tahun=${selectedTahun}` : ''}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <FileDown className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                            Unduh PDF Tahunan
                                        </a>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
                            <CardTitle className="text-lg">
                                Pusat Analitik Keuangan Syariat & Kontribusi ZIS
                            </CardTitle>
                        </div>
                        <CardDescription>
                            Ringkasan eksekutif untuk memantau kinerja penghimpunan, realisasi penyaluran per asnaf, serta sisa saldo dana umat.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <Tabs defaultValue="hierarki">
                            <TabsList className="flex flex-wrap h-auto gap-1.5">
                                <TabsTrigger value="hierarki" className="min-h-[40px] sm:min-h-[36px]">
                                    1. Hierarki Kantong Dana
                                </TabsTrigger>
                                <TabsTrigger value="yoy" className="min-h-[40px] sm:min-h-[36px]">
                                    2. Pertumbuhan Tahunan (YoY)
                                </TabsTrigger>
                                <TabsTrigger value="asnaf" className="min-h-[40px] sm:min-h-[36px]">
                                    3. Proporsi 8 Asnaf
                                </TabsTrigger>
                                <TabsTrigger value="muzaki" className="min-h-[40px] sm:min-h-[36px]">
                                    4. Peringkat Donatur (Muzaki)
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="hierarki" className="space-y-4 pt-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <FolderTree className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                                        <h2 className="text-sm font-bold">
                                            Penghimpunan, Penyaluran, dan Sisa Saldo Berjenjang
                                        </h2>
                                    </div>
                                    <Badge variant="outline">3 Level Dana</Badge>
                                </div>

                                {hierarkiDana.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
                                        Belum ada data hierarki kantong dana yang tercatat.
                                    </div>
                                ) : (
                                    <>
                                        <div className="hidden md:block rounded-lg border overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Induk Utama & Jalur Hierarki</TableHead>
                                                        <TableHead>Kode</TableHead>
                                                        <TableHead className="text-right">Penghimpunan Sah</TableHead>
                                                        <TableHead className="text-right">Penyaluran Final</TableHead>
                                                        <TableHead className="text-right">Sisa Saldo Uang</TableHead>
                                                        <TableHead className="text-right">Sisa Saldo Beras</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {hierarkiDana.map((row) => (
                                                        <TableRow key={row.id}>
                                                            <TableCell>
                                                                <p className="text-xs text-muted-foreground">
                                                                    Induk: {row.induk_utama} (Level {row.level_kedalaman})
                                                                </p>
                                                                <p className="font-semibold text-sm">
                                                                    {row.jalur_hierarki}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="font-mono text-xs font-semibold">
                                                                {row.kode_dana}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums text-xs">
                                                                <p className="font-semibold">
                                                                    {formatRupiah(row.total_penghimpunan_uang)}
                                                                </p>
                                                                <p className="text-muted-foreground">
                                                                    {formatBerasKg(row.total_penghimpunan_beras_kg)}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums text-xs">
                                                                <p className="font-semibold">
                                                                    {formatRupiah(row.total_penyaluran_uang)}
                                                                </p>
                                                                <p className="text-muted-foreground">
                                                                    {formatBerasKg(row.total_penyaluran_beras_kg)}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-right font-bold tabular-nums text-primary">
                                                                {formatRupiah(row.saldo_tersedia)}
                                                            </TableCell>
                                                            <TableCell className="text-right font-bold tabular-nums">
                                                                {formatBerasKg(row.saldo_beras_kg)}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>

                                        <div className="grid gap-3 md:hidden">
                                            {hierarkiDana.map((row) => (
                                                <div
                                                    key={row.id}
                                                    className="rounded-lg border bg-card p-4 space-y-2"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-mono text-xs font-bold">
                                                            {row.kode_dana} (L{row.level_kedalaman})
                                                        </span>
                                                        <Badge variant="outline">{row.induk_utama}</Badge>
                                                    </div>
                                                    <p className="text-sm font-semibold">{row.jalur_hierarki}</p>
                                                    <div className="grid grid-cols-2 gap-2 rounded bg-muted/40 p-2 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Sisa Saldo Uang</p>
                                                            <p className="font-bold tabular-nums text-primary">
                                                                {formatRupiah(row.saldo_tersedia)}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-muted-foreground">Sisa Saldo Beras</p>
                                                            <p className="font-bold tabular-nums">
                                                                {formatBerasKg(row.saldo_beras_kg)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </TabsContent>

                            <TabsContent value="yoy" className="space-y-4 pt-4">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
                                        <h2 className="text-sm font-bold">
                                            Perbandingan Penghimpunan Bulanan Terhadap Bulan yang Sama Tahun Lalu
                                        </h2>
                                    </div>
                                    <Badge variant="outline">Analisis YoY</Badge>
                                </div>

                                {pertumbuhanYoy.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
                                        Belum ada data transaksi penghimpunan bulanan untuk analisis YoY.
                                    </div>
                                ) : (
                                    <>
                                        <div className="rounded-lg border p-4">
                                            <p className="mb-3 text-xs font-semibold text-muted-foreground">
                                                Bagaimana perbandingan nominal penghimpunan bulan berjalan terhadap bulan yang sama tahun sebelumnya?
                                            </p>
                                            <div className="h-72 w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={yoyChartData} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                                                        <XAxis dataKey="periode" tick={{ fontSize: 11, fill: 'var(--foreground)' }} stroke="var(--border)" />
                                                        <YAxis
                                                            width={76}
                                                            tick={{ fontSize: 11, fill: 'var(--foreground)' }}
                                                            stroke="var(--border)"
                                                            tickFormatter={(val: number) => formatShortRupiah(Number(val) || 0)}
                                                        />
                                                        <Tooltip
                                                            contentStyle={{
                                                                backgroundColor: 'var(--card)',
                                                                borderColor: 'var(--border)',
                                                                color: 'var(--card-foreground)',
                                                                borderRadius: '8px',
                                                                fontSize: '12px',
                                                            }}
                                                            itemStyle={{ color: 'var(--card-foreground)' }}
                                                            labelStyle={{ color: 'var(--card-foreground)', fontWeight: 600 }}
                                                            formatter={(val: unknown) => formatRupiah(Number(val) || 0)}
                                                        />
                                                        <Legend wrapperStyle={{ color: 'var(--foreground)', fontSize: '11px' }} />
                                                        <Bar
                                                            dataKey="tahunBerjalan"
                                                            name="Nominal Bulan Ini"
                                                            fill="#059669"
                                                            radius={[4, 4, 0, 0]}
                                                        />
                                                        <Bar
                                                            dataKey="tahunLalu"
                                                            name="Bulan Sama Tahun Lalu (LAG)"
                                                            fill="#64748b"
                                                            radius={[4, 4, 0, 0]}
                                                        />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        {/* Kartu Mobile YoY (< 768px) */}
                                        <div className="grid gap-3 md:hidden">
                                            {pertumbuhanYoy.map((row) => {
                                                const yoyNum =
                                                    row.pertumbuhan_yoy_persen !== null
                                                        ? Number(row.pertumbuhan_yoy_persen)
                                                        : null;
                                                return (
                                                    <div
                                                        key={`${row.tahun}-${row.bulan}`}
                                                        className="rounded-lg border bg-card p-4 space-y-2.5"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-sm font-semibold">
                                                                {NAMA_BULAN[row.bulan] ?? row.bulan} {row.tahun}
                                                            </p>
                                                            {yoyNum === null ? (
                                                                <Badge variant="secondary">Baseline</Badge>
                                                            ) : (
                                                                <Badge
                                                                    variant={yoyNum >= 0 ? 'success' : 'destructive'}
                                                                    className="tabular-nums"
                                                                >
                                                                    {yoyNum >= 0 ? '+' : ''}
                                                                    {formatPercentage(yoyNum)}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2 rounded bg-muted/40 p-2.5 text-xs">
                                                            <div>
                                                                <p className="text-muted-foreground">Nominal Bulan Ini</p>
                                                                <p className="font-bold tabular-nums text-primary mt-0.5">
                                                                    {formatRupiah(row.total_nominal_bulan)}
                                                                </p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-muted-foreground">Tahun Lalu (LAG)</p>
                                                                <p className="font-medium tabular-nums mt-0.5">
                                                                    {row.nominal_tahun_lalu !== null
                                                                        ? formatRupiah(row.nominal_tahun_lalu)
                                                                        : '-'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground tabular-nums">
                                                            Kwitansi sah: {row.jumlah_transaksi} transaksi
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Tabel Desktop YoY (>= 768px) */}
                                        <div className="hidden md:block rounded-lg border overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Periode Bulan & Tahun</TableHead>
                                                        <TableHead className="text-right">Kwitansi Sah</TableHead>
                                                        <TableHead className="text-right">Nominal Bulan Ini</TableHead>
                                                        <TableHead className="text-right">
                                                            Bulan Sama Tahun Lalu (LAG)
                                                        </TableHead>
                                                        <TableHead className="text-right">% Pertumbuhan YoY</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {pertumbuhanYoy.map((row) => {
                                                        const yoyNum =
                                                            row.pertumbuhan_yoy_persen !== null
                                                                ? Number(row.pertumbuhan_yoy_persen)
                                                                : null;

                                                        return (
                                                            <TableRow key={`${row.tahun}-${row.bulan}`}>
                                                                <TableCell className="font-semibold">
                                                                    {NAMA_BULAN[row.bulan] ?? row.bulan} {row.tahun}
                                                                </TableCell>
                                                                <TableCell className="text-right tabular-nums">
                                                                    {row.jumlah_transaksi}
                                                                </TableCell>
                                                                <TableCell className="text-right font-bold tabular-nums">
                                                                    {formatRupiah(row.total_nominal_bulan)}
                                                                </TableCell>
                                                                <TableCell className="text-right tabular-nums text-muted-foreground">
                                                                    {row.nominal_tahun_lalu !== null
                                                                        ? formatRupiah(row.nominal_tahun_lalu)
                                                                        : '-'}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {yoyNum === null ? (
                                                                        <Badge variant="secondary">Baseline</Badge>
                                                                    ) : (
                                                                        <Badge
                                                                            variant={
                                                                                yoyNum >= 0 ? 'success' : 'destructive'
                                                                            }
                                                                            className="tabular-nums"
                                                                        >
                                                                            {yoyNum >= 0 ? '+' : ''}
                                                                            {formatPercentage(yoyNum)}
                                                                        </Badge>
                                                                    )}
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </>
                                )}
                            </TabsContent>

                            <TabsContent value="asnaf" className="space-y-4 pt-4">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <PieChartIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                                        <h2 className="text-sm font-bold">
                                            Proporsi Penyaluran Dana per Golongan 8 Asnaf
                                        </h2>
                                    </div>
                                    <Badge variant="outline">Distribusi 8 Asnaf</Badge>
                                </div>

                                {distribusiAsnaf.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
                                        Belum ada data distribusi 8 Asnaf.
                                    </div>
                                ) : (
                                    <>
                                        <div className="grid gap-4 lg:grid-cols-12">
                                            <div className="lg:col-span-6 rounded-lg border p-4">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    Bagaimana porsi nominal penyaluran di antara 8 golongan Asnaf?
                                                </p>
                                                <div className="h-72 w-full">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie
                                                                data={asnafChartData}
                                                                dataKey="nominal"
                                                                nameKey="name"
                                                                cx="50%"
                                                                cy="45%"
                                                                innerRadius={45}
                                                                outerRadius={78}
                                                                paddingAngle={2}
                                                            >
                                                                {asnafChartData.map((entry, idx) => (
                                                                    <Cell
                                                                        key={entry.kode}
                                                                        fill={WARNA_ASNAF[idx % WARNA_ASNAF.length]}
                                                                    />
                                                                ))}
                                                            </Pie>
                                                            <Tooltip
                                                                contentStyle={{
                                                                    backgroundColor: 'var(--card)',
                                                                    borderColor: 'var(--border)',
                                                                    color: 'var(--card-foreground)',
                                                                    borderRadius: '8px',
                                                                    fontSize: '12px',
                                                                }}
                                                                itemStyle={{ color: 'var(--card-foreground)' }}
                                                                labelStyle={{ color: 'var(--card-foreground)', fontWeight: 600 }}
                                                                formatter={(val: unknown) =>
                                                                    formatRupiah(Number(val) || 0)
                                                                }
                                                            />
                                                            <Legend
                                                                wrapperStyle={{ fontSize: '11px', paddingTop: '6px', color: 'var(--foreground)' }}
                                                            />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>

                                            <div className="lg:col-span-6 rounded-lg border p-4">
                                                <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                                    Perbandingan Persentase Porsi Penyaluran per Golongan Asnaf (%)
                                                </p>
                                                <div className="h-72 w-full">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <BarChart
                                                            data={asnafChartData}
                                                            margin={{ top: 8, right: 8, left: 0, bottom: 20 }}
                                                        >
                                                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                                                            <XAxis
                                                                dataKey="kodeNama"
                                                                interval={0}
                                                                angle={-25}
                                                                textAnchor="end"
                                                                height={62}
                                                                tick={{ fontSize: 10, fill: 'var(--foreground)' }}
                                                                stroke="var(--border)"
                                                            />
                                                            <YAxis unit="%" width={44} tick={{ fontSize: 11, fill: 'var(--foreground)' }} stroke="var(--border)" />
                                                            <Tooltip
                                                                contentStyle={{
                                                                    backgroundColor: 'var(--card)',
                                                                    borderColor: 'var(--border)',
                                                                    color: 'var(--card-foreground)',
                                                                    borderRadius: '8px',
                                                                    fontSize: '12px',
                                                                }}
                                                                itemStyle={{ color: 'var(--card-foreground)' }}
                                                                labelStyle={{ color: 'var(--card-foreground)', fontWeight: 600 }}
                                                                labelFormatter={(label: unknown) => String(label)}
                                                                formatter={(val: unknown) =>
                                                                    `${Number(val) || 0}%`
                                                                }
                                                            />
                                                            <Bar
                                                                dataKey="porsi"
                                                                name="Porsi Penyaluran (%)"
                                                                fill="#059669"
                                                                radius={[4, 4, 0, 0]}
                                                            />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Kartu Mobile Asnaf (< 768px) */}
                                        <div className="grid gap-3 md:hidden">
                                            {distribusiAsnaf.map((row) => (
                                                <div
                                                    key={row.kode_asnaf}
                                                    className="rounded-lg border bg-card p-4 space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <p className="font-mono text-xs text-muted-foreground">
                                                                {row.kode_asnaf}
                                                            </p>
                                                            <p className="text-sm font-semibold">{row.nama_asnaf}</p>
                                                        </div>
                                                        <Badge variant="success" className="tabular-nums shrink-0">
                                                            {formatPercentage(row.porsi_nominal_persen)}
                                                        </Badge>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 rounded bg-muted/40 p-2.5 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Total Uang</p>
                                                            <p className="font-bold tabular-nums text-primary mt-0.5">
                                                                {formatRupiah(row.total_nominal)}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-muted-foreground">Total Beras</p>
                                                            <p className="font-medium tabular-nums mt-0.5">
                                                                {formatBerasKg(row.total_beras_kg)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground tabular-nums">
                                                        Mustahik terbantu: {row.jumlah_mustahik} jiwa
                                                    </p>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Tabel Desktop Asnaf (>= 768px) */}
                                        <div className="hidden md:block rounded-lg border overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Kode Asnaf</TableHead>
                                                        <TableHead>Golongan Mustahik</TableHead>
                                                        <TableHead className="text-right">Mustahik Terbantu</TableHead>
                                                        <TableHead className="text-right">Total Uang</TableHead>
                                                        <TableHead className="text-right">Total Beras</TableHead>
                                                        <TableHead className="text-right">Porsi (%)</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {distribusiAsnaf.map((row) => (
                                                        <TableRow key={row.kode_asnaf}>
                                                            <TableCell className="font-mono text-xs font-bold">
                                                                {row.kode_asnaf}
                                                            </TableCell>
                                                            <TableCell className="font-semibold">
                                                                {row.nama_asnaf}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums">
                                                                {row.jumlah_mustahik} jiwa
                                                            </TableCell>
                                                            <TableCell className="text-right font-semibold tabular-nums">
                                                                {formatRupiah(row.total_nominal)}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums">
                                                                {formatBerasKg(row.total_beras_kg)}
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                <Badge variant="success" className="tabular-nums">
                                                                    {formatPercentage(row.porsi_nominal_persen)}
                                                                </Badge>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </>
                                )}
                            </TabsContent>

                            <TabsContent value="muzaki" className="space-y-4 pt-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Medal className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                                        <h2 className="text-sm font-bold">
                                            Peringkat Kontribusi Muzaki{' '}
                                            {periodeAktif
                                                ? `(Periode Ramadhan ${periodeAktif.tahun_hijriah} H)`
                                                : '(Semua Periode)'}
                                        </h2>
                                    </div>
                                    <Badge variant="outline">30 Kontributor Teratas</Badge>
                                </div>

                                {peringkatMuzaki.length === 0 ? (
                                    <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
                                        Belum ada data kontribusi muzaki pada periode aktif.
                                    </div>
                                ) : (
                                    <>
                                        {/* Kartu Mobile Peringkat Muzaki (< 768px) */}
                                        <div className="grid gap-3 md:hidden">
                                            {peringkatMuzaki.map((row) => (
                                                <div
                                                    key={row.muzaki_id}
                                                    className="rounded-lg border bg-card p-4 space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold truncate">
                                                                {row.nama_lengkap}
                                                            </p>
                                                            <p className="font-mono text-xs text-muted-foreground">
                                                                NIK: {row.nik_masked} · {row.jenis_muzaki.replace('_', ' ')}
                                                            </p>
                                                        </div>
                                                        <Badge
                                                            variant={Number(row.peringkat) <= 3 ? 'success' : 'outline'}
                                                            className="tabular-nums shrink-0"
                                                        >
                                                            #{row.peringkat}
                                                        </Badge>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 rounded bg-muted/40 p-2.5 text-xs">
                                                        <div>
                                                            <p className="text-muted-foreground">Donasi Uang</p>
                                                            <p className="font-bold tabular-nums text-primary mt-0.5">
                                                                {formatRupiah(row.total_donasi_uang)}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-muted-foreground">Donasi Beras</p>
                                                            <p className="font-medium tabular-nums mt-0.5">
                                                                {formatBerasKg(row.total_donasi_beras_kg)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                                                        <span>Frekuensi: {row.frekuensi_setoran}x</span>
                                                        <span>Akumulasi: {formatRupiah(row.running_total_uang)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Tabel Desktop Peringkat Muzaki (>= 768px) */}
                                        <div className="hidden md:block rounded-lg border overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Peringkat</TableHead>
                                                        <TableHead>Nama Muzaki & NIK Tersamar</TableHead>
                                                        <TableHead>Jenis</TableHead>
                                                        <TableHead className="text-right">Frekuensi</TableHead>
                                                        <TableHead className="text-right">Total Donasi Uang</TableHead>
                                                        <TableHead className="text-right">Total Beras</TableHead>
                                                        <TableHead className="text-right">
                                                            Running Total Akumulasi
                                                        </TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {peringkatMuzaki.map((row) => (
                                                        <TableRow key={row.muzaki_id}>
                                                            <TableCell>
                                                                <Badge
                                                                    variant={
                                                                        Number(row.peringkat) <= 3
                                                                            ? 'success'
                                                                            : 'outline'
                                                                    }
                                                                    className="tabular-nums"
                                                                >
                                                                    #{row.peringkat}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                <p className="font-semibold text-sm">
                                                                    {row.nama_lengkap}
                                                                </p>
                                                                <p className="font-mono text-xs text-muted-foreground">
                                                                    NIK: {row.nik_masked}
                                                                </p>
                                                            </TableCell>
                                                            <TableCell className="text-xs">
                                                                {row.jenis_muzaki.replace('_', ' ')}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums">
                                                                {row.frekuensi_setoran}x
                                                            </TableCell>
                                                            <TableCell className="text-right font-bold tabular-nums text-primary">
                                                                {formatRupiah(row.total_donasi_uang)}
                                                            </TableCell>
                                                            <TableCell className="text-right tabular-nums">
                                                                {formatBerasKg(row.total_donasi_beras_kg)}
                                                            </TableCell>
                                                            <TableCell className="text-right font-semibold tabular-nums">
                                                                {formatRupiah(row.running_total_uang)}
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
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
