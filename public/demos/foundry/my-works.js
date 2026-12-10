// 个人中心：同时展示已保存与已发布的游戏作品。
'use strict';
function myPublishedWorks16(){
  return (Array.isArray(state.forum)?state.forum:[]).filter(p=>p&&typeof p.id==='string'&&!p.id.startsWith('seed')&&ownPost14(p));
}
function myWorks16(){
  const saved=Array.isArray(state.ideas)?state.ideas:[];
  const published=myPublishedWorks16(), publishedById=new Map(published.map(p=>[p.id,p]));
  const combined=saved.map(idea=>({idea,post:publishedById.get('work'+idea.id)||null}));
  const savedPostIds=new Set(saved.map(i=>'work'+i.id));
  published.filter(p=>!savedPostIds.has(p.id)).forEach(post=>combined.push({idea:null,post}));
  combined.sort((a,b)=>{
    const time=x=>x.post&&Number.isFinite(Number(x.post.at))?Number(x.post.at):Number(x.idea?.id)||0;
    return time(b)-time(a);
  });
  return {saved,published,combined};
}
works=function(){
  const {saved,published,combined}=myWorks16();
  const list=combined.map(({idea,post})=>{
    const title=idea?.name||post?.name||'未命名游戏';
    const desc=idea?.intro||post?.intro||idea?.experience||'';
    const status=idea&&post?'已保存 · 已发布':post?'已发布':'已保存';
    const action=idea?`data-work="${esc(idea.id)}"`:`data-my-published16="${esc(post.id)}"`;
    return `<div class="work-row my-work-row16"><div class="my-work-copy16"><strong>${esc(title)}</strong><span class="my-work-status16">${status}</span><p class="subtitle my-work-description16">${esc(desc)}</p></div><button class="secondary" ${action}>查看作品</button></div>`;
  }).join('');
  show('works','我的作品',`已保存 ${saved.length} 个 · 已发布 ${published.length} 个 · 共 ${combined.length} 个作品`,
    (list||'<p class="empty-message">还没有作品。你可以先保存创意，也可以直接发布到论坛。</p>')+
    '<div class="actions"><button class="primary" data-action="fusion">开始创作</button><button class="secondary" data-action="forum">前往论坛</button></div>');
};
// 旧版点击事件通过 actions.works 引用函数对象；必须同步更新这一绑定。
actions.works = works;
function showPublishedWork16(id){
  const post=myPublishedWorks16().find(p=>p.id===id);
  if(!post)return works();
  const cards=Array.isArray(post.cards)?post.cards:[];
  const cardLabels=cards.map(id=>{
    const card=CARDS[id];
    return `<span class="my-work-card16">${esc(card?.name||'未知卡牌')}</span>`;
  }).join('');
  const date=Number.isFinite(Number(post.at))?new Date(Number(post.at)).toLocaleString('zh-CN',{hour12:false}):'旧版发布记录';
  show('my-published16',esc(post.name||'未命名游戏'),'已发布到论坛 · '+date,
    `<div class="my-published-detail16">${forumAuthor14(post)}<h3>游戏简介</h3><p>${esc(post.intro||'暂无简介')}</p>`+
    (post.thoughts?`<h3>作者想法</h3><p>${esc(post.thoughts)}</p>`:'')+
    (post.customContent?`<h3>自定义灵感</h3><p>${esc(post.customContent)}</p>`:'')+
    `<h3>使用的卡牌</h3><div class="my-work-cards16">${cardLabels||'暂无卡牌信息'}</div>`+
    `<p class="community-note">论坛互动：${Number(post.likes)||0} 次点赞 · ${Array.isArray(post.comments)?post.comments.length:0} 条评论</p></div>`+
    '<div class="actions"><button class="primary" data-action="works">返回我的作品</button><button class="secondary" data-action="forum">前往论坛</button></div>',true);
}
// 把独立的已发布作品详情入口接入点击事件，不影响已保存作品原有的编辑流程。
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-my-published16]');
  if(!button)return;
  event.stopImmediatePropagation();
  showPublishedWork16(button.dataset.myPublished16);
},true);
