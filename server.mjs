// 大招工坊 · 家庭对战服务器
// 在 Mac 上运行：npm install，然后 npm start。大屏打开 http://localhost:8080，手机扫屏幕上的二维码加入。
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { pickAlt, parseOut as parseAlt } from './lib/alt-ai.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const SHARED = require('./public/shared.js');
const QR = require('qrcode');
const { pinyin } = require('pinyin-pro');

const PORT = +process.env.PORT || 8080;
const HTTPS_PORT = +process.env.HTTPS_PORT || 8443;
const DATA = path.join(here, 'data');
const IMG = path.join(DATA, 'img');
const CARDS = path.join(DATA, 'cards.json');
const MAX = 160;
fs.mkdirSync(IMG, { recursive: true });

/* ---------- 局域网地址 ---------- */
const lanIp = () => {
  const all = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => (a || []).map(x => ({ n, ...x })));
  const v4 = all.filter(x => x.family === 'IPv4' && !x.internal);
  return (v4.find(x => x.n === 'en0') || v4.find(x => /^(192\.168|10\.|172\.)/.test(x.address)) || v4[0] || { address: 'localhost' }).address;
};
const IP = process.env.HOST_IP || lanIp();

/* ---------- 卡片 ---------- */
let cards = {};
try { cards = JSON.parse(fs.readFileSync(CARDS, 'utf8')); } catch {}
const saveCards = () => fs.writeFileSync(CARDS, JSON.stringify(cards, null, 1));
/* 内置卡：public/roster/roster.json 里的角色（拍好的角色图 + 二维码），任何一台电脑都认得 */
let ROSTER = {};
{ const miss = ['zxing-wasm', 'three'].filter(m => !fs.existsSync(path.join(here, 'node_modules', m, 'package.json')));
  if (miss.length) console.log(`\n!! 少了 ${miss.join('、')}：先运行 npm install，再重新 node server.mjs（不然手机扫码会出问题）\n`); }
try { for (const c of JSON.parse(fs.readFileSync(path.join(here, 'public', 'roster', 'roster.json'), 'utf8'))) ROSTER[c.code] = { ...c, moves: SHARED.cleanMoves(c.moves, c.element) }; } catch (e) { if (e.code !== 'ENOENT') console.log('  public/roster/roster.json 读不出来：', e.message); }
const findCard = code => cards[code] || ROSTER[code] || null;
/* 先拍角色图、还没扫码的角色，等扫到二维码再记到卡上 */
const drafts = new Map();
const TYPE2EL = { fire: 'fire', water: 'water', grass: 'wind' };
const builtinCard = id => { const c = SHARED.byId(id); return c && { builtin: c.id, name: c.name, element: TYPE2EL[c.type] }; };
const cleanCode = c => String(c || '').trim().slice(0, 200);

/* ---------- 游戏状态 ---------- */
const G = { camp: null, cpu: null, level: 'normal', phase: 'lobby', turn: 'red', hp: { red: MAX, blue: MAX }, card: { red: null, blue: null }, busy: null, winner: null, wins: { red: 0, blue: 0 }, learned: [] };
/* 拼音：每个字一项，不是汉字的位置是空字符串 */
const py = t => pinyin(String(t || ''), { type: 'all' }).map(x => (x.isZh ? x.pinyin : ''));
const withPy = c => c && { ...c, py: py(c.name), moves: c.moves && c.moves.map(m => ({ ...m, py: py(m.name) })) };
const learn = name => { for (const ch of String(name)) if (/\p{Script=Han}/u.test(ch) && !G.learned.some(x => x.ch === ch)) G.learned.push({ ch, py: py(ch)[0] }); };
const CATALOG = { elements: Object.fromEntries(Object.entries(SHARED.ELEM).map(([k, v]) => [k, { n: v.n, py: py(v.n)[0], c: v.c }])), skills: SHARED.CAT.map((c, i) => ({ i, el: c[0], name: c[1], py: py(c[1]) })), creatures: SHARED.C.map(c => ({ id: c.id, name: c.name, py: py(c.name) })),
  py: Object.fromEntries([...SHARED.C.map(c => c.name), ...SHARED.DEFS.map(d => d.name)].map(n => [n, py(n)])) };
const other = s => (s === 'red' ? 'blue' : 'red');
const SIDES = ['red', 'blue'];
const pub = () => ({ type: 'state', camp: campPub(), cpu: G.cpu, level: G.level, phase: G.phase, turn: G.turn, hp: G.hp, max: MAX, card: { red: withPy(G.card.red), blue: withPy(G.card.blue) }, learned: G.learned, busy: G.busy && { side: G.busy.side, text: G.busy.text, stage: G.busy.stage, name: G.busy.spec && G.busy.spec.name, py: G.busy.spec && G.busy.spec.py, el: G.busy.spec && G.busy.spec.element, until: G.busy.until, defText: G.busy.defText, defName: G.busy.defName, defEl: G.busy.def && G.busy.def.el, tapAt: G.busy.tapAt, tapEnd: G.busy.tapEnd, need: G.busy.need, now: Date.now() }, winner: G.winner, wins: G.wins, claude: !!claude || altOn, phones: phonesOnline(), screen: clients.some(c => c.role === 'screen') });

/* ---------- SSE ---------- */
let clients = [];
const hasPhone = side => clients.some(c => c.role === 'phone' && (c.side === side || c.side === 'both'));
const phonesOnline = () => ({ red: hasPhone('red'), blue: hasPhone('blue') });
const send = (c, msg) => c.res.write(`data: ${JSON.stringify(msg)}\n\n`);
const broadcast = msg => { for (const c of clients) send(c, msg); };
const sync = () => { campTick(); broadcast(pub()); cpuTick(); };
setInterval(() => { for (const c of clients) c.res.write(': ping\n\n'); }, 20000);

const maybeStart = () => {
  if (G.phase === 'lobby' && G.card.red && G.card.blue) {
    Object.assign(G, { phase: 'battle', turn: 'red', hp: { red: MAX, blue: MAX }, winner: null, busy: null, learned: [] });
    broadcast({ type: 'start' });
  }
};
const setCard = (side, card) => {
  if (side === G.cpu) { G.cpu = null; G.camp = null; }  // 有人用手机占了电脑那一边：变回两个人玩
  G.card[side] = card;
  if (G.phase !== 'lobby' && !G.busy) { G.phase = 'lobby'; G.winner = null; }
  maybeStart(); sync();
};

/* ---------- 豆包语音：有钥匙就用豆包念，念过的句子存成 mp3，以后不再花钱 ---------- */
const TTS_DIR = path.join(DATA, 'tts');
/* 国内用火山引擎（DOUBAO_*），海外用 BytePlus（BYTEPLUS_*）：同一套接口，只是服务器不同 */
const ENV = process.env, BP = !!(ENV.BYTEPLUS_APPID && ENV.BYTEPLUS_TOKEN);
const DOUBAO = BP ? {
  name: 'BytePlus', host: ENV.BYTEPLUS_HOST || 'openspeech.byteoversea.com',
  appid: ENV.BYTEPLUS_APPID, token: ENV.BYTEPLUS_TOKEN,
  voice: ENV.BYTEPLUS_VOICE || 'zh_female_cancan_mars_bigtts',
  cluster: ENV.BYTEPLUS_CLUSTER || 'volcano_tts',
} : ENV.DOUBAO_APPID && ENV.DOUBAO_TOKEN ? {
  name: '豆包', host: ENV.DOUBAO_HOST || 'openspeech.bytedance.com',
  appid: ENV.DOUBAO_APPID, token: ENV.DOUBAO_TOKEN,
  voice: ENV.DOUBAO_VOICE || 'zh_female_cancan_mars_bigtts',
  cluster: ENV.DOUBAO_CLUSTER || 'volcano_tts',
} : null;
// 默认用系统语音；设了 AI 语音的钥匙、并且 VOICE=ai 时才用豆包 / BytePlus
const VOICE_AI = /^(ai|doubao|byteplus)$/i.test(ENV.VOICE || '');
let ttsOn = !!DOUBAO && VOICE_AI, ttsFails = 0;
if (DOUBAO) fs.mkdirSync(TTS_DIR, { recursive: true });
const ttsBusy = new Map();
const ttsFile = (text, speed) => path.join(TTS_DIR, crypto.createHash('sha1').update(`${DOUBAO.voice}|${speed}|${text}`).digest('hex') + '.mp3');
const doubao = async (text, speed) => {
  const r = await fetch(`https://${DOUBAO.host}/api/v1/tts`, {
    method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { 'content-type': 'application/json', authorization: `Bearer;${DOUBAO.token}` },
    body: JSON.stringify({
      app: { appid: DOUBAO.appid, token: DOUBAO.token, cluster: DOUBAO.cluster },
      user: { uid: 'dazhao-gongfang' },
      audio: { voice_type: DOUBAO.voice, encoding: 'mp3', speed_ratio: speed },
      request: { reqid: crypto.randomUUID(), text, operation: 'query' },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (j.code !== 3000 || !j.data) throw new Error(`豆包语音 ${r.status} ${j.code ?? ''} ${j.message ?? ''}`.trim());
  return Buffer.from(j.data, 'base64');
};
const tts = (text, speed) => {
  const f = ttsFile(text, speed);
  if (fs.existsSync(f)) return Promise.resolve(f);
  if (ttsBusy.has(f)) return ttsBusy.get(f);
  const job = doubao(text, speed).then(buf => { fs.writeFileSync(f, buf); ttsFails = 0; return f; })
    .catch(e => {
      ttsFails++; console.log('  ' + e.message);
      // 账号 / 密钥不对、连不上网：不用再试了，直接改用系统语音
      const fatal = /语音 (401|403) |\b(3001|3003|3050)\b/.test(e.message) || /ENOTFOUND|ECONNREFUSED/.test(String(e.cause?.code ?? ''));
      if (fatal || ttsFails >= 5) { ttsOn = false; console.log(`  ${DOUBAO.name}语音连续失败，这次先用 Mac 系统语音。检查 ${DOUBAO.name === 'BytePlus' ? 'BYTEPLUS' : 'DOUBAO'}_APPID / _TOKEN / _VOICE 后重启。`); }
      throw e;
    }).finally(() => ttsBusy.delete(f));
  ttsBusy.set(f, job);
  return job;
};

/* ---------- 技能设计：有 Claude 就用 Claude，没有就用关键词 ---------- */
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
let claude = null;
if (process.env.USE_CLAUDE !== '0') {
  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    claude = new Anthropic({ maxRetries: 1, timeout: 20000 });
  } catch (e) { claude = null; }
}
/* ---------- 不用 Claude 时的另一个模型：OpenRouter 或 BytePlus 方舟（ModelArk） ---------- */
const ENVK = process.env;
/* AI=ark 时用方舟；否则两个都有时用 OpenRouter */
const ALT = pickAlt();
let altOn = !!ALT;
const altAsk = async (text, b64) => {
  try { return await ALT.ask(text, b64); } catch (e) {
    if (e.status === 401 || e.status === 403) { altOn = false; console.log(`· ${ALT.name} 的 key 不能用（${e.message}），这次先不用它。`); }
    throw e;
  }
};
const altJSON = async (text, b64) => parseAlt(await altAsk(text, b64));
const useAlt = () => altOn && (!claude || ['ark', 'openrouter'].includes(ENVK.AI));

const design = async (heroName, text) => {
  if (useAlt()) { try { return SHARED.clean(await altJSON(SHARED.designPrompt(heroName, text)), text); } catch (e) { console.log('· ' + e.message + '，用关键词代替'); return SHARED.clean(null, text); } }
  if (!claude) return SHARED.clean(null, text);
  try {
    const r = await claude.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: SHARED.designPrompt(heroName, text) }],
    });
    if (r.stop_reason === 'refusal') return SHARED.clean(null, text);
    const out = r.content.filter(b => b.type === 'text').map(b => b.text).join('');
    const m = out.match(/\{[\s\S]*\}/);
    return SHARED.clean(m ? JSON.parse(m[0]) : null, text);
  } catch (e) {
    const A = (await import('@anthropic-ai/sdk')).default;
    if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError || !(e instanceof A.APIError)) {
      console.log('· 没有可用的 Claude 登录，改用关键词设计技能。运行 ant auth login 或设置 ANTHROPIC_API_KEY 后重启即可。');
      claude = null;
      if (useAlt()) return design(heroName, text);  // 当场换另一个模型
    } else console.log('· Claude 这次没设计出来，用关键词代替：', e.message || e);
    return SHARED.clean(null, text);
  }
};

/* 孩子画的画 → AI 挑零件和颜色 → 和内置小精灵同一画风的新角色。没有 Claude 时随机拼一只。 */
const imagine = async b64 => {
  if (useAlt()) { try { return SHARED.mkHero(await altJSON(SHARED.heroPrompt, b64)); } catch (e) { console.log('· ' + e.message + '，随机拼一只'); return SHARED.mkHero(null); } }
  if (!claude) return SHARED.mkHero(null);
  try {
    const r = await claude.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
        { type: 'text', text: SHARED.heroPrompt },
      ] }],
    });
    if (r.stop_reason === 'refusal') return SHARED.mkHero(null);
    const out = r.content.filter(b => b.type === 'text').map(b => b.text).join('');
    const m = out.match(/\{[\s\S]*\}/);
    return SHARED.mkHero(m ? JSON.parse(m[0]) : null);
  } catch (e) {
    const A = (await import('@anthropic-ai/sdk')).default;
    if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError || !(e instanceof A.APIError)) { claude = null; if (useAlt()) return imagine(b64); }
    console.log('· Claude 这次没看懂照片，随机拼一只：', e.message || e);
    return SHARED.mkHero(null);
  }
};

/* ---------- 出招流程 ---------- */
let castSeq = 0;
const finishCast = id => {
  if (!G.busy || G.busy.id !== id) return;
  clearTimeout(G.busy.timer);
  const side = G.busy.side; G.busy = null;
  if (G.hp[other(side)] <= 0) { G.phase = 'over'; G.winner = side; G.wins[side]++; if (G.camp) campOver(); }
  else G.turn = other(side);
  sync();
};
/* 出招分四步：进攻方选招 → 防守方选防守 → 两边同时点泡泡（倒数后一起点 3 秒）→ 结算并让大屏播放 */
const DEF_WAIT = 25000, TAP_LEAD = 3000, TAP_LEN = 3000;
const cast = async (side, { text, cat, move, taps }) => {
  if (G.phase !== 'battle') return { error: '还没开始对战哦，两边都选好卡就开始啦' };
  if (G.busy) return { error: '大招正在放，等一下下' };
  if (G.turn !== side) return { error: '还没轮到你哦' };
  if (G.camp && G.camp.side === side && G.camp.need) return { error: '先答一道题' };
  text = String(text || '').trim().slice(0, 40);
  const catalog = Number.isInteger(cat) && SHARED.CAT[cat];
  const mv = Number.isInteger(move) && G.card[side] && G.card[side].moves && G.card[side].moves[move];
  if (!text && !catalog && !mv) return { error: '说一个大招吧' };
  const id = ++castSeq;
  G.busy = { id, side, stage: 'design', text: mv ? mv.name : catalog ? catalog[1] : text };
  sync();
  const hero = G.card[side];
  const spec = mv ? { ...mv, said: mv.name } : catalog ? SHARED.catSpec(catalog) : await design(hero.name, text);
  if (!G.busy || G.busy.id !== id) return { error: '这一招被取消了' };
  spec.py = py(spec.name);
  const base = Math.round(SHARED.atkBase(spec.creativity));
  const foe = other(side);
  Object.assign(G.busy, { stage: 'defend', spec, base, taps: {}, until: Date.now() + DEF_WAIT });
  if (side === G.cpu) G.busy.taps[side] = +taps || 0;
  // 对手没有手机时不用等；时间到还没选防守，就只有进攻方点泡泡
  G.busy.timer = setTimeout(() => duel(id, null), hasPhone(foe) || foe === G.cpu ? DEF_WAIT + 400 : 1200);
  if (foe === G.cpu) cpuDefend(id);
  sync();
  return { ok: true, name: spec.name };
};
const chooseDef = async (heroName, atkName, text) => {
  if (useAlt()) { try { const o = await altAsk(SHARED.defPrompt(heroName, atkName, text)); const m = o.match(/"id"\s*:\s*"([a-z]+)"/); return (m && SHARED.defById(m[1])) || SHARED.defLocal(text); } catch (e) { return SHARED.defLocal(text); } }
  if (!claude) return SHARED.defLocal(text);
  try {
    const r = await claude.beta.messages.create({
      model: MODEL, max_tokens: 2000, output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: SHARED.defPrompt(heroName, atkName, text) }],
    });
    const out = r.content.filter(b => b.type === 'text').map(b => b.text).join('');
    const m = out.match(/"id"\s*:\s*"([a-z]+)"/);
    return (m && SHARED.defById(m[1])) || SHARED.defLocal(text);
  } catch (e) { return SHARED.defLocal(text); }
};
const defend = async (side, { id: defId, text, taps }) => {
  if (!G.busy || G.busy.stage !== 'defend') return { error: '现在不用防守' };
  if (other(G.busy.side) !== side) return { error: '现在不是你防守' };
  const bid = G.busy.id;
  text = String(text || '').trim().slice(0, 40);
  let def = SHARED.defById(defId);
  if (!def && !text) return { error: '说一个防守办法吧' };
  clearTimeout(G.busy.timer);
  G.busy.stage = 'thinking'; G.busy.defText = def ? def.name : text; sync();
  if (side === G.cpu) G.busy.taps[side] = +taps || 0;
  if (!def) def = await chooseDef(G.card[side].name, G.busy.spec.name, text);
  duel(bid, def);
  return { ok: true, name: def.name };
};
/* 两边都选好了：一起倒数，然后两边手机同时出现泡泡，一起点 */
const duel = (id, def) => {
  const b = G.busy;
  if (!b || b.id !== id || (b.stage !== 'defend' && b.stage !== 'thinking')) return;
  clearTimeout(b.timer);
  b.def = def; b.defName = def ? def.name : null;
  b.need = [b.side, def && other(b.side)].filter(s => s && s !== G.cpu && b.taps[s] == null && (hasPhone(s) || s === b.side));
  if (!b.need.length) return settle(id);
  b.stage = 'tap'; b.tapAt = Date.now() + TAP_LEAD; b.tapEnd = b.tapAt + TAP_LEN;
  b.timer = setTimeout(() => settle(id), TAP_LEAD + TAP_LEN + 2500);
  sync();
};
const tap = (side, { taps }) => {
  const b = G.busy;
  if (!b || b.stage !== 'tap') return { error: '现在不用点' };
  if (!b.need.includes(side)) return { ok: true };
  b.taps[side] = Math.max(0, Math.min(60, Math.round(+taps || 0)));
  b.need = b.need.filter(s => s !== side);
  if (!b.need.length) settle(b.id); else sync();
  return { ok: true };
};
const settle = id => {
  if (!G.busy || G.busy.id !== id || G.busy.stage === 'play') return;
  clearTimeout(G.busy.timer);
  const { side, spec, base, taps = {} } = G.busy, def = G.busy.def || null, foe = other(side), prev = { ...G.hp };
  const ap = Math.round(SHARED.atkPower(taps[side] || 0) * (G.camp && G.camp.side === side && G.camp.bonus || 1) * 100) / 100;
  const dp = def ? SHARED.defPower(taps[foe] || 0) : 1;
  const r = SHARED.resolve(spec, base, ap, def, dp);
  G.hp[foe] = Math.max(0, G.hp[foe] - r.dmg);
  if (G.hp[foe] > 0) G.hp[foe] = Math.min(MAX, G.hp[foe] + r.heal); else r.heal = 0;
  if (r.back) G.hp[side] = Math.max(1, G.hp[side] - r.back);   // 弹回去、打回去不会把对手打倒
  learn(spec.name); if (def) learn(def.name);
  G.busy.stage = 'play';
  const hasScreen = clients.some(c => c.role === 'screen');
  G.busy.timer = setTimeout(() => finishCast(id), hasScreen ? 40000 : 1500);
  broadcast({ type: 'cast', id, side, spec, ap, dp, r, prev, hp: { ...G.hp }, ko: G.hp[foe] <= 0,
    def: def && { id: def.id, name: def.name, py: py(def.name), el: def.el, kind: def.kind, vis: def.vis }, said: G.busy.defText });
  sync();
};

/* ---------- 闯关：课本生字一关一组，出招前先答一道小题；每个孩子一份学习记录 ---------- */
const WL = JSON.parse(fs.readFileSync(path.join(here, 'public', 'words', 'levels.json'), 'utf8'))
  .map((l, i) => ({ i, name: l.name, chars: l.chars.map(([ch, ...words]) => ({ ch, py: pinyin(ch), words, lv: i })) }));
const ALLCH = WL.flatMap(l => l.chars);
const PROF_F = path.join(DATA, 'profiles.json');
let profiles = {};
try { profiles = JSON.parse(fs.readFileSync(PROF_F, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') console.log('  data/profiles.json 读不出来：', e.message); }
const saveProf = () => fs.writeFileSync(PROF_F, JSON.stringify(profiles, null, 1));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const unlockedOf = pf => { let n = 0; while (n < WL.length - 1 && pf.stars[n]) n++; return n; };
const knownOf = pf => Object.values(pf.ch).filter(x => x.r >= 1 && x.r > x.w).length;
const profSum = pf => ({ id: pf.id, name: pf.name, stars: pf.stars, unlocked: unlockedOf(pf), known: knownOf(pf), total: ALLCH.length });
const levelList = () => WL.map(l => ({ i: l.i, name: l.name, chars: l.chars.map(c => c.ch).join('') }));

/* 拼音换声调：用来出“看字选拼音”的干扰项 */
const TONES = { a: 'āáǎà', o: 'ōóǒò', e: 'ēéěè', i: 'īíǐì', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const TM = {}; for (const [v, s] of Object.entries(TONES)) [...s].forEach((c, k) => { TM[c] = v; });
const plainPy = p => [...p].map(c => TM[c] || c).join('');
const retone = (p, t) => {
  const o = plainPy(p); if (t === 5) return o;
  let i = o.indexOf('a'); if (i < 0) i = o.indexOf('e'); if (i < 0 && o.includes('ou')) i = o.indexOf('o');
  if (i < 0) for (let k = o.length - 1; k >= 0; k--) if ('iouü'.includes(o[k])) { i = k; break; }
  return i < 0 ? o : o.slice(0, i) + TONES[o[i]][t - 1] + o.slice(i + 1);
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (arr, n, not) => shuffle(arr.filter(x => !not(x))).slice(0, n);

/* 挑这一题考哪个字：大多考这一关的字（练得少的先），有时复习以前错过的字 */
const pickChar = (pf, lv, asked = []) => {
  const st = c => pf.ch[c.ch] || { r: 0, w: 0 };
  const old = ALLCH.filter(c => c.lv < lv), weak = old.filter(c => st(c).w > st(c).r);
  if (old.length && Math.random() < (weak.length ? .35 : .15)) return (weak.length ? weak : old)[Math.floor(Math.random() * (weak.length || old.length))];
  const cur = shuffle(WL[lv].chars.slice()).sort((a, b) => (asked.includes(a.ch) - asked.includes(b.ch)) || ((st(a).r - st(a).w) - (st(b).r - st(b).w)));
  return cur[Math.floor(Math.random() * Math.min(3, cur.length))];
};
const QTYPES = ['listen', 'py', 'char', 'word'];
const makeQuiz = (pf, lv, asked) => {
  const c = pickChar(pf, lv, asked), type = QTYPES[Math.floor(Math.random() * QTYPES.length)];
  const near = ALLCH.filter(x => Math.abs(x.lv - c.lv) <= 2);
  const otherChars = () => pickN(near.length >= 8 ? near : ALLCH, 3, x => x.ch === c.ch || plainPy(x.py) === plainPy(c.py)).map(x => x.ch);
  const word = c.words[Math.floor(Math.random() * c.words.length)];
  const q = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, ch: c.ch, py: c.py, word, wpy: pinyin(word, { type: 'array' }) };
  if (type === 'listen') Object.assign(q, { say: `${c.ch}，${word}的${c.ch}`, options: shuffle([c.ch, ...otherChars()]), ans: c.ch });
  if (type === 'char') Object.assign(q, { show: c.py, options: shuffle([c.ch, ...otherChars()]), ans: c.ch });
  if (type === 'word') Object.assign(q, { show: word, blank: [...word].indexOf(c.ch), options: shuffle([c.ch, ...otherChars()]), ans: c.ch });
  if (type === 'py') {
    const tones = shuffle([1, 2, 3, 4].map(t => retone(c.py, t)).filter(p => p !== c.py)).slice(0, 2);
    const far = pickN(ALLCH, 1, x => plainPy(x.py) === plainPy(c.py))[0].py;
    Object.assign(q, { show: c.ch, options: shuffle([...new Set([c.py, ...tones, far])]), ans: c.py });
  }
  return q;
};
const record = (pf, ch, right) => {
  const s = pf.ch[ch] || (pf.ch[ch] = { r: 0, w: 0 }); right ? s.r++ : s.w++; s.t = Date.now();
  const d = pf.days[today()] || (pf.days[today()] = { r: 0, w: 0 }); right ? d.r++ : d.w++;
  saveProf();
};
const campCpu = lv => {
  const pool = [...Object.values(ROSTER), ...SHARED.C.map(c => builtinCard(c.id))].filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const c = pool[(lv * 5 + 2) % pool.length];
  return { ...c, moves: c.moves && c.moves.length ? c.moves : SHARED.cleanMoves([], c.element), cpu: true };
};
const campPub = () => G.camp && { side: G.camp.side, level: G.camp.level, lname: WL[G.camp.level].name, chars: WL[G.camp.level].chars.map(c => c.ch).join(''),
  who: profiles[G.camp.profile] && profiles[G.camp.profile].name, right: G.camp.right, wrong: G.camp.wrong, need: G.camp.need, result: G.camp.result, last: G.camp.last };
/* 每次轮到孩子出招前：先要答一道题 */
const QPER = 2;  // 每回合答几道题
const campTick = () => {
  const c = G.camp; if (!c || G.phase !== 'battle' || G.busy || G.turn !== c.side) return;
  if (c.turnKey !== castSeq) { c.turnKey = castSeq; c.need = QPER; c.turnRight = 0; c.quiz = null; }
};
const campOver = () => {
  const c = G.camp, pf = profiles[c.profile]; if (!c || c.result || !pf) return;
  const win = G.winner === c.side, n = c.right + c.wrong, acc = n ? c.right / n : 0;
  const stars = win ? (acc >= .9 ? 3 : acc >= .6 ? 2 : 1) : 0;
  if (stars > (pf.stars[c.level] || 0)) pf.stars[c.level] = stars;
  saveProf();
  c.result = { win, stars, best: pf.stars[c.level] || 0, next: win && c.level + 1 < WL.length ? c.level + 1 : null };
};
const campOff = () => { if (G.camp) { if (G.cpu) G.card[G.cpu] = null; G.cpu = null; G.camp = null; } };

/* ---------- 电脑对手：一个人也能玩 ---------- */
const LEVELS = {
  easy:   { n: '简单', think: [3000, 4500], defend: .5,  smart: 0,  taps: [3, 9],   big: 0 },
  normal: { n: '普通', think: [2200, 3500], defend: .8,  smart: .5, taps: [8, 15],  big: .15 },
  hard:   { n: '厉害', think: [1800, 2800], defend: 1,   smart: 1,  taps: [15, 22], big: .4 },
};
const rnd = ([a, b]) => a + Math.random() * (b - a);
const cpuCard = notName => {
  const pool = [...Object.values(ROSTER), ...SHARED.C.map(c => builtinCard(c.id))].filter(c => c && c.name !== notName);
  const c = pool[Math.floor(Math.random() * pool.length)];
  return { ...c, moves: c.moves && c.moves.length ? c.moves : SHARED.cleanMoves([], c.element), cpu: true };
};
let cpuT = null, cpuFor = '';
const cpuTick = () => {
  const me = G.cpu, key = G.phase + G.turn + castSeq;
  if (!me || G.phase !== 'battle' || G.busy || G.turn !== me) { if (cpuT && !(G.busy && G.busy.side === me)) { clearTimeout(cpuT); cpuT = null; cpuFor = ''; } return; }
  if (cpuFor === key) return;
  cpuFor = key; clearTimeout(cpuT);
  const L = LEVELS[G.level];
  cpuT = setTimeout(() => {
    cpuT = null;
    if (G.cpu !== me || G.phase !== 'battle' || G.busy || G.turn !== me) return;
    const mv = G.card[me].moves, n = mv.length;
    const move = Math.random() < L.big ? n - 1 - Math.floor(Math.random() * 2) : Math.floor(Math.random() * (n - 1));
    cast(me, { move, taps: Math.round(rnd(L.taps)) }).catch(() => {});
  }, rnd(L.think));
};
const cpuDefend = id => {
  const L = LEVELS[G.level];
  setTimeout(() => {
    if (!G.busy || G.busy.id !== id || G.busy.stage !== 'defend') return;
    const me = other(G.busy.side), taps = Math.round(rnd(L.taps)), dp = SHARED.defPower(taps);
    if (Math.random() >= L.defend) return duel(id, null);  // 没来得及防
    const opts = SHARED.suggestDefs(G.busy.spec.element, 4);
    let def = opts[Math.floor(Math.random() * opts.length)];
    if (Math.random() < L.smart) {  // 聪明一点：试一试哪种防守最划算
      const { spec, base } = G.busy, ap = SHARED.atkPower(G.busy.taps[G.busy.side] ?? 15);
      const cost = d => { let t = 0; for (let i = 0; i < 6; i++) { const r = SHARED.resolve(spec, base, ap, d, dp); t += r.dmg - (r.heal || 0) - (r.back || 0); } return t; };
      def = opts.reduce((b, d) => (cost(d) < cost(b) ? d : b));
    }
    defend(me, { id: def.id, taps }).catch(() => {});
  }, rnd([2500, 5000]));
};

/* ---------- HTTP ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
const file = (res, p, long) => fs.readFile(p, (err, buf) => {
  if (err) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': long ? 'max-age=31536000, immutable' : 'no-cache' }); res.end(buf);
});
const body = req => new Promise((ok, bad) => {
  let n = 0; const parts = [];
  req.on('data', d => { n += d.length; if (n > 4e6) { bad(new Error('too big')); req.destroy(); } else parts.push(d); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts).toString() || '{}')); } catch (e) { bad(e); } });
});
const cookie = (req, k) => (String(req.headers.cookie || '').match(new RegExp('(?:^|; )' + k + '=([^;]*)')) || [])[1];
const urls = () => ({ http: `http://${IP}:${PORT}`, https: httpsOn ? `https://${IP}:${HTTPS_PORT}` : null });
const phoneUrl = side => `${urls().http}/p?side=${side}`;

const handler = async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  try {
    if (req.method === 'GET') {
      if (p === '/' ) { res.writeHead(302, { location: '/screen.html' }); return res.end(); }
      if (p === '/p') return file(res, path.join(here, 'public', 'phone.html'));
      if (p.startsWith('/c/')) { // 手机自带相机扫描贴纸二维码时打开的地址
        const code = encodeURIComponent(decodeURIComponent(p.slice(3)));
        const side = cookie(req, 'side');
        res.writeHead(302, { location: `/p?${SIDES.includes(side) ? 'side=' + side + '&' : ''}code=${code}` }); return res.end();
      }
      if (p === '/events') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
        const c = { res, role: u.searchParams.get('role') === 'screen' ? 'screen' : 'phone', side: u.searchParams.get('side') };
        clients.push(c); send(c, pub()); sync();
        req.on('close', () => { clients = clients.filter(x => x !== c); sync(); });
        return;
      }
      if (p === '/api/info') return json(res, 200, { urls: urls(), phone: { red: phoneUrl('red'), blue: phoneUrl('blue') }, claude: !!claude || altOn, tts: ttsOn, cat: SHARED.CAT.length });
      if (p === '/api/tts') {
        const text = String(u.searchParams.get('t') || '').trim().slice(0, 150), speed = Math.min(1.5, Math.max(.6, +u.searchParams.get('r') || 1));
        if (!ttsOn || !text) return json(res, 503, { error: '没有 AI 语音，用系统语音' });
        try { const f = await tts(text, Math.round(speed * 100) / 100); res.writeHead(200, { 'content-type': 'audio/mpeg', 'cache-control': 'max-age=31536000' }); return fs.createReadStream(f).pipe(res); }
        catch { return json(res, 503, { error: '豆包语音暂时不可用' }); }
      }
      if (p === '/api/qr') {
        const svg = await QR.toString(String(u.searchParams.get('text') || '').slice(0, 300), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=3600' }); return res.end(svg);
      }
      if (p === '/api/catalog') return json(res, 200, CATALOG);
      if (p === '/api/cards') return json(res, 200, Object.values(cards));
      if (p === '/api/profiles') return json(res, 200, { profiles: Object.values(profiles).map(profSum), levels: levelList() });
      if (p === '/api/record') {  // 学习记录：每关的字、哪些字答错过、最近几天答了多少
        const pf = profiles[u.searchParams.get('id')]; if (!pf) return json(res, 404, { error: '没有这个小朋友' });
        const st = c => ({ ch: c.ch, py: c.py, r: (pf.ch[c.ch] || {}).r || 0, w: (pf.ch[c.ch] || {}).w || 0 });
        const days = Object.entries(pf.days).sort().slice(-7).map(([d, v]) => ({ d, ...v }));
        const weak = ALLCH.map(st).filter(x => x.w > 0 && x.w >= x.r).sort((a, b) => b.w - a.w);
        return json(res, 200, { ...profSum(pf), levels: WL.map(l => ({ i: l.i, name: l.name, stars: pf.stars[l.i] || 0, chars: l.chars.map(st) })), weak, days });
      }
      if (p.startsWith('/img/')) return file(res, path.join(IMG, path.basename(p)));
      if (p === '/fonts/wenkai.css') return file(res, path.join(here, 'node_modules', 'lxgw-wenkai-screen-webfont', 'lxgwwenkaigbscreen.css'));
      if (p.startsWith('/fonts/files/')) return file(res, path.join(here, 'node_modules', 'lxgw-wenkai-screen-webfont', 'files', path.basename(p)), true);
      if (p.startsWith('/vendor/three/')) return file(res, path.join(here, 'node_modules', 'three', 'build', path.basename(p)));
      if (p === '/vendor/pinyin.js') return file(res, path.join(here, 'node_modules', 'pinyin-pro', 'dist', 'index.js'));
      if (p === '/vendor/zxing-wasm.js') return file(res, path.join(here, 'node_modules', 'zxing-wasm', 'dist', 'iife', 'reader', 'index.js'), true);
      if (p === '/vendor/zxing_reader.wasm') return file(res, path.join(here, 'node_modules', 'zxing-wasm', 'dist', 'reader', 'zxing_reader.wasm'), true);
      const f = path.join(here, 'public', path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (f.startsWith(path.join(here, 'public'))) return file(res, f);
    }
    if (req.method === 'POST') {
      const b = await body(req);
      const side = SIDES.includes(b.side) ? b.side : null;
      if (p === '/api/scan') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const code = cleanCode(b.code);
        if (!code) return json(res, 400, { error: '没有读到卡片' });
        const found = findCard(code);
        if (!found) return json(res, 200, { unknown: true, code });
        if (b.peek) return json(res, 200, { ok: true, card: found });
        setCard(side, found); return json(res, 200, { ok: true, card: found });
      }
      if (p === '/api/register') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const code = cleanCode(b.code);
        if (!code) return json(res, 400, { error: '没有卡片编号' });
        const dr = b.draft && drafts.get(String(b.draft));
        if (dr) { cards[code] = { ...dr, code }; drafts.delete(String(b.draft)); saveCards(); setCard(side, cards[code]); return json(res, 200, { ok: true, card: cards[code] }); }
        const bc = builtinCard(b.builtin);
        if (bc) { cards[code] = { code, ...bc }; saveCards(); setCard(side, cards[code]); return json(res, 200, { ok: true, card: cards[code] }); }
        const name = String(b.name || '').trim().slice(0, 8) || '神秘小精灵';
        const element = SHARED.ELEM[b.element] ? b.element : 'fire';
        let img = null;
        const m = String(b.img || '').match(/^data:image\/jpeg;base64,(.+)$/);
        if (m) { const fn = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg'; fs.writeFileSync(path.join(IMG, fn), Buffer.from(m[1], 'base64')); img = '/img/' + fn; }
        else if (cards[code]) img = cards[code].img;
        cards[code] = { code, name, element, img }; saveCards();
        setCard(side, cards[code]); return json(res, 200, { ok: true, card: cards[code] });
      }
      if (p === '/api/draw') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const m = String(b.img || '').match(/^data:image\/jpeg;base64,(.+)$/);
        if (!m) return json(res, 400, { error: '没有拍到画' });
        const fn = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg';
        fs.writeFileSync(path.join(IMG, fn), Buffer.from(m[1], 'base64'));
        const { look, moves } = await imagine(m[1]);
        const code = cleanCode(b.code);
        const card = { code: code || undefined, name: look.name, element: look.element, look, moves, drawing: '/img/' + fn };
        if (code) { cards[code] = card; saveCards(); }  // 刚扫的新卡：把拍出来的角色记在这张卡上
        let draft;
        if (!code && b.draft) { draft = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); drafts.set(draft, card); }  // 先拍角色图：等扫二维码
        if (!draft) setCard(side, card);
        return json(res, 200, { ok: true, card: withPy(card), draft });
      }
      if (p === '/api/pick') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const c = builtinCard(b.builtin); if (!c) return json(res, 400, { error: '没有这个小精灵' });
        setCard(side, c); return json(res, 200, { ok: true, card: c });
      }
      if (p === '/api/cast') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        return json(res, 200, await cast(side, b));
      }
      if (p === '/api/defend') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        return json(res, 200, await defend(side, b));
      }
      if (p === '/api/tap') {
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        return json(res, 200, tap(side, b));
      }
      if (p === '/api/done') { finishCast(+b.id); return json(res, 200, { ok: true }); }
      if (p === '/api/again') {
        if (G.busy) return json(res, 200, { error: '大招还在放' });
        if (G.camp) Object.assign(G.camp, { asked: [], turnRight: 0, right: 0, wrong: 0, need: 0, turnKey: -1, bonus: null, quiz: null, result: null, last: null });
        G.phase = 'lobby'; maybeStart(); sync(); return json(res, 200, { ok: true });
      }
      if (p === '/api/leave') {  // 换角色：对战中途也可以，这一局就不算了
        if (!side) return json(res, 200, { ok: false });
        if (G.busy) { clearTimeout(G.busy.timer); G.busy = null; }
        campOff();
        G.card[side] = null; G.phase = 'lobby'; G.winner = null; sync(); return json(res, 200, { ok: true });
      }
      if (p === '/api/cpu') {  // 和电脑打：b.level = easy / normal / hard；b.off = 不打了
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const foe = other(side);
        if (b.off) { if (G.cpu) { G.card[G.cpu] = null; G.cpu = null; G.camp = null; if (G.busy) { clearTimeout(G.busy.timer); G.busy = null; } G.phase = 'lobby'; G.winner = null; } sync(); return json(res, 200, { ok: true }); }
        if (!G.card[side]) return json(res, 200, { error: '先扫你自己的卡' });
        if (G.card[foe] && G.cpu !== foe) return json(res, 200, { error: '对手已经扫卡了' });
        G.level = LEVELS[b.level] ? b.level : 'normal';
        G.camp = null; G.cpu = foe; G.card[foe] = cpuCard(G.card[side].name); G.wins = { red: 0, blue: 0 };
        if (G.phase !== 'lobby' && !G.busy) G.phase = 'lobby';
        maybeStart(); sync(); return json(res, 200, { ok: true, card: G.card[foe] });
      }
      if (p === '/api/profile') {  // 新建一个小朋友的档案
        const name = String(b.name || '').trim().slice(0, 8); if (!name) return json(res, 200, { error: '写个名字吧' });
        const old = Object.values(profiles).find(x => x.name === name); if (old) return json(res, 200, { ok: true, profile: profSum(old) });
        const id = Date.now().toString(36); profiles[id] = { id, name, stars: {}, ch: {}, days: {} }; saveProf();
        return json(res, 200, { ok: true, profile: profSum(profiles[id]) });
      }
      if (p === '/api/camp') {  // 开始闯某一关：和这一关的电脑对手打
        if (!side) return json(res, 400, { error: '先选红方还是蓝方' });
        const pf = profiles[b.profile]; if (!pf) return json(res, 200, { error: '先选是谁在玩' });
        const lv = +b.level; if (!(lv >= 0 && lv <= unlockedOf(pf))) return json(res, 200, { error: '这一关还没解锁' });
        if (!G.card[side]) return json(res, 200, { error: '先扫你自己的卡' });
        if (G.busy) { clearTimeout(G.busy.timer); G.busy = null; }
        const foe = other(side);
        G.cpu = foe; G.level = lv < 3 ? 'easy' : lv < 8 ? 'normal' : 'hard'; G.card[foe] = campCpu(lv);
        G.camp = { side, profile: pf.id, level: lv, asked: [], turnRight: 0, right: 0, wrong: 0, need: 0, turnKey: -1, bonus: null, quiz: null, result: null, last: null };
        G.phase = 'lobby'; G.winner = null; G.wins = { red: 0, blue: 0 };
        maybeStart(); sync(); return json(res, 200, { ok: true });
      }
      if (p === '/api/quiz') {  // 这一题：同一回合重复要也是同一题
        const c = G.camp; if (!c || c.side !== side || !c.need) return json(res, 200, { none: true });
        if (!c.quiz) { c.quiz = makeQuiz(profiles[c.profile], c.level, c.asked); c.asked.push(c.quiz.ch); }
        const { ans, ...q } = c.quiz; return json(res, 200, { quiz: q });
      }
      if (p === '/api/answer') {
        const c = G.camp; if (!c || c.side !== side || !c.need || !c.quiz || c.quiz.id !== b.id) return json(res, 200, { error: '这道题过期了' });
        const q = c.quiz, right = b.choice === q.ans;
        record(profiles[c.profile], q.ch, right); right ? c.right++ : c.wrong++;
        if (right) c.turnRight++;
        c.need = Math.max(0, c.need - 1); c.bonus = [.8, 1.1, 1.4][Math.min(2, c.turnRight)];
        c.last = { right, ch: q.ch, py: q.py, n: c.right + c.wrong }; c.quiz = null;
        sync(); return json(res, 200, { right, ans: q.ans, ch: q.ch, py: q.py, word: q.word, wpy: q.wpy });
      }
      if (p === '/api/end') {  // 提前结束这一局：不算输赢
        if (G.phase !== 'battle') return json(res, 200, { ok: false });
        if (G.busy) { clearTimeout(G.busy.timer); G.busy = null; }
        G.phase = 'over'; G.winner = null;
        if (G.camp) G.camp.result = { win: false, stars: 0, ended: true, next: null };
        sync(); return json(res, 200, { ok: true });
      }
    }
    res.writeHead(404); res.end('not found');
  } catch (e) {
    json(res, 500, { error: '出了点小问题：' + (e.message || e) });
  }
};

/* ---------- 启动：HTTP + 自签名 HTTPS（手机实时摄像头和麦克风需要 HTTPS） ---------- */
let httpsOn = false;
const certDir = path.join(DATA, 'cert');
const keyF = path.join(certDir, 'key.pem'), crtF = path.join(certDir, 'cert.pem'), ipF = path.join(certDir, 'ip.txt');
const makeCert = () => {
  fs.mkdirSync(certDir, { recursive: true });
  const base = ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', keyF, '-out', crtF, '-days', '825', '-subj', '/CN=beibei-pocket'];
  try { execFileSync('openssl', [...base, '-addext', `subjectAltName=IP:${IP},DNS:localhost`], { stdio: 'ignore' }); }
  catch { execFileSync('openssl', base, { stdio: 'ignore' }); }
  fs.writeFileSync(ipF, IP);
};
try {
  if (!fs.existsSync(crtF) || (fs.existsSync(ipF) && fs.readFileSync(ipF, 'utf8') !== IP)) makeCert();
  https.createServer({ key: fs.readFileSync(keyF), cert: fs.readFileSync(crtF) }, handler).listen(HTTPS_PORT, '0.0.0.0');
  httpsOn = true;
} catch (e) { console.log('· 没能开启 HTTPS（手机仍可用拍照扫卡和键盘语音）：', e.message); }

http.createServer(handler).listen(PORT, '0.0.0.0', () => {
  console.log(`
  大招工坊 · 家庭对战服务器已启动

  大屏（这台 Mac）：  http://localhost:${PORT}
  手机加入：          用手机扫大屏上的二维码（手机和 Mac 要连同一个 Wi-Fi）
  手机地址：          ${urls().http}/p${httpsOn ? `\n  实时扫卡/喊招：    ${urls().https}/p  （第一次要在手机上点“继续访问”）` : ''}
  贴纸打印：          http://localhost:${PORT}/print.html
  解说语音：          ${ttsOn ? DOUBAO.name + '（' + DOUBAO.voice + '）' : DOUBAO ? `系统语音（已设好 ${DOUBAO.name}，想用它：export VOICE=ai 再重启）` : '系统语音（想用 AI 语音：设好豆包或 BytePlus 的钥匙，再 export VOICE=ai，重启）'}
  技能设计：          ${claude && !(ALT && ['ark', 'openrouter'].includes(process.env.AI)) ? 'Claude（' + MODEL + '）' + (ALT ? `，Claude 用不了时用 ${ALT.name}` : '') : ALT ? `${ALT.name}（${ALT.model}）` : '关键词（要用 Claude：先 ant auth login 或设置 ANTHROPIC_API_KEY；或设置 OPENROUTER_API_KEY / ARK_API_KEY，再重启）'}
`);
});
