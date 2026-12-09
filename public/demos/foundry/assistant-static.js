'use strict';
const ASSISTANT_BADGE_SVG=`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 100 100" fill="none"><defs><linearGradient id="assistantRainbow" x2="1" y2="1"><stop stop-color="#76e8ff"/><stop offset=".45" stop-color="#ef9fd6"/><stop offset="1" stop-color="#ffdc80"/></linearGradient></defs><circle cx="50" cy="50" r="42" fill="#322849" stroke="url(#assistantRainbow)" stroke-width="3"/><circle cx="31" cy="24" r="10" fill="#ed8eaf" stroke="#ffe0d9"/><circle cx="69" cy="24" r="10" fill="#ed8eaf" stroke="#ffe0d9"/><path d="M27 51 66 35v36L27 59Z" fill="#f6b6ce" stroke="#ffe8cf" stroke-width="2"/><path d="M66 35v36l11 5V30Z" fill="#ffdc80" stroke="#fff2cc" stroke-width="2"/><rect x="20" y="49" width="13" height="14" rx="4" fill="#8de6ed"/><path d="m40 64 5 17h12l-5-21" fill="#96d9f0" stroke="#e5f6ff" stroke-width="2"/><path d="m82 43 9-4m-8 15h10m-12 8 9 5" stroke="#ffe3a7" stroke-width="3" stroke-linecap="round"/><path d="m16 19 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#87ebed"/><path d="m80 81 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#efabd8"/></svg>`;

// 标注版本的界面与交互；人物、标识与奖励均静态显示。
function assistantBadge(){return `<span class="assistant-badge" aria-hidden="true">${ASSISTANT_BADGE_SVG}</span><small>光核小助手</small>`}
const boardBeforeStaticAssistant=renderBoard;
renderBoard=function(){boardBeforeStaticAssistant();const start=$('[data-tile="0"]');start.innerHTML=assistantBadge();start.classList.add('assistant-home');start.title='光核小助手专属格 · 点击查看新手指引；停靠后查看应援与本次收获'};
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
