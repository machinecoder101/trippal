# banban · 伴伴 1.0

面向出境与来华旅行者的对话式助理。开发入口为 [页面总览](handoff/index.html)、[产品与交互规范](design.md)、[服务接口类型](handoff/contracts.ts) 和 [可交互前端](index.html)。本次交付只采用 handoff/screens 下的视觉稿，仓库根目录旧图已归档，不作为验收依据。

解压后打开 handoff/index.html 查看页面与组件。主应用无构建依赖，保留 vendor 目录。可在项目目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 http://127.0.0.1:8080/ 。跨设备邀请需要 HTTPS、双方可访问的站点及可用的 PeerJS 信令。使用 file 协议时无法建联。

公开站点只分发 index.html、vendor/peer.js 与 vendor/qr.js。严禁将服务密钥放入前端。当前数据为页面内存，刷新前导出需要保留的账单。正式上线依赖见开发规范。
