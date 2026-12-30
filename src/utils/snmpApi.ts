import { OltVendor, SnmpVersion, SnmpWalkResult } from '../types';

export interface SnmpRequestParams {
  ip: string;
  port: number;
  version: SnmpVersion;
  community: string;
  v3User?: string;
  v3AuthKey?: string;
  v3PrivKey?: string;
  vendor: OltVendor;
}

export interface SnmpTestResponse {
  ok: boolean;
  ip?: string;
  port?: number;
  version?: SnmpVersion;
  latencyMs?: number;
  sysName?: string;
  sysDescr?: string;
  sysObjectID?: string;
  uptimeSec?: number;
  uptimeLabel?: string;
  polledAt?: string;
  error?: string;
}

export interface SnmpWalkResponse {
  ok: boolean;
  ip?: string;
  version?: SnmpVersion;
  baseOid?: string;
  elapsedMs?: number;
  rows?: SnmpWalkResult[];
  polledAt?: string;
  error?: string;
}

export interface SnmpPollResponse {
  ok: boolean;
  ip?: string;
  latencyMs?: number;
  sysName?: string;
  sysDescr?: string;
  uptimeSec?: number;
  opticalReadings?: { oid: string; rxDbm: number }[];
  polledAt?: string;
  error?: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T;
  return data;
}

export async function checkSnmpBridgeHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean; service?: string };
    return Boolean(data.ok && data.service === 'aswnet-snmp-bridge');
  } catch {
    return false;
  }
}

export function testSnmpConnection(params: SnmpRequestParams): Promise<SnmpTestResponse> {
  return postJson<SnmpTestResponse>('/api/snmp/test', params);
}

export function runLiveSnmpWalk(
  params: SnmpRequestParams & { baseOid?: string; maxRows?: number }
): Promise<SnmpWalkResponse> {
  return postJson<SnmpWalkResponse>('/api/snmp/walk', params);
}

export function pollOltLive(params: SnmpRequestParams): Promise<SnmpPollResponse> {
  return postJson<SnmpPollResponse>('/api/snmp/poll', params);
}
