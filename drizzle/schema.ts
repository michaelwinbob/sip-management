import {
  boolean, int, mysqlEnum, mysqlTable, text,
  timestamp, varchar, float, bigint, json
} from "drizzle-orm/mysql-core";

// ── Core user table ──────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── SIP Accounts ─────────────────────────────────────────────
export const sipAccounts = mysqlTable("sip_accounts", {
  id: int("id").autoincrement().primaryKey(),
  extension: varchar("extension", { length: 32 }).notNull().unique(),
  displayName: varchar("displayName", { length: 128 }),
  password: varchar("password", { length: 128 }).notNull(),
  domain: varchar("domain", { length: 256 }).notNull().default("localhost"),
  type: mysqlEnum("type", ["endpoint", "recording", "gateway", "webrtc"]).default("endpoint").notNull(),
  transport: mysqlEnum("transport", ["UDP", "TCP", "TLS", "WS", "WSS"]).default("UDP").notNull(),
  codec: varchar("codec", { length: 64 }).default("PCMU,PCMA,G722,H264"),
  maxCalls: int("maxCalls").default(5),
  natSupport: boolean("natSupport").default(true),
  enabled: boolean("enabled").default(true).notNull(),
  h323Linked: varchar("h323Linked", { length: 64 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SipAccount = typeof sipAccounts.$inferSelect;
export type InsertSipAccount = typeof sipAccounts.$inferInsert;

// ── SIP Registrations (live state) ───────────────────────────
export const sipRegistrations = mysqlTable("sip_registrations", {
  id: int("id").autoincrement().primaryKey(),
  extension: varchar("extension", { length: 32 }).notNull(),
  contactUri: varchar("contactUri", { length: 512 }),
  userAgent: varchar("userAgent", { length: 256 }),
  sourceIp: varchar("sourceIp", { length: 64 }),
  sourcePort: int("sourcePort"),
  transport: varchar("transport", { length: 8 }),
  expires: int("expires").default(3600),
  status: mysqlEnum("status", ["online", "offline", "expired"]).default("offline").notNull(),
  registeredAt: timestamp("registeredAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SipRegistration = typeof sipRegistrations.$inferSelect;

// ── Call Records ─────────────────────────────────────────────
export const callRecords = mysqlTable("call_records", {
  id: int("id").autoincrement().primaryKey(),
  callId: varchar("callId", { length: 256 }).notNull().unique(),
  caller: varchar("caller", { length: 64 }).notNull(),
  callee: varchar("callee", { length: 64 }).notNull(),
  direction: mysqlEnum("direction", ["inbound", "outbound", "internal"]).default("internal").notNull(),
  status: mysqlEnum("status", ["ringing", "active", "completed", "failed", "busy", "no_answer"]).default("ringing").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  answeredAt: timestamp("answeredAt"),
  endedAt: timestamp("endedAt"),
  durationSec: int("durationSec"),
  codec: varchar("codec", { length: 32 }),
  hasRecording: boolean("hasRecording").default(false),
  recordingId: int("recordingId"),
  natTraversal: boolean("natTraversal").default(false),
  packetLoss: float("packetLoss"),
  jitterMs: float("jitterMs"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CallRecord = typeof callRecords.$inferSelect;

// ── Recordings ───────────────────────────────────────────────
export const recordings = mysqlTable("recordings", {
  id: int("id").autoincrement().primaryKey(),
  callId: varchar("callId", { length: 256 }),
  filename: varchar("filename", { length: 512 }).notNull(),
  extension: varchar("extension", { length: 32 }),
  codec: varchar("codec", { length: 32 }).default("H264"),
  fileSizeBytes: bigint("fileSizeBytes", { mode: "number" }),
  durationSec: int("durationSec"),
  storageUrl: text("storageUrl"),
  storagePath: varchar("storagePath", { length: 1024 }),
  status: mysqlEnum("status", ["recording", "completed", "failed", "deleted"]).default("recording").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Recording = typeof recordings.$inferSelect;

// ── Alerts ───────────────────────────────────────────────────
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  level: mysqlEnum("level", ["critical", "warning", "info", "resolved"]).default("info").notNull(),
  category: mysqlEnum("category", ["registration", "recording", "disk", "network", "system", "security"]).default("system").notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  message: text("message"),
  source: varchar("source", { length: 128 }),
  acknowledged: boolean("acknowledged").default(false).notNull(),
  acknowledgedAt: timestamp("acknowledgedAt"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

// ── Server Configuration ──────────────────────────────────────
export const serverConfig = mysqlTable("server_config", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 128 }).notNull().unique(),
  value: text("value"),
  description: varchar("description", { length: 512 }),
  category: varchar("category", { length: 64 }).default("general"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ServerConfig = typeof serverConfig.$inferSelect;

// ── H.323 Endpoints ───────────────────────────────────────────
export const h323Endpoints = mysqlTable("h323_endpoints", {
  id: int("id").autoincrement().primaryKey(),
  alias: varchar("alias", { length: 128 }).notNull(),
  aliasType: mysqlEnum("aliasType", ["e164", "h323id", "email", "url"]).default("e164").notNull(),
  ipAddress: varchar("ipAddress", { length: 64 }),
  port: int("port").default(1720),
  gatekeeperId: varchar("gatekeeperId", { length: 64 }),
  status: mysqlEnum("status", ["online", "offline", "error"]).default("offline").notNull(),
  bandwidth: int("bandwidth").default(1024),
  sipLinked: varchar("sipLinked", { length: 32 }),
  notes: text("notes"),
  enabled: boolean("enabled").default(true).notNull(),
  registeredAt: timestamp("registeredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type H323Endpoint = typeof h323Endpoints.$inferSelect;
export type InsertH323Endpoint = typeof h323Endpoints.$inferInsert;

// ── System Metrics (time-series snapshots) ────────────────────
export const systemMetrics = mysqlTable("system_metrics", {
  id: int("id").autoincrement().primaryKey(),
  cpuPercent: float("cpuPercent"),
  memoryPercent: float("memoryPercent"),
  diskPercent: float("diskPercent"),
  activeCalls: int("activeCalls").default(0),
  registeredEndpoints: int("registeredEndpoints").default(0),
  activeRecordings: int("activeRecordings").default(0),
  bandwidthInKbps: float("bandwidthInKbps"),
  bandwidthOutKbps: float("bandwidthOutKbps"),
  packetLoss: float("packetLoss"),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});
export type SystemMetric = typeof systemMetrics.$inferSelect;

export const systemLogs = mysqlTable("system_logs", {
  id: int("id").autoincrement().primaryKey(),
  level: mysqlEnum("level", ["info", "warn", "error", "debug", "sip", "rtp", "rec"]).notNull().default("info"),
  category: varchar("category", { length: 32 }).notNull().default("SYSTEM"),
  message: text("message").notNull(),
  source: varchar("source", { length: 64 }),
  callId: varchar("callId", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type SystemLog = typeof systemLogs.$inferSelect;
export type InsertSystemLog = typeof systemLogs.$inferInsert;
