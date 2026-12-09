#!/usr/bin/env node
/* 试一试方舟（BytePlus ModelArk）能不能用：
     export ARK_API_KEY=你的key
     node tools/ark-test.mjs              只测文字：设计一个大招
     node tools/ark-test.mjs 照片.jpg     再测看图：照片变角色和 8 招
   可选：ARK_MODEL（默认 dola-seed-2-1-turbo-260628）、ARK_BASE（默认东南亚节点） */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const SHARED = require(path.join(here, 'public', 'shared.js'));

const key = process.env.ARK_API_KEY;
if (!key) { console.log('先设置：export ARK_API_KEY=你的key'); process.exit(1); }
const model = process.env.ARK_MODEL || 'dola-seed-2-1-turbo-260628';
const base = (process.env.ARK_BASE || 'https://ark.ap-southeast.bytepluses.com/api/v3').replace(/\/$/, '');

const ask = async (text, b64) => {
  const content = [];
  if (b64) content.push({ type: 'input_image', image_url: `data:image/jpeg;base64,${b64}` });
  content.push({ type: 'input_text', text });
  const t0 = Date.now();
  const r = await fetch(`${base}/responses`, {
    method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, input: [{ role: 'user', content }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`HTTP ${r.status}：${JSON.stringify(j.error || j).slice(0, 400)}`);
  const out = (j.output || []).flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('') || j.output_text || '';
  console.log(`  （用了 ${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  return out;
};
const json = s => { const m = String(s).match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; };

try {
  console.log(`模型：${model}\n节点：${base}\n\n1. 文字：小水鸭喊出「超级大水炮」`);
  const spec = SHARED.clean(json(await ask(SHARED.designPrompt('小水鸭', '超级大水炮'))), '超级大水炮');
  console.log(`  ✓ 招式：${spec.name}（${spec.element}）创意 ${spec.creativity}：${spec.comment || ''}`);
  const img = process.argv[2];
  if (img) {
    console.log(`\n2. 看图：${path.basename(img)}`);
    const { look, moves } = SHARED.mkHero(json(await ask(SHARED.heroPrompt, fs.readFileSync(img).toString('base64'))));
    console.log(`  ✓ 角色：${look.name}（${look.element}）${look.desc || ''}\n  8 招：${moves.map(m => m.name).join('、')}`);
  }
  console.log('\n方舟能用。启动游戏前 export ARK_API_KEY=…，没有 Claude 时就会用方舟。');
} catch (e) {
  console.log('\n✗ 没成功：' + (e.message || e));
  console.log('  401/403：key 不对或没开通这个模型；404：模型名或节点不对；超时：网络连不上 BytePlus。');
  process.exit(1);
}
