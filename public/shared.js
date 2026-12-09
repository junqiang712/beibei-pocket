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


/* ---------- 画画变小精灵：AI 看孩子的画，从这些零件里挑，拼成和内置小精灵同一画风的角色 ---------- */
const EARS=['none','round','pointy','long','horns','cat'];
const EXTRA=['none','wings','tail','spikes','leaf','flame','antenna','fins','crown','shell'];
const MARK=['none','belly','spots','stripes','star'];
const BODY={round:[34,32],tall:[30,36],wide:[40,28],small:[28,27]};
F.custom=c=>{const b=c.body,d=c.dark,l=c.belly;let back='',front='';
 const ear={round:`<circle cx="34" cy="46" r="11" fill="${d}"/><circle cx="34" cy="46" r="5" fill="${l}"/>`,
  pointy:`<path d="M30 58L26 24L52 44z" fill="${b}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 48L31 33L44 43z" fill="${l}"/>`,
  long:`<ellipse cx="44" cy="24" rx="9" ry="24" fill="${b}" transform="rotate(-14 44 32)"/><ellipse cx="44" cy="26" rx="4" ry="15" fill="${l}" transform="rotate(-14 44 32)"/>`,
  horns:`<path d="M44 46Q30 34 34 16Q42 30 52 42z" fill="#ffe7a3" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/>`,
  cat:`<path d="M28 56L30 30L50 44z" fill="${d}"/>`}[c.ears];
 if(ear)back+=ear+mir(ear);
 const exs=c.extras||[c.extra],has=k=>exs.includes(k);
 if(has('wings')){const w=`<path d="M30 66Q4 44 6 70Q8 88 30 82z" fill="${l}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/>`;back+=w+mir(w)}
 if(has('tail'))back+=`<path d="M86 92Q116 96 112 64Q106 84 86 82z" fill="${d}"/>`;
 if(has('spikes')){let t='';for(const a of [-60,-30,0,30,60])t+=`<path d="M52 44L60 24L68 44z" transform="rotate(${a} 60 72)"/>`;back+=`<g fill="${d}">${t}</g>`}
 if(has('fins')){const f=`<path d="M28 80L8 92L30 92z" fill="${d}"/>`;back+=f+mir(f)}
 if(has('shell'))back+=`<ellipse cx="60" cy="68" rx="${c.shape[0]+10}" ry="${c.shape[1]+8}" fill="${d}"/>`;
 if(has('leaf'))front+=`<path d="M60 44Q70 26 88 28Q76 46 60 44z" fill="#3fae49" stroke="#1f6e2a" stroke-width="2"/>`;
 if(has('flame'))front+=`<path d="M60 18C72 30 78 38 72 50C68 42 64 44 64 50C58 40 50 42 52 50C42 40 48 28 60 18z" fill="#ffc93f" stroke="#d2611a" stroke-width="2"/>`;
 if(has('antenna')){const a=`<path d="M52 44Q48 28 40 22" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="22" r="5" fill="${l}" stroke="${d}" stroke-width="2"/>`;front+=a+mir(a)}
 if(has('crown'))front+=`<path d="M46 46L44 30L53 38L60 26L67 38L76 30L74 46z" fill="#ffd23f" stroke="#c48a00" stroke-width="2" stroke-linejoin="round"/>`;
 if(has('beak'))front+=`<path d="M51 77Q60 71 69 77Q60 86 51 77z" fill="#ffc93f" stroke="#c48a00" stroke-width="2" stroke-linejoin="round"/>`;
 const m=c.mark,ry=c.shape[1];
 if(m==='belly')front+=`<ellipse cx="60" cy="${72+ry*.38}" rx="${c.shape[0]*.58}" ry="${ry*.46}" fill="${l}"/>`;
 if(m==='spots')front+=`<g fill="${d}" opacity=".55"><circle cx="36" cy="80" r="5"/><circle cx="86" cy="76" r="6"/><circle cx="78" cy="92" r="3.5"/><circle cx="44" cy="94" r="3"/></g>`;
 if(m==='stripes')front+=`<g stroke="${d}" stroke-width="4" stroke-linecap="round" opacity=".6" fill="none"><path d="M32 74h9M30 84h10M88 74h-9M90 84h-10"/></g>`;
 if(m==='star')front+=`<path d="M60 80l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.7-7 3.7 1.5-7.5-5.5-5 7.5-1z" fill="${l}"/>`;
 return[back,front]};
const ELS=['wind','fire','water','earth','thunder','electric'];
/* 把 AI 回来的东西（或者 null）整理成安全的角色数据；不合法的字段都换成随机的合法值 */
const mkLook=(o,seed)=>{o=o&&typeof o==='object'?o:{};const hex=/^#[0-9a-f]{6}$/i;const col=(v,d)=>typeof v==='string'&&hex.test(v)?v:d;
 const one=(v,a)=>a.includes(v)?v:pick(a);const e=one(o.element,ELS);const base=ELEM[e].c[0];
 const nm=typeof o.name==='string'?o.name.replace(/[^\p{Script=Han}]/gu,'').slice(0,4):'';
 return{id:'custom',name:nm.length>=2?nm:ELEM[e].n+pick(['宝','宝宝','小子','球球','豆豆']),element:e,
  body:col(o.body,base),belly:col(o.belly,'#fff4dc'),dark:col(o.dark,'#3a2a2a'),shape:BODY[o.shape]||BODY.round,
  ears:one(o.ears,EARS),extra:one(o.extra,EXTRA),mark:one(o.mark,MARK),ring:o.eyes==='big'?1:0,
  eyes:o.eyes==='big'?[47,64,73,64,6]:undefined,desc:typeof o.desc==='string'?o.desc.slice(0,20):''}};
/* 一张卡用哪个画像：画画生成的 look 优先，其次内置 */
const look=card=>card&&(card.look||(card.builtin&&byId(card.builtin)))||null;
const drawPrompt=`这是一个小朋友画的画（可能是手绘的怪兽、动物或任何东西）。请把它变成儿童对战游戏里的一只可爱小精灵。
画风是圆滚滚的身体加零件，你只需要挑零件和颜色。尽量贴近画里的颜色、形状和特征。只输出一个 JSON 对象，不要其他文字。
字段：
name：小精灵的名字，2到3个汉字，只用小学一年级就会的简单字（比如 大 小 山 石 火 水 风 花 鸟 星 云 宝 球 牛 羊 马 虫 鱼 月 日 雨 电 雷 土）
element：wind fire water earth thunder electric 选最像的一个
body：身体主色 #rrggbb，用画里最主要的颜色，要鲜艳
belly：肚子和耳朵内侧的浅色 #rrggbb
dark：深色描边/斑点色 #rrggbb
shape：round tall wide small 选一个
ears：none round pointy long horns cat 选一个
extra：none wings tail spikes leaf flame antenna fins crown shell 选一个最明显的特征
mark：none belly spots stripes star 选一个
eyes：normal 或 big
desc：一句温柔的介绍，不超过12个字，用简单的字`;

const SHAPES=['beam','flame','comet','orbs','meteor','bolt','chain','jet','wave','tornado','blades','slash','pillar','quake','boulder','vines','rain','holy','explosion','swarm','vortex'];
const PARTS=['dot','star','heart','petal','shard','bubble','spark','rock'];
const ELEM={
 wind:{n:'风',c:['#00c9a7','#b8ffe9','#ffffff'],p:'petal'},
 fire:{n:'火',c:['#ff3d00','#ffb300','#fff3b0'],p:'dot'},
 water:{n:'水',c:['#0066ff','#00d0ff','#e0fbff'],p:'bubble'},
 earth:{n:'土',c:['#8a4b14','#d89a4a','#ffe2a8'],p:'rock'},
 thunder:{n:'雷',c:['#5b3cff','#b9a8ff','#ffffff'],p:'spark'},
 electric:{n:'电',c:['#ffc400','#fff36b','#ffffff'],p:'spark'}
};
const SHOUT={wind:'呼呼呼，大风来了！',fire:'哇，好大的火！',water:'哗啦啦，水来了！',earth:'轰隆隆，大石头！',thunder:'咔嚓，打雷了！',electric:'噼里啪啦，电到了！'};
/* 招式名只用一年级就会学到的字，每个名字里都有这个元素的字，多看几遍就认识了 */
const CAT=[
 ['wind','大风吹','tornado'],['wind','风刀飞飞','blades'],
 ['fire','大火球','comet'],['fire','火从天上来','meteor'],
 ['water','大水花','wave'],['water','水泡泡','swarm'],
 ['earth','大石头','boulder'],['earth','土山长高','pillar'],
 ['thunder','天上打雷','bolt'],['thunder','雷声大大','bolt','dot','explosion'],
 ['electric','电光球','orbs'],['electric','一道电光','chain']
];
const catSpec=([e,name,shape,p,shape2])=>({name,element:e,shape,shape2:shape2||'none',particle:p||ELEM[e].p,colors:ELEM[e].c,size:2,count:2,creativity:6,shout:SHOUT[e],comment:'经典招式，好帅呀！',said:name,cat:1});
const KW=[[/风|旋风|吹|飞|刀|叶|花|草|树|藤/,'wind'],[/火|焰|炎|烧|熔岩|太阳|热/,'fire'],[/水|海|浪|雨|泡|冰|雪|冻|霜/,'water'],[/土|石|岩|地震|山|沙|大地|地/,'earth'],[/雷|霹雳|暗|影|黑|夜|洞/,'thunder'],[/电|伏特|闪电|光|星|金/,'electric']];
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
name：技能名，3到5个汉字。小朋友刚开始学认字，只用小学一年级就会学到的简单常用字（比如 大 小 天 上 下 山 石 风 火 水 土 雷 电 花 鸟 飞 来 了），最好包含所选元素的那个字，尽量保留孩子原话里的词
element：从 wind(风) fire(火) water(水) earth(土) thunder(雷) electric(电) 中选最符合的一个
shape：从下面选最贴切的一个：beam(光束) flame(喷火或喷射) comet(一颗巨大的球) orbs(连发的追踪弹) meteor(从天而降的一群陨石) bolt(天上劈下的闪电) chain(连到对手身上的电流) jet(高压水柱) wave(巨浪或冲击波) tornado(龙卷) blades(飞出去的风刃或叶片) slash(近身斩击) pillar(地面冲出的柱子或尖刺) quake(地震裂地掀起石块) boulder(巨石砸下) vines(藤蔓缠绕) rain(箭雨或冰雨从天而降) holy(天上照下的光柱) explosion(大爆炸) swarm(一大群小东西飞过去) vortex(黑洞漩涡)
shape2：可以再选一个形状组合起来更华丽，不需要就填 none
particle：从 dot star heart petal shard bubble spark rock 中选一个，最像技能里的小东西
colors：3个十六进制颜色，从主色到高光，鲜艳并符合描述
size：1到3，技能有多大
count：1到3，东西有多少
creativity：1到10，想象力评分，要鼓励小朋友，通常给6以上，特别新奇的给9或10
shout：温柔活泼的小姐姐解说，用简单的字，不超过10个字
comment：温柔地夸奖小朋友的想象力，不超过14个字`;

/* ---------- 拍角色图 → 角色 + 8 招 ---------- */
const MOVES=8;
const heroPrompt=drawPrompt.replace('这是一个小朋友画的画（可能是手绘的怪兽、动物或任何东西）。请把它变成儿童对战游戏里的一只可爱小精灵。',
 '这是一张照片，上面是一个角色（可能是卡片上印的角色、玩具，或者小朋友画的画）。请把它变成儿童对战游戏里的一只可爱小精灵，并想象它会的全部招式。')+`
moves：这个角色的 8 个招式，数组，正好 8 个对象。仔细看它的样子、颜色、身上的东西和性格，想象它会怎么打架：
  有远处发射的、近身的、从天上掉下来的、从地下冒出来的、连发的、一大群的，第 8 招是它最厉害的大绝招。
  大部分用它自己的属性，可以有一两招别的属性。8 个名字不能重复，也不要都是「大X」。
  每个对象的字段：
  name：招式名，2到4个汉字，只用小学一年级就会的简单字（比如 大 小 天 上 下 山 石 风 火 水 土 雷 电 花 鸟 飞 来 了 星 光 牙 尾 头），最好和它身上的特征有关
  element：wind fire water earth thunder electric 选一个
  shape：从 beam flame comet orbs meteor bolt chain jet wave tornado blades slash pillar quake boulder vines rain holy explosion swarm vortex 中选，8 招尽量用不同的
  shape2：再选一个组合起来更华丽，不需要就填 none
  particle：从 dot star heart petal shard bubble spark rock 中选一个
  colors：3 个 #rrggbb，从主色到高光
  size：1到3；count：1到3
  creativity：5到9，大绝招给10
  shout：温柔活泼的小姐姐解说，不超过10个字`;
/* 本地凑 8 招：没有 Claude 时用，按属性从经典招式里挑 */
const movesLocal=el=>{el=ELEM[el]?el:'fire';const mine=CAT.filter(c=>c[0]===el),rest=CAT.filter(c=>c[0]!==el).sort(()=>Math.random()-.5);
 const out=[...mine,...rest].slice(0,MOVES).map(catSpec);out[MOVES-1]={...out[MOVES-1],creativity:10,size:3};return out};
const cleanMoves=(arr,el)=>{const out=[],seen=new Set();for(const o of Array.isArray(arr)?arr:[]){if(!o||typeof o!=='object')continue;
  const nm=typeof o.name==='string'?o.name.replace(/[^\p{Script=Han}]/gu,'').slice(0,5):'';if(nm.length<2||seen.has(nm))continue;seen.add(nm);
  const m=clean({...o,name:nm},nm);delete m.said;delete m.comment;out.push(m);if(out.length>=MOVES)break}
 for(const m of movesLocal(el)){if(out.length>=MOVES)break;if(!seen.has(m.name)){seen.add(m.name);out.push(m)}}
 return out};
/* 照片看完以后的结果：角色样子 + 8 招 */
const mkHero=o=>{const look=mkLook(o);return{look,moves:cleanMoves(o&&o.moves,look.element)}};

/* ---------- 防守：几十种防守招式 ----------
   kind：block 挡住一部分 / dodge 有机会全闪开 / reflect 挡一部分还弹回去 / heal 挡一部分再回血 / counter 挡一部分再打回去
   vis：大屏上的样子。b 挡掉的比例，c 闪开的机会，r 弹回的比例，h 回多少血，k 打回去多少
   名字只用简单字，每个都能在说话时被认出来（kw） */
const D=(id,name,el,kind,vis,o,kw,desc)=>({id,name,el,kind,vis,...o,kw,desc});
const DEFS=[
 D('shuiqiang','水墙','water','block','wall',{b:.55},/水墙|水做的墙|一面水/,'竖起一面水墙'),
 D('paopao','泡泡罩','water','block','bubble',{b:.5},/泡泡|水泡|泡/,'躲进大泡泡里'),
 D('dalang','大浪推回去','water','reflect','wall',{b:.4,r:.3},/浪|推回去/,'掀起大浪把攻击推回去'),
 D('bingdun','冰盾','water','block','wall',{b:.6},/冰|雪|冻/,'变出冰做的盾'),
 D('yushui','雨水回血','water','heal','heal',{b:.3,h:14},/雨|喝水/,'下雨补充力气'),
 D('qianshui','潜水','water','dodge','dig',{c:.6},/潜水|跳进水|游走|水里/,'潜到水下躲开'),
 D('huahua','滑走','water','dodge','side',{c:.6},/滑|溜冰/,'在冰上一滑就躲开'),
 D('baobao','抱一抱','water','heal','heal',{b:.35,h:12},/抱|好朋友|朋友|爱/,'抱一抱，大家做朋友'),
 D('huoqiang','火墙','fire','block','wall',{b:.5},/火墙|火焰墙|火做的墙/,'竖起一面火墙'),
 D('huoqiu','火球打回去','fire','counter','mirror',{b:.35,k:14},/打回去|反击|火球/,'挡一下再用火球打回去'),
 D('huoquan','火圈','fire','block','tornado',{b:.5},/火圈|火环|转火/,'身边转起火圈'),
 D('shaodiao','烧掉它','fire','block','armor',{b:.55},/烧/,'把攻击烧掉'),
 D('huojian','火箭飞走','fire','dodge','jump',{c:.6},/火箭|飞走/,'像火箭一样飞走'),
 D('taiyang','太阳光','fire','heal','heal',{b:.25,h:15},/太阳|晒/,'晒太阳补充力气'),
 D('chidiao','吃掉它','fire','heal','heal',{b:.4,h:10},/吃|吞|咬/,'张大嘴把攻击吃掉'),
 D('tuqiang','土墙','earth','block','wall',{b:.6},/土墙|泥墙|墙/,'竖起一面土墙'),
 D('shidun','大石头盾','earth','block','wall',{b:.65},/石|盾/,'举起大石头当盾'),
 D('zuandi','钻地洞','earth','dodge','dig',{c:.65},/地洞|钻地|钻进土|地下|挖洞|钻/,'钻进地洞躲开'),
 D('shazi','沙子罩','earth','block','fog',{b:.45},/沙/,'扬起沙子挡住'),
 D('shijia','石头衣','earth','block','armor',{b:.55},/甲|盔甲|硬|铁|衣服/,'穿上石头做的衣服'),
 D('dashan','大山挡','earth','block','wall',{b:.7},/大山|山/,'变出一座大山挡在前面'),
 D('suoqiu','缩成球','earth','block','armor',{b:.5},/缩|滚|球/,'缩成一个硬硬的球'),
 D('dunxia','抱头蹲下','earth','block','armor',{b:.35},/蹲|抱头|趴/,'抱着头蹲下'),
 D('tanhui','弹回去','earth','reflect','mirror',{b:.3,r:.4},/弹/,'像弹簧一样弹回去'),
 D('fengqiang','风墙','wind','block','wall',{b:.5},/风墙/,'竖起一面风墙'),
 D('chuihui','大风吹回去','wind','reflect','tornado',{b:.35,r:.35},/吹回去|吹走|吹跑|大风|吹/,'大风把攻击吹回去'),
 D('xuanfeng','旋风罩','wind','block','tornado',{b:.5},/旋风|龙卷|转圈|转/,'身边转起旋风'),
 D('tiaogao','跳得高高','wind','dodge','jump',{c:.6},/跳/,'一下跳得高高的'),
 D('feitian','飞到天上','wind','dodge','jump',{c:.65},/飞|翅膀|天上/,'扇翅膀飞到天上'),
 D('shuye','树叶罩','wind','block','bubble',{b:.45},/叶|树|花|草/,'用好多树叶挡住'),
 D('bianxiao','变小','wind','dodge','side',{c:.55},/变小/,'一下变得小小的'),
 D('leiwang','雷电网','thunder','block','wall',{b:.5},/网/,'张开一张雷电网'),
 D('leipi','雷打回去','thunder','counter','mirror',{b:.3,k:16},/打雷|雷劈|劈/,'挡一下再用雷打回去'),
 D('wuyun','躲进云里','thunder','dodge','fog',{c:.55},/云/,'躲进黑黑的云里'),
 D('xiapao','大叫吓跑','thunder','block','armor',{b:.4},/吓|吼|叫|大声|喊/,'大叫一声把攻击吓跑'),
 D('heiying','变黑影','thunder','dodge','fog',{c:.6},/影|黑|隐身|看不见/,'变成黑影看不见'),
 D('zhuangshui','假装睡觉','thunder','dodge','fog',{c:.45},/睡|假装/,'假装睡着了'),
 D('jiaoting','大声喊停','thunder','block','armor',{b:.45},/停|不要|住手/,'大喊一声：停！'),
 D('diandun','电光盾','electric','block','bubble',{b:.55},/电盾|光盾|电光/,'变出发光的电盾'),
 D('kuaipao','一闪就跑','electric','dodge','side',{c:.65},/跑|一闪|闪|溜/,'像闪电一样跑开'),
 D('dianyixia','电一下','electric','counter','armor',{b:.35,k:14},/电一下|电他|电它|触电|电/,'挡一下再电一下对手'),
 D('jingzi','光镜子','electric','reflect','mirror',{b:.3,r:.45},/镜|反光/,'变出镜子把攻击照回去'),
 D('xingxing','星星罩','electric','block','bubble',{b:.5},/星/,'好多星星围成罩子'),
 D('chongdian','充电回血','electric','heal','heal',{b:.3,h:14},/充电|电池|回血|补血/,'给自己充电'),
 D('fenshen','分身','electric','dodge','side',{c:.6},/分身|好多个|变出/,'变出好多个自己'),
 D('guangqiu','光球挡','electric','block','bubble',{b:.5},/光球|光/,'变出光球挡住')
];
const defById=id=>DEFS.find(d=>d.id===id)||null;
/* 属性克制：防守的属性能克这一招时，挡得更多，还会说出原因 */
const COUNTER={water:{fire:'水能灭火！'},earth:{electric:'土能挡电！',thunder:'土能挡雷！',water:'土能挡水！'},
 wind:{earth:'风吹走了沙土！',fire:'风把火吹回去！'},fire:{wind:'火烧掉了树叶！'},thunder:{wind:'雷声吓跑了大风！'},electric:{water:'电光打散了水！'}};
const suggestDefs=(atkEl,n=4)=>{const pool=DEFS.slice().sort(()=>Math.random()-.5),out=[];
 const strong=pool.find(d=>COUNTER[d.el]&&COUNTER[d.el][atkEl]);if(strong)out.push(strong);
 for(const d of pool){if(out.length>=n)break;if(!out.includes(d)&&!out.some(x=>x.vis===d.vis&&x.el===d.el))out.push(d)}
 return out.sort(()=>Math.random()-.5)};
/* 孩子说的防守 → 最像的一招 */
const defLocal=t=>{t=String(t||'');const hit=DEFS.find(d=>d.kw.test(t));if(hit)return hit;
 const e=(KW.find(k=>k[0].test(t))||[])[1];if(e)return DEFS.find(d=>d.el===e&&d.kind==='block');return pick(DEFS.filter(d=>d.kind==='block'))};
const defPrompt=(heroName,atkName,t)=>`儿童对战游戏。${heroName}正在被「${atkName}」攻击，小朋友说出了防守办法：「${t}」
从下面的防守招式里选最贴近小朋友说法的一个，只输出 JSON：{"id":"..."}，不要其他文字。
${DEFS.map(d=>`${d.id}：${d.name}（${d.desc}）`).join('\n')}`;
/* 结算：base 是这一招的基础伤害；ap 攻击力度 0.6~1.6；dp 防守力度 0.6~1.4 */
/* 基础伤害：有防守以后一局大约 10 回合（每边 5 招左右） */
const atkBase=c=>(20+(+c||5)*5)*(.9+Math.random()*.2);
const resolve=(spec,base,ap,def,dp)=>{const dmg=Math.round(base*ap);if(!def)return{dmg,back:0,heal:0,outcome:'none',strong:''};
 const strong=(COUNTER[def.el]&&COUNTER[def.el][spec.element])||'';const r={dmg:0,back:0,heal:0,strong,outcome:def.kind};
 if(def.kind==='dodge'){const ch=Math.min(.92,def.c*dp+(strong?.2:0));if(Math.random()<ch)r.outcome='dodge';else{r.outcome='miss';r.dmg=Math.round(dmg*.9)}return r}
 const b=Math.min(.92,def.b*dp+(strong?.3:0));r.block=b;r.dmg=Math.round(dmg*(1-b));
 if(def.kind==='reflect')r.back=Math.round(dmg*def.r*Math.min(1.3,dp));
 if(def.kind==='counter')r.back=Math.round(def.k*dp);
 if(def.kind==='heal')r.heal=Math.round(def.h*dp);
 return r};
const outcomeText=r=>({dodge:'闪开了！',miss:'没闪开！',reflect:'弹回去了！',counter:'还打回去了！',heal:'还回了血！',block:r.block>=.65?'挡住了！':'挡住了一些！'})[r.outcome]||'';
/* 点点点：3 秒里点了几下 → 力度 */
const atkPower=taps=>Math.round((.6+Math.min(1,(taps||0)/22))*100)/100;
const defPower=taps=>Math.round((.6+Math.min(1,(taps||0)/22)*.8)*100)/100;

const api={MOVES,heroPrompt,movesLocal,cleanMoves,mkHero,DEFS,defById,atkBase,COUNTER,suggestDefs,defLocal,defPrompt,resolve,outcomeText,atkPower,defPower,C,byId,draw,mkLook,look,drawPrompt,EARS,EXTRA,MARK,SHAPES,PARTS,ELEM,SHOUT,CAT,catSpec,local,clean,designPrompt};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.SHARED=api;
})(this);
