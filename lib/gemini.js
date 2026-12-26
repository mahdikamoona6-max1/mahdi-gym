'use strict';
// Gemini REST client (no SDK). The model is picked automatically (newest "flash"), or set GEMINI_MODEL.
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
let cached = null;

async function pickModel(key) {
  if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL;
  if (cached && Date.now() - cached.t < 6 * 3600e3) return cached.m;
  let m = 'gemini-flash-latest';
  try {
    const r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
    if (r.ok) {
      const j = await r.json();
      const c = (j.models || []).filter(x => (x.supportedGenerationMethods || []).includes('generateContent'))
        .map(x => x.name.replace(/^models\//, ''))
        .map(n => ({ n, mm: /^gemini-(\d+(?:\.\d+)?)-flash$/.exec(n) })).filter(x => x.mm)
        .sort((a, b) => parseFloat(b.mm[1]) - parseFloat(a.mm[1]));
      if (c.length) m = c[0].n;
    }
  } catch (e) { /* keep default */ }
  cached = { m, t: Date.now() };
  return m;
}

function thinkingFor(model) {
  // Thinking makes food/photo reads slow (and can eat the output budget): switch it off / to minimum.
  const m = /gemini-(\d+)(?:\.(\d+))?/.exec(model);
  if (!m) return { thinkingLevel: 'minimal' }; // aliases such as gemini-flash-latest
  const maj = +m[1], min = +(m[2] || 0);
  if (maj > 2) return { thinkingLevel: 'minimal' };
  if (maj === 2 && min >= 5) return { thinkingBudget: 0 };
  return null;
}

async function generate(key, parts, model, noThink, ms) {
  const gc = { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 8192 };
  const th = noThink ? null : thinkingFor(model); if (th) gc.thinkingConfig = th;
  const body = { contents: [{ role: 'user', parts }], generationConfig: gc };
  const r = await fetch(`${BASE}/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms || 18000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
}

function parseJson(t) {
  t = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (e) {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
  return null;
}

async function run(key, parts) {
  const first = await pickModel(key);
  const chain = [first, 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'].filter((m, i, x) => x.indexOf(m) === i);
  if (process.env.GEMINI_MODEL) chain.length = 1;
  const t0 = Date.now();
  let lastErr = null;
  for (const model of chain) {
    if (Date.now() - t0 > 40000) break;
    let noThink = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const out = parseJson(await generate(key, parts, model, noThink, 18000));
        if (out) return out;
        lastErr = Object.assign(new Error('empty/invalid JSON from ' + model), { status: 502 });
        break;
      } catch (e) {
        lastErr = e;
        if (e.name === 'TimeoutError' || e.name === 'AbortError') { lastErr = Object.assign(new Error('timeout ' + model), { status: 504 }); break; }
        if (e.status === 400 && !noThink && /think/i.test(e.message)) { noThink = true; continue; }
        if (e.status === 429 || e.status === 503) { await new Promise(r => setTimeout(r, 1200)); continue; }
        if (e.status === 401 || e.status === 403) throw e;
        break;
      }
    }
  }
  cached = null;
  throw lastErr || new Error('no result');
}
module.exports = { run, pickModel };
