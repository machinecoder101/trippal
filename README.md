# banban · 伴伴 1.5

**[我的伴伴名片 · 首页入口与设计预览](groups/card-design/)**

**[伴伴群 · 设计预览与交互原型](groups/)**

**[AI 代打电话 · 10 张页面预览及交互原型](calls/)**

面向出境与来华旅行者的对话式助理。开发入口为 [页面总览](handoff/index.html)、[产品与交互规范](design.md)、[服务接口类型](handoff/contracts.ts) 和 [可交互前端](index.html)。本次交付只采用 handoff/screens 下的视觉稿，仓库根目录旧图已归档，不作为验收依据。

解压后打开 handoff/index.html 查看页面与组件。主应用无构建依赖，保留 vendor 目录。可在项目目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 http://127.0.0.1:8080/ 。跨设备邀请需要 HTTPS、双方可访问的站点及可用的 PeerJS 信令。使用 file 协议时无法建联。

公开站点分发 index.html、account.js、account.css 与 vendor 目录。国际号码组件使用 libphonenumber-js 1.12.25，许可证见 vendor/phone.LICENSE 和 vendor/phone.LICENSE.Apache。严禁将服务密钥放入前端。默认数据只在内存中。私人伴伴只保留当前事项，不保存问答。个人设置可开启同行资料的本机保存，媒体和连接不保存。刷新前导出需要保留的账单。群助手依据明确提及与群内结构化数据在本地生成操作卡片。正式上线依赖见开发规范。

## 账号与登录

[登录入口](index.html#login) · [账号开发说明](handoff/auth.md) · [账号界面](handoff/index.html#identity)

手机号是唯一登录方式，也可点击「跳过注册，直接体验」或打开 #guest 进入游客模式。当前公开页面没有接入短信服务，登录后的完整设计请查看 handoff/index.html。启用前按 handoff/auth.md 接入服务端认证与业务权限校验。

## 项目资料

- [30 天用户验证与获客执行手册（PDF）](output/pdf/banban-30-day-plan.pdf) 包含赴日旅客试点计划、每周清单和指标复盘表。下载后可在支持表单的 PDF 阅读器中勾选。
- [手册生成脚本](scripts/build_30_day_plan.py) 使用 macOS 的 STHeiti 字体，依赖 Python、reportlab 和 pypdf。从仓库根目录运行 `python3 scripts/build_30_day_plan.py` 会覆盖手册，请先另存已填写的副本。
- 历史设计交付包包括 [v1](banban-design-v1.zip)、[v1.1](banban-design-v1.1.zip)、[v1.2](banban-design-v1.2.zip)、[v1.3](banban-design-v1.3.zip)、[v1.4](banban-design-v1.4.zip) 和 [v1.5](banban-design-v1.5.zip)。当前开发请以主分支源码和 handoff 目录为准。
