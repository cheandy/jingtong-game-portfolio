# 周净同的游戏设计作品集

一个以游戏案例、实机截图、策划档案与网页试玩为核心的作品集。构建时从 JSON 生成独立 HTML 页面，浏览器使用原生 CSS 和 JavaScript。目录路由包含自己的 `index.html`，支持直达与刷新。作品集当前没有站点账号或后端服务。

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
5. 运行 `node build.mjs` 和 `node serve.mjs`，检查新页面、筛选、手机布局和试玩。详情在 `projects/<id>/`，档案在 `design/<id>/`，有已批准的实物文件才会生成 `play/<id>/`。首页代表作由 `content/site.json` 的 `featured` 控制。

## 发布与自动部署

GitHub Pages 首选同一 Git 仓库配合 Actions。在仓库 Settings → Pages 将 Source 设为 GitHub Actions 后，推送到 `main` 或手动执行 Publish portfolio to GitHub Pages。`configure-pages` 提供正式域名和可能的仓库子路径，构建使用它生成 canonical、社交分享与 sitemap。排查时在 Actions 打开 build 和 deploy 日志，检查 Pages 发布来源及 `dist/index.html`。

也可将静态产物部署至 Vercel、Cloudflare Pages 或 Netlify，构建命令为 `node build.mjs`，输出目录为 `dist`。部署时需确保有尾斜杠的目录索引可访问，完整的绝对站点地址可经 `SITE_URL` 指定。需要验证页面和游戏时，可运行 `python reports/browser-check.py <站点地址>`，其中测试使用 Python Playwright 和已安装的 Chrome、Edge。

## 公开范围

- 《研途》与《末日拾荒者》公开实机截图和玩法介绍。
- 《游戏造物局》公开 2026-11-03 离线展示版。刊发包剔除了未经单独确认的第三方参考游戏宣传图，沿用原程序的卡牌插画回退，保留玩法与参考匹配。账号服务器和数据库未进入发布目录。
- 《星际棋战》和行业调研以非官方策划案例展示。使用站点自绘图形作为封面，原始角色美术、海报、客户端、服务端与原始报告留作备查。
- 联系方式与原始简历留在本地。扫描依据与详细发布核查见本地 `reports/` 目录。
