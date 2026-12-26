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

async function generate(key, parts, model) {
  const body = { contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 8192 } };
  const r = await fetch(`${BASE}/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  const txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
  return txt;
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
  const chain = [first, 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'].filter((m, i, a) => a.indexOf(m) === i);
  if (process.env.GEMINI_MODEL) chain.length = 1;
  let lastErr = null;
  for (const model of chain) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const out = parseJson(await generate(key, parts, model));
        if (out) return out;
        lastErr = Object.assign(new Error('empty/invalid JSON from ' + model), { status: 502 });
        break; // try the next model
      } catch (e) {
        lastErr = e;
        if (e.status === 429 || e.status === 503) { await new Promise(r => setTimeout(r, 1500)); continue; }
        if (e.status === 401 || e.status === 403) throw e; // bad key: no point in other models
        break; // 400/404/other: next model
      }
    }
  }
  if (lastErr && lastErr.status !== 429 && lastErr.status !== 503) cached = null;
  throw lastErr || new Error('no result');
}
module.exports = { run, pickModel };
