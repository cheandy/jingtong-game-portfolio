/* ============================================================
   polish-daily.js — 每日任务可视化进度增强
   铁律：不改数据、不改事件、不改原渲染；只在「每日任务」弹窗渲染后做 DOM 装饰。
   叠加在 polish-lists.js 之后（复用其行状态/卡片布局），仅增强每日任务面板。
   ============================================================ */
(() => {
  'use strict';
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = () =>
    document.getElementById('game')?.classList.contains('reduce-motion') ||
    document.documentElement.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const RING_R = 45;
  const RING_C = 2 * Math.PI * RING_R;
  const STATE_RANK = { active: 0, action: 1, claimable: 2, claimed: 3 };

  // 跨刷新缓存：记录上一轮各行进度/状态，用于「变化平滑过渡」与「完成弹跳」
  let prevDaily = null; // { overall:number, rows:{ [key]:{pct,state} } }
  // 任务弹窗当前选中的标签页（daily | board），跨刷新保留用户选择
  let activeTaskTab = 'daily';

  /* ---------- 单行信息解析 ---------- */
  function rowInfo(row) {
    const btn = row.querySelector('button.secondary');
    const txt = btn ? btn.textContent.trim() : '';
    const prog = row.querySelector('.task-progress14');
    const m = (prog && prog.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
    const cur = m ? +m[1] : 0;
    const need = m ? Math.max(1, +m[2]) : 1;
    const pct = Math.max(0, Math.min(100, Math.round(cur / need * 100)));
    const isSign = !!row.querySelector('[data-action="sign"]');
    let state;
    if (txt.includes('已领取') || txt.includes('已打卡')) state = 'claimed';
    else if (btn && !btn.disabled) state = pct >= 100 ? 'claimable' : 'action';
    else state = 'active';
    const keyEl = row.querySelector('[data-daily14]');
    const key = isSign ? 'sign' : (keyEl ? 'd' + keyEl.dataset.daily14 : 'r' + row.dataset.polIndex);
    return { cur, need, pct, state, txt, isSign, key, completed: pct >= 100 };
  }

  const PILL = {
    claimed:  { cls: 'pd-st-claimed',   label: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5"/></svg>已领取' },
    claimable:{ cls: 'pd-st-claimable', label: '可领取' },
    action:   { cls: 'pd-st-action',    label: '去打卡' },
    active:   { cls: 'pd-st-active',    label: '进行中' },
  };

  /* ---------- 行内进度可视化 ---------- */
  function enhanceRow(row, info, startPct) {
    if (row.dataset.pdRow) return;
    row.dataset.pdRow = '1';

    row.classList.add(PILL[info.state].cls);

    const prog = row.querySelector('.task-progress14');
    if (!prog) return;
    prog.classList.add('pd-prog');
    prog.innerHTML =
      `<span class="pd-count"><b>${info.cur}</b> / ${info.need} · <em>${info.pct}%</em></span>` +
      `<span class="pd-bar" data-pct="${info.pct}" role="img" aria-label="完成进度 ${info.cur} / ${info.need}，${info.pct}%"><i></i></span>` +
      `<span class="pd-pill">${PILL[info.state].label}</span>`;

    const fill = prog.querySelector('.pd-bar > i');
    if (fill) {
      fill.style.transform = `scaleX(${startPct / 100})`;
      const to = () => { fill.style.transform = `scaleX(${info.pct / 100})`; };
      if (reduceMotion()) to();
      else requestAnimationFrame(() => requestAnimationFrame(to));
    }
  }

  /* ---------- 顶部整体完成度汇总 ---------- */
  function buildSummary(dialog, stats, startOverall) {
    dialog.querySelector('.pd-summary')?.remove();
    const head = dialog.querySelector('.dialog-head');
    if (!head) return null;

    const s = document.createElement('div');
    s.className = 'pd-summary';
    s.setAttribute('role', 'group');
    s.setAttribute('aria-label', '当日任务整体完成度');

    if (stats.total === 0) {
      s.classList.add('pd-is-empty');
      s.innerHTML =
        `<span class="pd-empty-icon" aria-hidden="true">✦</span>` +
        `<div class="pd-summary-copy">` +
          `<span class="pd-eyebrow">DAILY PROGRESS</span>` +
          `<h3 class="pd-headline">今日暂无补给任务</h3>` +
          `<p class="pd-subline">新的任务会在每天刷新后出现，先去星海探索看看吧。</p>` +
        `</div>`;
      head.after(s);
      return s;
    }

    if (stats.completed >= stats.total) s.classList.add('pd-all-done');

    s.innerHTML =
      `<div class="pd-ring-wrap">` +
        `<svg class="pd-ring" viewBox="0 0 100 100" aria-hidden="true">` +
          `<defs><linearGradient id="pdRingGrad" x1="0" y1="0" x2="1" y2="1">` +
            `<stop offset="0%" stop-color="#4f9fd4"/><stop offset="55%" stop-color="#70e6f1"/>` +
            `<stop offset="100%" stop-color="${stats.completed >= stats.total ? '#ffe1a0' : '#9be8ff'}"/>` +
          `</linearGradient></defs>` +
          `<circle class="pd-ring-track" cx="50" cy="50" r="${RING_R}"/>` +
          `<circle class="pd-ring-outline" cx="50" cy="50" r="${RING_R + 5.5}"/>` +
          `<circle class="pd-ring-fill" cx="50" cy="50" r="${RING_R}"/>` +
        `</svg>` +
        `<span class="pd-ring-num"><b data-pd-num>0</b><i>%</i></span>` +
      `</div>` +
      `<div class="pd-summary-copy">` +
        `<span class="pd-eyebrow">TODAY · 每日补给</span>` +
        `<h3 class="pd-headline">今日完成 <b data-pd-done>${stats.completed}</b> / <span>${stats.total}</span> 项</h3>` +
        `<p class="pd-subline" data-pd-sub></p>` +
        `<div class="pd-chips">` +
          `<span class="pd-chip" data-k="done">已完成 <b>${stats.completed}</b></span>` +
          `<span class="pd-chip" data-k="claim">可领取 <b>${stats.claimable}</b></span>` +
          `<span class="pd-chip" data-k="left">待完成 <b>${stats.left}</b></span>` +
        `</div>` +
      `</div>`;

    head.after(s);

    // 副标题文案（边界：0 / 全部完成 / 有可领取）
    const sub = s.querySelector('[data-pd-sub]');
    if (stats.completed === 0) {
      sub.textContent = '今天还没有开始，掷一颗骰子或签到，开启第一段灵感旅程。';
    } else if (stats.completed >= stats.total) {
      sub.textContent = stats.claimable > 0
        ? `全部达成！还有 ${stats.claimable} 项奖励待领取，别忘了收下。`
        : '全部完成！今日灵感补给已收满，明天再来解锁新的旅程。';
    } else if (stats.claimable > 0) {
      sub.textContent = `有 ${stats.claimable} 项已达成待领取，另有 ${stats.left} 项进行中。`;
    } else {
      sub.textContent = `已完成 ${stats.completed} 项，还有 ${stats.left} 项进行中，继续加油。`;
    }

    // chips 强调态
    const claimChip = s.querySelector('.pd-chip[data-k="claim"]');
    if (claimChip) {
      claimChip.classList.toggle('pd-chip-hot', stats.claimable > 0);
      claimChip.classList.toggle('pd-chip-off', stats.claimable === 0);
    }
    s.querySelector('.pd-chip[data-k="left"]')?.classList.toggle('pd-chip-off', stats.left === 0);

    // 环形进度动画
    const ring = s.querySelector('.pd-ring-fill');
    const numEl = s.querySelector('[data-pd-num]');
    if (ring) {
      ring.style.strokeDasharray = String(RING_C);
      ring.style.strokeDashoffset = String(RING_C * (1 - startOverall / 100));
      const target = RING_C * (1 - stats.overall / 100);
      if (reduceMotion()) {
        ring.style.strokeDashoffset = String(target);
        if (numEl) numEl.textContent = String(stats.overall);
      } else {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          ring.style.strokeDashoffset = String(target);
          countUp(numEl, startOverall, stats.overall, 780);
        }));
      }
    }
    return s;
  }

  /* ---------- 轻量整数补间 ---------- */
  function countUp(el, from, to, dur) {
    if (!el) return;
    if (from === to) { el.textContent = String(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = String(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- 棋盘任务：累计完成数（只读全局 state，不写入） ---------- */
  function boardCompleted() {
    try {
      return (typeof state !== 'undefined' && state) ? (Number(state.completedTasks14) || 0) : 0;
    } catch { return 0; }
  }
  let prevBoard = null; // { pct }

  /* ---------- 任务弹窗拆分：每日任务 / 棋盘任务 双标签页 ---------- */
  function buildTaskTabs(dialog, stats, isRefresh) {
    if (!dialog || dialog.querySelector('.pd-tabs')) return;
    const titles = Array.from(dialog.children).filter(
      el => el.tagName === 'H3' && el.classList.contains('section-title14'));
    if (titles.length < 2) return; // 无棋盘任务分区（异常结构）则保持原样
    const dailyTitle = titles[0], boardTitle = titles[1];

    // 每日任务分区：第一个标题 → 第二个标题之前
    const dailyNodes = [];
    for (let el = dailyTitle; el && el !== boardTitle; el = el.nextElementSibling) dailyNodes.push(el);
    // 棋盘任务分区：第二个标题 → 底部通用操作/经验说明之前
    const boardNodes = [];
    for (let el = boardTitle; el; el = el.nextElementSibling) {
      if (el.classList.contains('actions')) break;
      if (el.tagName === 'P' && el.classList.contains('community-note') && /经验按每/.test(el.textContent)) break;
      boardNodes.push(el);
    }
    if (!dailyNodes.length || !boardNodes.length) return;

    // 棋盘任务统计（待完成行 = .task-row；空态是 community-note）
    const pending = boardNodes.filter(n => n.classList && n.classList.contains('task-row')).length;
    const completed = boardCompleted();
    const bTotal = completed + pending;
    const bPct = bTotal ? Math.round(completed / bTotal * 100) : 0;
    const startPct = (isRefresh && prevBoard) ? prevBoard.pct : 0;
    prevBoard = { pct: bPct };

    // ---- 两个面板容器 ----
    const dailyPane = document.createElement('div');
    dailyPane.className = 'pd-tabpane'; dailyPane.dataset.tab = 'daily';
    dailyPane.id = 'pdTabPaneDaily'; dailyPane.setAttribute('role', 'tabpanel');
    dailyPane.setAttribute('aria-label', '每日任务');
    const boardPane = document.createElement('div');
    boardPane.className = 'pd-tabpane'; boardPane.dataset.tab = 'board';
    boardPane.id = 'pdTabPaneBoard'; boardPane.setAttribute('role', 'tabpanel');
    boardPane.setAttribute('aria-label', '棋盘任务');

    dailyTitle.before(dailyPane);
    dailyNodes.forEach(n => dailyPane.appendChild(n));
    boardNodes.forEach(n => boardPane.appendChild(n));
    dailyPane.after(boardPane);

    // ---- 棋盘任务面板顶部：进度汇总条（与每日面板同风格） ----
    if (bTotal > 0) {
      const sum = document.createElement('div');
      sum.className = 'pd-board-sum' + (pending === 0 ? ' pd-board-done' : '');
      sum.innerHTML =
        `<span class="pd-board-copy">` +
          `<b>棋盘挑战</b>` +
          (pending === 0
            ? `全部完成！累计通过 <em>${completed}</em> 个挑战。`
            : `累计完成 <em>${completed}</em> 个 · 当前待完成 <em>${pending}</em> 个`) +
        `</span>` +
        `<span class="pd-bar" data-pct="${bPct}" role="img" aria-label="棋盘任务完成进度 ${bPct}%"><i></i></span>` +
        `<em class="pd-board-pct">${bPct}%</em>`;
      boardPane.insertBefore(sum, boardPane.firstChild);
      const fill = sum.querySelector('.pd-bar > i');
      if (fill) {
        fill.style.transform = `scaleX(${startPct / 100})`;
        const to = () => { fill.style.transform = `scaleX(${bPct / 100})`; };
        if (reduceMotion()) to();
        else requestAnimationFrame(() => requestAnimationFrame(to));
      }
    }

    // ---- 标签栏 ----
    const tabs = document.createElement('div');
    tabs.className = 'pd-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '任务分类');
    const dailyBar = stats.total ? Math.round(stats.completed / stats.total * 100) : 0;
    tabs.innerHTML =
      `<button type="button" class="pd-tab" role="tab" data-tab="daily" aria-controls="pdTabPaneDaily">` +
        `<span class="pd-tab-copy"><b>每日任务</b>` +
          `<small>已完成 ${stats.completed} / ${stats.total}</small></span>` +
        `<span class="pd-tab-track"><i style="transform:scaleX(0)"></i></span>` +
      `</button>` +
      `<button type="button" class="pd-tab" role="tab" data-tab="board" aria-controls="pdTabPaneBoard">` +
        `<span class="pd-tab-copy"><b>棋盘任务</b>` +
          `<small>${pending > 0 ? `待完成 ${pending} 个挑战` : (bTotal ? '全部完成 · 累计 ' + completed : '暂无挑战')}</small></span>` +
        `<span class="pd-tab-track"><i style="transform:scaleX(0)"></i></span>` +
        (pending > 0 ? '<i class="pd-tab-hot" aria-hidden="true"></i>' : '') +
      `</button>`;
    dailyPane.before(tabs);

    // 标签上的迷你进度条：入场从 0 平滑填充
    const dailyFill = tabs.querySelector('[data-tab="daily"] .pd-tab-track > i');
    const boardFill = tabs.querySelector('[data-tab="board"] .pd-tab-track > i');
    const fillTabs = () => {
      if (dailyFill) dailyFill.style.transform = `scaleX(${dailyBar / 100})`;
      if (boardFill) boardFill.style.transform = `scaleX(${bPct / 100})`;
    };
    if (reduceMotion()) fillTabs();
    else requestAnimationFrame(() => requestAnimationFrame(fillTabs));

    setTab(dialog, activeTaskTab, true);
  }

  function setTab(dialog, tab, isFirst) {
    if (!dialog) return;
    activeTaskTab = (tab === 'board') ? 'board' : 'daily';
    // 棋盘标签页激活时隐藏「每日完成度」环形汇总，改由 pd-board-sum 承担
    dialog.classList.toggle('pd-on-board', activeTaskTab === 'board');
    dialog.querySelectorAll('.pd-tab').forEach(b => {
      const on = b.dataset.tab === activeTaskTab;
      b.setAttribute('aria-selected', String(on));
      b.classList.toggle('pd-tab-on', on);
      b.tabIndex = on ? 0 : -1;
    });
    dialog.querySelectorAll('.pd-tabpane').forEach(p => {
      const on = p.dataset.tab === activeTaskTab;
      p.hidden = !on;
      if (on && !reduceMotion() && !isFirst) {
        // 手动切换时重放入场 stagger
        p.classList.remove('pd-pane-anim');
        void p.offsetWidth;
        p.classList.add('pd-pane-anim');
      } else if (on) {
        p.classList.add('pd-pane-anim');
      }
    });
  }

  // 标签点击（捕获阶段，避免触发行选中等既有委托）
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('.pd-tab');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    setTab(t.closest('.dialog'), t.dataset.tab, false);
  }, true);
  // 键盘左右键切换标签（tablist 惯例）
  document.addEventListener('keydown', e => {
    const t = e.target.closest && e.target.closest('.pd-tab');
    if (!t || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const next = t.dataset.tab === 'daily' ? 'board' : 'daily';
    const dialog = t.closest('.dialog');
    setTab(dialog, next, false);
    dialog && dialog.querySelector(`.pd-tab[data-tab="${next}"]`)?.focus();
  });

  /* ---------- 主增强 ---------- */
  function enhanceDaily(dialog, isRefresh) {
    if (!dialog) return;
    // 仅处理「每日任务」面板（含 data-daily14 行或签到行）
    const rows = $$('.task-row14', dialog).filter(r =>
      r.querySelector('[data-daily14]') || r.querySelector('[data-action="sign"]'));
    if (!rows.length) return;

    dialog.classList.add('pd-panel');

    const prev = (isRefresh && prevDaily) ? prevDaily : null;
    const infos = rows.map(r => rowInfo(r));

    // 统计
    const total = infos.length;
    const completed = infos.filter(i => i.completed).length;
    const claimable = infos.filter(i => i.state === 'claimable').length;
    const left = total - completed;
    const overall = total ? Math.round(completed / total * 100) : 0;
    const startOverall = prev ? prev.overall : 0;

    // 汇总
    buildSummary(dialog, { total, completed, claimable, left, overall }, startOverall);

    // 棋盘任务：拆分标签页 + 独立进度动画
    buildTaskTabs(dialog, { total, completed, claimable, left, overall }, isRefresh);

    // 行
    infos.forEach((info, idx) => {
      const row = rows[idx];
      const startPct = (prev && prev.rows[info.key]) ? prev.rows[info.key].pct : 0;
      enhanceRow(row, info, startPct);

      // 完成弹跳：刷新时状态跃升到「可领取/已领取」才触发
      if (isRefresh && prev && prev.rows[info.key]) {
        const before = STATE_RANK[prev.rows[info.key].state] ?? 0;
        const after = STATE_RANK[info.state] ?? 0;
        if (after > before && after >= 2 && !reduceMotion()) {
          row.classList.remove('pd-pop');
          void row.offsetWidth; // 重启动画
          row.classList.add('pd-pop');
          row.style.animation = `pdPop .5s var(--pol-spring)`;
          setTimeout(() => { row.style.animation = ''; }, 560);
        }
      }
    });

    // 写回缓存
    prevDaily = {
      overall,
      rows: Object.fromEntries(infos.map(i => [i.key, { pct: i.pct, state: i.state }])),
    };
  }

  /* ---------- 包装全局 show()，在 lists 装饰之后运行 ---------- */
  if (typeof window.show === 'function') {
    const baseShow = window.show;
    window.show = function (...args) {
      const before = document.querySelector('.dialog');
      baseShow.apply(this, args);
      const after = document.querySelector('.dialog');
      const isRefresh = !!before && before === after;
      if (!isRefresh) {
        // 打开新面板（含重新打开每日任务）：清缓存，入场动画一律从 0 开始；
        // 面板内刷新（领取奖励等）才保留缓存做差量过渡与完成弹跳。
        prevDaily = null;
        prevBoard = null;
        activeTaskTab = 'daily'; // 每次重新打开默认回到「每日任务」
      }
      enhanceDaily(after, isRefresh);
    };
  }

  window.polishPatchDaily = function (button) {
    const dialog = button && button.closest('.dialog');
    const row = button && button.closest('.task-row14');
    if (!dialog || !row || !dialog.classList.contains('pd-panel')) return false;
    const scrollTop = dialog.scrollTop;
    liveUpdateRow(row);
    const rows = $$('.task-row14', dialog).filter(r =>
      r.querySelector('[data-daily14]') || r.querySelector('[data-action="sign"]'));
    const infos = rows.map(rowInfo);
    const total = infos.length;
    const completed = infos.filter(i => i.state === 'claimed' || i.completed).length;
    const claimable = infos.filter(i => i.state === 'claimable').length;
    const left = Math.max(0, total - completed);
    const overall = total ? Math.round(completed / total * 100) : 0;
    const doneEl = dialog.querySelector('[data-pd-done]');
    if (doneEl) doneEl.textContent = String(completed);
    const numEl = dialog.querySelector('[data-pd-num]');
    if (numEl) numEl.textContent = String(overall);
    dialog.querySelectorAll('.pd-chip').forEach(chip => {
      const b = chip.querySelector('b');
      if (!b) return;
      if (chip.dataset.k === 'done') b.textContent = String(completed);
      if (chip.dataset.k === 'claim') b.textContent = String(claimable);
      if (chip.dataset.k === 'left') b.textContent = String(left);
    });
    const claimChip = dialog.querySelector('.pd-chip[data-k="claim"]');
    if (claimChip) {
      claimChip.classList.toggle('pd-chip-hot', claimable > 0);
      claimChip.classList.toggle('pd-chip-off', claimable === 0);
    }
    dialog.querySelector('.pd-chip[data-k="left"]')?.classList.toggle('pd-chip-off', left === 0);
    const sub = dialog.querySelector('[data-pd-sub]');
    if (sub) {
      if (completed === 0) sub.textContent = '今天还没有开始，掷一颗骰子或签到，开启第一段灵感旅程。';
      else if (completed >= total) sub.textContent = claimable > 0
        ? `全部达成！还有 ${claimable} 项奖励待领取，别忘了收下。`
        : '全部完成！今日灵感补给已收满，明天再来解锁新的旅程。';
      else if (claimable > 0) sub.textContent = `有 ${claimable} 项已达成待领取，另有 ${left} 项进行中。`;
      else sub.textContent = `已完成 ${completed} 项，还有 ${left} 项进行中，继续加油。`;
    }
    const ring = dialog.querySelector('.pd-ring-fill');
    if (ring) ring.style.strokeDashoffset = String(RING_C * (1 - overall / 100));
    const dailySmall = dialog.querySelector('.pd-tab[data-tab="daily"] small');
    if (dailySmall) dailySmall.textContent = `已完成 ${completed} / ${total}`;
    const dailyFill = dialog.querySelector('.pd-tab[data-tab="daily"] .pd-tab-track > i');
    if (dailyFill) dailyFill.style.transform = `scaleX(${overall / 100})`;
    dialog.classList.toggle('pd-all-done', total > 0 && completed >= total);
    prevDaily = {
      overall,
      rows: Object.fromEntries(infos.map(i => [i.key, { pct: i.state === 'claimed' ? 100 : i.pct, state: i.state }])),
    };
    dialog.scrollTop = scrollTop;
    return true;
  };

  function liveUpdateRow(row) {
    let info = rowInfo(row);
    if (info.state === 'claimed') info = { ...info, cur: info.need, pct: 100, completed: true };
    row.classList.remove('pd-st-claimed', 'pd-st-claimable', 'pd-st-action', 'pd-st-active');
    row.classList.add(PILL[info.state].cls);
    const prog = row.querySelector('.task-progress14');
    if (!prog) return;
    const count = prog.querySelector('.pd-count');
    if (count) count.innerHTML = `<b>${info.cur}</b> / ${info.need} · <em>${info.pct}%</em>`;
    const pill = prog.querySelector('.pd-pill');
    if (pill) pill.innerHTML = PILL[info.state].label;
    const bar = prog.querySelector('.pd-bar');
    const fill = bar && bar.querySelector('i');
    if (bar && fill) {
      bar.dataset.pct = String(info.pct);
      fill.style.transform = `scaleX(${info.pct / 100})`;
    }
  }

  // 兜底：已存在的每日任务弹窗（如恢复未完成事件）也增强一次
  requestAnimationFrame(() => {
    const d = document.querySelector('.dialog');
    if (d && (d.querySelector('[data-daily14]') || d.querySelector('[data-action="sign"]'))) {
      enhanceDaily(d, false);
    }
  });
})();
