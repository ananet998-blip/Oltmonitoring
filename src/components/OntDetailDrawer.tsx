import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AlertCircle, CheckCircle2, RefreshCw, Unplug, X } from 'lucide-react';
import { AlertRule, OltDevice, OntUnit } from '../types';
import {
  formatBandwidth,
  formatDbm,
  formatTimeOnly,
  formatTimestamp,
  formatUptime,
  ONT_STATUS_META,
} from '../utils/format';

interface OntDetailDrawerProps {
  ont: OntUnit | null;
  olt: OltDevice | undefined;
  alertRule: AlertRule;
  onClose: () => void;
  onTriggerLos: (ontId: string) => void;
  onRestoreOnline: (ontId: string) => void;
  onSimulateReboot: (ontId: string) => void;
}

export function OntDetailDrawer({
  ont,
  olt,
  alertRule,
  onClose,
  onTriggerLos,
  onRestoreOnline,
  onSimulateReboot,
}: OntDetailDrawerProps) {
  if (!ont) return null;

  const statusMeta = ONT_STATUS_META[ont.status];
  const chartData = ont.history.map((pt) => ({
    time: pt.time,
    rxDbm: pt.rxDbm <= -35 ? null : pt.rxDbm,
    txDbm: pt.txDbm <= -35 ? null : pt.txDbm,
  }));

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/25 transition-opacity" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ont-detail-title"
        className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white border-l border-slate-200 shadow-lg"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{olt?.name ?? ont.oltId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{ont.ponName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">ONU {ont.onuIndex}</span>
            </div>
            <h2
              id="ont-detail-title"
              className="mt-1 truncate text-lg font-semibold text-slate-900"
            >
              {ont.customerName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.textClass}`}>
                <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
                {statusMeta.label}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono">{ont.snOrMac}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{ont.model}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
            aria-label="Tutup panel detail"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Quick Simulation Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {ont.status === 'online' || ont.status === 'warning' ? (
              <button
                type="button"
                onClick={() => onTriggerLos(ont.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-red-100 transition-colors whitespace-nowrap"
              >
                <Unplug className="h-3.5 w-3.5" />
                Simulasikan LOS
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRestoreOnline(ont.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-[#15803D] hover:bg-emerald-100 transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Pulihkan Online
              </button>
            )}
            <button
              type="button"
              onClick={() => onSimulateReboot(ont.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reboot ONT (Simulasi)
            </button>
          </div>

          {/* Optical Metrics Flat Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 border-y border-slate-200 py-4">
            <div>
              <p className="text-xs text-slate-500">Daya Terima (Rx)</p>
              <p
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  ont.status === 'los' || ont.rxDbm <= alertRule.rxCriticalDbm
                    ? 'text-[#DC2626]'
                    : ont.rxDbm <= alertRule.rxWarningDbm
                      ? 'text-[#D97706]'
                      : 'text-slate-900'
                }`}
              >
                {formatDbm(ont.rxDbm, ont.status)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Daya Pancar (Tx)</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {formatDbm(ont.txDbm, ont.status)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Jarak Fiber</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {ont.distanceKm.toFixed(1)} km
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Suhu Modul</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
                {ont.temperature.toFixed(1)} °C
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Tegangan</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
                {ont.voltage.toFixed(2)} V
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Uptime</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
                {formatUptime(ont.uptimeSec)}
              </p>
            </div>
          </div>

          {/* Traffic & Area Metadata */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-500">Wilayah / ODP:</span>{' '}
              <span className="font-medium text-slate-800">{ont.area}</span>
            </div>
            <div>
              <span className="text-slate-500">Trafik Saat Ini:</span>{' '}
              <span className="font-mono tabular-nums font-medium text-slate-800">
                {formatBandwidth(ont.downMbps)} / {formatBandwidth(ont.upMbps)}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Alasan Terakhir:</span>{' '}
              <span className="font-medium text-slate-800">{ont.lastReason}</span>
            </div>
            <div>
              <span className="text-slate-500">Polling Terakhir:</span>{' '}
              <span className="font-mono tabular-nums font-medium text-slate-800">
                {formatTimeOnly(ont.lastSeenAt)}
              </span>
            </div>
          </div>

          {/* Rx Optical History Chart */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Riwayat Daya Optik Rx (dBm)
              </h3>
              <span className="text-xs text-slate-500">24 pembacaan terakhir</span>
            </div>
            <div className="h-56 w-full rounded-lg border border-slate-200 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rxFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[-32, -12]}
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [
                      typeof value === 'number' ? `${value.toFixed(2)} dBm` : 'No Signal',
                      'Rx Power',
                    ]}
                  />
                  <ReferenceLine
                    y={alertRule.rxWarningDbm}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{
                      value: `Warn ${alertRule.rxWarningDbm}`,
                      position: 'insideTopRight',
                      fontSize: 10,
                      fill: '#B45309',
                    }}
                  />
                  <ReferenceLine
                    y={alertRule.rxCriticalDbm}
                    stroke="#DC2626"
                    strokeDasharray="4 4"
                    label={{
                      value: `Crit ${alertRule.rxCriticalDbm}`,
                      position: 'insideBottomRight',
                      fontSize: 10,
                      fill: '#B91C1C',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rxDbm"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    fill="url(#rxFill)"
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Event Log */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Log Event Perangkat</h3>
            {ont.events.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada catatan kejadian.</p>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {ont.events.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 py-3 text-xs">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{ev.event}</span>
                        <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatTimestamp(ev.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{ev.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
