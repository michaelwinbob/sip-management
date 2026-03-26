
- [x] 新增极简登录首页 LoginPage（全屏背景图 + 居中登录框 + 服务器信息）
- [x] 将现有 Landing.tsx 改为产品介绍页，路由改为 /about
- [x] 调整路由：/ → LoginPage，/about → Landing，/dashboard/* 不变
- [x] 更新 DashboardLayout 侧边栏「返回首页」链接指向 /
- [x] 更新 Landing.tsx 顶部导航「进入后台」改为链接到 / 登录页

## 全栈真实数据库开发

- [x] 完善 drizzle schema（SIP账号、注册记录、通话记录、录制任务、告警、H.323终端、服务器配置）
- [x] 推送数据库迁移
- [x] 后端：外网IP自动获取（ipify API）并缓存
- [x] 后端：SIP账号 CRUD API
- [x] 后端：注册状态 API（模拟心跳更新）
- [x] 后端：通话记录 API
- [x] 后端：录制任务 API（增删查、状态更新）
- [x] 后端：告警 CRUD API（含 WebSocket 推送）
- [x] 后端：H.323 终端 CRUD API
- [x] 后端：服务器配置 API
- [x] 后端：数据库种子数据初始化
- [x] 前端 Dashboard 接入真实 API
- [x] 前端 SipAccounts 接入真实 API
- [x] 前端 RegistrationStatus 接入真实 API
- [x] 前端 RecordingManagement 接入真实 API
- [x] 前端 AlertCenter 接入真实 API
- [x] 前端 H323Management 接入真实 API
- [x] 前端 NetworkTunnel 接入真实 API
- [x] 前端 SystemLogs 接入真实 API
- [x] 登录页展示真实外网IP

## 账号管理与生产部署

- [x] 更新管理员账号密码为 admin123
- [x] 创建 SIP 服务账号批次（终端/录播/网关/WebRTC 各类型）
- [x] 更新后端 sipLogin 验证逻辑使用新密码
- [x] 生成生产部署方案文档（Kamailio + FreeSWITCH + RTPEngine）
- [x] 评估 Manus 平台部署可行性

## 生产服务器 IP 配置 (115.190.186.60)

- [x] 后端 getServerNetworkInfo 优先使用配置的生产 IP
- [x] 数据库写入生产服务器 IP 配置
- [x] 更新部署文档中的 IP 地址
- [x] 更新测试文件中的管理员密码
- [x] 运行测试并保存检查点

## 新功能（2026-03-25）

- [x] 通话记录：在生产服务器启用 Kamailio acc 模块，通话记录 API 暴露 acc 表数据
- [x] 通话记录：后端 tRPC 路由同步 acc 表，前端通话记录页面展示真实数据
- [x] 注册状态告警：后端定时任务检测关键分机（5001-5005、8001-8005）离线超 5 分钟自动创建告警
- [x] 注册状态告警：前端告警中心展示离线告警，支持确认
- [x] 密码重置：后端 tRPC mutation 写入 Kamailio subscriber 表（MD5 哈希）
- [x] 密码重置：SIP 账号页面添加"重置密码"弹窗

## 录播账号类型优化（2026-03-25）

- [x] 后端告警检测：录播账号（5001-5005）标注为"外部录播设备"，告警消息区分设备类型
- [x] 前端 SIP 账号页面：类型列区分"外部录播设备"与其他类型，视觉上突出显示

## H.323 网关模块（2026-03-25）

- [x] 生产服务器：安装 Asterisk + ooh323 模块（H.323 GK 端口 1719 RAS，1721 呼叫信令）
- [x] 生产服务器：配置 Asterisk 拨号计划（H.323↔SIP 互通）
- [x] 生产服务器：Kamailio API 扩展 H.323 数据接口（GK 状态、终端列表、CDR、日志）
- [x] 后端：H.323 tRPC 路由（终端 CRUD、CDR 记录、GK 状态、信令日志）
- [x] 前端：H.323 驾驶舱页面（赛博朋克风格，实时 GK 状态、并发呼叫、系统指标）
- [x] 前端：H.323 终端管理页面（增删改查，支持 E.164/H.323ID/Email 别名类型）
- [x] 前端：H.323 呼叫追踪页面（CDR 表展示、信令链路图、实时活跃呼叫监控）
- [x] 侧边栏：新增 H.323 驾驶舱导航入口

## 定时告警 + 代码打包（2026-03-25）

- [x] 后端：添加每 5 分钟自动执行 checkOfflineAlerts 的定时任务
- [x] 代码打包：按时间戳新建目录打包上传到生产服务器 /root/SIP代码

## 录播并发呼叫架构（2026-03-25）

- [ ] 生产服务器：更新 Kamailio 配置，启用录播账号单号码多路并发路由（FLT_ACCALLOWSAMEUSER）
- [ ] 生产服务器：添加 X-Meeting-ID、X-Caller-Info 信令透传头
- [ ] 生产服务器：安装配置 FreeSWITCH 媒体网关（H.323↔SIP、录播拨号计划）
- [x] 生产服务器：扩展 HTTP API 暴露录播并发状态（recorder/status、recorder/calls）
- [x] 后端：新增录播并发监控 tRPC 路由（recorder.status、recorder.calls）
- [x] 前端：新增录播并发驾驶舱页面（赛博朋克风格，实时并发路可视化）
- [x] 生产服务器：修复 kamailio-api.js 数据库连接（socket 模式）
- [x] 生产服务器：修复 subscribers/missed-calls/calls 端点字段错误
- [x] 侧边栏：新增「录播并发驾驶舱」导航入口（Disc 图标，LIVE 徽章）

## 录播账号多路并发注册（2026-03-25）

- [x] 生产服务器：检查 Kamailio 当前注册模块配置（registrar/usrloc 参数）
- [x] 生产服务器：启用 FLT_ACCALLOWSAMEUSER 等效配置（matching_mode=0 + max_contacts=0 + save 0x04 标志）
- [x] 生产服务器：重启 Kamailio 并验证 5001-5005 多路并发注册（测试 5001 并发 count=2）
- [x] 验证录播并发驾驶舱展示真实多路并发数据（totalConcurrent 正确计数）

## H.323 网关开发（2026-03-25）

- [x] 生产服务器：配置 Asterisk ooh323.conf（GK 模式、8001-8005 终端账号）
- [x] 生产服务器：配置 Asterisk pjsip.conf（注册到 Kamailio 5062 端口）
- [x] 生产服务器：配置 extensions.conf（h323-to-sip 拨号计划，双向互通）
- [x] 生产服务器：配置 Kamailio 放行网关呼叫（无需修改，lookup自动路由）（路由规则，允许 Asterisk 转发）
- [x] 后端：新增 h323Gateway tRPC 路由（网关状态、终端注册列表、通话记录）
- [x] 前端：新增 H.323 网关管理页面（赛博朋克风格，终端状态驾驶舱）
- [x] 前端：侧边栏新增「H.323 网关」导航入口
- [ ] 测试验证 H.323 终端→SIP 录播互通链路

## H.323 信令追踪链式图（2026-03-25）

- [x] 分析 H323Dashboard 活跃通话数据结构和 API 返回字段
- [x] 开发 SignalChainPanel 组件（H.225 Q.931 → H.245 → RTP → 录制状态）
- [x] 集成到 H323Dashboard 活跃通话列表（点击展开/折叠）
- [x] 测试验证并保存检查点

## H.323 驾驶舱三项增强（2026-03-25）

- [x] 生产服务器：扩展 /h323/calls API 返回 RTP QoS 数据（rxKbps/txKbps/lossPct/jitterMs）
- [x] 生产服务器：扩展 /h323/cdr API 返回每路通话的 QoS 快照和信令阶段数据
- [x] 后端：更新 H323ActiveCall 接口增加 rtpAudio/rtpVideo/h239Active 字段
- [x] 后端：更新 H323CallRecord 接口增加 qosSnapshot/signalPhases 字段
- [x] 前端：升级 SignalChainPanel RTP 节点展示实时码率和丢包率（QosMeter 进度条）
- [x] 前端：升级 SignalChainPanel H.245 节点展示 H.239 双流状态（主流/辅流码率）
- [x] 前端：在 CDR 列表每条记录添加「查看信令链」按钮和历史回放（HistoricalSignalChain）
- [x] TypeScript 编译验证（0 errors）

## H.323 实机通话测试（2026-03-25）

- [x] 生产服务器：使用 Asterisk originate 模拟 H.323 呼叫路径
- [x] 验证 H.323→SIP 完整信令链路（Asterisk→Kamailio→录播服务器）
- [x] 修复 ooh323.conf（gatekeeper=DISABLE）、pjsip.conf（新增 kamailio-outbound）、extensions.conf（修复拨号计划）
- [x] 验证驾驶舱 API 数据（h323/status、h323/endpoints、h323/calls、h323/cdr）全部正常
- [x] 代码备份至生产服务器 /root/SIP代码/20260325_104615_h323_test_complete
- [x] 测试结论：H.323→SIP 信令链路已验证通畅，录播服务器 408 超时为正常行为（无活跃会话）

## H.323 终端卡片实时通话标签（2026-03-25）

- [x] 分析 H323Dashboard 终端卡片现有结构和活跃通话数据关联逻辑
- [x] 开发 CallDurationBadge 组件（实时计时器 + 状态颜色标签）
- [x] 开发 EndpointCard 组件（关联 activeCalls，通话中黄色高亮 + IDLE 标识）
- [x] 集成到 H323Dashboard 终端卡片并验证 TypeScript 0 errors

## H.323 终端卡片三项增强（2026-03-25）

- [x] 24h 通话历史迷你柱状图（基于 CDR 数据，按小时统计）
- [x] 通话时长超限告警（60min 阈值，计时器红色闪烁 + 告警中心联动）
- [x] 终端卡片展开详情面板（注册信息 Contact/UA/到期时间 + 最近 5 条 CDR）
- [x] 检查生产服务器与本地代码同步状态
- [x] 实际测试生产服务器所有功能（API 验证通过，H.323 服务运行正常）
- [x] 代码备份至生产服务器 /root/SIP代码/20260325_110827_terminal_enhancements_complete

## 诊断测试号码功能（2026-03-25）

- [x] 生产服务器：创建 diagnostic_calls 数据表（MySQL）
- [x] 生产服务器：配置 Asterisk 诊断拨号计划（9000 综合/9001 音频回声/9002 公告/9003 视频）
- [x] 生产服务器：配置 Kamailio 路由 9000-9003 号码转发到 Asterisk
- [x] 生产服务器：创建 Asterisk AGI 脚本自动记录诊断通话到 MySQL
- [x] 生产服务器：扩展 kamailio-api.js 诊断 API（/diagnostic/summary、/diagnostic/calls、/diagnostic/record）
- [x] 后端：新增 diagnostic tRPC 路由（summary、calls）
- [x] 前端：新增诊断测试中心页面（DiagnosticCenter.tsx）
- [x] 前端：侧边栏新增「诊断测试中心」导航入口（Stethoscope 图标）

## 生产部署与备份（2026-03-25）

- [x] 保存最新检查点
- [x] 构建生产版本
- [x] 部署到生产服务器 (115.190.186.60)
- [ ] 验证 Web 登录管理功能
- [x] 全套文件备份到 60 服务器根目录

## 本地开发与一键部署（2026-03-25）

- [x] 分析项目结构和依赖
- [x] 创建 Mac 一键开发启动脚本
- [x] 创建 Windows 一键开发启动脚本
- [x] 创建一键部署到生产服务器脚本（Mac/Windows）
- [x] 编写完整开发部署指南文档
- [x] 全套文件备份到 60 服务器根目录
