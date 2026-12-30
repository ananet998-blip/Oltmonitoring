/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { OntListView } from './components/OntListView';
import { AlertsView } from './components/AlertsView';
import { SnmpView } from './components/SnmpView';
import { ReportsView } from './components/ReportsView';
import { OntDetailDrawer } from './components/OntDetailDrawer';
import { ToastStack } from './components/ToastStack';
import {
  buildInitialTrafficSeries,
  createPonPortsForOlt,
  DEFAULT_ALERT_RULE,
  generateReportSnapshot,
  INITIAL_ALERTS,
  INITIAL_OLTS,
  INITIAL_ONTS,
  INITIAL_PONS,
  INITIAL_REPORTS,
  INITIAL_SCHEDULES,
  INITIAL_TRAFFIC_SERIES,
} from './data/seedData';
import {
  AlertEvent,
  AlertRule,
  OltDevice,
  OntStatus,
  OntUnit,
  PonPort,
  ReportFrequency,
  ReportSchedule,
  ReportSnapshot,
  ReportType,
  ToastNotice,
  TrafficPoint,
  ViewKey,
} from './types';
import { playAlarmSound, unlockAlarmAudio } from './utils/alarmAudio';
import { checkSnmpBridgeHealth, pollOltLive } from './utils/snmpApi';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage';

function nowTimeShort(): string {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewKey>('dashboard');
  const [selectedOltFilter, setSelectedOltFilter] = useState<string>('all');
  const [selectedOntId, setSelectedOntId] = useState<string | null>(null);

  const [olts, setOlts] = useState<OltDevice[]>(() =>
    loadFromStorage(STORAGE_KEYS.OLTS, INITIAL_OLTS)
  );
  const [pons, setPons] = useState<PonPort[]>(() => {
    const savedOlts = loadFromStorage(STORAGE_KEYS.OLTS, INITIAL_OLTS);
    if (savedOlts.length === INITIAL_OLTS.length && savedOlts[0]?.id === INITIAL_OLTS[0]?.id) {
      return INITIAL_PONS;
    }
    return savedOlts.flatMap(createPonPortsForOlt);
  });
  const [onts, setOnts] = useState<OntUnit[]>(INITIAL_ONTS);
  const [trafficSeries, setTrafficSeries] = useState<TrafficPoint[]>(INITIAL_TRAFFIC_SERIES);

  const [alertRule, setAlertRule] = useState<AlertRule>(() =>
    loadFromStorage(STORAGE_KEYS.RULES, DEFAULT_ALERT_RULE)
  );
  const [alerts, setAlerts] = useState<AlertEvent[]>(() =>
    loadFromStorage(STORAGE_KEYS.ALERTS, INITIAL_ALERTS)
  );
  const [schedules, setSchedules] = useState<ReportSchedule[]>(() =>
    loadFromStorage(STORAGE_KEYS.SCHEDULES, INITIAL_SCHEDULES)
  );
  const [reports, setReports] = useState<ReportSnapshot[]>(() =>
    loadFromStorage(STORAGE_KEYS.REPORTS, INITIAL_REPORTS)
  );

  const [audioMuted, setAudioMuted] = useState<boolean>(() =>
    loadFromStorage(STORAGE_KEYS.AUDIO_MUTED, false)
  );
  const [pollingPaused, setPollingPaused] = useState(false);
  const [pollIntervalSec, setPollIntervalSec] = useState(5);
  const [bridgeAvailable, setBridgeAvailable] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>(() => new Date().toISOString());
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const faultCycleRef = useRef(0);
  const alertsRef = useRef(alerts);
  const ontsRef = useRef(onts);
  const ponsRef = useRef(pons);
  const oltsRef = useRef(olts);
  const ruleRef = useRef(alertRule);
  const mutedRef = useRef(audioMuted);

  alertsRef.current = alerts;
  ontsRef.current = onts;
  ponsRef.current = pons;
  oltsRef.current = olts;
  ruleRef.current = alertRule;
  mutedRef.current = audioMuted;

  // Detect local Node.js SNMP backend availability
  useEffect(() => {
    void checkSnmpBridgeHealth().then(setBridgeAvailable);
  }, []);

  // Persist user configurations & archives (strip sensitive SNMPv3 keys before saving)
  useEffect(() => {
    const sanitized = olts.map(({ v3AuthKey: _a, v3PrivKey: _p, ...rest }) => rest);
    saveToStorage(STORAGE_KEYS.OLTS, sanitized);
  }, [olts]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.RULES, alertRule);
  }, [alertRule]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ALERTS, alerts.slice(0, 80));
  }, [alerts]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SCHEDULES, schedules);
  }, [schedules]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REPORTS, reports.slice(0, 20));
  }, [reports]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.AUDIO_MUTED, audioMuted);
  }, [audioMuted]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastNotice, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      window.setTimeout(() => {
        dismissToast(id);
      }, toast.severity === 'critical' ? 8000 : 5000);
    },
    [dismissToast]
  );

  const emitAlert = useCallback(
    (alert: Omit<AlertEvent, 'id' | 'createdAt' | 'state'>) => {
      const fullAlert: AlertEvent = {
        ...alert,
        id: `alt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: new Date().toISOString(),
        state: 'active',
      };
      setAlerts((prev) => [fullAlert, ...prev].slice(0, 80));
      pushToast({
        severity: fullAlert.severity,
        title: fullAlert.title,
        message: fullAlert.message,
        alertId: fullAlert.id,
      });

      if (!mutedRef.current && ruleRef.current.soundEnabled) {
        void playAlarmSound(fullAlert.severity);
      }
    },
    [pushToast]
  );

  // Real-time simulated SNMP polling loop
  useEffect(() => {
    if (pollingPaused) return;

    const timer = window.setInterval(() => {
      const nowIso = new Date().toISOString();
      const timeLabel = nowTimeShort();
      const rule = ruleRef.current;

      // Poll simulated OLTs locally and live OLTs via backend /api/snmp/poll
      setOlts((prevOlts) =>
        prevOlts.map((olt) => {
          if (olt.dataSource === 'live') return olt;
          const tempDrift = (Math.random() - 0.5) * 0.4;
          const nextTemp = Math.max(36, Math.min(72, Number((olt.temperature + tempDrift).toFixed(1))));
          return {
            ...olt,
            cpuUsage: Math.max(15, Math.min(88, olt.cpuUsage + (Math.random() - 0.5) * 4)),
            memUsage: Math.max(30, Math.min(90, olt.memUsage + (Math.random() - 0.5) * 1.5)),
            temperature: nextTemp,
            latencyMs: Math.max(3, Math.min(35, olt.latencyMs + (Math.random() - 0.5) * 2.5)),
            uptimeSec: olt.uptimeSec + pollIntervalSec,
            lastPollAt: nowIso,
            status: nextTemp >= rule.sfpTempCriticalC ? 'degraded' : olt.status === 'offline' ? 'offline' : 'online',
          };
        })
      );

      // Fire real backend UDP SNMP polls for OLTs configured with dataSource === 'live'
      oltsRef.current
        .filter((o) => o.dataSource === 'live')
        .forEach((liveOlt) => {
          void pollOltLive({
            ip: liveOlt.ip,
            port: liveOlt.snmpPort,
            version: liveOlt.snmpVersion,
            community: liveOlt.community,
            v3User: liveOlt.v3User,
            v3AuthKey: liveOlt.v3AuthKey,
            v3PrivKey: liveOlt.v3PrivKey,
            vendor: liveOlt.vendor,
          })
            .then((res) => {
              if (res.ok) {
                setOlts((prev) =>
                  prev.map((o) =>
                    o.id === liveOlt.id
                      ? {
                          ...o,
                          status: 'online',
                          latencyMs: res.latencyMs ?? o.latencyMs,
                          uptimeSec: res.uptimeSec ?? o.uptimeSec,
                          lastPollAt: res.polledAt ?? new Date().toISOString(),
                          lastError: undefined,
                        }
                      : o
                  )
                );
                if (res.opticalReadings && res.opticalReadings.length > 0) {
                  setOnts((prev) =>
                    prev.map((ont, idx) => {
                      if (ont.oltId !== liveOlt.id) return ont;
                      const reading = res.opticalReadings![idx % res.opticalReadings!.length];
                      if (!reading) return ont;
                      const nextRx = reading.rxDbm;
                      const nextStatus: OntStatus =
                        nextRx <= -35
                          ? 'los'
                          : nextRx <= ruleRef.current.rxWarningDbm
                            ? 'warning'
                            : 'online';
                      return {
                        ...ont,
                        rxDbm: nextRx,
                        status: nextStatus,
                        lastSeenAt: res.polledAt ?? new Date().toISOString(),
                      };
                    })
                  );
                }
              } else {
                const wasOnline = liveOlt.status !== 'offline';
                setOlts((prev) =>
                  prev.map((o) =>
                    o.id === liveOlt.id
                      ? {
                          ...o,
                          status: 'offline',
                          lastError: 'Timeout SNMP',
                          lastPollAt: new Date().toISOString(),
                        }
                      : o
                  )
                );
                if (wasOnline) {
                  emitAlert({
                    severity: 'critical',
                    category: 'OLT Offline',
                    title: `Koneksi SNMP ke ${liveOlt.name} terputus`,
                    message: res.error ?? `Tidak ada respons dari ${liveOlt.ip}:${liveOlt.snmpPort}.`,
                    oltId: liveOlt.id,
                    oltName: liveOlt.name,
                    metricValue: 'Timeout',
                  });
                }
              }
            })
            .catch(() => {
              // Ignore network hiccup when backend unavailable
            });
        });

      let totalDown = 0;
      let totalUp = 0;
      const nextPons = ponsRef.current.map((pon) => {
        const down = Math.max(100, Math.round(pon.downstreamMbps + (Math.random() - 0.48) * 32));
        const up = Math.max(30, Math.round(pon.upstreamMbps + (Math.random() - 0.48) * 14));
        totalDown += down;
        totalUp += up;
        return {
          ...pon,
          downstreamMbps: down,
          upstreamMbps: up,
        };
      });
      setPons(nextPons);

      let activeSumRx = 0;
      let activeCount = 0;
      const nextOnts = ontsRef.current.map((ont) => {
        if (ont.status === 'los' || ont.status === 'dying_gasp' || ont.status === 'offline') {
          return {
            ...ont,
            lastSeenAt: nowIso,
            history: [
              ...ont.history.slice(1),
              { time: timeLabel, rxDbm: -40.0, txDbm: -40.0 },
            ],
          };
        }

        const drift = (Math.random() - 0.5) * 0.28;
        const nextRx = Math.max(-29.5, Math.min(-15.5, Number((ont.rxDbm + drift).toFixed(2))));
        const nextTx = Math.max(1.2, Math.min(4.2, Number((ont.txDbm + (Math.random() - 0.5) * 0.08).toFixed(2))));
        const nextStatus: OntStatus =
          nextRx <= rule.rxWarningDbm ? 'warning' : 'online';
        activeSumRx += nextRx;
        activeCount++;

        return {
          ...ont,
          rxDbm: nextRx,
          txDbm: nextTx,
          status: nextStatus,
          downMbps: Math.max(2, Math.round(ont.downMbps + (Math.random() - 0.5) * 8)),
          upMbps: Math.max(1, Math.round(ont.upMbps + (Math.random() - 0.5) * 3)),
          uptimeSec: ont.uptimeSec + pollIntervalSec,
          lastSeenAt: nowIso,
          history: [
            ...ont.history.slice(1),
            { time: timeLabel, rxDbm: nextRx, txDbm: nextTx },
          ],
        };
      });
      setOnts(nextOnts);

      setTrafficSeries((prev) => [
        ...prev.slice(1),
        {
          time: timeLabel,
          downstreamMbps: totalDown,
          upstreamMbps: totalUp,
          avgRxDbm: activeCount > 0 ? Number((activeSumRx / activeCount).toFixed(2)) : -40,
          onlineCount: activeCount,
        },
      ]);

      setLastUpdatedAt(nowIso);
    }, pollIntervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [pollingPaused, pollIntervalSec]);

  // Repeating critical alarm sound if configured
  useEffect(() => {
    if (!alertRule.soundEnabled || !alertRule.repeatCriticalSound || audioMuted) return;
    const hasUnackedCritical = alerts.some(
      (a) => a.state === 'active' && a.severity === 'critical'
    );
    if (!hasUnackedCritical) return;

    const repeatTimer = window.setInterval(() => {
      void playAlarmSound('critical');
    }, 20000);

    return () => window.clearInterval(repeatTimer);
  }, [alertRule.soundEnabled, alertRule.repeatCriticalSound, audioMuted, alerts]);

  const handleToggleAudio = useCallback(async () => {
    if (audioMuted) {
      await unlockAlarmAudio();
      setAudioMuted(false);
      void playAlarmSound('info');
      pushToast({
        severity: 'info',
        title: 'Suara alarm aktif',
        message: 'Notifikasi kritis akan membunyikan alarm audio secara otomatis.',
      });
    } else {
      setAudioMuted(true);
      pushToast({
        severity: 'info',
        title: 'Suara alarm dibisukan',
        message: 'Notifikasi in-app tetap tampil tanpa suara.',
      });
    }
  }, [audioMuted, pushToast]);

  const handleTestSound = useCallback(
    async (severity: 'critical' | 'warning') => {
      await unlockAlarmAudio();
      void playAlarmSound(severity);
      pushToast({
        severity,
        title: severity === 'critical' ? 'Uji alarm kritis berhasil' : 'Uji nada peringatan berhasil',
        message:
          severity === 'critical'
            ? 'Nada dua frekuensi aktif untuk gangguan LOS, redaman kritis, atau OLT offline.'
            : 'Nada halus aktif untuk peringatan redaman atau suhu tinggi.',
      });
    },
    [pushToast]
  );

  const handleTriggerOntLos = useCallback(
    (ontId: string) => {
      const target = ontsRef.current.find((o) => o.id === ontId);
      if (!target) return;
      const olt = oltsRef.current.find((o) => o.id === target.oltId);
      const nowIso = new Date().toISOString();

      setOnts((prev) =>
        prev.map((o) =>
          o.id !== ontId
            ? o
            : {
                ...o,
                status: 'los',
                rxDbm: -40.0,
                txDbm: -40.0,
                downMbps: 0,
                upMbps: 0,
                uptimeSec: 0,
                lastReason: 'LOS (Fiber Cut - Simulasi)',
                lastOfflineAt: nowIso,
                events: [
                  {
                    id: `ev-${Date.now()}`,
                    timestamp: nowIso,
                    event: 'LOS Terdeteksi',
                    detail: 'Simulasi kehilangan sinyal optik (-40.00 dBm).',
                  },
                  ...o.events,
                ].slice(0, 12),
              }
        )
      );

      emitAlert({
        severity: 'critical',
        category: 'LOS',
        title: `LOS terdeteksi pada ${target.customerName}`,
        message: `Daya optik jatuh ke No Signal (-40.00 dBm) pada ${target.ponName}. Periksa konektor atau kabel drop.`,
        oltId: target.oltId,
        oltName: olt?.name ?? target.oltId,
        ontId: target.id,
        ontLabel: target.customerName,
        ponName: target.ponName,
        metricValue: '-40.00 dBm',
      });
    },
    [emitAlert]
  );

  const handleRestoreOnt = useCallback(
    (ontId: string) => {
      const target = ontsRef.current.find((o) => o.id === ontId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const restoredRx = Number((-19.2 - Math.random() * 2.1).toFixed(2));
      const restoredTx = Number((2.2 + Math.random() * 0.6).toFixed(2));

      setOnts((prev) =>
        prev.map((o) =>
          o.id !== ontId
            ? o
            : {
                ...o,
                status: 'online',
                rxDbm: restoredRx,
                txDbm: restoredTx,
                downMbps: 28,
                upMbps: 11,
                uptimeSec: 15,
                lastReason: 'Normal Operation',
                lastSeenAt: nowIso,
                events: [
                  {
                    id: `ev-${Date.now()}`,
                    timestamp: nowIso,
                    event: 'ONT Dipulihkan Online',
                    detail: `Sinyal kembali normal · Rx ${restoredRx.toFixed(2)} dBm`,
                  },
                  ...o.events,
                ].slice(0, 12),
              }
        )
      );

      setAlerts((prev) =>
        prev.map((a) =>
          a.ontId === ontId && a.state !== 'resolved'
            ? { ...a, state: 'resolved', resolvedAt: nowIso }
            : a
        )
      );

      pushToast({
        severity: 'info',
        title: `${target.customerName} dipulihkan`,
        message: `ONT kembali online dengan daya terima Rx ${restoredRx.toFixed(2)} dBm.`,
      });
    },
    [pushToast]
  );

  const handleSimulateReboot = useCallback(
    (ontId: string) => {
      const target = ontsRef.current.find((o) => o.id === ontId);
      if (!target) return;
      const nowIso = new Date().toISOString();

      setOnts((prev) =>
        prev.map((o) =>
          o.id !== ontId
            ? o
            : {
                ...o,
                uptimeSec: 8,
                lastReason: 'Reboot via Simulasi',
                lastSeenAt: nowIso,
                events: [
                  {
                    id: `ev-${Date.now()}`,
                    timestamp: nowIso,
                    event: 'Reboot Perangkat',
                    detail: 'Perintah reboot simulasi dikirim dan ONT kembali terhubung.',
                  },
                  ...o.events,
                ].slice(0, 12),
              }
        )
      );

      pushToast({
        severity: 'info',
        title: `Reboot simulasi: ${target.customerName}`,
        message: 'Uptime perangkat direset dan registrasi SNMP kembali normal.',
      });
    },
    [pushToast]
  );

  const handleSimulateFault = useCallback(async () => {
    await unlockAlarmAudio();
    const candidates = ontsRef.current.filter((o) => o.status === 'online');
    const target = candidates[Math.floor(Math.random() * candidates.length)] ?? ontsRef.current[0];
    if (!target) return;

    const mode = faultCycleRef.current % 3;
    faultCycleRef.current++;

    if (mode === 0) {
      handleTriggerOntLos(target.id);
      return;
    }

    const olt = oltsRef.current.find((o) => o.id === target.oltId);
    const nowIso = new Date().toISOString();

    if (mode === 1) {
      const weakRx = Number((alertRule.rxCriticalDbm - 0.6).toFixed(2));
      setOnts((prev) =>
        prev.map((o) =>
          o.id !== target.id
            ? o
            : {
                ...o,
                status: 'warning',
                rxDbm: weakRx,
                lastReason: 'Redaman Optik Kritis (Simulasi)',
                events: [
                  {
                    id: `ev-${Date.now()}`,
                    timestamp: nowIso,
                    event: 'Redaman Kritis',
                    detail: `Daya Rx turun drastis ke ${weakRx.toFixed(2)} dBm.`,
                  },
                  ...o.events,
                ].slice(0, 12),
              }
        )
      );
      emitAlert({
        severity: 'warning',
        category: 'Redaman Tinggi',
        title: `Redaman kritis pada ${target.customerName}`,
        message: `Daya Rx terbaca ${weakRx.toFixed(2)} dBm (ambang kritis ${alertRule.rxCriticalDbm} dBm).`,
        oltId: target.oltId,
        oltName: olt?.name ?? target.oltId,
        ontId: target.id,
        ontLabel: target.customerName,
        ponName: target.ponName,
        metricValue: `${weakRx.toFixed(2)} dBm`,
      });
      return;
    }

    setOnts((prev) =>
      prev.map((o) =>
        o.id !== target.id
          ? o
          : {
              ...o,
              status: 'dying_gasp',
              rxDbm: -40.0,
              txDbm: -40.0,
              downMbps: 0,
              upMbps: 0,
              uptimeSec: 0,
              lastReason: 'Dying Gasp (Listrik Padam)',
              lastOfflineAt: nowIso,
              events: [
                {
                  id: `ev-${Date.now()}`,
                  timestamp: nowIso,
                  event: 'Dying Gasp',
                  detail: 'Sinyal daya mati diterima dari sisi pelanggan.',
                },
                ...o.events,
              ].slice(0, 12),
            }
      )
    );
    emitAlert({
      severity: 'critical',
      category: 'Dying Gasp',
      title: `Dying Gasp pada ${target.customerName}`,
      message: `ONT pada ${target.ponName} mengirim indikasi listrik padam sebelum terputus.`,
      oltId: target.oltId,
      oltName: olt?.name ?? target.oltId,
      ontId: target.id,
      ontLabel: target.customerName,
      ponName: target.ponName,
      metricValue: 'Power Off',
    });
  }, [alertRule.rxCriticalDbm, emitAlert, handleTriggerOntLos]);

  const handleAcknowledgeAlert = useCallback((alertId: string) => {
    const nowIso = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              state: 'acknowledged',
              acknowledgedAt: nowIso,
              acknowledgedBy: 'Admin NOC',
            }
          : a
      )
    );
  }, []);

  const handleResolveAlert = useCallback((alertId: string) => {
    const nowIso = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              state: 'resolved',
              resolvedAt: nowIso,
            }
          : a
      )
    );
  }, []);

  const handleAcknowledgeAll = useCallback(() => {
    const nowIso = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) =>
        a.state === 'active'
          ? {
              ...a,
              state: 'acknowledged',
              acknowledgedAt: nowIso,
              acknowledgedBy: 'Admin NOC',
            }
          : a
      )
    );
    pushToast({
      severity: 'info',
      title: 'Semua alert aktif diakui',
      message: 'Status seluruh alert yang menunggu telah diperbarui menjadi Diakui.',
    });
  }, [pushToast]);

  const handleUpdateRule = useCallback(
    (nextRule: AlertRule) => {
      setAlertRule(nextRule);
      pushToast({
        severity: 'info',
        title: 'Aturan alert tersimpan',
        message: `Ambang Rx Warning ${nextRule.rxWarningDbm} dBm · Critical ${nextRule.rxCriticalDbm} dBm.`,
      });
    },
    [pushToast]
  );

  const handleAddOlt = useCallback(
    (newOlt: OltDevice) => {
      const newPons = createPonPortsForOlt(newOlt);
      const nowIso = new Date().toISOString();
      const sampleOnts: OntUnit[] = newPons.slice(0, 2).flatMap((pon, pIdx) =>
        [1, 2].map((idx) => {
          const rx = Number((-18.5 - pIdx * 1.1 - idx * 0.7).toFixed(2));
          return {
            id: `ont-${newOlt.id}-${pIdx}-${idx}`,
            oltId: newOlt.id,
            ponId: pon.id,
            ponName: pon.name,
            onuIndex: idx,
            customerName: `Pelanggan ${newOlt.name} #${pIdx * 2 + idx}`,
            area: newOlt.location,
            snOrMac:
              newOlt.tech === 'EPON'
                ? `E4:9A:2C:10:0${pIdx}:0${idx}`
                : `${newOlt.vendor.slice(0, 4).toUpperCase()}88A${pIdx}0${idx}F`,
            model: newOlt.vendor === 'HSGQ' ? 'HSGQ-X110W' : newOlt.vendor === 'C-Data' ? 'FD512XW' : 'HG3232N',
            status: 'online' as const,
            rxDbm: rx,
            txDbm: 2.3,
            temperature: 41.2,
            voltage: 3.3,
            distanceKm: 1.2 + idx * 0.5,
            uptimeSec: 1200,
            lastReason: 'Normal Operation',
            lastSeenAt: nowIso,
            downMbps: 24 + idx * 11,
            upMbps: 8 + idx * 4,
            history: Array.from({ length: 24 }, (_, k) => ({
              time: nowTimeShort(),
              rxDbm: Number((rx + Math.sin(k * 0.5) * 0.2).toFixed(2)),
              txDbm: 2.3,
            })),
            events: [
              {
                id: `ev-init-${newOlt.id}-${pIdx}-${idx}`,
                timestamp: nowIso,
                event: 'Registrasi Awal SNMP',
                detail: `Ditemukan otomatis saat penambahan ${newOlt.name}.`,
              },
            ],
          };
        })
      );

      setOlts((prev) => [...prev, newOlt]);
      setPons((prev) => [...prev, ...newPons]);
      setOnts((prev) => [...prev, ...sampleOnts]);
      setTrafficSeries(buildInitialTrafficSeries([...ontsRef.current, ...sampleOnts], [...ponsRef.current, ...newPons]));
      pushToast({
        severity: 'info',
        title: `${newOlt.name} berhasil ditambahkan`,
        message: `Profil SNMP ${newOlt.vendor} (${newOlt.tech}) aktif dengan ${newPons.length} port PON.`,
      });
    },
    [pushToast]
  );

  const handleDeleteOlt = useCallback(
    (oltId: string) => {
      const target = oltsRef.current.find((o) => o.id === oltId);
      setOlts((prev) => prev.filter((o) => o.id !== oltId));
      setPons((prev) => prev.filter((p) => p.oltId !== oltId));
      setOnts((prev) => prev.filter((o) => o.oltId !== oltId));
      if (selectedOltFilter === oltId) setSelectedOltFilter('all');
      if (target) {
        pushToast({
          severity: 'info',
          title: `${target.name} dihapus`,
          message: 'Perangkat dan port PON terkait telah dihapus dari simulasi.',
        });
      }
    },
    [pushToast, selectedOltFilter]
  );

  const handleGenerateReport = useCallback(
    (params: {
      title: string;
      type: ReportType;
      scopeOltId: string;
      frequency?: ReportFrequency | 'Instan';
    }): ReportSnapshot => {
      const snapshot = generateReportSnapshot({
        title: params.title,
        type: params.type,
        frequency: params.frequency ?? 'Instan',
        scopeOltId: params.scopeOltId,
        olts: oltsRef.current,
        onts: ontsRef.current,
        pons: ponsRef.current,
        alerts: alertsRef.current,
      });
      setReports((prev) => [snapshot, ...prev].slice(0, 20));
      pushToast({
        severity: 'info',
        title: 'Laporan berhasil dibuat',
        message: `"${snapshot.title}" siap diekspor ke CSV atau dicetak sebagai PDF.`,
      });
      return snapshot;
    },
    [pushToast]
  );

  const handleAddSchedule = useCallback(
    (sch: Omit<ReportSchedule, 'id' | 'nextRunAt'>) => {
      const offsetMs =
        sch.frequency === 'Harian'
          ? 86400000
          : sch.frequency === 'Mingguan'
            ? 7 * 86400000
            : 30 * 86400000;
      const newSchedule: ReportSchedule = {
        ...sch,
        id: `sch-${Date.now()}`,
        nextRunAt: new Date(Date.now() + offsetMs).toISOString(),
      };
      setSchedules((prev) => [newSchedule, ...prev]);
      pushToast({
        severity: 'info',
        title: 'Jadwal laporan tersimpan',
        message: `${sch.name} akan dijalankan secara ${sch.frequency.toLowerCase()}.`,
      });
    },
    [pushToast]
  );

  const handleToggleSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  }, []);

  const handleDeleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleRunScheduleNow = useCallback(
    (sch: ReportSchedule) => {
      const nowIso = new Date().toISOString();
      handleGenerateReport({
        title: sch.name,
        type: sch.type,
        scopeOltId: sch.scopeOltId,
        frequency: sch.frequency,
      });
      setSchedules((prev) => prev.map((s) => (s.id === sch.id ? { ...s, lastRunAt: nowIso } : s)));
    },
    [handleGenerateReport]
  );

  const handleDeleteReport = useCallback((id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const activeAlertCount = useMemo(
    () => alerts.filter((a) => a.state === 'active').length,
    [alerts]
  );
  const criticalAlertCount = useMemo(
    () => alerts.filter((a) => a.state === 'active' && a.severity === 'critical').length,
    [alerts]
  );

  const selectedOnt = useMemo(
    () => onts.find((o) => o.id === selectedOntId) ?? null,
    [onts, selectedOntId]
  );
  const selectedOntOlt = useMemo(
    () => (selectedOnt ? olts.find((o) => o.id === selectedOnt.oltId) : undefined),
    [olts, selectedOnt]
  );

  return (
    <>
      <AppShell
        activeView={activeView}
        onNavigate={setActiveView}
        activeAlertCount={activeAlertCount}
        criticalAlertCount={criticalAlertCount}
        audioMuted={audioMuted}
        onToggleAudio={handleToggleAudio}
        onSimulateFault={handleSimulateFault}
        pollingPaused={pollingPaused}
        pollIntervalSec={pollIntervalSec}
        bridgeAvailable={bridgeAvailable}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            olts={olts}
            pons={pons}
            onts={onts}
            alerts={alerts}
            alertRule={alertRule}
            trafficSeries={trafficSeries}
            lastUpdatedAt={lastUpdatedAt}
            pollingPaused={pollingPaused}
            pollIntervalSec={pollIntervalSec}
            onTogglePause={() => setPollingPaused((p) => !p)}
            onChangePollInterval={setPollIntervalSec}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onOpenOltOnts={(oltId) => {
              setSelectedOltFilter(oltId);
              setActiveView('onts');
            }}
            onNavigateAlerts={() => setActiveView('alerts')}
            onSelectOnt={(ontId) => setSelectedOntId(ontId)}
          />
        )}

        {activeView === 'onts' && (
          <OntListView
            olts={olts}
            onts={onts}
            alertRule={alertRule}
            selectedOltFilter={selectedOltFilter}
            onChangeOltFilter={setSelectedOltFilter}
            onSelectOnt={(ontId) => setSelectedOntId(ontId)}
          />
        )}

        {activeView === 'alerts' && (
          <AlertsView
            alerts={alerts}
            alertRule={alertRule}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onResolveAlert={handleResolveAlert}
            onAcknowledgeAll={handleAcknowledgeAll}
            onUpdateRule={handleUpdateRule}
            onTestSound={handleTestSound}
            onSelectOnt={(ontId) => setSelectedOntId(ontId)}
          />
        )}

        {activeView === 'snmp' && (
          <SnmpView
            olts={olts}
            onts={onts}
            bridgeAvailable={bridgeAvailable}
            onAddOlt={handleAddOlt}
            onDeleteOlt={handleDeleteOlt}
            onNotify={(severity, title, message) => pushToast({ severity, title, message })}
          />
        )}

        {activeView === 'reports' && (
          <ReportsView
            olts={olts}
            schedules={schedules}
            reports={reports}
            onGenerateReport={handleGenerateReport}
            onAddSchedule={handleAddSchedule}
            onToggleSchedule={handleToggleSchedule}
            onDeleteSchedule={handleDeleteSchedule}
            onRunScheduleNow={handleRunScheduleNow}
            onDeleteReport={handleDeleteReport}
          />
        )}
      </AppShell>

      <OntDetailDrawer
        ont={selectedOnt}
        olt={selectedOntOlt}
        alertRule={alertRule}
        onClose={() => setSelectedOntId(null)}
        onTriggerLos={handleTriggerOntLos}
        onRestoreOnline={handleRestoreOnt}
        onSimulateReboot={handleSimulateReboot}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onInspectAlert={() => setActiveView('alerts')}
      />
    </>
  );
}
