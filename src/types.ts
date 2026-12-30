export type OltVendor = 'HSGQ' | 'C-Data' | 'VSOL';
export type PonTech = 'EPON' | 'GPON';
export type SnmpVersion = 'v2c' | 'v3';
export type OltConnectionStatus = 'online' | 'degraded' | 'offline';

export type OntStatus = 'online' | 'warning' | 'los' | 'dying_gasp' | 'offline';

export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertState = 'active' | 'acknowledged' | 'resolved';
export type AlertCategory =
  | 'LOS'
  | 'Redaman Tinggi'
  | 'Dying Gasp'
  | 'Suhu SFP Tinggi'
  | 'OLT Offline'
  | 'LOS Massal';

export type ViewKey = 'dashboard' | 'onts' | 'alerts' | 'snmp' | 'reports';

export interface OltDevice {
  id: string;
  name: string;
  location: string;
  ip: string;
  snmpPort: number;
  snmpVersion: SnmpVersion;
  community: string;
  v3User?: string;
  v3AuthKey?: string;
  v3PrivKey?: string;
  dataSource?: 'simulation' | 'live';
  lastError?: string;
  vendor: OltVendor;
  tech: PonTech;
  model: string;
  ponCount: number;
  status: OltConnectionStatus;
  cpuUsage: number; // %
  memUsage: number; // %
  temperature: number; // °C
  uptimeSec: number;
  pollIntervalSec: number;
  lastPollAt: string;
  latencyMs: number;
  firmware: string;
}

export interface PonPort {
  id: string;
  oltId: string;
  name: string; // e.g. GPON 0/1 or EPON 0/1
  index: number;
  maxOnt: number;
  txPowerDbm: number;
  downstreamMbps: number;
  upstreamMbps: number;
  temperature: number;
}

export interface OpticalHistoryPoint {
  time: string;
  rxDbm: number;
  txDbm: number;
}

export interface OntEventLog {
  id: string;
  timestamp: string;
  event: string;
  detail: string;
}

export interface OntUnit {
  id: string;
  oltId: string;
  ponId: string;
  ponName: string;
  onuIndex: number;
  customerName: string;
  area: string;
  snOrMac: string;
  model: string;
  status: OntStatus;
  rxDbm: number; // e.g. -19.4 (or -40.0 when LOS)
  txDbm: number; // e.g. 2.3
  temperature: number; // °C
  voltage: number; // V
  distanceKm: number;
  uptimeSec: number;
  lastReason: string;
  lastSeenAt: string;
  lastOfflineAt?: string;
  downMbps: number;
  upMbps: number;
  history: OpticalHistoryPoint[];
  events: OntEventLog[];
}

export interface AlertEvent {
  id: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  message: string;
  oltId: string;
  oltName: string;
  ontId?: string;
  ontLabel?: string;
  ponName?: string;
  metricValue?: string;
  createdAt: string;
  state: AlertState;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  note?: string;
}

export interface AlertRule {
  rxWarningDbm: number; // e.g. -24.5
  rxCriticalDbm: number; // e.g. -27.0
  sfpTempWarningC: number; // e.g. 60
  sfpTempCriticalC: number; // e.g. 68
  massLosThreshold: number; // e.g. 3
  soundEnabled: boolean;
  repeatCriticalSound: boolean;
}

export interface TrafficPoint {
  time: string;
  downstreamMbps: number;
  upstreamMbps: number;
  avgRxDbm: number;
  onlineCount: number;
}

export type ReportType = 'kesehatan-optik' | 'downtime-los' | 'utilisasi-pon';
export type ReportFrequency = 'Harian' | 'Mingguan' | 'Bulanan';

export interface ReportSchedule {
  id: string;
  name: string;
  type: ReportType;
  frequency: ReportFrequency;
  scopeOltId: string; // 'all' or OLT id
  enabled: boolean;
  nextRunAt: string;
  lastRunAt?: string;
}

export interface ReportOntRow {
  customerName: string;
  oltName: string;
  ponName: string;
  snOrMac: string;
  status: OntStatus;
  rxDbm: number;
  txDbm: number;
  distanceKm: number;
  lastReason: string;
}

export interface ReportSnapshot {
  id: string;
  title: string;
  type: ReportType;
  frequency: ReportFrequency | 'Instan';
  scopeLabel: string;
  generatedAt: string;
  summary: {
    totalOnt: number;
    onlineOnt: number;
    warningOnt: number;
    criticalOnt: number;
    availabilityPct: number;
    avgRxDbm: number;
    totalDownMbps: number;
    totalUpMbps: number;
    activeAlerts: number;
  };
  vendorBreakdown: {
    vendor: string;
    total: number;
    online: number;
    avgRx: number;
  }[];
  criticalRows: ReportOntRow[];
  allRows: ReportOntRow[];
}

export interface SnmpOidEntry {
  oid: string;
  name: string;
  group: 'MIB-II' | 'OLT DDM' | 'ONU Status' | 'ONU Optical' | 'Traffic';
  access: 'RO';
  dataType: string;
  scale: string;
  description: string;
}

export interface SnmpWalkResult {
  oid: string;
  label: string;
  rawValue: string;
  decodedValue: string;
  latencyMs: number;
}

export interface ToastNotice {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  alertId?: string;
}
