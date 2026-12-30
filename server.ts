import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import snmp from 'net-snmp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type OltVendor = 'HSGQ' | 'C-Data' | 'VSOL';
type SnmpVer = 'v2c' | 'v3';

interface ValidatedTarget {
  ip: string;
  port: number;
  version: SnmpVer;
  community: string;
  v3User?: string;
  v3AuthKey?: string;
  v3PrivKey?: string;
  vendor: OltVendor;
}

const VENDOR_ROOT_OID: Record<OltVendor, string> = {
  HSGQ: '1.3.6.1.4.1.50224',
  'C-Data': '1.3.6.1.4.1.3320',
  VSOL: '1.3.6.1.4.1.37950',
};

const STANDARD_OIDS = {
  sysDescr: '1.3.6.1.2.1.1.1.0',
  sysObjectID: '1.3.6.1.2.1.1.2.0',
  sysUpTime: '1.3.6.1.2.1.1.3.0',
  sysName: '1.3.6.1.2.1.1.5.0',
};

const OID_REGEX = /^\.?[0-9]+(\.[0-9]+){1,28}$/;

function normalizeOid(oid: string): string {
  return oid.startsWith('.') ? oid.slice(1) : oid;
}

function isValidTargetIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => {
    if (!/^\d{1,3}$/.test(p)) return -1;
    const n = Number(p);
    return n >= 0 && n <= 255 ? n : -1;
  });
  if (nums.some((n) => n < 0)) return false;

  const [a, b] = nums;
  // Block loopback, link-local metadata, unspecified, and multicast ranges
  if (a === 0 || a === 127 || a >= 224) return false;
  if (a === 169 && b === 254) return false;
  return true;
}

function sanitizePrintable(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

function validateTarget(body: Record<string, unknown>): { ok: true; target: ValidatedTarget } | { ok: false; error: string } {
  const ip = sanitizePrintable(body.ip, 64);
  if (!isValidTargetIpv4(ip)) {
    return {
      ok: false,
      error: 'Alamat IP tidak valid atau tidak diizinkan. Gunakan IPv4 OLT yang dapat dijangkau (mis. 192.168.1.1 atau 10.10.1.11).',
    };
  }

  const rawPort = Number(body.port ?? 161);
  if (!Number.isInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
    return { ok: false, error: 'Port SNMP harus berupa angka antara 1 sampai 65535.' };
  }

  const version: SnmpVer = body.version === 'v3' ? 'v3' : 'v2c';
  const community = sanitizePrintable(body.community, 64) || 'public';
  const v3User = sanitizePrintable(body.v3User, 64);
  const v3AuthKey = sanitizePrintable(body.v3AuthKey, 64);
  const v3PrivKey = sanitizePrintable(body.v3PrivKey, 64);

  if (version === 'v3' && !v3User) {
    return { ok: false, error: 'Username SNMPv3 wajib diisi untuk koneksi v3.' };
  }

  const rawVendor = body.vendor;
  const vendor: OltVendor =
    rawVendor === 'HSGQ' || rawVendor === 'C-Data' || rawVendor === 'VSOL' ? rawVendor : 'HSGQ';

  return {
    ok: true,
    target: {
      ip,
      port: rawPort,
      version,
      community,
      v3User: v3User || undefined,
      v3AuthKey: v3AuthKey || undefined,
      v3PrivKey: v3PrivKey || undefined,
      vendor,
    },
  };
}

function createSnmpSession(target: ValidatedTarget): snmp.Session {
  const baseOptions = {
    port: target.port,
    retries: 1,
    timeout: 3000,
    transport: 'udp4' as const,
  };

  if (target.version === 'v3' && target.v3User) {
    const hasAuth = Boolean(target.v3AuthKey && target.v3AuthKey.length >= 8);
    const hasPriv = Boolean(hasAuth && target.v3PrivKey && target.v3PrivKey.length >= 8);

    const level = hasPriv
      ? snmp.SecurityLevel.authPriv
      : hasAuth
        ? snmp.SecurityLevel.authNoPriv
        : snmp.SecurityLevel.noAuthNoPriv;

    const user: snmp.User = {
      name: target.v3User,
      level,
      ...(hasAuth
        ? {
            authProtocol: snmp.AuthProtocols.sha,
            authKey: target.v3AuthKey,
          }
        : {}),
      ...(hasPriv
        ? {
            privProtocol: snmp.PrivProtocols.aes,
            privKey: target.v3PrivKey,
          }
        : {}),
    };

    return snmp.createV3Session(target.ip, user, baseOptions);
  }

  return snmp.createSession(target.ip, target.community, {
    ...baseOptions,
    version: snmp.Version2c,
  });
}

function formatVarbindValue(vb: snmp.Varbind): string {
  if (snmp.isVarbindError(vb)) {
    return snmp.varbindError(vb);
  }
  if (Buffer.isBuffer(vb.value)) {
    const text = vb.value.toString('utf8');
    // Render printable ASCII/UTF-8 as string, otherwise hex
    const printable = /^[\x20-\x7E\r\n\t]*$/.test(text);
    return printable ? text : vb.value.toString('hex').toUpperCase().match(/.{1,2}/g)?.join(':') ?? '';
  }
  if (typeof vb.value === 'number' || typeof vb.value === 'string' || typeof vb.value === 'boolean') {
    return String(vb.value);
  }
  return String(vb.value ?? '');
}

function decodeOpticalMaybe(oid: string, raw: string): string {
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return raw;
  const lower = oid.toLowerCase();
  if (lower.includes('.101.108.1.3') || lower.includes('.101.108.1.2') || lower.includes('.3.12.3.1.') || lower.includes('.1.1.5.12.2.1.')) {
    if (numeric <= -350 && numeric >= -450) return 'No Signal (-40.0 dBm)';
    if (numeric <= -50 && numeric >= -450) return `${(numeric / 10).toFixed(2)} dBm`;
    if (numeric >= 0 && numeric <= 100) return `${(numeric / 10).toFixed(2)} dBm`;
  }
  return raw;
}

function snmpGet(session: snmp.Session, oids: string[]): Promise<snmp.Varbind[]> {
  return new Promise((resolve, reject) => {
    session.get(oids, (error, varbinds) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(varbinds ?? []);
    });
  });
}

function snmpSubtree(
  session: snmp.Session,
  baseOid: string,
  maxRows: number
): Promise<snmp.Varbind[]> {
  return new Promise((resolve, reject) => {
    const results: snmp.Varbind[] = [];
    let settled = false;

    const done = (err?: Error | null) => {
      if (settled) return;
      settled = true;
      if (err && results.length === 0) {
        reject(err);
      } else {
        resolve(results);
      }
    };

    session.subtree(
      baseOid,
      Math.min(20, maxRows),
      (varbinds) => {
        for (const vb of varbinds) {
          if (results.length >= maxRows) return;
          if (!snmp.isVarbindError(vb)) {
            results.push(vb);
          }
        }
      },
      (error) => {
        done(error);
      }
    );
  });
}

function friendlySnmpError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.toLowerCase().includes('timed out') || msg.toLowerCase().includes('timeout')) {
    return 'Timeout menghubungi OLT (UDP 161). Pastikan IP OLT dapat dijangkau dari server, SNMP aktif, dan firewall tidak memblokir UDP 161.';
  }
  if (msg.toLowerCase().includes('no such object') || msg.toLowerCase().includes('no such instance')) {
    return 'OID tidak ditemukan pada firmware OLT ini. Coba lakukan SNMP Walk pada root OID vendor.';
  }
  if (msg.toLowerCase().includes('econnrefused') || msg.toLowerCase().includes('ehostunreach')) {
    return 'Perangkat OLT tidak dapat dijangkau dari jaringan server ini.';
  }
  return `Gagal polling SNMP: ${msg}`;
}

function formatUpTimeTicks(ticks: number): string {
  const totalSec = Math.floor(ticks / 100);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  return `${days} hari ${hours} jam ${mins} mnt`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Lightweight health endpoint so the frontend detects live SNMP bridge availability
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'aswnet-snmp-bridge',
      capabilities: ['snmp-v2c', 'snmp-v3', 'snmp-walk'],
    });
  });

  // Test SNMP connectivity & read MIB-II system identity
  app.post('/api/snmp/test', async (req, res) => {
    const validated = validateTarget((req.body ?? {}) as Record<string, unknown>);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const { target } = validated;
    const session = createSnmpSession(target);
    const start = Date.now();

    try {
      const varbinds = await snmpGet(session, [
        STANDARD_OIDS.sysName,
        STANDARD_OIDS.sysDescr,
        STANDARD_OIDS.sysUpTime,
        STANDARD_OIDS.sysObjectID,
      ]);
      const latencyMs = Date.now() - start;

      const sysName = varbinds[0] && !snmp.isVarbindError(varbinds[0]) ? formatVarbindValue(varbinds[0]) : '';
      const sysDescr = varbinds[1] && !snmp.isVarbindError(varbinds[1]) ? formatVarbindValue(varbinds[1]) : '';
      const uptimeTicksRaw = varbinds[2] && !snmp.isVarbindError(varbinds[2]) ? Number(varbinds[2].value) : 0;
      const uptimeSec = Number.isFinite(uptimeTicksRaw) ? Math.floor(uptimeTicksRaw / 100) : 0;
      const sysObjectID = varbinds[3] && !snmp.isVarbindError(varbinds[3]) ? formatVarbindValue(varbinds[3]) : '';

      res.json({
        ok: true,
        ip: target.ip,
        port: target.port,
        version: target.version,
        latencyMs,
        sysName: sysName || target.ip,
        sysDescr: sysDescr || `${target.vendor} OLT`,
        sysObjectID,
        uptimeSec,
        uptimeLabel: formatUpTimeTicks(uptimeTicksRaw || 0),
        polledAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(502).json({
        ok: false,
        error: friendlySnmpError(error),
        latencyMs: Date.now() - start,
      });
    } finally {
      try {
        session.close();
      } catch {
        // Ignore close error
      }
    }
  });

  // Live SNMP Walk on MIB-II or vendor enterprise OID tree
  app.post('/api/snmp/walk', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateTarget(body);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const { target } = validated;
    const rawBaseOid = sanitizePrintable(body.baseOid, 128) || VENDOR_ROOT_OID[target.vendor];
    if (!OID_REGEX.test(rawBaseOid)) {
      res.status(400).json({
        ok: false,
        error: 'Format OID tidak valid. Gunakan angka yang dipisahkan titik, contoh: 1.3.6.1.4.1.50224',
      });
      return;
    }

    const baseOid = normalizeOid(rawBaseOid);
    const maxRows = Math.max(1, Math.min(60, Number(body.maxRows ?? 30) || 30));
    const session = createSnmpSession(target);
    const start = Date.now();

    try {
      const varbinds = await snmpSubtree(session, baseOid, maxRows);
      const elapsed = Date.now() - start;

      const rows = varbinds.map((vb, idx) => {
        const oid = `.${vb.oid}`;
        const rawValue = formatVarbindValue(vb);
        return {
          oid,
          label: `oid[${idx + 1}]`,
          rawValue,
          decodedValue: decodeOpticalMaybe(oid, rawValue),
          latencyMs: Math.max(1, Math.round(elapsed / Math.max(1, varbinds.length))),
        };
      });

      res.json({
        ok: true,
        ip: target.ip,
        version: target.version,
        baseOid: `.${baseOid}`,
        elapsedMs: elapsed,
        rows,
        polledAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(502).json({
        ok: false,
        error: friendlySnmpError(error),
      });
    } finally {
      try {
        session.close();
      } catch {
        // Ignore close error
      }
    }
  });

  // Live poll helper for a registered OLT device (sysName, uptime, optional vendor optical readings)
  app.post('/api/snmp/poll', async (req, res) => {
    const validated = validateTarget((req.body ?? {}) as Record<string, unknown>);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const { target } = validated;
    const session = createSnmpSession(target);
    const start = Date.now();

    try {
      const sysVbs = await snmpGet(session, [
        STANDARD_OIDS.sysName,
        STANDARD_OIDS.sysDescr,
        STANDARD_OIDS.sysUpTime,
      ]);
      const latencyMs = Date.now() - start;

      const sysName = sysVbs[0] && !snmp.isVarbindError(sysVbs[0]) ? formatVarbindValue(sysVbs[0]) : '';
      const sysDescr = sysVbs[1] && !snmp.isVarbindError(sysVbs[1]) ? formatVarbindValue(sysVbs[1]) : '';
      const uptimeTicks = sysVbs[2] && !snmp.isVarbindError(sysVbs[2]) ? Number(sysVbs[2].value) : 0;
      const uptimeSec = Number.isFinite(uptimeTicks) ? Math.floor(uptimeTicks / 100) : 0;

      // Attempt reading vendor Rx optical power branch cleanly without failing poll if firmware differs
      const rxBranch =
        target.vendor === 'HSGQ'
          ? '1.3.6.1.4.1.50224.3.12.3.1.4'
          : target.vendor === 'C-Data'
            ? '1.3.6.1.4.1.3320.101.108.1.3'
            : '1.3.6.1.4.1.37950.1.1.5.12.2.1.8';

      let opticalReadings: { oid: string; rxDbm: number }[] = [];
      try {
        const optVbs = await snmpSubtree(session, rxBranch, 32);
        opticalReadings = optVbs
          .map((vb) => {
            const rawNum = Number(formatVarbindValue(vb));
            if (!Number.isFinite(rawNum)) return null;
            const dbm = rawNum <= -50 || rawNum >= 50 ? rawNum / 10 : rawNum;
            return { oid: `.${vb.oid}`, rxDbm: Number(dbm.toFixed(2)) };
          })
          .filter((x): x is { oid: string; rxDbm: number } => x !== null);
      } catch {
        // Firmware may use alternate branch; keep system poll successful
      }

      res.json({
        ok: true,
        ip: target.ip,
        latencyMs,
        sysName,
        sysDescr,
        uptimeSec,
        opticalReadings,
        polledAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(502).json({
        ok: false,
        error: friendlySnmpError(error),
        latencyMs: Date.now() - start,
      });
    } finally {
      try {
        session.close();
      } catch {
        // Ignore close error
      }
    }
  });

  // Return JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint API tidak ditemukan.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ASWNET OLTMONITORING berjalan di http://0.0.0.0:${port} (SNMP backend aktif)`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
