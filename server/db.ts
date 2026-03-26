import { desc, eq, gte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  sipAccounts, InsertSipAccount,
  sipRegistrations,
  callRecords,
  recordings,
  alerts, InsertAlert,
  serverConfig,
  h323Endpoints, InsertH323Endpoint,
  systemMetrics,
  systemLogs, InsertSystemLog,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ── SIP Accounts ─────────────────────────────────────────────
export async function getSipAccounts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sipAccounts).orderBy(sipAccounts.extension);
}

export async function createSipAccount(data: InsertSipAccount) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(sipAccounts).values(data);
}

export async function updateSipAccount(id: number, data: Partial<InsertSipAccount>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(sipAccounts).set(data).where(eq(sipAccounts.id, id));
}

export async function deleteSipAccount(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(sipAccounts).where(eq(sipAccounts.id, id));
}

// ── SIP Registrations ────────────────────────────────────────
export async function getSipRegistrations() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sipRegistrations).orderBy(desc(sipRegistrations.updatedAt));
}

export async function upsertSipRegistration(extension: string, data: {
  contactUri?: string; userAgent?: string; sourceIp?: string; sourcePort?: number;
  transport?: string; expires?: number; status: "online" | "offline" | "expired"; expiresAt?: Date;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(sipRegistrations).values({ extension, ...data })
    .onDuplicateKeyUpdate({ set: { ...data, updatedAt: new Date() } });
}

// ── Call Records ─────────────────────────────────────────────
export async function getCallRecords(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(callRecords).orderBy(desc(callRecords.startedAt)).limit(limit);
}

export async function getActiveCalls() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(callRecords).where(eq(callRecords.status, "active"));
}

export async function getTodayCallStats() {
  const db = await getDb();
  if (!db) return { total: 0, successful: 0, failed: 0, successRate: 0 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = await db.select().from(callRecords).where(gte(callRecords.startedAt, today));
  const total = rows.length;
  const successful = rows.filter(r => r.status === "completed").length;
  const failed = rows.filter(r => r.status === "failed").length;
  return { total, successful, failed, successRate: total > 0 ? (successful / total) * 100 : 0 };
}

// ── Recordings ───────────────────────────────────────────────
export async function getRecordings(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(recordings).orderBy(desc(recordings.startedAt)).limit(limit);
}

export async function getActiveRecordings() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(recordings).where(eq(recordings.status, "recording"));
}

// ── Alerts ───────────────────────────────────────────────────
export async function getAlerts(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(alerts).orderBy(desc(alerts.createdAt)).limit(limit);
}

export async function getUnacknowledgedAlerts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(alerts).where(eq(alerts.acknowledged, false)).orderBy(desc(alerts.createdAt));
}

export async function createAlert(data: InsertAlert) {
  const db = await getDb();
  if (!db) return;
  await db.insert(alerts).values(data);
}

export async function acknowledgeAlert(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(alerts).set({ acknowledged: true, acknowledgedAt: new Date() }).where(eq(alerts.id, id));
}

export async function acknowledgeAllAlerts() {
  const db = await getDb();
  if (!db) return;
  await db.update(alerts).set({ acknowledged: true, acknowledgedAt: new Date() })
    .where(eq(alerts.acknowledged, false));
}

// ── Server Config ─────────────────────────────────────────────
export async function getServerConfig() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(serverConfig).orderBy(serverConfig.category, serverConfig.key);
}

export async function setServerConfig(key: string, value: string, description?: string, category?: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(serverConfig).values({ key, value, description, category })
    .onDuplicateKeyUpdate({ set: { value, updatedAt: new Date() } });
}

// ── H.323 Endpoints ───────────────────────────────────────────
export async function getH323Endpoints() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(h323Endpoints).orderBy(h323Endpoints.alias);
}

export async function createH323Endpoint(data: InsertH323Endpoint) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(h323Endpoints).values(data);
}

export async function updateH323Endpoint(id: number, data: Partial<InsertH323Endpoint>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(h323Endpoints).set(data).where(eq(h323Endpoints.id, id));
}

export async function deleteH323Endpoint(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(h323Endpoints).where(eq(h323Endpoints.id, id));
}

// ── System Metrics ────────────────────────────────────────────
export async function recordSystemMetric(data: {
  cpuPercent?: number; memoryPercent?: number; diskPercent?: number;
  activeCalls?: number; registeredEndpoints?: number; activeRecordings?: number;
  bandwidthInKbps?: number; bandwidthOutKbps?: number; packetLoss?: number;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(systemMetrics).values(data);
}

export async function getRecentMetrics(minutes = 60) {
  const db = await getDb();
  if (!db) return [];
  const since = new Date(Date.now() - minutes * 60 * 1000);
  return db.select().from(systemMetrics)
    .where(gte(systemMetrics.recordedAt, since))
    .orderBy(systemMetrics.recordedAt)
    .limit(200);
}

export async function getLatestMetric() {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(systemMetrics).orderBy(desc(systemMetrics.recordedAt)).limit(1);
  return rows[0] ?? null;
}

// ── Dashboard summary ─────────────────────────────────────────
export async function getDashboardSummary() {
  const db = await getDb();
  if (!db) return null;

  const [
    allAccounts,
    allRegistrations,
    activeCalls,
    activeRecs,
    unackAlerts,
    todayStats,
    latestMetric,
  ] = await Promise.all([
    getSipAccounts(),
    getSipRegistrations(),
    getActiveCalls(),
    getActiveRecordings(),
    getUnacknowledgedAlerts(),
    getTodayCallStats(),
    getLatestMetric(),
  ]);

  const onlineRegs = allRegistrations.filter(r => r.status === "online");

  return {
    totalAccounts: allAccounts.length,
    onlineEndpoints: onlineRegs.length,
    activeCalls: activeCalls.length,
    activeRecordings: activeRecs.length,
    unacknowledgedAlerts: unackAlerts.length,
    todayStats,
    latestMetric,
  };
}

// ── System Logs ────────────────────────────────────────────────
export async function getSystemLogs(limit = 200, level?: string, category?: string) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(systemLogs).orderBy(systemLogs.createdAt).limit(limit);
  let filtered = rows;
  if (level) filtered = filtered.filter(r => r.level === level);
  if (category) filtered = filtered.filter(r => r.category === category);
  return filtered;
}

export async function createSystemLog(data: InsertSystemLog) {
  const db = await getDb();
  if (!db) return;
  await db.insert(systemLogs).values(data);
}
