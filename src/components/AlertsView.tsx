import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Info,
  Save,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { AlertEvent, AlertRule, AlertSeverity, AlertState } from '../types';
import { ALERT_STATE_LABEL, formatTimestamp, SEVERITY_META } from '../utils/format';

interface AlertsViewProps {
  alerts: AlertEvent[];
  alertRule: AlertRule;
  onAcknowledgeAlert: (alertId: string) => void;
  onResolveAlert: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onUpdateRule: (rule: AlertRule) => void;
  onTestSound: (severity: 'critical' | 'warning') => void;
  onSelectOnt: (ontId: string) => void;
}

export function AlertsView({
  alerts,
  alertRule,
  onAcknowledgeAlert,
  onResolveAlert,
  onAcknowledgeAll,
  onUpdateRule,
  onTestSound,
  onSelectOnt,
}: AlertsViewProps) {
  const [tab, setTab] = useState<'list' | 'rules'>('list');
  const [stateFilter, setStateFilter] = useState<'all' | AlertState>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AlertSeverity>('all');
  const [draftRule, setDraftRule] = useState<AlertRule>(alertRule);

  const filteredAlerts = useMemo(() => {
    return alerts
      .filter((a) => {
        if (stateFilter !== 'all' && a.state !== stateFilter) return false;
        if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [alerts, stateFilter, severityFilter]);

  const counts = useMemo(
    () => ({
      active: alerts.filter((a) => a.state === 'active').length,
      critical: alerts.filter((a) => a.state === 'active' && a.severity === 'critical').length,
      acknowledged: alerts.filter((a) => a.state === 'acknowledged').length,
      resolved: alerts.filter((a) => a.state === 'resolved').length,
    }),
    [alerts]
  );

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateRule(draftRule);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Alert & Alarm Real-Time
          </h1>
          <p className="mt-1 text-[13px] text-slate-500 tabular-nums">
            {counts.active} aktif ({counts.critical} kritis) · {counts.acknowledged} diakui ·{' '}
            {counts.resolved} selesai
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTestSound('critical')}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-red-100 transition-colors whitespace-nowrap"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Uji Alarm Kritis
          </button>
          <button
            type="button"
            onClick={() => onTestSound('warning')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Uji Peringatan
          </button>
          {counts.active > 0 && (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Akui Semua
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`border-b-2 pb-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
              tab === 'list'
                ? 'border-[#1D4ED8] text-[#1D4ED8]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Alert ({alerts.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftRule(alertRule);
              setTab('rules');
            }}
            className={`border-b-2 pb-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
              tab === 'rules'
                ? 'border-[#1D4ED8] text-[#1D4ED8]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Ambang Batas & Suara
          </button>
        </div>
      </div>

      {tab === 'list' ? (
        <div className="space-y-4">
          {/* Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5">
              {(
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'active', label: 'Aktif' },
                  { key: 'acknowledged', label: 'Diakui' },
                  { key: 'resolved', label: 'Selesai' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStateFilter(item.key)}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    stateFilter === item.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5">
              {(
                [
                  { key: 'all', label: 'Semua Level' },
                  { key: 'critical', label: 'Kritis' },
                  { key: 'warning', label: 'Peringatan' },
                  { key: 'info', label: 'Info' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSeverityFilter(item.key)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    severityFilter === item.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alert List */}
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {filteredAlerts.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-slate-800">Tidak ada alert pada filter ini</p>
                <p className="mt-1 text-xs text-slate-500">
                  Coba ubah status atau tingkat keparahan untuk melihat riwayat alert lain.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredAlerts.map((alert) => {
                  const meta = SEVERITY_META[alert.severity];
                  const SevIcon =
                    alert.severity === 'critical'
                      ? ShieldAlert
                      : alert.severity === 'warning'
                        ? AlertTriangle
                        : Info;

                  return (
                    <div
                      key={alert.id}
                      className={`p-4 sm:px-5 transition-colors ${
                        alert.state === 'resolved' ? 'bg-slate-50/60 opacity-80' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3 min-w-0">
                          <SevIcon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.textClass}`} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className={`font-semibold ${meta.textClass}`}>
                                {meta.label}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-medium text-slate-700">{alert.category}</span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-slate-600">{alert.oltName}</span>
                              {alert.ponName && (
                                <>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-mono text-slate-600">{alert.ponName}</span>
                                </>
                              )}
                              {alert.metricValue && (
                                <>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-mono font-medium tabular-nums text-slate-900">
                                    {alert.metricValue}
                                  </span>
                                </>
                              )}
                            </div>

                            <h3 className="mt-1 text-[14px] font-semibold text-slate-900">
                              {alert.title}
                            </h3>
                            <p className="mt-0.5 text-[12.5px] text-slate-600 leading-relaxed">
                              {alert.message}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
                              <span className="font-mono tabular-nums">
                                {formatTimestamp(alert.createdAt)}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-medium text-slate-700">
                                Status: {ALERT_STATE_LABEL[alert.state]}
                              </span>
                              {alert.acknowledgedAt && (
                                <>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span>
                                    Diakui {formatTimestamp(alert.acknowledgedAt)} oleh{' '}
                                    {alert.acknowledgedBy ?? 'Admin NOC'}
                                  </span>
                                </>
                              )}
                            </div>
                            {alert.note && (
                              <p className="mt-1.5 text-xs text-slate-600 italic">
                                Catatan: {alert.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 sm:ml-4">
                          {alert.ontId && (
                            <button
                              type="button"
                              onClick={() => onSelectOnt(alert.ontId!)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                            >
                              Detail ONT
                            </button>
                          )}
                          {alert.state === 'active' && (
                            <button
                              type="button"
                              onClick={() => onAcknowledgeAlert(alert.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Akui
                            </button>
                          )}
                          {alert.state !== 'resolved' && (
                            <button
                              type="button"
                              onClick={() => onResolveAlert(alert.id)}
                              className="rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                            >
                              Selesai
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Threshold & Sound Rules Form */
        <form
          onSubmit={handleSaveRules}
          className="rounded-lg border border-slate-200 bg-white p-6 max-w-2xl space-y-6"
        >
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              Ambang Batas Deteksi Otomatis
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Sistem mengevaluasi setiap siklus polling SNMP terhadap aturan berikut dan memicu
              notifikasi in-app serta suara alarm.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Batas Rx Peringatan (dBm)
              </span>
              <input
                type="number"
                step="0.5"
                min="-32"
                max="-15"
                value={draftRule.rxWarningDbm}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, rxWarningDbm: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] text-slate-500">Default: -24.5 dBm</span>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Batas Rx Kritis (dBm)</span>
              <input
                type="number"
                step="0.5"
                min="-35"
                max="-20"
                value={draftRule.rxCriticalDbm}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, rxCriticalDbm: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] text-slate-500">Default: -27.0 dBm</span>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Suhu SFP Peringatan (°C)
              </span>
              <input
                type="number"
                min="40"
                max="80"
                value={draftRule.sfpTempWarningC}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, sfpTempWarningC: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Suhu SFP Kritis (°C)</span>
              <input
                type="number"
                min="50"
                max="90"
                value={draftRule.sfpTempCriticalC}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, sfpTempCriticalC: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Ambang LOS Massal (ONT / PON)
              </span>
              <input
                type="number"
                min="2"
                max="32"
                value={draftRule.massLosThreshold}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, massLosThreshold: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Preferensi Suara Alarm</h3>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draftRule.soundEnabled}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, soundEnabled: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="font-semibold text-slate-900">Aktifkan suara alarm</strong>{' '}
                — bunyikan nada peringatan otomatis saat event Kritis atau Peringatan baru masuk.
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draftRule.repeatCriticalSound}
                onChange={(e) =>
                  setDraftRule((r) => ({ ...r, repeatCriticalSound: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="font-semibold text-slate-900">
                  Ulangi alarm kritis setiap 20 detik
                </strong>{' '}
                — tetap berbunyi selama masih ada alert kritis yang belum diakui.
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setDraftRule(alertRule)}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batalkan
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Aturan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
