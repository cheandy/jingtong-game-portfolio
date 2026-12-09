const status = document.querySelector('#battle-status');
let battleWorker;
let pendingBattle;

function closeWorker() {
  battleWorker?.terminate();
  battleWorker = undefined;
}

function finishBattle(response) {
  clearTimeout(pendingBattle.timer);
  pendingBattle.resolve(response);
  pendingBattle = undefined;
}

function failBattle(message) {
  closeWorker();
  if (pendingBattle) finishBattle(new Response(message, { status: 503 }));
  status.textContent = message;
}

function createWorker() {
  const worker = new Worker(new URL('./battle-worker.mjs', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }) => {
    if (!pendingBattle) return;
    if (data.type === 'runtime-ready') {
      status.textContent = '正在结算交战…';
      return;
    }
    if (data.type === 'error') {
      failBattle('本次交战结算失败，可重试或重新载入试玩。');
      return;
    }
    status.textContent = '';
    finishBattle(new Response(data.body, { headers: { 'Content-Type': 'application/json' } }));
  });
  worker.addEventListener('error', () => failBattle('战斗模拟器启动失败，请重新载入试玩。'));
  return worker;
}

window.runStarBattle = ({ body }) => {
  if (pendingBattle) return Promise.resolve(new Response('上一场交战正在结算', { status: 409 }));
  status.textContent = battleWorker ? '正在结算交战…' : '正在加载战斗模拟器，首次交战需要下载运行组件…';
  return new Promise(resolve => {
    pendingBattle = {
      resolve,
      timer: setTimeout(() => failBattle('战斗结算超时，可检查网络后重试。'), 120_000),
    };
    try {
      battleWorker ??= createWorker();
      battleWorker.postMessage(body);
    } catch {
      failBattle('此浏览器无法运行战斗模拟器。建议使用最新版桌面 Chrome 或 Edge。');
    }
  });
};

try {
  await import('./assets/game.mjs');
} catch {
  status.textContent = '试玩界面加载失败，请刷新后重试。';
}
