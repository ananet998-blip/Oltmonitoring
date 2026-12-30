import React, { useMemo, useState } from 'react';
import { Play, Plus, Trash2, X } from 'lucide-react';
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
import { formatTimeOnly, formatUptime } from '../utils/format';

interface SnmpViewProps {
  olts: OltDevice[];
  onts: OntUnit[];
  onAddOlt: (olt: OltDevice) => void;
  onDeleteOlt: (oltId: string) => void;
}

export function SnmpView({ olts, onts, onAddOlt, onDeleteOlt }: SnmpViewProps) {
  const [oidVendorTab, setOidVendorTab] = useState<OltVendor>('HSGQ');
  const [walkingOltId, setWalkingOltId] = useState<string | null>(null);
  const [walkResults, setWalkResults] = useState<{
    oltName: string;
    ip: string;
    version: SnmpVersion;
    rows: SnmpWalkResult[];
  } | null>(null);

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
  const [formError, setFormError] = useState('');

  const oidProfiles = useMemo(() => getVendorOidProfiles(oidVendorTab), [oidVendorTab]);

  const handleRunWalk = (olt: OltDevice) => {
    setWalkingOltId(olt.id);
    setWalkResults(null);
    window.setTimeout(() => {
      setWalkResults({
        oltName: olt.name,
        ip: olt.ip,
        version: olt.snmpVersion,
        rows: buildSimulatedSnmpWalk(olt, onts),
      });
      setWalkingOltId(null);
    }, 450);
  };

  const handleSubmitOlt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Nama OLT wajib diisi.');
      return;
    }
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip.trim())) {
      setFormError('Format alamat IP tidak valid (contoh: 10.10.1.14).');
      return;
    }
    setFormError('');

    const modelSpec = VENDOR_MODELS[vendor][modelIdx] ?? VENDOR_MODELS[vendor][0];
    const newOlt: OltDevice = {
      id: `olt-${vendor.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`,
      name: name.trim().toUpperCase(),
      location: location.trim() || 'POP Baru',
      ip: ip.trim(),
      snmpPort: Number(snmpPort) || 161,
      snmpVersion,
      community: snmpVersion === 'v2c' ? community.trim() || 'public' : 'authPriv',
      v3User: snmpVersion === 'v3' ? v3User.trim() || 'snmp_noc' : undefined,
      vendor,
      tech: modelSpec.tech as PonTech,
      model: modelSpec.model,
      ponCount: Math.max(1, Math.min(16, Number(ponCount) || 4)),
      status: 'online',
      cpuUsage: 26,
      memUsage: 44,
      temperature: 43.5,
      uptimeSec: 1200,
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
            Mode simulasi aktif · Konfigurasi OLT HSGQ, C-Data, dan VSOL serta uji pembacaan OID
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
                <th className="py-2.5 px-3">Vendor & Model</th>
                <th className="py-2.5 px-3">Endpoint SNMP</th>
                <th className="py-2.5 px-3 text-right">Port PON</th>
                <th className="py-2.5 px-3 text-right">CPU / RAM</th>
                <th className="py-2.5 px-3 text-right">Uptime</th>
                <th className="py-2.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px]">
              {olts.map((olt) => (
                <tr key={olt.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-semibold text-slate-900">{olt.name}</div>
                    <div className="text-xs text-slate-500">{olt.location}</div>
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
                      {olt.snmpVersion === 'v2c' ? `Community: ${olt.community}` : `User: ${olt.v3User ?? 'snmp_noc'}`}
                      {' · '}
                      <span className="font-mono tabular-nums">{formatTimeOnly(olt.lastPollAt)}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {olt.ponCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {Math.round(olt.cpuUsage)}% / {Math.round(olt.memUsage)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {formatUptime(olt.uptimeSec)}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRunWalk(olt)}
                        disabled={walkingOltId === olt.id}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Play className="h-3 w-3 text-[#1D4ED8]" />
                        {walkingOltId === olt.id ? 'Scanning...' : 'SNMP Walk'}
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
              ))}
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
                Hasil Simulasi SNMP Walk
              </h2>
              {walkResults && (
                <p className="text-xs text-slate-500 font-mono">
                  {walkResults.oltName} · {walkResults.ip} · SNMP {walkResults.version} ·{' '}
                  {walkResults.rows.length} OID terbaca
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
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11.5px] font-semibold text-slate-600">
                      <th className="py-2 px-5">OID</th>
                      <th className="py-2 px-3">Label</th>
                      <th className="py-2 px-3 text-right">Nilai Mentah</th>
                      <th className="py-2 px-3">Hasil Decode</th>
                      <th className="py-2 px-5 text-right">Latensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {walkResults.rows.map((row) => (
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
                    ))}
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
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setShowAddForm(false)}
          />
          <form
            onSubmit={handleSubmitOlt}
            className="relative z-10 w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Tambah Perangkat OLT (Simulasi SNMP)
              </h2>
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
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Nama OLT</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: OLT-POP-UTARA"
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
