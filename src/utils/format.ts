import { AlertSeverity, AlertState, OntStatus, ReportSnapshot } from '../types';

export function formatDbm(value: number, status?: OntStatus): string {
  if (status === 'los' || status === 'dying_gasp' || status === 'offline' || value <= -39) {
    return 'No Signal';
  }
  return `${value.toFixed(2)} dBm`;
}

export function formatBandwidth(mbps: number): string {
  if (mbps >= 1000) {
    return `${(mbps / 1000).toFixed(2)} Gbps`;
  }
  return `${Math.round(mbps)} Mbps`;
}

export function formatUptime(seconds: number): string {
  if (seconds <= 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}h ${hours}j`;
  if (hours > 0) return `${hours}j ${mins}m`;
  return `${mins} mnt`;
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const ONT_STATUS_META: Record<
  OntStatus,
  { label: string; textClass: string; dotClass: string; rowBg: string }
> = {
  online: {
    label: 'Online',
    textClass: 'text-[#15803D]',
    dotClass: 'bg-[#16A34A]',
    rowBg: '',
  },
  warning: {
    label: 'Redaman Tinggi',
    textClass: 'text-[#B45309]',
    dotClass: 'bg-[#D97706]',
    rowBg: 'bg-amber-50/40',
  },
  los: {
    label: 'LOS',
    textClass: 'text-[#B91C1C]',
    dotClass: 'bg-[#DC2626]',
    rowBg: 'bg-red-50/45',
  },
  dying_gasp: {
    label: 'Dying Gasp',
    textClass: 'text-[#C2410C]',
    dotClass: 'bg-[#EA580C]',
    rowBg: 'bg-orange-50/40',
  },
  offline: {
    label: 'Offline',
    textClass: 'text-[#475569]',
    dotClass: 'bg-[#64748B]',
    rowBg: 'bg-slate-50/70',
  },
};

export const SEVERITY_META: Record<AlertSeverity, { label: string; textClass: string; surfaceClass: string }> = {
  critical: {
    label: 'Kritis',
    textClass: 'text-[#B91C1C]',
    surfaceClass: 'bg-red-50 border-red-200',
  },
  warning: {
    label: 'Peringatan',
    textClass: 'text-[#B45309]',
    surfaceClass: 'bg-amber-50 border-amber-200',
  },
  info: {
    label: 'Info',
    textClass: 'text-[#1D4ED8]',
    surfaceClass: 'bg-blue-50 border-blue-200',
  },
};

export const ALERT_STATE_LABEL: Record<AlertState, string> = {
  active: 'Aktif',
  acknowledged: 'Diakui',
  resolved: 'Selesai',
};

export function exportReportCsv(report: ReportSnapshot): void {
  const headers = [
    'Pelanggan',
    'OLT',
    'Port PON',
    'SN / MAC',
    'Status',
    'Rx (dBm)',
    'Tx (dBm)',
    'Jarak (km)',
    'Keterangan Terakhir',
  ];
  const rows = report.allRows.map((r) => [
    `"${r.customerName.replace(/"/g, '""')}"`,
    `"${r.oltName}"`,
    `"${r.ponName}"`,
    `"${r.snOrMac}"`,
    `"${ONT_STATUS_META[r.status].label}"`,
    r.rxDbm <= -39 ? 'No Signal' : r.rxDbm.toFixed(2),
    r.txDbm <= -39 ? 'No Signal' : r.txDbm.toFixed(2),
    r.distanceKm.toFixed(1),
    `"${r.lastReason.replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `aswnet-${slug}-${report.generatedAt.slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
