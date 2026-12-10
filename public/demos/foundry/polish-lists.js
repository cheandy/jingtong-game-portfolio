/* ============================================================
   polish-lists.js — 列表类界面展示层增强（成就 / 任务 / 称号 / 作品 / 邮件 / 设置）
   铁律：不修改任何数据、状态与事件绑定；只做渲染后的 DOM 装饰与纯视图筛选。
   所有点击仍由原有 data-* 委托处理器响应（工具栏自身事件已 stopPropagation）。
   ============================================================ */
(() => {
  'use strict';
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = () =>
    document.getElementById('game')?.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ROW_SEL = '.task-row14,.ach-row-v2';
  const MEDAL_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.4"/><path d="m9.2 8.6 1.9 2 3.7-3.9"/><path d="M8.4 13.6 7 21l5-2.6L17 21l-1.4-7.4"/></svg>`;

  /* ---------- 状态判定 ---------- */
  function rowState(row) {
    const title = row.querySelector('.task-title14')?.textContent || '';
    if (title.includes('???') || title.includes('?? /')) return 'mystery';
    const btn = row.querySelector('button.secondary');
    if (!btn) return 'locked';
    if (!btn.disabled) return 'claimable';
    const t = btn.textContent.trim();
    if (t.includes('已领取') || t.includes('已打卡')) return 'claimed';
    return 'locked';
  }

  function parseProgress(el) {
    if (!el) return null;
    const m = (el.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
    return m ? { cur: +m[1], need: +m[2] } : null;
  }

  /* ---------- 奖励文本 → 徽章 chips ---------- */
  function buildChips(text) {
    const chips = [];
    const push = (kind, label) => chips.push(`<span class="pol-chip-reward" data-kind="${kind}">${label}</span>`);
    let m;
    const reDice = /骰子\s*\+(\d+)/g;     while ((m = reDice.exec(text)))  push('dice', `骰子 +${m[1]}`);
    const reXp = /经验\s*\+(\d+)/g;       while ((m = reXp.exec(text)))    push('xp', `经验 +${m[1]}`);
    const reCard = /自定义卡\s*\+(\d+)/g; while ((m = reCard.exec(text)))  push('card', `自定义卡 +${m[1]}`);
    const reTitle = /称号「([^」]+)」/g;   while ((m = reTitle.exec(text))) push('title', `称号「${m[1]}」`);
    if (!chips.length && text.trim()) push('dice', text.trim());
    return chips.join('');
  }

  /* ---------- 行装饰 ---------- */
  function enhanceRow(row, idx) {
    if (row.dataset.polRow) return;
    row.dataset.polRow = '1';
    row.dataset.polIndex = String(idx);
    // 记录原始后继节点，供“默认顺序”还原使用
    row.__polAnchor = row.nextElementSibling;

    const state = rowState(row);
    row.dataset.polState = state;
    row.classList.toggle('pol-row-mystery', state === 'mystery');
    row.classList.toggle('pol-state-claimed', state === 'claimed');
    // 先定好行入场，再画进度条。后设 animation 会重开父级 transform，把子级宽度动画再播一遍。
    if (!reduceMotion()) {
      row.style.animation = `polItemIn .45s var(--pol-ease) ${Math.min(idx * 0.045, 0.5).toFixed(3)}s backwards`;
    }

    /* 奖章 */
    if (!row.querySelector('.pol-medal')) {
      const medal = document.createElement('span');
      medal.className = 'pol-medal';
      medal.dataset.state = state;
      medal.setAttribute('aria-hidden', 'true');
      medal.innerHTML = MEDAL_SVG;
      row.prepend(medal);
    }

    /* 进度条 */
    const prog = row.querySelector('.task-progress14');
    if (prog && !prog.querySelector('.pol-progress')) {
      const p = parseProgress(prog);
      if (p && p.need > 0) {
        const pct = Math.min(100, Math.round(p.cur / p.need * 100));
        const bar = document.createElement('span');
        bar.className = 'pol-progress';
        if (pct >= 100) bar.dataset.full = '1';
        bar.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('i');
        fill.style.width = pct + '%';
        fill.dataset.polArm = String(pct);
        bar.appendChild(fill);
        prog.appendChild(bar);
      }
    }

    /* 奖励 chips（成功后才隐藏原文本，避免降级时信息丢失） */
    const rew = row.querySelector('.task-rewards14');
    if (rew && !rew.dataset.polChips) {
      const chips = buildChips(rew.textContent || '');
      if (chips) {
        rew.dataset.polChips = '1';
        rew.innerHTML = chips;
        rew.classList.add('pol-chipped');
      }
    }

  }

  /* ---------- 分组标题：完成度统计 ---------- */
  function enhanceSections(dialog) {
    let current = null;
    const sections = [];
    for (const el of Array.from(dialog.children)) {
      if (el.classList.contains('pol-toolbar') || el.classList.contains('pol-empty')) continue;
      if (el.classList.contains('section-title14')) {
        current = { title: el, rows: [] };
        sections.push(current);
      } else if (el.matches(ROW_SEL) && current) {
        current.rows.push(el);
      }
    }
    for (const s of sections) {
      s.title.dataset.polSection = '1';
      const total = s.rows.length;
      if (!total) continue;
      const done = s.rows.filter(r => r.dataset.polState === 'claimed').length;
      const ready = s.rows.filter(r => r.dataset.polState === 'claimable').length;
      let cnt = s.title.querySelector('.pol-group-count');
      if (!cnt) {
        cnt = document.createElement('span');
        cnt.className = 'pol-group-count';
        s.title.appendChild(cnt);
      }
      const group = s.title.firstChild.textContent.trim();
      const bar = `<span class="pol-group-progress" role="progressbar" aria-label="${group}进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-valuetext="${done} 项已完成，共 ${total} 项">${Array.from({length:total}, (_, index) => `<span${index < done ? ' class="is-complete"' : ''}></span>`).join('')}</span>`;
      cnt.innerHTML = bar +
        `<span><b>${done}</b>/${total} 已完成${ready ? ` · ${ready} 可领取` : ''}</span>`;
    }
    return sections;
  }

  /* ---------- 工具栏：筛选 + 排序（纯视图层） ---------- */
  const view = { filter: 'all', sort: 'default' };
  const FILTERS = [
    ['all', '全部'], ['claimable', '可领取'], ['claimed', '已完成'],
    ['locked', '进行中'], ['mystery', '隐藏成就'],
  ];

  function ensureToolbar(dialog) {
    let bar = dialog.querySelector('.pol-toolbar');
    if (bar) return bar;
    const head = dialog.querySelector('.dialog-head');
    if (!head) return null;
    bar = document.createElement('div');
    bar.className = 'pol-toolbar dialog-toolbar';
    bar.innerHTML =
      `<span class="pol-toolbar-label">FILTER</span>` +
      `<div class="pol-chips" role="group" aria-label="按状态筛选">` +
      FILTERS.map(([k, label]) =>
        `<button type="button" class="pol-chip" data-pol-filter="${k}" aria-pressed="false">${label}</button>`).join('') +
      `</div>` +
      `<select class="pol-sort" data-pol-sort aria-label="排序方式">` +
      `<option value="default">默认顺序</option>` +
      `<option value="progress">按完成度</option>` +
      `<option value="state">可领取优先</option>` +
      `</select>`;
    head.appendChild(bar);
    return bar;
  }

  const matchFilter = row =>
    view.filter === 'all' ? true : row.dataset.polState === view.filter;

  function rowProgress(row) {
    const p = parseProgress(row.querySelector('.task-progress14'));
    return p && p.need > 0 ? p.cur / p.need : 0;
  }

  const tailOf = dialog => Array.from(dialog.children).find(el =>
    !el.matches('.dialog-head,.section-title14,.task-row,.task-row14,.ach-row-v2,.pol-empty'));

  function reinsert(dialog, orderedRows) {
    const tail = tailOf(dialog);
    for (const r of orderedRows) dialog.insertBefore(r, tail || null);
  }

  function restoreDefaultOrder(dialog, rows) {
    // 逆序还原：每行的原始后继要么是不移动的标题/尾注，要么是已就位的后一行
    const tail = tailOf(dialog);
    rows.slice().sort((a, b) => (+b.dataset.polIndex) - (+a.dataset.polIndex)).forEach(r => {
      const anchor = r.__polAnchor;
      dialog.insertBefore(r, (anchor && anchor.isConnected && anchor.parentElement === dialog) ? anchor : tail || null);
    });
  }

  function applyView(dialog) {
    const rows = $$(ROW_SEL, dialog);
    const bar = dialog.querySelector('.pol-toolbar');
    if (bar) {
      $$('.pol-chip', bar).forEach(c => {
        const on = c.dataset.polFilter === view.filter;
        c.classList.toggle('selected', on);
        c.setAttribute('aria-pressed', String(on));
      });
      const sel = bar.querySelector('.pol-sort');
      if (sel) sel.value = view.sort;
    }

    /* 排序：先决定行的呈现顺序 */
    if (rows.length) {
      if (view.sort === 'default') restoreDefaultOrder(dialog, rows);
      else {
        const w = { claimable: 0, claimed: 1, locked: 2, mystery: 3 };
        const sorted = rows.slice().sort((a, b) =>
          view.sort === 'state'
            ? ((w[a.dataset.polState] ?? 9) - (w[b.dataset.polState] ?? 9)) || (+a.dataset.polIndex - +b.dataset.polIndex)
            : (rowProgress(b) - rowProgress(a)) || (+a.dataset.polIndex - +b.dataset.polIndex));
        reinsert(dialog, sorted);
      }
    }

    /* 筛选 */
    let visible = 0;
    for (const r of rows) {
      const showRow = matchFilter(r);
      r.classList.toggle('pol-filter-hide', !showRow);
      if (showRow) visible++;
    }
    /* 非默认顺序时隐藏分组标题，避免行与标题错位 */
    const flat = view.sort !== 'default';
    dialog.classList.toggle('pol-flat-sort', flat);
    dialog.querySelectorAll('.section-title14').forEach(t => t.classList.toggle('pol-filter-hide', flat));
    /* 默认顺序下：整组被筛空时隐藏该组标题 */
    if (!flat) {
      for (const sec of dialog.querySelectorAll('.section-title14')) {
        let el = sec.nextElementSibling, n = 0;
        while (el && !el.classList.contains('section-title14') && !el.classList.contains('pol-toolbar')) {
          if (el.matches(ROW_SEL) && !el.classList.contains('pol-filter-hide')) n++;
          el = el.nextElementSibling;
        }
        sec.classList.toggle('pol-filter-hide', rows.length > 0 && n === 0);
      }
    }

    /* 空状态 */
    let empty = dialog.querySelector('.pol-empty');
    if (visible === 0 && rows.length > 0) {
      if (!empty) {
        empty = document.createElement('div');
        empty.className = 'pol-empty';
        empty.setAttribute('role', 'status');
        empty.innerHTML = `<span class="pol-empty-icon" aria-hidden="true">✦</span>` +
          `<h4>当前筛选下没有条目</h4>` +
          `<p>换个筛选条件，或清除筛选查看全部内容。</p>` +
          `<button type="button" data-pol-clear-filter>清除筛选</button>`;
        const tail = tailOf(dialog);
        dialog.insertBefore(empty, tail || null);
      }
    } else if (empty) empty.remove();
  }

  /* ---------- 其它列表装饰 ---------- */
  function stagger(list, unit = 0.05, cap = 0.4) {
    list.forEach((el, i) => {
      if (el.dataset.polRow) return;
      el.dataset.polRow = '1';
      if (!reduceMotion()) {
        el.style.animation = `polItemIn .45s var(--pol-ease) ${Math.min(i * unit, cap).toFixed(3)}s backwards`;
      }
    });
  }

  function enhanceWorks(dialog) {
    $$('.my-work-status16', dialog).forEach(b => {
      if (b.dataset.polStatus) return;
      const t = b.textContent || '';
      b.dataset.polStatus = (t.includes('已发布') && t.includes('已保存')) ? 'both'
        : t.includes('已发布') ? 'published' : 'saved';
    });
    stagger($$('.work-row.my-work-row16', dialog));
  }

  function enhanceSettings(dialog) {
    const icons = [['音效', '🔊'], ['氛围音', '🎵'], ['动效', '✨'], ['振动', '📳'], ['账号', '👤'], ['重置', '♻️'], ['数据', '🗂']];
    $$('.setting-row', dialog).forEach(row => {
      const span = row.querySelector('span');
      if (span && !span.querySelector('.pol-setting-icon')) {
        const label = span.textContent || '';
        const hit = icons.find(([k]) => label.includes(k));
        const ic = document.createElement('span');
        ic.className = 'pol-setting-icon';
        ic.setAttribute('aria-hidden', 'true');
        ic.textContent = hit ? hit[1] : '⚙️';
        span.prepend(ic);
      }
    });
    stagger($$('.setting-row', dialog), 0.04, 0.3);
  }

  function enhanceMailRows(dialog) { stagger($$('.official-mail-item', dialog), 0.04, 0.35); }
  function enhanceTitleCards(dialog) { stagger($$('.title-options14 .secondary', dialog), 0.06, 0.4); }
  function enhanceForumPosts(dialog) { stagger($$('.forum-feed .post', dialog), 0.045, 0.4); }
  function enhanceHistoryRows(dialog) { stagger($$('.history-entry', dialog), 0.035, 0.3); }

  function playProgressOnce(dialog) {
    if (reduceMotion()) {
      dialog.querySelectorAll('.pol-progress i[data-pol-arm]').forEach(fill => { delete fill.dataset.polArm; });
      return;
    }
    dialog.querySelectorAll('.pol-progress i[data-pol-arm]').forEach(fill => {
      const pct = fill.dataset.polArm;
      delete fill.dataset.polArm;
      if (!pct || fill.getAnimations().length) return;
      fill.animate(
        [{ width: '0%' }, { width: pct + '%' }],
        { duration: 700, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' }
      );
    });
  }

  window.polishSyncAchievement = function (dialog) {
    if (!dialog) return;
    $$('.ach-row-v2,.task-row14', dialog).forEach(row => {
      const next = rowState(row);
      row.dataset.polState = next;
      row.classList.toggle('pol-state-claimed', next === 'claimed');
      row.classList.toggle('pol-row-mystery', next === 'mystery');
      const medal = row.querySelector('.pol-medal');
      if (medal) medal.dataset.state = next;
    });
    enhanceSections(dialog);
  };

  /* ---------- 主入口：包装全局 show() ---------- */
  let activeHeading;
  function measureDialogHeading() {
    const dialog = activeHeading?.parentElement;
    if (!activeHeading?.isConnected || !dialog) {
      headingResize.disconnect();
      activeHeading = undefined;
      return;
    }
    dialog.style.setProperty('--dialog-heading-inset', getComputedStyle(dialog).paddingBlockStart);
    dialog.style.setProperty('--dialog-heading-height', `${activeHeading.offsetHeight}px`);
  }
  const headingResize = new ResizeObserver(measureDialogHeading);

  function pinDialogHeading(dialog) {
    const head = dialog.querySelector(':scope > .dialog-head');
    if (!head) return;
    const tools = dialog.querySelector(':scope > .filters, :scope > .forum-search, :scope > .history-wrap > .history-columns');
    if (tools) {
      const progress = tools.previousElementSibling;
      if (tools.matches('.filters') && progress?.matches('.progress')) {
        progress.classList.add('dialog-toolbar');
        head.appendChild(progress);
      }
      tools.classList.add('dialog-toolbar');
      head.appendChild(tools);
    }
    if (activeHeading !== head) {
      headingResize.disconnect();
      activeHeading = head;
      headingResize.observe(head);
      headingResize.observe(dialog);
    }
    measureDialogHeading();
  }

  function enhanceDialog(dialog) {
    if (!dialog) return;
    const isAch = !!dialog.querySelector('.ach-row-v2');

    // 非成就页不保留成就筛选状态，避免误隐藏其它列表
    if (!isAch && (view.filter !== 'all' || view.sort !== 'default')) {
      view.filter = 'all'; view.sort = 'default';
    }

    if (isAch || dialog.querySelector('.task-row14')) {
      $$(ROW_SEL, dialog).forEach((r, i) => enhanceRow(r, i));
      enhanceSections(dialog);
      if (isAch) { ensureToolbar(dialog); applyView(dialog); }
      playProgressOnce(dialog);
    }
    enhanceWorks(dialog);
    enhanceSettings(dialog);
    enhanceMailRows(dialog);
    enhanceTitleCards(dialog);
    enhanceForumPosts(dialog);
    enhanceHistoryRows(dialog);
    pinDialogHeading(dialog);
  }

  if (typeof window.show === 'function') {
    const baseShow = window.show;
    window.show = function (...args) {
      baseShow.apply(this, args);
      const after = document.querySelector('.dialog');
      enhanceDialog(after);
    };
  }

  /* ---------- 工具栏与行选中（捕获阶段，阻止冒泡到原有委托） ---------- */
  document.addEventListener('click', e => {
    const chip = e.target.closest('[data-pol-filter],[data-pol-clear-filter]');
    if (chip) {
      e.preventDefault(); e.stopPropagation();
      view.filter = chip.hasAttribute('data-pol-clear-filter') ? 'all' : chip.dataset.polFilter;
      const dialog = chip.closest('.dialog'); if (dialog) applyView(dialog);
      return;
    }
    const row = e.target.closest('.dialog .ach-row-v2,.dialog .task-row14');
    if (row && !e.target.closest('button,select,input')) {
      const dialog = row.closest('.dialog');
      $$('.pol-selected', dialog).forEach(r => r.classList.remove('pol-selected'));
      row.classList.add('pol-selected');
    }
  }, true);

  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-pol-sort]');
    if (!sel) return;
    e.stopPropagation();
    view.sort = sel.value;
    const dialog = sel.closest('.dialog'); if (dialog) applyView(dialog);
  }, true);

  /* 兜底：已存在的对话框（如恢复未完成事件）也装饰一次 */
  requestAnimationFrame(() => enhanceDialog(document.querySelector('.dialog'), false));
})();
