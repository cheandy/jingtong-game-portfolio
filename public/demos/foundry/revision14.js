'use strict';
const DEFAULT_PLAYER_TITLE14 = '灵感新旅人';
let forumXp14 = window.__AUTH_FORUM_XP__ ?? { total:0, today:0 };
let forumXpRequest14;
let pendingForumComment14;
// 策划案 1.4：棋盘、概率、经验与奖励参数。
const RULES14={version:'1.4',xpPerLevel:100,receivedXpCap:60,likeXp:5,commentXp:10,signXp:10,dailyXp:[10,10,10,10,10],signDice:1,dailyDice:[1,2,3,2,3]};
CARDS.forEach(c=>{c.rarity=AchievementRules.rarityFor(c.code);c.rarityIsDemo=!AchievementRules.specifiedRarity(c.code);c.rare=c.rarity==='稀有';c.cost=c.type===5?PLAN.customCost:({'普通':2,'高级':3,'稀有':4}[c.rarity]);c.costIsDemo=false});
function daily14(){if(state.daily.date!==today())state.daily=initial().daily;state.daily.shares??=0;state.daily.forum??=0;state.daily.likes14??=0;state.daily.comments14??=0;state.daily.publishes14??=0;state.daily.likedPosts14??=[];state.daily.v2claimed??=[];state.daily.xp14??={tasks:[],received:0,interactionKeys:[]};return state.daily}
function migrate14(){daily14();state.player14??={id:'local-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)),name:window.__AUTH_USER__.nickname,xp:0,title:''};state.player14.id=window.__AUTH_USER__.account;state.player14.name=window.__AUTH_USER__.nickname;state.pityMisses14??=0;state.chestHistory14=Array.isArray(state.chestHistory14)?state.chestHistory14.filter(row=>Number.isFinite(row.at)&&row.at>=Date.now()-30*86400000):[];state.mapTasks14??=[];state.completedTasks14??=0;state.eventSerial14??=0;state.achievementClaims14??=[];state.titles14??=[];state.reports14??=[];state.analytics14??=[];state.signCount14??=0;state.eventFlags14??={titles:[],mails:[]};state.officialMails14??=[];state.readMailIds14??=[];state.plan14=true;save()}
migrate14();
function track14(event,details={}){state.analytics14.push({event,at:Date.now(),...details});state.analytics14=state.analytics14.slice(-200);save()}
function level14(){const xp=state.player14.xp+forumXp14.total;return {xp,level:Math.floor(xp/RULES14.xpPerLevel)+1,current:xp%RULES14.xpPerLevel,next:RULES14.xpPerLevel}}
function grantXp14(amount,key){const d=daily14().xp14;if(d.tasks.includes(key))return 0;d.tasks.push(key);state.player14.xp+=amount;save();update();return amount}
function ownPost14(p){return p.authorId===state.player14.id||(!p.authorId&&!p.id.startsWith('seed')&&p.author==='星海旅人')}
const updateBefore14=update;
update=function(){updateBefore14();renderHeaderAvatar14();const lv=level14(),name=$('.profile strong');name.innerHTML=esc(state.player14.name)+` <small>Lv.${lv.level}</small>`;$('.profile em').textContent=state.player14.title||DEFAULT_PLAYER_TITLE14;$('.profile .xp i').style.width=(lv.current/lv.next*100)+'%';$('.profile .xp').setAttribute('aria-label',`等级 ${lv.level}，经验 ${lv.current}/${lv.next}`);$('.profile').title=`${state.player14.name} · Lv.${lv.level} · ${lv.current}/${lv.next} 经验`};
function chestProbabilities14(kind,misses=state.pityMisses14){const n=Math.min(50,Math.max(1,Math.floor(misses)+1)),a=n<=30?.05:.05+.95*((n-30)/20)**3,p=a**3;if(kind==='rainbow')return {n,a,common:0,advanced:0,rare:1};if(kind==='gold')return {n,a,common:.2985*(1-p),advanced:.6965*(1-p),rare:.005+.995*p};return {n,a,common:.95*(1-p),advanced:.05*(1-p),rare:p}}
function drawChest14(kind='normal'){const p=chestProbabilities14(kind),r=Math.random(),rarity=r<p.rare?'稀有':r<p.rare+p.advanced?'高级':'普通',pool=CARDS.filter(c=>c.type!==5&&c.rarity===rarity),c=pool[Math.floor(Math.random()*pool.length)];if(!c)throw Error('稀有度卡池为空：'+rarity);state.owned[c.id]=(state.owned[c.id]||0)+1;state.nativeOwned[c.id]=(state.nativeOwned[c.id]||0)+1;state.pityMisses14=rarity==='稀有'?0:p.n;lastCard=c.id;state.chestHistory14.push({kind,n:p.n,rarity,id:c.id,at:Date.now()});state.chestHistory14=state.chestHistory14.filter(row=>Number.isFinite(row.at)&&row.at>=Date.now()-30*86400000);track14('chest',{kind,n:p.n,rarity});return c}
lootCard=tier=>drawChest14(tier==='稀有'?'rainbow':tier==='高级'?'gold':'normal');
Object.assign(EXPLORATION_TIMING.ten,{shake:200,result:420,step:70,stop:420});
Object.assign(EXPLORATION_TIMING.reduced,{shake:30,result:250,step:20,stop:300});
let stop14=null,activeBatch14=false;
const EVENT_LOTTERY_COPY14='额外抽奖规则：无额外骰子 65%、+1 骰子 25%、+3 骰子 9%、+10 骰子 1%。';
const POTATO_AVATAR_MAIL_ID14 = 'event14-potato-mail';
const EVENTS14=[
{id:"change-notice",title:"需求变更通知",intro:["你刚刚完成了一套自认为完美的游戏设计，准备提交给老板。","突然，一封来自老板的消息弹了出来：","“整体不错，我就提一个小建议——把游戏类型、美术风格和核心玩法都换一下。”","你盯着那句“就一个小建议”，陷入沉思。"],options:[{"label":"A. 微笑回复：「好的老板，马上调整！」","ending":"老板十分满意，决定奖励你一个更加紧急的需求。你竟然从新需求中获得了意外灵感。"},{"label":"B. 认真解释：「可是这样就不是原来的游戏了！」","ending":"老板沉默了三秒，回复：‘你说得对，那重新立项吧。’你获得了自由发挥的机会。"}]},
{id:"tech-review",title:"技术可行性评审",intro:["你兴奋地向程序员介绍自己的新玩法：“玩家只需要点击一下，就能随机生成一整个开放世界！”","程序员摘下耳机，看了你一眼。","“你知道你刚才说了什么吗？”"],options:[{"label":"A. 「要不先做个 Demo？」","ending":"程序员沉默片刻，打开了编辑器。两个小时后，你们做出了一颗可以自由旋转的土豆。"},{"label":"B. 「其实我的意思是……做个按钮就行。」","ending":"程序员点点头。第二天，你得到了一颗点击后会旋转的土豆。项目正式进入测试阶段。"}],mail:{id:POTATO_AVATAR_MAIL_ID14,title:'会自由旋转的土豆',sender:'程序员',summary:'已解锁旋转土豆头像，可在这封邮件或个人资料中佩戴。',date:'点击打开',subtitle:'来自程序员的补给'}},
{id:"weird-report",title:"你收到一份奇怪的测试报告。",intro:["玩家评价：“游戏特别好玩！就是我一进去就出不来了。”","你打开后台，发现退出按钮真的不见了。"],options:[{"label":"A. 立即修复退出按钮","ending":"程序员找到了问题：退出按钮被你上次修改 UI 时拖到了屏幕外。"},{"label":"B. 把它包装成沉浸式体验","ending":"你提交了一份《无界沉浸交互设计方案》。老板看完后说：‘那玩家怎么退出？’"}]},
{id:"player-needs",title:"玩家到底想要什么？",intro:["你在造物局收到三条玩家反馈：","“游戏太难了！”","“游戏太简单了！”","“能不能增加一个困难模式，但不要太难？”","你陷入了沉思。"],options:[{"label":"A. 满足所有玩家的需求","ending":"你设计了简单、普通、困难、超困难、稍微困难、困难但不太困难……第27个难度还没命名，老板已经要求上线。"},{"label":"B. 先把玩家需求分类","ending":"你终于搞清楚了：第一位玩家卡在新手教程，第二位玩家已经通关，而第三位玩家其实只是想要一个跳过按钮。"}],titleReward:'苦命的策划'},
{id:"pan-showdown",title:"绝地求生式的灵感争夺",intro:["你误入了一场《和平废柴》竞赛。","场上只剩你和最后一位对手。","你准备了复杂的战术，精心计算了每一步路线。","对手却在决赛圈架起了一口平底锅。"],options:[{"label":"A. 正面出击！","ending":"你英勇冲锋，然后被一口锅拍醒。醒来后，你忽然想到一个以厨具为武器的游戏创意。"},{"label":"B. 躲起来，等对手露出破绽","ending":"你苦等了十分钟，结果发现对手也躲着不动。双方因为过于谨慎，决定合作开发一款潜行游戏。"}]},
{id:"three-star-five-cost",title:"这把我有三个三星五费！",intro:["你被传送到一场银铲铲对局，棋盘上竟然摆着三个三星五费！","造物小助手突然出现：“哇！这阵容都能输的话，我就把名字倒过来写！”","话音刚落，对手缓缓走了进来……"],options:[{"label":"A. 直接开战，享受碾压的快乐！","ending":"你赢了。造物小助手鼓掌：“不愧是你！不过……这是训练模式。”"},{"label":"B. 先看看对手的阵容","ending":"对手的棋盘上站着四个三星五费。你默默退出侦察界面，决定研究下一局的运营思路。"}]},
{id:"last-round",title:"拜托了，最后一个回合！",intro:["你进入有畏契约对战现场，耳机里突然传来队友的声音：","“最后一回合了！大家认真一点！”","你深吸一口气，决定展现真正的实力。就在这时，队友问你要不要一起行动。"],options:[{"label":"A. 「相信我，我能一个人守住这里！」","ending":"你蹲守了整整一分钟，成功守住了一个没有任何敌人经过的角落。"},{"label":"B. 「我们一起行动，稳一点！」","ending":"你和队友打出了漂亮的配合。胜利后，你才发现自己全程忘记购买技能。"}],titleReward:'我们是冠军'},
{id:"late-night-visitor",title:"未登记访客",intro:["时钟指向凌晨三点。","你已经连续三次没有抽到想要的灵感卡牌。","忽然，桌上的骰子自己滚动起来。","一个熟悉的声音从身后传来：","“不会吧？你真的打算靠运气完成 KPI 啊？”","你猛地转头，身后却空无一人。"],options:[{"label":"A. 「造物小助手？是你吗？」","ending":"空气中传来一声轻哼：‘我才没有偷偷帮你呢！’桌上多了一份神秘补给。"},{"label":"B. 「一定是我加班太久了。」","ending":"你决定早点休息。第二天醒来，发现骰子旁多了一张纸条：‘下次记得感谢我。’"}],titleReward:'三十连无金'}
];
function eventDef14(key){return EVENTS14.find(item=>item.id===key)||EVENTS14[0]}
function eventLottery14(){const r=Math.random();return r<.01?10:r<.10?3:r<.35?1:0}
function eventExtraNotes14(ev){const notes=[];if(ev.titleGranted)notes.push(`称号「${esc(ev.titleGranted)}」已加入个人主页的可佩戴称号中。`);if(ev.mailSent)notes.push(ev.eventId==='tech-review'?'已解锁旋转土豆头像，可在邮箱或个人资料中佩戴。':'你收到了一封来自邮箱的新邮件。');return notes}
function waitAtStop14(kind,data){return new Promise(resolve=>{stop14={kind,data,resolve};kind==='event'?eventPage14():mapTaskPage14(data.id)})}
function restoreExplorationDialog14() {
  const currentDialog = gameModalRoot.querySelector('.dialog');
  if (stop14?.kind === 'event' &&
      (!currentDialog || !['event14','event14-story','event14-result'].includes(modalName))) {
    eventPage14();
    return true;
  }
  if (stop14?.kind === 'task' &&
      (!currentDialog || !['map-task14','map-task14-result'].includes(modalName))) {
    mapTaskPage14(stop14.data.id);
    return true;
  }
  if (assistantStopPending && (!currentDialog || !['assistant-welcome','guide'].includes(modalName))) {
    renderAssistantWelcome();
    return true;
  }
  return false;
}
new MutationObserver(restoreExplorationDialog14).observe(gameModalRoot,{childList:true});

function finishStop14(){const pending=stop14;stop14=null;$('#modal-root').innerHTML='';modalName='';pending?.resolve();update()}

function eventPage14(){const ev=state.pendingEvent14;if(!ev)return;const def=eventDef14(ev.eventId);if(ev.stage==='done'){const notes=eventExtraNotes14(ev);show('event14-result',def.title,`本次事件的金色宝箱已开启 · ${CARDS[ev.card].name}`,`<div class="event-art">${icon('dice')}</div><h3 class="event-prize14">${ev.bonus?`额外骰子 +${ev.bonus}`:'灵感已记录，继续创作吧'}</h3><p class="subtitle">${ev.bonus===10?'抽中了灵感大奖！':''}本次奖励已到账，确认不会重复领取。</p>${notes.length?`<p class="community-note">${notes.join('<br>')}</p>`:''}<button class="primary" data-action="event14-finish">${stop14?'收下，继续探索':'完成事件'}</button>`,true);$('.dialog-head .close')?.remove();return}if(ev.stage==='story'){const option=def.options[ev.choice]||def.options[0],notes=eventExtraNotes14(ev);show('event14-story',def.title,'事件结局',`<p class="subtitle event-story-copy14">${esc(option.ending)}</p>${notes.length?`<p class="community-note">${notes.join('<br>')}</p>`:''}<button class="primary" data-action="event14-lottery">进入额外抽奖</button>`,true);$('.dialog')?.classList.add('event-story-compact14');return}show('event14',def.title,`已获得一个金色宝箱 · ${CARDS[ev.card].name}`,`<div class="event-art">${icon('event')}</div>${def.intro.map(line=>`<p class="subtitle">${esc(line)}</p>`).join('')}${def.options.map((o,i)=>`<button class="secondary choice" data-event14-choice="${i}">${esc(o.label)}</button>`).join('') }${def.titleReward||def.mail?`<p class="community-note">${def.titleReward?'本事件首次完成可解锁专属称号。':''} ${def.mail?'本事件首次完成会收到一封邮件。':''}</p>`:''}`,true)}
async function chooseEvent14(choice){const ev=state.pendingEvent14;if(!ev||ev.stage!=='choice')return;const def=eventDef14(ev.eventId),option=def.options[choice];if(!option)return;ev.choice=choice;ev.stage='story';state.eventFlags14??={titles:[],mails:[]};state.eventFlags14.titles??=[];state.eventFlags14.mails??=[];if(def.titleReward&&!state.titles14.includes(def.titleReward)){state.titles14.push(def.titleReward);if(!state.player14.title)state.player14.title=def.titleReward;state.eventFlags14.titles.push(def.titleReward);ev.titleGranted=def.titleReward}if(def.mail&&!state.eventFlags14.mails.includes(def.mail.id)){globalThis.addOfficialMailMessage?.(def.mail);state.eventFlags14.mails.push(def.mail.id);ev.mailSent=def.mail.title||'新邮件'}track14('event-choice',{event:def.id,choice});save();update();eventPage14()}
function resolveEventLottery14(){
  const ev=state.pendingEvent14;
  if(!ev||ev.stage!=='story')return;
  ev.bonus=eventLottery14();
  ev.stage='done';
  state.dice+=ev.bonus;
  track14('event-lottery',{event:ev.eventId,choice:ev.choice,bonus:ev.bonus});
  update();
  eventPage14();
}
const QUIZZES14=[{question:'在游戏社区交流创意时，哪种做法更合适？',options:['给出具体建议并尊重原创','复制其他作品并署自己的名字','重复发送无关内容'],answer:0,explanation:'社区鼓励原创与有内容的交流，作品评选也会关注原创性。'},{question:'游戏活动中的游戏作品如何评选？',options:['只看卡牌有多少张','结合站内互动与人工评审','只看是否用了稀有卡'],answer:1,explanation:'新版方案采用站内互动与人工评审，关注创意、组合合理性、表达完整度和原创性。'},{question:'设计游戏主题的团队玩法时，哪种组合更强调协作？',options:['单人体验与无互动机制','玩家对战与完全无沟通','多人联机与同伴配合'],answer:2,explanation:'互动方式和机制应共同服务于目标体验。团队协作需要参与者之间形成配合。'},{question:"你正在挑战一个难度较高的游戏关卡，多次尝试后仍然失败。以下哪种做法更合适？",options:["认为游戏存在问题，立即给出负面评价。", "分析失败原因，尝试调整策略或寻找攻略。", "使用作弊工具，直接跳过所有挑战。"],answer:1,explanation:"遇到挑战时可以调整策略、总结经验，必要时参考攻略。"},{question:"在一场需要多人合作的游戏中，队友的操作与你的预期不同。此时最合适的做法是什么？",options:["及时沟通，了解队友的想法并调整配合。", "不再与队友交流，坚持按照自己的方式行动。", "直接退出游戏，让其他玩家自行完成任务。"],answer:0,explanation:"团队合作需要沟通、尊重队友的想法并及时调整配合。"},{question:"当你正在进行游戏，但已经到了预定的休息时间时，哪种做法更合理？",options:["为了尽快提升游戏水平，取消所有休息时间。", "只要游戏还没有通关，就一直继续玩。", "合理安排游戏进度，在适当的时间结束游戏并休息。"],answer:2,explanation:"合理安排游戏与休息时间，能更健康、持久地享受游戏。"},{question:"你非常喜欢一款策略游戏，但朋友更喜欢动作游戏。以下哪种态度更合适？",options:["认为策略游戏更有深度，其他类型的游戏都不值得玩。", "尊重不同玩家的游戏偏好，并尝试了解其他类型的乐趣。", "要求朋友只玩自己推荐的游戏。"],answer:1,explanation:"不同游戏类型各有乐趣，尊重每个人的喜好更有助于良好交流。"},{question:"在一场多人游戏中，你发现一位队友是第一次接触这款游戏，经常出现操作失误。你应该如何处理？",options:["主动提供指导，帮助对方了解游戏机制。", "在聊天频道公开嘲笑对方的操作。", "故意不配合，让对方自己承担失败的后果。"],answer:0,explanation:"耐心帮助新手，能让更多玩家获得积极的游戏体验。"},{question:"你在创作论坛中看到一位玩家提出了非常有趣的游戏机制，希望将其运用到自己的作品中。以下哪种方式更合适？",options:["直接复制该机制及其完整设计说明，并宣称是自己的原创。", "不作任何修改地使用该玩家的全部创意内容。", "在尊重原作者权益的前提下参考设计思路，加入自己的创新，并在适当情况下取得授权、注明来源。"],answer:2,explanation:"借鉴创意时应尊重原创权益，避免照搬表达，必要时取得授权并说明来源。"},{question:"你在游戏创作论坛中发现一份作品，似乎大量复制了另一位玩家的原创设计。以下哪种处理方式更合理？",options:["立即在评论区辱骂作者，并号召其他玩家攻击他。", "先核实相关信息，再通过平台举报或反馈渠道反映问题。", "把这份作品直接转载到其他平台，并公开作者的个人信息。"],answer:1,explanation:"面对疑似抄袭，应核实信息并走正规举报渠道，避免人身攻击和泄露隐私。"}];
function newMapTask14(){const quiz=Math.random()<.5,owned=CARDS.filter(c=>c.type===2&&state.owned[c.id]),target=owned[Math.floor(Math.random()*owned.length)]||CARDS.find(c=>c.type===2);const t={id:'task-'+Date.now()+'-'+(++state.eventSerial14),kind:quiz?'quiz':'build',quiz:Math.floor(Math.random()*QUIZZES14.length),target:target.id,status:'pending',at:Date.now()};state.mapTasks14.push(t);save();return t}
function taskTitle14(t){return t.kind==='quiz'?'知识问答':`搭建挑战 · 使用${CARDS[t.target].name}`}
function completeMapTask14(t){if(!t||t.status!=='pending')return null;t.status='completed';const reward=drawChest14('gold');t.reward=reward.id;state.completedTasks14++;if(activeBatch14&&stop14?.kind==='task'&&stop14.data.id===t.id)batchResults.push(reward);track14('map-task-complete',{kind:t.kind,task:t.id});save();update();return reward}
function mapTaskPage14(id){const t=state.mapTasks14.find(t=>t.id===id);if(!t)return;if(t.status==='completed'){show('map-task14-result','挑战完成 · 金色宝箱已开启',`${CARDS[t.reward].name} · 已加入仓库`,`<div class="map-task-reward-card">${card(CARDS[t.reward],'loot',false,1)}</div><div class="actions"><button class="primary" data-action="task14-dismiss">收下奖励${stop14?'，继续探索':''}</button></div>`,true);return}if(t.kind==='quiz'){const q=QUIZZES14[t.quiz];show('map-task14','知识问答','答对后开启金色宝箱；答错可重试',`<h3 class="question14">${esc(q.question)}</h3>${q.options.map((o,i)=>`<button class="secondary choice" data-answer14="${i}" data-task14-id="${t.id}">${esc(o)}</button>`).join('')}<p id="quizFeedback14" class="community-note" aria-live="polite"></p><button class="text-button" data-action="task14-dismiss">保留任务，稍后完成${stop14?'并继续探索':''}</button>`,true)}else show('map-task14','指定条件搭建挑战','任务已保存；完成符合条件的搭建后获得金色宝箱',`<div class="event-art">${icon('cards')}</div><h3 class="question14">在游戏搭建中使用「${esc(CARDS[t.target].name)}」</h3><p class="subtitle">选齐五类基础标签，保持总点数不超过 ${PLAN.budget} 点，再点击“完成搭建”。卡牌不会被消耗。</p>${stop14?.kind==='task'&&stop14.data?.id===t.id?'<div class="map-build-accept14"><button class="primary" data-action="task14-dismiss">接受任务</button></div>':`<div class="map-build-actions14"><button class="primary" data-build14="${t.id}">前往搭建</button><button class="secondary" data-action="task14-dismiss">稍后完成</button></div>`}`,true)}
exploration=async function(count=1){if(busy)return;if(state.pendingEvent14){eventPage14();return}daily14();if(state.dice<count){tasks();return toast('骰子不足，完成签到或每日任务后再来')}busy=true;activeBatch14=true;batchResults=[];const timing=state.prefs.reduced?EXPLORATION_TIMING.reduced:count===10?EXPLORATION_TIMING.ten:EXPLORATION_TIMING.single;track14('exploration-start',{count});try{for(let j=0;j<count;j++){state.dice--;state.daily.rolls++;state.daily.draws++;save();update();$$('.tile.landed').forEach(n=>n.classList.remove('landed'));explorationStatus(j+1,count,'rolling');$('#cube').classList.add('rolling');await delay(timing.shake);const result=Math.floor(Math.random()*6)+1,poses={1:[0,0],2:[0,-90],3:[-90,0],4:[0,90],5:[90,0],6:[0,180]};$('#cube').classList.remove('rolling');$('#cube').style.transform=`rotateX(${poses[result][0]}deg) rotateY(${poses[result][1]}deg)`;explorationStatus(j+1,count,'result',result);await delay(timing.result);explorationStatus(j+1,count,'moving',result);for(let k=0;k<result;k++){state.pos=(state.pos+1)%40;movePawn();await delay(timing.step)}const type=tileType(state.pos);let reward=null,task=null;if(type==='task')task=newMapTask14();else{reward=drawChest14(type==='start'?'rainbow':type==='reward'||type==='event'?'gold':'normal');batchResults.push(reward)}$(`[data-tile="${state.pos}"]`)?.classList.add('landed');track14('landing',{roll:j+1,result,position:state.pos,type});update();explorationStatus(j+1,count,'landed',result,state.pos);if(type==='start')await waitForAssistantStop(reward,j+1,count);else if(type==='event'){const eventDef=EVENTS14[Math.floor(Math.random()*EVENTS14.length)];state.pendingEvent14={id:'event-'+Date.now(),eventId:eventDef.id,card:reward.id,position:state.pos,stage:'choice',choice:null,bonus:0,titleGranted:'',mailSent:''};save();await waitAtStop14('event',state.pendingEvent14)}else if(type==='task')await waitAtStop14('task',task);else if(j+1<count)await delay(timing.stop)}}finally{busy=false;activeBatch14=false;$('#cube').classList.remove('rolling');save();update()}if(state.pendingBuildTask14){const target=state.mapTasks14.find(t=>t.id===state.pendingBuildTask14&&t.status==='pending');delete state.pendingBuildTask14;save();if(target){const type=CARDS[target.target].type;if(type===5)state.slots[5]=target.target;else{state.multiSlots??=Array.from({length:5},(_,i)=>state.slots[i]===null?[]:[state.slots[i]]);state.multiSlots[type]??=[];if(!state.multiSlots[type].includes(target.target))state.multiSlots[type].push(target.target);state.slots[type]=state.multiSlots[type][0]}activeType=type;save();fusion()}else lootPage()}else lootPage();tone()};
const lootPageBefore14=lootPage;
lootPage=function(cards=batchResults){if(cards.length)lootPageBefore14(cards);else show('loot','本次探索结束','任务已记录，完成后领取金色宝箱',`<p class="subtitle">任务格需要先完成知识问答或指定条件搭建，才会发放卡牌。</p><div class="actions"><button class="primary" data-action="tasks">查看待完成任务</button><button class="secondary" data-action="close">继续探索</button></div>`,true);if($('.dialog-head p'))$('.dialog-head p').textContent+=` · 稀有保底计数 ${state.pityMisses14}/50`};
const ACHIEVEMENTS14=[{id:'collection10',name:'初识灵感',description:'收集 10 种卡牌',test:()=>Object.keys(state.owned).length>=10,custom:1,dice:3,title:'灵感收藏家'},{id:'collection30',name:'收藏进阶',description:'收集 30 种卡牌',test:()=>Object.keys(state.owned).length>=30,custom:1,dice:5,title:'星海博物学家'},{id:'publish1',name:'创意首发',description:'发布 1 个自己的游戏创意',test:()=>state.forum.some(ownPost14),custom:1,dice:3,title:'游戏造物者'},{id:'challenge3',name:'挑战新星',description:'完成 3 个棋盘任务',test:()=>state.completedTasks14>=3,custom:0,dice:3,title:'共创新星'}];
function achievementClaimed14(id){return state.achievementClaims14.includes(id)||(id==='collection10'&&state.achievements.includes(id))}
function claimAchievement14(id){const a=ACHIEVEMENTS14.find(a=>a.id===id);if(!a||achievementClaimed14(id)||!a.test())return;if(a.custom){state.owned[25]=(state.owned[25]||0)+a.custom;state.nativeOwned[25]=(state.nativeOwned[25]||0)+a.custom}state.dice+=a.dice;state.achievementClaims14.push(id);state.titles14.push(a.title);if(!state.player14.title)state.player14.title=a.title;save();update();achievements14();toast(`成就达成 · ${a.custom?'自定义卡 +'+a.custom+'，':''}骰子 +${a.dice} · 称号「${a.title}」`)}
// 旧版成就称号不再自动补发；新版由 achievements-v2.js 处理。
tasks=function(){const d=daily14(),dailyItems=[
  {title:'今日打卡',condition:'每日签到 1 次',copy:'新的一天，今天也有新的灵感等待发现！',progress:'',dice:RULES14.signDice,xp:RULES14.signXp,type:'sign'},
  {title:'命运的第一步',condition:'当日投掷骰子 1 次',copy:'星图不会自己展开。掷出今天的第一颗骰子，看看又有什么样的灵感。',progress:`${Math.min(d.rolls,1)} / 1`,dice:RULES14.dailyDice[0],xp:RULES14.dailyXp[0],index:0,value:d.rolls,need:1},
  {title:'好东西要分享',condition:'分享 1 张卡牌',copy:'好的灵感不应孤芳自赏，来，大家都来听听一下我的想法！',progress:`${Math.min(d.shares,1)} / 1`,dice:RULES14.dailyDice[1],xp:RULES14.dailyXp[1],index:1,value:d.shares,need:1},
  {title:'灵感鉴赏家',condition:'点赞 1 条自己未点赞过的论坛作品',copy:'造物局的展厅又迎来了新的作品。选出 1 份令你眼前一亮的创意，让创作者收到你的认可。',progress:`${Math.min(d.likes14,1)} / 1`,dice:RULES14.dailyDice[2],xp:RULES14.dailyXp[2],index:2,value:d.likes14,need:1},
  {title:'灵感发声',condition:'评论 1 条其他玩家的论坛作品',copy:'好的创意值得被听见。去论坛留下你的见解，也许一句话就能成为他人创作的契机。',progress:`${Math.min(d.comments14,1)} / 1`,dice:RULES14.dailyDice[3],xp:RULES14.dailyXp[3],index:3,value:d.comments14,need:1},
  {title:'新世界诞生',condition:'完成 1 次游戏搭建、填写简介并发布到论坛',copy:'散落的灵感终于汇聚成形。为你的游戏赋予名字与故事，让这个尚未存在的世界第一次被看见。',progress:`${Math.min(d.publishes14,1)} / 1`,dice:RULES14.dailyDice[4],xp:RULES14.dailyXp[4],index:4,value:d.publishes14,need:1}
],pending=state.mapTasks14.filter(t=>t.status==='pending');
const dailyRows=dailyItems.map(item=>{
  if(item.type==='sign'){
    return `<div class="task-row task-row14"><div class="task-main14"><strong class="task-title14">${item.title}：${item.condition}</strong><small class="task-copy14">${item.copy}</small></div><span class="task-progress14">${d.signed?'1 / 1':'0 / 1'}</span><span class="task-rewards14">骰子 +${item.dice}<small>经验 +${item.xp}</small></span><button type="button" class="secondary" data-action="sign" ${d.signed?'disabled':''}>${d.signed?'今日已打卡':'今日打卡'}</button></div>`
  }
  const done=d.v2claimed.includes(item.index),complete=item.value>=item.need;
  return `<div class="task-row task-row14"><div class="task-main14"><strong class="task-title14">${item.title}：${item.condition}</strong><small class="task-copy14">${item.copy}</small></div><span class="task-progress14">${item.progress}</span><span class="task-rewards14">骰子 +${item.dice}<small>经验 +${item.xp}</small></span><button type="button" class="secondary" data-daily14="${item.index}" ${done||!complete?'disabled':''}>${done?'已领取':complete?'领取':'未完成'}</button></div>`
}).join('');
show('tasks','每日补给与棋盘任务','完成每日任务获得骰子和经验，完成棋盘任务获得金色宝箱',`<h3 class="section-title14">每日任务</h3>${dailyRows}<h3 class="section-title14">棋盘任务 ${pending.length?'· 待完成 '+pending.length:''}</h3>${pending.length?pending.map(t=>`<div class="task-row"><strong>${esc(taskTitle14(t))}</strong><span>完成获得金色宝箱</span><button class="secondary" data-map14="${t.id}">查看任务</button>${t.kind==='build'?`<button class="secondary" data-build14="${t.id}">前往搭建</button>`:''}</div>`).join(''):'<p class="community-note">停在任务格后，会随机获得知识问答或指定条件搭建任务。</p>'}${state.pendingEvent14?'<div class="actions"><button class="secondary" data-action="event14-resume">继续未完成的事件</button></div>':''}<p class="community-note">经验按每 ${RULES14.xpPerLevel} 点升 1 级；作品收到他人点赞 +${RULES14.likeXp}、评论 +${RULES14.commentXp}，合计每日上限 ${RULES14.receivedXpCap}。自赞、自评和重复点赞不加经验。每日互动上限按北京时间计算。</p>`)};
function achievements14(){show('achievements14','成就','完成里程碑目标，领取骰子、自定义卡与称号',`<h3 class="section-title14">成就列表</h3>${ACHIEVEMENTS14.map(a=>`<div class="task-row"><strong>${a.name}<small>${a.description}</small></strong><span class="task-rewards14">${a.custom?'自定义卡 +'+a.custom+' · ':''}骰子 +${a.dice}<small>称号：${a.title}</small></span><button class="secondary" data-achievement14="${a.id}" ${achievementClaimed14(a.id)||!a.test()?'disabled':''}>${achievementClaimed14(a.id)?'已领取':a.test()?'领取成就':'未达成'}</button></div>`).join('')}<p class="community-note">成就奖励会解锁称号，部分成就还会发放自定义卡；解锁后可在头像页佩戴称号。称号也可能来自部分事件奖励。</p>`,true)}
const profileAvatarPresets14 = [
  ['ship', '飞船'],
  ['dice', '骰子'],
  ['book', '图鉴'],
  ['potato', '旋转土豆']
];

function hasPotatoAvatar14() {
  return !!(state.eventFlags14?.mails?.includes(POTATO_AVATAR_MAIL_ID14) ||
    state.officialMails14?.some(mail => mail.id === POTATO_AVATAR_MAIL_ID14));
}

function selectedAvatar14() {
  const avatar = state.player14.avatar || 'ship';
  return avatar === 'potato' && !hasPotatoAvatar14() ? 'ship' : avatar;
}

function potatoAvatarMarkup14() {
  const motion = state.prefs.reduced ? '-still' : '';
  return `<picture class="potato-avatar">
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/potato-avatar-still.webp">
    <img src="assets/potato-avatar${motion}.webp" alt="" width="128" height="128" decoding="async">
  </picture>`;
}

function uploadedAvatar14(value) {
  return typeof value === 'string' && value.length <= 150_000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

function profileAvatarMarkup14(avatar) {
  if (avatar === 'potato') return potatoAvatarMarkup14();
  if (uploadedAvatar14(avatar)) return '<img src="' + avatar + '" alt="">';
  return icon(profileAvatarPresets14.some(([id]) => id === avatar) ? avatar : 'ship');
}

function renderHeaderAvatar14() {
  const badge = $('.profile .avatar');
  const avatar = selectedAvatar14();
  const renderKey = avatar === 'potato' ? avatar + ':' + Boolean(state.prefs.reduced) : avatar;
  if (!badge || badge.dataset.avatarRender === renderKey) return;
  badge.classList.toggle('avatar-has-image', avatar === 'potato' || uploadedAvatar14(avatar));
  badge.innerHTML = profileAvatarMarkup14(avatar);
  badge.dataset.avatarRender = renderKey;
}

function profileIdentity14() {
  const avatar = selectedAvatar14();
  const presets = profileAvatarPresets14
    .filter(([id]) => id !== 'potato' || hasPotatoAvatar14())
    .map(([id, title]) =>
      `<button type="button" class="profile-avatar-option" data-action="profile-avatar-${id}" aria-label="选择${title}头像" aria-pressed="${id === avatar}">${profileAvatarMarkup14(id)}</button>`
    ).join('');
  return `<section class="profile-identity" aria-label="头像和 UID">
    <span class="profile-avatar-preview" aria-hidden="true">${profileAvatarMarkup14(avatar)}</span>
    <div class="profile-identity-controls">
      <div class="profile-uid">
        <label for="profile-uid-value">UID</label>
        <input id="profile-uid-value" readonly inputmode="none" value="${esc(state.player14.id)}">
        <button type="button" data-action="profile-copy-uid">复制</button>
      </div>
      <div class="profile-avatar-options" role="group" aria-label="可选头像">
        ${presets}
        <button type="button" class="profile-upload-button" data-action="profile-upload-avatar">上传头像</button>
        <input type="file" id="profile-avatar-file" accept="image/*" hidden>
      </div>
    </div>
  </section>`;
}

function setProfileAvatar14(avatar) {
  if (avatar === 'potato' && !hasPotatoAvatar14()) return;
  state.player14.avatar = avatar;
  save();
  renderHeaderAvatar14();
  if (modalName === 'profile') profile14();
  toast('头像已更新');
}

async function copyProfileUid14() {
  const field = $('#profile-uid-value');
  if (!field) return;
  if (globalThis.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(field.value);
      toast('UID 已复制');
      return;
    } catch {}
  }
  field.focus();
  field.select();
  field.setSelectionRange(0, field.value.length);
  let copied = false;
  try { copied = document.execCommand('copy'); } catch {}
  if (copied) {
    field.blur();
    $('.profile-uid button')?.focus();
  }
  toast(copied ? 'UID 已复制' : 'UID 已选中，请长按复制');
}

function resizeProfileAvatar14(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 12 * 1024 * 1024) return reject(Error('请选择不超过 12 MB 的图片'));
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(Error('无法读取图片，请试试 JPG 或 PNG'));
    };
    image.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 192;
        const context = canvas.getContext('2d');
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        context.fillStyle = '#222847';
        context.fillRect(0, 0, 192, 192);
        context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
        const data = canvas.toDataURL('image/jpeg', .86);
        if (!uploadedAvatar14(data)) throw Error('无法生成头像，请换一张图片');
        resolve(data);
      } catch (error) { reject(error); }
    };
    image.src = url;
  });
}

actions['profile-copy-uid'] = copyProfileUid14;
actions['profile-upload-avatar'] = () => $('#profile-avatar-file')?.click();
for (const [id] of profileAvatarPresets14) {
  actions['profile-avatar-' + id] = () => setProfileAvatar14(id);
}

document.addEventListener('change', async event => {
  const input = event.target;
  if (input.id !== 'profile-avatar-file' || !input.files[0]) return;
  const file = input.files[0];
  input.value = '';
  const buttons = [...input.parentElement.querySelectorAll('button')];
  buttons.forEach(button => button.disabled = true);
  try {
    const avatar = await resizeProfileAvatar14(file);
    if (input.isConnected) setProfileAvatar14(avatar);
  } catch (error) {
    if (input.isConnected) toast(error.message || '无法设置这张图片');
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
});

function profile14(){void refreshForumXp14();const lv=level14();show('profile',esc(state.player14.name),'', `${profileIdentity14()}<div class="profile-level14"><strong>Lv.${lv.level}</strong><div><p>累计经验 <span data-profile-xp14>${lv.xp}</span></p><div class="progress"><i style="width:${lv.current}%"></i></div><small>再获得 <span data-profile-xp-next14>${lv.next-lv.current}</span> 经验升至下一等级</small></div></div><h3 class="section-title14">佩戴称号</h3><div class="title-options14" role="group" aria-label="选择佩戴称号">${titleChoices14()}</div><p id="equippedTitle14" class="equipped-title14" role="status" aria-live="polite">当前佩戴：${esc(state.player14.title||DEFAULT_PLAYER_TITLE14)}</p><p class="community-note">称号来自成就奖励与部分事件奖励。今日作品互动经验 <span data-profile-forum-xp14>${forumXp14.today}</span>/${RULES14.receivedXpCap}（北京时间）。</p><div class="reward-row"><div class="reward-item">${icon('book')}<strong>${Object.keys(state.owned).length} 种卡牌</strong></div><div class="reward-item">${icon('cards')}<strong>${state.ideas.length} 个已保存 · ${state.forum.filter(ownPost14).length} 个已发布</strong></div></div><div class="actions profile-actions14"><button class="secondary" data-action="tasks">任务</button><button class="secondary" data-action="achievements">成就</button><button class="secondary" data-action="works">我的作品</button></div>`,true)}
function titleChoices14(){const titles=[{value:'',label:DEFAULT_PLAYER_TITLE14},...state.titles14.map(t=>({value:t,label:t}))];return titles.map(({value,label})=>{const active=(state.player14.title||'')===value;return `<button class="secondary ${active?'selected':''}" data-title14="${esc(value)}" aria-pressed="${active}"><span>${esc(label)}</span><small class="equipped-badge14" ${active?'':'hidden'}>已佩戴</small></button>`}).join('')}
function equipTitle14(value){const title=value===DEFAULT_PLAYER_TITLE14?'':String(value??'');if(title&&!state.titles14.includes(title)){toast('请先完成成就，解锁该称号');return false}state.player14.title=title;save();update();$$('[data-title14]').forEach(button=>{const active=button.dataset.title14===title;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));const badge=button.querySelector('.equipped-badge14');if(badge)badge.hidden=!active});const status=$('#equippedTitle14');if(status)status.textContent='当前佩戴：'+(title||DEFAULT_PLAYER_TITLE14);toast('已佩戴「'+(title||DEFAULT_PLAYER_TITLE14)+'」');return true}
// 由最终加载的 multi-fusion.js 在搭建成功后调用，确保多卡牌搭建也能结算。
function completeBuildTasks14(idea){
  if(!idea||!Array.isArray(idea.cards)||!Array.isArray(state.mapTasks14))return [];
  track14('creation',{cards:idea.cards});
  const chosen=new Set(idea.cards.map(Number));
  const rewards=[];
  for(const t of state.mapTasks14){
    if(t.status==='pending'&&t.kind==='build'&&chosen.has(Number(t.target))){
      const reward=completeMapTask14(t);
      if(reward)rewards.push(reward);
    }
  }
  if(rewards.length){
    const notification=`✓ 搭建挑战完成！获得 ${rewards.length} 个金色宝箱奖励：${rewards.map(c=>esc(c.name)).join('、')}。卡牌已加入仓库，任务已标记为完成。`;
    $('.result-layout')?.insertAdjacentHTML('beforebegin',`<p class="challenge-success14" role="status">${notification}</p>`);
    toast('搭建挑战完成 · 金色宝箱奖励已到账');
  }
  return rewards;
}
function safeText14(value,max){return String(value??'').trim().slice(0,max)}
let forumPublicPosts14 = [];
let forumListRequest14;
let forumReturnScroll14 = 0;

function forumApi14(resource = '', payload) {
  return browserForum(resource, payload);
}

function refreshForumXp14() {
  forumXpRequest14 ??= forumApi14('/xp').then(data => {
    if (!Number.isSafeInteger(data.total) || !Number.isSafeInteger(data.today)) return;
    const previous = forumXp14;
    forumXp14 = data;
    if (previous.total === data.total && previous.today === data.today) return;
    update();
    if (modalName !== 'profile') return;
    const lv = level14();
    const panel = $('.profile-level14');
    if (panel) {
      panel.querySelector('strong').textContent = 'Lv.' + lv.level;
      panel.querySelector('.progress i').style.width = lv.current + '%';
      panel.querySelector('[data-profile-xp14]').textContent = lv.xp;
      panel.querySelector('[data-profile-xp-next14]').textContent = lv.next - lv.current;
    }
    const daily = $('[data-profile-forum-xp14]');
    if (daily) daily.textContent = data.today;
  }).catch(() => {}).finally(() => { forumXpRequest14=undefined; });
  return forumXpRequest14;
}

function refreshVisibleForumXp14() {
  if (!document.hidden) void refreshForumXp14();
}
document.addEventListener('visibilitychange', refreshVisibleForumXp14);
setInterval(refreshVisibleForumXp14, 20000);

function forumPosts14() {
  return forumPublicPosts14.map(post => ({
    ...post,
    id:ownPost14(post) ? post.localId : post.id,
    publicId:post.id,
    comments:post.comments || []
  }));
}

function findForumPost14(id) {
  return forumPosts14().find(post => post.id === id);
}

function updatePublicPost14(id, snapshot) {
  const post = forumPublicPosts14.find(row => row.id === id);
  if (post) Object.assign(post, snapshot);
}

function refreshPublicForum14() {
  forumListRequest14 ??= forumApi14().then(({posts}) => {
    forumPublicPosts14 = posts;
    return true;
  }).catch(() => false).finally(() => { forumListRequest14=undefined; });
  return forumListRequest14;
}

function openForum14() {
  const scroll = forumReturnScroll14;
  forumReturnScroll14 = 0;
  show('forum-loading','游戏创作论坛','浏览器试玩 · 作品与互动仅保存在当前浏览器',
    '<p class="subtitle" role="status">正在读取论坛作品…</p>');
  const dialog = $('.dialog');
  void refreshPublicForum14().then(ok => {
    if (modalName !== 'forum-loading' || !dialog.isConnected) return;
    if (!ok) {
      show('forum-loading','游戏创作论坛','','<p class="subtitle" role="status">暂时无法读取论坛作品。</p><button class="secondary" data-action="forum">重试</button>');
      return;
    }
    forum();
    const feed = $('.forum-feed');
    if (feed) feed.scrollTop = scroll;
  });
}

function forumIdentity14(post) {
  const own = ownPost14(post);
  return {
    nickname:own ? state.player14.name : post.author || '未知作者',
    avatar:own ? selectedAvatar14() : post.authorAvatar,
    account:own ? state.player14.id : post.authorId,
    title:own ? state.player14.title : post.authorTitle
  };
}

function forumAvatarMarkup14(identity) {
  return profileAvatarMarkup14(identity.avatar);
}

function forumAuthor14(post, inFeed = false) {
  const identity = forumIdentity14(post);
  const avatar = `<span class="forum-avatar${identity.title?' has-forum-title':''}" aria-hidden="true">${forumAvatarMarkup14(identity)}</span>`;
  const title = identity.title ? `<span class="forum-author-title">${esc(identity.title)}</span>` : '';
  const label = `<span>${esc(identity.nickname)}</span>${title}`;
  const player = /^ST\d{8}$/.test(identity.account || '');
  const entry = player
    ? `<button type="button" class="forum-post-avatar" data-forum-player="${esc(post.id)}" aria-label="查看${esc(identity.nickname)}的玩家资料">${avatar}</button>`
    : `<span class="forum-post-avatar">${avatar}</span>`;
  return inFeed ? `<div class="forum-post-byline">${entry}<div class="forum-author">${label}</div></div>`
    : `<div class="forum-author">${avatar}${label}</div>`;
}

function showForumPlayer14(post) {
  const identity = forumIdentity14(post);
  if (!identity.account) return;
  forumReturnScroll14 = $('.forum-feed')?.scrollTop || 0;
  const back = '<div class="actions"><button class="secondary" data-action="forum">返回论坛</button></div>';
  const hero = player => `<div class="forum-player-identity">
    <span class="forum-avatar${player.title?' has-forum-title':''}" aria-hidden="true">${forumAvatarMarkup14(player)}</span>
    <div><strong>${esc(player.nickname)}</strong>
    <span class="forum-author-title">${esc(player.title || DEFAULT_PLAYER_TITLE14)}</span></div>
  </div>`;
  show('forum-player','玩家资料','',`<div class="forum-player-panel">${hero(identity)}<p class="subtitle" role="status">正在读取玩家资料…</p></div>${back}`,true);
  const panel = $('.forum-player-panel');
  void forumApi14('/player?id='+encodeURIComponent(identity.account)).then(profile => {
    if (!panel.isConnected) return;
    const player = ownPost14(post) ? {...profile, avatar:identity.avatar, title:identity.title} : profile;
    const owned = new Set(profile.achievements);
    const achievementCount = ACHIEVEMENTS_V2.filter(achievement => owned.has(achievement.id)).length;
    panel.innerHTML = hero(player) + `<dl class="forum-player-stats">
      <div><dt>发表作品</dt><dd>${profile.works}</dd></div>
      <div><dt>累计获赞</dt><dd>${profile.likes}</dd></div>
      <div><dt>收到评论</dt><dd>${profile.comments}</dd></div>
      </dl><h3 class="section-title14">已解锁成就 <small>${achievementCount} 项</small></h3>`;
  }).catch(() => {
    if (panel.isConnected) panel.innerHTML = hero(identity) + '<p class="subtitle" role="status">暂时无法获取玩家资料，请返回论坛后重试。</p>';
  });
}

let forumThreadReturn14 = null;
const forumThreadRequests14 = new Map();
const commentButtonSelector14 = 'button[data-comments14],button[data-forum-work-comments]';

function requestForumThread14(work) {
  const previous = forumThreadRequests14.get(work);
  if (previous && performance.now() < previous.expires) return previous.promise;
  forumThreadRequests14.delete(work);
  if (forumThreadRequests14.size >= 8) forumThreadRequests14.delete(forumThreadRequests14.keys().next().value);

  const entry = {expires:performance.now() + 15000};
  entry.promise = forumApi14('/thread?work='+encodeURIComponent(work)).then(data => {
    entry.expires = performance.now() + 5000;
    return data;
  }, error => {
    if (forumThreadRequests14.get(work) === entry) forumThreadRequests14.delete(work);
    throw error;
  });
  forumThreadRequests14.set(work,entry);
  return entry.promise;
}

function warmForumThread14(button) {
  const id = button.dataset.comments14 ?? button.dataset.forumWorkComments;
  const work = findForumPost14(id)?.publicId;
  if (work) void requestForumThread14(work).catch(() => {});
}

let commentWarmup14;
document.addEventListener('pointerover', event => {
  const button = event.target.closest?.(commentButtonSelector14);
  if (event.pointerType !== 'mouse' || !button || button.contains(event.relatedTarget)) return;
  clearTimeout(commentWarmup14);
  commentWarmup14 = setTimeout(() => {
    if (button.isConnected) warmForumThread14(button);
  },140);
}, {passive:true});
document.addEventListener('pointerout', event => {
  const button = event.target.closest?.(commentButtonSelector14);
  if (button && !button.contains(event.relatedTarget)) clearTimeout(commentWarmup14);
}, {passive:true});
document.addEventListener('pointerdown', event => {
  const button = event.target.closest?.(commentButtonSelector14);
  if (button) warmForumThread14(button);
}, {passive:true});

function returnFromForumThread14() {
  const back = forumThreadReturn14;
  forumThreadReturn14 = null;
  if (back) back();
  else openForum14();
}

function forumThreadBackButton14() {
  return forumThreadReturn14
    ? '<button class="secondary" data-action="forum-thread-back">返回作品详情</button>'
    : '<button class="secondary" data-action="forum">返回论坛</button>';
}

async function openForumThread14(id, back = null) {
  const post = findForumPost14(id);
  if (!post) return;
  forumThreadReturn14 = back;
  if (!post.publicId) return comments(id);
  show('forum-thread-loading',esc(post.name),'', '<p class="subtitle" role="status">正在读取作品讨论…</p>'+forumThreadBackButton14(),true);
  const dialog = $('.dialog');
  try {
    const data = await requestForumThread14(post.publicId);
    updatePublicPost14(post.publicId,data);
    if (dialog.isConnected && modalName === 'forum-thread-loading') comments(id);
  } catch (error) {
    if (dialog.isConnected && modalName === 'forum-thread-loading') {
      show('forum-thread-loading',esc(post.name),'',`<p class="subtitle" role="status">${esc(error.message)}</p>${forumThreadBackButton14()}`,true);
    }
  }
}

async function likePublicForumWork14(post, button) {
  button.disabled = true;
  try {
    const data = await forumApi14('/like',{work:post.publicId,liked:!post.liked});
    forumThreadRequests14.delete(post.publicId);
    updatePublicPost14(post.publicId,data);
    const day=daily14();
    if (data.liked&&!ownPost14(post)&&!day.likedPosts14.includes(post.id)) {
      day.likedPosts14.push(post.id);
      day.likes14++;
    }
    track14('like',{work:post.id});
    update();
    patchForumLike14(button,findForumPost14(post.id)||{...post,...data});
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled=false;
  }
}

async function commentOnPublicForumWork14(post, button, text) {
  button.disabled = true;
  const work = post.publicId;
  const replyTo = reply14?.post===post.id ? reply14.author : '';
  const replyId = reply14?.post===post.id ? reply14.id : undefined;
  if (pendingForumComment14?.work!==work || pendingForumComment14.text!==text || pendingForumComment14.replyId!==replyId) {
    pendingForumComment14 = {work,text,replyTo,replyId,requestId:globalThis.crypto.randomUUID()};
  }
  const submission = pendingForumComment14;
  try {
    const data = await forumApi14('/comment',submission);
    forumThreadRequests14.delete(work);
    if (pendingForumComment14===submission) pendingForumComment14=null;
    updatePublicPost14(post.publicId,data);
    if(!ownPost14(post))daily14().comments14++;
    track14('comment',{work:post.id});
    update();
    if(modalName==='comments'&&button.isConnected){reply14=null;comments(post.id)}
    toast('评论已发布');
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled=false;
  }
}
function forumPublishedAt14(p){return Number.isFinite(Number(p.at))?Number(p.at):0}
function forumLikedAt14(p){if(Number.isFinite(Number(p.likedAt14))&&Number(p.likedAt14)>0)return Number(p.likedAt14);const events=Array.isArray(state.analytics14)?state.analytics14:[];for(let i=events.length-1;i>=0;i--){const e=events[i];if(e.event==='like'&&e.work===p.id&&Number.isFinite(e.at))return e.at}return 0}
function toggleForumSort14(force){const menu=document.getElementById('forum-sort-menu'),btn=document.querySelector('.forum-sort-trigger');if(!menu||!btn)return;const open=typeof force==='boolean'?force:menu.hidden;menu.hidden=!open;btn.setAttribute('aria-expanded',String(open))}
forum=function(){let posts=forumPosts14().filter(p=>p.status14!=='hidden'&&(!forumQuery||(p.name+' '+p.intro+' '+(p.customContent||'')+' '+p.cards.map(id=>CARDS[id]?.name||'').join(' ')).includes(forumQuery)));if(forumSort==='published'){posts=posts.filter(p=>ownPost14(p));posts.sort((a,b)=>forumPublishedAt14(b)-forumPublishedAt14(a)||String(a.id).localeCompare(String(b.id)))}else if(forumSort==='liked'){posts=posts.filter(p=>p.liked);posts.sort((a,b)=>forumLikedAt14(b)-forumLikedAt14(a)||String(a.id).localeCompare(String(b.id)))}else if(forumSort==='hot'){posts.sort((a,b)=>(Number(b.likes)||0)-(Number(a.likes)||0)||forumPublishedAt14(b)-forumPublishedAt14(a))}else{posts.sort((a,b)=>forumPublishedAt14(b)-forumPublishedAt14(a))};show('forum','游戏创作论坛','浏览器试玩 · 作品与互动仅保存在当前浏览器',`<div class="forum-search"><input id="forumSearch" aria-label="搜索作品或卡牌标签" placeholder="搜索作品名称、卡牌或自定义内容" value="${esc(forumQuery)}"><button class="secondary" data-action="forum-search">搜索</button><div class="forum-sort-wrap"><button class="secondary forum-sort-trigger" data-action="forum-sort" aria-haspopup="true" aria-expanded="false" aria-controls="forum-sort-menu">${forumSort==='hot'?'按热度':forumSort==='liked'?'已点赞':forumSort==='published'?'已发布':'按最新'} <svg class="forum-sort-chevron" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button><div id="forum-sort-menu" class="forum-sort-menu" role="group" aria-label="论坛排序方式" hidden>${[['latest','按最新'],['hot','按热度'],['liked','已点赞'],['published','已发布']].map(([k,label])=>`<button class="forum-sort-option ${forumSort===k?'selected':''}" data-forum-sort-value="${k}" aria-pressed="${forumSort===k}">${label}</button>`).join('')}</div></div><button class="primary" data-action="fusion">游戏搭建</button></div><div class="forum-feed">${posts.map(p=>`<article class="post">${forumAuthor14(p,true)}<h3>${esc(p.name)}</h3><p>${esc(p.intro)}</p>${p.thoughts?`<details class="author-thoughts14"><summary>作者想法</summary><p>${esc(p.thoughts)}</p></details>`:''}${p.customContent?`<div class="post-custom"><strong>自定义灵感</strong><p>${esc(p.customContent)}</p></div>`:''}<div class="post-tags">${p.cards.map(id=>esc(CARDS[id]?.name||'自定义')).join(' / ')}</div><div class="post-controls"><button class="secondary" data-like14="${p.id}">${p.liked?'已赞':'点赞'} ${p.likes}</button><button class="secondary" data-comments14="${p.id}">评论 ${p.commentCount??p.comments.length}</button><button class="text-button" data-report14="${p.id}">举报</button></div></article>`).join('')||`<p class="empty-message">${forumSort==='liked'?'还没有已点赞的作品，可以先在论坛为喜欢的创意点赞。':forumSort==='published'?'还没有已发布的作品，可以先通过游戏搭建发布创意。':'未找到作品，尝试其他关键词。'}</p>`}</div><button class="text-button" data-action="community14">社区规范与反馈</button>`)};
let reply14=null;
comments=function(id){
  const post=findForumPost14(id);
  if(!post)return;
  const workId=esc(post.id);
  const rows=post.comments.map((comment,index)=>`<div class="comment">
    <div class="comment-head14">
      <small>${esc(comment.author)}${comment.replyTo?' 回复 '+esc(comment.replyTo):''}</small>
      <div class="comment-actions14" role="group" aria-label="评论操作">
        <button type="button" class="text-button" data-reply14="${workId}" data-comment14-index="${index}">回复</button>
      </div>
    </div>
    <p>${esc(comment.text)}</p>
  </div>`).join('');
  const label=reply14?.post===id?'回复 '+esc(reply14.author):'评论或回复';
  show('comments',esc(post.name),'作品讨论 · 尊重原创，具体交流',
    `${forumAuthor14(post)}<p class="subtitle">${esc(post.thoughts||'作者还没有补充创作想法。')}</p>
    <div class="comments-list14">${rows||'<p class="subtitle">还没有评论，写下第一条想法。</p>'}</div>
    <label class="form-label" for="commentText">${label}</label>
    <textarea id="commentText" class="custom-input" maxlength="300" placeholder="写下具体的建议或创作想法"></textarea>
    <div class="actions"><button type="button" class="primary" data-send14="${workId}">发布评论</button>${forumThreadBackButton14()}</div>`,true);
};
let publishingForumWork14 = false;
async function publish14() {
  if (publishingForumWork14) return;
  daily14();
  syncIdea();
  if (!currentIdea?.intro?.trim()) return toast('请先编写游戏简介');
  const id = 'work'+currentIdea.id;
  const record = {id,name:safeText14(currentIdea.name,40),intro:safeText14(currentIdea.intro,600),
    thoughts:safeText14(currentIdea.authorThoughts,600),cards:[...currentIdea.cards],
    customContent:safeText14(ideaCustomContent(currentIdea),120)};
  const dialog = $('.dialog');
  publishingForumWork14 = true;
  try {
    const {post} = await forumApi14('/publish',record);
    const existing = state.forum.find(p=>p.id===id);
    state.forum = state.forum.filter(p=>p.id!==id);
    state.forum.unshift({...record,author:post.author,authorId:post.authorId,at:post.at,
      likes:post.likes,liked:post.liked,likedAt14:post.likedAt14,comments:existing?.comments || []});
    daily14().publishes14++;
    track14('publish',{work:id});
    if (dialog.isConnected) openForum14();
    toast('作品已发布，可在成就页领取首发奖励');
  } catch (error) {
    toast(error.message);
  } finally {
    publishingForumWork14 = false;
  }
}

let reportContext14;
function report14(id, commentId) {
  const post = findForumPost14(id);
  if (!post?.publicId) return;
  const comment = commentId ? post.comments.find(row=>row.id===commentId) : null;
  if (commentId && !comment) return;
  reportContext14 = {type:comment ? 'comment' : 'work',workId:post.publicId,targetId:commentId || post.publicId,localId:id};
  const reasons = comment ? ['不当内容或骚扰','垃圾广告或刷屏','侵犯他人权益','其他问题']
    : ['涉嫌抄袭或侵犯原创','不当内容或骚扰','刷赞或刷分享','其他问题'];
  show('report14',comment?'举报评论':'举报作品',comment ? esc(comment.author) : esc(post.name),
    `${comment ? '<p class="subtitle">'+esc(comment.text)+'</p>' : ''}
    <label class="form-label" for="reportReason14">举报原因</label>
    <select id="reportReason14" class="idea-input">${reasons.map(reason=>'<option>'+reason+'</option>').join('')}</select>
    <label class="form-label" for="reportNote14">补充说明</label>
    <textarea id="reportNote14" class="custom-input" maxlength="300" placeholder="请描述具体问题"></textarea>
    <button class="primary" data-submit-report14>提交举报</button>`,true);
}

async function submitReport14(button) {
  if (!reportContext14) return;
  const {localId,...target} = reportContext14;
  const reason = $('#reportReason14').value;
  const note = safeText14($('#reportNote14').value,300);
  button.disabled = true;
  try {
    const report = await forumApi14('/report',{...target,reason,note});
    if (modalName==='report14' && button.isConnected) {
      if (target.type==='comment') void openForumThread14(localId);
      else openForum14();
    }
    toast(report.duplicate ? '已有一条对此内容的待处理举报' : '举报已提交');
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled = false;
  }
}
function community14(){show('community14','社区规范与反馈','原创、尊重与公平参与',`<p class="subtitle">发布原创游戏设想，说明卡牌组合与玩法；尊重他人作品，不抄袭、不骚扰，不刷赞或刷分享。</p><p class="subtitle">作品评选综合站内互动与人工评审，关注创意新颖性、组合合理性、表达完整度和原创性。</p><button class="primary" data-action="forum">返回论坛</button>`,true)}
share=function(kind){daily14();if(kind==='card'){if(!state.nativeOwned[lastCard])return toast('通过分享获得的卡牌不可再次分享');if(state.daily.shares>=PLAN.shareDailyLimit)return toast('今日卡牌分享次数已达上限');state.daily.shares++}if(kind==='idea')syncIdea();originalShare(kind);const input=$('#shareLink'),data=JSON.parse(decodeURIComponent(escape(atob(input.dataset.payload))));data.sender14=state.player14.id;const payload=btoa(unescape(encodeURIComponent(JSON.stringify(data)))),url=new URL(location.href);url.hash='share='+payload;input.value=url.href;input.dataset.payload=payload;$('.dialog-head p').textContent=kind==='card'?`今日分享 ${state.daily.shares}/${PLAN.shareDailyLimit} 次 · 分享所得副本不可转赠`:'分享游戏创意 · 自定义简介随作品保存';const notes=$$('.share-layout>div:last-child>.subtitle');if(notes.length)notes.at(-1).textContent='复制链接后可在同一网站访问；预览自己的卡牌分享不会增加库存。';if(kind==='idea'&&ideaCustomContent(currentIdea))$('.share-layout').insertAdjacentHTML('beforeend',`<section class="custom-result"><h3>自定义灵感</h3><p>${esc(ideaCustomContent(currentIdea))}</p></section>`);track14('share',{kind});update()};
const receiveBefore14=receive;
receive=function(payload){try{const data=JSON.parse(decodeURIComponent(escape(atob(payload))));if(!Number.isFinite(data.at)||data.at>Date.now()+300000||Date.now()-data.at>7*86400000)throw Error('expired');if(data.kind==='card'&&(!Number.isInteger(data.id)||!CARDS[data.id]))throw Error('invalid');receiveBefore14(payload);if(data.kind==='card'&&data.sender14===state.player14.id){const b=$('[data-action="receive-card"]');if(b){b.disabled=true;b.textContent='自己的分享仅供预览'}$('.dialog-head p').textContent='这是你生成的分享；请由其他玩家领取'}}catch{show('expired','分享链接无效或已过期','请向分享者索取新的链接','<button class="primary" data-action="close">返回游戏</button>',true)}};
function receiveCard14(){const payload=$('#receivePayload')?.value;if(!payload)return;let d;try{d=JSON.parse(decodeURIComponent(escape(atob(payload))))}catch{return}if(d.kind!=='card'||!CARDS[d.id]||d.sender14===state.player14.id||state.received.includes(payload)||Date.now()-d.at>7*86400000)return;state.received.push(payload);state.owned[d.id]=(state.owned[d.id]||0)+1;track14('receive-card',{card:d.id});receive(payload);update();toast('卡牌已加入仓库；此分享副本不可再次分享')}
function rules14(){const p=chestProbabilities14('normal'),g=chestProbabilities14('gold'),pct=x=>(x*100).toFixed(4).replace(/0+$/,'').replace(/\.$/,'');show('rules','玩法规则','Show Your Game · 游戏造物局',`<div class="rules-copy14"><p>单抽消耗 1 个骰子，十连逐次消耗 10 个骰子；每次 1–6 点等概率，移动后按实际落点结算。</p><p>40 格：22 个普通宝箱、6 个金色宝箱、6 个事件点、5 个任务点、1 个起点炫彩宝箱。事件立即开金色宝箱，并从 8 个事件中等概率触发 1 个；阅读结局后再进入额外补给抽奖。部分事件还会解锁称号或收到邮件。任务完成后开金色宝箱；停靠起点炫彩宝箱，必得稀有卡。</p><p>连续 30 次开箱未出稀有后，第 31 次起逐步提高概率；第 50 次必得稀有。抽到稀有即清零，未完成任务不会增加计数，分享与成就奖励不影响开箱计数。</p><p>n 为本次连续开箱序号，a = 0.05（n≤30），或 0.05 + 0.95 × ((n−30)/20)³（31≤n≤50）。</p><table class="prob-table14"><thead><tr><th>宝箱</th><th>普通</th><th>高级</th><th>稀有</th></tr></thead><tbody><tr><td>普通</td><td>0.95(1−a³)</td><td>0.05(1−a³)</td><td>a³</td></tr><tr><td>金色</td><td>0.2985(1−a³)</td><td>0.6965(1−a³)</td><td>0.005+0.995a³</td></tr><tr><td>炫彩</td><td>0</td><td>0</td><td>100%</td></tr></tbody></table><p>当前连续未出稀有 ${state.pityMisses14} 次，下一箱为第 ${p.n} 次。此时普通宝箱稀有概率 ${pct(p.rare)}%，金色宝箱 ${pct(g.rare)}%。</p><p>六类标签：世界观、美术风格、核心玩法、特色机制、互动方式、自定义。五类基础标签各选一张，点数总和≤${PLAN.budget}；自定义卡可选、属于稀有，通过部分成就和图鉴任务获得。搭建不消耗原卡。</p><p>签到与每日任务获取骰子、经验；等级从 1 级起按经验提升。作品收到他人点赞和评论可加经验，每日封顶；成就可解锁并佩戴称号。卡牌分享每日最多 ${PLAN.shareDailyLimit} 次，收到的分享副本不可再次分享。</p><p>游戏简介、作者想法和自定义内容随作品保存或发布，论坛支持搜索标签、点赞、评论与回复。</p><p class="community-note">经验每级 ${RULES14.xpPerLevel}，收到他人点赞 +${RULES14.likeXp}、评论 +${RULES14.commentXp}、每日上限 ${RULES14.receivedXpCap}（北京时间）。</p></div><button class="primary" data-action="close">开始探索</button>`)}
const baseClose14=close;
close=function(){if(restoreExplorationDialog14())return;if(forumThreadReturn14&&['comments','forum-thread-loading'].includes(modalName)){returnFromForumThread14();return}if(['event14','event14-story','event14-result'].includes(modalName)){if(state.pendingEvent14?.stage==='done'){actions['event14-finish']();return}return toast(state.pendingEvent14?.stage==='story'?'请先查看结局并完成额外抽奖':'请先选择一个选项')}if(stop14?.kind==='task'&&modalName.startsWith('map-task14')){finishStop14();return}baseClose14()};
Object.assign(actions,{roll:()=>exploration(1),roll10:()=>exploration(10),draw:()=>exploration(1),pull:()=>exploration(1),close,tasks,achievements:achievements14,profile:profile14,forum,synthesize,publish:publish14,rules:rules14,'share-card':()=>share('card'),'share-idea':()=>share('idea'),'receive-card':receiveCard14,achievement:()=>claimAchievement14('collection10'),sign:()=>{const d=daily14();if(d.signed)return;d.signed=true;state.signCount14++;state.dice+=RULES14.signDice;grantXp14(RULES14.signXp,'sign');track14('sign');const signBtn=document.querySelector('.dialog [data-action="sign"]');if(signBtn){signBtn.disabled=true;signBtn.textContent='今日已打卡';if(window.polishPatchDaily)window.polishPatchDaily(signBtn);else tasks()}else tasks();update();toast(`签到成功 · 骰子 +${RULES14.signDice}，经验 +${RULES14.signXp}`)},'event14-resume':eventPage14,'event14-lottery':resolveEventLottery14,'event14-finish':()=>{if(state.pendingEvent14?.stage!=='done')return;state.pendingEvent14=null;save();if(stop14)finishStop14();else{$('#modal-root').innerHTML='';modalName='';update()}},'task14-dismiss':()=>{if(stop14?.kind==='task')finishStop14();else close()},community14});
actions['forum-sort']=()=>toggleForumSort14();
actions['forum-thread-back']=returnFromForumThread14;
document.addEventListener('click',e=>{const option=e.target.closest('[data-forum-sort-value]');if(option){e.preventDefault();e.stopImmediatePropagation();const value=option.dataset.forumSortValue;if(!['latest','hot','liked','published'].includes(value))return;forumSort=value;forum();return}if(!e.target.closest('.forum-sort-wrap'))toggleForumSort14(false)},true);
function patchForumLike14(button,post){
  if(!button?.isConnected)return;
  button.textContent=`${post.liked?'已赞':'点赞'} ${post.likes}`;
  button.setAttribute('aria-pressed',String(!!post.liked));
  const article=button.closest('article');
  if(modalName==='forum'&&forumSort==='liked'&&!post.liked&&article){
    const feed=article.parentElement;
    article.remove();
    if(!feed.querySelector('article'))feed.insertAdjacentHTML('beforeend','<p class="empty-message">还没有已点赞的作品，可以先在论坛为喜欢的创意点赞。</p>');
  }
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(['daily14','achievement14','map14','build14','answer14','event14Choice','title14','forumPlayer','like14','comments14','reply14','send14','report14','reportComment14','submitReport14'].some(k=>d[k]!==undefined)){e.preventDefault();e.stopImmediatePropagation();if(d.daily14!==undefined){const i=+d.daily14,day=daily14(),values=[day.rolls,day.shares,day.likes14,day.comments14,day.publishes14],required=[1,1,1,1,1];if(![0,1,2,3,4].includes(i)||day.v2claimed.includes(i)||values[i]<required[i])return;day.v2claimed.push(i);state.dice+=RULES14.dailyDice[i];grantXp14(RULES14.dailyXp[i],'daily-'+i);b.disabled=true;b.textContent='已领取';if(window.polishPatchDaily)window.polishPatchDaily(b);else tasks();update();toast('骰子与任务经验已到账')}else if(d.achievement14)claimAchievement14(d.achievement14);else if(d.map14)mapTaskPage14(d.map14);else if(d.build14){const t=state.mapTasks14.find(t=>t.id===d.build14);if(!t||t.status!=='pending')return;if(stop14?.kind==='task'){state.pendingBuildTask14=t.id;save();finishStop14();return}if(busy)return;{const type=CARDS[t.target].type;if(type===5){state.slots[5]=t.target}else{state.multiSlots??=Array.from({length:5},(_,i)=>state.slots[i]===null?[]:[state.slots[i]]);state.multiSlots[type]??=[];if(!state.multiSlots[type].includes(t.target))state.multiSlots[type].push(t.target);state.slots[type]=state.multiSlots[type][0]}activeType=type;save();fusion()}}else if(d.answer14!==undefined){const t=state.mapTasks14.find(t=>t.id===d.task14Id);if(!t||t.status!=='pending')return;if(+d.answer14!==QUIZZES14[t.quiz].answer){$('#quizFeedback14').textContent='再想一想，答错不会扣除奖励。';return}completeMapTask14(t);mapTaskPage14(t.id)}else if(d.event14Choice!==undefined)chooseEvent14(+d.event14Choice);else if(d.title14!==undefined){equipTitle14(d.title14)}else if(d.forumPlayer){const post=findForumPost14(d.forumPlayer);if(post)showForumPlayer14(post)}else if(d.like14){const p=findForumPost14(d.like14);if(p)void likePublicForumWork14(p,b)}else if(d.comments14){reply14=null;void openForumThread14(d.comments14)}else if(d.reply14){const p=findForumPost14(d.reply14),c=p?.comments[+d.comment14Index];if(!c)return;reply14={post:p.id,author:c.author,id:c.id};comments(p.id);$('#commentText').focus()}else if(d.send14){const p=findForumPost14(d.send14),text=safeText14($('#commentText')?.value,300);if(!p||!text)return toast('请输入评论内容');void commentOnPublicForumWork14(p,b,text)}else if(d.reportComment14)report14(d.reportWork14,d.reportComment14);else if(d.report14)report14(d.report14);else if(d.submitReport14!==undefined)void submitReport14(b)}else if(d.tile!==undefined){e.stopImmediatePropagation();const type=tileType(+d.tile),copy={start:'停靠必得稀有卡',normal:'开启普通宝箱获得标签卡',reward:'开启金色宝箱获得标签卡',event:'金色宝箱 + 八选一随机事件 + 额外补给抽奖',task:'完成知识问答或指定搭建后获得金色宝箱'};toast(`第 ${+d.tile+1} 格 · ${TILE_LABELS[type]}：${copy[type]||''}`)}},true);
const detailBefore14=detail;
detail=function(id){detailBefore14(id);if(!$('.cost-copy'))return;$('.cost-copy').textContent=`搭建价格 ${CARDS[id].cost} 点 / 总预算 ${PLAN.budget} 点`;};
const boardBefore14=renderBoard;
renderBoard=function(){boardBefore14();$$('.tile').forEach((t,i)=>{const type=tileType(i);t.setAttribute('aria-label',`第 ${i+1} 格 · ${TILE_LABELS[type]}`);t.title=type==='task'?'任务格：知识问答或指定搭建，完成获得金色宝箱':type==='start'?'炫彩宝箱 · 停靠必得稀有卡':TILE_LABELS[type]})};
const showBefore14=show;
show=function(...args){showBefore14(...args);const eyebrow=$('.dialog-head .eyebrow');if(eyebrow)eyebrow.textContent='SHOW YOUR GAME / 游戏造物局'};
const libraryBefore14=library;
library=function(mode=libraryMode){libraryBefore14(mode);if(mode==='dex'){const summary=$('.dialog>.actions>.subtitle');if(summary)summary.textContent=TYPES.map((t,i)=>`${t} ${CARDS.filter(c=>c.type===i&&state.owned[c.id]).length}/${CARDS.filter(c=>c.type===i).length}`).join(' · ');$('.dialog>.actions')?.insertAdjacentHTML('beforeend','<button class="secondary" data-action="achievements">查看图鉴收集成就</button>')}};
GUIDES[2]=['宝箱、事件与任务','普通和金色宝箱按概率开卡；停在星辉格开启炫彩宝箱，必得稀有。事件格会从 8 个事件中等概率触发 1 个，先阅读剧情与结局，再抽取额外补给；任务完成后才发金色宝箱。','gift'];
GUIDES[5]=['创作、成长与交流','发布游戏简介与作者想法，在论坛点赞、评论和回复。每日任务增加经验，作品收到他人互动也可加经验；成就还能解锁自定义卡与称号。','cards'];
function hasPendingTaskRewards(){const d=daily14();const dailyItems=[[d.rolls,1,0],[d.shares,1,1],[d.likes14,1,2],[d.comments14,1,3],[d.publishes14,1,4]];const hasSignReward=!d.signed;const hasDailyReward=dailyItems.some(([value,need,index])=>value>=need&&!d.v2claimed.includes(index));return hasSignReward||hasDailyReward}
function hasPendingAchievementRewards(){return typeof ACHIEVEMENTS14!=='undefined'&&typeof achievementClaimed14==='function'?ACHIEVEMENTS14.some(a=>a.test()&&!achievementClaimed14(a.id)):false}
function updateTaskRewardBadge(){const taskBtn=document.querySelector('header nav button[data-action="tasks"]');if(taskBtn)taskBtn.classList.toggle('has-reward',hasPendingTaskRewards());const achievementBtn=document.querySelector('header nav button[data-action="achievements"]');if(achievementBtn)achievementBtn.classList.toggle('has-reward',hasPendingAchievementRewards())}

document.title='游戏造物局 · Show Your Game';$('#game').setAttribute('aria-label','游戏造物局');$('.legend').innerHTML=`<span class="legend-item">${icon('gift')}普通宝箱</span><span class="legend-item gold-legend14">${icon('gift')}金色宝箱</span><span class="legend-item">${icon('event')}事件格</span><span class="legend-item">${icon('tasks')}任务格</span><span class="legend-item">${rainbowChestBadge()}炫彩宝箱</span><span class="share-status">今日卡牌分享 <b id="shareRemain">3</b> 次剩余</span>`;
actions.mail=()=>show('mail','欢迎来到游戏造物局','Show Your Game · 让灵感成为你的游戏',`<p class="subtitle">投掷骰子收集标签，完成问答与搭建挑战，写下原创游戏设想。每日任务积累经验，成就解锁称号与自定义卡。</p><button class="primary" data-action="rules">查看玩法</button>`,true);
renderBoard();update();track14('visit',{version:RULES14.version});
if(location.hash.startsWith('#share='))receive(location.hash.slice(7));
else if(state.pendingEvent14)eventPage14();
