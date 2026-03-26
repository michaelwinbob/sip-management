/**
 * scheduler.ts — 后台定时任务
 * 每 5 分钟自动检测关键分机（外部录播设备 + 网关设备）是否在线，
 * 离线时自动在告警中心创建 critical 级别告警。
 */

import { getKamailioRegistrations } from "./kamailio";
import { createAlert, getAlerts } from "./db";

const RECORDER_EXTENSIONS = ["5001", "5002", "5003", "5004", "5005"];
const GATEWAY_EXTENSIONS  = ["8001", "8002", "8003", "8004", "8005"];
const CRITICAL_EXTENSIONS = [...RECORDER_EXTENSIONS, ...GATEWAY_EXTENSIONS];

// 防止重复告警：记录每个分机最后一次告警时间（内存缓存）
const _lastAlertTime: Record<string, number> = {};
// 最短告警间隔：30 分钟（避免同一分机反复刷屏）
const MIN_ALERT_INTERVAL_MS = 30 * 60 * 1000;

async function checkOfflineAlerts() {
  const now = Date.now();
  try {
    const liveRegs = await getKamailioRegistrations();
    const onlineSet = new Set(liveRegs.map((r: { username: string }) => r.username));
    const offlineExtensions = CRITICAL_EXTENSIONS.filter(ext => !onlineSet.has(ext));

    let created = 0;
    for (const ext of offlineExtensions) {
      // 检查是否在冷却期内
      const lastAlert = _lastAlertTime[ext] || 0;
      if (now - lastAlert < MIN_ALERT_INTERVAL_MS) continue;

      const isRecorder = RECORDER_EXTENSIONS.includes(ext);
      const deviceType = isRecorder ? "外部录播设备" : "网关设备";
      const label = isRecorder
        ? `外部录播设备 ${ext}（第三方录播服务器）`
        : `网关设备 ${ext}`;

      await createAlert({
        level: "critical",
        category: "registration",
        title: `[自动检测] ${deviceType}离线: ${ext}`,
        message: `${label} 未注册到 SIP 服务器。自动检测时间: ${new Date(now).toLocaleString("zh-CN")}。请检查设备网络连接和 SIP 配置。`,
        source: ext,
      });

      _lastAlertTime[ext] = now;
      created++;
    }

    const onlineCount = CRITICAL_EXTENSIONS.filter(ext => onlineSet.has(ext)).length;
    console.log(
      `[Scheduler] 离线检测完成 — 在线: ${onlineCount}/${CRITICAL_EXTENSIONS.length}，` +
      `离线: ${offlineExtensions.length}，新建告警: ${created}`
    );
  } catch (err) {
    console.error("[Scheduler] 离线检测失败:", err);
  }
}

/**
 * 启动定时任务
 * @param intervalMs 检测间隔，默认 5 分钟
 */
export function startScheduler(intervalMs = 5 * 60 * 1000) {
  console.log(`[Scheduler] 启动离线告警定时任务，间隔 ${intervalMs / 1000}s`);

  // 服务器启动后延迟 30 秒执行第一次（等待 Kamailio API 就绪）
  const firstRunDelay = 30 * 1000;
  setTimeout(async () => {
    console.log("[Scheduler] 执行首次离线检测...");
    await checkOfflineAlerts();

    // 之后每 intervalMs 执行一次
    setInterval(checkOfflineAlerts, intervalMs);
  }, firstRunDelay);
}
