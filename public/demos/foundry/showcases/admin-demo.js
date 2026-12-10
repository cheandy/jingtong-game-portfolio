'use strict';

const players = [
  ['DEMO-0001', '演示旅人', '正常', 2],
  ['DEMO-0002', '示例观星者', '正常', 0],
  ['DEMO-0003', '星港记录员', '正常', 1],
];
const works = [
  ['星港手记', '演示旅人', '在不同星球寻找线索，把旅途片段整理成图鉴。', '可见'],
  ['轨道修补队', '星港记录员', '管理太空站里的维修工具，与队友分工处理故障。', '可见'],
];
const comments = [
  ['示例观星者', '星港手记', '可以在图鉴里标注找到线索的地点。', '可见'],
  ['演示旅人', '轨道修补队', '建议把备件调配也做成一个关卡。', '可见'],
];
const firstReport = Object.freeze({
  id: 1, reporter: '示例观星者', title: '星港手记',
  detail: '示例举报，请核对公开作品的说明。', status: '待处理',
});

const buttons = [...document.querySelectorAll('[data-section]')];
const content = document.querySelector('#content');
const heading = document.querySelector('#section-title');
const notice = document.querySelector('#demo-status');
const filters = document.querySelector('#filters');
const search = document.querySelector('#search');
const status = document.querySelector('#status');
const dialog = document.querySelector('dialog');
const actionForm = dialog.querySelector('form');

let section = 'overview';
let report = { ...firstReport };
const audit = [];
let action;

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function table(columns, rows, label) {
  if (!rows.length) return '<p class="panel muted empty">没有符合条件的记录。</p>';
  return `<div class="panel table-wrap" role="region" aria-label="${escape(label)}" tabindex="0">
    <table><thead><tr>${columns.map(column => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(value => `<td>${escape(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </div>`;
}

function overview() {
  const metrics = [['注册玩家', players.length], ['论坛作品', works.length], ['评论', comments.length], ['待处理举报', Number(report.status === '待处理')]];
  return `<dl class="metrics panel">${metrics.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <h2 class="subhead">社区活动示例</h2>${table(['作品', '作者', '作品简介', '状态'], works, '社区作品')}
    <p class="muted demo-note">可在「举报」中处理示例记录，然后到「处理记录」核对结果。</p>`;
}

function reportView() {
  if (status.value && status.value !== report.status) return '<p class="panel muted empty">该状态下暂无举报。</p>';
  return `<article class="record panel">
    <div class="record-head"><h2>举报 #${report.id} · 作品</h2><strong>${report.status}</strong></div>
    <p class="muted">提交人 ${report.reporter}</p>
    <p>${report.detail}</p>
    <details><summary>查看被举报作品</summary><p>《${report.title}》 · ${works[0][1]}</p><p>${works[0][2]}</p></details>
    ${report.status === '待处理' ? '<div class="actions"><button class="primary" data-decision="已结案">结案</button><button data-decision="已驳回">驳回</button></div>' :
      `<p>处理原因 · ${escape(report.reason)}</p>`}
  </article>`;
}

const dataViews = {
  players: ['玩家列表', ['UID', '昵称', '账号状态', '成就数'], players],
  works: ['作品列表', ['作品', '作者', '作品简介', '状态'], works],
  comments: ['评论列表', ['玩家', '所属作品', '评论内容', '状态'], comments],
  audit: ['处理记录', ['操作', '对象', '处理原因', '操作人', '时间'], audit],
};

function render() {
  const usesSearch = Object.hasOwn(dataViews, section) && section !== 'audit';
  filters.hidden = !usesSearch && section !== 'reports';
  document.querySelector('#search-label').hidden = !usesSearch;
  document.querySelector('#report-filter').hidden = section !== 'reports';

  if (section === 'overview') content.innerHTML = overview();
  else if (section === 'reports') content.innerHTML = reportView();
  else {
    const [label, columns, rows] = dataViews[section];
    const query = usesSearch ? search.value.trim().toLowerCase() : '';
    const results = query ? rows.filter(row => row.some(value => String(value).toLowerCase().includes(query))) : rows;
    content.innerHTML = table(columns, results, label);
  }
}

for (const button of buttons) button.addEventListener('click', () => {
  section = button.dataset.section;
  heading.textContent = button.textContent;
  for (const item of buttons) {
    if (item === button) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  search.value = '';
  status.value = '';
  notice.textContent = '';
  render();
});

search.addEventListener('input', render);
status.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  report = { ...firstReport };
  audit.length = 0;
  buttons[0].click();
  notice.textContent = '已恢复演示数据。';
});

content.addEventListener('click', event => {
  const button = event.target.closest('[data-decision]');
  if (!button || report.status !== '待处理') return;
  action = button.dataset.decision;
  document.querySelector('#action-title').textContent = button.textContent;
  document.querySelector('#action-target').textContent = `举报 #${report.id} · ${report.title}`;
  actionForm.reset();
  dialog.showModal();
});

dialog.querySelector('#cancel').addEventListener('click', () => dialog.close());
actionForm.addEventListener('submit', event => {
  event.preventDefault();
  const reason = actionForm.elements.reason.value.trim();
  if (!reason) {
    actionForm.elements.reason.value = '';
    actionForm.elements.reason.reportValidity();
    return;
  }
  report = { ...report, status: action, reason };
  audit.unshift([action, `举报 #${report.id} · ${report.title}`, reason, '演示管理员', new Date().toLocaleTimeString('zh-CN')]);
  dialog.close();
  status.value = '';
  render();
  notice.textContent = `举报${action}，可在「处理记录」中查看。`;
  document.querySelector('[data-section="audit"]').focus();
});

render();
