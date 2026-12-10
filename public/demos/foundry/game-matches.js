'use strict';
const REFERENCE_TYPES=['世界观','美术风格','核心玩法','特色机制','互动方式'];
const normalizeReference=s=>String(s||'').normalize('NFKC').replace(/[\s·：:—\-]/g,'').toLowerCase();
const referenceAlias=s=>normalizeReference(s==='道德设定'?'道德抉择':s);
// 只在所有已选基础卡牌都存在于游戏的对应类别标签时，才认定为相近游戏。
// 自定义卡由玩家填写、没有标准化游戏标签，因此不纳入相似性筛选。
function matchReferenceGames(ids){
  const selected=[...new Set((Array.isArray(ids)?ids:[]).map(Number))].map(id=>CARDS[id]).filter(c=>c&&c.type<5);
  if(!selected.length)return [];
  return GAME_REFERENCES.filter(game=>selected.every(card=>(game.tags[card.type]||[]).some(tag=>referenceAlias(tag)===referenceAlias(card.name))))
    .map(game=>({game,matched:selected,count:selected.length,full:true}))
    .sort((a,b)=>a.game.sourceRow-b.game.sourceRow);
}
function referencePicture(game){
  if(game.image)return `<img class="reference-image" src="${esc(game.image)}" alt="${esc(game.name)}宣传海报" loading="lazy">`;
  return '<div class="reference-illustration"><span>暂无海报</span></div>';
}
function referencePanel(idea,page=0){
  const matches=matchReferenceGames(idea?.cards||[]);
  if(!matches.length){return `<section class="reference-panel empty-reference"><span class="eyebrow">GAME REFERENCES</span><h3>相近游戏参考</h3><div class="reference-empty-star">✦</div><h4>这组灵感，等待你的新解法</h4><p>目前没有游戏包含本次搭建的全部基础标签。你仍可保存和发布原创游戏创意。</p><small>筛选规则：所选世界观、美术风格、核心玩法、特色机制、互动方式的每一张卡牌，都必须包含在同一款游戏的对应标签中。自定义内容不参与匹配。</small></section>`}
  const index=((page%matches.length)+matches.length)%matches.length;
  const {game,matched}=matches[index];
  return `<section class="reference-panel" data-reference-index="${index}">
    <div class="reference-heading"><div><span class="eyebrow">GAME REFERENCES</span><h3>相近游戏参考</h3></div><span class="reference-level">${matched.length}/${matched.length} 张基础卡牌匹配</span></div>
    <div class="reference-cover">${referencePicture(game)}<span class="reference-cover-label">游戏宣传海报</span></div>
    <div class="reference-game-title"><h4>${esc(game.name)}</h4><span>全部所选标签匹配</span></div>
    <p class="reference-description">${esc(game.description)}</p>
    <div class="reference-matched">${matched.map(c=>`<span>✓ ${esc(c.name)}</span>`).join('')}</div>
    <div class="reference-navigation">
      <button class="secondary" data-reference-step="-1" aria-label="上一款相近游戏" ${matches.length===1?'disabled':''}>‹</button>
      <span>${index+1} / ${matches.length} 款相近游戏</span>
      <button class="secondary" data-reference-step="1" aria-label="下一款相近游戏" ${matches.length===1?'disabled':''}>›</button>
    </div>
    <div class="reference-meta"><button class="text-button" data-reference-game="${game.id}">查看游戏资料 ›</button></div>
    <p class="reference-footnote">参考游戏仅供灵感对照；原创搭建可以正常保存、编辑和发布。</p>
  </section>`;
}
const priorIdeaPageReferences=ideaPage;
ideaPage=function(idea=currentIdea){
  priorIdeaPageReferences(idea);
  const dialog=$('.dialog'),layout=$('.result-layout');
  if(!dialog||!layout)return;
  dialog.classList.add('has-game-reference');layout.classList.add('reference-result-layout');
  layout.children[0].classList.add('idea-editor');layout.children[1].outerHTML=referencePanel(idea);
  const custom=ideaCustomContent(idea);
  if(custom)layout.children[0].querySelector('.mini-cards')?.insertAdjacentHTML('afterend',`<section class="custom-result" aria-label="本次搭建的自定义内容"><h3>自定义灵感</h3><p>${esc(custom)}</p></section>`);
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('button[data-reference-step]');
  if(!btn||btn.disabled)return;
  event.preventDefault();event.stopImmediatePropagation();
  // 翻页前先同步用户正在编辑的作品信息，确保按钮不会清空文本框。
  if(typeof syncIdea==='function')syncIdea();
  const panel=document.querySelector('.reference-panel');if(!panel||!currentIdea)return;
  panel.outerHTML=referencePanel(currentIdea,Number(panel.dataset.referenceIndex||0)+Number(btn.dataset.referenceStep));
},true);
const priorFusionReferences=fusion;
fusion=function(){priorFusionReferences();$('.dialog-head').insertAdjacentHTML('beforeend','<button class="secondary example-preset" data-action="load-cyberpunk-example">装入《赛博朋克 2077》示例卡组</button>')};
const CYBERPUNK_EXAMPLE_CODES=['T10','A02','G01','S01','I01'];
function ensureCyberpunkExample(){for(const code of CYBERPUNK_EXAMPLE_CODES){const c=CARDS.find(c=>c.code===code);if(!c)throw Error('Missing example card '+code);state.owned[c.id]=Math.max(1,state.owned[c.id]||0);state.nativeOwned[c.id]=Math.max(1,state.nativeOwned[c.id]||0)}state.referenceExampleSeeded=true;save()}
if(!state.referenceExampleSeeded)ensureCyberpunkExample();
actions['load-cyberpunk-example']=()=>{ensureCyberpunkExample();state.slots=[...CYBERPUNK_EXAMPLE_CODES.map(code=>CARDS.find(c=>c.code===code).id),null];activeType=0;save();update();fusion();toast('示例卡组已装入，点击“完成搭建”查看相近游戏')};
actions.fusion=fusion;
actions['back-reference-result']=()=>ideaPage(currentIdea);
document.addEventListener('click',e=>{const button=e.target.closest('button[data-reference-game]');if(!button)return;syncIdea();const game=GAME_REFERENCES.find(g=>g.id===button.dataset.referenceGame);if(!game)return;show('reference-game','参考游戏档案','查看游戏介绍与相关标签',`<div class="reference-detail"><div class="reference-detail-art">${referencePicture(game)}</div><div><span class="eyebrow">GAME PROFILE</span><h3>${esc(game.name)}</h3><p class="subtitle">${esc(game.description)}</p><div class="reference-all-tags">${game.tags.map((tags,i)=>`<p><strong>${REFERENCE_TYPES[i]}</strong><span>${esc(tags.join(' / ')||'暂无标签')}</span></p>`).join('')}</div>${game.url?`<a class="reference-source-link" href="${esc(game.url)}" target="_blank" rel="noopener noreferrer">查看官方 / 商店资料 ↗</a>`:''}</div></div><div class="actions"><button class="primary" data-action="back-reference-result">返回搭建结果</button></div>`)});
update();
