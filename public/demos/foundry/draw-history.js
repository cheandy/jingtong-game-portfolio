/* 近30天抽卡历史：使用现有 chestHistory14 保存的数据，不改变抽卡概率和库存。 */
'use strict';
(()=>{
  const PAGE_SIZE=10;
  const DAY_MS=86400000;
  let page=0;
  function rows(){
    const now=Date.now(),cutoff=now-30*DAY_MS;
    return (Array.isArray(state.chestHistory14)?state.chestHistory14:[])
      .filter(r=>r&&Number.isFinite(r.at)&&r.at>=cutoff&&r.at<=now&&CARDS[r.id])
      .sort((a,b)=>b.at-a.at);
  }
  const formatTime=timestamp=>new Date(timestamp).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  const boxType={normal:'普通宝箱',gold:'金色宝箱',rainbow:'炫彩宝箱'};
  function render(){
    const history=rows();
    const pages=Math.max(1,Math.ceil(history.length/PAGE_SIZE));
    page=Math.min(Math.max(0,page),pages-1);
    const start=page*PAGE_SIZE,visible=history.slice(start,start+PAGE_SIZE);
    const list=visible.length?`<div class="history-list" role="list">${visible.map((r,i)=>{
      const c=CARDS[r.id],rarity=['普通','高级','稀有'].includes(r.rarity)?r.rarity:(c.rarity||'普通');
      return `<div class="history-entry" role="listitem"><span class="history-index">${String(start+i+1).padStart(2,'0')}</span><time class="history-time" datetime="${new Date(r.at).toISOString()}">${formatTime(r.at)}</time><span class="history-card" title="${esc(c.name)}">${esc(c.name)}</span><span class="history-rarity rarity-${rarity}">${rarity}</span><span class="history-kind">${boxType[r.kind]||'宝箱'}</span></div>`;
    }).join('')}</div>`:`<div class="history-empty"><span>✦</span><h3>还没有抽卡记录</h3><p>探索棋盘并开启宝箱后，抽卡结果会自动记录在这里。</p></div>`;
    show('draw-history','抽卡历史记录',`最近30天 · 共 ${history.length} 条记录 · 按抽取时间从近到远排列`,`<div class="history-wrap"><div class="history-columns"><span>序号</span><span>抽卡时间</span><span>卡牌名称</span><span>等级</span><span>来源</span></div>${list}<div class="history-bottom"><span>仅显示最近30天的抽卡记录</span><div class="history-pager"><button class="secondary" data-action="history-prev" ${page===0?'disabled':''} aria-label="上一页">‹ 上一页</button><strong>${String(page+1).padStart(2,'0')} / ${String(pages).padStart(2,'0')}</strong><button class="secondary" data-action="history-next" ${page>=pages-1?'disabled':''} aria-label="下一页">下一页 ›</button></div></div></div>`,true);
  }
  actions['draw-history']=()=>{page=0;render()};
  actions['history-prev']=()=>{if(page>0){page--;render()}};
  actions['history-next']=()=>{if((page+1)*PAGE_SIZE<rows().length){page++;render()}};
})();
