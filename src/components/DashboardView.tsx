import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Pause,
  Play,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { AlertEvent, AlertRule, OltDevice, OntUnit, PonPort, TrafficPoint } from '../types';
import {
  formatBandwidth,
  formatTimeOnly,
  formatTimestamp,
  SEVERITY_META,
} from '../utils/format';

interface DashboardViewProps {
  olts: OltDevice[];
  pons: PonPort[];
  onts: OntUnit[];
  alerts: AlertEvent[];
  alertRule: AlertRule;
  trafficSeries: TrafficPoint[];
  lastUpdatedAt: string;
  pollingPaused: boolean;
  pollIntervalSec: number;
  onTogglePause: () => void;
  onChangePollInterval: (sec: number) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onOpenOltOnts: (oltId: string) => void;
  onNavigateAlerts: () => void;
  onSelectOnt: (ontId: string) => void;
}

export function DashboardView({
  olts,
  pons,
  onts,
  alerts,
  alertRule,
  trafficSeries,
  lastUpdatedAt,
  pollingPaused,
  pollIntervalSec,
  onTogglePause,
  onChangePollInterval,
  onAcknowledgeAlert,
  onOpenOltOnts,
  onNavigateAlerts,
  onSelectOnt,
}: DashboardViewProps) {
  const stats = useMemo(() => {
    const total = onts.length;
    const online = onts.filter((o) => o.status === 'online').length;
    const warning = onts.filter((o) => o.status === 'warning').length;
    const los = onts.filter((o) => o.status === 'los').length;
    const dyingGasp = onts.filter((o) => o.status === 'dying_gasp').length;
    const offline = onts.filter((o) => o.status === 'offline').length;
    const faults = los + dyingGasp + offline;

    const signalUnits = onts.filter((o) => o.status === 'online' || o.status === 'warning');
    const avgRx =
      signalUnits.length > 0
        ? signalUnits.reduce((sum, o) => sum + o.rxDbm, 0) / signalUnits.length
        : -40;

    const totalDown = pons.reduce((sum, p) => sum + p.downstreamMbps, 0);
    const totalUp = pons.reduce((sum, p) => sum + p.upstreamMbps, 0);
    const availability = total > 0 ? ((online + warning) / total) * 100 : 0;

    return {
      total,
      online,
      warning,
      los,
      dyingGasp,
      offline,
      faults,
      avgRx,
      totalDown,
      totalUp,
      availability,
    };
  }, [onts, pons]);

  const rxDistribution = useMemo(() => {
    let optimal = 0;
    let normal = 0;
    let warn = 0;
    let crit = 0;
    let noSignal = 0;

    onts.forEach((o) => {
      if (o.status === 'los' || o.status === 'dying_gasp' || o.status === 'offline' || o.rxDbm <= -35) {
        noSignal++;
      } else if (o.rxDbm <= alertRule.rxCriticalDbm) {
        crit++;
      } else if (o.rxDbm <= alertRule.rxWarningDbm) {
        warn++;
      } else if (o.rxDbm >= -21.0) {
        optimal++;
      } else {
        normal++;
      }
    });

    return [
      { bucket: 'Optimal', range: '> -21 dBm', count: optimal, color: '#16A34A' },
      { bucket: 'Normal', range: '-21 s/d -24.5', count: normal, color: '#2563EB' },
      { bucket: 'Waspada', range: '-24.5 s/d -27', count: warn, color: '#D97706' },
      { bucket: 'Kritis', range: '< -27 dBm', count: crit, color: '#EA580C' },
      { bucket: 'LOS/Off', range: 'No Signal', count: noSignal, color: '#DC2626' },
    ];
  }, [onts, alertRule]);

  const activeAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.state === 'active')
        .sort((a, b) => {
          const rank = { critical: 0, warning: 1, info: 2 };
          return rank[a.severity] - rank[b.severity] || b.createdAt.localeCompare(a.createdAt);
        })
        .slice(0, 5),
    [alerts]
  );

  const oltSummaryRows = useMemo(() => {
    return olts.map((olt) => {
      const units = onts.filter((o) => o.oltId === olt.id);
      const active = units.filter((o) => o.status === 'online' || o.status === 'warning');
      const los = units.filter((o) => o.status === 'los').length;
      const avgRx =
        active.length > 0 ? active.reduce((s, o) => s + o.rxDbm, 0) / active.length : -40;
      return {
        olt,
        totalOnt: units.length,
        activeOnt: active.length,
        losOnt: los,
        avgRx,
      };
    });
  }, [olts, onts]);

  return (
    <div className="space-y-6">
      {/* Page Header & Live Polling Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Ringkasan Jaringan OLT & ONT
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            <span>{olts.length} OLT dipantau</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>HSGQ, C-Data, VSOL</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">
              Diperbarui {formatTimeOnly(lastUpdatedAt)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5">
            {[2, 5, 10].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangePollInterval(sec)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  pollIntervalSec === sec
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sec} dtk
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {pollingPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-[#16A34A]" />
                Lanjutkan Poll
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-slate-500" />
                Jeda Poll
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip — 5 clean single-elevation panels */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total ONT Terdaftar</p>
          <p className="mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {stats.online} online · {stats.warning} waspada
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Ketersediaan Optik</p>
          <p className="mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight text-[#16A34A] tabular-nums">
            {stats.availability.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {stats.online + stats.warning} dari {stats.total} unit aktif
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Gangguan & LOS</p>
          <p
            className={`mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight tabular-nums ${
              stats.faults > 0 ? 'text-[#DC2626]' : 'text-slate-900'
            }`}
          >
            {stats.faults}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {stats.los} LOS · {stats.dyingGasp} Dying Gasp
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Rata-rata Daya Rx</p>
          <p
            className={`mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight tabular-nums ${
              stats.avgRx <= alertRule.rxCriticalDbm
                ? 'text-[#DC2626]'
                : stats.avgRx <= alertRule.rxWarningDbm
                  ? 'text-[#D97706]'
                  : 'text-slate-900'
            }`}
          >
            {stats.avgRx.toFixed(1)}
            <span className="ml-1 text-sm font-normal text-slate-500">dBm</span>
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Batas warning {alertRule.rxWarningDbm} dBm
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500">Trafik Agregat</p>
          <p className="mt-2 font-mono text-[26px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
            {formatBandwidth(stats.totalDown + stats.totalUp)}
          </p>
          <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            ↓ {formatBandwidth(stats.totalDown)} · ↑ {formatBandwidth(stats.totalUp)}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Aggregate Traffic Trend */}
        <section className="lg:col-span-8 flex flex-col rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">
                Tren Trafik Agregat Real-Time
              </h2>
              <p className="text-xs text-slate-500">
                Total bandwidth seluruh port PON (Downstream & Upstream)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" />
                Downstream
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0EA5E9]" />
                Upstream
              </span>
            </div>
          </div>

          <div className="h-64 w-full min-h-[240px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trafficSeries} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="downFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="upFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${(v / 1000).toFixed(1)}G`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    typeof value === 'number' ? formatBandwidth(value) : String(value ?? ''),
                    name === 'downstreamMbps' ? 'Downstream' : 'Upstream',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="downstreamMbps"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="url(#downFill)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="upstreamMbps"
                  stroke="#0EA5E9"
                  strokeWidth={1.75}
                  fill="url(#upFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Optical Rx Distribution */}
        <section className="lg:col-span-4 flex flex-col rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-[15px] font-semibold text-slate-900">Distribusi Daya Optik Rx</h2>
            <p className="text-xs text-slate-500">Jumlah ONT berdasarkan rentang redaman</p>
          </div>

          <div className="h-64 w-full min-h-[240px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rxDistribution} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value, _name, props) => {
                    const range = (props?.payload as { range?: string } | undefined)?.range ?? 'Jumlah';
                    return [`${value ?? 0} ONT`, range];
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={42} isAnimationActive={false}>
                  {rxDistribution.map((entry) => (
                    <Cell key={entry.bucket} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom Operational Split: OLT Summary + Active Alerts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* OLT Summary Table */}
        <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">Kesehatan Perangkat OLT</h2>
              <p className="text-xs text-slate-500">Klik baris OLT untuk memfilter daftar ONT</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-semibold text-slate-600">
                  <th className="py-2.5 px-5">Perangkat OLT</th>
                  <th className="py-2.5 px-3">Vendor / Teknologi</th>
                  <th className="py-2.5 px-3 text-right">Suhu</th>
                  <th className="py-2.5 px-3 text-right">Latensi</th>
                  <th className="py-2.5 px-3 text-right">ONT Aktif</th>
                  <th className="py-2.5 px-5 text-right">Rata-rata Rx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-[13px]">
                {oltSummaryRows.map(({ olt, totalOnt, activeOnt, losOnt, avgRx }) => (
                  <tr
                    key={olt.id}
                    onClick={() => onOpenOltOnts(olt.id)}
                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900">{olt.name}</div>
                      <div className="text-xs font-mono text-slate-500">
                        {olt.ip} · {olt.model}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {olt.vendor} · {olt.tech}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                        olt.temperature >= alertRule.sfpTempCriticalC
                          ? 'font-semibold text-[#DC2626]'
                          : olt.temperature >= alertRule.sfpTempWarningC
                            ? 'font-semibold text-[#D97706]'
                            : 'text-slate-700'
                      }`}
                    >
                      {olt.temperature.toFixed(1)} °C
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {Math.round(olt.latencyMs)} ms
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-900 font-medium">
                        {activeOnt}/{totalOnt}
                      </span>
                      {losOnt > 0 && (
                        <span className="ml-1.5 text-xs text-[#DC2626]">({losOnt} LOS)</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {avgRx <= -39 ? '—' : `${avgRx.toFixed(2)} dBm`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Active Alerts Panel */}
        <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">Alert Aktif Terbaru</h2>
              <p className="text-xs text-slate-500">
                {activeAlerts.length > 0
                  ? `${alerts.filter((a) => a.state === 'active').length} menunggu tindak lanjut`
                  : 'Seluruh alert telah diakui'}
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateAlerts}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Semua Alert
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeAlerts.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">Tidak ada alert aktif</p>
              <p className="mt-1 text-xs text-slate-500">
                Semua perangkat beroperasi dalam ambang batas normal.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {activeAlerts.map((alert) => {
                const meta = SEVERITY_META[alert.severity];
                const SevIcon =
                  alert.severity === 'critical'
                    ? ShieldAlert
                    : alert.severity === 'warning'
                      ? AlertTriangle
                      : Info;
                return (
                  <div key={alert.id} className="px-5 py-3.5 hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <SevIcon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.textClass}`} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                            <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-600">{alert.oltName}</span>
                            {alert.metricValue && (
                              <>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono tabular-nums text-slate-700">
                                  {alert.metricValue}
                                </span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (alert.ontId) onSelectOnt(alert.ontId);
                              else onNavigateAlerts();
                            }}
                            className="mt-0.5 text-left text-[13px] font-medium text-slate-900 hover:text-[#1D4ED8] transition-colors leading-snug"
                          >
                            {alert.title}
                          </button>
                          <p className="mt-0.5 text-[11.5px] font-mono tabular-nums text-slate-500">
                            {formatTimestamp(alert.createdAt)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                        title="Akui alert ini"
                      >
                        <Check className="h-3 w-3" />
                        Akui
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
