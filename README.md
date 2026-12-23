# 周净同的个人作品集

收录项目案例、调研报告、策划档案与可在线试玩的作品。构建时从 JSON 生成独立 HTML 页面，浏览器使用原生 CSS 和 JavaScript。目录路由包含自己的 `index.html`，支持直达与刷新。作品集当前没有站点账号或后端服务。

## 本地启动

需要 Node.js 22 或以上。在此目录运行：

```powershell
node build.mjs
node serve.mjs
```

在浏览器打开终端显示的本地地址，默认 `http://127.0.0.1:4173/`。修改配置后重新运行构建，刷新页面即可。默认构建只使用 `public/`。用于当前工作区私有校验的 `.local/assets/` 可以用 `node build.mjs --preview` 加入本机预览。该命令的产物含待审查素材，发布前须重新运行正式构建。

## 新增或更新项目

1. 从 `content/` 复制一份结构相近的 JSON，以英文小写和连字符命名并更新 `id`。填写简介、类型、状态、个人职责、版本、核心循环、案例正文和 `archive`。已完成、可玩 Demo、开发中、策划提案或原型验证按实际交付填写。
2. 授权截图放在 `public/media/<id>/`，使用 WebP，通常不超过 1600 像素宽。更新 `cover`、`coverAlt` 和 `gallery`。替换文件可继续使用原路径。
3. 已核准浏览器 Demo 放在 `public/demos/<id>/`。保留资源相对路径，`demo.file` 指向实际入口，填写版本、操作、兼容性与存档说明。分别验证启动、交互、资源、存档、刷新和全屏。新 Demo 使用独有的持久化键，对已经发行的试玩保留原键或提供显式迁移。
4. 编辑 `archive.chapters` 更新网页策划档案。原始文档与联系方式只在得到明确公开授权后接入，检查文档元数据和附带图片。
5. 运行 `node build.mjs` 和 `node serve.mjs`，检查新页面、筛选、手机布局和试玩。详情在 `projects/<id>/`，档案在 `design/<id>/`，有已批准的实物文件才会生成 `play/<id>/`。在 `content/site.json` 中使用 `order` 指定发布的项目 ID 和展示顺序。仅列出的项目及其同名媒体、试玩目录会进入构建产物，使用 `featured` 指定档案头图及首页分享图。

## 策划档案图解

《游戏造物局》和《将军！星际棋战》在项目详情和策划档案中提供全文与配置表。`archive.plan` 指定总页数和章节页码，`public/media/<id>/plan/` 下的 `plan.pdf` 与从 1 开始编号的 WebP 页图均来自同一份匿名 PDF。替换时先清除人员署名、私有链接、提取码及文档元数据，再从公开版生成页图。

配置表从 Excel 生成静态只读页面。安装 openpyxl 后，用 `python tools/import-sheets.py <id> <工作簿路径>` 更新 `content/<id>-sheets.json`，核对公开字段后运行 `node build.mjs`。导入读取已保存的公式结果，支持这两份数据中的水平合并单元格。原始工作簿留在站点目录外。

`archive.design.core` 描述核心玩法。`flowTitle` 和 `steps` 生成节点与方向连接，`feedback` 说明循环如何返回上一步或重新开启。`rules` 各行由系统名、玩家决策和规则结果组成。实机对照使用同一项目中获准发布的 `gallery` 截图。

## 更新《星际棋战》试玩

用项目原始试玩包及官方 Pyodide 314.0.8 核心包运行：

```powershell
python tools/prepare-star-chess.py <原试玩 ZIP> <官方 Pyodide 核心包>
node build.mjs
node serve.mjs
```

准备脚本按原入口选择前端构建，适配相对资源地址，并复制界面实际引用的素材。战斗请求经后台线程在同源 Pyodide 运行，首次交战才加载 Python。崩铁角色图标、立绘、名称和战斗配置的来源在 Demo 下方注明。模拟器、Pyodide、CPython 与字体的许可证随试玩提供。

官方运行时来源为 [Pyodide 314.0.8 发布页](https://github.com/pyodide/pyodide/releases/tag/314.0.8)。仅需其中的 `pyodide-core-314.0.8.tar.bz2`，准备脚本将验证该归档的 SHA‑256。更新原型前端后需复查编队、布阵、开战、两波结算及读档。

## 发布与自动部署

GitHub Pages 首选同一 Git 仓库配合 Actions。在仓库 Settings → Pages 将 Source 设为 GitHub Actions 后，推送到 `main` 或手动执行 Publish portfolio to GitHub Pages。`configure-pages` 提供正式域名和可能的仓库子路径，构建使用它生成 canonical、社交分享与 sitemap。排查时在 Actions 打开 build 和 deploy 日志，检查 Pages 发布来源及 `dist/index.html`。

页面标题使用自托管的 Fusion Pixel 12px 简体中文比例字体。字体和随发行包提供的开放许可证位于 `public/fonts/`。正文由 CSS 中的系统字体栈渲染。 [Fusion Pixel 官方发行版](https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10)

也可将静态产物部署至 Vercel、Cloudflare Pages 或 Netlify，构建命令为 `node build.mjs`，输出目录为 `dist`。部署时需确保有尾斜杠的目录索引可访问，完整的绝对站点地址可经 `SITE_URL` 指定。需要验证页面和游戏时，可运行 `python reports/browser-check.py <站点地址>`，其中测试使用 Python Playwright 和已安装的 Chrome、Edge。

## 公开范围

- 《游戏造物局》浏览器试玩取自 `游戏造物局_服务器部署包_2026-11-26.tar.gz`。使用部署包的前端与新版卡面，沿用浏览器存档键，通过 `browser-forum.js` 在浏览器内保存论坛演示。参考游戏保留匹配资料，图片使用原有的无海报状态。账号服务、管理端和数据库属于独立的服务器部署。
- 《星际棋战》公开非官方浏览器试玩，原包角色素材和引擎来源见试玩页。行业调研以设计流程与案例摘要展示。
- 联系方式与原始简历留在本地。扫描依据与详细发布核查见本地 `reports/` 目录。
