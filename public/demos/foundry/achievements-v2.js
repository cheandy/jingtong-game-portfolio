'use strict';
// 2026 新版 21 项成就：独立统计，不重用旧成就领取记录。
const ACHIEVEMENTS_V2 = AchievementRules.definitions;
const ACH_OLD_TITLES=['灵感收藏家','星海博物学家','游戏造物者','共创新星'];
function achievementStatsV2(){
 state.achievementStatsV2 ??= AchievementRules.legacyStats(state,CARDS,ownPost14);
 return state.achievementStatsV2;
}
const st=achievementStatsV2();
if(!state.achievementV2Migrated){
 state.titles14=(state.titles14||[]).filter(t=>!ACH_OLD_TITLES.includes(t));
 if(ACH_OLD_TITLES.includes(state.player14?.title))state.player14.title='';
 state.achievementV2Migrated=true;save();
}
function achievementValueV2(a){return AchievementRules.value(a,state,CARDS,achievementStatsV2())}
function achievementReadyV2(a){return achievementValueV2(a)>=a.need}
function achievementClaimed14(id){return (state.achievementClaimsV2||[]).includes(id)}
function hasPendingAchievementRewards(){return ACHIEVEMENTS_V2.some(a=>achievementReadyV2(a)&&!achievementClaimed14(a.id))}
function claimAchievement14(id){const a=ACHIEVEMENTS_V2.find(a=>a.id===id);if(!a||!achievementReadyV2(a)||achievementClaimed14(id))return;
 state.achievementClaimsV2??=[];
 state.achievementClaimsV2.push(id);
 if(a.dice)state.dice+=a.dice;
 if(a.custom){const custom=CARDS.find(c=>c.type===5);if(custom){state.owned[custom.id]=(state.owned[custom.id]||0)+a.custom;state.nativeOwned[custom.id]=(state.nativeOwned[custom.id]||0)+a.custom}}
 if(a.title){state.titles14??=[];if(!state.titles14.includes(a.title))state.titles14.push(a.title)}
 save();update();patchAchievementClaim(a.id);toast('已领取成就奖励：'+a.name);
}
function patchAchievementClaim(id){
 const btn=document.querySelector(`.dialog button[data-achievement14="${CSS.escape(id)}"]`);
 if(!btn)return;
 btn.disabled=true;
 btn.textContent='已领取';
 const row=btn.closest('.task-row');
 if(row){
  row.dataset.polState='claimed';
  row.classList.add('pol-state-claimed');
  const medal=row.querySelector('.pol-medal');
  if(medal)medal.dataset.state='claimed';
 }
 const dialog=btn.closest('.dialog');
 if(dialog&&typeof window.polishSyncAchievement==='function')window.polishSyncAchievement(dialog);
}
function achievements14(){const groups=['棋盘成就','收集成就','创作成就','社交成就','隐藏成就'];const body=groups.map(group=>`<h3 class="section-title14">${group}</h3>`+ACHIEVEMENTS_V2.filter(a=>a.group===group).map(a=>{
 const ready=achievementReadyV2(a),claimed=achievementClaimed14(a.id),hidden=a.hidden&&!ready&&!claimed;
 const label=hidden?'???':a.name;
 const cond=hidden?'隐藏条件待发现':a.condition;
 const progress=hidden?'?? / ??':`${Math.min(achievementValueV2(a),a.need)} / ${a.need}`;
 const reward=hidden?'???':`${a.dice?`骰子 +${a.dice}`:''}${a.custom?`自定义卡 +${a.custom}`:''}${a.title?`称号「${esc(a.title)}」`:''}`;
 return `<div class="task-row task-row14 ach-row-v2"><div class="task-main14"><strong class="task-title14">${label}：${cond}</strong><small class="task-copy14">${esc(hidden?a.hint:a.description)}</small></div><span class="task-progress14">${progress}</span><span class="task-rewards14">${reward}</span><button type="button" class="secondary" data-achievement14="${a.id}" ${ready&&!claimed?'':'disabled'}>${claimed?'已领取':ready?'已完成':'未完成'}</button></div>`
 }).join('')).join('');show('achievements14','成就','完成指定条件，领取骰子、自定义卡与可佩戴称号',body,false)}
actions.achievements=achievements14;
// 仅记录用户确实完成的行为。原始 track14 仍保留原有统计和保存。
const originalTrackV2=track14;
track14=function(event,details={}){
 const s=achievementStatsV2();
 if(event==='landing'){
  s.rolls++;const day=today();s.dailyRolls[day]=(s.dailyRolls[day]||0)+1;s.maxDailyRolls=Math.max(s.maxDailyRolls,s.dailyRolls[day]);
  if(details.type==='event')s.events++;
  if(Number.isFinite(+details.result)&&Number.isFinite(+details.position)&&((+details.position-(+details.result)+40)%40)+(+details.result)>=40)s.loops++;
 }
 if(event==='chest'){s.chests++;s.firstCard=1;if(details.rarity==='稀有')s.firstRare=1}
 if(event==='creation'){
  s.builds=1;const ids=Array.isArray(details.cards)?details.cards.map(Number):[];
  const signature=[...new Set(ids)].sort((a,b)=>a-b).join(',');
  if(signature&&!s.distinctBuilds.includes(signature))s.distinctBuilds.push(signature);
  if([0,1,2,3,4].every(t=>ids.some(id=>CARDS[id]?.type===t)))s.fiveTypesBuild=1;
  if(Number(currentIdea?.cost)===PLAN.budget)s.budgetHit=1;
 }
 if(event==='publish')s.published=1;
 if(event==='share'&&details.kind==='card')s.shares++;
 if(event==='like'){const post=findForumPost14(details.work);if(post?.liked&&!ownPost14(post)&&!s.likedPosts.includes(post.id))s.likedPosts.push(post.id)}
 if(event==='comment'){const post=findForumPost14(details.work);if(post&&!ownPost14(post)&&!s.commentedPosts.includes(post.id))s.commentedPosts.push(post.id)}
 originalTrackV2(event,details);
};
// 点击作品的“查看作品”才计入浏览；只打开论坛列表不计数。
const originalForumV2=forum;
forum=function(){originalForumV2();document.querySelectorAll('.forum-feed article.post').forEach(article=>{
 const postId=article.querySelector('[data-like14]')?.dataset.like14;
 if(!postId||article.querySelector('[data-achievement-view]'))return;
 const line=article.querySelector('.post-controls');if(line){const b=document.createElement('button');b.type='button';b.className='secondary';b.dataset.achievementView=postId;b.textContent='查看作品';line.prepend(b)}
})};
actions.forum=openForum14;
let forumDetailPost;
let forumDetailScroll = 0;
let forumGalleryScroll = 0;
let forumGalleryCardId;

function cardsForForumWork(post) {
 return Array.isArray(post.cards) ? post.cards.map(id=>CARDS[id]).filter(c=>Number.isInteger(c?.id)) : [];
}

function forumWorkCards(post) {
 const cards = cardsForForumWork(post);
 if (!cards.length) return '<div class="forum-work-showcase"><section class="forum-work-cards" aria-labelledby="forum-work-cards-title"><h3 id="forum-work-cards-title">使用的卡牌</h3><p class="subtitle">暂无卡牌信息</p></section></div>';
 const names = cards.map(c=>esc(c.name)).join(' · ');
 const preview = cards.slice(0,5).map((c,index)=>`<li style="--pile-layer:${index}">${card(c,'showcase',false,0)}</li>`).join('');
 const custom = cards.some(c=>c.type===5)&&post.customContent
   ? `<p class="forum-card-custom"><strong>自定义灵感</strong> ${esc(post.customContent)}</p>` : '';
 const posters = matchReferenceGames(cards.map(c=>c.id)).filter(({game})=>game.image)
   .map(({game})=>`<li>${referencePicture(game)}<div class="forum-poster-copy"><h4>${esc(game.name)}</h4><p>${esc(game.description || '')}</p></div></li>`).join('');
 const references = posters
   ? `<section class="forum-work-posters" aria-labelledby="forum-work-posters-title"><h3 id="forum-work-posters-title">相近游戏</h3><ul class="forum-poster-list" role="list">${posters}</ul></section>` : '';
 return `<div class="forum-work-showcase"><section class="forum-work-cards" aria-labelledby="forum-work-cards-title"><div class="forum-work-card-heading"><h3 id="forum-work-cards-title">使用的卡牌</h3><button type="button" class="forum-gallery-trigger" data-forum-open-cards aria-haspopup="dialog">展示卡牌</button></div><p class="forum-card-names">${names}</p><ul class="forum-card-pile" data-forum-open-cards aria-hidden="true">${preview}</ul>${custom}</section>${references}</div>`;
}

function showForumWorkDetail(post) {
 forumDetailPost = post;
 const id = esc(post.id);
 const count = post.commentCount ?? post.comments?.length ?? 0;
 const interaction = `<div class="actions forum-work-actions"><div class="forum-work-reactions" role="group" aria-label="作品互动"><button type="button" class="secondary" data-like14="${id}" aria-pressed="${!!post.liked}">${post.liked?'已赞':'点赞'} ${post.likes||0}</button><button type="button" class="secondary" data-forum-work-comments="${id}">评论 ${count}</button></div><button class="secondary" data-action="forum">返回论坛</button></div>`;
 show('achievement-post-view','作品详情',esc(post.name),`<p class="subtitle">${esc(post.intro||'暂无简介')}</p>${forumAuthor14(post)}${forumWorkCards(post)}${interaction}`,true);
}

function returnToForumWorkDetail(focusSelector) {
 const latest = findForumPost14(forumDetailPost.id) || forumDetailPost;
 showForumWorkDetail(latest);
 $('.dialog').scrollTop = forumDetailScroll;
 $(focusSelector)?.focus({preventScroll:true});
}

function showForumCardGallery(returning = false) {
 if (!forumDetailPost || modalName !== (returning ? 'forum-work-card-detail' : 'achievement-post-view')) return;
 const cards = cardsForForumWork(forumDetailPost);
 if (!cards.length) return;
 if (!returning) forumDetailScroll = $('.dialog').scrollTop;
 const items = cards.map(c=>`<li>${card(c,'forum-gallery',false,0)}<p>${esc(c.name)}</p></li>`).join('');
 show('forum-work-gallery','作品卡牌',esc(forumDetailPost.name),`<ul class="forum-card-gallery" role="list">${items}</ul><div class="actions"><button class="secondary" data-action="close">返回作品详情</button></div>`);
 if (returning) {
  $('.dialog').scrollTop = forumGalleryScroll;
  $(`[data-forum-card-id="${forumGalleryCardId}"]`)?.focus({preventScroll:true});
 }
}

function showForumCardDetail(id) {
 if (modalName !== 'forum-work-gallery' || !forumDetailPost) return;
 const c = cardsForForumWork(forumDetailPost).find(card => card.id === id);
 if (!c) return;
 forumGalleryScroll = $('.dialog').scrollTop;
 forumGalleryCardId = id;
 const tags = c.tags.split(/[、，,]/).filter(Boolean).map(tag=>`<span>${esc(tag)}</span>`).join('');
 const custom = c.type===5 && forumDetailPost.customContent
   ? `<p class="community-note">${esc(forumDetailPost.customContent)}</p>` : '';
 show('forum-work-card-detail','卡牌详情',`卡牌编号 ${esc(c.code)}`,`<div class="detail-layout card-detail-reveal">
   <div class="card-detail-frame">${card(c,'detail',false,0)}</div>
   <div class="detail-copy"><div class="card-detail-info">
     <span class="badge">${esc(TYPES[c.type])}</span><span class="badge">${esc(c.rarity)}</span>
     <h3>${esc(c.name)}</h3><p class="subtitle">${esc(c.desc)}</p><div class="tags">${tags}</div>
   </div>${custom}<div class="actions"><button type="button" class="secondary" data-action="close">返回作品卡牌</button></div></div>
 </div>`);
 wireCardMotion(c);
}

const closeBeforeForumGallery = close;
close = function() {
 if (modalName === 'forum-work-card-detail' && forumDetailPost) return showForumCardGallery(true);
 if (modalName !== 'forum-work-gallery' || !forumDetailPost) return closeBeforeForumGallery();
 returnToForumWorkDetail('button[data-forum-open-cards]');
};
actions.close = close;

document.addEventListener('click',e=>{
 if(e.target.closest('[data-forum-open-cards]')){showForumCardGallery();return;}
 const galleryCard = e.target.closest('button[data-forum-card-id]');
 if (galleryCard) { showForumCardDetail(Number(galleryCard.dataset.forumCardId)); return; }
 const commentButton=e.target.closest('button[data-forum-work-comments]');
 if(commentButton){
  if(commentButton.disabled)return;
  forumDetailScroll=$('.dialog').scrollTop;
  reply14=null;
  void openForumThread14(commentButton.dataset.forumWorkComments,()=>returnToForumWorkDetail('button[data-forum-work-comments]'));
  return;
 }
 const b=e.target.closest('[data-achievement-view]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const post=findForumPost14(b.dataset.achievementView);if(!post)return;
 b.disabled=true;
 void forumApi14('/detail?work='+encodeURIComponent(post.publicId)).then(({post:latest})=>{
  if(!b.isConnected||modalName!=='forum')return;
  updatePublicPost14(post.publicId,latest);
  const s=achievementStatsV2();
  if(!s.viewedPosts.includes(post.id)){s.viewedPosts.push(post.id);save();update()}
  showForumWorkDetail(findForumPost14(post.id));
  if(latest.commentCount)void requestForumThread14(post.publicId).catch(() => {});
 }).catch(error=>{if(b.isConnected){toast(error.message);openForum14()}})
   .finally(()=>{b.disabled=false;});
},true);
// 避免已拆分任务页调用旧成就后门；成就系统现在只通过新的 21 项领取。
actions.achievement=achievements14;
updateTaskRewardBadge();
