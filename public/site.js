const sheetView = document.querySelector('.sheet-view');
if (sheetView) {
  const search = sheetView.querySelector('input');
  const count = sheetView.querySelector('[role="status"]');
  const region = sheetView.querySelector('.sheet-scroll');
  const hint = sheetView.querySelector('[data-scroll-hint]');
  const updateHint = () => { hint.hidden = region.scrollWidth <= region.clientWidth + 1; };
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(updateHint);
    observer.observe(region);
    observer.observe(region.querySelector('table'));
  }
  updateHint();
  const rows = Array.from(region.querySelectorAll('tbody tr'), row => ({
    row, text: Array.from(row.cells, cell => cell.textContent).join(' ').toLowerCase()
  }));
  function filterRows() {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const {row, text} of rows) {
      row.hidden = !text.includes(query);
      if (!row.hidden) matches++;
    }
    count.textContent = query ? `${matches} / ${rows.length} 行` : `${rows.length} 行`;
    region.querySelector('[data-empty]').hidden = matches !== 0;
    region.scrollTop = 0;
  }
  search.hidden = false;
  search.addEventListener('input', filterRows);
  if (search.value) filterRows();
}

const filterBar = document.querySelector('[data-filters]');

if (filterBar) {
  const filters = [...filterBar.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-catalog] [data-category]')];
  const count = filterBar.querySelector('[data-count]');
  function applyFilter() {
    const url = new URL(location.href);
    const requested = url.searchParams.get('type');
    const type = filters.some(element => element.dataset.filter === requested) ? requested : '';
    filters.forEach(element => element.setAttribute('aria-pressed', String(element.dataset.filter === type)));
    cards.forEach(card => { card.hidden = Boolean(type && card.dataset.category !== type); });
    count.textContent = `${cards.filter(card => !card.hidden).length} 个项目`;
  }
  filterBar.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    const url = new URL(location.href);
    const type = button.dataset.filter;
    if (type) url.searchParams.set('type', type);
    else url.searchParams.delete('type');
    if (url.href !== location.href) history.pushState(null, '', url);
    applyFilter();
  });
  window.addEventListener('popstate', applyFilter);
  applyFilter();
  filterBar.hidden = false;
}

const lightboxLinks = document.querySelectorAll('[data-lightbox]');
if (lightboxLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', '查看大图');
  dialog.innerHTML = '<form method="dialog"><a class="text-link" target="_blank" rel="noopener">打开原图</a><button class="button" autofocus>关闭</button></form><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.append(dialog);
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  lightboxLinks.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    image.src = link.href;
    dialog.querySelector('a').href = link.href;
    image.alt = link.querySelector('img').alt;
    caption.textContent = image.alt;
    dialog.showModal();
  }));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

const player = document.querySelector('[data-player]');
if (player) {
  const fullscreen = player.querySelector('[data-fullscreen]');
  const status = player.querySelector('[data-player-status]');
  const frame = player.querySelector('iframe');
  const reload = player.querySelector('[data-reload]');
  reload.addEventListener('click', () => {
    status.textContent = '正在重新载入';
    frame.src = frame.src;
  });
  frame.addEventListener('load', () => { status.textContent = '浏览器试玩'; });
  if (!document.fullscreenEnabled) {
    fullscreen.hidden = true;
    status.textContent = '可在新标签打开试玩';
  }
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === player) await document.exitFullscreen();
      else await player.requestFullscreen();
    } catch {
      status.textContent = '此浏览器无法切换全屏，可在新标签打开试玩';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement === player ? '退出全屏' : '全屏体验';
  });
}

const showcases = document.querySelector('[data-showcases]');
if (showcases) {
  const panel = showcases.querySelector('[data-showcase-panel]');
  const heading = panel.querySelector('h3');
  const close = panel.querySelector('[data-showcase-close]');
  const links = showcases.querySelectorAll('[data-showcase-title]');
  let active;
  let frame;

  for (const link of links) {
    link.setAttribute('aria-expanded', 'false');
    link.setAttribute('aria-controls', panel.id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (active !== link) {
        active?.setAttribute('aria-expanded', 'false');
        active = link;
        active.setAttribute('aria-expanded', 'true');
        heading.textContent = link.dataset.showcaseTitle;
        frame?.remove();
        frame = document.createElement('iframe');
        frame.title = `${heading.textContent}交互演示`;
        frame.setAttribute('sandbox', 'allow-scripts allow-forms');
        frame.src = link.href;
        panel.append(frame);
        panel.hidden = false;
      }
      heading.focus({preventScroll: true});
      panel.scrollIntoView({block: 'start'});
    });
  }

  close.addEventListener('click', () => {
    frame.remove();
    frame = undefined;
    panel.hidden = true;
    active.setAttribute('aria-expanded', 'false');
    active.focus();
    active = undefined;
  });
}
