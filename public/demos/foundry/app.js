'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES=['世界观','美术风格','核心玩法','特色机制'],COLORS=['#83b4ff','#7de8dc','#b19aff','#ffd18c'];
const NAMES=[['赛博朋克','像素风','策略战斗','时间循环'],['奇幻大陆','手绘风','模拟经营','随机事件'],['末日废土','低多边形','动作冒险','多人合作'],['深海文明','水彩风','解谜探索','昼夜变换'],['浮空群岛','剪纸风','节奏挑战','记忆传承']];
const DESC=['穿行于霓虹街区，探索技术与自由的边界。','用清晰的像素轮廓与精致光影，构建有温度的游戏世界。','规划行动次序与角色组合，让每一步选择都具有意义。','带着上一轮的记忆重启旅程，以不同选择改变结局。','在古老遗迹与魔法森林之间，展开一场未知旅程。','用自然笔触记录世界，让每个角色都有独特表情。','从一间小小的工作室开始，逐步建立自己的理想乐园。','不可预知的事件打破日常，让每段旅程都不尽相同。','文明退去后，在废墟之上寻找新的生活方式。','以简洁的几何切面和细腻色彩构建空间层次。','在敏捷的探索与战斗中，发现隐藏路径与故事。','与伙伴分工协作，在配合中创造出人意料的解法。'];
const CARDS=NAMES.flat().map((name,id)=>({id,name,type:id%4,rare:id%4===3||id===0,desc:DESC[id]||'让熟悉的游戏体验在新的语境中生长，发现尚未尝试的可能。',color:COLORS[id%4]}));
const today=()=>new Date().toLocaleDateString('sv-SE');
// 独立本地试玩存档；正常版 index.html 始终使用原始存档。
const SAVE_KEY='stellar-prototype-plan-1.2';
const initial=()=>({assistantGuidePending:true,dice:18,tickets:3,pos:0,owned:Object.fromEntries(CARDS.slice(0,12).map(c=>[c.id,c.id===0?3:1])),favorites:[],ideas:[],slots:[null,null,null,null],prefs:{sound:true,music:false,reduced:false,vibrate:false},daily:{date:today(),signed:false,rolls:0,draws:0,fusions:0,claimed:[]},received:[]});
let state;try{state=JSON.parse(localStorage.getItem(SAVE_KEY))}catch{}if(!state||!state.owned||!state.prefs||!Array.isArray(state.slots))state=initial();if(state.daily?.date!==today())state.daily=initial().daily;delete state.gems;
let busy=false,previewPage=0,filter=-1,query='',sort='recent',libraryMode='warehouse',activeType=0,lastCard=0,guideStep=0,currentIdea=null,modalName='',returnFocus=null,toastTimer,drawTimer,drawn=false;
const save=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch{}window.__queueAccountSave__?.(state)};
const iconBody={
dice:'<path d="M22 32 50 16 78 32V68L50 85 22 68Z" fill="url(#ivory)" stroke="#e5efff" stroke-width="2"/><path d="m22 32 28 17 28-17M50 49V85" stroke="#8faff1" stroke-width="2"/><ellipse cx="50" cy="32" rx="6" ry="4" fill="#597ee8"/><ellipse cx="35" cy="54" rx="4" ry="6" fill="#4671d7"/><ellipse cx="65" cy="53" rx="4" ry="6" fill="#4671d7"/><ellipse cx="65" cy="69" rx="4" ry="6" fill="#4671d7"/>',
gift:'<rect x="20" y="42" width="60" height="16" rx="3" fill="url(#gold)"/><path d="M25 61h50v24H25z" fill="url(#gold)"/><path d="M47 42h7v43h-7z" fill="#fff0b7"/><path d="M50 41C17 42 29 12 42 26l8 15Zm0 0c33 1 21-29 8-15l-8 15Z" stroke="#ffe0a1" stroke-width="4"/><path d="M28 64h16" stroke="#fff5ca" opacity=".6"/>',
event:'<path d="M31 34c0-27 43-28 43-1 0 14-24 18-24 33" stroke="url(#lilac)" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="83" r="5" fill="#ead5ff"/>',
cards:'<rect x="18" y="19" width="48" height="64" rx="5" transform="rotate(-14 18 19)" fill="#302951" stroke="#c3afff" stroke-width="2"/><rect x="34" y="17" width="49" height="66" rx="5" fill="url(#cardgrad)" stroke="#ded4ff" stroke-width="2"/><rect x="39" y="22" width="39" height="56" rx="2" stroke="#d9bdff" stroke-opacity=".5"/><path d="m58 29 5 14 14 6-14 5-5 15-6-15-13-5 13-6Z" fill="url(#gold)"/><path d="M45 28h6m17 43h6" stroke="#eee0ff"/>',
ship:'<path d="m15 48 72-35-31 73-13-28Z" fill="url(#shipgrad)" stroke="#a4edff" stroke-width="2"/><path d="m43 58 44-45-31 53" fill="#ffd99b"/><path d="m18 72-7 10m18-7-7 11" stroke="#ffd99b" stroke-width="3" stroke-linecap="round"/>',
book:'<path d="M50 27C38 18 22 16 10 21v54c17-4 28 0 40 8 12-8 23-12 40-8V21c-12-5-28-3-40 6Z" fill="url(#bookgrad)" stroke="#a9d2ff" stroke-width="2"/><path d="M50 27v56M16 28c11-2 22 1 28 6v38c-9-5-18-7-28-5Zm68 0c-11-2-22 1-28 6v38c9-5 18-7 28-5Z" stroke="#d0e5ff" stroke-width="1.5"/><path d="m23 39 14 5m-14 7 14 5m27-12 14-5M64 56l14-5" stroke="#7ce3f5" stroke-width="2"/><path d="m51 8 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#ffdd9b"/>',
tasks:'<rect x="22" y="19" width="57" height="68" rx="7" fill="#243959" stroke="#acceed" stroke-width="3"/><rect x="36" y="12" width="29" height="17" rx="5" fill="#83e4e1"/><path d="m33 47 9 9 23-21M35 71h30" stroke="#b8dfff" stroke-width="4" stroke-linecap="round"/>',
mail:'<rect x="12" y="25" width="76" height="52" rx="7" fill="#25395b" stroke="#adcaff" stroke-width="3"/><path d="m13 28 37 28 37-28M13 76l26-24m48 24L61 52" stroke="#adcaff" stroke-width="3"/>',
settings:'<path d="m44 11 13 0 3 11 10 6 11-3 7 12-8 8v12l8 8-7 12-11-3-10 6-3 11H44l-3-11-10-6-11 3-7-12 8-8V45l-8-8 7-12 11 3 10-6Z" fill="#b1c8eb"/><circle cx="50" cy="51" r="15" fill="#253858"/><circle cx="50" cy="51" r="7" fill="#7597c7"/>'};
function icon(name){return `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><defs><linearGradient id="ivory" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#a8c8ff"/></linearGradient><linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fff4ca"/><stop offset=".45" stop-color="#ffda8a"/><stop offset="1" stop-color="#c58b47"/></linearGradient><linearGradient id="lilac" y2="1" x2=".7"><stop stop-color="#fff0ff"/><stop offset="1" stop-color="#b191ff"/></linearGradient><linearGradient id="cardgrad" x2=".8" y2="1"><stop stop-color="#6874ae"/><stop offset="1" stop-color="#242447"/></linearGradient><linearGradient id="crystal" x2="1" y2="1"><stop stop-color="#e4f7ff"/><stop offset=".4" stop-color="#8aaaff"/><stop offset="1" stop-color="#5865be"/></linearGradient><linearGradient id="shipgrad" x2="1" y2="1"><stop stop-color="#b4fbff"/><stop offset="1" stop-color="#3484bc"/></linearGradient><linearGradient id="bookgrad" x2=".8" y2="1"><stop stop-color="#698dd0"/><stop offset="1" stop-color="#24345e"/></linearGradient></defs>${iconBody[name]||iconBody.cards}</svg>`}
function hydrate(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))}
function art(c){let b='';if(c.type===0){b=`<circle cx="139" cy="48" r="27" fill="#9786c5" opacity=".55"/><circle cx="129" cy="42" r="24" fill="#16233f"/>`;for(let i=0;i<7;i++){let x=i*30-8,h=40+(i*47+c.id*11)%100;b+=`<path d="M${x} 177V${177-h}h24V177" fill="${i%2?'#263e63':'#1c3153'}" stroke="#739ed0" stroke-width=".7"/>`;for(let j=0;j<4;j++)b+=`<path d="M${x+6} ${184-h+j*14}h4m4 0h4" stroke="${j%2?'#69d7de':'#e8adbf'}" stroke-width="2" opacity=".8"/>`}b+='<path d="M0 180h200M40 200l50-34m70 34-50-34" stroke="#b59ad9" opacity=".7"/><path d="M79 172h41" stroke="#e9c8f9" stroke-width="2"/>'}else if(c.type===1){b='<path d="M0 170 48 127l42 20 44-43 66 31v65H0Z" fill="#1f4a65"/><path d="m0 186 64-39 40 24 51-22 45 21v30H0Z" fill="#2b6473"/>';for(let i=0;i<30;i++){let x=25+(i*23)%145,y=40+Math.floor(i/6)*19;b+=`<rect x="${x}" y="${y}" width="13" height="13" rx="1" fill="${['#8aefd9','#63b9c5','#7e91c9','#c0f7e7'][i%4]}" opacity="${i%3?.7:.25}"/>`}b+='<path d="m65 128 35-51 36 51-36 32Z" fill="#73b0b9"/><path d="m100 77 36 51-36 32Z" fill="#a4e9d9"/><circle cx="147" cy="43" r="13" fill="#9defe3" opacity=".7"/>'}else if(c.type===2){b='<circle cx="100" cy="94" r="66" fill="#564988" opacity=".2"/><circle cx="100" cy="94" r="60" stroke="#a89fdf" opacity=".3"/><path d="m100 29 47 20-8 67-39 42-39-42-8-67Z" fill="#3d3867" stroke="#c7b3ee" stroke-width="2"/><path d="m75 57 54 68m-5-68-54 68" stroke="#a9c0e4" stroke-width="9"/><path d="m75 57 54 68" stroke="#e1e9ff" stroke-width="3"/><path d="m65 116 16 16m37-80 16 16m-67-1 16-16m36 80 16-16" stroke="#f1d4a0" stroke-width="5"/><path d="m100 14 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff0d0"/><path d="M48 168h104" stroke="#8874ba"/>'}else{b='<circle cx="100" cy="100" r="63" stroke="#9a7ebf" stroke-width=".8"/><ellipse cx="100" cy="100" rx="83" ry="25" transform="rotate(-32 100 100)" stroke="#b693b2" opacity=".5"/><circle cx="100" cy="100" r="49" fill="#30334e" stroke="#edc98c" stroke-width="3"/><circle cx="100" cy="100" r="43" stroke="#edc98c" stroke-width=".5"/><path d="M100 64v36l25 16" stroke="#fff0c2" stroke-width="4" stroke-linecap="round"/>';for(let i=0;i<12;i++){let a=i*Math.PI/6;b+=`<circle cx="${100+37*Math.sin(a)}" cy="${100+37*Math.cos(a)}" r="1.5" fill="#ffe5aa"/>`}b+='<path d="m50 45 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#ffe9bb"/><circle cx="154" cy="137" r="3" fill="#e9bff5"/>'}return `<svg viewBox="0 0 200 200" fill="none"><defs><linearGradient id="artbg${c.id}" x2=".8" y2="1"><stop stop-color="#35436c"/><stop offset="1" stop-color="#0b192f"/></linearGradient></defs><path fill="url(#artbg${c.id})" d="M0 0h200v200H0z"/><path d="M13 19h24M13 19v19m174 124v20h-24" stroke="${c.color}" opacity=".6"/>${b}<circle cx="27" cy="55" r="1" fill="#d1ecff"/><circle cx="169" cy="21" r="1.3" fill="#d1ecff"/><circle cx="178" cy="88" r="1" fill="#d1ecff"/></svg>`}
function card(c,mode='',locked=false){const showcase=mode==='showcase',tag=showcase?'div':'button';return `<${tag} class="card ${c.rare?'rare':''} ${locked?'locked':''}" style="--accent:${c.color}" ${showcase?'':locked?'data-action="locked"':mode==='candidate'?`data-pick="${c.id}"`:mode==='forum-gallery'?`data-forum-card-id="${c.id}" aria-haspopup="dialog"`:`data-card="${c.id}"`}${showcase?'':` aria-label="${locked?'未收集卡牌':c.name}"`}><span class="card-art">${art(c)}</span><span class="rarity">${locked?'未解锁':c.rare?'RARE':'COMMON'}</span><span class="card-title">${locked?'未知的灵感':c.name}</span><span class="card-meta">${TYPES[c.type]}${locked?'':' · '+(c.rare?'稀有':'普通')}</span>${mode==='warehouse'&&!locked?`<span class="card-count">拥有 ${state.owned[c.id]} 张 ${state.favorites.includes(c.id)?'· 已收藏':''}</span>`:''}</${tag}>`}
const coords=[];for(let i=0;i<15;i++)coords.push([66+i*120,180]);for(let i=1;i<7;i++)coords.push([1746,180+i*120]);for(let i=13;i>=0;i--)coords.push([66+i*120,900]);for(let i=5;i>=1;i--)coords.push([66,180+i*120]);
const TILE_LABELS={start:'炫彩宝箱',normal:'普通宝箱格',reward:'金色宝箱格',draw:'炫彩宝箱格',event:'事件格',task:'任务格'};
// 1.4：22 普通 +（6 金色、6 事件、5 任务）+ 1 起点炫彩。
const tileType=i=>i===0?'start':[3,9,15,21,27,33].includes(i)?'event':[7,14,20,28,37].includes(i)?'task':[5,10,16,23,29,35].includes(i)?'reward':'normal';
// Use the same board cells for the desktop artboard and the responsive layout.
function boardGridPosition(x, y) {
  return [(x - 66) / 120, (y - 180) / 120];
}
function renderBoard(){ $('#board').innerHTML=coords.map(([x,y],i)=>{const [column,row]=boardGridPosition(x,y);return `<button class="tile ${tileType(i)} ${(i>=14&&i<20)||(i>=34&&i<39)?'vertical':''} ${i===state.pos?'active':''}" style="left:${x}px;top:${y}px;--board-column:${column};--board-row:${row}" data-tile="${i}" aria-label="第 ${i+1} 格 ${TILE_LABELS[tileType(i)]}">${icon({start:'ship',normal:'gift',event:'event',task:'tasks',reward:'gift',draw:'gift'}[tileType(i)])}${i===0?'<small>起点 START</small>':''}</button>`}).join('');movePawn()}
function movePawn(){const [x,y]=coords[state.pos], [column,row]=boardGridPosition(x,y), pawn=$('#pawn');pawn.style.left=x+'px';pawn.style.top=y+'px';pawn.style.setProperty('--board-column',column);pawn.style.setProperty('--board-row',row);$$('.tile.active').forEach(t=>t.classList.remove('active'));$(`[data-tile="${state.pos}"]`)?.classList.add('active')}
let collectionPreviewKey='', collectionPreviewRenderer;
function update(){ $('#diceCount').textContent=state.dice;$('#ticketCount').textContent=state.tickets;const owned=Object.keys(state.owned).map(Number);$('#collectionCount').textContent=`${owned.length} / ${CARDS.length}`;const max=Math.max(1,Math.ceil(owned.length/5));previewPage=(previewPage+max)%max;const visible=owned.slice(previewPage*5,previewPage*5+5).filter(id=>CARDS[id]);const key=visible.map(id=>id+':'+state.owned[id]).join(',');if(collectionPreviewRenderer!==card||collectionPreviewKey!==key){$('#preview').innerHTML=visible.map(id=>card(CARDS[id],'preview')).join('')||'<p class="subtitle">探索地图，发现第一张灵感卡牌。</p>';collectionPreviewRenderer=card;collectionPreviewKey=key;}$('#pageNumber').textContent=String(previewPage+1).padStart(2,'0')+' / '+String(max).padStart(2,'0');$('#roll').disabled=busy;$('#roll b').textContent=busy?'星海航行中':state.dice?'摇骰子':'骰子不足';const game=$('#game');game.classList.toggle('reduce-motion',state.prefs.reduced);game.classList.toggle('is-exploring',busy);save()}
function toast(t){clearTimeout(toastTimer);$('#toast').textContent=t;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300)}
let audio,ambient;
function tone(){if(!state.prefs.sound)return;try{audio||=new(window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.type='sine';o.frequency.setValueAtTime(660,audio.currentTime);o.frequency.exponentialRampToValueAtTime(990,audio.currentTime+.08);g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);o.start();o.stop(audio.currentTime+.16)}catch{}}
// 星海氛围音：使用独立音轨，与交互音效分别控制。
function music(){
  if(!ambient){
    ambient=new Audio('assets/stellar-bgm.mp3');
    ambient.loop=true;
    ambient.preload='auto';
    ambient.volume=0.70;
  }
  if(!state.prefs.music){
    ambient.pause();
    ambient.currentTime=0;
    return;
  }
  if(!ambient.paused)return;
  const attempt=ambient.play();
  if(attempt&&typeof attempt.catch==='function')attempt.catch(()=>{/* 浏览器限制自动播放时，等待用户交互 */});
}
// 已开启音乐的玩家刷新页面后，首次交互即可恢复播放（兼容浏览器自动播放策略）。
document.addEventListener('pointerdown',()=>{if(state.prefs.music&&(!ambient||ambient.paused))music();});
document.addEventListener('keydown',()=>{if(state.prefs.music&&(!ambient||ambient.paused))music();});
const gameModalRoot = $('#modal-root');
function syncModalBackground() {
  const open = gameModalRoot.childElementCount > 0;
  for (const section of gameModalRoot.parentElement.children) {
    if (section !== gameModalRoot && section.id !== 'toast') section.inert = open;
  }
}
new MutationObserver(syncModalBackground).observe(gameModalRoot,{childList:true});

function show(name,title,sub,html,small=false){
  const existing=$('.dialog'),refreshing=modalName===name&&existing;
  const settlement = name.startsWith('event14') || name.startsWith('map-task14') || name==='assistant-welcome' || name==='loot';
  const dialogClass = ['dialog',small&&'small',settlement&&'settlement-dialog'].filter(Boolean).join(' ');
  const focused=document.activeElement;
  if(!existing)returnFocus=focused;
  const content=`<div class="dialog-head"><div><span class="eyebrow">STELLAR INSPIRATION / ${name.toUpperCase()}</span><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div><button class="close" data-action="close" aria-label="关闭">×</button></div>${html}`;
  modalName=name;
  if(refreshing){
    // 同一面板内更新内容，保留背景遮罩，避免重复播放入场动画。
    const scrollTop=existing.scrollTop,scrollLeft=existing.scrollLeft;
    const candidates=$('.candidates'),candidateTop=candidates?.scrollTop||0;
    const candidateTitle=$('.candidate-panel h3')?.textContent;
    const slot=focused?.closest('[data-slot]')?.dataset.slot;
    const attribute=['id','data-pick','data-remove','data-slot','data-filter','data-setting','data-claim','data-card','data-action'].find(a=>focused?.hasAttribute(a));
    const focusSelector=attribute?`[${attribute}="${CSS.escape(focused.getAttribute(attribute))}"]`:null;
    existing.className=dialogClass;
    existing.setAttribute('aria-label',title);
    existing.innerHTML=content;
    // 后续页面修饰完成后再恢复位置与焦点，包括稍后加入的示例按钮。
    queueMicrotask(()=>{
      if(!existing.isConnected||$('.dialog')!==existing)return;
      existing.scrollTop=scrollTop;existing.scrollLeft=scrollLeft;
      const currentCandidates=existing.querySelector('.candidates');
      if(currentCandidates&&existing.querySelector('.candidate-panel h3')?.textContent===candidateTitle)currentCandidates.scrollTop=candidateTop;
      const target=(focusSelector&&existing.querySelector(focusSelector))||(slot!==undefined&&existing.querySelector(`[data-slot="${slot}"]`));
      if(target&&!target.disabled)target.focus({preventScroll:true});
    });
  }else{
    $('#modal-root').innerHTML=`<div class="backdrop"><section class="${dialogClass}" role="dialog" aria-modal="true" aria-label="${esc(title)}">${content}</section></div>`;
    syncModalBackground();
    $('.dialog button:not(:disabled)')?.focus({preventScroll:true});
  }
}
function close(){if(busy){toast('请等待本次结算完成');return}$('#modal-root').innerHTML='';modalName='';syncModalBackground();returnFocus?.focus?.({preventScroll:true});update()}
let dexUnlockedFirst = false;
const libraryGridOrders = new WeakMap();
const cardSortOptions = [
  ['recent', '图鉴顺序'],
  ['name', '名称排序'],
  ['rare', '等级排序'],
  ['favorite', '收藏优先'],
];
function cardSortControl() {
  const selected = cardSortOptions.find(([value]) => value === sort) || cardSortOptions[0];
  const options = cardSortOptions.map(([value, label]) =>
    `<button type="button" data-card-sort="${value}" aria-pressed="${value === selected[0]}">${label}</button>`).join('');
  return `<div class="card-sort"><button type="button" id="sort" aria-label="排序：${selected[1]}" aria-expanded="false" aria-controls="card-sort-options">${selected[1]}</button><div id="card-sort-options" class="card-sort-options" role="group" aria-label="排序方式" hidden>${options}</div></div>`;
}
function setCardSortOpen(open, focusBack = false) {
  const trigger = $('#sort');
  if (!trigger) return;
  trigger.setAttribute('aria-expanded', String(open));
  const options = $('#card-sort-options');
  options.hidden = !open;
  options.classList.remove('opens-up');
  options.style.removeProperty('max-height');
  if (open) {
    const dialog = trigger.closest('.dialog');
    const viewport = dialog.getBoundingClientRect();
    const button = trigger.getBoundingClientRect();
    const scale = viewport.height / dialog.offsetHeight;
    const gap = 7 * scale;
    const above = button.top - viewport.top - gap;
    const below = viewport.bottom - button.bottom - gap;
    const height = options.getBoundingClientRect().height;
    const openUp = below < height && above > below;
    const available = openUp ? above : below;
    options.classList.toggle('opens-up', openUp);
    if (available < height) options.style.maxHeight = `${Math.floor(available / scale)}px`;
  }
  if (focusBack) trigger.focus({preventScroll: true});
}
document.addEventListener('click', event => {
  const trigger = event.target.closest('#sort');
  if (trigger) {
    setCardSortOpen(trigger.getAttribute('aria-expanded') !== 'true');
    return;
  }
  const option = event.target.closest('[data-card-sort]');
  if (option) {
    sort = option.dataset.cardSort;
    $('#sort').focus({preventScroll: true});
    library();
    return;
  }
  if (event.target.closest('#library-search-button')) {
    setCardSortOpen(false);
    applyLibrarySearch();
    return;
  }
  const unlockedFirst = event.target.closest('#dex-unlocked-first');
  if (unlockedFirst) {
    dexUnlockedFirst = !dexUnlockedFirst;
    unlockedFirst.setAttribute('aria-pressed', String(dexUnlockedFirst));
    setCardSortOpen(false);
    reorderDexGrid(unlockedFirst.closest('.dialog').querySelector('.cards-grid'));
    return;
  }
  if (!event.target.closest('.card-sort')) setCardSortOpen(false);
});
document.addEventListener('focusout', event => {
  const control = event.target.closest('.card-sort');
  if (control && event.relatedTarget && !control.contains(event.relatedTarget)) setCardSortOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.target.id === 'search' && event.key === 'Enter') {
    if (event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    applyLibrarySearch();
    return;
  }
  const control = event.target.closest('.card-sort');
  if (!control || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const options = [...control.querySelectorAll('[data-card-sort]')];
  const index = options.indexOf(event.target);
  const last = options.length - 1;
  let next;
  if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = last;
  else if (event.key === 'ArrowDown') next = (index + 1) % options.length;
  else next = index <= 0 ? last : index - 1;
  event.preventDefault();
  setCardSortOpen(true);
  options[next].focus({preventScroll: true});
});
function sortedLibraryCards(mode) {
  const pool = CARDS.filter(c => {
    const owned = Boolean(state.owned[c.id]);
    if ((!owned && mode !== 'dex') || (filter >= 0 && c.type !== filter)) return false;
    return !query || TYPES[c.type].normalize('NFKC').includes(query)
      || (owned && c.name.normalize('NFKC').includes(query));
  });
  // 图鉴排序：类别（按 TYPES 顺序）→ 卡牌名；其它方式均有明确的同级排序规则。
const compareCardName=(a,b)=>a.name.localeCompare(b.name,'zh-CN')||(a.id-b.id);
const compareDexOrder=(a,b)=>(a.type-b.type)||compareCardName(a,b);
// 图鉴等级排序采用新卡面上标示的实际等级，避免抽卡分级与卡面不一致时出现混排。
// 该映射仅用于图鉴/仓库排序，不修改卡池稀有度、爆率、卡牌点数或玩家存档。
const CARD_FACE_RARITY_ORDER={"T10":"高级","A07":"普通","G08":"普通","S18":"高级","T01":"普通","A17":"普通","G07":"普通","S05":"普通","T02":"高级","A11":"高级","G02":"普通","S03":"普通","T17":"普通","A03":"高级","G05":"高级","S04":"普通","T23":"高级","A08":"普通","G30":"普通","S30":"高级","I01":"普通","I02":"普通","I03":"普通","I04":"稀有","I05":"高级","T03":"普通","T04":"普通","T05":"普通","T06":"普通","T07":"普通","T08":"高级","T09":"稀有","T11":"高级","T12":"普通","T13":"普通","T14":"普通","T15":"普通","T16":"普通","T18":"高级","T19":"稀有","T20":"稀有","T21":"普通","T22":"高级","T24":"普通","T25":"高级","T26":"普通","T27":"普通","T28":"高级","T29":"普通","T30":"普通","T31":"普通","G01":"普通","G03":"高级","G04":"高级","G06":"普通","G09":"普通","G10":"高级","G11":"高级","G12":"普通","G13":"普通","G14":"普通","G15":"普通","G16":"普通","G17":"高级","G18":"普通","G19":"高级","G20":"稀有","G21":"稀有","G22":"普通","G23":"高级","G24":"普通","G25":"普通","G26":"稀有","G27":"高级","G28":"稀有","G29":"普通","G31":"普通","G32":"高级","I06":"普通","I07":"高级","I08":"普通","A01":"普通","A02":"普通","A04":"普通","A05":"普通","A06":"普通","A09":"普通","A10":"高级","A12":"普通","A13":"高级","A14":"稀有","A15":"稀有","A16":"普通","A18":"稀有","A19":"高级","A20":"高级","A21":"普通","A22":"高级","A23":"高级","S01":"普通","S02":"普通","S06":"普通","S07":"普通","S08":"高级","S09":"普通","S10":"高级","S11":"普通","S12":"高级","S13":"普通","S14":"稀有","S15":"高级","S16":"高级","S17":"高级","S19":"普通","S20":"普通","S21":"普通","S22":"普通","S23":"普通","S24":"高级","S25":"稀有","S26":"稀有","S27":"高级","S28":"普通","S29":"稀有","S31":"普通","S32":"普通","S33":"普通","S34":"普通","S35":"普通","S36":"普通","A24":"普通","S37":"高级","S38":"普通","C01":"稀有"};
const rarityRank=c=>({'稀有':0,'高级':1,'普通':2}[(CARD_FACE_RARITY_ORDER[c.code]||c.rarity)]??3);
const favoredIds=new Set(state.favorites||[]);
let compare = compareDexOrder;
if (sort === 'name') compare = compareCardName;
else if (sort === 'rare') compare = (a,b) => (rarityRank(a)-rarityRank(b)) || compareDexOrder(a,b);
else if (sort === 'favorite') compare = (a,b) => (Number(favoredIds.has(b.id))-Number(favoredIds.has(a.id))) || compareDexOrder(a,b);
return pool.sort(compare);
}

function unlockedCardsFirst(items, isLocked) {
  return [...items.filter(item => !isLocked(item)), ...items.filter(isLocked)];
}

function renderLibraryGrid(grid, mode) {
  const sorted = sortedLibraryCards(mode);
  const visible = mode === 'dex' && dexUnlockedFirst
    ? unlockedCardsFirst(sorted, c => !state.owned[c.id])
    : sorted;
  grid.classList.remove('library-grid-reordered');
  grid.innerHTML = visible.map((c, index) => card(c, mode, !state.owned[c.id], state.owned[c.id] || 0, index)).join('')
    || '<p class="empty-message">没有找到卡牌。尝试其他关键词，或选择全部分类。</p>';
  if (mode === 'dex') {
    const nodesByCard = new Map(visible.map((c, index) => [c.id, grid.children[index]]));
    libraryGridOrders.set(grid, sorted.map(c => nodesByCard.get(c.id)));
  }
}

function reorderDexGrid(grid) {
  const sorted = libraryGridOrders.get(grid);
  if (!sorted?.length) return;
  const ordered = dexUnlockedFirst ? unlockedCardsFirst(sorted, node => node.classList.contains('locked')) : sorted;
  if (ordered.every((node, index) => node === grid.children[index])) return;
  const dialog = grid.closest('.dialog');
  const scrollTop = dialog.scrollTop;
  grid.classList.add('library-grid-reordered');
  let next = grid.firstElementChild;
  for (const node of ordered) {
    if (node === next) next = next.nextElementSibling;
    else if (grid.moveBefore) grid.moveBefore(node, next);
    else grid.insertBefore(node, next);
  }
  dialog.scrollTop = scrollTop;
}

function applyLibrarySearch() {
  const search = $('#search');
  const keyword = search.value.normalize('NFKC').trim();
  if (keyword === query) return;
  query = keyword;
  const dialog = search.closest('.dialog');
  renderLibraryGrid(dialog.querySelector('.cards-grid'), libraryMode);
  dialog.scrollTop = 0;
}

function library(mode = libraryMode) {
  const searchValue = (modalName === mode ? $('#search')?.value : undefined) ?? query;
  libraryMode = mode;
  const count = Object.keys(state.owned).length;
const sortControl = cardSortControl();
const orderControls = mode === 'dex'
  ? `<div class="card-order-controls"><button type="button" id="dex-unlocked-first" aria-pressed="${dexUnlockedFirst}">已解锁优先</button>${sortControl}</div>`
  : sortControl;
show(mode,mode==='dex'?'灵感图鉴':'卡牌仓库',mode==='dex'?`已解锁 ${count} / ${CARDS.length} · 未获得卡牌仅显示分类线索`:`管理你的 ${count} 种卡牌 · 点击查看详情与搭建`,`${mode==='dex'?`<div class="progress"><i style="width:${count/CARDS.length*100}%"></i></div>`:''}<div class="filters">${['全部',...TYPES].map((t,i)=>`<button data-filter="${i-1}" class="${filter===i-1?'selected':''}">${t}</button>`).join('')}<div class="card-search" role="search"><input id="search" type="search" aria-label="搜索卡牌" placeholder="搜索名称或分类" value="${esc(searchValue)}"><button type="button" id="library-search-button">搜索</button></div>${orderControls}</div><div class="cards-grid"></div><div class="actions"><button class="secondary" data-action="clear-search">清空筛选</button><span class="subtitle">${mode==='dex'?TYPES.map((t,i)=>`${t} ${CARDS.filter(c=>c.type===i&&state.owned[c.id]).length}/5`).join(' · '):'搭建只使用卡牌灵感，不会消耗你的收藏。'}</span></div>`);
  renderLibraryGrid($('.dialog .cards-grid'), mode);
}
function wireCardMotion(c){
  const frame=$('.card-detail-frame');
  const preview=frame?.querySelector('.card');
  if(!preview)return;
  const touchInput=matchMedia('(pointer: coarse)').matches;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const game=$('#game');
  const skipMotion=()=>reduced.matches||game.classList.contains('reduce-motion');
  preview.removeAttribute('data-card');
  preview.title=touchInput?'按住卡面拖动':'移动鼠标查看 3D 动效';
  preview.setAttribute('aria-label','查看 '+c.name+' 的 3D 动效');
  preview.addEventListener('click',event=>{
    if(skipMotion()||event.detail!==0)return;
    preview.classList.remove('is-card-tilting');
    void preview.offsetWidth;
    preview.classList.add('is-card-tilting');
  });

  let pointer, pendingFrame=0, touchPointerId=null;
  const resetTilt=()=>{
    cancelAnimationFrame(pendingFrame);
    pendingFrame=0;
    preview.classList.remove('is-pointer-tilted');
    preview.style.removeProperty('transform');
  };
  const queueTilt=event=>{
    pointer=event;
    if(pendingFrame)return;
    pendingFrame=requestAnimationFrame(()=>{
      pendingFrame=0;
      if(!frame.isConnected||skipMotion())return;
      const bounds=frame.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return;
      const x=(pointer.clientX-bounds.left)/bounds.width;
      const y=(pointer.clientY-bounds.top)/bounds.height;
      if(pointer.pointerType==='mouse'&&(x<0||x>1||y<0||y>1)){resetTilt();return;}
      const horizontal=Math.max(-.5,Math.min(.5,x-.5));
      const vertical=Math.max(-.5,Math.min(.5,.5-y));
      preview.classList.remove('is-card-tilting');
      preview.classList.add('is-pointer-tilted');
      preview.style.transform=`perspective(780px) rotateX(${(vertical*24).toFixed(2)}deg) rotateY(${(horizontal*30).toFixed(2)}deg)`;
    });
  };
  frame.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||touchPointerId!==null||skipMotion())return;
    touchPointerId=event.pointerId;
    frame.setPointerCapture(event.pointerId);
    queueTilt(event);
  });
  frame.addEventListener('pointermove',event=>{
    const mouseHover=event.pointerType==='mouse'&&touchPointerId===null;
    if((mouseHover||event.pointerId===touchPointerId)&&!skipMotion())queueTilt(event);
  },{passive:true});
  frame.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse'&&touchPointerId===null)resetTilt();
  });
  const endTouch=event=>{
    if(event.pointerId!==touchPointerId)return;
    touchPointerId=null;
    resetTilt();
  };
  frame.addEventListener('pointerup',endTouch);
  frame.addEventListener('pointercancel',endTouch);
  frame.addEventListener('lostpointercapture',endTouch);
}
function detail(id){lastCard=id;const c=CARDS[id];if(!state.owned[id])return toast('尚未获得，探索地图或抽卡即可发现');show('detail','灵感档案',`卡牌编号 ST-${String(id+1).padStart(3,'0')}`,`<div class="detail-layout card-detail-reveal"><div class="card-detail-frame">${card(c,'detail')}</div><div class="detail-copy"><div class="card-detail-info"><span class="badge">${TYPES[c.type]}</span><span class="badge">${c.rare?'稀有':'普通'}</span><h3>${c.name}</h3><p class="subtitle">${c.desc}</p><div class="tags"><span>游戏灵感</span><span>${TYPES[c.type]}</span><span>可参与游戏搭建</span></div><p class="subtitle">获得来源：星海探索 · 当前拥有 ${state.owned[id]} 张</p></div><div class="actions"><button class="primary" data-action="add-fusion">搭建</button><button class="secondary" data-action="share-card">分享卡牌</button><button class="secondary" data-action="favorite">${state.favorites.includes(id)?'取消收藏':'收藏卡牌'}</button><button class="secondary" data-action="warehouse">返回仓库</button></div></div></div>`);wireCardMotion(c)}
function drawPage(){drawn=false;show('draw','星海灵感卡池',`当前抽卡机会 ${state.tickets} · 每次使用 1 次机会`, `<div class="draw-layout"><div class="pack" id="pack">${icon('cards')}<p>星海灵感</p><span class="eyebrow">THE NEXT POSSIBILITY</span></div><p class="subtitle">四类灵感随机相遇，下一张会是什么？</p><button class="primary" data-action="pull" ${!state.tickets?'disabled':''}>抽取一张</button>${!state.tickets?'<div class="actions" style="justify-content:center"><button class="secondary" data-action="tasks">次数不足，前往任务获取</button></div>':''}</div>`,true)}
async function pull(){if(busy||drawn)return;if(!state.tickets)return toast('抽卡机会不足');busy=true;drawn=true;state.tickets--;update();$('.dialog [data-action="pull"]').disabled=true;$('#pack').classList.add('flipping');await delay(state.prefs.reduced?100:750);const c=CARDS[Math.floor(Math.random()*CARDS.length)];state.owned[c.id]=(state.owned[c.id]||0)+1;state.daily.draws++;lastCard=c.id;busy=false;save();show('draw-result',c.rare?'稀有灵感，与你相遇':'新灵感已加入仓库',`抽卡机会剩余 ${state.tickets} · ${state.owned[c.id]>1?'重复获得，拥有数量已增加':'首次获得'}`,`<div class="draw-layout"><div class="draw-result">${card(c)}</div><p class="subtitle">${c.desc}</p><div class="actions" style="justify-content:center"><button class="primary" data-action="draw">收下并继续</button><button class="secondary" data-action="last-detail">查看详情</button><button class="secondary" data-action="share-card">分享</button></div></div>`,true);update();tone()}
function fusion(){let ready=state.slots.filter(v=>v!==null).length;show('fusion','创意搭建工作台','世界观 × 美术风格 × 核心玩法 × 特色机制 · 原卡保留',`<div class="fusion-layout"><div class="candidate-panel"><h3>选择${TYPES[activeType]}</h3><p class="subtitle" style="font-size:16px">点击候选卡牌，直接放入对应槽位。</p><div class="candidates">${CARDS.filter(c=>c.type===activeType&&state.owned[c.id]).map(c=>card(c,'candidate')).join('')||'<p class="subtitle">暂无此类卡牌，前往探索发现。</p>'}</div><button class="text-button" data-action="warehouse">打开卡牌仓库 ↗</button></div><div class="fusion-slots">${TYPES.map((t,i)=>`<div class="fusion-slot ${activeType===i?'selected':''}" data-slot="${i}" role="button" tabindex="0" aria-label="选择${t}卡槽"><h4>${t}</h4>${state.slots[i]!==null?card(CARDS[state.slots[i]]):'<span class="slot-plus">+</span><p class="subtitle">选择对应卡牌</p>'}${state.slots[i]!==null?`<button class="remove" data-remove="${i}" aria-label="移除${t}">×</button>`:''}</div>`).join('')}</div><div class="fusion-preview"><h3>你的灵感组合</h3>${icon('cards')}<p>${state.slots.map((id,i)=>id!==null?CARDS[id].name:`待选择${TYPES[i]}`).join('<br>')}</p><span class="badge">${ready} / 4 类已就绪</span><button class="primary" data-action="synthesize" ${ready<4?'disabled':''}>开始搭建</button><small>不限稀有度，不消耗原卡。</small><button class="text-button" data-action="clear-slots">清空全部</button></div></div>`)}
function makeIdea(){const [a,b,c,d]=state.slots.map(id=>CARDS[id]);return {id:Date.now(),name:a.id===0&&b.id===1?'像素回响':a.name.slice(0,2)+'·'+d.name.slice(0,2),cards:[...state.slots],sections:[`${a.name}的世界中，玩家将发掘一个被遗忘的秘密。`,`${b.name}为故事建立清晰、独特且富有表现力的视觉语言。`,`以${c.name}为核心，通过探索与选择推进故事。`,`${d.name}改变每一轮体验，让同一段旅程拥有新的可能。`],experience:`在${a.name}的世界中，以${b.name}呈现一场关于${c.name}与${d.name}的冒险。`}}
function ideaPage(idea=currentIdea){currentIdea=idea;show('idea','灵感已成形','四张卡牌，一种新的游戏可能',`<div class="result-layout"><div><span class="badge">搭建完成</span><h3>${esc(idea.name)}</h3><p class="subtitle">${esc(idea.experience)}</p><div class="mini-cards">${idea.cards.map(id=>card(CARDS[id])).join('')}</div></div><div class="idea-sections">${TYPES.map((t,i)=>`<section><h4>${t}</h4><p>${esc(idea.sections[i])}</p></section>`).join('')}</div></div><div class="actions"><button class="primary" data-action="save-idea">保存创意</button><button class="secondary" data-action="edit-idea">返回编辑</button><button class="secondary" data-action="synthesize">再次合成</button><button class="secondary" data-action="share-idea">分享创意</button></div>`)}
async function synthesize(){if(busy)return;if(state.slots.some((id,i)=>id===null||CARDS[id]?.type!==i))return toast('请补齐四类对应卡牌');busy=true;const btn=$('[data-action="synthesize"]');if(btn){btn.disabled=true;btn.textContent='灵感融合中…'}await delay(state.prefs.reduced?100:850);currentIdea=makeIdea();state.daily.fusions++;busy=false;save();ideaPage();tone()}
function tasks(){const d=state.daily,items=[['探索地图，摇骰子 3 次',d.rolls,3,'骰子 +2','roll'],['抽取 1 张灵感卡牌',d.draws,1,'骰子 +2','draw'],['完成 1 次创意搭建',d.fusions,1,'抽卡机会 +1','fusion']];show('tasks','今日补给','每日签到与任务，让探索继续',`<div class="sign-days">${Array.from({length:7},(_,i)=>`<div class="sign-day ${i===2?'today':''}"><p>第 ${i+1} 天</p>${icon(i===6?'cards':'dice')}<p>${i<2?'已领取':i===2?(d.signed?'今日已领取':'今日可领 · 骰子 +3'):i===6?'抽卡 +1':'骰子 +2'}</p></div>`).join('')}</div><button class="primary" data-action="sign" ${d.signed?'disabled':''}>${d.signed?'今日已签到':'领取今日签到 · 骰子 +3'}</button><h3 style="font-size:26px;margin-top:35px">今日任务</h3>${items.map(([a,v,total,r,go],i)=>`<div class="task-row"><strong>${a}</strong><span>${Math.min(v,total)} / ${total}</span><span style="color:var(--gold)">${r}</span><button class="secondary" ${d.claimed.includes(i)?'disabled':''} ${v>=total?`data-claim="${i}"`:`data-action="${go==='roll'?'close':go}"`}>${d.claimed.includes(i)?'已领取':v>=total?'领取奖励':'前往完成'}</button></div>`).join('')}`)}
const HELP_SECTIONS = [
  ['账号与个人资料', [
    ['账号登录 / 注册新旅人', '用旅人账号和密码进入游戏。首次注册时填写昵称并确认密码，成功后可复制分配的账号。'],
    ['主界面头像', '打开个人资料，查看等级、经验和收集情况。'],
    ['复制 UID / 选择头像 / 上传头像', '复制旅人编号，选用已解锁的头像，或从设备上传图片。'],
    ['佩戴称号', '从成就或活动解锁的称号中选择一个，也可以切回灵感新旅人。'],
    ['我的作品 / 查看作品', '查看自己保存的创意和已发布作品，可继续编辑已保存的创意。'],
    ['退出账号', '保存当前进度并回到登录页。']
  ]],
  ['主界面与棋盘', [
    ['骰子库存 / 顶部任务', '查看剩余骰子。点击库存或任务图标可打开任务页。'],
    ['单抽 / 十连', '分别消耗 1 个或 10 个骰子。每次投掷后按实际落点结算，途中遇到事件或任务时先处理当前停靠。'],
    ['地图格子', '点击查看该格说明。停靠时，普通和金色宝箱发放卡牌，星辉格的炫彩宝箱必得稀有卡。'],
    ['收下卡牌 / 继续探索', '结束本次收获或继续剩余投掷。抽到的卡牌会自动加入仓库。'],
    ['历史记录 / 上一页 / 下一页', '查看最近 30 天的抽卡时间、卡牌和宝箱来源，并在历史列表内翻页。'],
    ['新手指引 / 下一步 / 跳过引导', '依次查看主界面的主要操作，也可以随时跳过。']
  ]],
  ['任务、事件与成就', [
    ['每日任务 / 棋盘任务', '切换每日挑战与棋盘停靠任务，查看进度及可领取的奖励。'],
    ['签到 / 领取奖励', '每日可签到一次。完成相应条件后，点击奖励按钮领取骰子、经验或成就奖励。'],
    ['作答 / 前往搭建 / 稍后完成', '完成棋盘问答或指定组合。答错可重试，暂缓后可到棋盘任务页继续。'],
    ['事件选项 / 进入额外抽奖 / 完成事件', '选择事件中的回应，阅读结局并结算额外补给。未完成的事件可以继续处理。'],
    ['成就 / 状态筛选 / 排序', '查看棋盘、收集、创作、社交和隐藏成就。按状态或完成度找到想查看的成就，再点击已完成的项目领取。'],
    ['邮箱 / 返回邮件列表', '打开邮件查看系统消息和活动奖励。信件右上角按钮返回列表。']
  ]],
  ['卡牌仓库与灵感图鉴', [
    ['查看全部卡牌 / 卡牌仓库', '打开已获得的卡牌。主界面预览的左右箭头用于翻页。'],
    ['灵感图鉴', '查看各类别的收集情况。未解锁卡牌会显示类别线索。'],
    ['类别 / 搜索 / 排序 / 清空筛选', '按类别和关键词查找卡牌。可用图鉴顺序、名称、等级或收藏优先排列。'],
    ['卡牌详情 / 收藏卡牌 / 取消收藏', '点击已获得的卡牌查看用途和持有数量，可随时收藏或取消收藏。'],
    ['搭建 / 分享卡牌 / 返回仓库', '把该卡加入对应的搭建卡槽，生成分享链接，或返回卡牌仓库。']
  ]],
  ['搭建工作台与作品', [
    ['卡槽 / 候选卡牌 / 展开 / 收起', '选择一个类别后点击候选卡牌添加，再点一次取消。展开面板便于浏览，也可以直接切换类别。'],
    ['左右箭头 / 移除 / 清空全部', '左右切换当前类别已选的卡牌，移除当前一张，或确认清空本次组合。'],
    ['自定义灵感 / 完成搭建', '自定义卡可选，选中后可输入原创内容。五类基础标签各至少选一张，且总点数符合预算，才能完成搭建。'],
    ['加载示例 / 切换参考 / 查看游戏资料', '装入示例卡组以熟悉流程。搭建结果匹配到参考游戏时，可切换查看游戏档案。'],
    ['保存创意 / 重新编辑 / 发布到论坛', '保存作品到我的作品，返回工作台修改卡组，或填写简介后把作品发布到论坛。搭建会保留原卡。'],
    ['分享创意 / 复制链接 / 预览接收 / 领取卡牌', '复制链接发给朋友，也可以先预览。朋友从卡牌分享页领取卡牌副本，分享者保留原卡。']
  ]],
  ['创作论坛', [
    ['搜索 / 按最新 / 按热度 / 已点赞 / 已发布', '搜索作品名称、卡牌或自定义内容，也可以切换排序或查看自己的互动和发布记录。'],
    ['查看作品 / 点击发布者头像', '打开作品详情，或查看真实玩家的昵称、头像、称号、成就与互动统计。'],
    ['点赞 / 已赞 / 评论 / 回复', '点赞或撤销点赞，打开讨论并发布评论，或针对一条评论回复。'],
    ['举报 / 社区规范与反馈', '记录举报原因与补充说明，或查看论坛的交流规则。'],
    ['游戏搭建 / 返回论坛', '进入工作台创作，或返回作品列表。']
  ]],
  ['航行偏好', [
    ['交互音效 / 星海氛围音', '分别开关按钮反馈音效与背景音乐。'],
    ['精简动效 / 振动反馈', '减少星空、骰子和动态头像等动效，或在支持的设备上开关振动。'],
    ['游戏规则 / 新手指引 / 帮助', '查看宝箱概率和操作规则、打开新手引导，或返回这里查找按钮说明。'],
    ['关闭 / 返回设置', '关闭当前面板或返回航行偏好。桌面端也可以用 Esc 关闭普通面板。']
  ]]
];

function gameHelp() {
  const sections = HELP_SECTIONS.map(([title, items], index) => `<details class="game-help-section" ${index===0?'open':''}>
    <summary>${esc(title)}</summary>
    <dl>${items.map(([button, description]) => `<div><dt>${esc(button)}</dt><dd>${esc(description)}</dd></div>`).join('')}</dl>
  </details>`).join('');
  show('help','帮助','按页面查看按钮功能与操作方式',`<p><button class="secondary" type="button" data-action="contact-admin">联系管理员</button></p><div class="game-help-sections">${sections}</div>
    <div class="actions"><button class="secondary" data-action="settings">返回设置</button></div>`);
}

function settings(){show('settings','航行偏好','声音、动画与账号体验',`${[['sound','交互音效'],['music','星海氛围音'],['reduced','精简动效'],['vibrate','振动反馈']].map(([k,t])=>`<div class="setting-row"><span>${t}${k==='vibrate'&&!('vibrate'in navigator)?'（设备不支持）':''}</span><button class="toggle ${state.prefs[k]?'on':''}" role="switch" aria-checked="${!!state.prefs[k]}" aria-label="${t}" data-setting="${k}" ${k==='vibrate'&&!('vibrate'in navigator)?'disabled':''}></button></div>`).join('')}<div class="actions"><button class="secondary" data-action="rules">游戏规则</button><button class="secondary" data-action="guide">新手指引</button><button class="secondary" data-action="help">帮助</button></div>`,true)}
function profile(){show('profile','星海旅人','每一个创意，都来自一次好奇的探索。',`<div class="reward-row"><div class="reward-item">${icon('book')}<strong>${Object.keys(state.owned).length} 种卡牌</strong></div><div class="reward-item">${icon('cards')}<strong>${state.ideas.length} 个创意</strong></div></div><button class="primary" data-action="works">我的创意作品</button><button class="secondary" data-action="settings" style="margin-left:20px">航行偏好</button>`,true)}
function works(){show('works','我的创意作品',`已保存 ${state.ideas.length} 个 Idea`,state.ideas.length?state.ideas.map(x=>`<div class="work-row"><div><strong>${esc(x.name)}</strong><p class="subtitle" style="font-size:17px">${esc(x.experience)}</p></div><button class="secondary" data-work="${x.id}">查看创意</button></div>`).join(''):'<p class="empty-message">还没有保存的创意。前往搭建工作台，创造你的第一款游戏。</p><button class="primary" data-action="fusion">开始创作</button>')}
function share(kind){const c=CARDS[lastCard],data=kind==='idea'?{kind,idea:currentIdea}:{kind,id:c.id},payload=btoa(unescape(encodeURIComponent(JSON.stringify({...data,at:Date.now()}))));const url=new URL(location.href);url.hash='share='+payload;show('share','把灵感带给朋友','复制链接，邀请朋友查看',`<div class="share-layout"><div class="poster"><span class="eyebrow">STELLAR INSPIRATION</span><h3>${kind==='idea'?esc(currentIdea.name):'星际灵感局'}</h3>${kind==='idea'?`<p class="subtitle">${esc(currentIdea.experience)}</p><div class="mini-cards" style="flex-wrap:wrap;justify-content:center">${currentIdea.cards.map(id=>customDisplayCard(CARDS[id],'',false,undefined,ideaCustomContent(currentIdea))).join('')}</div>`:card(c)}<p>星海旅人的灵感分享</p></div><div><h3 style="font-size:38px">让朋友看见新的可能</h3><p class="subtitle">复制链接，或在本页预览接收体验。<br>分享不会消耗或转移你的原卡。</p><input class="share-link" id="shareLink" aria-label="分享链接" readonly value="${esc(url.href)}"><div class="actions"><button class="primary" data-action="copy-link">复制链接</button><button class="secondary" data-action="preview-receive">预览接收</button></div><p class="subtitle" style="font-size:16px">分享链接可在同一网站打开。</p></div></div>`);$('#shareLink').dataset.payload=payload}
function receive(payload){try{const data=JSON.parse(decodeURIComponent(escape(atob(payload))));if(!data.at||Date.now()-data.at>7*86400000)throw Error('expired');if(data.kind==='idea'){if(!Array.isArray(data.idea?.cards)||data.idea.cards.length!==4||data.idea.cards.some((id,i)=>!CARDS[id]||CARDS[id].type!==i)||!Array.isArray(data.idea.sections)||data.idea.sections.length!==4)throw Error();currentIdea=data.idea;ideaPage(data.idea);return toast('正在查看好友分享的创意')}if(data.kind!=='card'||!CARDS[data.id])throw Error();lastCard=data.id;const c=CARDS[data.id],got=state.received.includes(payload);show('receive','来自朋友的灵感',`分享有效期 7 天 · ${got?'你已收藏过此分享':'可添加至你的本地仓库'}`,`<div class="detail-layout">${card(c)}<div class="detail-copy"><span class="badge">${TYPES[c.type]}</span><h3>${c.name}</h3><p class="subtitle">${c.desc}</p><button class="primary" data-action="receive-card" ${got?'disabled':''}>${got?'已领取':'领取并收藏'}</button><button class="secondary" data-action="warehouse" style="margin-left:20px">前往仓库</button><input type="hidden" id="receivePayload" value="${esc(payload)}"></div></div>`)}catch(e){show('expired',e.message==='expired'?'分享链接已失效':'无法读取此分享','请向朋友索取新的链接。','<p class="subtitle">你仍然可以回到地图，探索自己的灵感世界。</p><button class="primary" data-action="close">返回地图</button>',true)}}
const GUIDES=[['骰子是探索的起点','每天通过签到和任务补充骰子，库存会显示在顶部。','dice'],['摇出你的下一步','点击摇骰子，消耗 1 个骰子；结果揭晓后棋子沿矩形地图顺时针移动。','ship'],['每一格都有新发现','不同等级的宝箱格、事件点和任务点，组成无限循环的星海航线。','gift'],['遇见第一份灵感','在卡池使用抽卡机会，翻开你的新卡牌。重复卡牌会增加拥有数量。','cards'],['收藏与图鉴','仓库管理已拥有的卡牌；图鉴展示全卡池与收集进度。未解锁卡牌保留神秘感。','book'],['让四种灵感相遇','在搭建工作台组合四类卡牌，生成、保存和分享一个游戏 Idea，原卡不会被消耗。','cards']];
function guide(){const[t,d,ic]=GUIDES[guideStep];show('guide','星海探索指南',`${guideStep+1} / 6`, `<div class="guide-step"><div class="event-art">${icon(ic)}</div><h3>${t}</h3><p>${d}</p><div class="guide-dots">${GUIDES.map((_,i)=>`<i class="${i===guideStep?'active':''}"></i>`).join('')}</div><div class="actions" style="justify-content:center">${guideStep?'<button class="secondary" data-action="guide-prev">上一步</button>':'<button class="secondary" data-action="close">跳过</button>'}<button class="primary" data-action="guide-next">${guideStep===5?'开始旅程':'下一步'}</button></div></div>`,true)}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function roll(){if(busy)return;if(!state.dice){tasks();toast('骰子不足，签到或完成任务补充');return}busy=true;state.dice--;state.daily.rolls++;update();$('#cube').classList.add('rolling');$('#diceHelp').textContent='正在寻找下一份灵感…';await delay(state.prefs.reduced?80:900);const result=Math.floor(Math.random()*6)+1;$('#cube').classList.remove('rolling');const poses={1:[0,0],2:[0,-90],3:[-90,0],4:[0,90],5:[90,0],6:[0,180]};$('#cube').style.transform=`rotateX(${poses[result][0]}deg) rotateY(${poses[result][1]}deg)`;$('#diceHelp').textContent=`掷出 ${result} 点，前进 ${result} 格`;tone();await delay(state.prefs.reduced?60:500);for(let i=0;i<result;i++){state.pos=(state.pos+1)%coords.length;movePawn();if(state.prefs.vibrate&&navigator.vibrate)navigator.vibrate(16);await delay(state.prefs.reduced?60:180)}busy=false;save();update();$(`[data-tile="${state.pos}"]`).classList.add('landed');settle(tileType(state.pos))}
function settle(type){if(type==='event'){show('event','星际岔路','一座陌生的信标发出了求助讯号。',`<div class="event-art">${icon('ship')}</div><p class="subtitle">一段失落的游戏记忆正等待修复，你决定如何回应？</p><button class="primary choice" data-event="ticket">协助修复 · 获得 1 次抽卡机会</button><button class="secondary choice" data-action="fusion">记录灵感 · 前往搭建</button>`,true)}else if(type==='reward'||type==='start'){state.dice+=2;update();show('reward',type==='start'?'新一圈，新的可能':'旅途补给已抵达','奖励已到账，确认不会重复领取',`<div class="reward-row"><div class="reward-item">${icon('dice')}<strong>骰子 +2</strong></div></div><button class="primary" data-action="close" style="width:100%">收下，继续旅程</button>`,true)}else if(type==='draw'){const c=lootCard('稀有');save();update();lootPage([c])}else{update();toast('平稳航行 · 继续探索标签卡牌')}}
const actions={roll,close,tasks,settings,help:gameHelp,profile,works,draw:drawPage,pull,fusion,synthesize,warehouse:()=>{filter=-1;query='';library('warehouse')},dex:()=>{filter=-1;query='';library('dex')},prev:()=>{previewPage--;update()},next:()=>{previewPage++;update()},locked:()=>toast('尚未解锁 · 探索地图并抽卡后发现'), 'clear-search':()=>{query='';filter=-1;$('#search').value='';library()},'last-detail':()=>detail(lastCard),'add-fusion':()=>{state.slots[CARDS[lastCard].type]=lastCard;activeType=CARDS[lastCard].type;save();fusion();toast('已填入对应类型卡槽')},favorite:()=>{state.favorites.includes(lastCard)?state.favorites=state.favorites.filter(id=>id!==lastCard):state.favorites.push(lastCard);save();detail(lastCard)},'clear-slots':()=>show('confirm','清空当前组合？','你拥有的卡牌会继续保留在仓库中。','<div class="actions"><button class="secondary" data-action="fusion">取消</button><button class="primary" data-action="confirm-clear">确认清空</button></div>',true),'confirm-clear':()=>{state.slots=[null,null,null,null];save();fusion()},'save-idea':()=>{if(!currentIdea)return;if(state.ideas.some(i=>i.id===currentIdea.id))return toast('该创意已保存');state.ideas.unshift(currentIdea);save();toast('创意已保存，可在个人中心查看')},'edit-idea':()=>{state.slots=[...currentIdea.cards];save();fusion()},'share-card':()=>share('card'),'share-idea':()=>share('idea'),'copy-link':async()=>{let input=$('#shareLink');try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(input.value);toast('分享链接已复制')}catch{input.select();try{if(!document.execCommand('copy'))throw Error();toast('分享链接已复制')}catch{toast('请长按或手动复制已选中的链接')}}},'preview-receive':()=>receive($('#shareLink').dataset.payload),'receive-card':()=>{const payload=$('#receivePayload').value;if(state.received.includes(payload))return toast('该分享已领取');state.received.push(payload);state.owned[lastCard]=(state.owned[lastCard]||0)+1;save();receive(payload);update();toast('卡牌已加入仓库')},sign:()=>{if(state.daily.signed)return;state.daily.signed=true;state.dice+=3;save();tasks();update();toast('签到成功 · 骰子 +3')},guide:()=>{guideStep=0;guide()},'guide-next':()=>guideStep===5?close():(guideStep++,guide()),'guide-prev':()=>{guideStep=Math.max(0,guideStep-1);guide()},mail:()=>show('mail','星际来信','探索者，欢迎来到星际灵感局。',`<div class="event-art">${icon('mail')}</div><p class="subtitle">这里的每张卡牌，都是一场游戏的起点。<br>从摇一次骰子开始，把好奇心变成你的下一个创意。</p><button class="primary" data-action="close">开始探索</button>`,true),rules:()=>show('rules','游戏规则','从探索到创造的灵感循环',`<p class="subtitle">1. 每次摇骰子消耗 1 个库存骰子，顺时针逐格前进。<br>2. 宝箱格获得标签卡牌，事件格可选择奖励，奖励格提供补给。<br>3. 宝箱格开启后获得标签卡牌；重复卡牌增加拥有数量。<br>4. 四类卡牌各选择一张即可合成，不消耗原卡。<br>5. 每日签到与任务补充资源，创意可保存和分享。</p><button class="primary" data-action="close">明白了</button>`,true)};
document.addEventListener('click',e=>{let b=e.target.closest('button');if(b){tone();if(b.disabled)return;if(b.dataset.remove!==undefined){state.slots[+b.dataset.remove]=null;save();fusion();return}if(b.dataset.pick!==undefined){const c=CARDS[+b.dataset.pick];if(c.type!==activeType)return toast('卡牌类型不匹配，请选择对应类别');state.slots[activeType]=c.id;save();fusion();return}if(b.dataset.card!==undefined&&!b.closest('.fusion-slot')){detail(+b.dataset.card);return}if(b.dataset.filter!==undefined){filter=+b.dataset.filter;library();return}if(b.dataset.setting){let k=b.dataset.setting;state.prefs[k]=!state.prefs[k];if(k==='music')music();update();settings();return}if(b.dataset.claim!==undefined){let i=+b.dataset.claim,limits=[3,1,1],v=[state.daily.rolls,state.daily.draws,state.daily.fusions][i];if(state.daily.claimed.includes(i)||v<limits[i])return;state.daily.claimed.push(i);if(i===0)state.dice+=2;if(i===1)state.dice+=2;if(i===2)state.tickets++;save();tasks();update();toast('任务奖励已到账');return}if(b.dataset.event){if(modalName!=='event')return;if(b.dataset.event==='ticket')state.tickets++;else state.dice++;update();show('event-complete','信标再次亮起','事件已结算，奖励已到账',`<div class="event-art">${icon('dice')}</div><p class="subtitle">${b.dataset.event==='ticket'?'获得 1 次抽卡机会':'获得 1 个骰子'}</p><button class="primary" data-action="close">继续旅程</button>`,true);return}if(b.dataset.work){const idea=state.ideas.find(i=>i.id===+b.dataset.work);if(idea)ideaPage(idea);return}if(b.dataset.tile!==undefined){toast(`第 ${+b.dataset.tile+1} 格 · ${ {start:'炫彩宝箱：停靠必得稀有卡',task:'社区任务格：前往论坛点赞或评论，完成后在每日任务领取奖励',normal:'普通宝箱格：获得标签卡牌',event:'随机事件：选择你的回应',reward:'高级宝箱格：获得标签卡牌',draw:'稀有宝箱格：获得标签卡牌'}[tileType(+b.dataset.tile)]}`);return}if(b.dataset.action){actions[b.dataset.action]?.();return}}let slot=e.target.closest('[data-slot]');if(slot){activeType=+slot.dataset.slot;fusion()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sort')?.getAttribute('aria-expanded')==='true'){setCardSortOpen(false,true);return}if(e.key==='Escape'&&modalName)close();if(e.key==='Enter'&&e.target.matches('[data-slot]')){activeType=+e.target.dataset.slot;fusion()}if(e.key==='Tab'&&modalName){const a=$$('.dialog button:not(:disabled),.dialog input,.dialog select,.dialog [tabindex="0"]').filter(element=>!element.closest('[hidden]'));if(!a.length)return;let first=a[0],last=a.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
function fit(){const vv=window.visualViewport;document.documentElement.style.setProperty('--scale',Math.min((vv?.width||innerWidth)/1920,(vv?.height||innerHeight)/1080));}window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);fit();
function sky() {
  const game = $('#game');
  const canvas = $('#stars');
  const size = canvas.width;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // The square covers the game's diagonal throughout the complete rotation.
  function sizeStarfield() {
    canvas.style.width = `${Math.ceil(Math.hypot(game.offsetWidth, game.offsetHeight)) + 2}px`;
  }
  sizeStarfield();
  new ResizeObserver(sizeStarfield).observe(game);

  let seed = 4812;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 1000; i++) {
    const x = random() * size;
    const y = random() * size;
    const radius = random() * 1.25 + .25;
    const color = i % 3 ? '153,188,255' : '212,203,255';
    ctx.fillStyle = `rgba(${color},${random() * .6 + .12})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (i % 75 !== 0) continue;

    const glow = ctx.createRadialGradient(x, y, 0, x, y, 17);
    glow.addColorStop(0, '#d9eeff99');
    glow.addColorStop(.12, '#8cbcff55');
    glow.addColorStop(1, '#71b7ff00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 17, y - 17, 34, 34);
    ctx.strokeStyle = '#b3dbff88';
    ctx.lineWidth = .55;
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 7, y);
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x, y + 7);
    ctx.stroke();
  }
}
function syncBackgroundMotion() {
  document.documentElement.classList.toggle('background-motion-paused', document.hidden);
}
document.addEventListener('visibilitychange', syncBackgroundMotion);
syncBackgroundMotion();
hydrate();sky();window.renderStellarDice($('#cube'));renderBoard();update();if(state.prefs.music)music();if(location.hash.startsWith('#share='))receive(location.hash.slice(7));window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#share='))receive(location.hash.slice(7))});
