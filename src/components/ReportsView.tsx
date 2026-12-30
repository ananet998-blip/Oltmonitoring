import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, FilePlus2, Play, Printer, Trash2 } from 'lucide-react';
import {
  OltDevice,
  ReportFrequency,
  ReportSchedule,
  ReportSnapshot,
  ReportType,
} from '../types';
import {
  exportReportCsv,
  formatBandwidth,
  formatDbm,
  formatTimestamp,
  ONT_STATUS_META,
} from '../utils/format';

interface ReportsViewProps {
  olts: OltDevice[];
  schedules: ReportSchedule[];
  reports: ReportSnapshot[];
  onGenerateReport: (params: {
    title: string;
    type: ReportType;
    scopeOltId: string;
    frequency?: ReportFrequency | 'Instan';
  }) => ReportSnapshot;
  onAddSchedule: (schedule: Omit<ReportSchedule, 'id' | 'nextRunAt'>) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onRunScheduleNow: (schedule: ReportSchedule) => void;
  onDeleteReport: (id: string) => void;
}

const REPORT_TYPE_LABEL: Record<ReportType, string> = {
  'kesehatan-optik': 'Kesehatan Optik',
  'downtime-los': 'Downtime & LOS',
  'utilisasi-pon': 'Utilisasi Port PON',
};

export function ReportsView({
  olts,
  schedules,
  reports,
  onGenerateReport,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onRunScheduleNow,
  onDeleteReport,
}: ReportsViewProps) {
  const [selectedReportId, setSelectedReportId] = useState<string>(reports[0]?.id ?? '');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<ReportType>('kesehatan-optik');
  const [newScope, setNewScope] = useState<string>('all');
  const [newFreq, setNewFreq] = useState<ReportFrequency>('Harian');

  const activeReport = reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null;

  const handleInstantGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim() || `${REPORT_TYPE_LABEL[newType]} · Snapshot`;
    const created = onGenerateReport({
      title,
      type: newType,
      scopeOltId: newScope,
      frequency: 'Instan',
    });
    setSelectedReportId(created.id);
    setNewTitle('');
  };

  const handleCreateSchedule = () => {
    const title = newTitle.trim() || `${REPORT_TYPE_LABEL[newType]} ${newFreq}`;
    onAddSchedule({
      name: title,
      type: newType,
      frequency: newFreq,
      scopeOltId: newScope,
      enabled: true,
    });
    setNewTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Laporan Otomatis
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Susun jadwal otomatis, simpan snapshot performa jaringan, lalu ekspor CSV atau cetak PDF
          </p>
        </div>
      </div>

      {/* Generator Card */}
      <form
        onSubmit={handleInstantGenerate}
        className="no-print rounded-lg border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-700">Judul Laporan</span>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Audit Redaman POP Pusat"
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-700">Jenis Laporan</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ReportType)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="kesehatan-optik">Kesehatan Optik</option>
              <option value="downtime-los">Downtime & LOS</option>
              <option value="utilisasi-pon">Utilisasi Port PON</option>
            </select>
          </label>

          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-700">Cakupan OLT</span>
            <select
              value={newScope}
              onChange={(e) => setNewScope(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="all">Semua OLT</option>
              {olts.map((olt) => (
                <option key={olt.id} value={olt.id}>
                  {olt.name} ({olt.vendor})
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-700">Jadwal</span>
            <select
              value={newFreq}
              onChange={(e) => setNewFreq(e.target.value as ReportFrequency)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="Harian">Harian</option>
              <option value="Mingguan">Mingguan</option>
              <option value="Bulanan">Bulanan</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCreateSchedule}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Simpan sebagai Jadwal ({newFreq})
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Buat Laporan Sekarang
          </button>
        </div>
      </form>

      {/* Main Split: Schedules & Archives on Left, Preview on Right */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div className="no-print lg:col-span-4 space-y-5">
          {/* Schedules */}
          <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5">
              <h2 className="text-[14px] font-semibold text-slate-900">
                Jadwal Otomatis ({schedules.length})
              </h2>
            </div>

            {schedules.length === 0 ? (
              <p className="px-4 py-6 text-xs text-slate-500 text-center">
                Belum ada jadwal otomatis tersimpan.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {schedules.map((sch) => (
                  <div key={sch.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-slate-900 leading-snug">
                          {sch.name}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-slate-500">
                          {REPORT_TYPE_LABEL[sch.type]} · {sch.frequency}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSchedule(sch.id)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                          sch.enabled
                            ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        {sch.enabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono tabular-nums">
                        Berikutnya: {formatTimestamp(sch.nextRunAt)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onRunScheduleNow(sch)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-blue-50"
                        >
                          <Play className="h-3 w-3" />
                          Jalankan
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSchedule(sch.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                          aria-label={`Hapus jadwal ${sch.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Archive */}
          <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5">
              <h2 className="text-[14px] font-semibold text-slate-900">
                Arsip Laporan ({reports.length})
              </h2>
            </div>

            {reports.length === 0 ? (
              <p className="px-4 py-6 text-xs text-slate-500 text-center">
                Belum ada snapshot laporan yang dibuat.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 max-h-80 overflow-y-auto">
                {reports.map((rpt) => {
                  const isActive = activeReport?.id === rpt.id;
                  return (
                    <div
                      key={rpt.id}
                      onClick={() => setSelectedReportId(rpt.id)}
                      className={`cursor-pointer px-4 py-3 transition-colors ${
                        isActive ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`truncate text-[13px] font-semibold ${
                              isActive ? 'text-[#1D4ED8]' : 'text-slate-900'
                            }`}
                          >
                            {rpt.title}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-slate-500 font-mono tabular-nums">
                            {formatTimestamp(rpt.generatedAt)} · {rpt.frequency}
                          </p>
                        </div>
                        {reports.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteReport(rpt.id);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                            aria-label="Hapus arsip laporan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Printable Report Preview */}
        <div className="lg:col-span-8">
          {!activeReport ? (
            <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center">
              <p className="text-sm font-semibold text-slate-800">Pilih atau buat laporan</p>
              <p className="mt-1 text-xs text-slate-500">
                Pratinjau laporan akan muncul di sini dan siap diekspor ke CSV atau PDF.
              </p>
            </div>
          ) : (
            <article className="print-container rounded-lg border border-slate-200 bg-white p-6 space-y-6">
              {/* Preview Header */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs font-semibold text-[#1D4ED8]">ASWNET OLTMONITORING</p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-900">
                    {activeReport.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {REPORT_TYPE_LABEL[activeReport.type]}
                    <span className="mx-1.5 text-slate-300">·</span>
                    {activeReport.scopeLabel}
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="font-mono tabular-nums">
                      Dibuat {formatTimestamp(activeReport.generatedAt)}
                    </span>
                  </p>
                </div>

                <div className="no-print flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => exportReportCsv(activeReport)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Ekspor CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak / PDF
                  </button>
                </div>
              </div>

              {/* Executive Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs text-slate-500">Ketersediaan</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#16A34A]">
                    {activeReport.summary.availabilityPct.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">ONT Online / Total</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {activeReport.summary.onlineOnt + activeReport.summary.warningOnt}/
                    {activeReport.summary.totalOnt}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Rata-rata Rx</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {activeReport.summary.avgRxDbm.toFixed(2)}
                    <span className="ml-1 text-xs font-normal text-slate-500">dBm</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Trafik Agregat</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {formatBandwidth(
                      activeReport.summary.totalDownMbps + activeReport.summary.totalUpMbps
                    )}
                  </p>
                </div>
              </div>

              {/* Vendor Breakdown Chart & Table */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Ringkasan per Vendor OLT
                  </h3>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={activeReport.vendorBreakdown.map((v) => ({
                          vendor: v.vendor,
                          Aktif: v.online,
                          Gangguan: v.total - v.online,
                        }))}
                        margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="vendor"
                          tick={{ fontSize: 11, fill: '#475569' }}
                          tickLine={false}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E2E8F0',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="Aktif" fill="#16A34A" radius={[3, 3, 0, 0]} maxBarSize={32} />
                        <Bar
                          dataKey="Gangguan"
                          fill="#DC2626"
                          radius={[3, 3, 0, 0]}
                          maxBarSize={32}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Statistik Redaman Vendor
                  </h3>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-2">Vendor</th>
                        <th className="py-2 px-2 text-right">Aktif/Total</th>
                        <th className="py-2 pl-2 text-right">Rata-rata Rx</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {activeReport.vendorBreakdown.map((v) => (
                        <tr key={v.vendor}>
                          <td className="py-2.5 pr-2 font-medium text-slate-900">{v.vendor}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                            {v.online}/{v.total}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-900">
                            {v.avgRx <= -39 ? '—' : `${v.avgRx.toFixed(2)} dBm`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Critical / Non-Online ONT List */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  Daftar ONT Perlu Tindak Lanjut ({activeReport.criticalRows.length})
                </h3>
                {activeReport.criticalRows.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Seluruh ONT dalam cakupan laporan ini berada dalam kondisi normal.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-md">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-semibold">
                          <th className="py-2 px-3">Pelanggan</th>
                          <th className="py-2 px-3">OLT / PON</th>
                          <th className="py-2 px-3">Status</th>
                          <th className="py-2 px-3 text-right">Rx Power</th>
                          <th className="py-2 px-3">Penyebab Terakhir</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeReport.criticalRows.map((row, idx) => (
                          <tr key={`${row.snOrMac}-${idx}`}>
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {row.customerName}
                            </td>
                            <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                              {row.oltName} · <span className="font-mono">{row.ponName}</span>
                            </td>
                            <td
                              className={`py-2 px-3 font-semibold whitespace-nowrap ${ONT_STATUS_META[row.status].textClass}`}
                            >
                              {ONT_STATUS_META[row.status].label}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                              {formatDbm(row.rxDbm, row.status)}
                            </td>
                            <td className="py-2 px-3 text-slate-600">{row.lastReason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
