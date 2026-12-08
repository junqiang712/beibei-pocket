/* 共享代码：浏览器里是 window.SHARED，Node 里 require 得到同样的对象 */
(function(root){
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const T={fire:{n:'火',beats:'grass'},water:{n:'水',beats:'fire'},grass:{n:'草',beats:'water'}};
const ICO={fire:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/>',water:'<path d="M12 2c3 5 7 9 7 13a7 7 0 0 1-14 0c0-4 4-8 7-13z"/>',grass:'<path d="M4 20C4 9 11 4 20 4c0 9-5 16-16 16z"/><path d="M6 18 14 10" stroke="#fff" stroke-width="2"/>'};
const ico=(t,s)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${ICO[t]}</svg>`;
const C=[
 {id:'otter',name:'水獭宝',type:'water',star:1,hp:90,atk:22,body:'#a5744f',belly:'#f3dcc0',dark:'#6b4529',desc:'喜欢在河边排队散步。'},
 {id:'frog',name:'雨林蛙',type:'water',star:1,hp:80,atk:20,body:'#3fbfa8',belly:'#e9fbe0',dark:'#1f7d6c',eyes:[44,44,76,44,6],desc:'一下雨就呱呱唱歌。'},
 {id:'turtle',name:'浪浪龟',type:'water',star:2,hp:120,atk:24,body:'#7fd0c8',belly:'#fff3c4',dark:'#2b7f86',desc:'背着一片小海浪。'},
 {id:'satay',name:'沙爹火',type:'fire',star:1,hp:85,atk:24,body:'#ff9a3c',belly:'#ffe1a8',dark:'#b8551a',desc:'闻起来香喷喷的小火苗。'},
 {id:'crab',name:'辣椒蟹',type:'fire',star:2,hp:100,atk:28,body:'#ef3b2c',belly:'#ffb199',dark:'#9c1c12',shape:[38,28],eyes:[48,38,72,38,5],ring:1,desc:'钳子红红的，脾气辣辣的。'},
 {id:'hornbill',name:'犀鸟噗',type:'fire',star:3,hp:110,atk:32,body:'#3a3448',belly:'#fff4e0',dark:'#1c1826',ring:1,desc:'头上顶着一顶金色头盔。'},
 {id:'durian',name:'榴莲刺刺',type:'grass',star:2,hp:115,atk:25,body:'#b5c93a',belly:'#fff1a6',dark:'#6f7d16',desc:'外面扎扎的，里面软软的。'},
 {id:'orchid',name:'兰兰',type:'grass',star:1,hp:80,atk:21,body:'#c77dd8',belly:'#fbe3ff',dark:'#7d3f91',desc:'紫色花瓣是它的小裙子。'},
 {id:'pandan',name:'斑斓兔',type:'grass',star:3,hp:105,atk:30,body:'#6fcf5a',belly:'#f4ffe0',dark:'#2f8a2b',desc:'跳起来有斑斓糕的香味。'}
];
const byId=id=>C.find(c=>c.id===id);
const mir=s=>`<g transform="translate(120 0) scale(-1 1)">${s}</g>`;
const F={
 otter:c=>[`<path d="M84 94Q114 98 112 70Q106 88 86 84z" fill="${c.dark}"/><circle cx="35" cy="47" r="9" fill="${c.dark}"/><circle cx="85" cy="47" r="9" fill="${c.dark}"/>`,`<ellipse cx="60" cy="78" rx="14" ry="9" fill="${c.belly}"/><ellipse cx="60" cy="74" rx="5" ry="3.5" fill="#2a1a12"/><path d="M45 77h-12M45 81l-11 3M75 77h12M75 81l11 3" stroke="#2a1a12" stroke-width="1.6" stroke-linecap="round"/>`],
 frog:c=>[`<circle cx="44" cy="46" r="15" fill="${c.body}"/><circle cx="76" cy="46" r="15" fill="${c.body}"/>`,`<circle cx="44" cy="44" r="10" fill="#fff"/><circle cx="76" cy="44" r="10" fill="#fff"/><circle cx="34" cy="66" r="4" fill="${c.dark}" opacity=".5"/><circle cx="88" cy="70" r="5" fill="${c.dark}" opacity=".5"/><circle cx="80" cy="58" r="3" fill="${c.dark}" opacity=".5"/>`],
 turtle:c=>{const fl=`<ellipse cx="20" cy="86" rx="15" ry="7" fill="${c.body}" transform="rotate(-25 20 86)"/>`;return[`${fl}${mir(fl)}<ellipse cx="60" cy="68" rx="46" ry="38" fill="${c.dark}"/><path d="M60 32l12 7v12l-12 7-12-7V39zM18 62l12 4v14M102 62l-12 4v14" stroke="#9fe3dc" stroke-width="3" fill="none"/>`,`<path d="M43 47q8.5-10 17 0t17 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`]},
 satay:c=>[`<path d="M16 114L106 16" stroke="#c48a4a" stroke-width="5" stroke-linecap="round"/><path d="M60 2C72 16 82 24 76 42C70 32 64 34 64 42C58 30 48 32 50 44C38 34 44 16 60 2z" fill="#ffd23f" stroke="${c.dark}" stroke-width="2"/><path d="M27 70Q18 60 24 50Q28 60 32 58zM93 70Q102 60 96 50Q92 60 88 58z" fill="#ffd23f"/>`,`<path d="M40 96l6-5M74 96l6-5" stroke="${c.dark}" stroke-width="3" stroke-linecap="round"/>`],
 crab:c=>{const cl=`<path d="M26 70Q6 64 8 44Q12 30 26 34L19 45Q27 48 32 41Q38 58 26 70z" fill="${c.body}" stroke="${c.dark}" stroke-width="3"/><path d="M28 88l-14 8M30 94l-10 12" stroke="${c.dark}" stroke-width="4" stroke-linecap="round"/>`;return[`${cl}${mir(cl)}<path d="M48 56V38M72 56V38" stroke="${c.dark}" stroke-width="4"/><path d="M60 46q-3-10 4-14" stroke="#2fae55" stroke-width="4" fill="none" stroke-linecap="round"/>`,'']},
 hornbill:c=>{const w=`<ellipse cx="26" cy="78" rx="12" ry="24" fill="${c.dark}" transform="rotate(18 26 78)"/>`;return[`${w}${mir(w)}<path d="M50 102l-6 12h32l-6-12z" fill="#fff"/>`,`<path d="M58 70Q86 68 96 92Q78 84 58 82z" fill="#ffb21f" stroke="#b05e00" stroke-width="2"/><path d="M44 50Q58 24 84 36Q70 38 62 52z" fill="#ff8a1f" stroke="#b05e00" stroke-width="2"/>`]},
 durian:c=>{let s='';const P=(r1,r2,t)=>`${(60+r1*Math.cos(t)).toFixed(1)},${(72+r2*Math.sin(t)).toFixed(1)}`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;if(Math.sin(a)>.7)continue;s+=`<polygon points="${P(33,31,a-.19)} ${P(47,45,a)} ${P(33,31,a+.19)}"/>`}return[`<g fill="${c.dark}">${s}</g>`,`<path d="M60 42q-2-10 5-16" stroke="#6b4a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M65 27q8-6 14 0q-8 5-14 0z" fill="#2f8a2b"/>`]},
 orchid:c=>{let s='';for(const a of [-72,-36,0,36,72])s+=`<ellipse cx="60" cy="20" rx="10" ry="19" transform="rotate(${a} 60 46)"/>`;return[`<g fill="#ecb2f7" stroke="${c.dark}" stroke-width="2">${s}</g>`,`<circle cx="60" cy="42" r="6" fill="#ffd23f" stroke="${c.dark}" stroke-width="2"/>`]},
 pandan:c=>{const e=`<ellipse cx="44" cy="24" rx="9" ry="24" fill="${c.body}" transform="rotate(-12 44 32)"/><ellipse cx="44" cy="26" rx="4" ry="16" fill="${c.belly}" transform="rotate(-12 44 32)"/>`;return[`${e}${mir(e)}`,`<path d="M58 44Q70 28 86 30Q74 46 58 44z" fill="#2f8a2b"/>`]}
};
const draw=c=>{const f=F[c.id](c);const[x1,y1,x2,y2,r]=c.eyes||[48,64,72,64,7];const[rx,ry]=c.shape||[34,32];
 const eye=(x,y)=>`${c.ring?`<circle cx="${x}" cy="${y}" r="${r+4}" fill="#fff"/>`:''}<circle cx="${x}" cy="${y}" r="${r}" fill="#1b1b2a"/><circle cx="${x+2}" cy="${y-2.5}" r="${r*.36}" fill="#fff"/>`;
 return `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="108" rx="32" ry="6" fill="#000" opacity=".18"/>${f[0]}<ellipse cx="46" cy="102" rx="9" ry="5.5" fill="${c.dark}"/><ellipse cx="74" cy="102" rx="9" ry="5.5" fill="${c.dark}"/><ellipse cx="60" cy="72" rx="${rx}" ry="${ry}" fill="${c.body}"/><ellipse cx="60" cy="72" rx="${rx}" ry="${ry}" fill="url(#shine)"/><ellipse cx="60" cy="${72+ry*.38}" rx="${rx*.58}" ry="${ry*.5}" fill="${c.belly}"/>${f[1]}${eye(x1,y1)}${eye(x2,y2)}<ellipse cx="${x1-9}" cy="${y1+12}" rx="6" ry="4" fill="#ff7aa2" opacity=".55"/><ellipse cx="${x2+9}" cy="${y2+12}" rx="6" ry="4" fill="#ff7aa2" opacity=".55"/>${c.id==='hornbill'?'':`<path d="M55 ${y1+15}Q60 ${y1+20} 65 ${y1+15}" stroke="#2a1a12" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}</svg>`};


const SHAPES=['beam','flame','comet','orbs','meteor','bolt','chain','jet','wave','tornado','blades','slash','pillar','quake','boulder','vines','rain','holy','explosion','swarm','vortex'];
const PARTS=['dot','star','heart','petal','shard','bubble','spark','rock'];
const ELEM={
 wind:{n:'风',c:['#00c9a7','#b8ffe9','#ffffff'],p:'petal'},
 fire:{n:'火',c:['#ff3d00','#ffb300','#fff3b0'],p:'dot'},
 water:{n:'水',c:['#0066ff','#00d0ff','#e0fbff'],p:'bubble'},
 earth:{n:'土',c:['#8a4b14','#d89a4a','#ffe2a8'],p:'rock'},
 thunder:{n:'雷',c:['#5b3cff','#b9a8ff','#ffffff'],p:'spark'},
 electric:{n:'电',c:['#ffc400','#fff36b','#ffffff'],p:'spark'},
 ice:{n:'冰',c:['#0094ff','#8ff5ff','#ffffff'],p:'shard'},
 grass:{n:'草',c:['#1fae3a','#b6ff4d','#fffbd0'],p:'petal'},
 light:{n:'光',c:['#ffb300','#fffbe0','#ffffff'],p:'star'},
 dark:{n:'暗',c:['#6a00ff','#ff2bd6','#ffd6ff'],p:'dot'}
};
const SHOUT={wind:'呼呼呼，大风吹过来啦！',fire:'哇，火热热的一招来啦！',water:'哗啦啦，水花好大呀！',earth:'轰隆隆，大地在摇晃哦！',thunder:'咔嚓！天上打雷啦！',electric:'噼里啪啦，电到啦！',ice:'好冷好冷，冻住啦！',grass:'看，植物朋友来帮忙啦！',light:'哇，亮晶晶的好漂亮呀！',dark:'神秘的力量出现啦！'};
const CAT=[
 ['wind','风刃连斩','blades'],['wind','龙卷旋风','tornado'],['wind','疾风斩','slash','spark'],
 ['fire','烈焰喷射','flame'],['fire','超级大火球','comet'],['fire','陨石火雨','meteor'],['fire','爆炎冲击','explosion'],
 ['water','高压水炮','jet'],['water','巨浪拍岸','wave'],['water','泡泡风暴','swarm'],['water','漩涡水龙卷','tornado'],
 ['earth','大地震动','quake'],['earth','巨石砸落','boulder'],['earth','地刺突袭','pillar'],
 ['thunder','天雷降临','bolt'],['thunder','雷霆爆裂','bolt','dot','explosion'],
 ['electric','闪电链','chain'],['electric','电光连发弹','orbs'],['electric','电流冲击波','wave'],
 ['ice','冰柱冲击','pillar'],['ice','冰晶雨','rain'],['ice','暴风雪','tornado'],
 ['grass','藤蔓缠绕','vines'],['grass','花瓣风暴','swarm'],['grass','叶片飞镖','blades'],
 ['light','圣光之柱','holy'],['light','星光闪耀','swarm'],['light','光之炮','beam'],
 ['dark','黑洞漩涡','vortex'],['dark','暗影冲击','orbs']
];
const catSpec=([e,name,shape,p,shape2])=>({name,element:e,shape,shape2:shape2||'none',particle:p||ELEM[e].p,colors:ELEM[e].c,size:2,count:2,creativity:6,shout:SHOUT[e],comment:'经典招式，好帅呀！',said:name,cat:1});
const KW=[[/风|旋风|吹/,'wind'],[/火|焰|炎|烧|熔岩|太阳/,'fire'],[/水|海|浪|雨|泡/,'water'],[/土|石|岩|地震|山|沙|大地/,'earth'],[/雷|霹雳/,'thunder'],[/电|伏特|闪电/,'electric'],[/冰|雪|冻|霜/,'ice'],[/花|叶|草|树|藤|榴莲/,'grass'],[/光|圣|星|金/,'light'],[/暗|影|黑|夜|洞/,'dark']];
const SK=[[/喷火|喷射|火焰喷/,'flame'],[/火球|能量球|大球/,'comet'],[/闪电|雷劈|天雷|落雷|打雷/,'bolt'],[/电流|电链|连锁/,'chain'],[/水枪|水炮|水柱/,'jet'],[/风刃|叶片|飞镖|回旋/,'blades'],[/地震|裂地|震动/,'quake'],[/巨石|石头|岩石|大石/,'boulder'],[/藤|缠/,'vines'],[/光柱|圣光/,'holy'],[/黑洞|漩涡|吸/,'vortex'],[/光束|激光|炮|射线/,'beam'],[/陨石|流星|天上|掉下|天降|砸/,'meteor'],[/龙卷|旋风/,'tornado'],[/柱|刺|尖/,'pillar'],[/球|弹|追踪/,'orbs'],[/斩|剑|刀|劈|砍|爪/,'slash'],[/浪|波|海啸|冲击/,'wave'],[/爆|炸|轰/,'explosion'],[/箭|冰雨|下雨/,'rain'],[/只|群|一百|很多|一堆/,'swarm']];
const PK=[[/星/,'star'],[/心/,'heart'],[/花|瓣|叶/,'petal'],[/冰|晶|刺|剑/,'shard'],[/泡/,'bubble'],[/电|雷|闪|火花/,'spark'],[/石|岩/,'rock']];
const local=t=>{const e=(KW.find(k=>k[0].test(t))||[0,pick(Object.keys(ELEM))])[1],sh=SK.filter(k=>k[0].test(t)).map(k=>k[1]);const p=(PK.find(k=>k[0].test(t))||[0,ELEM[e].p])[1];
 return{name:t.replace(/[，。！？!?,.\s]/g,'').slice(0,8)||'超级大招',element:e,shout:SHOUT[e],shape:sh[0]||pick(SHAPES),shape2:sh[1]||'none',particle:p,colors:ELEM[e].c,size:Math.min(3,1+t.length/8),count:Math.min(3,1+Math.round(t.length/10)),creativity:Math.min(10,5+Math.round(t.length/3)),comment:'好有想象力呀！'}};
const clean=(o,t)=>{const f=local(t);o=o&&typeof o==='object'?o:{};const hex=/^#[0-9a-f]{6}$/i,cols=Array.isArray(o.colors)?o.colors.filter(x=>typeof x==='string'&&hex.test(x)).slice(0,3):[];
 const num=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};const str=(v,n,d)=>typeof v==='string'&&v.trim()?v.trim().slice(0,n):d;const e=ELEM[o.element]?o.element:f.element;
 return{name:str(o.name,10,f.name),element:e,shout:str(o.shout,26,SHOUT[e]),shape:SHAPES.includes(o.shape)?o.shape:f.shape,shape2:SHAPES.includes(o.shape2)&&o.shape2!==o.shape?o.shape2:'none',particle:PARTS.includes(o.particle)?o.particle:ELEM[e].p,colors:cols.length===3?cols:ELEM[e].c,size:num(o.size,1,3,f.size),count:Math.round(num(o.count,1,3,f.count)),creativity:Math.round(num(o.creativity,1,10,f.creativity)),comment:str(o.comment,20,f.comment),said:t}};
const designPrompt=(heroName,t)=>`你是儿童街机对战游戏的必杀技设计师。一个小朋友喊出了自己想象的技能，请把它变成特效参数。只输出一个 JSON 对象，不要任何其他文字。
出招的小精灵：${heroName}。小朋友说的话：「${t}」
字段：
name：技能名，4到6个汉字，响亮好记。小朋友正在学认字，请尽量用小学一二年级就会学到的常用字，少用生僻字，尽量保留孩子原话里的词
element：从 wind(风) fire(火) water(水) earth(土) thunder(雷) electric(电) ice(冰) grass(草) light(光) dark(暗) 中选最符合的一个
shape：从下面选最贴切的一个：beam(光束) flame(喷火或喷射) comet(一颗巨大的球) orbs(连发的追踪弹) meteor(从天而降的一群陨石) bolt(天上劈下的闪电) chain(连到对手身上的电流) jet(高压水柱) wave(巨浪或冲击波) tornado(龙卷) blades(飞出去的风刃或叶片) slash(近身斩击) pillar(地面冲出的柱子或尖刺) quake(地震裂地掀起石块) boulder(巨石砸下) vines(藤蔓缠绕) rain(箭雨或冰雨从天而降) holy(天上照下的光柱) explosion(大爆炸) swarm(一大群小东西飞过去) vortex(黑洞漩涡)
shape2：可以再选一个形状组合起来更华丽，不需要就填 none
particle：从 dot star heart petal shard bubble spark rock 中选一个，最像技能里的小东西
colors：3个十六进制颜色，从主色到高光，鲜艳并符合描述
size：1到3，技能有多大
count：1到3，东西有多少
creativity：1到10，想象力评分，要鼓励小朋友，通常给6以上，特别新奇的给9或10
shout：温柔可爱又活泼的小姐姐解说，像在给小朋友加油，可以用"哇""好厉害呀""冲呀"这类语气词，不超过18个字
comment：温柔地夸奖小朋友的想象力，不超过14个字`;
const api={C,byId,draw,SHAPES,PARTS,ELEM,SHOUT,CAT,catSpec,local,clean,designPrompt};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.SHARED=api;
})(this);
