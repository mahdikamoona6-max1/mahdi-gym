/* النواة: التخزين المحلي + المزامنة التلقائية + الحسابات */
(function () {
'use strict';
const FIT = window.FIT = window.FIT || {};
const pad = n => String(n).padStart(2, '0');
FIT.$ = (s, r) => (r || document).querySelector(s);
FIT.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
FIT.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
FIT.dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
FIT.today = () => FIT.dstr(new Date());
FIT.parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
FIT.addDays = (s, n) => { const d = FIT.parseD(s); d.setDate(d.getDate() + n); return FIT.dstr(d); };
FIT.diffDays = (a, b) => Math.round((FIT.parseD(b) - FIT.parseD(a)) / 864e5);
FIT.num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[,،]/g, '.').replace(/[^\d.\-]/g, '')); return isNaN(n) ? (d == null ? 0 : d) : n; };
FIT.r0 = n => Math.round(n || 0);
FIT.r1 = n => Math.round((n || 0) * 10) / 10;
FIT.fmt = n => Math.round(n || 0).toLocaleString('en-US');
FIT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
FIT.clamp = clamp;

/* ---------- emitter ---------- */
const L = {};
FIT.on = (e, f) => { (L[e] = L[e] || []).push(f); };
FIT.emit = (e, a) => { (L[e] || []).forEach(f => { try { f(a); } catch (x) { console.error(x); } }); };

/* ---------- storage ---------- */
const KEY = 'fit_v1';
let S = { docs: {}, dirty: {} };
try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); S.docs = j.docs || {}; S.dirty = j.dirty || {}; } catch (e) {}
function persist() { try { localStorage.setItem(KEY, JSON.stringify({ docs: S.docs, dirty: S.dirty })); } catch (e) {} }
FIT.get = (id, def) => S.docs[id] || def;
FIT.set = (id, obj) => { obj.u = Date.now(); S.docs[id] = obj; S.dirty[id] = 1; persist(); FIT.emit('data', id); schedulePush(300); };
FIT.allDocs = () => S.docs;
FIT.dirtyCount = () => Object.keys(S.dirty).length;

/* ---------- sync ---------- */
FIT.sync = { state: 'idle' };
const setSync = s => { FIT.sync.state = s; FIT.emit('sync', s); };
let pushing = false, pt = null;
async function api(path, opt) {
  const r = await fetch(path, Object.assign({ credentials: 'same-origin' }, opt));
  if (r.status === 401) { setSync('auth'); FIT.emit('auth'); const e = new Error('auth'); e.status = 401; throw e; }
  if (!r.ok) { const e = new Error('http'); e.status = r.status; try { e.body = await r.json(); } catch (x) {} throw e; }
  return r.json();
}
FIT.api = api;
function schedulePush(ms) { clearTimeout(pt); pt = setTimeout(push, ms); }
async function push() {
  if (pushing) { schedulePush(800); return; }
  if (!Object.keys(S.dirty).length) { if (FIT.sync.state !== 'auth') setSync('ok'); return; }
  pushing = true; setSync('saving');
  try {
    for (const id of Object.keys(S.dirty)) {
      const doc = S.docs[id]; if (!doc) { delete S.dirty[id]; continue; }
      const u0 = doc.u;
      await api('/api/doc/' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) });
      if (S.docs[id] && S.docs[id].u === u0) delete S.dirty[id];
      persist();
    }
    setSync(Object.keys(S.dirty).length ? 'saving' : 'ok');
    if (Object.keys(S.dirty).length) schedulePush(500);
  } catch (e) {
    if (e.status !== 401) { setSync('offline'); schedulePush(15000); }
  } finally { pushing = false; }
}
FIT.push = push;
FIT.pull = async function () {
  const j = await api('/api/all');
  let changed = false;
  const srv = j.docs || {};
  for (const id of Object.keys(srv)) {
    const d = srv[id], l = S.docs[id];
    if (!l || (d.u || 0) > (l.u || 0)) { S.docs[id] = d; delete S.dirty[id]; changed = true; }
    else if ((l.u || 0) > (d.u || 0)) S.dirty[id] = 1;
  }
  for (const id of Object.keys(S.docs)) if (!(id in srv)) S.dirty[id] = 1;
  persist();
  if (changed) FIT.emit('data', '*');
  FIT.pulled = true;
  push();
  return changed;
};
FIT.login = async pw => {
  const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }), credentials: 'same-origin' });
  if (r.status === 429) throw new Error('many');
  if (!r.ok) throw new Error(r.status === 500 ? 'config' : 'bad');
  setSync('idle'); return true;
};
FIT.logout = async () => { try { await fetch('/api/logout', { method: 'POST' }); } catch (e) {} };
window.addEventListener('online', () => schedulePush(200));
window.addEventListener('pagehide', () => {
  for (const id of Object.keys(S.dirty)) { try { fetch('/api/doc/' + encodeURIComponent(id), { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S.docs[id]) }); } catch (e) {} }
});

/* ---------- profile / weight ---------- */
FIT.profile = () => FIT.get('profile', null);
FIT.weights = () => (FIT.get('weights', { list: [] }).list || []).slice().sort((a, b) => a.d < b.d ? -1 : 1);
FIT.curWeight = () => { const w = FIT.weights(), p = FIT.profile(); return w.length ? w[w.length - 1].w : (p ? p.w : 75); };
FIT.addWeight = (d, w) => {
  const doc = FIT.get('weights', { list: [] }); const list = (doc.list || []).filter(x => x.d !== d);
  list.push({ d, w: FIT.r1(w) }); FIT.set('weights', { list });
};
FIT.ACT = [
  { v: 1.2, n: 'خامل', d: 'جلوس معظم اليوم' },
  { v: 1.375, n: 'خفيف', d: 'مشي خفيف أو شغل واقف' },
  { v: 1.55, n: 'متوسط', d: 'نشاط يومي + تمرين حديد 3-5 أيام' },
  { v: 1.725, n: 'عالي', d: 'شغل بدني أو تمرين يومي مكثف' },
  { v: 1.9, n: 'شديد', d: 'شغل بدني شاق + تمرين مكثف' }
];
FIT.GOALS = { cut: 'تنشيف (خسارة دهون)', maint: 'تثبيت الوزن', bulk: 'بناء عضل (زيادة)' };
FIT.mealNames = n => ({
  3: ['الفطور', 'الغداء', 'العشاء'],
  4: ['الفطور', 'الغداء', 'سناك', 'العشاء'],
  5: ['الفطور', 'سناك 1', 'الغداء', 'سناك 2', 'العشاء'],
  6: ['الفطور', 'سناك 1', 'الغداء', 'سناك 2', 'العشاء', 'وجبة قبل النوم']
}[n] || ['الفطور', 'الغداء', 'العشاء']);

/* ---------- targets ---------- */
FIT.calc = function (pr, plan, w) {
  pr = pr || { sex: 'm', age: 25, h: 175, w: 75, act: 1.55, goal: 'cut' };
  w = w || FIT.curWeight();
  const bmr = 10 * w + 6.25 * pr.h - 5 * pr.age + (pr.sex === 'f' ? -161 : 5);
  const tdee = bmr * pr.act;
  let deficit = 0, kcal = tdee;
  if (pr.goal === 'cut') {
    deficit = plan && plan.deficit ? plan.deficit : 0.15;
    kcal = tdee * (1 - deficit);
    const floor = Math.max(bmr, pr.sex === 'f' ? 1200 : 1500);
    if (kcal < floor) { kcal = floor; deficit = 1 - kcal / tdee; }
  } else if (pr.goal === 'bulk') kcal = tdee * 1.10;
  kcal = Math.round(kcal / 10) * 10;
  const pk = pr.pPerKg || (pr.goal === 'cut' ? 2.2 : 1.8), fk = pr.fPerKg || (pr.goal === 'cut' ? 0.8 : 1.0);
  const p = Math.round(w * pk), f = Math.round(w * fk);
  const c = Math.max(50, Math.round((kcal - 4 * p - 9 * f) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p, c, f, deficit, w, deficitKcal: Math.round(tdee - kcal) };
};
FIT.targets = () => FIT.calc(FIT.profile(), FIT.get('plan', null));

/* ---------- day data ---------- */
FIT.dayDoc = d => FIT.get('day-' + d, { entries: [], cardio: [] });
FIT.saveDay = (d, doc) => { doc.tgt = FIT.targets(); doc.tgt = { kcal: doc.tgt.kcal, p: doc.tgt.p, c: doc.tgt.c, f: doc.tgt.f }; FIT.set('day-' + d, doc); };
FIT.totals = doc => (doc.entries || []).reduce((a, e) => { a.k += e.k || 0; a.p += e.p || 0; a.c += e.c || 0; a.f += e.f || 0; return a; }, { k: 0, p: 0, c: 0, f: 0 });
FIT.burn = doc => (doc.cardio || []).reduce((a, x) => a + (x.kcal || 0), 0);
/* السعرات الصافية = المأكول − حرق الكارديو (قد تكون سالبة). البروتين/الكارب/الدهون ما تتغير. */
FIT.netTotals = doc => { const t = FIT.totals(doc), b = FIT.burn(doc); return Object.assign({}, t, { k: t.k - b, eaten: t.k, burn: b }); };

FIT.foods = () => FIT.FOODS.concat((FIT.get('foods', { list: [] }).list || []).map(x => Object.assign({ custom: true }, x)));
FIT.food = n => FIT.foods().find(f => f.n === n);
FIT.supps = () => (FIT.get('supps', null) || { list: FIT.DEF_SUPPS }).list;
FIT.entryFromFood = (food, grams, meal, lbl) => {
  const m = grams / 100;
  return { id: FIT.uid(), meal, n: food.n, g: FIT.r1(grams), lbl: lbl || (FIT.r0(grams) + ' غ'), k: FIT.r1(food.k * m), p: FIT.r1(food.p * m), c: FIT.r1(food.c * m), f: FIT.r1(food.f * m), src: food.custom ? 'custom' : 'db', fid: food.n };
};
FIT.addEntry = (date, e) => { const d = FIT.dayDoc(date); d.entries = (d.entries || []).concat([e]); FIT.saveDay(date, d); };
FIT.delEntry = (date, id) => { const d = FIT.dayDoc(date); d.entries = (d.entries || []).filter(x => x.id !== id); FIT.saveDay(date, d); };

/* ---------- cardio ---------- */
FIT.machine = id => FIT.MACHINES.find(m => m.id === id) || FIT.MACHINES[FIT.MACHINES.length - 1];
FIT.met = (m, o) => {
  o = o || {};
  if (m.mode === 'speed') {
    const sp = FIT.clamp(o.sp || 5, 1, 22), inc = m.noIncline ? 0 : FIT.clamp(o.inc || 0, 0, 25), v = sp * 1000 / 60;
    const vo2 = sp <= 7 ? 0.1 * v + 1.8 * v * inc / 100 + 3.5 : 0.2 * v + 0.9 * v * inc / 100 + 3.5;
    return vo2 / 3.5;
  }
  if (m.mode === 'level') return m.a + m.b * FIT.clamp(o.lv || 5, 1, 10);
  if (m.mode === 'fixed') return m.met;
  return 0;
};
FIT.cardioKcal = (mid, min, o, w) => { const m = FIT.machine(mid); if (m.mode === 'manual') return FIT.r0(o && o.kcal || 0); const met = FIT.met(m, o); return Math.max(0, Math.round((met - 1) * (w || FIT.curWeight()) * (min / 60))); };

/* ---------- adherence ---------- */
function sKcal(e, t) {
  if (!t) return 0; const r = e / t;
  if (r <= 1.05 && r >= 0.95) return 100;
  if (r < 0.95) return Math.max(0, 100 - (0.95 - r) / 0.45 * 100);
  return Math.max(0, 100 - (r - 1.05) / 0.25 * 100);
}
function sP(e, t) { return t ? Math.min(100, e / t * 100) : 0; }
function sClose(e, t) { if (!t) return 0; const x = Math.abs(e / t - 1); return x <= 0.1 ? 100 : Math.max(0, 100 - (x - 0.1) / 0.4 * 100); }
FIT.scoreOf = (tot, tg) => {
  const a = sKcal(tot.k, tg.kcal), b = sP(tot.p, tg.p), c = sClose(tot.c, tg.c), d = sClose(tot.f, tg.f);
  return { score: Math.round(a * 0.4 + b * 0.3 + c * 0.15 + d * 0.15), kcal: Math.round(a), p: Math.round(b), c: Math.round(c), f: Math.round(d) };
};
FIT.dayScore = date => {
  const doc = FIT.get('day-' + date, null); if (!doc || !(doc.entries || []).length) return null;
  const tg = doc.tgt ? { kcal: doc.tgt.kcal, p: doc.tgt.p, c: doc.tgt.c, f: doc.tgt.f } : FIT.targets();
  const tot = FIT.netTotals(doc); const s = FIT.scoreOf(tot, tg); s.tot = tot; s.tg = tg; return s;
};
FIT.firstLog = () => { const ds = Object.keys(FIT.allDocs()).filter(k => /^day-/.test(k) && (FIT.allDocs()[k].entries || []).length).map(k => k.slice(4)).sort(); return ds[0] || null; };
/* متوسط الالتزام لآخر n يوم؛ الأيام الفارغة بعد أول تسجيل تُحسب صفر */
FIT.rangeScore = (end, n) => {
  const first = FIT.firstLog(); const days = []; let sum = 0, cnt = 0, logged = 0;
  for (let i = n - 1; i >= 0; i--) {
    const d = FIT.addDays(end, -i); const s = FIT.dayScore(d);
    days.push({ d, s: s ? s.score : null, tot: s ? s.tot : null, tg: s ? s.tg : null });
    if (first && d >= first && d <= FIT.today()) { cnt++; if (s) { sum += s.score; logged++; } }
  }
  return { days, avg: cnt ? Math.round(sum / cnt) : 0, logged, counted: cnt };
};

/* ---------- نظام التنشيف: مراجعة كل أسبوعين ---------- */
FIT.startCut = (deficit) => { FIT.set('plan', { start: FIT.today(), lastCheck: FIT.today(), deficit: deficit || 0.15, hist: [] }); };
FIT.avgW = (a, b) => { const l = FIT.weights().filter(x => x.d >= a && x.d <= b); return l.length ? { w: l.reduce((s, x) => s + x.w, 0) / l.length, n: l.length, d: l[Math.floor(l.length / 2)].d } : null; };
FIT.runCheckpoints = () => {
  const pr = FIT.profile(); let plan = FIT.get('plan', null);
  if (!pr || pr.goal !== 'cut' || !plan) return false;
  plan = JSON.parse(JSON.stringify(plan)); let changed = false, guard = 0;
  while (FIT.diffDays(plan.lastCheck, FIT.today()) >= 14 && guard++ < 12) {
    const a = plan.lastCheck, e = FIT.addDays(a, 13);
    const s0 = FIT.avgW(a, FIT.addDays(a, 4)), s1 = FIT.avgW(FIT.addDays(e, -4), e);
    const adh = FIT.rangeScore(e, 14).avg;
    const h = { d: e, from: plan.deficit, to: plan.deficit, adh };
    if (!s0 || !s1 || s0.d === s1.d) h.why = 'ما كفت قياسات الوزن خلال الأسبوعين، ثبّتنا العجز. سجّل وزنك 3 مرات بالأسبوع على الأقل.';
    else {
      const days = Math.max(1, FIT.diffDays(s0.d, s1.d)); const lossPct = (s0.w - s1.w) / s0.w * 100 / (days / 7);
      h.rate = Math.round(lossPct * 100) / 100; h.kg = FIT.r1(s0.w - s1.w);
      if (lossPct < 0.4) {
        if (adh < 60) h.why = 'النزول بطيء لكن التزامك ' + adh + '% فقط. ركّز على الالتزام قبل ما نزيد العجز.';
        else { h.to = Math.min(0.30, plan.deficit + 0.05); h.why = 'النزول ' + FIT.r1(lossPct) + '% بالأسبوع (أقل من الهدف 0.5-1%). زدنا العجز.'; }
      } else if (lossPct > 1.1) { h.to = Math.max(0.10, plan.deficit - 0.05); h.why = 'النزول ' + FIT.r1(lossPct) + '% بالأسبوع (سريع وممكن يخسّرك عضل). خففنا العجز.'; }
      else h.why = 'النزول ' + FIT.r1(lossPct) + '% بالأسبوع وهذا ممتاز. نكمل بنفس العجز.';
    }
    plan.deficit = h.to; plan.hist = (plan.hist || []).concat([h]); plan.lastCheck = FIT.addDays(a, 14); changed = true;
  }
  if (changed) FIT.set('plan', plan);
  return changed;
};

/* ---------- تنبيهات ذكية ---------- */
FIT.nowH = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
FIT.alerts = () => {
  const out = [], tg = FIT.targets(), date = FIT.today(), doc = FIT.dayDoc(date), t = FIT.netTotals(doc), h = FIT.nowH(), pr = FIT.profile();
  const n = (doc.entries || []).length;
  const exp = FIT.clamp((h - 7) / 16, 0, 1);
  const rem = { k: tg.kcal - t.k, p: tg.p - t.p, c: tg.c - t.c, f: tg.f - t.f };
  if (!n && h >= 10) out.push({ lv: 'warn', ic: '🍽️', t: 'ما سجلت أي أكل اليوم', d: 'ابدأ بتسجيل وجبتك الأولى حتى يحسب لك الالتزام.', need: 'p' });
  if (t.k > tg.kcal * 1.05) out.push({ lv: 'bad', ic: '🔥', t: 'تجاوزت السعرات بـ ' + FIT.fmt(t.k - tg.kcal) + ' سعرة', d: 'خفف باقي اليوم، وزيد كارديو خفيف إذا تقدر.' });
  if (t.f > tg.f * 1.1) out.push({ lv: 'bad', ic: '🧈', t: 'الدهون زادت ' + FIT.fmt(t.f - tg.f) + ' غ عن هدفك', d: 'ابتعد عن المقليات والمكسرات والزيوت لباقي اليوم.' });
  if (t.c > tg.c * 1.1) out.push({ lv: 'bad', ic: '🍞', t: 'الكارب زاد ' + FIT.fmt(t.c - tg.c) + ' غ عن هدفك', d: 'خلي وجباتك الجاية بروتين وخضار.' });
  if (n && t.p < tg.p * (exp - 0.2) && rem.p > 15) out.push({ lv: 'warn', ic: '💪', t: 'ناقصك ' + FIT.fmt(rem.p) + ' غ بروتين', d: 'أنت متأخر عن وتيرة اليوم. وجبة بروتين سريعة تعوضك.', need: 'p' });
  else if (n && h >= 20 && rem.p > 10) out.push({ lv: 'warn', ic: '💪', t: 'باقي ' + FIT.fmt(rem.p) + ' غ بروتين حتى تكمل هدفك', d: 'اختار وجبة سريعة قبل ما ينتهي اليوم.', need: 'p' });
  if (n && h >= 18 && rem.k > 400 && t.k < tg.kcal * 0.6) out.push({ lv: 'warn', ic: '⚠️', t: 'أكلت قليل: باقي ' + FIT.fmt(rem.k) + ' سعرة', d: 'الأكل القليل جداً يبطّئ التنشيف ويضيع العضل. كمّل وجباتك.', need: 'k' });
  if (n && h >= 14 && t.c < tg.c * (exp - 0.3) && rem.c > 40) out.push({ lv: 'info', ic: '🍚', t: 'ناقصك ' + FIT.fmt(rem.c) + ' غ كارب', d: 'خذ كارب قبل أو بعد التمرين حتى تحافظ على الطاقة.', need: 'c' });
  const w = FIT.weights(); const lastW = w.length ? w[w.length - 1].d : null;
  if (pr && (!lastW || FIT.diffDays(lastW, date) >= 4)) out.push({ lv: 'info', ic: '⚖️', t: 'ما سجلت وزنك من ' + (lastW ? FIT.diffDays(lastW, date) + ' أيام' : 'البداية'), d: 'وزن 3 مرات بالأسبوع صباحاً يخلي نظام التنشيف أدق.', act: 'weight' });
  const plan = FIT.get('plan', null);
  if (pr && pr.goal === 'cut' && plan) { const left = 14 - FIT.diffDays(plan.lastCheck, date); if (left <= 2 && left >= 0) out.push({ lv: 'info', ic: '📅', t: 'المراجعة الأسبوعية للعجز بعد ' + (left <= 0 ? 'اليوم' : left + ' يوم'), d: 'تأكد من تسجيل وزنك قبل المراجعة.', act: 'weight' }); }
  const order = { bad: 0, warn: 1, info: 2 };
  out.sort((a, b) => order[a.lv] - order[b.lv]);
  return out;
};
/* اقتراح وجبات سريعة تناسب الناقص */
FIT.quickMacros = q => {
  let k = 0, p = 0, c = 0, f = 0;
  for (const [name, unit, qty] of q.items) {
    if (name === 'سكوب') { const s = FIT.supps().find(x => x.n === unit) || FIT.supps()[0]; k += s.k * qty; p += s.p * qty; c += s.c * qty; f += s.f * qty; continue; }
    const fd = FIT.food(name); if (!fd) continue; const u = fd.u.find(x => x.n === unit); const g = (u ? u.g : 100) * qty;
    k += fd.k * g / 100; p += fd.p * g / 100; c += fd.c * g / 100; f += fd.f * g / 100;
  }
  return { k: FIT.r0(k), p: FIT.r1(p), c: FIT.r1(c), f: FIT.r1(f) };
};
FIT.suggest = (rem, max) => {
  const out = [];
  for (const q of FIT.QUICK) {
    const m = FIT.quickMacros(q); if (!m.k) continue;
    if (rem.k > 0 && m.k > rem.k + 80) continue;
    const needP = Math.max(0, rem.p), needC = Math.max(0, rem.c), needF = Math.max(0, rem.f);
    let score = Math.min(m.p, needP) * 3 + Math.min(m.c, needC) * 0.8 - Math.max(0, m.f - needF) * 3 - Math.max(0, m.c - needC) * 0.5 - Math.max(0, m.p - needP - 10) * 0.3 - q.t * 0.4;
    if (rem.k > 0 && m.k > rem.k) score -= (m.k - rem.k) * 0.3;
    out.push({ q, m, score });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, max || 3);
};
FIT.entriesFromQuick = (q, meal) => q.items.map(([name, unit, qty]) => {
  if (name === 'سكوب') { const s = FIT.supps().find(x => x.n === unit) || FIT.supps()[0]; return { id: FIT.uid(), meal, n: s.n, g: s.g * qty, lbl: qty + ' ' + s.unit, k: s.k * qty, p: s.p * qty, c: s.c * qty, f: s.f * qty, src: 'supp' }; }
  const fd = FIT.food(name), u = fd.u.find(x => x.n === unit);
  return FIT.entryFromFood(fd, (u ? u.g : 100) * qty, meal, qty + ' ' + unit);
});
})();
