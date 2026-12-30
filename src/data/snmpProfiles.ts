import { OltDevice, OltVendor, OntUnit, SnmpOidEntry, SnmpWalkResult } from '../types';

export const VENDOR_MIB_ROOT: Record<OltVendor, string> = {
  HSGQ: '.1.3.6.1.4.1.50224',
  'C-Data': '.1.3.6.1.4.1.3320',
  VSOL: '.1.3.6.1.4.1.37950',
};

export const VENDOR_MODELS: Record<OltVendor, { model: string; tech: 'EPON' | 'GPON' }[]> = {
  HSGQ: [
    { model: 'HSGQ-G04-GPON', tech: 'GPON' },
    { model: 'HSGQ-G08-GPON', tech: 'GPON' },
    { model: 'HSGQ-E04R-EPON', tech: 'EPON' },
  ],
  'C-Data': [
    { model: 'FD1108S-B1', tech: 'EPON' },
    { model: 'FD1608S-B0', tech: 'GPON' },
    { model: 'FD1604S-B1', tech: 'GPON' },
  ],
  VSOL: [
    { model: 'V1600G1-B', tech: 'GPON' },
    { model: 'V1600D4-DP', tech: 'EPON' },
    { model: 'V1600G0-B', tech: 'GPON' },
  ],
};

export function getVendorOidProfiles(vendor: OltVendor): SnmpOidEntry[] {
  const root = VENDOR_MIB_ROOT[vendor];

  const common: SnmpOidEntry[] = [
    {
      oid: '.1.3.6.1.2.1.1.5.0',
      name: 'sysName',
      group: 'MIB-II',
      access: 'RO',
      dataType: 'OCTET STRING',
      scale: '1:1',
      description: 'Nama host perangkat OLT yang terdaftar',
    },
    {
      oid: '.1.3.6.1.2.1.1.3.0',
      name: 'sysUpTime',
      group: 'MIB-II',
      access: 'RO',
      dataType: 'TimeTicks',
      scale: '0.01 dtk',
      description: 'Durasi aktif sistem sejak boot terakhir',
    },
    {
      oid: '.1.3.6.1.2.1.31.1.1.1.6',
      name: 'ifHCInOctets',
      group: 'Traffic',
      access: 'RO',
      dataType: 'Counter64',
      scale: 'bytes',
      description: 'Total byte trafik masuk (upstream) 64-bit per port',
    },
    {
      oid: '.1.3.6.1.2.1.31.1.1.1.10',
      name: 'ifHCOutOctets',
      group: 'Traffic',
      access: 'RO',
      dataType: 'Counter64',
      scale: 'bytes',
      description: 'Total byte trafik keluar (downstream) 64-bit per port',
    },
  ];

  if (vendor === 'HSGQ') {
    return [
      ...common,
      {
        oid: `${root}.3.12.1.2`,
        name: 'hsgqPonSfpTemperature',
        group: 'OLT DDM',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (°C)',
        description: 'Suhu modul transceiver SFP pada masing-masing port PON',
      },
      {
        oid: `${root}.3.12.1.4`,
        name: 'hsgqPonTxPower',
        group: 'OLT DDM',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 100 (dBm)',
        description: 'Daya pancar optik (Tx) port GPON/EPON OLT',
      },
      {
        oid: `${root}.3.12.2.1.5`,
        name: 'hsgqOnuAuthStatus',
        group: 'ONU Status',
        access: 'RO',
        dataType: 'INTEGER',
        scale: '1=online, 2=los, 3=dying_gasp, 4=offline',
        description: 'Status operasional & registrasi ONT pada OLT HSGQ',
      },
      {
        oid: `${root}.3.12.2.1.8`,
        name: 'hsgqOnuLastDownCause',
        group: 'ONU Status',
        access: 'RO',
        dataType: 'OCTET STRING',
        scale: 'enum',
        description: 'Penyebab deregistrasi terakhir (LOS, Dying Gasp, Reboot)',
      },
      {
        oid: `${root}.3.12.3.1.4`,
        name: 'hsgqOnuRxOpticalPower',
        group: 'ONU Optical',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (dBm)',
        description: 'Daya optik diterima (Rx redaman) pada sisi ONT',
      },
      {
        oid: `${root}.3.12.3.1.5`,
        name: 'hsgqOnuTxOpticalPower',
        group: 'ONU Optical',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (dBm)',
        description: 'Daya optik dipancarkan (Tx) dari transceiver ONT',
      },
    ];
  }

  if (vendor === 'C-Data') {
    return [
      ...common,
      {
        oid: `${root}.101.6.1.1.3`,
        name: 'cdataPonTransceiverTemp',
        group: 'OLT DDM',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (°C)',
        description: 'Suhu kerja modul SFP OLT seri FD11xx / FD16xx',
      },
      {
        oid: `${root}.101.6.1.1.6`,
        name: 'cdataPonTxPowerDbm',
        group: 'OLT DDM',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (dBm)',
        description: 'Output daya optik Tx pada port PON C-Data',
      },
      {
        oid: `${root}.101.10.1.1.6`,
        name: 'cdataOnuOpStatus',
        group: 'ONU Status',
        access: 'RO',
        dataType: 'INTEGER',
        scale: '1=online, 2=offline, 3=los',
        description: 'Status link aktif ONU (EPON/GPON) per LLID/ONU-ID',
      },
      {
        oid: `${root}.101.10.1.1.11`,
        name: 'cdataOnuDeregReason',
        group: 'ONU Status',
        access: 'RO',
        dataType: 'INTEGER',
        scale: 'enum',
        description: 'Kode alasan offline terakhir (Dying Gasp / Wire Down / Power Off)',
      },
      {
        oid: `${root}.101.108.1.3`,
        name: 'cdataOnuRxPower',
        group: 'ONU Optical',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (dBm)',
        description: 'Nilai redaman optik Rx yang diterima ONU pelanggan',
      },
      {
        oid: `${root}.101.108.1.2`,
        name: 'cdataOnuTxPower',
        group: 'ONU Optical',
        access: 'RO',
        dataType: 'Integer32',
        scale: '÷ 10 (dBm)',
        description: 'Nilai daya pancar optik Tx dari ONU menuju OLT',
      },
    ];
  }

  // VSOL
  return [
    ...common,
    {
      oid: `${root}.1.1.5.1.1.2`,
      name: 'vsolPonTemp',
      group: 'OLT DDM',
      access: 'RO',
      dataType: 'Integer32',
      scale: '÷ 10 (°C)',
      description: 'Temperatur optik transceiver SFP seri VSOL V1600',
    },
    {
      oid: `${root}.1.1.5.1.1.5`,
      name: 'vsolPonTxPower',
      group: 'OLT DDM',
      access: 'RO',
      dataType: 'Integer32',
      scale: '÷ 10 (dBm)',
      description: 'Daya optik Tx pada port GPON/EPON VSOL',
    },
    {
      oid: `${root}.1.1.5.12.1.1.5`,
      name: 'vsolOnuStatus',
      group: 'ONU Status',
      access: 'RO',
      dataType: 'INTEGER',
      scale: '1=online, 2=los, 3=dying_gasp',
      description: 'Status registrasi dan koneksi fisik ONU VSOL',
    },
    {
      oid: `${root}.1.1.5.12.1.1.12`,
      name: 'vsolOnuLastOffReason',
      group: 'ONU Status',
      access: 'RO',
      dataType: 'OCTET STRING',
      scale: 'enum',
      description: 'Alasan terputus terakhir pada ONU VSOL',
    },
    {
      oid: `${root}.1.1.5.12.2.1.8`,
      name: 'vsolOnuRxPower',
      group: 'ONU Optical',
      access: 'RO',
      dataType: 'Integer32',
      scale: '÷ 10 (dBm)',
      description: 'Pembacaan daya terima optik (Rx dBm) ONU jarak jauh',
    },
    {
      oid: `${root}.1.1.5.12.2.1.9`,
      name: 'vsolOnuTxPower',
      group: 'ONU Optical',
      access: 'RO',
      dataType: 'Integer32',
      scale: '÷ 10 (dBm)',
      description: 'Pembacaan daya pancar optik (Tx dBm) ONU',
    },
  ];
}

export function buildSimulatedSnmpWalk(olt: OltDevice, onts: OntUnit[]): SnmpWalkResult[] {
  const root = VENDOR_MIB_ROOT[olt.vendor];
  const sampleOnts = onts.filter((o) => o.oltId === olt.id).slice(0, 6);
  const baseLatency = Math.max(4, Math.round(olt.latencyMs));

  const results: SnmpWalkResult[] = [
    {
      oid: '.1.3.6.1.2.1.1.5.0',
      label: 'sysName',
      rawValue: `"${olt.name}"`,
      decodedValue: olt.name,
      latencyMs: baseLatency + 1,
    },
    {
      oid: '.1.3.6.1.2.1.1.1.0',
      label: 'sysDescr',
      rawValue: `"${olt.vendor} ${olt.model} FW ${olt.firmware}"`,
      decodedValue: `${olt.vendor} ${olt.model} (${olt.tech})`,
      latencyMs: baseLatency + 3,
    },
    {
      oid: '.1.3.6.1.2.1.1.3.0',
      label: 'sysUpTime',
      rawValue: String(olt.uptimeSec * 100),
      decodedValue: `${Math.floor(olt.uptimeSec / 86400)} hari ${Math.floor((olt.uptimeSec % 86400) / 3600)} jam`,
      latencyMs: baseLatency + 2,
    },
    {
      oid: `${root}.ddm.temp.0`,
      label: 'oltSfpTemp',
      rawValue: String(Math.round(olt.temperature * 10)),
      decodedValue: `${olt.temperature.toFixed(1)} °C`,
      latencyMs: baseLatency + 5,
    },
  ];

  const rxBase =
    olt.vendor === 'HSGQ'
      ? `${root}.3.12.3.1.4`
      : olt.vendor === 'C-Data'
        ? `${root}.101.108.1.3`
        : `${root}.1.1.5.12.2.1.8`;

  const statusBase =
    olt.vendor === 'HSGQ'
      ? `${root}.3.12.2.1.5`
      : olt.vendor === 'C-Data'
        ? `${root}.101.10.1.1.6`
        : `${root}.1.1.5.12.1.1.5`;

  sampleOnts.forEach((ont, idx) => {
    const statusCode =
      ont.status === 'online' || ont.status === 'warning'
        ? 1
        : ont.status === 'los'
          ? 2
          : ont.status === 'dying_gasp'
            ? 3
            : 4;
    const rawRx = ont.status === 'los' || ont.status === 'offline' ? -400 : Math.round(ont.rxDbm * 10);

    results.push({
      oid: `${statusBase}.1.${ont.onuIndex}`,
      label: `onuStatus[${ont.ponName}:${ont.onuIndex}]`,
      rawValue: String(statusCode),
      decodedValue: `${ont.status.toUpperCase()} (${ont.customerName})`,
      latencyMs: baseLatency + 4 + idx * 2,
    });

    results.push({
      oid: `${rxBase}.1.${ont.onuIndex}`,
      label: `onuRxPower[${ont.ponName}:${ont.onuIndex}]`,
      rawValue: String(rawRx),
      decodedValue:
        ont.status === 'los' || ont.status === 'offline' ? 'No Signal (-40.0 dBm)' : `${ont.rxDbm.toFixed(2)} dBm`,
      latencyMs: baseLatency + 6 + idx * 2,
    });
  });

  return results;
}
