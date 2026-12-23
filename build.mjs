import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const source = join(root, 'public');
const staging = join(root, '.stage');
const output = join(root, 'dist');
const stylesheetVersion = createHash('sha256').update(await readFile(join(source, 'styles.css'))).digest('hex').slice(0, 10);
const scriptVersion = createHash('sha256').update(await readFile(join(source, 'site.js'))).digest('hex').slice(0, 10);
const iconVersion = createHash('sha256').update(await readFile(join(source, 'favicon.svg'))).digest('hex').slice(0, 10);
const preview = process.argv.includes('--preview');
const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL.replace(/\/?$/, '/')) : null;
if (siteUrl && siteUrl.protocol !== 'https:') throw new Error('SITE_URL must use HTTPS');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const json = async path => JSON.parse(await readFile(join(root, path), 'utf8'));
const site = await json('content/site.json');
const projects = await Promise.all(site.order.map(async id => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Invalid project ID');
  const project = await json(`content/${id}.json`);
  if (project.id !== id) throw new Error(`Project ID mismatch: ${id}`);
  return project;
}));

const byId = new Map(projects.map(p => [p.id, p]));
if (byId.size !== projects.length || !byId.has(site.featured)) throw new Error('Check project IDs and featured project');
for (const p of projects) {
  if (p.related && !byId.has(p.related)) throw new Error(`Unknown related project: ${p.related}`);
  const showcaseAssets = p.demo?.showcases?.flatMap(({file, poster, interactive}) => [file, poster, interactive]) ?? [];
  for (const path of [p.cover, p.demo?.file, ...showcaseAssets, ...p.gallery?.map(([file]) => file) ?? []].filter(Boolean)) {
    if (!/^(?:media|demos)\/[a-z0-9/.-]+$/.test(path) || !path.split('/').every(part => part && part !== '.' && part !== '..')) {
      throw new Error(`Invalid asset path: ${path}`);
    }
  }
}

await rm(staging, { recursive: true, force: true });
function copyAssets(folder) {
  const projectFolders = new Set(['media', 'demos'].map(name => join(folder, name)));
  return cp(folder, staging, {
    recursive: true, force: false,
    filter: path => !projectFolders.has(dirname(path)) || byId.has(basename(path)),
  });
}
await copyAssets(source);
if (preview && existsSync(join(root, '.local/assets'))) {
  await copyAssets(join(root, '.local/assets'));
}
const exists = path => path && existsSync(join(staging, path));
const hasDemo = p => Boolean(exists(p.demo?.file));
const projectPage = p => `projects/${p.id}/`;
const playPage = p => `play/${p.id}/`;
const notePage = p => `design/${p.id}/`;
const planPage = p => `${notePage(p)}plan/`;
const sheetPage = (p, index = 0) => `${notePage(p)}config/${index ? (index + 1) + '/' : ''}`;
const nav = [
  ['', '首页'], ['projects/', '作品'], ['play/', '试玩'], ['design/', '策划档案'], ['about/', '关于']
];
const relative = (from, to) => {
  const [path, hash] = to.split('#');
  const rel = posix.relative(from, path || '.') || '.';
  return `${rel}${!path || path.endsWith('/') ? '/' : ''}${hash ? `#${hash}` : ''}`;
};
const link = (url, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}">${esc(label)}</a>`;
const button = (from, to, label, kind = '') => link(relative(from, to), label, `button ${kind}`);
const image = (from, file, alt, eager = false, className = '') =>
  `<img src="${esc(relative(from, file))}" alt="${esc(alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}${className ? ` class="${esc(className)}"` : ''}>`;
const art = (from, p, eager = false) => exists(p.cover)
  ? image(from, p.cover, p.coverAlt, eager, p.coverTop ? 'cover-top' : '')
  : `<div class="case-art art-${esc(p.id)}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
const hasMainScreen = p => Boolean(p.mainScreenLabel && exists(p.cover));
const mainScreenImage = (from, p, className) =>
  `<a class="${className} zoom-image" data-lightbox href="${relative(from, p.cover)}" aria-label="放大查看${esc(p.mainScreenLabel)}">${art(from, p, true)}</a>`;
const tags = p => `<ul class="tags" aria-label="项目标签">${p.tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul>`;
const status = p => `<span class="status${hasDemo(p) ? ' playable' : ''}">${esc(p.status)}</span>`;
const header = (eyebrow, title, desc) =>
  `<header class="page-intro"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1>${desc ? `<p class="lede">${esc(desc)}</p>` : ''}</header>`;
const playLink = (from, p, kind = 'primary') =>
  hasDemo(p) ? button(from, playPage(p), '开始试玩', kind) : '';

function documentLinks(from, p) {
  if (!p.archive.plan) return '';
  return `<div class="document-links">
    ${link(relative(from, planPage(p)), '查看完整策划案', 'text-link')}
    ${link(relative(from, sheetPage(p)), '查看数值配置表', 'text-link')}
  </div>`;
}

function sheetTable(sheet) {
  const widths = sheet.columns.map((label, i) => {
    const longest = Math.max(label.length, ...sheet.rows.map(row => row[i]?.length || 0));
    return Math.min(i ? 26 : 10, Math.max(5, longest + 1));
  });
  const rowHtml = row => row.map(cell => typeof cell === 'string'
    ? `<td>${esc(cell)}</td>`
    : `<td colspan="${cell.span}">${esc(cell.text)}</td>`).join('');
  return `<div class="sheet-scroll" tabindex="0" role="region" aria-label="${esc(sheet.name)}">
    <table aria-label="${esc(sheet.name)}">
      <thead><tr>${sheet.columns.map((label, i) => `<th scope="col" style="--col-width:${widths[i]}rem">${esc(label)}</th>`).join('')}</tr></thead>
      <tbody>${sheet.rows.map(row => `<tr>${rowHtml(row)}</tr>`).join('')}</tbody>
    </table>
    <p hidden data-empty>没有匹配的行，请更换关键词。</p>
  </div>`;
}

async function documentPages(p) {
  const {pages, sections} = p.archive.plan;
  const plan = planPage(p);
  const folder = `media/${p.id}/plan`;
  const images = Array.from({length: pages}, (_, i) => `${folder}/${i + 1}.webp`);
  const pdf = `${folder}/plan.pdf`;
  for (const file of [pdf, ...images]) {
    if (!exists(file)) throw new Error(`Missing plan asset: ${file}`);
  }
  const back = from => link(relative(from, notePage(p)), `${p.title} · 策划档案`, 'back-link');
  await page(plan, 'design/', `${p.title} · 完整策划案`, p.archive.summary, `
    ${back(plan)}
    <div class="reader-heading">
      <h1>完整策划案</h1>
      <div class="actions">
        ${button(plan, pdf, `打开 PDF · ${pages} 页`, 'primary')}
        ${button(plan, sheetPage(p), '查看数值配置表')}
      </div>
    </div>
    <div class="plan-reader">
      <nav class="plan-index" aria-label="策划案目录">
        ${[['封面', 1], ['目录', 2], ...sections].map(([label, n]) =>
          `<a href="#page-${n}"><span>${String(n).padStart(2, '0')}</span>${esc(label)}</a>`).join('')}
      </nav>
      <div class="plan-pages">
        ${images.map((file, i) => `<a id="page-${i + 1}" href="${relative(plan, pdf)}#page=${i + 1}" title="在 PDF 中查看第 ${i + 1} 页">
          ${image(plan, file, `${p.title}策划案，第 ${i + 1} 页，共 ${pages} 页`, i === 0)}
        </a>`).join('')}
        ${link('#main', '回到目录', 'text-link')}
      </div>
    </div>`, p.cover);

  const sheets = await json(`content/${p.id}-sheets.json`);
  for (const [index, sheet] of sheets.entries()) {
    const from = sheetPage(p, index);
    await page(from, 'design/', `${p.title} · ${sheet.name}`, `${p.title}数值配置表`, `
      ${back(from)}
      <div class="reader-heading">
        <h1>数值配置表</h1>
        ${link(relative(from, plan), '查看完整策划案', 'text-link')}
      </div>
      <nav class="sheet-tabs" aria-label="工作表">
        ${sheets.map(({name}, i) => `<a href="${relative(from, sheetPage(p, i))}"${i === index ? ' aria-current="page"' : ''}>${esc(name.split('（')[0])}</a>`).join('')}
      </nav>
      <section class="sheet-view">
        <div class="sheet-tools">
          <h2>${esc(sheet.name)}</h2>
          <span role="status">${sheet.rows.length} 行</span>
          <input type="search" placeholder="搜索当前工作表" aria-label="搜索当前工作表" hidden>
        </div>
        ${sheet.title ? `<p>${esc(sheet.title)}</p>` : ''}
        <p data-scroll-hint hidden>左右滚动可查看更多列 →</p>
        ${sheetTable(sheet)}
      </section>`, p.cover);
  }
}

function flowDiagram(design, compact = false) {
  const steps = design.steps.map(([name, copy], index) => `<li>
    ${compact ? '' : `<span class="flow-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>`}
    <strong>${esc(name)}</strong>${compact ? '' : `<span class="flow-copy">${esc(copy)}</span>`}
  </li>`).join('');
  return `<figure class="design-flow ${compact ? 'compact-flow' : 'expanded-flow'}">
    ${compact ? '' : `<figcaption>${esc(design.flowTitle)}</figcaption>`}
    <ol class="flow-nodes" role="list" aria-label="${esc(design.flowTitle)}" style="--steps:${design.steps.length}">${steps}</ol>
    ${!compact && design.feedback ? `<p class="flow-return"><span class="flow-return-arrow" aria-hidden="true"></span><span>${esc(design.feedback)}</span></p>` : ''}
  </figure>`;
}

async function page(path, group, title, desc, body, media) {
  const url = siteUrl && new URL(path, siteUrl);
  const metaImage = siteUrl && exists(media) && new URL(media, siteUrl);
  const in404 = path === '404.html';
  const from = in404 ? '' : path;
  const navHref = target => in404 && siteUrl ? new URL(target, siteUrl).href : relative(from, target);
  const index = path === '';
  const fullTitle = index ? `${site.name}｜${site.title}` : `${title}｜${site.name}`;
  const icon = `${navHref('favicon.svg')}?v=${iconVersion}`;
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#11151e">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta name="twitter:card" content="${metaImage ? 'summary_large_image' : 'summary'}">
  ${preview ? '<meta name="robots" content="noindex, nofollow">' : url ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
  ${metaImage ? `<meta property="og:image" content="${esc(metaImage)}">` : ''}
  <link rel="icon" href="${icon}" type="image/svg+xml">
  <link rel="preload" href="${navHref('fonts/fusion-pixel-12px-sc.woff2')}" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${navHref('styles.css')}?v=${stylesheetVersion}">
  <script src="${navHref('site.js')}?v=${scriptVersion}" defer></script>
</head>
<body>
  <a class="skip" href="#main">跳至内容</a>
  <header class="site-header">
    <div class="frame topbar">
      <a class="brand" href="${navHref('')}" aria-label="${esc(site.name)}，作品集首页"><img class="brand-logo" src="${icon}" alt="" width="40" height="40"><span><strong>${esc(site.name)}</strong><small>${esc(site.title)}</small></span></a>
      <nav aria-label="站点导航">${nav.map(([target, name]) =>
        `<a href="${navHref(target)}"${group === target ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
    </div>
  </header>
  <main id="main" class="frame">${body}</main>
  <footer class="site-footer"><div class="frame footer-inner"><span>${esc(site.name)} <small>${esc(site.title)}</small></span>${link(navHref('about/'), '关于作者')}</div></footer>
</body>
</html>
`;
  const destination = join(staging, in404 ? path : `${path}index.html`);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html);
}

function awards(p) {
  if (!p.awards) return '';
  return `<dl class="awards" aria-label="结项荣誉">${p.awards.map(([scope, award]) =>
    `<div><dt>${esc(scope)}</dt><dd>${esc(award)}</dd></div>`).join('')}</dl>`;
}

function card(from, p, eager = false) {
  return `<article class="project-card" data-category="${esc(p.category)}">
    <a class="card-visual" href="${relative(from, projectPage(p))}" aria-label="查看${esc(p.title)}详情">${art(from, p, eager)}</a>
    <div class="card-info">
      <div class="card-meta"><span>${esc(p.type)}</span>${status(p)}</div>
      <h3>${link(relative(from, projectPage(p)), p.title)}</h3>
      <p>${esc(p.summary)}</p>${awards(p)}${tags(p)}
      <div class="actions">${button(from, projectPage(p), '项目详情')}</div>
    </div>
  </article>`;
}

const feature = byId.get(site.featured);
const playable = projects.filter(hasDemo);
const featuredDemo = playable[0];
const homeEntries = [
  ['projects/', '全部作品', `${projects.length} 个项目`],
  ['play/', '在线试玩', `${playable.length} 个浏览器 Demo`],
  ['design/', '策划档案', `${projects.length} 份设计案例`],
  ['about/', '关于我', '个人技能'],
];
await page('', '', '首页', site.description, `
  <section class="home-hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow hero-name"><span class="accent-rule" aria-hidden="true"></span><span>${esc(site.name)}</span> <span lang="en">${esc(site.english)}</span></p>
      <h1 id="hero-title">${esc(site.title)}</h1>
    </div>
    <nav class="home-entry" aria-label="作品集入口">
      ${homeEntries.map(([url, label, detail]) => `<a href="${url}"><strong>${label}</strong><span>${detail}</span></a>`).join('')}
    </nav>
  </section>
  <section class="home-work" aria-labelledby="home-work-title">
    <div class="section-heading"><h2 id="home-work-title">作品</h2>${link('projects/', '浏览全部作品', 'text-link')}</div>
    <div class="project-grid">${projects.map((p, index) => card('', p, index < 2)).join('')}</div>
  </section>`, feature.cover);

const categories = [...new Set(projects.map(p => p.category))];
await page('projects/', 'projects/', '作品', '浏览周净同的游戏项目、后台系统、设计提案和调研报告。', `
  ${header('PROJECTS', '作品', '游戏项目、后台系统、设计提案与调研报告。')}
  <div class="filter-bar" data-filters hidden role="group" aria-label="按项目类型筛选">
    ${['全部', ...categories].map((c, index) =>
      `<button type="button" data-filter="${esc(index ? c : '')}" aria-pressed="${!index}">${esc(c)}</button>`).join('')}
    <span class="filter-count" data-count role="status"></span>
  </div>
  <div class="project-grid" data-catalog>${projects.map((p, index) => card('projects/', p, index < 2)).join('')}</div>`, feature.cover);

for (const p of projects) {
  const from = projectPage(p);
  const gallery = (p.gallery ?? []).filter(([file]) => exists(file));
  const mainScreen = hasMainScreen(p);
  const projectGallery = mainScreen ? gallery.filter(([file]) => file !== p.cover) : gallery;
  const a = p.archive;
  const design = a.design;
  const designHeading = design?.heading ?? (p.category === '行业调研' ? '研究方法' : '核心玩法');
  const rulesTitle = design?.rulesTitle ?? '规则与系统关系';
  const archiveLabel = a.label ?? '策划档案';
  const note = notePage(p);
  if (a.plan) await documentPages(p);
  await page(from, 'projects/', p.title, p.summary, `
    ${link(relative(from, 'projects/'), '全部作品', 'back-link')}
    <header class="detail-hero${mainScreen ? ' detail-hero-screen' : ''}">
      <div><p class="eyebrow">${esc(p.english)}</p><div class="detail-status">${status(p)}<span>${esc(p.type)}</span></div>
        <h1>${p.title.split('｜').map(part => `<span>${esc(part)}</span>`).join(' ')}</h1><p class="lede">${esc(p.summary)}</p>${awards(p)}
        ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
        <div class="actions">${playLink(from, p)}${button(from, note, `阅读${archiveLabel}`)}${p.galleryTitle && projectGallery.length ? link('#project-gallery', '查看图集', 'button') : ''}</div>
        ${documentLinks(from, p)}
      </div>
      ${mainScreen ? '' : `<div class="detail-visual">${art(from, p, true)}</div>`}
    </header>
    ${mainScreen ? `<section id="main-interface" class="main-interface" aria-labelledby="main-interface-title">
      <div class="section-heading"><h2 id="main-interface-title">${esc(p.mainScreenLabel)}</h2></div>
      ${mainScreenImage(from, p, 'main-interface-image')}
    </section>` : ''}
    <dl class="project-facts"><div><dt>个人职责</dt><dd>${esc(p.role)}</dd></div></dl>
    ${p.contributions ? `<section class="case-section contributions" id="contributions">
      <h2>我独立完成的后台工作</h2>
      <dl class="backend-metrics">${p.backendMetrics.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <dl class="backend-work">${p.contributions.map(([title, detail]) => `<div><dt>${esc(title)}</dt><dd>${esc(detail)}</dd></div>`).join('')}</dl>
    </section>` : ''}
    ${design && (design.heading || p.category !== '行业调研') ? `<section class="case-section"><h2>${esc(designHeading)}</h2>${flowDiagram(design)}
      ${link(relative(from, note + '#design-rules'), `查看${rulesTitle}`, 'text-link')}</section>` : ''}
    <div class="case-columns">${p.sections.map(([name, copy]) => `
      <section class="case-section"><h2>${esc(name)}</h2>
        ${Array.isArray(copy)
          ? `<ul class="case-points">${copy.map(([label, detail]) => `<li><strong>${esc(label)}</strong> ${esc(detail)}</li>`).join('')}</ul>`
          : `<p>${esc(copy)}</p>`}
      </section>`).join('')}</div>
    ${projectGallery.length ? `<section id="project-gallery" class="case-section"><div class="section-heading"><h2>${esc(p.galleryTitle ?? (mainScreen ? '更多实机截图' : '实机截图'))}</h2>${p.captureLabel ? `<p class="source-note">${esc(p.captureLabel)}</p>` : ''}</div>
      <div class="gallery${projectGallery.length === 2 ? ' gallery-pair' : ''}">${projectGallery.map(([file, caption]) => `<figure><a data-lightbox href="${relative(from, file)}">${image(from, file, caption)}</a><figcaption>${esc(caption)}</figcaption></figure>`).join('')}</div></section>` : ''}
    <aside class="case-next"><div><h2>体验与延伸</h2><p>${esc(hasDemo(p) ? p.demo.controls : p.availability)}</p></div>
      <div class="actions">${playLink(from, p)}${p.related ? button(from, projectPage(byId.get(p.related)), '查看星际棋战') : button(from, note, archiveLabel)}</div>
    </aside>`, p.cover);

  const chapters = [
    ...(design ? [[design.flowTitle, '#design-flow'], [rulesTitle, '#design-rules']] : []),
    ...(design && gallery.length ? [[p.galleryTitle ?? '实机对照', '#design-captures']] : []),
    ...a.chapters.map(([name], index) => [name, `#chapter-${index + 1}`]),
  ];
  await page(note, 'design/', a.title, a.summary, `
    ${link(relative(note, 'design/'), '全部策划档案', 'back-link')}
    <div class="reading-layout"><article>
      ${header(a.kind, a.title, a.summary)}${awards(p)}
      ${documentLinks(note, p)}
      ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
      ${design ? `<section id="design-flow" class="archive-section">
        <h2>${esc(designHeading)}</h2><p>${esc(design.core)}</p>
        ${flowDiagram(design)}
      </section>
      <section id="design-rules" class="archive-section">
        <h2>${esc(rulesTitle)}</h2>
        <dl class="design-rules">${design.rules.map(([name, decision, effect]) => `<div>
          <dt>${esc(name)}</dt><dd>${esc(decision)}</dd><dd class="design-effect"><span class="effect-mark" aria-hidden="true">↳ </span>${esc(effect)}</dd>
        </div>`).join('')}</dl>
      </section>` : ''}
      ${design && gallery.length ? `<section id="design-captures" class="archive-section"><h2>${esc(p.galleryTitle ?? '实机对照')}</h2>${p.captureLabel ? `<p class="source-note">${esc(p.captureLabel)}</p>` : ''}<div class="archive-captures">
        ${gallery.map(([file, caption]) => `<figure><a data-lightbox href="${relative(note, file)}">${image(note, file, caption)}</a><figcaption>${esc(caption)}</figcaption></figure>`).join('')}
      </div></section>` : ''}
      ${a.chapters.map(([name, copy], index) => `<section class="case-section" id="chapter-${index + 1}"><h2>${esc(name)}</h2><p>${esc(copy)}</p></section>`).join('')}
      <p class="source-note">依据 ${esc(a.source)}</p>
    </article><aside class="contents"><h2>章节</h2><ul>${chapters.map(([name, target]) =>
      `<li>${link(target, name)}</li>`).join('')}</ul>
      ${button(note, from, '查看项目详情')}${playLink(note, p)}</aside></div>`, p.cover);

  if (hasDemo(p)) {
    const d = p.demo;
    const play = playPage(p);
    const game = relative(play, d.file) + (d.revision ? `?v=${encodeURIComponent(d.revision)}` : '');
    const showcases = d.showcases ?? [];
    for (const {file, poster, interactive} of showcases) {
      for (const asset of [file, poster, interactive]) {
        if (!exists(asset)) throw new Error(`Missing showcase asset: ${asset}`);
      }
    }
    await page(play, 'play/', d.title ?? p.title, p.summary, `
      <div class="player-page">
        ${link(relative(play, 'play/'), '返回试玩中心', 'back-link')}
        <div class="player-heading"><h1>${esc(d.title ?? p.title)}</h1>${status(p)}</div>
        <div class="player" data-player>
          <div class="player-toolbar"><span data-player-status aria-live="polite">浏览器试玩</span><div class="actions">
            <button class="button" type="button" data-reload>重新载入</button><button class="button primary" type="button" data-fullscreen>全屏体验</button>
          </div></div>
          <iframe title="${esc(p.title)}试玩" src="${game}" allow="autoplay; fullscreen" allowfullscreen></iframe>
        </div>
        <div class="player-notes"><div><h2>操作方法</h2><p>${esc(d.controls)}</p></div><div><h2>设备与存档</h2><p>${esc(d.compatibility)} ${esc(d.storage)}</p></div></div>
        <div class="actions">${button(play, from, '返回项目详情')}<a class="button" href="${game}" target="_blank" rel="noopener">在新标签打开 Demo</a></div>
        ${showcases.length ? `<section class="case-section" data-showcases aria-labelledby="server-showcase-title">
          <h2 id="server-showcase-title">服务版功能演示</h2>
          <p class="source-note">交互演示使用示例数据，操作仅在当前演示中生效。</p>
          <div class="player-showcases">${showcases.map(({title, description, file, poster, interactive, revision}) => `
            <article class="showcase-card">
              ${image(play, poster, '')}
              <div class="showcase-copy"><h3>${esc(title)}</h3><p>${esc(description)}</p>
                <a class="button primary" href="${esc(relative(play, interactive))}${revision ? `?v=${encodeURIComponent(revision)}` : ''}" data-showcase-title="${esc(title)}">体验${esc(title)}</a>
                <details><summary>查看原版录屏</summary>
                  <video controls playsinline preload="none" poster="${esc(relative(play, poster))}" aria-label="${esc(title)}演示视频">
                    <source src="${esc(relative(play, file))}" type="video/webm">
                    ${link(relative(play, file), `打开${title}演示视频`)}
                  </video>
                </details>
              </div>
            </article>`).join('')}
          </div>
          <div class="showcase-panel" id="showcase-preview" data-showcase-panel hidden>
            <div class="showcase-bar"><h3 tabindex="-1"></h3><button class="button" type="button" data-showcase-close>收起演示</button></div>
          </div>
        </section>` : ''}
        ${d.credits ? `<section id="credits" class="case-section player-credits"><h2>素材与技术来源</h2>
          ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
          <dl>${d.credits.map(([label, copy]) => `<div><dt>${esc(label)}</dt><dd>${esc(copy)}</dd></div>`).join('')}</dl>
          <div class="actions">${d.guideline ? link(d.guideline, '《崩坏：星穹铁道》同人创作指引', 'text-link') : ''}${d.licenses.filter(([, file]) => exists(file)).map(([label, file]) =>
            link(relative(play, file), label, 'text-link')).join('')}</div>
        </section>` : ''}
      </div>`, p.cover);
  }
}

await page('play/', 'play/', '试玩中心', '在浏览器里体验作品集中的可玩游戏。', `
  ${header('PLAY', '试玩中心', '选择游戏，在浏览器中开始试玩。')}
  ${playable.length ? `<ul class="play-list">${playable.map(p => `<li>
    <h2>${esc(p.title)}</h2>
    <a class="button primary" href="${relative('play/', playPage(p))}" aria-label="开始试玩${esc(p.title)}">开始试玩</a>
  </li>`).join('')}</ul>` : '<p class="notice">当前没有可公开启动的浏览器 Demo。</p>'}`, featuredDemo?.cover);

await page('design/', 'design/', '策划档案', '浏览玩法循环、业务流程、系统关系和调研方法。', `
  ${header('DESIGN ARCHIVES', '策划档案', '玩法循环、业务流程、系统关系与调研方法。')}
  <div class="archive-grid">${projects.map(p => `<article class="archive-card">
      <p class="eyebrow">${esc(p.archive.kind)} <span class="eyebrow-divider"></span> ${esc(p.title)}</p>
      <h2>${link(relative('design/', notePage(p)), p.archive.title)}</h2><p>${esc(p.archive.summary)}</p>
      ${p.archive.design ? flowDiagram(p.archive.design, true) : ''}
      ${link(relative('design/', notePage(p)), `查看${p.archive.label ?? '策划档案'}`, 'text-link')}
  </article>`).join('')}</div>`, feature.cover);

const toolNames = names => names.map(name => `<span>${esc(name)}</span>`).join('、');
await page('about/', 'about/', '关于', '周净同的教育背景、个人技能、AI 使用经验与近期游玩的游戏。', `
  ${header(site.english, site.name)}
  <div class="about-layout">
    <div class="about-profile">
      <section><h2>教育背景</h2><p>${esc(site.background)}</p></section>
      <section><h2>个人技能</h2><dl class="skill-list">
        ${site.skills.map(([title, body]) => `<div><dt>${esc(title)}</dt><dd>${esc(body)}</dd></div>`).join('')}
      </dl></section>
    </div>
    <section id="ai" class="ai-profile" aria-labelledby="ai-title">
      <h2 id="ai-title">AI 使用能力</h2>
      <p>${esc(site.ai.intro)}</p>
      <dl class="ai-tools">
        ${site.ai.categories.map(({name, primary, tools}) => `<div>
          <dt>${esc(name)}</dt>
          <dd>${primary ? `<strong>主用 ${toolNames(primary)}</strong>` : ''}${toolNames(tools)}</dd>
        </div>`).join('')}
        <div class="subscriptions"><dt>每月订阅</dt><dd>${toolNames(site.ai.subscriptions)}</dd></div>
      </dl>
    </section>
    <section class="game-experience"><h2>游戏经历（近期在玩）</h2>
      ${site.gamesPlayed.map(({category, games}) => `<h3>${esc(category)}</h3>
        <dl class="play-history">${games.map(([name, duration, ...milestones]) => `<div>
          <dt>${esc(name)}</dt><dd>${esc(duration)}</dd>
          ${milestones.length ? `<dd class="milestones">${esc(milestones.join('、'))}</dd>` : ''}
        </div>`).join('')}</dl>`).join('')}
      <p class="play-notes">${esc(site.playNotes)}</p>
    </section>
  </div>
  <div class="actions">${button('about/', 'projects/', '浏览作品', 'primary')}${button('about/', 'design/', '查看策划档案')}</div>`);

await page('404.html', undefined, '页面未找到', '找不到请求的页面。', `
  ${header('404', '页面未找到', '你可以从首页或作品中心继续浏览。')}
  <div class="actions">${link(siteUrl?.href ?? './', '返回首页', 'button primary')}</div>`);

await writeFile(join(staging, '.nojekyll'), '');
if (siteUrl && !preview) {
  const urls = ['', ...nav.slice(1).map(([target]) => target),
    ...projects.flatMap(p => [projectPage(p), notePage(p), ...(hasDemo(p) ? [playPage(p)] : [])])];
  await writeFile(join(staging, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url =>
    `<url><loc>${esc(new URL(url, siteUrl))}</loc></url>`).join('')}</urlset>\n`);
  await writeFile(join(staging, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', siteUrl)}\n`);
}

await rm(output, { recursive: true, force: true });
await rename(staging, output);
const { mtime } = await stat(output);
console.log(`${preview ? 'Preview' : 'Release'} built at ${mtime.toISOString()}: ${projects.length} projects, ${playable.length} demos.`);
