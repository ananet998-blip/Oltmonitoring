import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Play,
  Plus,
  Radio,
  Trash2,
  X,
} from 'lucide-react';
import {
  OltDevice,
  OltVendor,
  OntUnit,
  PonTech,
  SnmpVersion,
  SnmpWalkResult,
} from '../types';
import {
  buildSimulatedSnmpWalk,
  getVendorOidProfiles,
  VENDOR_MIB_ROOT,
  VENDOR_MODELS,
} from '../data/snmpProfiles';
import {
  runLiveSnmpWalk,
  SnmpTestResponse,
  testSnmpConnection,
} from '../utils/snmpApi';
import { formatTimeOnly, formatUptime } from '../utils/format';

interface SnmpViewProps {
  olts: OltDevice[];
  onts: OntUnit[];
  bridgeAvailable: boolean;
  onAddOlt: (olt: OltDevice) => void;
  onDeleteOlt: (oltId: string) => void;
  onNotify: (severity: 'info' | 'warning' | 'critical', title: string, message: string) => void;
}

export function SnmpView({
  olts,
  onts,
  bridgeAvailable,
  onAddOlt,
  onDeleteOlt,
  onNotify,
}: SnmpViewProps) {
  const [oidVendorTab, setOidVendorTab] = useState<OltVendor>('HSGQ');
  const [walkingOltId, setWalkingOltId] = useState<string | null>(null);
  const [walkResults, setWalkResults] = useState<{
    oltName: string;
    ip: string;
    version: SnmpVersion;
    source: 'live' | 'simulation';
    baseOid?: string;
    rows: SnmpWalkResult[];
  } | null>(null);

  // Live SNMP Test & Quick Connect Form
  const [liveIp, setLiveIp] = useState('192.168.1.1');
  const [livePort, setLivePort] = useState(161);
  const [liveVendor, setLiveVendor] = useState<OltVendor>('HSGQ');
  const [liveTech, setLiveTech] = useState<PonTech>('GPON');
  const [liveVersion, setLiveVersion] = useState<SnmpVersion>('v2c');
  const [liveCommunity, setLiveCommunity] = useState('aswnet_ro');
  const [liveV3User, setLiveV3User] = useState('');
  const [liveV3AuthKey, setLiveV3AuthKey] = useState('');
  const [liveV3PrivKey, setLiveV3PrivKey] = useState('');
  const [liveBaseOid, setLiveBaseOid] = useState('1.3.6.1.4.1.50224');
  const [testingLive, setTestingLive] = useState(false);
  const [walkingLive, setWalkingLive] = useState(false);
  const [liveTestResult, setLiveTestResult] = useState<SnmpTestResponse | null>(null);

  // Add OLT Modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [ip, setIp] = useState('10.10.1.14');
  const [snmpPort, setSnmpPort] = useState(161);
  const [snmpVersion, setSnmpVersion] = useState<SnmpVersion>('v2c');
  const [community, setCommunity] = useState('aswnet_ro');
  const [v3User, setV3User] = useState('snmp_noc');
  const [vendor, setVendor] = useState<OltVendor>('HSGQ');
  const [modelIdx, setModelIdx] = useState(0);
  const [ponCount, setPonCount] = useState(4);
  const [dataSource, setDataSource] = useState<'simulation' | 'live'>('live');
  const [formError, setFormError] = useState('');

  const oidProfiles = useMemo(() => getVendorOidProfiles(oidVendorTab), [oidVendorTab]);

  const handleTestLive = async () => {
    setTestingLive(true);
    setLiveTestResult(null);
    try {
      const result = await testSnmpConnection({
        ip: liveIp.trim(),
        port: Number(livePort) || 161,
        version: liveVersion,
        community: liveCommunity.trim() || 'public',
        v3User: liveV3User.trim() || undefined,
        v3AuthKey: liveV3AuthKey || undefined,
        v3PrivKey: liveV3PrivKey || undefined,
        vendor: liveVendor,
      });
      setLiveTestResult(result);
      if (result.ok) {
        onNotify(
          'info',
          `SNMP terhubung ke ${result.sysName ?? liveIp}`,
          `Latensi ${result.latencyMs ?? 0} ms · ${result.sysDescr ?? liveVendor}`
        );
      } else {
        onNotify('warning', 'Koneksi SNMP gagal', result.error ?? 'Perangkat tidak merespons.');
      }
    } catch {
      const msg =
        'Backend SNMP belum merespons. Jalankan aplikasi melalui npm run dev di Debian 13.';
      setLiveTestResult({ ok: false, error: msg });
      onNotify('warning', 'Backend tidak tersedia', msg);
    } finally {
      setTestingLive(false);
    }
  };

  const handleWalkLive = async () => {
    setWalkingLive(true);
    setWalkResults(null);
    setWalkingOltId('live-quick');
    try {
      const result = await runLiveSnmpWalk({
        ip: liveIp.trim(),
        port: Number(livePort) || 161,
        version: liveVersion,
        community: liveCommunity.trim() || 'public',
        v3User: liveV3User.trim() || undefined,
        v3AuthKey: liveV3AuthKey || undefined,
        v3PrivKey: liveV3PrivKey || undefined,
        vendor: liveVendor,
        baseOid: liveBaseOid.trim() || VENDOR_MIB_ROOT[liveVendor].replace(/^\./, ''),
        maxRows: 40,
      });

      if (result.ok && result.rows) {
        setWalkResults({
          oltName: liveTestResult?.sysName || liveIp,
          ip: liveIp,
          version: liveVersion,
          source: 'live',
          baseOid: result.baseOid,
          rows: result.rows,
        });
        onNotify(
          'info',
          `SNMP Walk selesai (${result.rows.length} OID)`,
          `Base OID ${result.baseOid} · ${result.elapsedMs ?? 0} ms`
        );
      } else {
        onNotify('warning', 'SNMP Walk gagal', result.error ?? 'Tidak ada data OID terbaca.');
      }
    } catch {
      onNotify(
        'warning',
        'Backend tidak tersedia',
        'Pastikan server dijalankan dengan npm run dev agar UDP SNMP bisa diakses.'
      );
    } finally {
      setWalkingLive(false);
      setWalkingOltId(null);
    }
  };

  const handleRegisterTestedOlt = () => {
    if (!liveTestResult?.ok) return;
    const defaultModel = VENDOR_MODELS[liveVendor].find((m) => m.tech === liveTech) ?? VENDOR_MODELS[liveVendor][0];
    const newOlt: OltDevice = {
      id: `olt-live-${liveVendor.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`,
      name: (liveTestResult.sysName || `OLT-${liveVendor}`).toUpperCase(),
      location: `Live SNMP · ${liveIp}`,
      ip: liveIp.trim(),
      snmpPort: Number(livePort) || 161,
      snmpVersion: liveVersion,
      community: liveVersion === 'v2c' ? liveCommunity.trim() || 'public' : 'authPriv',
      v3User: liveVersion === 'v3' ? liveV3User.trim() || undefined : undefined,
      v3AuthKey: liveVersion === 'v3' ? liveV3AuthKey || undefined : undefined,
      v3PrivKey: liveVersion === 'v3' ? liveV3PrivKey || undefined : undefined,
      dataSource: 'live',
      vendor: liveVendor,
      tech: liveTech,
      model: defaultModel.model,
      ponCount: 4,
      status: 'online',
      cpuUsage: 30,
      memUsage: 48,
      temperature: 45,
      uptimeSec: liveTestResult.uptimeSec ?? 0,
      pollIntervalSec: 10,
      lastPollAt: new Date().toISOString(),
      latencyMs: liveTestResult.latencyMs ?? 10,
      firmware: liveTestResult.sysDescr?.slice(0, 24) || liveVendor,
    };
    onAddOlt(newOlt);
  };

  const handleRunOltWalk = async (olt: OltDevice) => {
    setWalkingOltId(olt.id);
    setWalkResults(null);

    if (olt.dataSource === 'live') {
      try {
        const res = await runLiveSnmpWalk({
          ip: olt.ip,
          port: olt.snmpPort,
          version: olt.snmpVersion,
          community: olt.community,
          v3User: olt.v3User,
          v3AuthKey: olt.v3AuthKey,
          v3PrivKey: olt.v3PrivKey,
          vendor: olt.vendor,
          baseOid: VENDOR_MIB_ROOT[olt.vendor].replace(/^\./, ''),
          maxRows: 40,
        });
        if (res.ok && res.rows) {
          setWalkResults({
            oltName: olt.name,
            ip: olt.ip,
            version: olt.snmpVersion,
            source: 'live',
            baseOid: res.baseOid,
            rows: res.rows,
          });
        } else {
          onNotify('warning', `SNMP Walk ${olt.name} gagal`, res.error ?? 'Perangkat tidak merespons.');
        }
      } catch {
        onNotify('warning', 'Gagal menghubungi backend SNMP', 'Pastikan server.ts aktif.');
      } finally {
        setWalkingOltId(null);
      }
      return;
    }

    window.setTimeout(() => {
      setWalkResults({
        oltName: olt.name,
        ip: olt.ip,
        version: olt.snmpVersion,
        source: 'simulation',
        baseOid: VENDOR_MIB_ROOT[olt.vendor],
        rows: buildSimulatedSnmpWalk(olt, onts),
      });
      setWalkingOltId(null);
    }, 350);
  };

  const handleSubmitOlt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Nama OLT wajib diisi.');
      return;
    }
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip.trim())) {
      setFormError('Format alamat IP tidak valid (contoh: 192.168.1.1 atau 10.10.1.14).');
      return;
    }
    setFormError('');

    const modelSpec = VENDOR_MODELS[vendor][modelIdx] ?? VENDOR_MODELS[vendor][0];
    const newOlt: OltDevice = {
      id: `olt-${vendor.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`,
      name: name.trim().toUpperCase(),
      location: location.trim() || (dataSource === 'live' ? `Live SNMP · ${ip.trim()}` : 'POP Baru'),
      ip: ip.trim(),
      snmpPort: Number(snmpPort) || 161,
      snmpVersion,
      community: snmpVersion === 'v2c' ? community.trim() || 'public' : 'authPriv',
      v3User: snmpVersion === 'v3' ? v3User.trim() || 'snmp_noc' : undefined,
      dataSource,
      vendor,
      tech: modelSpec.tech as PonTech,
      model: modelSpec.model,
      ponCount: Math.max(1, Math.min(16, Number(ponCount) || 4)),
      status: 'online',
      cpuUsage: 26,
      memUsage: 44,
      temperature: 43.5,
      uptimeSec: dataSource === 'live' ? 0 : 1200,
      pollIntervalSec: 5,
      lastPollAt: new Date().toISOString(),
      latencyMs: 7,
      firmware: vendor === 'HSGQ' ? 'V2.3.9R' : vendor === 'C-Data' ? 'V3.1.5' : 'V2.03.68',
    };

    onAddOlt(newOlt);
    setName('');
    setLocation('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Koneksi SNMP & Profil OLT
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            <span>
              Backend SNMP:{' '}
              <strong className={bridgeAvailable ? 'text-[#15803D]' : 'text-[#B45309]'}>
                {bridgeAvailable ? 'Aktif (UDP 161 siap)' : 'Tidak terdeteksi (Mode simulasi)'}
              </strong>
            </span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>HSGQ, C-Data, VSOL</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah OLT
        </button>
      </div>

      {/* Live SNMP Connection Tester */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">
            Uji Koneksi SNMP Langsung (Live)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Masukkan IP manajemen OLT HSGQ / C-Data / VSOL dan Community Read-Only yang sudah
            diaktifkan di Web GUI OLT. Untuk pengujian lokal di Debian 13, pastikan IP OLT satu
            jaringan atau terhubung VPN.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="block lg:col-span-2">
            <span className="text-xs font-medium text-slate-700">IP OLT</span>
            <input
              type="text"
              value={liveIp}
              onChange={(e) => setLiveIp(e.target.value)}
              placeholder="192.168.1.1"
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Port</span>
            <input
              type="number"
              value={livePort}
              onChange={(e) => setLivePort(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Vendor</span>
            <select
              value={liveVendor}
              onChange={(e) => {
                const next = e.target.value as OltVendor;
                setLiveVendor(next);
                setLiveBaseOid(VENDOR_MIB_ROOT[next].replace(/^\./, ''));
              }}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="HSGQ">HSGQ</option>
              <option value="C-Data">C-Data</option>
              <option value="VSOL">VSOL</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Teknologi</span>
            <select
              value={liveTech}
              onChange={(e) => setLiveTech(e.target.value as PonTech)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="GPON">GPON</option>
              <option value="EPON">EPON</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Versi</span>
            <select
              value={liveVersion}
              onChange={(e) => setLiveVersion(e.target.value as SnmpVersion)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="v2c">SNMP v2c</option>
              <option value="v3">SNMP v3</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {liveVersion === 'v2c' ? (
            <label className="block lg:col-span-2">
              <span className="text-xs font-medium text-slate-700">Community (RO)</span>
              <input
                type="text"
                value={liveCommunity}
                onChange={(e) => setLiveCommunity(e.target.value)}
                placeholder="aswnet_ro"
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>
          ) : (
            <>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">SNMPv3 User</span>
                <input
                  type="text"
                  value={liveV3User}
                  onChange={(e) => setLiveV3User(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Auth Key (SHA)</span>
                <input
                  type="password"
                  value={liveV3AuthKey}
                  onChange={(e) => setLiveV3AuthKey(e.target.value)}
                  placeholder="Min. 8 karakter"
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Priv Key (AES)</span>
                <input
                  type="password"
                  value={liveV3PrivKey}
                  onChange={(e) => setLiveV3PrivKey(e.target.value)}
                  placeholder="Opsional"
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
            </>
          )}

          <label className={`block ${liveVersion === 'v2c' ? 'lg:col-span-2' : 'lg:col-span-1'}`}>
            <span className="text-xs font-medium text-slate-700">Base OID Walk</span>
            <input
              type="text"
              value={liveBaseOid}
              onChange={(e) => setLiveBaseOid(e.target.value)}
              placeholder="1.3.6.1.4.1.50224"
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <div className="flex items-end gap-2 lg:col-span-2">
            <button
              type="button"
              onClick={handleTestLive}
              disabled={testingLive || walkingLive}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap min-h-[38px]"
            >
              <Radio className="h-3.5 w-3.5" />
              {testingLive ? 'Menguji...' : 'Tes Koneksi'}
            </button>
            <button
              type="button"
              onClick={handleWalkLive}
              disabled={testingLive || walkingLive}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap min-h-[38px]"
            >
              <Play className="h-3.5 w-3.5 text-[#1D4ED8]" />
              {walkingLive ? 'Walking...' : 'Live Walk'}
            </button>
          </div>
        </div>

        {/* Live Test Feedback */}
        {liveTestResult && (
          <div
            className={`rounded-md border p-3.5 text-xs ${
              liveTestResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-slate-800'
                : 'border-red-200 bg-red-50 text-[#991B1B]'
            }`}
          >
            {liveTestResult.ok ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      Terhubung ke {liveTestResult.sysName} ({liveTestResult.latencyMs} ms)
                    </p>
                    <p className="mt-0.5 text-slate-700 font-mono">
                      {liveTestResult.sysDescr} · Uptime: {liveTestResult.uptimeLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRegisterTestedOlt}
                  className="inline-flex items-center gap-1 rounded-md bg-[#16A34A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#15803D] whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Simpan sebagai OLT Live
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <p>{liveTestResult.error}</p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* OLT Devices Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-slate-900">
            Perangkat OLT Terdaftar ({olts.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11.5px] font-semibold text-slate-600">
                <th className="py-2.5 px-5">Nama / Lokasi</th>
                <th className="py-2.5 px-3">Sumber</th>
                <th className="py-2.5 px-3">Vendor & Model</th>
                <th className="py-2.5 px-3">Endpoint SNMP</th>
                <th className="py-2.5 px-3 text-right">Port PON</th>
                <th className="py-2.5 px-3 text-right">Latensi</th>
                <th className="py-2.5 px-3 text-right">Uptime</th>
                <th className="py-2.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px]">
              {olts.map((olt) => {
                const isLive = olt.dataSource === 'live';
                return (
                  <tr key={olt.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900">{olt.name}</div>
                      <div className="text-xs text-slate-500">
                        {olt.location}
                        {olt.lastError && (
                          <span className="ml-2 text-[#DC2626]">({olt.lastError})</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-xs font-semibold">
                      <span className={isLive ? 'text-[#15803D]' : 'text-slate-500'}>
                        {isLive ? 'Live SNMP' : 'Simulasi'}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {olt.vendor} · {olt.tech}
                      </div>
                      <div className="font-mono text-xs text-slate-500">{olt.model}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono text-xs text-slate-800 tabular-nums">
                        {olt.ip}:{olt.snmpPort} ({olt.snmpVersion})
                      </div>
                      <div className="text-[11.5px] text-slate-500">
                        {olt.snmpVersion === 'v2c'
                          ? `Community: ${olt.community}`
                          : `User: ${olt.v3User ?? 'snmp_noc'}`}
                        {' · '}
                        <span className="font-mono tabular-nums">
                          {formatTimeOnly(olt.lastPollAt)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {olt.ponCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {Math.round(olt.latencyMs)} ms
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {formatUptime(olt.uptimeSec)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRunOltWalk(olt)}
                          disabled={walkingOltId === olt.id}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Play className="h-3 w-3 text-[#1D4ED8]" />
                          {walkingOltId === olt.id ? 'Scanning...' : isLive ? 'Live Walk' : 'SNMP Walk'}
                        </button>
                        {olts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteOlt(olt.id)}
                            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
                            title="Hapus OLT"
                            aria-label={`Hapus ${olt.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SNMP Walk Result Panel */}
      {(walkingOltId || walkResults) && (
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">
                Hasil {walkResults?.source === 'live' ? 'Live ' : 'Simulasi '}SNMP Walk
              </h2>
              {walkResults && (
                <p className="text-xs text-slate-500 font-mono">
                  {walkResults.oltName} · {walkResults.ip} · SNMP {walkResults.version} · Base{' '}
                  {walkResults.baseOid} · {walkResults.rows.length} OID terbaca
                </p>
              )}
            </div>
            {walkResults && (
              <button
                type="button"
                onClick={() => setWalkResults(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Tutup hasil SNMP Walk"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {walkingOltId ? (
            <div className="px-5 py-8 space-y-2">
              <div className="h-4 w-2/3 rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-1/2 rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : (
            walkResults && (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-50">
                    <tr className="border-b border-slate-200 text-[11.5px] font-semibold text-slate-600">
                      <th className="py-2 px-5">OID</th>
                      <th className="py-2 px-3">Label</th>
                      <th className="py-2 px-3 text-right">Nilai Mentah</th>
                      <th className="py-2 px-3">Hasil Decode</th>
                      <th className="py-2 px-5 text-right">Latensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {walkResults.rows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 px-5 text-center text-slate-500">
                          Tidak ada OID ditemukan pada branch ini. Coba ganti Base OID menjadi{' '}
                          <code className="font-mono text-slate-800">1.3.6.1.2.1.1</code>.
                        </td>
                      </tr>
                    ) : (
                      walkResults.rows.map((row) => (
                        <tr key={row.oid} className="hover:bg-slate-50/70">
                          <td className="py-2 px-5 font-mono text-slate-700 whitespace-nowrap">
                            {row.oid}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                            {row.label}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {row.rawValue}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#1D4ED8] whitespace-nowrap">
                            {row.decodedValue}
                          </td>
                          <td className="py-2 px-5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {row.latencyMs} ms
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )
          )}
        </section>
      )}

      {/* Vendor OID Reference */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              Profil Pemetaan OID per Vendor
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              Enterprise Root: {VENDOR_MIB_ROOT[oidVendorTab]}
            </p>
          </div>
          <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 self-start sm:self-auto">
            {(['HSGQ', 'C-Data', 'VSOL'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setOidVendorTab(v)}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  oidVendorTab === v
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11.5px] font-semibold text-slate-600">
                <th className="py-2.5 px-5">Grup</th>
                <th className="py-2.5 px-3">Nama Objek</th>
                <th className="py-2.5 px-3">OID</th>
                <th className="py-2.5 px-3">Tipe / Skala</th>
                <th className="py-2.5 px-5">Deskripsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {oidProfiles.map((entry) => (
                <tr key={entry.oid} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-5 font-medium text-slate-600 whitespace-nowrap">
                    {entry.group}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {entry.name}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                    {entry.oid}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                    {entry.dataType} · {entry.scale}
                  </td>
                  <td className="py-2.5 px-5 text-slate-600">{entry.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add OLT Modal */}
      {showAddForm && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setShowAddForm(false)} />
          <form
            onSubmit={handleSubmitOlt}
            className="relative z-10 w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-slate-900">Tambah Perangkat OLT</h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {formError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#B91C1C]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-slate-700">Mode Sumber Data</span>
                  <select
                    value={dataSource}
                    onChange={(e) => setDataSource(e.target.value as 'simulation' | 'live')}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="live">Live SNMP (Polling langsung ke IP OLT)</option>
                    <option value="simulation">Simulasi Data Real-Time</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Nama OLT</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: OLT-HSGQ-UTAMA"
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Lokasi / POP</span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: POP Utara · Jl. Kartini"
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Vendor OLT</span>
                  <select
                    value={vendor}
                    onChange={(e) => {
                      setVendor(e.target.value as OltVendor);
                      setModelIdx(0);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="HSGQ">HSGQ</option>
                    <option value="C-Data">C-Data</option>
                    <option value="VSOL">VSOL</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Model & Teknologi</span>
                  <select
                    value={modelIdx}
                    onChange={(e) => setModelIdx(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {VENDOR_MODELS[vendor].map((m, i) => (
                      <option key={m.model} value={i}>
                        {m.model} ({m.tech})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Alamat IP</span>
                  <input
                    type="text"
                    value={ip}
                    onChange={(e) => setIp(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Port</span>
                    <input
                      type="number"
                      value={snmpPort}
                      onChange={(e) => setSnmpPort(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Jml PON</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={ponCount}
                      onChange={(e) => setPonCount(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Versi SNMP</span>
                  <select
                    value={snmpVersion}
                    onChange={(e) => setSnmpVersion(e.target.value as SnmpVersion)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="v2c">SNMP v2c</option>
                    <option value="v3">SNMP v3</option>
                  </select>
                </label>

                {snmpVersion === 'v2c' ? (
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Community (RO)</span>
                    <input
                      type="text"
                      value={community}
                      onChange={(e) => setCommunity(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </label>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">SNMPv3 Username</span>
                    <input
                      type="text"
                      value={v3User}
                      onChange={(e) => setV3User(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
              >
                Simpan OLT
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
