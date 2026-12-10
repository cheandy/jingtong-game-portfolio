'use strict';
const AchievementRules = (() => {
const definitions = [
  {id:'b-first',group:'棋盘成就',name:'打工人的第一步',condition:'首次投掷骰子',description:'KPI 还没完成，至少你迈出了第一步。',need:1,metric:'rolls',dice:1},
  {id:'b-66',group:'棋盘成就',name:'再走亿步',condition:'累计投掷 66 次骰子',description:'本来只想再走一次，结果走到了现在。',need:66,metric:'rolls',dice:2},
  {id:'b-event10',group:'棋盘成就',name:'命运的常客',condition:'累计触发 10 次随机事件',description:'你已经开始习惯造物局里的各种意外了。',need:10,metric:'events',dice:2},
  {id:'b-chest30',group:'棋盘成就',name:'开箱是第一生产力',condition:'累计开启 30 个宝箱',description:'灵感可以没有，箱子不能不开。',need:30,metric:'chests',dice:3},
  {id:'b-loop10',group:'棋盘成就',name:'造物局活地图',condition:'累计完成 10 次棋盘环绕',description:'这里的每一条路，你都走得比上班路线熟。',need:10,metric:'loops',title:'造物局活地图'},
  {id:'c-first',group:'收集成就',name:'灵感到账',condition:'获得第一张卡牌',description:'终于有东西能交给老板看了。',need:1,metric:'firstCard',dice:1},
  {id:'c-5',group:'收集成就',name:'有点东西',condition:'收集 5 张不同卡牌',description:'你的灵感库正在稳定增长。',need:5,metric:'uniqueCards',dice:2},
  {id:'c-20',group:'收集成就',name:'选择困难症',condition:'收集 20 张不同卡牌',description:'曾经苦于没有灵感，现在苦于不知道选哪个。',need:20,metric:'uniqueCards',dice:3},
  {id:'c-rare',group:'收集成就',name:'金色传说！',condition:'首次获得稀有卡牌',description:'等等，这光效是不是有点不一样？',need:1,metric:'firstRare',dice:2},
  {id:'c-40',group:'收集成就',name:'灵感收藏家',condition:'收集 40 张不同卡牌',description:'造物局开始怀疑，你是不是打算自己开一家。',need:40,metric:'uniqueCards',title:'灵感收藏家'},
  {id:'k-first',group:'创作成就',name:'新建文件夹',condition:'首次进入工作台并完成一套有效卡牌配置',description:'所有伟大的游戏，都始于一个新建项目。',need:1,metric:'builds',dice:2},
  {id:'k-idea',group:'创作成就',name:'能跑就行',condition:'首次生成完整游戏创意',description:'不管好不好玩，至少这个游戏已经有名字了。',need:1,metric:'builds',dice:2},
  {id:'k-budget',group:'创作成就',name:'预算管理大师',condition:'单次搭建使用的卡牌点数恰好达到上限',description:'一点预算都不浪费，这就是策划的基本功。',need:1,metric:'budgetHit',dice:2},
  {id:'k-3',group:'创作成就',name:'版本迭代中',condition:'累计完成 3 套不同卡牌组合的游戏创意',description:'第一版是理想，第二版是妥协，第三版是新需求。',need:3,metric:'distinctBuilds',dice:3},
  {id:'k-publish',group:'创作成就',name:'正式立项！',condition:'首次生成游戏创意并发布至论坛',description:'恭喜，你的游戏终于从文件夹走向了世界。',need:1,metric:'published',custom:1},
  {id:'s-view',group:'社交成就',name:'让我康康',condition:'浏览 10 篇不同的论坛作品',description:'学习其他人的创意，也是一种正经工作。',need:10,metric:'viewedPosts',dice:1},
  {id:'s-like',group:'社交成就',name:'灵感点赞机',condition:'累计点赞 10 篇不同作品',description:'你的一次点赞，可能就是别人的下一份动力。',need:10,metric:'likedPosts',dice:2},
  {id:'s-comment',group:'社交成就',name:'评论区常驻嘉宾',condition:'累计对 5 篇不同作品发表有效评论',description:'你不仅会做游戏，还很会聊游戏。',need:5,metric:'commentedPosts',dice:3},
  {id:'s-share',group:'社交成就',name:'灵感快递员',condition:'累计使用卡牌分享功能 3 次',description:'好创意不能独享，当然，也不能全靠别人想。',need:3,metric:'shares',title:'灵感快递员'},
  {id:'h-40day',group:'隐藏成就',name:'再来一把！',condition:'单日累计投掷 40 次骰子',hint:'说好了最后一次，怎么又开始了？',description:'说好了最后一次，怎么又开始了？',need:40,metric:'maxDailyRolls',dice:2,title:'骰子批发商',hidden:true},
  {id:'h-five',group:'隐藏成就',name:'这也能做游戏？',condition:'使用五种基础卡牌类型各至少 1 张，完成一次有效游戏搭建',hint:'这游戏能玩吗……先立项再说！',description:'这游戏能玩吗……先立项再说！',need:1,metric:'fiveTypesBuild',custom:1,hidden:true}
];
const FIXED_RARITY14={T01:'普通',T02:'高级',T03:'高级',T05:'普通',T06:'普通',T07:'普通',T08:'普通',T10:'高级',T12:'高级',T13:'高级',T14:'普通',T15:'普通',T16:'高级',G02:'普通',G06:'普通',G07:'普通',G08:'普通',G09:'普通',G10:'高级',G11:'高级',G12:'普通',G30:'普通',G31:'普通',S01:'普通',S02:'普通',S03:'普通',S04:'高级',S05:'普通',S06:'高级',S07:'普通',S08:'高级',S09:'普通',S10:'高级',S11:'高级',S12:'高级',C01:'稀有'};
// 未显式配置的卡牌使用编号和备用稀有卡表分级。
// 源表中这些编号的含义与新图不同，不能仅凭编号认定同一张卡。
for(const code of ['T02','T14','T15','G30','S04'])delete FIXED_RARITY14[code];
const DEMO_RARE14=new Set(['T17','T21','T23','T25','T28','G04','G18','G20','G28','A13','A15','A22','S14','S25','S26','S29','I05']);

const budget = 18;
const list = value => Array.isArray(value) ? value.filter(value => value != null) : [];
const positive = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
const unique = value => [...new Set(list(value))];
const rarityFor = code => FIXED_RARITY14[code] || (DEMO_RARE14.has(code) ? '稀有' : parseInt(code.slice(1),10)%3===0 ? '高级' : '普通');
const specifiedRarity = code => Boolean(FIXED_RARITY14[code]);

function legacyStats(save, cards, isOwnPost, dateFor = at => new Date(at).toLocaleDateString('sv-SE')) {
  const dailyRolls = {};
  let rolls = 0, events = 0, chests = 0, loops = 0, shares = 0;
  for (const entry of list(save.analytics14)) {
    if (entry.event === 'landing') {
      rolls++;
      if (entry.type === 'event') events++;
      if (Number.isFinite(+entry.result) && Number.isFinite(+entry.position) && ((+entry.position - +entry.result + 40)%40) + (+entry.result) >= 40) loops++;
      if (Number.isFinite(entry.at) && Math.abs(entry.at) <= 8.64e15) {
        const day = dateFor(entry.at);
        dailyRolls[day] = (dailyRolls[day] || 0) + 1;
      }
    }
    if (entry.event === 'chest') chests++;
    if (entry.event === 'share' && entry.kind === 'card') shares++;
  }
  const published = list(save.forum).filter(isOwnPost);
  const ideas = [...list(save.ideas), ...published];
  const combos = ideas.filter(idea => Array.isArray(idea.cards) && idea.cards.length >= 5)
    .map(idea => [...new Set(idea.cards.map(Number))].sort((a,b) => a-b).join(','));
  const five = ideas.some(idea => Array.isArray(idea.cards) &&
    [0,1,2,3,4].every(type => idea.cards.some(id => cards[id]?.type === type)));
  const daily = positive(save.daily?.rolls);
  const date = save.daily?.date;
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) dailyRolls[date] = Math.max(dailyRolls[date] || 0, daily);
  return { rolls:Math.max(rolls,daily), events, chests:Math.max(chests,list(save.chestHistory14).length), loops, shares,
    firstCard:Object.values(save.owned || {}).some(n => positive(n)>0) ? 1 : 0,
    firstRare:cards.some(c => c.rare && positive(save.owned?.[c.id])>0) ? 1 : 0,
    builds:Number(ideas.length>0), budgetHit:Number(ideas.some(idea => Number(idea.cost)===budget)),
    distinctBuilds:unique(combos), published:Number(published.length>0), viewedPosts:[], likedPosts:[], commentedPosts:[],
    dailyRolls, maxDailyRolls:Object.values(dailyRolls).reduce((max,n) => Math.max(max,n),0), fiveTypesBuild:Number(five) };
}

function value(achievement, save, cards, stats) {
  const {metric} = achievement;
  if (metric === 'uniqueCards') return cards.filter(c => positive(save.owned?.[c.id])>0).length;
  if (metric === 'firstRare') return Number(cards.some(c => c.rare && positive(save.owned?.[c.id])>0));
  if (metric === 'firstCard') return Number(Boolean(stats.firstCard || Object.values(save.owned || {}).some(n => positive(n)>0)));
  if (['viewedPosts','likedPosts','commentedPosts','distinctBuilds'].includes(metric)) {
    return unique(list(stats[metric]).filter(id => typeof id === 'string' && id)).length;
  }
  if (metric === 'maxDailyRolls') return Object.values(stats.dailyRolls || {}).reduce((max,n) => Math.max(max,positive(n)),positive(stats[metric]));
  return positive(stats[metric]);
}

function results(save, cards, isOwnPost, dateFor) {
  const state = save || {};
  const derived = legacyStats(state,cards,isOwnPost,dateFor);
  const stats = {...derived,...state.achievementStatsV2};
  const claimed = new Set(list(state.achievementClaimsV2));
  return definitions.map(a => ({id:a.id, claimed:claimed.has(a.id), achieved:claimed.has(a.id) || value(a,state,cards,stats)>=a.need}));
}

return { definitions, budget, rarityFor, specifiedRarity, legacyStats, value, results };
})();
if (typeof module === 'object') module.exports = AchievementRules;
