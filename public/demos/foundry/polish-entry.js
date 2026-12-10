/* ============================================================
   polish-entry.js — 封面页 / 横屏提示 / 动画引导
   ============================================================ */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const reduceMotion = () =>
    document.getElementById('game')?.classList.contains('reduce-motion') ||
    document.documentElement.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================================
     3. 横屏提示：手机本体旋转 90° 过程动画（样式见 polish-entry.css §4）
     ============================================================ */
  function buildOrientation() {
    const orient = document.querySelector('#entry-rotate .orient');
    if (!orient || orient.querySelector('.orientation-graphic, .pe-orient')) return;
    const img = orient.querySelector('img');
    if (img) img.style.display = 'none'; // 隐藏原静态 SVG，不改原始 HTML

    const wrap = document.createElement('div');
    wrap.className = 'pe-orient';
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', '手机从竖向转为横向');
    wrap.innerHTML =
      `<span class="pe-orbit" aria-hidden="true"></span>` +
      `<div class="pe-phone">` +
        `<span class="pe-notch"></span>` +
        `<span class="pe-screen"></span>` +
        `<span class="pe-glare"></span>` +
      `</div>`;
    orient.insertBefore(wrap, orient.firstChild);

    // 文案轻微呼吸
    orient.querySelector('h2')?.classList.add('pe-orient-hint');
  }

  /* ============================================================
     4. 动画引导：聚光高亮 + 指向箭头 + 文字卡片，分步自动推进
        —— 仅账号首次登录自动触发（state.assistantGuideSeen）；
        结束后缩小收纳进「造物小助手」格；点击该格弹出「是否重看」确认。
     ============================================================ */
  const GUIDE_STEPS = [
    { sel: '.resources [data-action="tasks"]', title: '骰子是探索的起点',
      text: '每天通过签到和任务补充骰子，库存会显示在顶部。', side: 'bottom' },
    { sel: '#roll', title: '摇出你的下一步',
      text: '点击摇骰子，消耗 1 个骰子；结果揭晓后棋子沿矩形地图顺时针移动。', side: 'top' },
    { sel: '#board .tile', box: 'top', title: '每一格都有新发现',
      text: '不同等级的宝箱格、事件点和任务点，组成无限循环的星海航线。', side: 'bottom' },
    { sel: '#preview', mobileSel: '.mobile-warehouse-button', title: '遇见第一份灵感',
      text: '在卡池使用抽卡机会，翻开你的新卡牌。重复卡牌会增加拥有数量。', side: 'left' },
    { sel: '.portals [data-action="dex"]', title: '收藏与图鉴',
      text: '仓库管理已拥有的卡牌；图鉴展示全卡池与收集进度。', side: 'left' },
    { sel: '.portals [data-action="fusion"]', title: '让四种灵感相遇',
      text: '在搭建工作台组合四类卡牌，生成、保存和分享一个游戏 Idea，原卡不会被消耗。', side: 'left' },
    { sel: '#game header nav [data-action="settings"]', title: '在设置中查看帮助',
      text: '遇到问题时，打开右上角的「设置」，选择「帮助」查看各页面的操作说明。', side: 'left', help: true },
  ];
  const STEP_DUR = 4600; // 每步自动推进时长（ms）

  let guideActive = false;
  let guideIdx = 0;
  let guideTimer = null;
  let guideOverlay = null;

  const ARROW_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v13"/><path d="m6 12 6 6 6-6"/></svg>`;

  function startGuide() {
    if (guideActive) return;
    const game = byId('game');
    if (!game || game.hasAttribute('inert')) return; // 未进入游戏不启动
    // 关闭可能存在的模态（原生引导/设置页等），露出主界面；走原生事件流，不改逻辑
    const openDialog = document.querySelector('.dialog');
    if (openDialog) {
      const closeBtn = openDialog.querySelector('[data-action="close"]');
      if (closeBtn) closeBtn.click();
    }
    guideActive = true;
    guideIdx = 0;

    guideOverlay = document.createElement('div');
    guideOverlay.className = 'pe-guide-overlay';
    guideOverlay.innerHTML =
      `<div class="pe-guide-spot"></div>` +
      `<div class="pe-guide-arrow"><span class="pe-arrow-bob">${ARROW_SVG}</span></div>` +
      `<div class="pe-guide-card" role="dialog" aria-modal="false" aria-label="新手指引">` +
        `<span class="pe-g-eyebrow">STELLAR GUIDE · 新手指引</span>` +
        `<h3></h3><p></p>` +
        `<div class="pe-g-dots"></div>` +
        `<div class="pe-g-actions">` +
          `<span class="pe-g-count"></span>` +
          `<span class="pe-g-btns">` +
            `<button type="button" class="pe-g-skip">跳过引导</button>` +
            `<button type="button" class="pe-g-next">下一步</button>` +
          `</span>` +
        `</div>` +
        `<div class="pe-g-progress"><i></i></div>` +
      `</div>`;
    document.body.appendChild(guideOverlay);

    // 交互绑定
    guideOverlay.querySelector('.pe-g-skip').addEventListener('click', e => {
      e.stopPropagation();
      if (GUIDE_STEPS[guideIdx].help) {
        endGuide({ immediate: true });
        actions.help();
      } else {
        endGuide();
      }
    });
    guideOverlay.querySelector('.pe-g-next').addEventListener('click', e => { e.stopPropagation(); nextStep(); });
    // 点击卡片本体不推进；点击高亮区/空白推进
    guideOverlay.querySelector('.pe-guide-card').addEventListener('click', e => e.stopPropagation());
    guideOverlay.addEventListener('click', () => {
      if (!GUIDE_STEPS[guideIdx].help) nextStep();
    });
    document.addEventListener('keydown', onGuideKey, true);

    renderStep(true);
    guideOverlay?.querySelector('.pe-g-next').focus({preventScroll:true});
  }

  function onGuideKey(e) {
    if (!guideActive) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endGuide(); }
    else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      if (e.target.closest && e.target.closest('.pe-guide-card')) return; // 让按钮自身处理
      e.preventDefault(); e.stopPropagation(); nextStep();
    }
  }

  function measureStep(step, target) {
    if (step.box === 'top') {
      const tiles = [...document.querySelectorAll('#board .tile')].slice(0, 15);
      const rs = tiles.map(el => el.getBoundingClientRect()).filter(box => box.width > 2 && box.height > 2);
      if (!rs.length) return null;
      const left = Math.min(...rs.map(box => box.left));
      const top = Math.min(...rs.map(box => box.top));
      const right = Math.max(...rs.map(box => box.right));
      const bottom = Math.max(...rs.map(box => box.bottom));
      return { left, top, width: right - left, height: bottom - top };
    }
    const box = target.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) return null;
    return box;
  }

  function renderStep(first) {
    if (!guideActive || !guideOverlay) return;
    const gameLayout = getComputedStyle(byId('game')).display;
    if (gameLayout === 'none') {
      clearTimeout(guideTimer);
      return;
    }
    const step = GUIDE_STEPS[guideIdx];
    const mobileTarget = step?.mobileSel ? document.querySelector(step.mobileSel) : null;
    const target = mobileTarget?.getClientRects().length ? mobileTarget : step && document.querySelector(step.sel);
    const spot = guideOverlay.querySelector('.pe-guide-spot');
    const arrow = guideOverlay.querySelector('.pe-guide-arrow');
    const card = guideOverlay.querySelector('.pe-guide-card');

    if (!target) { // 目标不存在（如极端布局）→ 跳到下一步或结束
      if (guideIdx < GUIDE_STEPS.length - 1) { guideIdx++; renderStep(first); }
      else endGuide();
      return;
    }

    // 首步不做过渡，避免聚光框从 (0,0) 飞入；后续步骤平滑移动
    if (first) {
      spot.style.transition = 'none';
      arrow.style.transition = 'none';
    } else {
      spot.style.transition = '';
      arrow.style.transition = '';
    }

    const compact = gameLayout === 'grid';
    if (compact) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = measureStep(step, target);
    if (!r) {
      if (guideIdx < GUIDE_STEPS.length - 1) { guideIdx++; renderStep(first); }
      else endGuide();
      return;
    }
    const pad = 8;
    const sx = r.left - pad, sy = r.top - pad, sw = r.width + pad * 2, sh = r.height + pad * 2;

    // 聚光框定位（fixed 视口坐标）
    spot.style.left = sx + 'px';
    spot.style.top = sy + 'px';
    spot.style.width = sw + 'px';
    spot.style.height = sh + 'px';

    // 文案
    card.querySelector('h3').textContent = step.title;
    card.querySelector('p').textContent = step.text;
    card.querySelector('.pe-g-count').textContent = `${guideIdx + 1} / ${GUIDE_STEPS.length}`;
    card.querySelector('.pe-g-skip').textContent = step.help ? '查看帮助' : '跳过引导';
    const nextBtn = card.querySelector('.pe-g-next');
    nextBtn.textContent = guideIdx === GUIDE_STEPS.length - 1 ? '开始旅程' : '下一步';
    // 圆点
    const dots = card.querySelector('.pe-g-dots');
    dots.innerHTML = GUIDE_STEPS.map((_, i) =>
      `<i class="${i === guideIdx ? 'on' : ''}"></i>`).join('');

    // 卡片位置：优先放高亮区旁，空间不足则回退
    const vw = window.innerWidth, vh = window.innerHeight;
    const cw = Math.min(380, vw * 0.8), ch = 240;
    let cx, cy;
    const placeRight = sx + sw + 24 + cw <= vw;
    const placeLeft = sx - 24 - cw >= 0;
    if (compact) {
      const height = card.offsetHeight;
      const above = sy >= height + 34;
      cx = (vw - card.offsetWidth) / 2;
      cy = Math.max(12, Math.min(above ? sy - height - 20 : sy + sh + 20, vh - height - 12));
      arrow.style.left = (sx + sw / 2 - 23) + 'px';
      arrow.style.top = (above ? sy - 44 : sy + sh + 2) + 'px';
      arrow.style.rotate = above ? '0deg' : '180deg';
    } else if (step.side === 'left' || (!placeRight && placeLeft)) {
      cx = sx - 24 - cw;
      cy = Math.max(16, Math.min(sy, vh - ch - 16));
      arrow.style.left = (sx - 40) + 'px';
      arrow.style.top = (sy + sh / 2 - 23) + 'px';
      arrow.style.rotate = '-90deg';
    } else if (step.side === 'bottom' || (sy + sh + 24 + ch > vh && sy - 24 - ch < 0 && placeRight)) {
      cx = Math.max(16, Math.min(sx, vw - cw - 16));
      cy = Math.min(sy + sh + 24, vh - ch - 16);
      arrow.style.left = (sx + sw / 2 - 23) + 'px';
      arrow.style.top = (sy + sh + 2) + 'px';
      arrow.style.rotate = '180deg';
    } else if (step.side === 'top' && sy - 24 - ch >= 0) {
      cx = Math.max(16, Math.min(sx, vw - cw - 16));
      cy = sy - 24 - ch;
      arrow.style.left = (sx + sw / 2 - 23) + 'px';
      arrow.style.top = (sy - 44) + 'px';
      arrow.style.rotate = '0deg';
    } else {
      // 默认放右侧，箭头在高亮区右边，指向左侧目标
      cx = placeRight ? sx + sw + 24 : Math.max(16, vw - cw - 16);
      cy = Math.max(16, Math.min(sy, vh - ch - 16));
      arrow.style.left = (sx + sw + 2) + 'px';
      arrow.style.top = (sy + sh / 2 - 23) + 'px';
      arrow.style.rotate = '90deg';
    }
    card.style.left = cx + 'px';
    card.style.top = cy + 'px';

    // 重启自动推进计时（含进度条动画）
    restartTimer(card, step.help);
  }

  function restartTimer(card, waitForChoice) {
    clearTimeout(guideTimer);
    const progress = card.querySelector('.pe-g-progress');
    const bar = progress.querySelector('i');
    progress.hidden = !!waitForChoice;
    if (waitForChoice || reduceMotion()) {
      // 精简动效：不自动推进，靠手动点击
      bar.classList.remove('run');
      return;
    }
    bar.classList.remove('run');
    void bar.offsetWidth;
    bar.style.animationDuration = STEP_DUR + 'ms';
    bar.classList.add('run');
    guideTimer = setTimeout(() => nextStep(false), STEP_DUR);
  }

  function nextStep() {
    if (!guideActive) return;
    if (guideIdx < GUIDE_STEPS.length - 1) {
      guideIdx++;
      renderStep();
    } else {
      endGuide();
    }
  }

  function endGuide({ immediate = false } = {}) {
    if (!guideActive) return;
    guideActive = false;
    clearTimeout(guideTimer);
    document.removeEventListener('keydown', onGuideKey, true);
    const ov = guideOverlay;
    guideOverlay = null;
    // 标记已看过（沿用原生 state.assistantGuideSeen，写回存档）
    markGuideSeen();
    if (!ov) return;
    if (immediate || reduceMotion()) { ov.remove(); return; }
    // 缩小收纳动画：小助手徽章从引导卡片位置飞向 [data-tile="0"]
    stashToAssistant(ov);
  }

  // 引导卡片缩小 → 徽章飞入「造物小助手」格 → 落点短暂点亮
  function stashToAssistant(ov) {
    const card = ov.querySelector('.pe-guide-card');
    const tile = document.querySelector('[data-tile="0"]');
    ov.classList.add('pe-out');
    setTimeout(() => ov.remove(), 320);
    if (!card || !tile) return;
    const from = card.getBoundingClientRect();
    const to = tile.getBoundingClientRect();
    const stash = document.createElement('div');
    stash.className = 'pe-stash';
    stash.setAttribute('aria-hidden', 'true');
    stash.innerHTML = ASSISTANT_STAR;
    stash.style.left = (from.left + from.width / 2) + 'px';
    stash.style.top = (from.top + from.height / 2) + 'px';
    stash.style.opacity = '0';
    document.body.appendChild(stash);
    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    const scale = Math.max(0.35, Math.min(1, to.width / 160));
    stash.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .22 },
      { transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy * .55 - 34}px)) scale(.85)`, opacity: 1, offset: .62 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})`, opacity: .2 },
    ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    setTimeout(() => {
      stash.remove();
      tile.classList.add('pe-tile-glow');
      setTimeout(() => tile.classList.remove('pe-tile-glow'), 2700);
    }, 940);
  }

  function markGuideSeen() {
    try {
      // 与 assistant.js 同一状态源：state.assistantGuideSeen + save()
      if (typeof state !== 'undefined' && state && !state.assistantGuideSeen) {
        state.assistantGuideSeen = true;
        delete state.assistantGuidePending;
        if (typeof save === 'function') save();
      }
    } catch { /* 状态不可用时静默跳过，不影响引导流程 */ }
  }

  /* ---------- 4b. 新手指引入口与首次登录 ---------- */
  function hookGuideTrigger() {
    document.addEventListener('click', e => {
      const t = e.target;
      if (!(t && t.closest)) return;
      const guideBtn = t.closest('[data-action="guide"]');
      if (guideBtn) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        startGuide();
      }
    }, true);
  }

  // A new save stays pending until the player completes or skips the guide.
  function autoStartFirstLogin() {
    if (!state.assistantGuidePending || state.assistantGuideSeen) return;
    const game = byId('game');
    const modalRoot = byId('modal-root');
    const begin = () => {
      if (game.inert || game.hasAttribute('data-entry-pending')
          || getComputedStyle(game).display === 'none' || modalRoot.querySelector('.dialog')) return;
      ready.disconnect();
      window.removeEventListener('resize', begin);
      if (!state.assistantGuideSeen) startGuide();
    };
    const ready = new MutationObserver(begin);
    ready.observe(game, {attributes:true, attributeFilter:['inert','data-entry-pending']});
    ready.observe(modalRoot, {childList:true});
    window.addEventListener('resize', begin);
    begin();
  }

  /* ---------- 启动 ---------- */
  function init() {
    buildOrientation();
    hookGuideTrigger();
    autoStartFirstLogin();
    // 视口尺寸变化时，若引导进行中则重定位
    window.addEventListener('resize', () => { if (guideActive) renderStep(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
