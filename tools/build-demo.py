#!/usr/bin/env python3
"""把大屏页面改成一个不需要服务器的单页演示：demo/index.html + demo/shared.js

- 对战逻辑在页面里跑（代替 server.mjs）
- 出招按钮放在大屏文字框右边（代替手机）
- 大厅里点选小精灵，或者上传一张画，让 Claude 变成小精灵（在 Claude 的 artifact 里用 sample 能力）
用法：python3 tools/build-demo.py
"""
import pathlib, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'public/screen.html').read_text()
out = ROOT / 'demo'
out.mkdir(exist_ok=True)
shutil.copy(ROOT / 'public/shared.js', out / 'shared.js')
shutil.copy(ROOT / 'public/arena3d.js', out / 'arena3d.js')


def sub(old, new, s, count=1):
    assert old in s, old[:80]
    return s.replace(old, new, count)


s = src
s = sub('<title>大招工坊 · 大屏</title>', '<title>大招工坊</title>\n<meta name="claude:search" content="给小朋友识字的双人 3D 小精灵对战游戏，有草地、海边、火山、雪山四个场景。两边各选一只圆滚滚的小精灵，或者上传一张自己画的画让 AI 变成小精灵；轮流点风、火、水、土、雷、电出招，看大招特效，每一招的名字都带拼音、一个字一个字地读出来。画面是白天草地上的回合制对战：信息框、血条和底部文字框。">', s)
s = sub('<link rel="stylesheet" href="/fonts/wenkai.css">',
        '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/lxgwwenkaigbscreen.css">', s)
s = sub('<script src="/shared.js"></script>', '<script src="shared.js"></script>', s)
s = sub('<script src="/arena3d.js"></script>', '<script src="arena3d.js"></script>', s)
s = sub("/vendor/three/three.module.js", "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js", s)
s = sub('<script src="/vendor/pinyin.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/pinyin-pro@3.29.5/dist/index.js"></script>', s)

# ---------- 样式 ----------
CSS = r'''
/* 演示版：出招按钮在文字框里，大厅里点选或画一只 */
.box{justify-content:space-between;gap:2vw}
.acts{display:grid;grid-template-columns:auto repeat(3,auto);gap:.8vh .8vw;flex:none;align-items:stretch}
.mic{grid-row:span 2;width:clamp(64px,6.4vw,124px);border:0;border-radius:50%;align-self:center;aspect-ratio:1;background:var(--red);color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 0 #9c1c12}
.mic svg{width:52%;height:52%;fill:currentColor}
.mic.live{animation:pulse 1s ease-in-out infinite;background:#d61f12}
@keyframes pulse{50%{box-shadow:0 5px 0 #9c1c12,0 0 0 14px #ef4b3f44}}
.mic:focus-visible{outline:4px solid var(--sun);outline-offset:3px}
.say{display:flex;gap:1vw;align-items:center}
.say[hidden]{display:none}
.say input{font:inherit;font-size:clamp(24px,2.2vw,44px);border:3px solid #c9d0de;border-radius:14px;padding:.4vh 1vw;width:min(36vw,520px);background:#fff;color:var(--ink)}
.say button{font:inherit;font-size:clamp(22px,2vw,40px);border:0;border-radius:14px;background:var(--red);color:#fff;padding:.4vh 1.4vw;cursor:pointer}
.acts[hidden]{display:none}
.box:has(.acts:not([hidden])) .more{display:none}
.act{border:4px solid color-mix(in srgb,var(--c) 70%,#000);border-radius:14px;background:color-mix(in srgb,var(--c) 22%,#fff);display:grid;justify-items:center;padding:.2vh .9vw .6vh;cursor:pointer;font:inherit;color:var(--ink);box-shadow:0 4px 0 color-mix(in srgb,var(--c) 60%,#000)}
.act:active{transform:translateY(3px);box-shadow:0 1px 0 color-mix(in srgb,var(--c) 60%,#000)}
.act:focus-visible,.pk:focus-visible,.drawb:focus-within,.again button:focus-visible{outline:4px solid var(--sun);outline-offset:3px}
.act i{font:700 clamp(12px,1vw,20px)/1.2 var(--ui);font-style:normal;color:#5b6378}
.act b{font-weight:400;font-size:clamp(28px,3vw,62px);line-height:1}
.acts.def{grid-template-columns:auto repeat(2,auto)}.acts.mv{grid-template-columns:auto repeat(4,auto)}.act.d b{font-size:clamp(24px,2.2vw,46px);white-space:nowrap}
.pan .picks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.6vw;width:100%}
.pk{border:3px solid transparent;border-radius:16px;background:#f4f6fb;padding:2px;cursor:pointer;aspect-ratio:1}
.pk svg{width:100%;height:100%;display:block}
.pk[aria-pressed=true]{border-color:var(--sc);background:color-mix(in srgb,var(--sc) 14%,#fff)}
.drawb{position:relative;overflow:hidden;border-radius:16px;background:var(--sun);display:grid;place-items:center;font-size:clamp(18px,1.5vw,30px);line-height:1.1;box-shadow:0 4px 0 #c99a00;cursor:pointer;aspect-ratio:1;text-align:center}
.drawb input{position:absolute;inset:0;opacity:0;cursor:pointer}
.pan .cardv{position:relative}
.pan .cardv .orig{position:absolute;right:-18%;bottom:-6%;width:42%;border:5px solid #fff;border-radius:6px;box-shadow:0 4px 12px #0004;transform:rotate(8deg);background:#fff}
.pan .cardv .magic{font-size:clamp(30px,2.4vw,52px);animation:wob 1s ease-in-out infinite}
@keyframes wob{50%{transform:scale(1.08) rotate(-3deg)}}
.pan .st{font-size:clamp(20px,1.5vw,32px);color:#5b6378;min-height:1.4em}
.again{display:flex;gap:2vw}
.again button{border:0;border-radius:99px;font:inherit;font-size:clamp(28px,2.4vw,52px);padding:.6vh 3vw;cursor:pointer;background:var(--sun);color:var(--ink);box-shadow:0 6px 0 #b38600}
.again button.g{background:#eef1f7;box-shadow:0 6px 0 #c9d0de}
@media(max-width:820px){.box{height:auto;min-height:20vh;flex-direction:column;align-items:stretch;padding:1.4vh 3vw}.box p{font-size:clamp(26px,6vw,46px)}.acts{justify-content:center;grid-template-columns:repeat(7,auto)}.mic{grid-row:auto;width:54px}.say input{width:60vw}.act{padding:.2vh 1.6vw .4vh}.pan .picks{grid-template-columns:repeat(4,minmax(0,1fr))}.lobby{width:94vw}}
@media(prefers-reduced-motion:reduce){.pan .cardv .magic,.mic.live{animation:none}}
</style>'''
s = sub('</style>', CSS, s)

# ---------- 结构 ----------
s = sub('<div class="box" id="box" hidden><p id="line"></p>',
        '<div class="box" id="box" hidden><div><p id="line"></p><form class="say" id="say" hidden><input id="sayI" maxlength="30" autocomplete="off" placeholder="说出你的大招" aria-label="大招"><button>出招</button></form></div><div class="acts" id="acts" hidden></div>', s)
pan = lambda side, k, n: (f'<div class="pan" style="--sc:var(--{side})"><h2>{n}</h2><div class="cardv" id="c{k}"></div>'
                          f'<p class="st" id="s{k}">选一只，或者拍角色图</p><div class="picks" id="p{k}" data-side="{side}"></div></div>')
s = re.sub(r'<div class="pan" style="--sc:var\(--red\)">.*?</div></div>\n\s*<div class="pan" style="--sc:var\(--blue\)">.*?</div></div>',
           pan('red', 'Red', '红方') + '\n      ' + pan('blue', 'Blue', '蓝方'), s, count=1, flags=re.S)
s = sub('<div class="tiles" id="winTiles"></div></div>',
        '<div class="tiles" id="winTiles"></div><div class="again"><button id="again">再来一局</button><button class="g" id="swap">换小精灵</button></div></div>', s)

# ---------- 逻辑：本地对战代替服务器 ----------
s = sub("playing=null;lastKey='';render();overSpeak();fetch('/api/done',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:m.id})}).catch(()=>{})};",
        "playing=null;lastKey='';render();overSpeak();done(m.id)};", s)
s = sub("fetch('/api/info').then(r=>r.json()).then(j=>{$('qrRed').src='/api/qr?text='+encodeURIComponent(j.phone.red);$('qrBlue').src='/api/qr?text='+encodeURIComponent(j.phone.blue)});\n", '', s)
# 出招按钮跟着回合显示
s = sub("  if(key!==lastKey&&performance.now()>introUntil){lastKey=key;",
        "  $('acts').hidden=!!G.busy&&G.busy.stage!=='defend';$('acts').style.setProperty('--sc',SIDE[who].col);\n  if(key!==lastKey&&performance.now()>introUntil){lastKey=key;", s)
s = sub("const bat=G.phase==='battle'||", "if(G.phase!=='battle'||playing)$('acts').hidden=true;\n const bat=G.phase==='battle'||", s)
s = sub("$('c'+k).innerHTML=cardHtml(c);", "if(!magic[s])$('c'+k).innerHTML=cardHtml(c)+(c&&c.drawing?`<img class=\"orig\" src=\"${c.drawing}\" alt=\"画\">`:'');", s)

LOCAL = r'''
/* ---------- 演示版：对战逻辑在页面里跑 ---------- */
const PY=t=>{try{return pinyinPro.pinyin(t,{type:'all'}).map(x=>x.isZh?x.pinyin:'')}catch(e){return[]}};
const TYPE2EL={fire:'fire',water:'water',grass:'wind'};
const GS={phase:'lobby',turn:'red',hp:{red:MAX,blue:MAX},card:{red:null,blue:null},busy:null,winner:null,wins:{red:0,blue:0},learned:[]};
const other=s=>s==='red'?'blue':'red';
const withPy=c=>c&&{...c,py:PY(c.name)};
const sync=()=>handle({type:'state',phase:GS.phase,turn:GS.turn,hp:{...GS.hp},max:MAX,card:{red:withPy(GS.card.red),blue:withPy(GS.card.blue)},learned:GS.learned,busy:GS.busy&&{side:GS.busy.side,text:GS.busy.text,stage:GS.busy.stage,name:GS.busy.name,el:GS.busy.el},winner:GS.winner,wins:GS.wins});
const learn=n=>{for(const ch of String(n))if(/\p{Script=Han}/u.test(ch)&&!GS.learned.some(x=>x.ch===ch))GS.learned.push({ch,py:PY(ch)[0]})};
let startT=null;
const maybeStart=()=>{clearTimeout(startT);if(GS.phase!=='lobby'||!GS.card.red||!GS.card.blue)return;
 startT=setTimeout(()=>{if(GS.phase!=='lobby'||!GS.card.red||!GS.card.blue)return;Object.assign(GS,{phase:'battle',turn:'red',hp:{red:MAX,blue:MAX},winner:null,busy:null,learned:[]});handle({type:'start'});actsFor('atk');sync()},1200)};
const setCard=(side,c)=>{GS.card[side]=c;maybeStart();sync()};
let seq=0;
/* 出招后先轮到对手防守：点一个防守办法，或者说出来；20 秒没防就直接打中 */
const fire=(id,side,spec)=>{if(!GS.busy||GS.busy.id!==id)return;spec.py=PY(spec.name);
 Object.assign(GS.busy,{stage:'defend',spec,base:SHARED.atkBase(spec.creativity),name:spec.name,el:spec.element,defs:SHARED.suggestDefs(spec.element)});
 GS.busy.timer=setTimeout(()=>settle(id,null),20000);actsFor('def');sync()};
const settle=(id,def)=>{const b=GS.busy;if(!b||b.id!==id||b.stage==='play')return;clearTimeout(b.timer);
 const side=b.side,foe=other(side),prev={...GS.hp},r=SHARED.resolve(b.spec,b.base,1,def,1);
 GS.hp[foe]=Math.max(0,GS.hp[foe]-r.dmg);if(GS.hp[foe]>0)GS.hp[foe]=Math.min(MAX,GS.hp[foe]+r.heal);else r.heal=0;
 if(r.back)GS.hp[side]=Math.max(1,GS.hp[side]-r.back);
 learn(b.spec.name);if(def)learn(def.name);b.stage='play';actsFor('atk');sync();
 handle({type:'cast',id,side,spec:b.spec,ap:1,dp:1,r,prev,hp:{...GS.hp},ko:GS.hp[foe]<=0,def:def&&{id:def.id,name:def.name,py:PY(def.name),el:def.el,kind:def.kind,vis:def.vis}})};
const castMove=i=>{if(GS.phase!=='battle'||GS.busy)return;const side=GS.turn,m=GS.card[side].moves[i];if(!m)return;const id=++seq;GS.busy={id,side,text:m.name,stage:'design'};fire(id,side,{...m,said:m.name})};
const castLocal=e=>{if(GS.phase!=='battle'||GS.busy)return;const side=GS.turn;
 const ids=SHARED.CAT.map((c,i)=>c[0]===e?i:-1).filter(i=>i>=0);const spec=SHARED.catSpec(SHARED.CAT[ids[Math.floor(Math.random()*ids.length)]]);
 const id=++seq;GS.busy={id,side,text:spec.name,stage:'design'};fire(id,side,spec)};
/* 说出来的防守：Claude 从防守清单里挑一个；连不上就按关键词挑 */
const defText=async t=>{t=String(t).trim().slice(0,40);const b=GS.busy;if(!t||!b||b.stage!=='defend')return;b.stage='thinking';clearTimeout(b.timer);$('acts').hidden=true;$('line').textContent=`「${t}」`;
 let def=null;if(sample){try{const r=await sample(SHARED.defPrompt(GS.card[other(b.side)].name,b.name,t),{modelTier:'quick'});const m=String(r.text||'').match(/"id"\s*:\s*"([a-z]+)"/);if(m)def=SHARED.defById(m[1])}catch(e){}}
 settle(b.id,def||SHARED.defLocal(t))};
const said=t=>GS.busy&&GS.busy.stage==='defend'?defText(t):castText(t);
/* 喊出来的大招：Claude 设计特效；连不上就按关键词设计 */
const castText=async t=>{t=String(t).trim().slice(0,30);if(!t||GS.phase!=='battle'||GS.busy)return;const side=GS.turn,id=++seq;
 GS.busy={id,side,text:t,stage:'design'};sync();$('line').textContent=`「${t}」`;let spec=null;
 if(sample){try{const r=await sample(SHARED.designPrompt(GS.card[side].name,t),{modelTier:'quick'});const m=String(r.text||'').match(/\{[\s\S]*\}/);if(m)spec=SHARED.clean(JSON.parse(m[0]),t)}catch(e){}}
 fire(id,side,spec||SHARED.clean(null,t))};
const done=id=>{if(!GS.busy||GS.busy.id!==id)return;const side=GS.busy.side;GS.busy=null;
 if(GS.hp[other(side)]<=0){GS.phase='over';GS.winner=side;GS.wins[side]++}else GS.turn=other(side);actsFor('atk');sync()};

/* 出招按钮：六个元素字 */
const MIC='<button class="mic" id="mic" type="button" aria-label="说出来"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zm7-4a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.92V21h-3a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.08A7 7 0 0 0 19 11z"/></svg></button>';
const actsFor=mode=>{const b=GS.busy;$('acts').classList.toggle('def',mode==='def');$('sayI').placeholder=mode==='def'?'说出你的防守':'说出你的大招';
 $('acts').innerHTML=MIC+(mode==='def'?b.defs.map(d=>`<button class="act d" type="button" data-d="${d.id}" style="--c:${ELEM[d.el].c[0]}" aria-label="${d.name}"><i>${PY(d.name).join(' ')}</i><b>${d.name}</b></button>`).join('')
  :(GS.card[GS.turn]&&GS.card[GS.turn].moves?GS.card[GS.turn].moves.map((m,i)=>`<button class="act d" type="button" data-m="${i}" style="--c:${ELEM[m.element].c[0]}" aria-label="${m.name}"><i>${PY(m.name).join(' ')}</i><b>${m.name}</b></button>`).join('')
  :Object.entries(ELEM).map(([k,v])=>`<button class="act" type="button" data-e="${k}" style="--c:${v.c[0]}" aria-label="${v.n}"><i>${PY(v.n)[0]||''}</i><b>${v.n}</b></button>`).join('')));
 $('acts').classList.toggle('mv',mode!=='def'&&!!(GS.card[GS.turn]&&GS.card[GS.turn].moves))};
actsFor('atk');
$('acts').addEventListener('click',e=>{const b=e.target.closest('.act');if(!b)return;audio();sayOff();if(b.dataset.e)castLocal(b.dataset.e);else if(b.dataset.m)castMove(+b.dataset.m);else if(b.dataset.d&&GS.busy&&GS.busy.stage==='defend')settle(GS.busy.id,SHARED.defById(b.dataset.d))});
/* 话筒：点一下开始听，再点一下出招。没有听写时，改成打字 */
let dict=null,live=false,heard='',part='';
(async()=>{try{dict=window.claude&&await window.claude.use('dictation')}catch(e){dict=null}
 if(!dict)return;
 dict.onPartial(({text})=>{part=text;$('line').textContent=`「${heard+part}」`});
 dict.onFinal(({text})=>{heard+=text;part='';$('line').textContent=`「${heard}」`});
 dict.onState(({state})=>{const was=live;live=state==='listening';$('mic').classList.toggle('live',live);
  if(was&&!live){const t=(heard+part).trim();heard=part='';if(t)said(t);else{$('line').textContent='没听清，再点话筒说一次';lastKey=''}}})})();
const sayOff=()=>{$('say').hidden=true;$('line').hidden=false};
$('acts').addEventListener('click',e=>{if(!e.target.closest('#mic'))return;audio();
 if(dict){if(live){dict.stop().catch(()=>{})}else{heard=part='';$('line').textContent='我在听……';
  dict.start().catch(e=>{$('line').textContent=e&&e.code==='not_granted'?'话筒没打开，可以打字':'话筒暂时用不了';if(e&&e.code==='not_granted')dict=null})}return}
 const open=$('say').hidden;$('say').hidden=!open;$('line').hidden=open;if(open)$('sayI').focus()});
$('say').addEventListener('submit',e=>{e.preventDefault();const t=$('sayI').value;$('sayI').value='';sayOff();said(t)});

/* 大厅：点选小精灵，或者上传一张画 */
const magic={red:false,blue:false};
const pickHtml=side=>C.map(c=>`<button class="pk" type="button" data-id="${c.id}" aria-label="${c.name}" aria-pressed="${!!(GS.card[side]&&GS.card[side].builtin===c.id)}">${draw(c)}</button>`).join('')+
 `<label class="drawb">拍角色图<input type="file" accept="image/*" aria-label="上传角色图"></label>`;
const renderPicks=()=>{for(const side of ['red','blue']){const k=SIDE[side].k;$('p'+k).innerHTML=pickHtml(side)}};
renderPicks();
let sample=null;
(async()=>{try{sample=window.claude&&await window.claude.use('sample')}catch(e){sample=null}})();
const shrink=f=>new Promise((ok,bad)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,900/Math.max(i.width,i.height)),cv=document.createElement('canvas');cv.width=Math.round(i.width*k);cv.height=Math.round(i.height*k);
 const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(i,0,0,cv.width,cv.height);URL.revokeObjectURL(i.src);
 cv.toBlob(b=>ok({blob:b,url:cv.toDataURL('image/jpeg',.8)}),'image/jpeg',.85)};i.onerror=bad;i.src=URL.createObjectURL(f)});
const imagine=async blob=>{if(!sample)return{...SHARED.mkHero(null),ai:false};
 try{const r=await sample(SHARED.heroPrompt,{images:[blob],modelTier:'default'});const m=String(r.text||'').match(/\{[\s\S]*\}/);
  return{...SHARED.mkHero(m?JSON.parse(m[0]):null),ai:!!m}}catch(e){return{...SHARED.mkHero(null),ai:false,err:e&&e.code}}};
for(const side of ['red','blue']){const k=SIDE[side].k,box=$('p'+k);
 box.addEventListener('click',e=>{const b=e.target.closest('.pk');if(!b||magic[side])return;audio();const c=SHARED.byId(b.dataset.id);
  $('s'+k).textContent='';setCard(side,{builtin:c.id,name:c.name,element:TYPE2EL[c.type]});renderPicks()});
 box.addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f||magic[side])return;
  magic[side]=true;GS.card[side]=null;sync();
  let pic;try{pic=await shrink(f)}catch(err){magic[side]=false;$('s'+k).textContent='这张图打不开，换一张试试';return}
  $('c'+k).innerHTML=`<div class="magic">变变变……</div><img class="orig" src="${pic.url}" alt="你的画">`;$('s'+k).textContent='';
  const r=await imagine(pic.blob);magic[side]=false;
  $('s'+k).textContent=r.ai?`${r.look.name}出来啦！`:'这里连不上 AI，先随机变一只';
  setCard(side,{name:r.look.name,element:r.look.element,look:r.look,moves:r.moves,drawing:pic.url});renderPicks();
  if(started)speak([`${r.look.name}出来啦！`])})}
$('again').addEventListener('click',()=>{if(GS.busy)return;GS.phase='lobby';sync();maybeStart()});
$('swap').addEventListener('click',()=>{if(GS.busy)return;GS.phase='lobby';GS.card={red:null,blue:null};for(const k of ['Red','Blue'])$('s'+k).textContent='选一只，或者拍角色图';renderPicks();sync()});
'''
s = sub("let started=false;const queue=[];", "let started=false;const queue=[];" + LOCAL, s)
# connect() → 直接处理本地消息
s = re.sub(r"const connect=\(\)=>\{const es=new EventSource\('/events\?role=screen'\);\n es\.onmessage=e=>\{const m=JSON\.parse\(e\.data\);",
           "const handle=m=>{", s, count=1)
s = sub("  else if(m.type==='cast'){queue.push(m);preCast(m);pump()}};\n es.onopen=()=>{$('conn').textContent=''};es.onerror=()=>{$('conn').textContent='和服务器断开了，正在重连……'}};",
        "  else if(m.type==='cast'){queue.push(m);preCast(m);pump()}};", s)
s = sub("\nconnect();\n", "\nsync();\n", s)
# 演示版没有服务器，也就没有豆包语音
s = sub("fetch('/api/info').then(r=>r.json()).then(j=>{doubao=!!j.tts}).catch(()=>{});\n", '', s)
s = sub("speak(['欢迎来到大招工坊！']);if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{})});",
        "speak(['欢迎来到大招工坊！'])});", s)

(out / 'index.html').write_text(s)
# 本地测试版：字体和拼音直接用 node_modules 里的文件（不发布，不提交）
loc = s.replace('https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/', '../node_modules/lxgw-wenkai-screen-webfont/') \
       .replace('https://cdn.jsdelivr.net/npm/pinyin-pro@3.29.5/', '../node_modules/pinyin-pro/') \
       .replace('https://cdn.jsdelivr.net/npm/three@0.187.0/', '../node_modules/three/')
(out / 'local.html').write_text(loc)
print('demo/index.html', len(s))
