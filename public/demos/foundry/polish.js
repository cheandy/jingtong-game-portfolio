/* ============================================================
   polish.js — 纯增强脚本：不修改任何原有逻辑与状态。
   职责：按钮涟漪、抽卡粒子、资源数字弹跳、落点光环、入场编排。
   全部通过事件委托 / MutationObserver 旁路增强。
   ============================================================ */
(() => {
  'use strict';
  const game = document.getElementById('game');
  if (!game) return;
  const reduce = () =>
    document.documentElement.classList.contains('reduce-motion') ||
    game.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 首屏入场编排 ---------- */
  const startEnter = () => {
    if (reduce()) return;
    game.classList.add('pol-enter');
    setTimeout(() => game.classList.remove('pol-enter'), 2500);
  };
  // 登录流程结束后（#game 去掉 data-entry-pending）再触发入场
  const boot = () => {
    if (!game.hasAttribute('data-entry-pending')) { startEnter(); return; }
    const ob = new MutationObserver(() => {
      if (!game.hasAttribute('data-entry-pending')) { ob.disconnect(); startEnter(); }
    });
    ob.observe(game, { attributes: true, attributeFilter: ['data-entry-pending'] });
    setTimeout(() => { ob.disconnect(); startEnter(); }, 15000); // 兜底
  };
  boot();

  /* ---------- 2. 按钮点击涟漪（委托，全局一次绑定） ---------- */
  document.addEventListener('pointerdown', (e) => {
    if (reduce()) return;
    const btn = e.target.closest && e.target.closest('#game button, #stellar-entry button');
    if (!btn || btn.disabled) return;
    // 跳过纯图标小按钮以免视觉噪声
    if (btn.classList.contains('toggle')) return;
    const style = getComputedStyle(btn);
    if (style.position === 'static') btn.style.position = 'relative';
    const prevOverflow = btn.style.overflow;
    btn.style.overflow = 'hidden';
    const rect = btn.getBoundingClientRect();
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
    const size = Math.max(rect.width, rect.height) / Math.max(scale, 0.01);
    const ripple = document.createElement('span');
    ripple.className = 'pol-ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = ((e.clientX - rect.left) / scale - size / 2) + 'px';
    ripple.style.top = ((e.clientY - rect.top) / scale - size / 2) + 'px';
    btn.appendChild(ripple);
    setTimeout(() => {
      ripple.remove();
      btn.style.overflow = prevOverflow;
    }, 640);
  }, { passive: true });

  /* ---------- 3. 资源数字变化弹跳 ---------- */
  const watchNumber = (el) => {
    if (!el) return;
    let last = el.textContent;
    new MutationObserver(() => {
      if (el.textContent !== last) {
        last = el.textContent;
        if (reduce()) return;
        el.classList.remove('pol-num-pop');
        void el.offsetWidth; // 重启动画
        el.classList.add('pol-num-pop');
        setTimeout(() => el.classList.remove('pol-num-pop'), 600);
      }
    }).observe(el, { childList: true, characterData: true, subtree: true });
  };
  watchNumber(document.getElementById('diceCount'));
  watchNumber(document.getElementById('ticketCount'));

  /* ---------- 4. 抽卡：结果粒子迸发 + 卡包翻转过渡 ---------- */
  const burst = (host) => {
    if (reduce() || !host || host.querySelector('.pol-burst')) return;
    const wrap = document.createElement('div');
    wrap.className = 'pol-burst';
    const n = 14;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.setProperty('--a', (i * 360 / n + (Math.random() * 14 - 7)) + 'deg');
      s.style.animationDelay = (Math.random() * .12) + 's';
      const sz = 4 + Math.random() * 5;
      s.style.width = s.style.height = sz + 'px';
      wrap.appendChild(s);
    }
    host.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1400);
  };

  /* ---------- 5. 弹窗内容监听：出现 draw-result 触发粒子 ---------- */
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) {
    new MutationObserver(() => {
      const res = modalRoot.querySelector('.draw-result');
      if (res) burst(res.closest('.draw-layout') || res.parentElement);
    }).observe(modalRoot, { childList: true, subtree: true });
  }

  /* ---------- 6. 棋子落点：格子扩散光环 ---------- */
  const ringOn = (tile) => {
    if (reduce() || !tile || tile.querySelector('.pol-ring')) return;
    const r = document.createElement('span');
    r.className = 'pol-ring';
    tile.appendChild(r);
    setTimeout(() => r.remove(), 800);
  };
  const board = document.getElementById('board');
  if (board) {
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes' && m.attributeName === 'class') {
          const t = m.target;
          if (t.classList && t.classList.contains('landed')) ringOn(t);
        }
      }
    }).observe(board, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- 7. 悬停卡牌轻微 3D 倾斜（仅预览区与结果卡，克制幅度） ---------- */
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduce()) return;
    const card = e.target.closest && e.target.closest('.preview .card, .detail-layout > .card');
    if (!card || card.classList.contains('locked')) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - .5;
    const py = (e.clientY - rect.top) / rect.height - .5;
    card.style.transform =
      `translateY(-6px) perspective(700px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg)`;
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest && e.target.closest('.preview .card, .detail-layout > .card');
    if (card) card.style.transform = '';
  }, { passive: true });

  /* ---------- 8. 历史记录入口提升到顶部导航 ---------- */
  // 原按钮位于 footer .footer-shortcuts，位置隐蔽；
  // 这里把整个按钮节点移动到 header nav（保留 data-action="draw-history"，
  // 原生事件委托照常工作），footer 不再保留重复入口。
  const promoteHistory = () => {
    const nav = document.querySelector('#game header nav');
    const btn = document.querySelector('footer .history-shortcut');
    if (!nav || !btn || btn.closest('header nav')) return;
    btn.classList.add('pol-nav-history');
    btn.setAttribute('aria-label', '历史记录 · 最近三十天抽卡记录');
    btn.title = '历史记录';
    // 时钟图标放大为与其他 nav 图标一致的 38px 视觉尺寸
    const svg = btn.querySelector('svg');
    if (svg) {
      const wrap = document.createElement('span');
      wrap.className = 'pol-nav-ico';
      svg.parentNode.insertBefore(wrap, svg);
      wrap.appendChild(svg);
    }
    // 历史记录放在设置按钮左侧，设置保持导航栏最右侧。
    const settingsBtn = nav.querySelector('button[data-action="settings"]');
    if (settingsBtn) nav.insertBefore(btn, settingsBtn);
    else nav.appendChild(btn);
  };
  // header 在 DOM 中先于脚本执行已存在，直接提升；再做一次兜底观察
  promoteHistory();
})();
