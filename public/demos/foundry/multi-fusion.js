'use strict';
// 五种基础标签支持多选；自定义槽仍沿用原有单选逻辑。
(() => {
  const normalize = () => {
    if (!Array.isArray(state.multiSlots)) {
      state.multiSlots = Array.from({length:5},(_,i)=>state.slots[i]===null || state.slots[i]===undefined ? [] : [state.slots[i]]);
    }
    state.multiSlots = Array.from({length:5}, (_,i) => {
      const source = Array.isArray(state.multiSlots[i]) ? state.multiSlots[i] : [];
      const ids = source;
      return [...new Set(ids.map(Number))].filter(id => CARDS[id]?.type === i && !!state.owned[id]);
    });
    state.multiSlots.forEach((ids,i) => state.slots[i] = ids[0] ?? null);
  };
  normalize();
  const cursor = [0,0,0,0,0];
  let expanded = false; // 仅当前工作台的候选卡展开状态，不写入玩家存档。
  const allIds = () => [...state.multiSlots.flat(), ...(state.slots[5] === null ? [] : [state.slots[5]])];
  const cost = () => allIds().reduce((n,id) => n + (CARDS[id]?.cost || 0), 0);
  const canBuild = () => state.multiSlots.every(list => list.length > 0) && cost() <= PLAN.budget && (state.slots[5] === null || !!state.customText.trim());
  const selectType = i => {activeType = i; fusion();};
  const expandedCandidatePanel = () => {
    const pool = CARDS.filter(c => c.type === activeType && state.owned[c.id]);
    const selected = activeType === 5 ? (state.slots[5] === null ? [] : [state.slots[5]]) : state.multiSlots[activeType];
    return `<section class="fusion-expanded-panel" aria-label="展开选择${esc(TYPES[activeType])}卡牌">
      <div class="fusion-expanded-head"><div><h3>选择${esc(TYPES[activeType])}</h3><p>直接点击卡牌${activeType===5?'切换自定义卡':'添加或取消选择'}，已选 ${selected.length} 张 · 本类共 ${pool.length} 张</p></div><button type="button" class="secondary fusion-collapse-btn" data-fusion-expand="close">收起 ✕</button></div>
      <div class="fusion-expanded-tabs" role="group" aria-label="切换卡牌类别">${TYPES.map((name,i)=>`<button type="button" class="${activeType===i?'selected':''}" data-fusion-category="${i}" aria-pressed="${activeType===i}">${esc(name)}</button>`).join('')}</div>
      <div class="fusion-expanded-grid">${pool.map(c=>{
        const chosen = selected.includes(c.id);
        return `<div class="multi-candidate fusion-expanded-candidate ${chosen?'chosen':''}">${customDisplayCard(c,'candidate',false,undefined,state.customText)}<span class="fusion-expanded-choice ${chosen?'is-selected':''}">${chosen?'✓ 已选 · 点击取消':'+ 点击添加'}</span></div>`;
      }).join('')||'<p class="subtitle">此类别暂无可用卡牌。</p>'}</div>
      ${activeType===5&&state.owned[25]?`<div class="fusion-expanded-custom"><label class="form-label" for="customTextExpanded">自定义内容</label><textarea id="customTextExpanded" class="custom-input" maxlength="120" placeholder="写下你的原创游戏标签">${esc(state.customText)}</textarea></div>`:''}
    </section>`;
  };
  const renderSlot = (label,i) => {
    const custom = i === 5;
    const ids = custom ? (state.slots[5] === null ? [] : [state.slots[5]]) : state.multiSlots[i];
    const n = ids.length;
    const index = custom ? 0 : ((cursor[i] % Math.max(1,n)) + Math.max(1,n)) % Math.max(1,n);
    const id = ids[index];
    const arrow = (dir, glyph, name) =>
      `<button type="button" class="multi-arrow" data-multi-nav="${i}" data-dir="${dir}" aria-label="查看${name}${label}卡牌">${glyph}</button>`;
    const controls = custom ? '' : `<div class="multi-controls">
      ${n > 1 ? arrow(-1,'‹','上一张') : ''}
      <span class="multi-position">${index+1} / ${n}<span class="fusion-slot-suffix"> 张已选</span></span>
      ${n > 1 ? arrow(1,'›','下一张') : ''}
    </div>`;
    const content = n
      ? `<div class="multi-card-window">${customDisplayCard(CARDS[id],'',false,undefined,custom?state.customText:'')}</div>${controls}`
      : '<span class="slot-plus">+</span><p class="subtitle fusion-slot-prompt">选择标签卡</p>';
    return `<div class="fusion-slot ${activeType===i?'selected':''}" data-slot="${i}" role="button" tabindex="0" aria-label="选择${label}卡槽"><h4>${label}${custom?'<span class="fusion-slot-suffix">（可选）</span>':''}</h4>${content}${n?`<button class="remove multi-remove" type="button" data-multi-remove="${i}" aria-label="移除当前${label}卡牌">×</button>`:''}</div>`;
  };
  const candidateListHtml = () => {
    const cards = CARDS.filter(c => c.type === activeType && state.owned[c.id]);
    if (!cards.length) return '<p class="subtitle">暂无此类卡牌。探索、抽卡或完成收集成就后获得。</p>';
    return cards.map(c => {
      const chosen = activeType === 5 ? state.slots[5] === c.id : state.multiSlots[activeType].includes(c.id);
      return `<div class="multi-candidate ${chosen?'chosen':''}">${customDisplayCard(c,'candidate',false,undefined,state.customText)}${chosen?'<span class="multi-selected-mark">✓ 已选</span>':''}</div>`;
    }).join('');
  };
  const customDraftHtml = () => activeType === 5 && state.owned[25]
    ? `<label class="form-label" for="customText">自定义内容</label><textarea id="customText" class="custom-input" maxlength="120" placeholder="写下你的原创游戏标签">${esc(state.customText)}</textarea><small class="community-note">内容会加入本次搭建，最多 120 字。</small>`
    : '';
  const fusionRoot = () => modalName === 'fusion' ? document.querySelector('#modal-root .dialog') : null;
  const syncBudget = root => {
    const total = cost(), over = total > PLAN.budget;
    const budget = root.querySelector('.budget');
    if (budget) {
      budget.classList.toggle('over', over);
      const strong = budget.querySelector('strong');
      if (strong) strong.textContent = `${total} / ${PLAN.budget} 点 ${over ? '· 已超出预算' : ''}`;
    }
    const badge = root.querySelector('.fusion-preview .badge');
    if (badge) badge.textContent = `${total} / ${PLAN.budget} 点`;
    const note = root.querySelector('.fusion-preview small');
    if (note) note.textContent = over ? '所选卡牌点数超出预算，请减少卡牌或调整组合。' : '五类基础标签每类至少一张，允许多张；稀有度不限制搭建。';
    const synth = root.querySelector('[data-action="synthesize"]');
    if (synth && synth.textContent !== '灵感融合中…') synth.disabled = !canBuild();
  };
  const syncOverview = root => {
    const groups = root.querySelectorAll('.multi-overview-group');
    TYPES.forEach((_, i) => {
      const names = i === 5
        ? (state.slots[5] === null ? [] : [state.customText.trim() || '填写自定义内容'])
        : state.multiSlots[i].map(id => CARDS[id]?.name).filter(Boolean);
      const span = groups[i]?.querySelector('span');
      if (span) span.textContent = names.length ? names.join('、') : (i === 5 ? '可选' : '待选');
    });
  };
  const syncChosen = root => {
    root.querySelectorAll('.multi-candidate').forEach(node => {
      const btn = node.querySelector('[data-pick]');
      if (!btn) return;
      const c = CARDS[+btn.dataset.pick];
      if (!c || c.type !== activeType) return;
      const chosen = c.type === 5 ? state.slots[5] === c.id : state.multiSlots[c.type].includes(c.id);
      node.classList.toggle('chosen', chosen);
      const choice = node.querySelector('.fusion-expanded-choice');
      if (choice) {
        choice.classList.toggle('is-selected', chosen);
        choice.textContent = chosen ? '✓ 已选 · 点击取消' : '+ 点击添加';
      } else {
        let mark = node.querySelector(':scope > .multi-selected-mark');
        if (chosen && !mark) {
          mark = document.createElement('span');
          mark.className = 'multi-selected-mark';
          mark.textContent = '✓ 已选';
          node.appendChild(mark);
        } else if (!chosen && mark) mark.remove();
      }
    });
    const head = root.querySelector('.fusion-expanded-head p');
    if (head) {
      const pool = CARDS.filter(c => c.type === activeType && state.owned[c.id]);
      const selected = activeType === 5 ? (state.slots[5] === null ? [] : [state.slots[5]]) : state.multiSlots[activeType];
      head.textContent = `直接点击卡牌${activeType === 5 ? '切换自定义卡' : '添加或取消选择'}，已选 ${selected.length} 张 · 本类共 ${pool.length} 张`;
    }
  };
  const replaceSlot = (root, i) => {
    const node = root.querySelector(`.fusion-slots > [data-slot="${i}"]`);
    if (node) node.outerHTML = renderSlot(TYPES[i], i);
  };
  const syncCategory = root => {
    root.querySelectorAll('.fusion-slots > [data-slot]').forEach(node => {
      node.classList.toggle('selected', +node.dataset.slot === activeType);
    });
    root.querySelectorAll('[data-fusion-category]').forEach(node => {
      const on = +node.dataset.fusionCategory === activeType;
      node.classList.toggle('selected', on);
      node.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const title = root.querySelector('.candidate-panel > h3');
    if (title) title.textContent = `选择${TYPES[activeType]}`;
    const tip = root.querySelector('.candidate-panel > .multi-tip');
    if (tip) tip.textContent = activeType === 5 ? '自定义保持单选' : '点击候选卡牌可添加，再次点击可取消选择。';
    const list = root.querySelector('.candidate-panel > .candidates');
    if (list) list.innerHTML = candidateListHtml();
    const draft = root.querySelector('.fusion-custom-draft');
    if (draft) draft.innerHTML = customDraftHtml();
  };
  const syncExpanded = root => {
    const layout = root.querySelector('.fusion-layout');
    if (!layout) return;
    const panel = layout.querySelector(':scope > .fusion-expanded-panel');
    if (!expanded) { panel?.remove(); return; }
    const html = expandedCandidatePanel();
    if (panel) panel.outerHTML = html;
    else layout.insertAdjacentHTML('beforeend', html);
  };
  const refreshOpenFusion = (opts = {}) => {
    const root = fusionRoot();
    if (!root) { fusion(); return; }
    const scrollTop = root.scrollTop;
    const listTop = root.querySelector('.candidate-panel > .candidates')?.scrollTop || 0;
    if (opts.category) syncCategory(root);
    if (opts.expanded) syncExpanded(root);
    (opts.slots || []).forEach(i => replaceSlot(root, i));
    if (opts.chosen) syncChosen(root);
    syncBudget(root);
    syncOverview(root);
    root.scrollTop = scrollTop;
    const nextList = root.querySelector('.candidate-panel > .candidates');
    if (nextList && !opts.category) nextList.scrollTop = listTop;
  };
  fusion = function(){
    normalize();
    const total = cost();
    show('fusion','游戏搭建工作台','五类基础标签可选择多张；左右箭头切换已选卡牌 · 自定义为可选单卡',
      `<div class="budget ${total>PLAN.budget?'over':''}"><span>本次搭建点数</span><strong>${total} / ${PLAN.budget} 点 ${total>PLAN.budget?'· 已超出预算':''}</strong></div>
       <div class="fusion-layout"><div class="candidate-panel"><h3>选择${TYPES[activeType]}</h3><p class="multi-tip">${activeType===5?'自定义保持单选':'点击候选卡牌可添加，再次点击可取消选择。'}</p><div class="candidates">${candidateListHtml()}</div><div class="fusion-custom-draft">${customDraftHtml()}</div><button class="text-button fusion-expand-btn" type="button" data-fusion-expand="open">展开 ↗</button></div>
       <div class="fusion-slots">${TYPES.map((t,i)=>renderSlot(t,i)).join('')}</div>
       <div class="fusion-preview"><h3>组合预览</h3>${icon('cards')}<div class="multi-overview">${TYPES.map((type,i)=>{
         const names = i===5?(state.slots[5]===null?[]:[state.customText.trim()||'填写自定义内容']):state.multiSlots[i].map(id=>CARDS[id].name);
         return `<div class="multi-overview-group"><strong>${esc(type)}</strong><span>${names.length?names.map(esc).join('、'):(i===5?'可选':'待选')}</span></div>`;
       }).join('')}</div><span class="badge">${total} / ${PLAN.budget} 点</span><button class="primary" data-action="synthesize" ${canBuild()?'':'disabled'}>完成搭建</button><small>${total>PLAN.budget?'所选卡牌点数超出预算，请减少卡牌或调整组合。':'五类基础标签每类至少一张，允许多张；稀有度不限制搭建。'}</small><button class="text-button" data-action="clear-slots">清空全部</button></div>${expanded?expandedCandidatePanel():''}</div>`);
  };
  makeIdea = function(){
    const customContent = state.slots[5] !== null ? state.customText.trim() : '';
    const selected = allIds();
    const first = state.multiSlots.map(ids => CARDS[ids[0]]);
    const [a,b,c,d,e] = first;
    const names = state.multiSlots.map(ids => ids.map(id=>CARDS[id].name).join('、'));
    return {id:Date.now(),name:a.name.slice(0,2)+'·'+d.name.slice(0,2),cards:selected,customContent,
      sections:selected.map(id=>CARDS[id].type===5?customContent:CARDS[id].desc),
      experience:`在${names[0]}的世界中，结合${names[1]}与${names[2]}，以${names[3]}和${names[4]}呈现游戏体验。${customContent?' 创意补充：'+customContent:''}`,
      intro:'',authorThoughts:'',cost:cost()};
  };
  synthesize = async function(){
    if(busy)return;
    if(!canBuild())return toast(cost()>PLAN.budget?'搭建点数超出上限':'请补齐五类标签，并填写自定义内容');
    busy=true;
    const button=document.querySelector('[data-action="synthesize"]');
    if(button){button.disabled=true;button.textContent='灵感融合中…'}
    await delay(state.prefs.reduced?80:650);
    currentIdea=makeIdea();state.daily.fusions++;busy=false;save();ideaPage();if(typeof completeBuildTasks14==='function')completeBuildTasks14(currentIdea);tone();
  };
  const fromIdea = idea => {
    const list = Array.isArray(idea.cards)?idea.cards:[];
    state.multiSlots = Array.from({length:5},(_,i)=>[...new Set(list.filter(id=>CARDS[id]?.type===i))]);
    state.slots[5]=list.find(id=>CARDS[id]?.type===5)??null;
    state.customText=ideaCustomContent(idea);
    normalize();
    cursor.fill(0);
  };
  actions.fusion=()=>{expanded=false;fusion();};
  actions.synthesize=()=>synthesize();
  actions['confirm-clear']=()=>{state.multiSlots=Array.from({length:5},()=>[]);state.slots=Array(6).fill(null);cursor.fill(0);save();fusion();};
  actions['edit-idea']=()=>{syncIdea();fromIdea(currentIdea);save();fusion();};
  actions['add-fusion']=()=>{const type=CARDS[lastCard].type;if(type===5)state.slots[5]=lastCard;else if(!state.multiSlots[type].includes(lastCard))state.multiSlots[type].push(lastCard);normalize();activeType=type;save();fusion();toast('已添加到对应类型卡槽')};
  document.addEventListener('click',e=>{
    if(modalName!=='fusion')return;
    const b=e.target.closest('button');
    if(b?.dataset.fusionExpand!==undefined){
      e.preventDefault();e.stopImmediatePropagation();
      expanded=b.dataset.fusionExpand==='open';refreshOpenFusion({expanded:true});
      return;
    }
    if(b?.dataset.fusionCategory!==undefined){
      e.preventDefault();e.stopImmediatePropagation();
      activeType=+b.dataset.fusionCategory;refreshOpenFusion({category:true, expanded:true});return;
    }
    if(b?.dataset.multiNav!==undefined){
      e.preventDefault();e.stopImmediatePropagation();
      const i=+b.dataset.multiNav,n=state.multiSlots[i].length;
      if(n){cursor[i]=(cursor[i]+Number(b.dataset.dir)+n)%n;refreshOpenFusion({slots:[i]});}
      return;
    }
    if(b?.dataset.multiRemove!==undefined){
      e.preventDefault();e.stopImmediatePropagation();
      const i=+b.dataset.multiRemove;
      if(i===5){state.slots[5]=null;}else{
        const ids=state.multiSlots[i];ids.splice(cursor[i]%ids.length,1);cursor[i]=Math.min(cursor[i],Math.max(ids.length-1,0));
      }
      normalize();save();refreshOpenFusion({slots:[i], chosen:true});return;
    }
    if(b?.dataset.pick!==undefined){
      e.preventDefault();e.stopImmediatePropagation();
      const c=CARDS[+b.dataset.pick];
      if(c.type!==activeType)return;
      if(c.type===5){state.slots[5]=state.slots[5]===c.id?null:c.id;}
      else{
        const ids=state.multiSlots[c.type],index=ids.indexOf(c.id);
        if(index>=0){ids.splice(index,1);cursor[c.type]=Math.min(cursor[c.type],Math.max(ids.length-1,0));}
        else {ids.push(c.id);cursor[c.type]=ids.length-1;}
      }
      normalize();save();refreshOpenFusion({slots:[c.type], chosen:true});return;
    }
    const slot=e.target.closest('.fusion-slots [data-slot]');
    if(!slot)return;
    e.preventDefault();e.stopImmediatePropagation();
    const next=+slot.dataset.slot;
    if(next!==activeType){activeType=next;refreshOpenFusion({category:true, expanded:true});}
  },true);
  document.addEventListener('input',e=>{
    if(modalName!=='fusion'||e.target.id!=='customTextExpanded')return;
    state.customText=e.target.value;save();
    const original=document.getElementById('customText');if(original)original.value=state.customText;
  },true);
  // 旧数据仍以首张基础卡记录在 state.slots 中；完整多选使用 multiSlots 持久化。
  window.addEventListener('pageshow',()=>{normalize();});
})();
