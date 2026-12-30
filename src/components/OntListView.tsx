import React, { useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, Search } from 'lucide-react';
import { AlertRule, OltDevice, OltVendor, OntStatus, OntUnit } from '../types';
import {
  formatBandwidth,
  formatDbm,
  formatUptime,
  ONT_STATUS_META,
} from '../utils/format';

interface OntListViewProps {
  olts: OltDevice[];
  onts: OntUnit[];
  alertRule: AlertRule;
  selectedOltFilter: string;
  onChangeOltFilter: (oltId: string) => void;
  onSelectOnt: (ontId: string) => void;
}

type SortKey = 'customerName' | 'rxDbm' | 'distanceKm' | 'uptimeSec' | 'status';

export function OntListView({
  olts,
  onts,
  alertRule,
  selectedOltFilter,
  onChangeOltFilter,
  onSelectOnt,
}: OntListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [vendorFilter, setVendorFilter] = useState<'all' | OltVendor>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OntStatus>('all');
  const [sortKey, setSortKey] = useState<SortKey>('status');
  const [sortAsc, setSortAsc] = useState(true);

  const oltMap = useMemo(() => new Map(olts.map((o) => [o.id, o])), [olts]);

  const filteredOnts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const statusOrder: Record<OntStatus, number> = {
      los: 0,
      dying_gasp: 1,
      warning: 2,
      offline: 3,
      online: 4,
    };

    const list = onts.filter((ont) => {
      const olt = oltMap.get(ont.oltId);
      if (vendorFilter !== 'all' && olt?.vendor !== vendorFilter) return false;
      if (selectedOltFilter !== 'all' && ont.oltId !== selectedOltFilter) return false;
      if (statusFilter !== 'all' && ont.status !== statusFilter) return false;
      if (q) {
        const hay = `${ont.customerName} ${ont.snOrMac} ${ont.area} ${ont.ponName} ${ont.model} ${olt?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'customerName') {
        cmp = a.customerName.localeCompare(b.customerName);
      } else if (sortKey === 'rxDbm') {
        cmp = a.rxDbm - b.rxDbm;
      } else if (sortKey === 'distanceKm') {
        cmp = a.distanceKm - b.distanceKm;
      } else if (sortKey === 'uptimeSec') {
        cmp = a.uptimeSec - b.uptimeSec;
      } else {
        cmp = statusOrder[a.status] - statusOrder[b.status] || a.rxDbm - b.rxDbm;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [onts, oltMap, vendorFilter, selectedOltFilter, statusFilter, searchQuery, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setVendorFilter('all');
    onChangeOltFilter('all');
    setStatusFilter('all');
  };

  const hasFilters =
    searchQuery.trim() !== '' ||
    vendorFilter !== 'all' ||
    selectedOltFilter !== 'all' ||
    statusFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Perangkat ONT / ONU
          </h1>
          <p className="mt-1 text-[13px] text-slate-500 tabular-nums">
            Menampilkan {filteredOnts.length} dari {onts.length} unit terdaftar · Klik baris untuk
            riwayat daya optik dan kontrol simulasi
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pelanggan, SN/MAC, area, atau port PON..."
              className="w-full rounded-md border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Vendor Segmented Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5">
              {(['all', 'HSGQ', 'C-Data', 'VSOL'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVendorFilter(v)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    vendorFilter === v
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v === 'all' ? 'Semua Vendor' : v}
                </button>
              ))}
            </div>

            <select
              value={selectedOltFilter}
              onChange={(e) => onChangeOltFilter(e.target.value)}
              aria-label="Filter perangkat OLT"
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="all">Semua OLT</option>
              {olts.map((olt) => (
                <option key={olt.id} value={olt.id}>
                  {olt.name} ({olt.vendor})
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OntStatus)}
              aria-label="Filter status ONT"
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="online">Online</option>
              <option value="warning">Redaman Tinggi</option>
              <option value="los">LOS</option>
              <option value="dying_gasp">Dying Gasp</option>
              <option value="offline">Offline</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {filteredOnts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-800">Tidak ada ONT yang cocok</p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kata kunci pencarian atau reset filter untuk melihat seluruh perangkat.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11.5px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('customerName')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Pelanggan / Lokasi
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">OLT / PON</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">SN / MAC</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('rxDbm')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Rx Power
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Tx Power</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('distanceKm')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Jarak
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Trafik</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('uptimeSec')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Uptime
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-[13px]">
                {filteredOnts.map((ont) => {
                  const olt = oltMap.get(ont.oltId);
                  const meta = ONT_STATUS_META[ont.status];
                  const isLowRx =
                    ont.status === 'los' ||
                    ont.status === 'dying_gasp' ||
                    ont.rxDbm <= alertRule.rxCriticalDbm;
                  const isWarnRx = !isLowRx && ont.rxDbm <= alertRule.rxWarningDbm;

                  return (
                    <tr
                      key={ont.id}
                      onClick={() => onSelectOnt(ont.id)}
                      className={`cursor-pointer hover:bg-slate-100/70 transition-colors ${meta.rowBg}`}
                    >
                      <td className="py-2.5 px-4 min-w-[200px]">
                        <div className="font-medium text-slate-900">{ont.customerName}</div>
                        <div className="text-[11.5px] text-slate-500">
                          {ont.area} · {ont.model}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="text-slate-800">{olt?.name ?? ont.oltId}</div>
                        <div className="font-mono text-[11.5px] text-slate-500">
                          {ont.ponName} · #{ont.onuIndex}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-slate-700 whitespace-nowrap">
                        {ont.snOrMac}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${meta.textClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                          isLowRx
                            ? 'font-semibold text-[#DC2626]'
                            : isWarnRx
                              ? 'font-semibold text-[#D97706]'
                              : 'text-slate-800'
                        }`}
                      >
                        {formatDbm(ont.rxDbm, ont.status)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatDbm(ont.txDbm, ont.status)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {ont.distanceKm.toFixed(1)} km
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[12px] text-slate-700 whitespace-nowrap">
                        {ont.status === 'online' || ont.status === 'warning'
                          ? `${formatBandwidth(ont.downMbps)} / ${formatBandwidth(ont.upMbps)}`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatUptime(ont.uptimeSec)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
