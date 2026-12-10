'use strict';
const ASSISTANT_STAR = '<span class="assistant-star" aria-hidden="true"></span>';

// 标注版本的界面与交互；人物、标识与奖励均静态显示。
function rainbowChestBadge(){return `<span class="assistant-badge" aria-hidden="true">${ASSISTANT_STAR}</span>`}
const boardBeforeStaticAssistant=renderBoard;
renderBoard=function(){boardBeforeStaticAssistant();const start=$('[data-tile="0"]');start.innerHTML=rainbowChestBadge();start.classList.add('assistant-home');start.title='炫彩宝箱 · 停靠必得稀有卡'};
function decorateStaticAssistant(){
 if(!['guide','assistant-welcome'].includes(modalName))return;
 $('.backdrop')?.classList.add('static-assistant');
 if(modalName==='assistant-welcome'&&state.pos===0&&assistantStopContext&&!$('.assistant-reward')){
  $('.assistant-dialogue')?.insertAdjacentHTML('beforeend',`<div class="assistant-reward"><span class="assistant-reward-icon">${icon('gift')}</span><span><strong>本次停靠收获</strong><small>${esc(assistantStopContext.reward.name)} ×1 · 已加入仓库</small></span></div>`);
  const button=$('[data-action="assistant-continue"]');if(button&&!assistantWelcomeQueue.length)button.textContent=assistantStopContext.index<assistantStopContext.total?'收下奖励，继续十连':'收下奖励，查看收获';
 }
}
const showBeforeStaticAssistant=show;
show=function(...args){showBeforeStaticAssistant(...args);decorateStaticAssistant()};
renderBoard();decorateStaticAssistant();
