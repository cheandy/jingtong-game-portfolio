'use strict';

const form = document.querySelector('#auth-form');
const loginFields = document.querySelector('#auth-login');
const registerFields = document.querySelector('#auth-register');
const accountField = document.querySelector('#auth-account');
const nicknameField = document.querySelector('#auth-name');
const method = document.querySelector('#auth-login-method');
const loginTab = document.querySelector('#auth-login-tab');
const registerTab = document.querySelector('#auth-register-tab');
const result = document.querySelector('#auth-result');
const resultTitle = result.querySelector('h2');
const error = document.querySelector('#auth-error');
const screen = document.querySelector('.auth-screen');
const loading = document.querySelector('#auth-loading');
const progressBar = loading.querySelector('progress');
const percentage = loading.querySelector('.auth-transit-meter span');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const accounts = [{ uid: 'DEMO-0001', nickname: '示例旅人' }];
let current = accounts[0];
let registering = false;
let byNickname = false;

window.renderStellarDice(document.querySelector('#auth-cube'));

function setMode(register) {
  registering = register;
  form.hidden = false;
  result.hidden = true;
  registerFields.hidden = !register;
  loginFields.hidden = register;
  accountField.disabled = register;
  nicknameField.disabled = !register;
  nicknameField.required = register;
  for (const [tab, selected] of [[registerTab, register], [loginTab, !register]]) {
    tab.classList.toggle('selected', selected);
    tab.setAttribute('aria-pressed', String(selected));
  }
  document.querySelector('#auth-submit').textContent = register ? '创建演示账号' : '登录演示账号';
  error.textContent = '';
}

function fillAccount() {
  accountField.value = byNickname ? current.nickname : current.uid;
  document.querySelector('#auth-account-label').textContent = byNickname ? '玩家昵称' : 'UID 登录';
  method.textContent = byNickname ? '使用 UID 登录' : '使用昵称登录';
}

async function showLoading(label) {
  loading.querySelector('[role="status"]').textContent = label;
  progressBar.value = 0;
  percentage.textContent = '0%';
  screen.inert = true;
  loading.hidden = false;
  loading.focus();

  // Give the visitor time to see the original transition in the local demo.
  const steps = reducedMotion.matches ? 1 : 10;
  for (let step = 1; step <= steps; step++) {
    await new Promise(resolve => setTimeout(resolve, 140));
    progressBar.value = step * 100 / steps;
    percentage.textContent = `${progressBar.value}%`;
  }
  await new Promise(resolve => setTimeout(resolve, 100));
}

method.addEventListener('click', () => {
  byNickname = !byNickname;
  fillAccount();
  error.textContent = '';
});
loginTab.addEventListener('click', () => setMode(false));
registerTab.addEventListener('click', () => setMode(true));
result.querySelector('#auth-return').addEventListener('click', () => {
  setMode(false);
  accountField.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!loading.hidden) return;
  if (registering) {
    const nickname = nicknameField.value.trim();
    if (nickname.length < 2) {
      error.textContent = '请输入至少 2 个字符的演示昵称。';
      nicknameField.focus();
      return;
    }
    if (accounts.some(account => account.nickname.toLowerCase() === nickname.toLowerCase())) {
      error.textContent = '这个演示昵称已被使用，请换一个。';
      nicknameField.focus();
      return;
    }
    current = { uid: `DEMO-${String(accounts.length + 1).padStart(4, '0')}`, nickname };
    accounts.push(current);
    nicknameField.value = '';
    byNickname = false;
  } else {
    const value = accountField.value.trim().toLowerCase();
    const match = accounts.find(account => (byNickname ? account.nickname : account.uid).toLowerCase() === value);
    if (!match) {
      error.textContent = '未找到该演示账号。请使用示例账号或本次注册的账号。';
      accountField.focus();
      return;
    }
    current = match;
  }

  await showLoading(registering ? '正在创建演示账号…' : '正在进入造物局…');
  fillAccount();
  form.hidden = true;
  result.hidden = false;
  resultTitle.textContent = registering ? '注册成功' : '登录成功';
  result.querySelector('.auth-assigned').textContent = current.uid;
  result.querySelector('.auth-warning').textContent = registering
    ? `${current.nickname}，这个 UID 可用于本次演示登录。`
    : `欢迎回来，${current.nickname}。`;
  loading.hidden = true;
  screen.inert = false;
  resultTitle.focus();
});
