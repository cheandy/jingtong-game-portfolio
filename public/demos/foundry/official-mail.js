'use strict';
(() => {
  const BASE_OFFICIAL_MESSAGES = [
    {
      id: 'welcome-1',
      title: '欢迎来到游戏造物局',
      sender: '游戏造物局官方',
      date: '点击打开',
      summary: '欢迎加入游戏造物局！了解骰子探索、卡牌收集、游戏搭建和创作论坛的基础玩法。',
      subtitle: 'Show Your Game · 让灵感成为你的游戏',
      content: '<p class="subtitle">投掷骰子收集标签，完成问答与搭建挑战，写下原创游戏设想。每日任务积累经验，成就解锁称号与自定义卡。</p><button class="primary" data-action="rules">查看玩法</button>'
    }
  ];
  const safe = value => esc(value);
  const ensureMailState = () => {
    state.officialMails14 ??= [];
    state.readMailIds14 ??= [];
  };
  const allMessages = () => {
    ensureMailState();
    return [...state.officialMails14, ...BASE_OFFICIAL_MESSAGES.filter(base => !state.officialMails14.some(item => item.id === base.id))].map(item => {
      if (item.id !== POTATO_AVATAR_MAIL_ID14) return item;
      return { ...item, summary:'已解锁旋转土豆头像，可在这封邮件或个人资料中佩戴。', content:potatoMailContent() };
    });
  };
  const hasRead = id => {
    ensureMailState();
    return state.readMailIds14.includes(id);
  };
  function refreshMailBadge() {
    ensureMailState();
    const button = document.querySelector('header nav [data-action="mail"]');
    if (!button) return;
    const hasUnread = allMessages().some(item => !hasRead(item.id));
    button.classList.toggle('has-unread-mail', hasUnread);
    button.setAttribute('aria-label', hasUnread ? '邮箱（有未读邮件）' : '邮箱');
  }
  function markRead(id) {
    ensureMailState();
    if (!state.readMailIds14.includes(id)) {
      state.readMailIds14.push(id);
      save();
    }
    refreshMailBadge();
  }
  globalThis.addOfficialMailMessage = message => {
    ensureMailState();
    if (!message?.id) return false;
    if (allMessages().some(item => item.id === message.id)) return false;
    state.officialMails14.unshift({
      id: String(message.id),
      title: String(message.title || '新邮件'),
      sender: String(message.sender || '游戏造物局官方'),
      date: String(message.date || '点击打开'),
      summary: String(message.summary || ''),
      subtitle: String(message.subtitle || ''),
      content: String(message.content || '<p class="subtitle">暂无内容</p>'),
      createdAt: Date.now()
    });
    save();
    refreshMailBadge();
    return true;
  };
  function inbox() {
    const messages = allMessages();
    const unread = messages.filter(item => !hasRead(item.id)).length;
    const rows = messages.map(item => {
      const unreadItem = !hasRead(item.id);
      return `<button type="button" class="official-mail-item${unreadItem ? ' is-unread' : ''}" data-official-mail-id="${safe(item.id)}" aria-label="阅读邮件：${safe(item.title)}">
        <span class="official-mail-indicator" aria-hidden="true"></span>
        <span class="official-mail-info"><span class="official-mail-title">${safe(item.title)}</span><span class="official-mail-sender">${safe(item.sender)}</span><span class="official-mail-summary">${safe(item.summary)}</span></span>
        <span class="official-mail-side"><small>${safe(item.date)}</small><span class="official-mail-chevron" aria-hidden="true">›</span></span>
      </button>`;
    }).join('');
    show('official-mail','邮箱',`共 ${messages.length} 封邮件 · ${unread} 封未读`, `<div class="official-mail-inbox"><div class="official-mail-header"><span>写给你的信</span></div><div class="official-mail-list">${rows || '<p class="official-mail-empty">暂无邮件</p>'}</div></div>`, true);
  }
  function potatoMailContent() {
    const equipped = selectedAvatar14() === 'potato';
    return `<p class="subtitle">玩家只需要点击一下，就能获得一颗会自由旋转的土豆！</p>
      <div class="potato-mail-reward">
        <span class="profile-avatar-preview" aria-hidden="true">${potatoAvatarMarkup14()}</span>
        <div><strong>旋转土豆头像</strong><p>已解锁，可在个人资料中更换。</p></div>
      </div>
      <button class="primary" data-action="mail-equip-potato" ${equipped?'disabled':''}>${equipped?'已佩戴':'佩戴土豆头像'}</button>`;
  }

  function openMessage(id) {
    const item = allMessages().find(m => m.id === id);
    if (!item) return inbox();
    markRead(item.id);
    show('official-mail-detail', item.title, item.subtitle, `<div class="official-mail-detail"><div class="official-mail-meta"><span>发件人：${safe(item.sender)}</span></div><div class="official-mail-body">${item.content}</div></div>`, true);
    const closeButton = document.querySelector('#modal-root .dialog-head .close');
    if (closeButton) {
      closeButton.dataset.action = 'official-mail-back';
      closeButton.setAttribute('aria-label', '返回邮件列表');
    }
  }
  refreshMailBadge();
  globalThis.refreshOfficialMailBadge = refreshMailBadge;
  actions.mail = inbox;
  actions['official-mail-back'] = inbox;
  actions['mail-equip-potato'] = () => {
    if (!hasPotatoAvatar14()) return;
    setProfileAvatar14('potato');
    const button = $('[data-action="mail-equip-potato"]');
    if (button) { button.textContent = '已佩戴'; button.disabled = true; }
  };
  const resetBeforeMail = actions.reset;
  if (typeof resetBeforeMail === 'function') actions.reset = () => { resetBeforeMail(); refreshMailBadge(); };
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-official-mail-id]');
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openMessage(target.dataset.officialMailId);
  }, true);
})();
