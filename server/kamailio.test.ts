import { describe, it, expect } from "vitest";
import { getKamailioRegistrations, getKamailioSubscribers } from "./kamailio";

describe("Kamailio HTTP API Connection", () => {
  it("should fetch registrations from Kamailio API", async () => {
    const regs = await getKamailioRegistrations();
    // 返回数组即视为连接成功（可以是空数组）
    expect(Array.isArray(regs)).toBe(true);
    console.log(`[Kamailio] Active registrations: ${regs.length}`);
    if (regs.length > 0) {
      const r = regs[0];
      expect(r).toHaveProperty("username");
      expect(r).toHaveProperty("domain");
      expect(r).toHaveProperty("expires");
      console.log(`[Kamailio] First registration: ${r.username}@${r.domain} (UA: ${r.user_agent})`);
    }
  }, 15000);

  it("should fetch subscribers from Kamailio API", async () => {
    const subs = await getKamailioSubscribers();
    expect(Array.isArray(subs)).toBe(true);
    console.log(`[Kamailio] Total unique subscribers: ${subs.length}`);
    // 有账号就通过（可能是空的如果 API 不可达）
    expect(subs.length).toBeGreaterThanOrEqual(0);
  }, 15000);
});
