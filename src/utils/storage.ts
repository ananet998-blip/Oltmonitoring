export const STORAGE_KEYS = {
  OLTS: 'aswnet_olts_v1',
  RULES: 'aswnet_alert_rules_v1',
  ALERTS: 'aswnet_alerts_v1',
  SCHEDULES: 'aswnet_report_schedules_v1',
  REPORTS: 'aswnet_report_snapshots_v1',
  AUDIO_MUTED: 'aswnet_audio_muted_v1',
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}
