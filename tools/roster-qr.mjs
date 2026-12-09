// 读照片里的卡号（二维码 / Micro QR / 条形码），并检查内置角色清单。
// 用法：node tools/roster-qr.mjs 照片1.jpg 照片2.jpg ...
//       node tools/roster-qr.mjs --check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readBarcodes, prepareZXingModule } from 'zxing-wasm/reader';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ROSTER = path.join(here, '..', 'public', 'roster', 'roster.json');
const roster = JSON.parse(fs.readFileSync(ROSTER, 'utf8'));
const byCode = new Map(roster.map(c => [c.code, c]));

if (process.argv[2] === '--check') {
  const SHARED = require('../public/shared.js');
  let bad = 0; const seen = new Set(), names = new Set();
  for (const c of roster) {
    const err = [];
    if (!c.code) err.push('没有卡号');
    if (seen.has(c.code)) err.push('卡号重复');
    if (names.has(c.name)) err.push('名字重复');
    if (!SHARED.ELEM[c.element]) err.push('属性不对');
    if (!Array.isArray(c.moves) || c.moves.length !== SHARED.MOVES) err.push(`招式不是 ${SHARED.MOVES} 个`);
    const clean = SHARED.cleanMoves(c.moves, c.element);
    (c.moves || []).forEach((m, i) => { if (!clean[i] || clean[i].name !== m.name || clean[i].shape !== m.shape) err.push(`第 ${i + 1} 招有字段不合法`); });
    seen.add(c.code); names.add(c.name);
    console.log(`${err.length ? '✗' : '✓'} ${c.code}  ${c.name}  ${c.card || ''}  ${err.join('，')}`);
    bad += err.length;
  }
  console.log(`共 ${roster.length} 个角色${bad ? `，${bad} 个问题` : '，都没问题'}`);
  process.exit(bad ? 1 : 0);
}

const wasm = path.join(here, '..', 'node_modules', 'zxing-wasm', 'dist', 'reader', 'zxing_reader.wasm');
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(wasm).buffer }, fireImmediately: true });
const opts = { formats: ['QRCode', 'MicroQRCode', 'rMQRCode', 'DataMatrix', 'Code128', 'Code39', 'EAN-13', 'EAN-8', 'UPC-A', 'UPC-E', 'ITF'], tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true };
for (const f of process.argv.slice(2)) {
  const r = await readBarcodes(new Blob([fs.readFileSync(f)]), opts).catch(() => []);
  const codes = r.filter(x => x.text).map(x => x.text);
  const known = codes.map(c => byCode.get(c)).filter(Boolean).map(c => `已有：${c.name}`);
  console.log(`${path.basename(f)}\t${codes.length ? codes.join(' ') : '（没有码，可能是正面）'}\t${known.join(' ')}`);
}
