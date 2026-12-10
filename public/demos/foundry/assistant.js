'use strict';
const ASSISTANT_LINES=[
  '你回来了！这波不是原地踏步，是带着灵感二周目！',
  '骰子负责随机，你负责惊喜。这个创意，小助手先投一票！',
  '欢迎回到起点！进度条藏在脑洞里，你已经偷偷变强啦。',
  '别人还在等灵感刷新，你已经绕场一周了。行动力拉满！',
  '这不是普通的回城，是创意主角的返场！继续大显身手吧。',
  '卡牌可以撞款，脑洞绝不重样。你的下一作，我先预约了！',
  '今日最佳搭档：敢想的你，加上不怕试的你。好耶！',
  '灵感没有白走的路，每一格都在给你的作品叠加成！',
  '小助手播报：发现一位把“我有个想法”变成行动的玩家！',
  '又见面啦！把这一圈的奇思妙想，合成下一份惊喜吧。'
];
function ideaCustomContent(idea){if(!idea?.cards?.some(id=>CARDS[id]?.type===5))return '';if(typeof idea.customContent==='string')return idea.customContent;const i=idea.cards.findIndex(id=>CARDS[id]?.type===5);return typeof idea.sections?.[i]==='string'?idea.sections[i]:''}
function nextAssistantLine(){const index=Number.isSafeInteger(state.assistantLineIndex)?state.assistantLineIndex:0;state.assistantLineIndex=(index+1)%ASSISTANT_LINES.length;return ASSISTANT_LINES[index%ASSISTANT_LINES.length]}
let assistantWelcomeQueue=[],assistantStopContext=null,assistantStopPending=null,assistantCurrentLine='';
function showAssistantWelcome(lines,context){if(state.pos!==0||!context)return;assistantStopContext=context;assistantWelcomeQueue=[...lines];renderAssistantWelcome()}
function renderAssistantWelcome(){const line=assistantWelcomeQueue.shift()??assistantCurrentLine;assistantCurrentLine=line;show('assistant-welcome','造物小助手','欢迎回到起点 · 这一圈，辛苦啦！',`<div class="assistant-scene"><div class="assistant-dialogue"><span class="assistant-name">造物小助手</span><h3>主角返场，掌声安排！</h3><p class="assistant-line" aria-live="polite">${esc(line)}</p><small>本次停靠获得的卡牌已放入仓库。</small></div></div><div class="actions"><button class="primary" data-action="assistant-continue">${assistantWelcomeQueue.length?'下一次起点应援':'查看本次收获'}</button><button class="secondary" data-action="guide">再听一次新手指引</button></div>`,true)}
function waitForAssistantStop(reward,index,total){
 if(state.pos!==0)return Promise.resolve();
 return new Promise(resolve=>{assistantStopPending={resolve};showAssistantWelcome([nextAssistantLine()],{reward,index,total,position:0})});
}
function finishAssistantStop(){
 const pending=assistantStopPending;if(!pending)return;
 assistantStopPending=null;assistantStopContext=null;assistantWelcomeQueue=[];assistantCurrentLine='';
 $('#modal-root').innerHTML='';modalName='';update();pending.resolve();
}
actions['assistant-continue']=()=>{if(assistantStopPending)finishAssistantStop()};

guide=function(){const [title,description]=GUIDES[guideStep];show('guide','造物小助手的新手指引',`${guideStep+1} / ${GUIDES.length} · 跟我一起，把灵感变成游戏`, `<div class="assistant-scene"><div class="assistant-dialogue"><span class="assistant-name">造物小助手</span><h3>${esc(title)}</h3><p>${esc(description)}</p><div class="guide-dots">${GUIDES.map((_,i)=>`<i class="${i===guideStep?'active':''}"></i>`).join('')}</div></div></div><div class="actions">${guideStep?'<button class="secondary" data-action="guide-prev">上一步</button>':'<button class="secondary" data-action="close">稍后再看</button>'}<button class="primary" data-action="guide-next">${guideStep===GUIDES.length-1?'开始探索':'下一步'}</button></div>`,true)};
actions.guide=()=>{guideStep=0;guide()};
actions['guide-next']=()=>guideStep===GUIDES.length-1?close():(guideStep++,guide());
const baseCloseAssistant=close;
close=function(){if(modalName==='guide'&&!window.__guideHandoff){state.assistantGuideSeen=true;save()}if(assistantStopPending&&['guide','assistant-welcome'].includes(modalName)){finishAssistantStop();return}baseCloseAssistant()};actions.close=close;
document.addEventListener('input',e=>{if(e.target.id!=='customText')return;const preview=$('.fusion-preview p');if(preview)preview.innerHTML=state.slots.map((id,i)=>id===null?`${TYPES[i]}：${i===5?'可选':'待选'}`:esc(CARDS[id].type===5?state.customText||'填写自定义内容':CARDS[id].name)).join('<br>')});
const baseShareAssistant=share;
share=function(kind){baseShareAssistant(kind);if(kind==='idea'){const content=ideaCustomContent(currentIdea);if(content)$('.share-layout')?.insertAdjacentHTML('beforeend',`<section class="custom-result"><h3>自定义灵感</h3><p>${esc(content)}</p></section>`)}};
// 新手引导改由进入游戏后再启动。若在登录页就打开，关闭时会把“已看过”写进存档，首次进入反而不再弹出。
