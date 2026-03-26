import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("server.info", () => {
  it("returns server connection info with required fields", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const info = await caller.server.info();

    expect(info).toBeDefined();
    expect(typeof info.sipAddress).toBe("string");
    expect(info.sipAddress).toContain("sip:");
    expect(typeof info.h323Address).toBe("string");
    expect(info.h323Address).toContain("h323:");
    expect(typeof info.stunServer).toBe("string");
    expect(typeof info.recordingIp).toBe("string");
    expect(typeof info.recordingPort).toBe("number");
  });
});

describe("auth.sipLogin", () => {
  it("returns success=false for wrong credentials", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.sipLogin({
      username: "wrong_user",
      password: "wrong_pass",
    });
    expect(result.success).toBe(false);
  });

  it("returns success=true for default admin credentials", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.sipLogin({
      username: "admin",
      password: "admin123",
    });
    expect(result.success).toBe(true);
  });
});

describe("dashboard.summary", () => {
  it("returns dashboard metrics with expected shape", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const data = await caller.dashboard.summary();

    expect(data).toBeDefined();
    expect(data.liveMetrics).toBeDefined();
    expect(typeof data.liveMetrics.cpu).toBe("number");
    expect(typeof data.liveMetrics.memory).toBe("number");
    expect(data.liveMetrics.cpu).toBeGreaterThanOrEqual(0);
    expect(data.liveMetrics.cpu).toBeLessThanOrEqual(100);
    expect(data.networkInfo).toBeDefined();
    // networkInfo is a Promise resolved by the router
    const networkInfo = await data.networkInfo;
    expect(networkInfo.sipAddress).toContain("sip:");
  }, 15000); // 允许 15s，因为现在调用真实 Kamailio API
});

describe("sipAccounts.list", () => {
  it("returns an array of SIP accounts", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const accounts = await caller.sipAccounts.list();

    expect(Array.isArray(accounts)).toBe(true);
    if (accounts.length > 0) {
      const first = accounts[0];
      expect(first).toHaveProperty("id");
      expect(first).toHaveProperty("extension");
      expect(first).toHaveProperty("enabled");
    }
  });
});

describe("alerts.list", () => {
  it("returns an array of alerts", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const alerts = await caller.alerts.list({ limit: 50 });

    expect(Array.isArray(alerts)).toBe(true);
    if (alerts.length > 0) {
      const first = alerts[0];
      expect(first).toHaveProperty("id");
      expect(first).toHaveProperty("level");
      expect(first).toHaveProperty("message");
    }
  });
});
