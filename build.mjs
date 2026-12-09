import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const source = join(root, 'public');
const staging = join(root, '.stage');
const output = join(root, 'dist');
const stylesheetVersion = createHash('sha256').update(await readFile(join(source, 'styles.css'))).digest('hex').slice(0, 10);
const preview = process.argv.includes('--preview');
const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL.replace(/\/?$/, '/')) : null;
if (siteUrl && siteUrl.protocol !== 'https:') throw new Error('SITE_URL must use HTTPS');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const json = async path => JSON.parse(await readFile(join(root, path), 'utf8'));
const site = await json('content/site.json');
const order = new Map(site.order.map((id, index) => [id, index]));
const files = (await readdir(join(root, 'content'))).filter(file => file.endsWith('.json') && file !== 'site.json');
const projects = await Promise.all(files.map(file => json(`content/${file}`)));
projects.sort((a, b) => (order.get(a.id) ?? order.size) - (order.get(b.id) ?? order.size));

const byId = new Map(projects.map(p => [p.id, p]));
if (byId.size !== projects.length || !byId.has(site.featured)) throw new Error('Check project IDs and featured project');
for (const p of projects) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id)) throw new Error(`Invalid project ID: ${p.id}`);
  if (p.related && !byId.has(p.related)) throw new Error(`Unknown related project: ${p.related}`);
  for (const path of [p.cover, p.demo?.file, ...p.gallery?.map(([file]) => file) ?? []].filter(Boolean)) {
    if (!/^(?:media|demos)\/[a-z0-9/.-]+$/.test(path) || !path.split('/').every(part => part && part !== '.' && part !== '..')) {
      throw new Error(`Invalid asset path: ${path}`);
    }
  }
}

await rm(staging, { recursive: true, force: true });
await cp(source, staging, { recursive: true, dereference: false });
if (preview && existsSync(join(root, '.local/assets'))) {
  await cp(join(root, '.local/assets'), staging, { recursive: true, force: false });
}
const exists = path => path && existsSync(join(staging, path));
const hasDemo = p => Boolean(exists(p.demo?.file));
const projectPage = p => `projects/${p.id}/`;
const playPage = p => `play/${p.id}/`;
const notePage = p => `design/${p.id}/`;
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
const image = (from, file, alt, eager = false) =>
  `<img src="${esc(relative(from, file))}" alt="${esc(alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const art = (from, p, eager = false) => exists(p.cover)
  ? image(from, p.cover, p.coverAlt, eager)
  : `<div class="case-art art-${esc(p.id)}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
const hasMainScreen = p => Boolean(p.mainScreenLabel && exists(p.cover));
const mainScreenImage = (from, p, className) =>
  `<a class="${className} zoom-image" data-lightbox href="${relative(from, p.cover)}" aria-label="放大查看${esc(p.mainScreenLabel)}">${art(from, p, true)}</a>`;
const tags = p => `<ul class="tags" aria-label="玩法标签">${p.tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul>`;
const status = p => `<span class="status${hasDemo(p) ? ' playable' : ''}">${esc(p.status)}</span>`;
const header = (eyebrow, title, desc) =>
  `<header class="page-intro"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p class="lede">${esc(desc)}</p></header>`;
const playLink = (from, p, kind = 'primary') =>
  hasDemo(p) ? button(from, playPage(p), '开始试玩', kind) : '';

function flowDiagram(design, compact = false) {
  const steps = design.steps.map(([name, copy]) => `<li>
    <strong>${esc(name)}</strong>${compact ? '' : `<span>${esc(copy)}</span>`}
  </li>`).join('');
  return `<figure class="design-flow${compact ? ' compact-flow' : ''}">
    ${compact ? '' : `<figcaption>${esc(design.flowTitle)}</figcaption>`}
    <ol class="flow-nodes" aria-label="${esc(design.flowTitle)}" style="--steps:${design.steps.length}">${steps}</ol>
    ${!compact && design.feedback ? `<p class="flow-return">${esc(design.feedback)}</p>` : ''}
  </figure>`;
}

async function page(path, group, title, desc, body, media) {
  const url = siteUrl && new URL(path, siteUrl);
  const metaImage = siteUrl && exists(media) && new URL(media, siteUrl);
  const in404 = path === '404.html';
  const from = in404 ? '' : path;
  const navHref = target => in404 && siteUrl ? new URL(target, siteUrl).href : relative(from, target);
  const index = path === '';
  const fullTitle = index ? `${site.name}｜游戏设计作品集` : `${title}｜${site.name}`;
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#121617">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta name="twitter:card" content="${metaImage ? 'summary_large_image' : 'summary'}">
  ${preview ? '<meta name="robots" content="noindex, nofollow">' : url ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
  ${metaImage ? `<meta property="og:image" content="${esc(metaImage)}">` : ''}
  <link rel="icon" href="${navHref('favicon.svg')}" type="image/svg+xml">
  <link rel="stylesheet" href="${navHref('styles.css')}?v=${stylesheetVersion}">
  <script src="${navHref('site.js')}" defer></script>
</head>
<body>
  <a class="skip" href="#main">跳至内容</a>
  <header class="site-header">
    <div class="frame topbar">
      <a class="brand" href="${navHref('')}" aria-label="周净同，作品集首页"><span class="brand-logo">JZ</span><span><strong>${esc(site.name)}</strong><small>游戏设计作品集</small></span></a>
      <nav aria-label="站点导航">${nav.map(([target, name]) =>
        `<a href="${navHref(target)}"${group === target ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
    </div>
  </header>
  <main id="main" class="frame">${body}</main>
  <footer class="site-footer"><div class="frame footer-inner"><span>${esc(site.name)} <small>游戏设计作品集</small></span>${link(navHref('about/'), '关于作者')}</div></footer>
</body>
</html>
`;
  const destination = join(staging, in404 ? path : `${path}index.html`);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html);
}

function card(from, p, eager = false) {
  return `<article class="project-card" data-category="${esc(p.category)}">
    <a class="card-visual" href="${relative(from, projectPage(p))}" aria-label="查看${esc(p.title)}详情">${art(from, p, eager)}</a>
    <div class="card-info">
      <div class="card-meta"><span>${esc(p.type)}</span>${status(p)}</div>
      <h3>${link(relative(from, projectPage(p)), p.title)}</h3>
      <p>${esc(p.summary)}</p>${tags(p)}
      <div class="actions">${button(from, projectPage(p), '项目详情')}${playLink(from, p)}</div>
    </div>
  </article>`;
}

const feature = byId.get(site.featured);
const playable = projects.filter(hasDemo);
const featuredDemo = playable[0];
const selectedWork = projects.filter(p => p.id !== feature.id);
const homeEntries = [
  ['projects/', '全部作品', `${projects.length} 个项目`],
  ['play/', '在线试玩', `${playable.length} 个浏览器 Demo`],
  ['design/', '策划档案', `${projects.length} 份设计案例`],
  ['about/', '关于我', '个人背景与设计方法'],
];
await page('', '', '首页', site.description, `
  <section class="home-hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow"><span class="accent-rule"></span>${esc(site.name)} <span class="eyebrow-divider"></span> ${esc(site.english)}</p>
      <h1 id="hero-title"><span>游戏设计</span><span>作品集</span></h1>
      <p class="hero-summary">${esc(site.bio)}</p>
      <nav class="home-entry" aria-label="作品集入口">
        ${homeEntries.map(([url, label, detail]) => `<a href="${url}"><strong>${label}</strong><span>${detail}</span></a>`).join('')}
      </nav>
    </div>
    <article class="home-feature" aria-labelledby="home-feature-title">
      <div class="home-feature-heading">
        <div><p class="eyebrow">代表作</p><h2 id="home-feature-title">${link(relative('', projectPage(feature)), feature.title)}</h2></div>
        <div class="actions">${button('', projectPage(feature), '查看项目')}${playLink('', feature)}</div>
      </div>
      <p class="feature-summary">${esc(feature.summary)}</p>
      ${exists(feature.cover) ? `<div class="feature-media-label"><span>${esc(feature.mainScreenLabel ?? '实机截图')}</span><span>${esc(feature.captureLabel ?? feature.type)}</span></div>` : ''}
      ${hasMainScreen(feature) ? mainScreenImage('', feature, 'hero-visual') : `<div class="hero-visual">${art('', feature, true)}</div>`}
    </article>
  </section>
  <section class="home-work" aria-labelledby="selected-title">
    <div class="section-heading"><h2 id="selected-title">更多作品</h2>${link('projects/', '全部项目', 'text-link')}</div>
    <div class="project-grid">${selectedWork.slice(0, 4).map(p => card('', p)).join('')}</div>
  </section>`, feature.cover);

const categories = [...new Set(projects.map(p => p.category))];
await page('projects/', 'projects/', '作品', '浏览全部游戏项目、玩法提案与调研。', `
  ${header('PROJECTS', '作品', '独立游戏、团队协作、玩法提案与调研。')}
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
  const isGame = p.category !== '行业调研';
  const note = notePage(p);
  await page(from, 'projects/', p.title, p.summary, `
    ${link(relative(from, 'projects/'), '全部作品', 'back-link')}
    <header class="detail-hero${mainScreen ? ' detail-hero-screen' : ''}">
      <div><p class="eyebrow">${esc(p.english)}</p><div class="detail-status">${status(p)}<span>${esc(p.type)}</span></div>
        <h1>${esc(p.title)}</h1><p class="lede">${esc(p.summary)}</p>
        ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
        <div class="actions">${playLink(from, p)}${button(from, notePage(p), '阅读策划档案')}</div>
      </div>
      ${mainScreen ? '' : `<div class="detail-visual">${art(from, p, true)}</div>`}
    </header>
    ${mainScreen ? `<section id="main-interface" class="main-interface" aria-labelledby="main-interface-title">
      <div class="section-heading"><h2 id="main-interface-title">${esc(p.mainScreenLabel)}</h2>
        <p class="source-note">${p.captureLabel ? `${esc(p.captureLabel)} · ` : ''}点击图片放大</p></div>
      ${mainScreenImage(from, p, 'main-interface-image')}
    </section>` : ''}
    <dl class="project-facts"><div><dt>个人职责</dt><dd>${esc(p.role)}</dd></div><div><dt>版本与交付</dt><dd>${esc(p.version)}</dd></div><div><dt>开发与制作</dt><dd>${esc(p.stack)}</dd></div></dl>
    ${design && isGame ? `<section class="case-section"><h2>核心玩法</h2>${flowDiagram(design)}
      ${link(relative(from, note + '#design-rules'), '查看规则与系统关系', 'text-link')}</section>` : ''}
    <div class="case-columns">${p.sections.map(([name, copy]) =>
      `<section class="case-section"><h2>${esc(name)}</h2><p>${esc(copy)}</p></section>`).join('')}</div>
    ${projectGallery.length ? `<section class="case-section"><div class="section-heading"><h2>${mainScreen ? '更多实机截图' : '实机截图'}</h2>${p.captureLabel ? `<p class="source-note">${esc(p.captureLabel)}</p>` : ''}</div>
      <div class="gallery${projectGallery.length === 2 ? ' gallery-pair' : ''}">${projectGallery.map(([file, caption]) => `<figure><a data-lightbox href="${relative(from, file)}">${image(from, file, caption)}</a><figcaption>${esc(caption)}</figcaption></figure>`).join('')}</div></section>` : ''}
    <aside class="case-next"><div><h2>体验与延伸</h2><p>${esc(hasDemo(p) ? p.demo.controls : p.availability)}</p></div>
      <div class="actions">${playLink(from, p)}${p.related ? button(from, projectPage(byId.get(p.related)), '查看星际棋战') : button(from, notePage(p), '策划档案')}</div>
    </aside>`, p.cover);

  const chapters = [
    ...(design ? [[design.flowTitle, '#design-flow'], ['规则与系统关系', '#design-rules']] : []),
    ...(design && gallery.length ? [['实机对照', '#design-captures']] : []),
    ...a.chapters.map(([name], index) => [name, `#chapter-${index + 1}`]),
  ];
  await page(note, 'design/', a.title, a.summary, `
    ${link(relative(note, 'design/'), '全部策划档案', 'back-link')}
    <div class="reading-layout"><article>
      ${header(a.kind, a.title, a.summary)}
      ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
      ${design ? `<section id="design-flow" class="archive-section">
        <h2>${isGame ? '核心玩法' : '研究方法'}</h2><p>${esc(design.core)}</p>
        ${flowDiagram(design)}
      </section>
      <section id="design-rules" class="archive-section">
        <h2>规则与系统关系</h2>
        <dl class="design-rules">${design.rules.map(([name, decision, effect]) => `<div>
          <dt>${esc(name)}</dt><dd>${esc(decision)}</dd><dd class="design-effect"><span class="effect-mark" aria-hidden="true">↳ </span>${esc(effect)}</dd>
        </div>`).join('')}</dl>
      </section>` : ''}
      ${design && gallery.length ? `<section id="design-captures" class="archive-section"><h2>实机对照</h2>${p.captureLabel ? `<p class="source-note">${esc(p.captureLabel)}</p>` : ''}<div class="archive-captures">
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
    const game = relative(play, d.file);
    await page(play, 'play/', d.title ?? p.title, p.summary, `
      <div class="player-page">
        ${link(relative(play, 'play/'), '返回试玩中心', 'back-link')}
        <div class="player-heading"><div><p class="eyebrow">${esc(d.version ?? p.version)}</p><h1>${esc(d.title ?? p.title)}</h1></div>${status(p)}</div>
        <div class="player" data-player>
          <div class="player-toolbar"><span data-player-status aria-live="polite">浏览器试玩</span><div class="actions">
            <button class="button" type="button" data-reload>重新载入</button><button class="button primary" type="button" data-fullscreen>全屏体验</button>
          </div></div>
          <iframe title="${esc(p.title)}试玩" src="${game}" allow="autoplay; fullscreen" allowfullscreen></iframe>
        </div>
        <div class="player-notes"><div><h2>操作方法</h2><p>${esc(d.controls)}</p></div><div><h2>设备与存档</h2><p>${esc(d.compatibility)} ${esc(d.storage)}</p></div></div>
        <div class="actions">${button(play, from, '返回项目详情')}<a class="button" href="${game}" target="_blank" rel="noopener">在新标签打开 Demo</a></div>
        ${d.credits ? `<section id="credits" class="case-section player-credits"><h2>素材与技术来源</h2>
          ${p.notice ? `<p class="notice">${esc(p.notice)}</p>` : ''}
          <dl>${d.credits.map(([label, copy]) => `<div><dt>${esc(label)}</dt><dd>${esc(copy)}</dd></div>`).join('')}</dl>
          <div class="actions">${d.guideline ? link(d.guideline, '《崩坏：星穹铁道》同人创作指引', 'text-link') : ''}${d.licenses.filter(([, file]) => exists(file)).map(([label, file]) =>
            link(relative(play, file), label, 'text-link')).join('')}</div>
        </section>` : ''}
      </div>`, p.cover);
  }
}

const other = projects.filter(p => !hasDemo(p) && p.category !== '行业调研');
await page('play/', 'play/', '试玩中心', '通过浏览器体验已发布的游戏 Demo，查看其他项目的运行状态。', `
  ${header('PLAY', '试玩中心', '直接体验已发布的浏览器 Demo。')}
  ${playable.length ? `<div class="project-grid">${playable.map(p => card('play/', p, true)).join('')}</div>` : '<p class="notice">当前没有可公开启动的浏览器 Demo。可打开项目详情查看玩法。</p>'}
  ${other.length ? `<section class="case-section"><h2>其他游戏项目</h2><ul class="archive-list">${other.map(p => `<li><div><strong>${esc(p.title)}</strong><p>${esc(p.availability)}</p></div>${link(relative('play/', projectPage(p)), '查看项目', 'text-link')}</li>`).join('')}</ul></section>` : ''}`, featuredDemo?.cover);

await page('design/', 'design/', '策划档案', '浏览玩法规则、系统关系、数值设计和项目迭代摘要。', `
  ${header('DESIGN ARCHIVES', '策划档案', '从玩法循环、关键决策和实机界面了解项目设计。')}
  <div class="archive-grid">${projects.map(p => `<article class="archive-card${p.id === feature.id ? ' archive-feature' : ''}">
    ${p.id === feature.id ? `<a class="archive-image" href="${relative('design/', notePage(p))}" aria-label="阅读${esc(p.title)}策划档案">${art('design/', p, true)}</a>` : ''}
    <div class="archive-card-body">
      <p class="eyebrow">${esc(p.archive.kind)} <span class="eyebrow-divider"></span> ${esc(p.title)}</p>
      <h2>${link(relative('design/', notePage(p)), p.archive.title)}</h2><p>${esc(p.archive.summary)}</p>
      ${p.archive.design ? flowDiagram(p.archive.design, true) : ''}
      ${link(relative('design/', notePage(p)), '查看策划档案', 'text-link')}
    </div>
  </article>`).join('')}</div>`, feature.cover);

await page('about/', 'about/', '关于', '周净同的个人背景、职业方向和游戏设计工作方式。', `
  ${header(esc(site.english), site.name, site.bio)}
  <section class="about-layout"><div><h2>职业方向</h2><p>${esc(site.roles.join('、'))}</p><p>${esc(site.background)}</p></div>
  <div class="about-practice">${site.workflow.map(([title, body]) => `<section class="case-section"><h2>${esc(title)}</h2><p>${esc(body)}</p></section>`).join('')}</div></section>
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
