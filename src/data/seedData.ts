import {
  AlertEvent,
  AlertRule,
  OltDevice,
  OntStatus,
  OntUnit,
  PonPort,
  ReportSchedule,
  ReportSnapshot,
  TrafficPoint,
} from '../types';

export const DEFAULT_ALERT_RULE: AlertRule = {
  rxWarningDbm: -24.5,
  rxCriticalDbm: -27.0,
  sfpTempWarningC: 60,
  sfpTempCriticalC: 68,
  massLosThreshold: 3,
  soundEnabled: true,
  repeatCriticalSound: false,
};

export const INITIAL_OLTS: OltDevice[] = [
  {
    id: 'olt-hsgq-01',
    name: 'OLT-POP-PUSAT',
    location: 'POP Pusat · Jl. Merdeka No. 18',
    ip: '10.10.1.11',
    snmpPort: 161,
    snmpVersion: 'v2c',
    community: 'aswnet_ro',
    vendor: 'HSGQ',
    tech: 'GPON',
    model: 'HSGQ-G04-GPON',
    ponCount: 4,
    status: 'online',
    cpuUsage: 34,
    memUsage: 52,
    temperature: 46.2,
    uptimeSec: 42 * 86400 + 11 * 3600 + 2400,
    pollIntervalSec: 5,
    lastPollAt: new Date().toISOString(),
    latencyMs: 6,
    firmware: 'V2.3.8R',
  },
  {
    id: 'olt-cdata-01',
    name: 'OLT-POP-BARAT',
    location: 'POP Barat · Kec. Sukamaju',
    ip: '10.10.1.12',
    snmpPort: 161,
    snmpVersion: 'v2c',
    community: 'aswnet_ro',
    vendor: 'C-Data',
    tech: 'EPON',
    model: 'FD1108S-B1',
    ponCount: 4,
    status: 'online',
    cpuUsage: 41,
    memUsage: 58,
    temperature: 49.5,
    uptimeSec: 27 * 86400 + 6 * 3600 + 910,
    pollIntervalSec: 5,
    lastPollAt: new Date().toISOString(),
    latencyMs: 9,
    firmware: 'V3.1.4',
  },
  {
    id: 'olt-vsol-01',
    name: 'OLT-POP-TIMUR',
    location: 'POP Timur · Kawasan Industri',
    ip: '10.10.1.13',
    snmpPort: 161,
    snmpVersion: 'v3',
    community: 'authPriv',
    v3User: 'snmp_noc',
    vendor: 'VSOL',
    tech: 'GPON',
    model: 'V1600G1-B',
    ponCount: 4,
    status: 'degraded',
    cpuUsage: 54,
    memUsage: 66,
    temperature: 61.4,
    uptimeSec: 15 * 86400 + 19 * 3600 + 300,
    pollIntervalSec: 5,
    lastPollAt: new Date().toISOString(),
    latencyMs: 14,
    firmware: 'V2.03.65',
  },
];

export function createPonPortsForOlt(olt: OltDevice): PonPort[] {
  const ports: PonPort[] = [];
  for (let i = 1; i <= olt.ponCount; i++) {
    ports.push({
      id: `${olt.id}-pon-${i}`,
      oltId: olt.id,
      name: `${olt.tech} 0/${i}`,
      index: i,
      maxOnt: olt.tech === 'GPON' ? 128 : 64,
      txPowerDbm: Number((4.8 + (i % 3) * 0.4).toFixed(2)),
      downstreamMbps: 240 + ((i * 73) % 340),
      upstreamMbps: 75 + ((i * 31) % 140),
      temperature: Number((olt.temperature - 1.5 + (i % 3) * 1.1).toFixed(1)),
    });
  }
  return ports;
}

export const INITIAL_PONS: PonPort[] = INITIAL_OLTS.flatMap(createPonPortsForOlt);

const CUSTOMER_POOL = [
  'Klinik Sehat Mandiri',
  'Warung Kopi Nusantara',
  'Perum Griya Asri A-04',
  'Perum Griya Asri B-12',
  'Kantor Kelurahan Sukamaju',
  'Minimarket Berkah Jaya',
  'SMK Negeri 2 Harapan',
  'Bengkel Motor Sentosa',
  'Apotek Farma Utama',
  'Hotel Bintang Selatan',
  'Ruko Niaga Blok C-07',
  'Studio Foto Cahaya',
  'Laundry Bersih Express',
  'Cluster Melati No. 08',
  'Cluster Melati No. 19',
  'Cluster Melati No. 23',
  'Percetakan Grafika Prima',
  'Toko Bangunan Maju',
  'Rumah Bpk. Hendra Wijaya',
  'Rumah Ibu Sari Lestari',
  'Rumah Bpk. Budi Santoso',
  'Rumah Bpk. Agus Pratama',
  'Rumah Ibu Dewi Rahma',
  'Rumah Bpk. Rizky Kurnia',
  'Kantor Desa Mekarsari',
  'Gudang Logistik Timur',
  'PT Sinar Mandiri Teknika',
  'CV Karya Abadi Putra',
  'Restoran Rasa Sunda',
  'Kafe Taman Kota',
  'Salon Cantik Alami',
  'Klinik Gigi Senyum',
  'SPBU 34.40212 Kantor',
  'Pesantren Al-Hidayah',
  'TK Tunas Bangsa',
  'Puskesmas Pembantu Barat',
  'Toko Elektronik Sinar',
  'Dealer Mobil Utama',
  'Koperasi Simpan Pinjam',
  'Rumah Bpk. Dedi Mulyadi',
  'Rumah Ibu Rina Marlina',
  'Rumah Bpk. Fajar Nugroho',
  'Rumah Bpk. Arif Hidayat',
  'Rumah Ibu Maya Sari',
  'Rumah Bpk. Wahyu Utomo',
  'Wisma Tamu Permata',
  'Gym Fit Center',
  'Optik Terang Jaya',
];

const AREAS = [
  'Pusat Kota',
  'Sukamaju',
  'Mekarsari',
  'Griya Asri',
  'Kawasan Industri',
  'Taman Kota',
];

const ONT_MODELS = {
  HSGQ: ['HSGQ-X110W', 'HSGQ-G104DW', 'HSGQ-X400AC'],
  'C-Data': ['FD512XW-R460', 'FD511G-X', 'FD602GW'],
  VSOL: ['HG3232N', 'V2802RW', 'HG3221D'],
};

function makeTimeLabel(minutesAgo: number): string {
  const d = new Date(Date.now() - minutesAgo * 60000);
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function makeSerialOrMac(vendor: OltDevice['vendor'], tech: OltDevice['tech'], seed: number): string {
  const hex = (n: number, len = 2) => n.toString(16).toUpperCase().padStart(len, '0');
  if (tech === 'EPON') {
    return `E4:${hex((seed * 17) % 256)}:${hex((seed * 31) % 256)}:${hex((seed * 13) % 256)}:${hex((seed * 7) % 256)}:${hex((seed * 29) % 256)}`;
  }
  const prefix = vendor === 'HSGQ' ? 'HSGQ' : vendor === 'VSOL' ? 'VSOL' : 'CDAT';
  return `${prefix}${hex((seed * 5231) % 0xffff, 4)}${hex((seed * 997) % 0xffff, 4)}`;
}

function buildInitialOnts(): OntUnit[] {
  const units: OntUnit[] = [];
  let globalIdx = 1;

  INITIAL_PONS.forEach((pon, ponPos) => {
    const olt = INITIAL_OLTS.find((o) => o.id === pon.oltId)!;
    const countPerPon = 4;

    for (let j = 1; j <= countPerPon; j++) {
      const id = `ont-${globalIdx}`;
      const customerName = CUSTOMER_POOL[(globalIdx - 1) % CUSTOMER_POOL.length];
      const area = AREAS[(ponPos + j) % AREAS.length];
      const models = ONT_MODELS[olt.vendor];
      const model = models[(globalIdx + j) % models.length];

      // Deterministic status distribution for realistic initial telemetry
      let status: OntStatus = 'online';
      let rxDbm = Number((-17.2 - ((globalIdx * 7) % 62) / 10).toFixed(2));
      let txDbm = Number((2.0 + ((globalIdx * 3) % 14) / 10).toFixed(2));
      let lastReason = 'Normal Operation';
      let uptimeSec = ((globalIdx * 13) % 35) * 86400 + ((globalIdx * 5) % 24) * 3600 + 840;
      let lastOfflineAt: string | undefined;

      if (globalIdx === 7 || globalIdx === 23 || globalIdx === 41) {
        status = 'los';
        rxDbm = -40.0;
        txDbm = -40.0;
        lastReason = 'LOS (Fiber Cut)';
        uptimeSec = 0;
        lastOfflineAt = new Date(Date.now() - ((globalIdx % 5) + 1) * 18 * 60000).toISOString();
      } else if (globalIdx === 14 || globalIdx === 39) {
        status = 'dying_gasp';
        rxDbm = -40.0;
        txDbm = -40.0;
        lastReason = 'Dying Gasp (Listrik Padam)';
        uptimeSec = 0;
        lastOfflineAt = new Date(Date.now() - 42 * 60000).toISOString();
      } else if (globalIdx === 11 || globalIdx === 28 || globalIdx === 35 || globalIdx === 44) {
        status = 'warning';
        rxDbm = Number((-25.1 - (globalIdx % 16) / 10).toFixed(2));
        lastReason = 'Redaman Optik Tinggi';
      } else if (globalIdx === 19) {
        status = 'offline';
        rxDbm = -40.0;
        txDbm = -40.0;
        lastReason = 'Admin Reboot / Power Off';
        uptimeSec = 0;
        lastOfflineAt = new Date(Date.now() - 3 * 3600000).toISOString();
      }

      const history = Array.from({ length: 24 }, (_, k) => {
        const minAgo = (23 - k) * 5;
        const drift = Math.sin((k + globalIdx) * 0.45) * 0.35;
        const histRx =
          status === 'los' || status === 'dying_gasp' || status === 'offline'
            ? k < 18
              ? Number((-20.1 + drift).toFixed(2))
              : -40.0
            : Number((rxDbm + drift).toFixed(2));
        const histTx =
          status === 'los' || status === 'dying_gasp' || status === 'offline'
            ? k < 18
              ? 2.4
              : -40.0
            : Number((txDbm + drift * 0.2).toFixed(2));
        return {
          time: makeTimeLabel(minAgo),
          rxDbm: histRx,
          txDbm: histTx,
        };
      });

      const events = [
        {
          id: `${id}-ev-1`,
          timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
          event:
            status === 'online'
              ? 'Polling SNMP Sukses'
              : status === 'warning'
                ? 'Peringatan Redaman'
                : status === 'los'
                  ? 'LOS Terdeteksi'
                  : status === 'dying_gasp'
                    ? 'Dying Gasp'
                    : 'ONT Offline',
          detail:
            status === 'online' || status === 'warning'
              ? `Rx ${rxDbm.toFixed(2)} dBm · Tx ${txDbm.toFixed(2)} dBm`
              : `Penyebab terakhir: ${lastReason}`,
        },
        {
          id: `${id}-ev-2`,
          timestamp: new Date(Date.now() - 6 * 3600000).toISOString(),
          event: 'Registrasi PON',
          detail: `Terhubung ke ${olt.name} (${pon.name}) · Jarak ${(0.6 + ((globalIdx * 19) % 45) / 10).toFixed(1)} km`,
        },
      ];

      units.push({
        id,
        oltId: olt.id,
        ponId: pon.id,
        ponName: pon.name,
        onuIndex: j,
        customerName,
        area,
        snOrMac: makeSerialOrMac(olt.vendor, olt.tech, globalIdx),
        model,
        status,
        rxDbm,
        txDbm,
        temperature: Number((39 + ((globalIdx * 11) % 18) * 0.7).toFixed(1)),
        voltage: Number((3.26 + ((globalIdx * 3) % 8) * 0.01).toFixed(2)),
        distanceKm: Number((0.6 + ((globalIdx * 19) % 45) / 10).toFixed(1)),
        uptimeSec,
        lastReason,
        lastSeenAt: new Date().toISOString(),
        lastOfflineAt,
        downMbps: status === 'online' || status === 'warning' ? 12 + ((globalIdx * 17) % 85) : 0,
        upMbps: status === 'online' || status === 'warning' ? 4 + ((globalIdx * 7) % 32) : 0,
        history,
        events,
      });

      globalIdx++;
    }
  });

  return units;
}

export const INITIAL_ONTS: OntUnit[] = buildInitialOnts();

export function buildInitialTrafficSeries(onts: OntUnit[], pons: PonPort[]): TrafficPoint[] {
  const baseDown = pons.reduce((s, p) => s + p.downstreamMbps, 0);
  const baseUp = pons.reduce((s, p) => s + p.upstreamMbps, 0);
  const activeOnts = onts.filter((o) => o.status === 'online' || o.status === 'warning');
  const baseRx =
    activeOnts.length > 0
      ? activeOnts.reduce((s, o) => s + o.rxDbm, 0) / activeOnts.length
      : -20.5;

  return Array.from({ length: 20 }, (_, i) => {
    const wave = Math.sin(i * 0.55) * 180 + Math.cos(i * 0.3) * 95;
    return {
      time: makeTimeLabel((19 - i) * 3),
      downstreamMbps: Math.max(400, Math.round(baseDown + wave)),
      upstreamMbps: Math.max(150, Math.round(baseUp + wave * 0.35)),
      avgRxDbm: Number((baseRx + Math.sin(i * 0.4) * 0.25).toFixed(2)),
      onlineCount: Math.max(1, activeOnts.length - (i % 7 === 0 ? 1 : 0)),
    };
  });
}

export const INITIAL_TRAFFIC_SERIES: TrafficPoint[] = buildInitialTrafficSeries(
  INITIAL_ONTS,
  INITIAL_PONS
);

export const INITIAL_ALERTS: AlertEvent[] = [
  {
    id: 'alt-seed-1',
    severity: 'critical',
    category: 'LOS',
    title: `LOS terdeteksi pada ${INITIAL_ONTS.find((o) => o.id === 'ont-7')?.customerName ?? 'SMK Negeri 2 Harapan'}`,
    message: 'Kabel drop optik terindikasi putus (No Signal / -40.0 dBm). Segera periksa jalur ODP.',
    oltId: 'olt-hsgq-01',
    oltName: 'OLT-POP-PUSAT',
    ontId: 'ont-7',
    ontLabel: INITIAL_ONTS.find((o) => o.id === 'ont-7')?.customerName ?? 'SMK Negeri 2 Harapan',
    ponName: INITIAL_ONTS.find((o) => o.id === 'ont-7')?.ponName ?? 'GPON 0/2',
    metricValue: '-40.00 dBm',
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
    state: 'active',
  },
  {
    id: 'alt-seed-2',
    severity: 'critical',
    category: 'LOS',
    title: `LOS terdeteksi pada ${INITIAL_ONTS.find((o) => o.id === 'ont-23')?.customerName ?? 'Rumah Ibu Dewi Rahma'}`,
    message: `ONT kehilangan sinyal optik pada port ${INITIAL_ONTS.find((o) => o.id === 'ont-23')?.ponName ?? 'EPON 0/2'} di OLT-POP-BARAT.`,
    oltId: 'olt-cdata-01',
    oltName: 'OLT-POP-BARAT',
    ontId: 'ont-23',
    ontLabel: INITIAL_ONTS.find((o) => o.id === 'ont-23')?.customerName ?? 'Rumah Ibu Dewi Rahma',
    ponName: INITIAL_ONTS.find((o) => o.id === 'ont-23')?.ponName ?? 'EPON 0/2',
    metricValue: '-40.00 dBm',
    createdAt: new Date(Date.now() - 19 * 60000).toISOString(),
    state: 'active',
  },
  {
    id: 'alt-seed-3',
    severity: 'warning',
    category: 'Suhu SFP Tinggi',
    title: 'Suhu SFP OLT-POP-TIMUR melampaui ambang 60 °C',
    message: 'Suhu perangkat tercatat 61.4 °C. Periksa ventilasi rak dan kipas pendingin POP Timur.',
    oltId: 'olt-vsol-01',
    oltName: 'OLT-POP-TIMUR',
    metricValue: '61.4 °C',
    createdAt: new Date(Date.now() - 34 * 60000).toISOString(),
    state: 'active',
  },
  {
    id: 'alt-seed-4',
    severity: 'warning',
    category: 'Redaman Tinggi',
    title: 'Redaman optik tinggi pada Ruko Niaga Blok C-07',
    message: 'Daya terima Rx melemah melewati ambang -24.5 dBm. Potensi konektor kotor atau bending.',
    oltId: 'olt-hsgq-01',
    oltName: 'OLT-POP-PUSAT',
    ontId: 'ont-11',
    ontLabel: 'Ruko Niaga Blok C-07',
    ponName: 'GPON 0/3',
    metricValue: '-26.20 dBm',
    createdAt: new Date(Date.now() - 52 * 60000).toISOString(),
    state: 'acknowledged',
    acknowledgedAt: new Date(Date.now() - 40 * 60000).toISOString(),
    acknowledgedBy: 'Admin NOC',
    note: 'Tiket teknisi lapangan #TK-2041 sudah diteruskan.',
  },
  {
    id: 'alt-seed-5',
    severity: 'info',
    category: 'Dying Gasp',
    title: 'Dying Gasp terdeteksi di Cluster Melati No. 08',
    message: 'Kemungkinan pemadaman listrik lokal pada sisi pelanggan.',
    oltId: 'olt-hsgq-01',
    oltName: 'OLT-POP-PUSAT',
    ontId: 'ont-14',
    ontLabel: 'Cluster Melati No. 08',
    ponName: 'GPON 0/4',
    metricValue: 'Power Off',
    createdAt: new Date(Date.now() - 75 * 60000).toISOString(),
    state: 'acknowledged',
    acknowledgedAt: new Date(Date.now() - 60 * 60000).toISOString(),
    acknowledgedBy: 'Admin NOC',
  },
];

export const INITIAL_SCHEDULES: ReportSchedule[] = [
  {
    id: 'sch-1',
    name: 'Laporan Kesehatan Optik Harian',
    type: 'kesehatan-optik',
    frequency: 'Harian',
    scopeOltId: 'all',
    enabled: true,
    nextRunAt: new Date(Date.now() + 14 * 3600000).toISOString(),
    lastRunAt: new Date(Date.now() - 10 * 3600000).toISOString(),
  },
  {
    id: 'sch-2',
    name: 'Rekap Downtime & LOS Mingguan',
    type: 'downtime-los',
    frequency: 'Mingguan',
    scopeOltId: 'all',
    enabled: true,
    nextRunAt: new Date(Date.now() + 4 * 86400000).toISOString(),
    lastRunAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: 'sch-3',
    name: 'Audit Utilisasi Port PON Bulanan',
    type: 'utilisasi-pon',
    frequency: 'Bulanan',
    scopeOltId: 'olt-hsgq-01',
    enabled: false,
    nextRunAt: new Date(Date.now() + 12 * 86400000).toISOString(),
  },
];

export function generateReportSnapshot(params: {
  title: string;
  type: ReportSnapshot['type'];
  frequency: ReportSnapshot['frequency'];
  scopeOltId: string;
  olts: OltDevice[];
  onts: OntUnit[];
  pons: PonPort[];
  alerts: AlertEvent[];
}): ReportSnapshot {
  const { title, type, frequency, scopeOltId, olts, onts, pons, alerts } = params;
  const scopedOlts = scopeOltId === 'all' ? olts : olts.filter((o) => o.id === scopeOltId);
  const oltIds = new Set(scopedOlts.map((o) => o.id));
  const scopedOnts = onts.filter((o) => oltIds.has(o.oltId));
  const scopedPons = pons.filter((p) => oltIds.has(p.oltId));
  const oltMap = new Map(olts.map((o) => [o.id, o]));

  const onlineOnt = scopedOnts.filter((o) => o.status === 'online').length;
  const warningOnt = scopedOnts.filter((o) => o.status === 'warning').length;
  const criticalOnt = scopedOnts.filter(
    (o) => o.status === 'los' || o.status === 'dying_gasp' || o.status === 'offline'
  ).length;
  const activeSignals = scopedOnts.filter((o) => o.status === 'online' || o.status === 'warning');
  const avgRxDbm =
    activeSignals.length > 0
      ? Number((activeSignals.reduce((s, o) => s + o.rxDbm, 0) / activeSignals.length).toFixed(2))
      : -40.0;

  const availabilityPct =
    scopedOnts.length > 0
      ? Number((((onlineOnt + warningOnt) / scopedOnts.length) * 100).toFixed(1))
      : 0;

  const vendorBreakdown = (['HSGQ', 'C-Data', 'VSOL'] as const)
    .map((vendor) => {
      const vOltIds = new Set(scopedOlts.filter((o) => o.vendor === vendor).map((o) => o.id));
      const vOnts = scopedOnts.filter((o) => vOltIds.has(o.oltId));
      if (vOnts.length === 0) return null;
      const vOnline = vOnts.filter((o) => o.status === 'online' || o.status === 'warning');
      return {
        vendor,
        total: vOnts.length,
        online: vOnline.length,
        avgRx:
          vOnline.length > 0
            ? Number((vOnline.reduce((s, o) => s + o.rxDbm, 0) / vOnline.length).toFixed(2))
            : -40.0,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const toRow = (o: OntUnit) => ({
    customerName: o.customerName,
    oltName: oltMap.get(o.oltId)?.name ?? o.oltId,
    ponName: o.ponName,
    snOrMac: o.snOrMac,
    status: o.status,
    rxDbm: o.rxDbm,
    txDbm: o.txDbm,
    distanceKm: o.distanceKm,
    lastReason: o.lastReason,
  });

  const criticalRows = scopedOnts
    .filter((o) => o.status !== 'online')
    .sort((a, b) => a.rxDbm - b.rxDbm)
    .map(toRow);

  const scopeLabel =
    scopeOltId === 'all' ? 'Semua OLT (HSGQ, C-Data, VSOL)' : scopedOlts[0]?.name ?? scopeOltId;

  return {
    id: `rpt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    type,
    frequency,
    scopeLabel,
    generatedAt: new Date().toISOString(),
    summary: {
      totalOnt: scopedOnts.length,
      onlineOnt,
      warningOnt,
      criticalOnt,
      availabilityPct,
      avgRxDbm,
      totalDownMbps: Math.round(scopedPons.reduce((s, p) => s + p.downstreamMbps, 0)),
      totalUpMbps: Math.round(scopedPons.reduce((s, p) => s + p.upstreamMbps, 0)),
      activeAlerts: alerts.filter((a) => a.state === 'active' && oltIds.has(a.oltId)).length,
    },
    vendorBreakdown,
    criticalRows,
    allRows: scopedOnts.map(toRow),
  };
}

export const INITIAL_REPORTS: ReportSnapshot[] = [
  generateReportSnapshot({
    title: 'Laporan Kesehatan Optik Harian',
    type: 'kesehatan-optik',
    frequency: 'Harian',
    scopeOltId: 'all',
    olts: INITIAL_OLTS,
    onts: INITIAL_ONTS,
    pons: INITIAL_PONS,
    alerts: INITIAL_ALERTS,
  }),
];
