/* 不用 Claude 时的另一个模型：OpenRouter 或 BytePlus 方舟（ModelArk）。
   游戏服务器和 tools/ai-test.mjs 共用。key 只从环境变量读。 */
export const pickAlt = (ENVK = process.env) => {
  const OR_ = ENVK.OPENROUTER_API_KEY ? {
    name: 'OpenRouter', key: ENVK.OPENROUTER_API_KEY, model: ENVK.OPENROUTER_MODEL || 'openrouter/auto',
    base: (ENVK.OPENROUTER_BASE || 'https://openrouter.ai/api/v1').replace(/\/$/, ''),
    async ask(text, b64) {
      const content = [{ type: 'text', text }];
      if (b64) content.unshift({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } });
      const r = await fetch(`${this.base}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(60000),
        headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json', 'X-Title': 'Dazhao Workshop' },
        body: JSON.stringify({ model: this.model, messages: [{ role: 'user', content }] }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw Object.assign(new Error('OpenRouter：' + ((j.error && j.error.message) || `HTTP ${r.status}`)), { status: r.status || (j.error && j.error.code) });
      const out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      const text2 = Array.isArray(out) ? out.map(x => x.text || '').join('') : out;
      if (!text2) throw new Error('OpenRouter 没有返回文字');
      return text2;
    },
  } : null;
  const ARK_ = ENVK.ARK_API_KEY ? {
    name: '方舟', key: ENVK.ARK_API_KEY, model: ENVK.ARK_MODEL || 'dola-seed-2-1-turbo-260628',
    base: (ENVK.ARK_BASE || 'https://ark.ap-southeast.bytepluses.com/api/v3').replace(/\/$/, ''),
    async ask(text, b64) {
      const content = [];
      if (b64) content.push({ type: 'input_image', image_url: `data:image/jpeg;base64,${b64}` });
      content.push({ type: 'input_text', text });
      const r = await fetch(`${this.base}/responses`, {
        method: 'POST', signal: AbortSignal.timeout(60000),
        headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: this.model, input: [{ role: 'user', content }] }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error('方舟：' + ((j.error && (j.error.message || j.error.code)) || `HTTP ${r.status}`)), { status: r.status });
      const out = (j.output || []).flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('') || j.output_text || '';
      if (!out) throw new Error('方舟没有返回文字');
      return out;
    },
  } : null;
  return ENVK.AI === 'ark' ? ARK_ || OR_ : OR_ || ARK_;
};
export const parseOut = s => { const m = String(s).match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; };
