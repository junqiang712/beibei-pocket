#!/usr/bin/env node
/* 试一试 OpenRouter / 方舟 能不能用（和游戏用同一段代码）：
     export OPENROUTER_API_KEY=你的key      （或 export ARK_API_KEY=你的key）
     node tools/ai-test.mjs                 只测文字：设计一个大招
     node tools/ai-test.mjs 照片.jpg        再测看图：照片变角色和 8 招
     node tools/ai-test.mjs --models        列出 OpenRouter 上能看图的模型（不用 key）
   可选：OPENROUTER_MODEL / ARK_MODEL 换模型；AI=ark 两个都设置时用方舟 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { pickAlt, parseOut } from '../lib/alt-ai.mjs';

const here = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SHARED = createRequire(import.meta.url)(path.join(here, 'public', 'shared.js'));

if (process.argv[2] === '--models') {
  const j = await (await fetch('https://openrouter.ai/api/v1/models')).json();
  const vis = j.data.filter(m => (m.architecture && m.architecture.input_modalities || []).includes('image'));
  console.log(vis.map(m => `${m.id}\t${m.pricing ? '输入 $' + (m.pricing.prompt * 1e6).toFixed(2) + '/百万' : ''}`).join('\n'));
  console.log(`\n共 ${vis.length} 个能看图的模型。选一个：export OPENROUTER_MODEL=模型id`);
  process.exit(0);
}

const ALT = pickAlt();
if (!ALT) { console.log('先设置：export OPENROUTER_API_KEY=你的key（或 ARK_API_KEY）'); process.exit(1); }
const ask = async (text, b64) => { const t0 = Date.now(); const out = await ALT.ask(text, b64); console.log(`  （用了 ${((Date.now() - t0) / 1000).toFixed(1)} 秒）`); return parseOut(out); };

try {
  console.log(`用：${ALT.name}\n模型：${ALT.model}\n\n1. 文字：小水鸭喊出「超级大水炮」`);
  const spec = SHARED.clean(await ask(SHARED.designPrompt('小水鸭', '超级大水炮')), '超级大水炮');
  console.log(`  ✓ 招式：${spec.name}（${spec.element}）创意 ${spec.creativity}：${spec.comment || ''}`);
  const img = process.argv[2];
  if (img) {
    console.log(`\n2. 看图：${path.basename(img)}`);
    const { look, moves } = SHARED.mkHero(await ask(SHARED.heroPrompt, fs.readFileSync(img).toString('base64')));
    console.log(`  ✓ 角色：${look.name}（${look.element}）${look.desc || ''}\n  8 招：${moves.map(m => m.name).join('、')}`);
  }
  console.log(`\n${ALT.name} 能用。启动游戏前设置好同样的 key，没有 Claude 时就会用它。`);
} catch (e) {
  console.log('\n✗ 没成功：' + (e.message || e));
  console.log('  401/403：key 不对或没额度；404 或 “not a valid model”：模型名不对；超时：网络连不上。');
  process.exit(1);
}
