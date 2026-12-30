/* صفحات التطبيق */
(function () {
'use strict';
const F = window.FIT, $ = F.$, $$ = F.$$, esc = F.esc, fmt = F.fmt, r0 = F.r0, r1 = F.r1;
F.ui = F.ui || { date: F.today(), ptab: 'week', pday: F.today(), plan: 'b' };
const num = (v, c) => `<span class="num ${c || ''}">${v}</span>`;
const macLine = e => `<div class="mac"><span><b class="num cK">${fmt(e.k)}</b> سعرة</span><span>بروتين <b class="num cP">${r1(e.p)}</b></span><span>كارب <b class="num cC">${r1(e.c)}</b></span><span>دهون <b class="num cF">${r1(e.f)}</b></span></div>`;
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 17 ? 'نهارك سعيد' : 'مساء الخير'; };
const colK = '#38bdf8', colP = '#34d399', colC = '#fbbf24', colF = '#a78bfa';

F.addSuppEntry = (date, s, qty) => {
  const d = F.dayDoc(date); d.entries = d.entries || []; const ex = d.entries.find(e => e.src === 'supp' && e.sid === s.id);
  if (ex) { const q = (ex.q || 1) + qty; Object.assign(ex, { q, g: s.g * q, lbl: q + ' ' + s.unit, k: s.k * q, p: s.p * q, c: s.c * q, f: s.f * q }); if (q <= 0) d.entries = d.entries.filter(e => e !== ex); }
  else if (qty > 0) d.entries.push({ id: F.uid(), meal: 99, n: s.n, sid: s.id, q: qty, g: s.g * qty, lbl: qty + ' ' + s.unit, k: s.k * qty, p: s.p * qty, c: s.c * qty, f: s.f * qty, src: 'supp' });
  F.saveDay(date, d);
};
const suppCount = (doc, s) => { const e = (doc.entries || []).find(x => x.src === 'supp' && x.sid === s.id); return e ? e.q || 1 : 0; };

/* ================= الرئيسية ================= */
F.pages.home = {
  render() {
    const pr = F.profile() || {}, tg = F.targets(), date = F.today(), doc = F.dayDoc(date), t = F.netTotals(doc), burn = F.burn(doc), al = F.alerts();
    const sc = F.dayScore(date), wk = F.rangeScore(date, 7), mo = F.rangeScore(date, 30), plan = F.get('plan', null);
    const rem = { k: tg.kcal - t.k, p: tg.p - t.p, c: tg.c - t.c, f: tg.f - t.f };
    const bad = al.filter(a => a.lv !== 'info');
    let coach = bad.length ? bad[0] : null;
    if (!coach) coach = (doc.entries || []).length ? { ic: '🤖', t: rem.k > 0 ? 'ماشي زين! باقي لك ' + fmt(rem.k) + ' سعرة' + (rem.p > 5 ? ' و ' + fmt(rem.p) + ' غ بروتين' : '') : 'خلصت هدف اليوم 👏', d: '' } : { ic: '🤖', t: 'ما سجلت أي أكل بعد', d: 'اضغط + وسجّل وجبتك الأولى.' };
    const goalTxt = pr.goal === 'cut' ? `التنشيف: عجز ${fmt(tg.deficitKcal)} سعرة يومياً` : pr.goal === 'bulk' ? 'بناء عضل: فائض سعرات' : 'تثبيت الوزن';
    const sg = (rem.k > 120 && !(t.k > tg.kcal)) ? F.suggest(rem, 3) : [];
    const sups = F.supps();
    const wts = F.weights(), w0 = wts[0], w1 = wts[wts.length - 1];
    let cutCard = '';
    if (pr.goal === 'cut' && plan) {
      const left = Math.max(0, 14 - F.diffDays(plan.lastCheck, date));
      cutCard = `<div class="card"><h3>نظام التنشيف <small>مراجعة كل أسبوعين</small></h3>
        <div class="kv"><span class="mut">العجز الحالي</span><b class="num">${Math.round(plan.deficit * 100)}% (${fmt(tg.deficitKcal)} سعرة)</b></div>
        <div class="kv"><span class="mut">المراجعة القادمة</span><b>${left === 0 ? 'اليوم' : 'بعد ' + left + ' يوم'}</b></div>
        <div class="kv"><span class="mut">الوزن</span><b class="num">${w1 ? w1.w + ' كغ' : '—'}${w0 && w1 && w0 !== w1 ? ' (' + (w1.w - w0.w > 0 ? '+' : '') + r1(w1.w - w0.w) + ')' : ''}</b></div>
        <button class="btn blk sm" style="margin-top:10px" data-a="weight">⚖️ سجّل وزنك</button></div>`;
    }
    return `
    <div class="hdr"><div class="who"><button class="avatar" data-a="settings">${esc((pr.name || 'م').trim().charAt(0))}</button><div><div class="hello">${greet()}،</div><div class="hname">${esc(pr.name || 'مهدي')}<span class="sy ${F.sync.state}"></span></div></div></div>
      <div class="hbtns"><button class="ibtn" data-a="alerts">🔔${al.length ? `<span class="dot">${al.length}</span>` : ''}</button></div></div>
    <div class="card banner"><div class="ok">✓</div><div class="grow"><b>${goalTxt}</b><div class="sm mut">هدفك <span class="num">${fmt(tg.kcal)}</span> سعرة · بروتين <span class="num">${tg.p}</span>غ</div></div><span style="font-size:26px">☀️</span></div>
    <div class="card coach"><div class="face"><i>${coach.ic === '🤖' ? '🤖' : coach.ic}</i></div><div class="grow"><div><b>مدربي الذكي</b><span class="tag">تنبيه</span></div><div class="mut sm" style="margin-top:2px">${esc(coach.t)}${coach.d ? ' — ' + esc(coach.d) : ''}</div></div></div>
    <div class="card"><h3>تقدم اليوم</h3>
      <div class="rings">${F.macroRing('سعرات', r0(t.k), tg.kcal, colK)}${F.macroRing('بروتين', r0(t.p), tg.p, colP, 'غ')}${F.macroRing('كارب', r0(t.c), tg.c, colC, 'غ')}${F.macroRing('دهون', r0(t.f), tg.f, colF, 'غ')}</div>
      <div class="row spread" style="margin-top:14px"><div><div class="mut xs">المتبقي</div><b class="${rem.k < 0 ? 'badc' : ''}"><span class="num">${rem.k < 0 ? '+' + fmt(-rem.k) : fmt(rem.k)}</span> ${rem.k < 0 ? 'زيادة' : 'سعرة'}</b></div><div><div class="mut xs">كارديو (يُخصم)</div><b class="num">🔥 −${fmt(burn)}</b></div><div><div class="mut xs">وجبات مسجلة</div><b class="num">${(doc.entries || []).length}</b></div></div>
    </div>
    <div class="card" data-go="progress" style="cursor:pointer"><h3>التزامي بالأكل</h3>
      <div class="row"><div class="ringw" style="width:92px;flex:none">${F.ring((sc ? sc.score : 0) / 100, { color: F.scoreColor(sc ? sc.score : null) })}<div class="t"><b class="num">${sc ? sc.score : '—'}</b><span>اليوم</span></div></div>
      <div class="grow grid2" style="gap:8px"><div class="pill" style="justify-content:space-between"><span>الأسبوع</span><b class="num" style="color:${F.scoreColor(wk.logged ? wk.avg : null)}">${wk.logged ? wk.avg + '%' : '—'}</b></div><div class="pill" style="justify-content:space-between"><span>الشهر</span><b class="num" style="color:${F.scoreColor(mo.logged ? mo.avg : null)}">${mo.logged ? mo.avg + '%' : '—'}</b></div></div></div></div>
    ${sg.length ? `<div class="card"><h3>وجبات سريعة تكمّل ناقصك</h3>${sg.map(x => `<div class="sugg"><div class="grow"><div class="tt"><b>${esc(x.q.n)}</b></div>${macLine(x.m)}<div class="xs mut">⏱ ${x.q.t} دقائق</div></div><button class="btn sm pri" data-addq="${esc(x.q.n)}">أضف</button></div>`).join('')}</div>` : ''}
    <div class="card"><h3>المكملات <small>سكوب واحد لكل ضغطة</small></h3><div class="chips">${sups.map(s => { const c = suppCount(doc, s); return `<button class="pill ${c ? 'on' : ''}" data-supp="${esc(s.id)}">${s.ic || '💊'} ${esc(s.n)} ${c ? `<b class="num">×${c}</b>` : '+'}</button>`; }).join('')}</div></div>
    ${cutCard}
    <div class="card" style="padding:6px 18px"><button class="lrow" style="width:100%;text-align:start" data-go="cardio"><div class="ic" style="background:rgba(245,158,11,.2)">🏃</div><div class="grow"><div class="tt">الكارديو</div><div class="ds">${burn ? 'حرقت اليوم ' + fmt(burn) + ' سعرة' : 'ما سجلت كارديو اليوم'}</div></div><span class="chev">‹</span></button>
      <button class="lrow" style="width:100%;text-align:start" data-go="meals"><div class="ic" style="background:rgba(52,211,153,.18)">🍽️</div><div class="grow"><div class="tt">وجبات اليوم</div><div class="ds">${(doc.entries || []).length} عنصر مسجل</div></div><span class="chev">‹</span></button></div>`;
  },
  bind(v) {
    v.onclick = e => {
      const g = e.target.closest('[data-go]'); if (g && !e.target.closest('button[data-a],[data-addq],[data-supp]')) { F.go(g.dataset.go); return; }
      const a = e.target.closest('[data-a]'); if (a) { const x = a.dataset.a; if (x === 'settings') F.go('settings'); else if (x === 'alerts') F.openAlerts(); else if (x === 'weight') F.openWeight(); return; }
      const q = e.target.closest('[data-addq]'); if (q) { const qq = F.QUICK.find(z => z.n === q.dataset.addq), m = F.defaultMeal(); F.entriesFromQuick(qq, m).forEach(en => F.addEntry(F.today(), en)); F.toast('تمت الإضافة: ' + qq.n); return; }
      const s = e.target.closest('[data-supp]'); if (s) { const sp = F.supps().find(z => z.id === s.dataset.supp); F.addSuppEntry(F.today(), sp, 1); F.toast('+1 ' + sp.unit + ' ' + sp.n); }
    };
  }
};
F.openAlerts = () => {
  const al = F.alerts(), tg = F.targets(), t = F.netTotals(F.dayDoc(F.today())), rem = { k: tg.kcal - t.k, p: tg.p - t.p, c: tg.c - t.c, f: tg.f - t.f };
  const need = al.find(a => a.need), sg = need ? F.suggest(rem, 3) : [];
  const sh = F.sheet(`<h2>التنبيهات</h2>${al.length ? al.map(a => `<div class="alert ${a.lv}"><div class="ai">${a.ic}</div><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div></div>`).join('') : '<div class="empty">كل شي تمام 👌 ما كو تنبيهات</div>'}${sg.length ? `<h2 style="margin-top:14px">اقتراحات سريعة</h2>${sg.map(x => `<div class="sugg"><div class="grow"><b>${esc(x.q.n)}</b>${macLine(x.m)}</div><button class="btn sm pri" data-addq="${esc(x.q.n)}">أضف</button></div>`).join('')}` : ''}`);
  sh.onclick = e => { const q = e.target.closest('[data-addq]'); if (!q) return; const qq = F.QUICK.find(z => z.n === q.dataset.addq); F.entriesFromQuick(qq, F.defaultMeal()).forEach(en => F.addEntry(F.today(), en)); F.closeSheet(); F.toast('تمت الإضافة'); };
};

/* ================= الوجبات ================= */
F.pages.meals = {
  render() {
    const date = F.ui.date, pr = F.profile() || {}, n = pr.meals || 4, names = F.mealNames(n), doc = F.dayDoc(date), tg = F.targets(), t = F.netTotals(doc);
    const ents = doc.entries || []; const isToday = date === F.today();
    let maxM = n; ents.forEach(e => { if (e.meal !== 99 && e.meal > maxM) maxM = e.meal; });
    const secs = []; for (let i = 1; i <= maxM; i++) secs.push(i);
    const per = tg.kcal / n;
    return `<div class="hdr"><div><div class="hname">الوجبات</div><div class="hello">سجّل كل اللي تاكله</div></div><div class="row" style="gap:8px"><button class="ibtn" data-a="text" aria-label="كتابة وجبة">✍️</button><button class="ibtn" data-a="photo" aria-label="تصوير وجبة">📷</button></div></div>
    <div class="dnav"><button data-d="1">›</button><div style="text-align:center;position:relative;flex:1"><b>${isToday ? 'اليوم' : F.dayName(date)} 📅</b><div class="mut sm">${F.dateLong(date)}</div><input type="date" id="dpick" value="${date}" max="${F.today()}" aria-label="اختر تاريخ" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer"></div><button data-d="-1" ${isToday ? 'style="opacity:.3" disabled' : ''}>‹</button></div>
    <div class="row" style="gap:8px;margin:-6px 0 12px;flex-wrap:wrap">${[[0,'اليوم'],[1,'أمس'],[2,'قبل يومين']].map(c => `<button class="btn sm ${date === F.addDays(F.today(), -c[0]) ? 'pri' : ''}" data-go="${c[0]}">${c[1]}</button>`).join('')}</div>${isToday ? '' : `<div class="card" style="background:var(--card2);padding:10px 14px"><b>📝 تسجّل على يوم سابق:</b> <span class="num">${F.dateLong(date)}</span><div class="xs mut">كل شي تضيفه (أكل، صور، كتابة، مكملات) ينحسب على هذا اليوم.</div></div>`}
    <div class="card">${F.bar('السعرات (الصافي)', r0(t.k), tg.kcal, colK, 'سعرة')}${t.burn ? `<div class="mut xs" style="margin:-4px 0 10px">أكلت <span class="num">${fmt(t.eaten)}</span> − حرقت بالكارديو <span class="num">${fmt(t.burn)}</span> = <span class="num">${fmt(r0(t.k))}</span> سعرة</div>` : ''}${F.bar('البروتين', r0(t.p), tg.p, colP, 'غ')}${F.bar('الكارب', r0(t.c), tg.c, colC, 'غ')}${F.bar('الدهون', r0(t.f), tg.f, colF, 'غ')}</div>
    ${secs.map(i => {
      const list = ents.filter(e => e.meal === i), mt = F.totals({ entries: list }), nm = names[i - 1] || ('وجبة ' + i);
      return `<div class="card"><div class="row spread" style="margin-bottom:6px"><div><b style="font-size:1.1rem">${nm}</b><div class="xs mut"><span class="num">${fmt(mt.k)}</span> سعرة · حوالي <span class="num">${fmt(per)}</span> للوجبة</div></div><div class="row" style="gap:8px"><button class="btn sm" data-ph="${i}">📷</button><button class="btn sm pri" data-add="${i}">+ طعام</button></div></div>
      ${list.length ? list.map(e => `<button class="fcard" style="width:100%;text-align:start" data-e="${esc(e.id)}"><div class="grow"><div><b>${esc(e.n)}</b>${e.src === 'ai' ? '<span class="tag">AI</span>' : ''}</div><div class="xs mut">${esc(e.lbl || '')}</div>${macLine(e)}</div><span class="chev">‹</span></button>`).join('') : '<div class="empty sm">ما أضفت شي لهذي الوجبة</div>'}</div>`;
    }).join('')}
    <div class="card"><div class="row spread" style="margin-bottom:6px"><div><b style="font-size:1.1rem">المكملات</b><div class="xs mut">تنحسب قيمها الغذائية بالمجموع</div></div><button class="btn sm pri" data-supp="1">+ سكوب</button></div>
      ${ents.filter(e => e.meal === 99).length ? ents.filter(e => e.meal === 99).map(e => `<button class="fcard" style="width:100%;text-align:start" data-e="${esc(e.id)}"><div class="grow"><div><b>${esc(e.n)}</b></div><div class="xs mut">${esc(e.lbl)}</div>${macLine(e)}</div><span class="chev">‹</span></button>`).join('') : '<div class="empty sm">ما أخذت مكملات</div>'}</div>`;
  },
  bind(v) {
    v.onchange = e => { const t = e.target; if (t.id === 'dpick' && t.value) { F.ui.date = t.value > F.today() ? F.today() : t.value; t.blur(); F.refresh(); } };
    v.onclick = e => {
      const d = e.target.closest('[data-d]'); if (d && !d.disabled) { F.ui.date = F.addDays(F.ui.date, -parseInt(d.dataset.d, 10)); if (F.ui.date > F.today()) F.ui.date = F.today(); F.refresh(); return; }
      const gg = e.target.closest('[data-go]'); if (gg) { F.ui.date = F.addDays(F.today(), -parseInt(gg.dataset.go, 10)); F.refresh(); return; }
      const a = e.target.closest('[data-add]'); if (a) { F.openFoodPicker(F.ui.date, +a.dataset.add); return; }
      const p = e.target.closest('[data-ph]'); if (p) { F.openPhoto('meal', F.ui.date, +p.dataset.ph); return; }
      if (e.target.closest('[data-a="text"]')) { F.openTextMeal(F.ui.date, F.defaultMeal()); return; }
      if (e.target.closest('[data-a="photo"]')) { F.openPhoto('meal', F.ui.date, F.defaultMeal()); return; }
      if (e.target.closest('[data-supp]')) { F.openSupp(F.ui.date); return; }
      const en = e.target.closest('[data-e]'); if (en) F.openEntry(F.ui.date, en.dataset.e);
    };
  }
};

/* ================= الكارديو ================= */
F.pages.cardio = {
  render() {
    const date = F.today(), doc = F.dayDoc(date), burn = F.burn(doc), w = F.curWeight(), plan = FIT.CARDIO_PLANS.find(p => p.id === F.ui.plan) || FIT.CARDIO_PLANS[0];
    const last7 = []; for (let i = 6; i >= 0; i--) { const d = F.addDays(date, -i); last7.push({ l: F.dayName(d).slice(0, 3), v: F.burn(F.dayDoc(d)), d }); }
    const mx = Math.max(100, ...last7.map(x => x.v));
    const dn = F.dayName(date);
    const planKcal = p => p.parts.reduce((a, x) => a + F.cardioKcal(x.m, x.min, { sp: x.sp, inc: x.inc, lv: x.lv }, w), 0);
    const total = plan.days.reduce((a, d) => a + planKcal(d), 0);
    return `<div class="hdr"><div><div class="hname">الكارديو</div><div class="hello">كل الأجهزة + برنامج متكامل</div></div><button class="ibtn" data-a="scan">📷</button></div>
    <div class="card"><div class="row"><div class="ringw" style="width:96px;flex:none">${F.ring(burn / 400, { color: '#f59e0b' })}<div class="t"><b class="num">${fmt(burn)}</b><span>سعرة</span></div></div><div class="grow"><b>حرق اليوم</b><div class="mut sm">${(doc.cardio || []).length ? (doc.cardio || []).length + ' جلسة' : 'ما سجلت جلسة'} · وزنك <span class="num">${w}</span> كغ</div><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px"><button class="btn pri sm" data-a="add">+ تسجيل جلسة</button><button class="btn sm" data-a="scan">📷 صوّر شاشة الجهاز</button></div></div></div></div>
    ${(doc.cardio || []).length ? `<div class="card"><h3>جلسات اليوم</h3>${doc.cardio.map(x => { const m = F.machine(x.m); return `<div class="lrow"><div class="ic" style="background:rgba(245,158,11,.2)">${m.ic}</div><div class="grow"><div class="tt">${esc(m.n)}${x.src === 'ai' ? '<span class="tag">AI</span>' : ''}</div><div class="ds num">${x.min} د${x.dist ? ' · ' + x.dist + ' كم' : ''}${x.sp ? ' · ' + x.sp + ' كم/س' : ''}${x.inc ? ' · ميلان ' + x.inc + '%' : ''}${x.lv ? ' · مستوى ' + x.lv : ''}</div></div><div style="text-align:left"><b class="num ambc">${fmt(x.kcal)}</b><div class="xs mut">سعرة</div></div><button class="btn sm red" data-del="${esc(x.id)}">✕</button></div>`; }).join('')}</div>` : ''}
    <div class="card"><h3>آخر 7 أيام <small>سعرات الكارديو</small></h3>${F.barsChart(last7.map(x => ({ l: x.l, v: x.v ? Math.max(6, x.v / mx * 100) : 0, t: x.v || '', c: x.d === date ? '#f59e0b' : '#7c3aed' })), 110)}</div>
    <div class="card"><h3>برنامج الكارديو <small>للتنشيف</small></h3>
      <div class="seg">${FIT.CARDIO_PLANS.map(p => `<button class="${p.id === plan.id ? 'on' : ''}" data-plan="${p.id}">${esc(p.n)}<div class="xs" style="opacity:.8">${p.d}</div></button>`).join('')}</div>
      <div class="mut sm" style="margin-bottom:6px">المجموع التقريبي بالأسبوع: <b class="num ambc">${fmt(total)}</b> سعرة (حسب وزنك الحالي)</div>
      ${plan.days.map((d, di) => `<div class="lrow" style="align-items:flex-start;${d.day === dn ? 'background:rgba(124,58,237,.12);margin:0 -10px;padding:14px 10px;border-radius:16px;border:0' : ''}"><div style="width:62px;flex:none"><b>${d.day}</b>${d.day === dn ? '<div class="tag" style="margin:2px 0 0">اليوم</div>' : ''}</div><div class="grow">${d.parts.map(x => { const m = F.machine(x.m); return `<div class="sm">${m.ic} ${esc(m.n)} — <span class="num">${x.min}</span> د${x.sp ? ' · <span class="num">' + x.sp + '</span> كم/س' : ''}${x.inc ? ' · ميلان <span class="num">' + x.inc + '</span>%' : ''}${x.lv ? ' · مستوى <span class="num">' + x.lv + '</span>' : ''}</div>`; }).join('')}<div class="xs mut num">≈ ${fmt(planKcal(d))} سعرة</div></div><button class="btn sm pri" data-log="${di}">سجّل</button></div>`).join('')}
      <div class="xs mut" style="margin-top:10px">باقي الأيام راحة أو مشي خفيف. زد المدة أو المستوى تدريجياً كل أسبوعين.</div></div>`;
  },
  bind(v) {
    v.onclick = e => {
      const date = F.today();
      if (e.target.closest('[data-a="add"]')) return F.openCardioAdd(date);
      if (e.target.closest('[data-a="scan"]')) return F.openPhoto('machine', date);
      const pl = e.target.closest('[data-plan]'); if (pl) { F.ui.plan = pl.dataset.plan; return F.refresh(); }
      const del = e.target.closest('[data-del]'); if (del) { const d = F.dayDoc(date); d.cardio = d.cardio.filter(x => x.id !== del.dataset.del); F.saveDay(date, d); return; }
      const lg = e.target.closest('[data-log]'); if (lg) {
        const plan = FIT.CARDIO_PLANS.find(p => p.id === F.ui.plan), day = plan.days[+lg.dataset.log], w = F.curWeight(), d = F.dayDoc(date); d.cardio = d.cardio || [];
        day.parts.forEach(x => d.cardio.push({ id: F.uid(), m: x.m, min: x.min, sp: x.sp, inc: x.inc, lv: x.lv, kcal: F.cardioKcal(x.m, x.min, { sp: x.sp, inc: x.inc, lv: x.lv }, w), src: 'plan' }));
        F.saveDay(date, d); F.toast('تم تسجيل جلسة ' + day.day);
      }
    };
  }
};

/* ================= التقدم ================= */
F.pages.progress = {
  render() {
    const tab = F.ui.ptab, today = F.today(), tg = F.targets();
    const seg = `<div class="seg">${[['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري'], ['weight', 'الوزن']].map(x => `<button class="${tab === x[0] ? 'on' : ''}" data-t="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    let body = '';
    if (tab === 'day') {
      const d = F.ui.pday, s = F.dayScore(d), doc = F.dayDoc(d), t = F.netTotals(doc), tgd = s ? s.tg : tg;
      body = `<div class="dnav"><button data-pd="1">›</button><div style="text-align:center"><b>${d === today ? 'اليوم' : F.dayName(d)}</b><div class="mut sm">${F.dateLong(d)}</div></div><button data-pd="-1" ${d === today ? 'style="opacity:.3" disabled' : ''}>‹</button></div>
      <div class="card"><div class="row"><div class="ringw" style="width:120px;flex:none">${F.ring((s ? s.score : 0) / 100, { color: F.scoreColor(s ? s.score : null), stroke: 10 })}<div class="t"><b class="num" style="font-size:1.8rem">${s ? s.score : '—'}</b><span>اليوم</span></div></div>
        <div class="grow"><b>${!s ? 'ما كو تسجيل بهذا اليوم' : s.score >= 80 ? 'التزام ممتاز 🔥' : s.score >= 60 ? 'جيد، تقدر تتحسن' : 'ضعيف، بكرة أحسن'}</b><div class="mut sm">السعرات 40% · البروتين 30% · الكارب 15% · الدهون 15%</div></div></div></div>
      <div class="card"><h3>التفاصيل</h3>${[['السعرات', t.k, tgd.kcal, colK, 'سعرة', s && s.kcal], ['البروتين', t.p, tgd.p, colP, 'غ', s && s.p], ['الكارب', t.c, tgd.c, colC, 'غ', s && s.c], ['الدهون', t.f, tgd.f, colF, 'غ', s && s.f]].map(x => `${F.bar(x[0], r0(x[1]), x[2], x[3], x[4])}<div class="xs mut" style="margin-top:-6px">${s ? 'درجة الالتزام: <b class="num" style="color:' + F.scoreColor(x[5]) + '">' + x[5] + '%</b>' : ''}</div>`).join('')}</div>`;
    } else if (tab === 'week' || tab === 'month') {
      const n = tab === 'week' ? 7 : 30, r = F.rangeScore(today, n);
      const first = r.days.filter(x => x.tot), avgK = first.length ? first.reduce((a, x) => a + x.tot.k, 0) / first.length : 0, avgP = first.length ? first.reduce((a, x) => a + x.tot.p, 0) / first.length : 0, avgC = first.length ? first.reduce((a, x) => a + x.tot.c, 0) / first.length : 0, avgF = first.length ? first.reduce((a, x) => a + x.tot.f, 0) / first.length : 0;
      let streak = 0, best = 0; r.days.forEach(x => { if (x.s != null && x.s >= 80) { streak++; best = Math.max(best, streak); } else streak = 0; });
      body = `<div class="card"><div class="row"><div class="ringw" style="width:110px;flex:none">${F.ring(r.avg / 100, { color: F.scoreColor(r.logged ? r.avg : null), stroke: 10 })}<div class="t"><b class="num" style="font-size:1.6rem">${r.logged ? r.avg + '%' : '—'}</b><span>${tab === 'week' ? 'الأسبوع' : 'الشهر'}</span></div></div>
        <div class="grow"><div class="kv"><span class="mut">أيام مسجلة</span><b class="num">${r.logged} / ${r.counted}</b></div><div class="kv"><span class="mut">أيام ≥ 80%</span><b class="num">${r.days.filter(x => x.s != null && x.s >= 80).length}</b></div><div class="kv"><span class="mut">أفضل تتابع</span><b class="num">${best} يوم</b></div></div></div></div>`;
      if (tab === 'week') body += `<div class="card"><h3>درجة الالتزام اليومية</h3>${F.barsChart(r.days.map(x => ({ l: F.dayName(x.d).slice(0, 3), v: x.s })), 130)}<div class="xs mut" style="margin-top:8px">اضغط على يوم لتشوف تفاصيله</div><div class="row" style="gap:6px;margin-top:8px">${r.days.map(x => `<button class="btn sm grow" style="padding:6px 0" data-pday="${x.d}">${F.parseD(x.d).getDate()}</button>`).join('')}</div></div>`;
      else {
        const startDow = F.parseD(r.days[0].d).getDay(); const cells = []; for (let i = 0; i < startDow; i++) cells.push('<div style="background:none"></div>');
        r.days.forEach(x => cells.push(`<div data-pday="${x.d}" style="background:${F.scoreColor(x.s)};color:${x.s == null ? '' : '#06130e'};font-weight:600">${F.parseD(x.d).getDate()}</div>`));
        body += `<div class="card"><h3>خريطة الشهر <small>آخر 30 يوم</small></h3><div class="heat" style="margin-bottom:6px">${DAYSH.map(d => `<span class="xs mut" style="text-align:center">${d}</span>`).join('')}</div><div class="heat">${cells.join('')}</div><div class="row xs mut" style="margin-top:10px;gap:14px"><span><i class="sy" style="background:#34d399"></i> 80+</span><span><i class="sy" style="background:#fbbf24"></i> 60-79</span><span><i class="sy" style="background:#fb7185"></i> أقل</span></div></div>`;
      }
      body += `<div class="card"><h3>متوسط التغذية <small>الأيام المسجلة</small></h3>${first.length ? `${F.bar('السعرات', r0(avgK), tg.kcal, colK, 'سعرة')}${F.bar('البروتين', r0(avgP), tg.p, colP, 'غ')}${F.bar('الكارب', r0(avgC), tg.c, colC, 'غ')}${F.bar('الدهون', r0(avgF), tg.f, colF, 'غ')}` : '<div class="empty sm">سجّل أكلك حتى تظهر الإحصائيات</div>'}</div>
        <div class="card"><h3>السعرات مقابل الهدف</h3>${F.lineChart(first.map((x, i) => ({ x: i, y: r0(x.tot.k), t: fmt(x.tot.k) })), { color: '#38bdf8', target: tg.kcal, targetLabel: 'الهدف ' + fmt(tg.kcal) })}</div>`;
    } else {
      const wl = F.weights(), pr = F.profile() || {}, plan = F.get('plan', null);
      const w0 = wl[0], w1 = wl[wl.length - 1]; let rate = null;
      if (wl.length >= 2) { const a = F.avgW(F.addDays(w1.d, -6), w1.d), b = F.avgW(F.addDays(w1.d, -13), F.addDays(w1.d, -7)); if (a && b) rate = r1(a.w - b.w); }
      body = `<div class="card"><h3>منحنى الوزن</h3>${F.lineChart(wl.map(x => ({ x: F.diffDays(wl[0].d, x.d), y: x.w })), { target: pr.tw || null, targetLabel: pr.tw ? 'الهدف ' + pr.tw : '' })}
        <div class="grid3" style="margin-top:12px;text-align:center"><div><div class="mut xs">البداية</div><b class="num">${w0 ? w0.w : '—'}</b></div><div><div class="mut xs">الحالي</div><b class="num">${w1 ? w1.w : '—'}</b></div><div><div class="mut xs">التغير</div><b class="num ${w0 && w1 && w1.w < w0.w ? 'okc' : ''}">${w0 && w1 ? (w1.w - w0.w > 0 ? '+' : '') + r1(w1.w - w0.w) : '—'}</b></div></div>
        ${rate != null ? `<div class="kv" style="margin-top:8px"><span class="mut">تغير آخر أسبوع</span><b class="num">${rate > 0 ? '+' : ''}${rate} كغ</b></div>` : ''}
        <button class="btn pri blk" style="margin-top:12px" data-a="weight">⚖️ تسجيل وزن اليوم</button></div>
        ${pr.goal === 'cut' && plan ? `<div class="card"><h3>مراجعات التنشيف <small>كل أسبوعين</small></h3><div class="kv"><span class="mut">بدأ</span><b>${F.dateShort(plan.start)}</b></div><div class="kv"><span class="mut">العجز الحالي</span><b class="num">${Math.round(plan.deficit * 100)}%</b></div>${(plan.hist || []).slice().reverse().map(h => `<div class="alert"><div class="ai">${h.to > h.from ? '⬆️' : h.to < h.from ? '⬇️' : '✅'}</div><div><b>${F.dateShort(h.d)}: العجز ${Math.round(h.from * 100)}% ← ${Math.round(h.to * 100)}%</b><span>${esc(h.why)}</span></div></div>`).join('') || '<div class="empty sm">أول مراجعة بعد 14 يوم من البداية</div>'}</div>` : ''}`;
    }
    return `<div class="hdr"><div><div class="hname">التقدم</div><div class="hello">التزامك وتطور وزنك</div></div></div>${seg}${body}`;
  },
  bind(v) {
    v.onclick = e => {
      const t = e.target.closest('[data-t]'); if (t) { F.ui.ptab = t.dataset.t; return F.refresh(); }
      const pd = e.target.closest('[data-pd]'); if (pd && !pd.disabled) { F.ui.pday = F.addDays(F.ui.pday, -parseInt(pd.dataset.pd, 10)); if (F.ui.pday > F.today()) F.ui.pday = F.today(); return F.refresh(); }
      const pday = e.target.closest('[data-pday]'); if (pday) { F.ui.pday = pday.dataset.pday; F.ui.ptab = 'day'; return F.refresh(); }
      if (e.target.closest('[data-a="weight"]')) F.openWeight();
    };
  }
};
const DAYSH = ['أحد', 'اثن', 'ثلا', 'أربع', 'خمي', 'جمع', 'سبت'];

/* ================= الإعدادات + الترحيب ================= */
function profileForm(pr) {
  return `<div class="card"><div class="field"><label>الاسم</label><input class="inp" id="pName" value="${esc(pr.name || '')}" placeholder="مهدي"></div>
    <div class="field"><label>الجنس</label><div class="seg" style="margin:0"><button data-sex="m" class="${pr.sex !== 'f' ? 'on' : ''}">ذكر</button><button data-sex="f" class="${pr.sex === 'f' ? 'on' : ''}">أنثى</button></div></div>
    <div class="grid3"><div class="field"><label>العمر</label><input class="inp n" id="pAge" inputmode="numeric" value="${pr.age || ''}"></div><div class="field"><label>الطول (سم)</label><input class="inp n" id="pH" inputmode="numeric" value="${pr.h || ''}"></div><div class="field"><label>الوزن (كغ)</label><input class="inp n" id="pW" inputmode="decimal" value="${pr.w || ''}"></div></div>
    <div class="field"><label>مستوى نشاطك اليومي (بدون الكارديو المسجل)</label><select class="inp" id="pAct">${F.ACT.map(a => `<option value="${a.v}" ${Math.abs((pr.act || 1.55) - a.v) < .01 ? 'selected' : ''}>${esc(a.n)} (${a.v})</option>`).join('')}</select></div>
    <div class="field"><label>هدفك</label><select class="inp" id="pGoal">${Object.entries(F.GOALS).map(([k, v]) => `<option value="${k}" ${(pr.goal || 'cut') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="grid2"><div class="field"><label>الوزن المستهدف (كغ)</label><input class="inp n" id="pTw" inputmode="decimal" value="${pr.tw || ''}"></div><div class="field"><label>عدد الوجبات باليوم</label><select class="inp" id="pMeals">${[3, 4, 5, 6].map(n => `<option ${((pr.meals || 4) === n) ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
    <div class="grid2"><div class="field"><label>بروتين (غ لكل كغ)</label><input class="inp n" id="pPk" inputmode="decimal" value="${pr.pPerKg || ''}" placeholder="تلقائي 2.2"></div><div class="field"><label>دهون (غ لكل كغ)</label><input class="inp n" id="pFk" inputmode="decimal" value="${pr.fPerKg || ''}" placeholder="تلقائي 0.8"></div></div></div>`;
}
function readForm(base) {
  const g = id => $('#' + id).value;
  const sexBtn = $('[data-sex].on');
  return Object.assign({}, base, { name: g('pName').trim(), sex: sexBtn ? sexBtn.dataset.sex : 'm', age: F.clamp(F.num(g('pAge'), 25), 12, 90), h: F.clamp(F.num(g('pH'), 175), 120, 230), w: F.clamp(F.num(g('pW'), 75), 30, 250), act: parseFloat(g('pAct')), goal: g('pGoal'), tw: F.num(g('pTw'), 0) || null, meals: parseInt(g('pMeals'), 10), pPerKg: F.num(g('pPk'), 0) || null, fPerKg: F.num(g('pFk'), 0) || null });
}
function calcBox(pr) {
  const plan = F.get('plan', null) || { deficit: 0.15 }; const c = F.calc(pr, plan, pr.w);
  return `<h3>احتياجك اليومي</h3><div class="kv"><span class="mut">الأيض الأساسي (BMR)</span><b><span class="num">${fmt(c.bmr)}</span> سعرة</b></div><div class="kv"><span class="mut">إجمالي الحرق (TDEE)</span><b><span class="num">${fmt(c.tdee)}</span> سعرة</b></div>
  <div class="kv"><span class="mut">${pr.goal === 'cut' ? 'هدفك للتنشيف (عجز ' + Math.round(c.deficit * 100) + '%)' : pr.goal === 'bulk' ? 'هدف البناء' : 'هدف التثبيت'}</span><b style="color:var(--amb2);font-size:1.2rem"><span class="num">${fmt(c.kcal)}</span> سعرة</b></div>
  <div class="grid3" style="margin-top:12px;text-align:center"><div class="pill" style="display:block"><div class="xs mut">بروتين</div><b class="cP"><span class="num">${c.p}</span> غ</b></div><div class="pill" style="display:block"><div class="xs mut">كارب</div><b class="cC"><span class="num">${c.c}</span> غ</b></div><div class="pill" style="display:block"><div class="xs mut">دهون</div><b class="cF"><span class="num">${c.f}</span> غ</b></div></div>`;
}
function bindForm(v, save, base) {
  let cur = Object.assign({}, base);
  const upd = () => { cur = readForm(cur); $('#calcBox').innerHTML = calcBox(cur); save && save(cur); };
  v.addEventListener('change', e => { if (e.target.closest('#pForm')) upd(); });
  v.addEventListener('input', e => { if (e.target.closest('#pForm') && e.target.tagName === 'INPUT') { cur = readForm(cur); $('#calcBox').innerHTML = calcBox(cur); } });
  v.addEventListener('click', e => { const b = e.target.closest('[data-sex]'); if (!b) return; $$('[data-sex]').forEach(x => x.classList.remove('on')); b.classList.add('on'); upd(); });
  return () => readForm(cur);
}
F.pages.welcome = {
  noTabs: true,
  render() { const pr = F.profile() || { sex: 'm', age: 25, h: 175, w: 75, act: 1.55, goal: 'cut', meals: 4 }; return `<div class="hdr"><div><div class="hname">أهلاً فيك 👋</div><div class="hello">عبّي معلوماتك حتى أحسب احتياجك</div></div></div><div id="pForm">${profileForm(pr)}</div><div class="card" id="calcBox">${calcBox(pr)}</div><button class="btn amb blk" id="wGo" style="font-size:1.1rem;padding:16px">ابدأ رحلتك 🚀</button>`; },
  bind(v) {
    const get = bindForm(v, null, F.profile() || { sex: 'm', age: 25, h: 175, w: 75, act: 1.55, goal: 'cut', meals: 4 });
    $('#wGo').onclick = () => {
      const pr = get(); if (!pr.age || !pr.h || !pr.w) return F.toast('عبّي العمر والطول والوزن');
      F.set('profile', pr); F.addWeight(F.today(), pr.w); if (pr.goal === 'cut') F.startCut(0.15); F.toast('تم! هذا هدفك اليومي'); F.go('home');
    };
  }
};
F.pages.settings = {
  noTabs: false,
  render() {
    const pr = F.profile() || {}, sups = F.supps(), cf = (F.get('foods', { list: [] }).list || []);
    return `<div class="hdr"><div><div class="hname">الإعدادات</div><div class="hello">معلوماتك وبياناتك</div></div><button class="btn sm" data-go="home">→ رجوع</button></div>
    <div id="pForm">${profileForm(pr)}</div><div class="card" id="calcBox">${calcBox(pr)}</div>
    <div class="card"><h3>المكملات <small>القيم لسكوب واحد</small></h3>${sups.map(s => `<button class="lrow" style="width:100%;text-align:start" data-es="${esc(s.id)}"><div class="ic">${s.ic || '💊'}</div><div class="grow"><div class="tt">${esc(s.n)}</div><div class="ds num">${s.g} غ · ${s.k} سعرة · P${s.p} C${s.c} F${s.f}</div></div><span class="chev">‹</span></button>`).join('')}<button class="btn blk sm" style="margin-top:10px" data-es="new">+ إضافة مكمل جديد</button></div>
    <div class="card"><h3>أطعمتي الخاصة</h3>${cf.length ? cf.map(x => `<div class="lrow"><div class="grow"><div class="tt">${esc(x.n)}</div><div class="ds num">لكل 100 غ: ${x.k} سعرة · P${x.p} C${x.c} F${x.f}</div></div><button class="btn sm red" data-cf="${esc(x.n)}">حذف</button></div>`).join('') : '<div class="empty sm">ما أضفت أطعمة خاصة</div>'}<button class="btn blk sm" style="margin-top:10px" data-a="newfood">+ طعام جديد</button></div>
    <div class="card"><h3>البيانات</h3><div class="kv"><span class="mut">حالة الحفظ</span><b id="syTxt">${{ ok: 'محفوظ بالسحابة ✓', saving: 'جاري الحفظ…', offline: 'غير متصل (محفوظ بالجهاز)', auth: 'يحتاج تسجيل دخول', idle: 'جاري التحقق' }[F.sync.state] || ''}</b></div>
      <div class="kv"><span class="mut">تحليل الصور بالذكاء الاصطناعي</span><b id="aiTxt">…</b></div>
      <div class="grid2" style="margin-top:12px"><button class="btn sm" data-a="export">⬇️ نسخة احتياطية</button><button class="btn sm" data-a="import">⬆️ استعادة</button></div>
      <button class="btn red blk sm" style="margin-top:10px" data-a="logout">تسجيل الخروج</button>
      <div class="xs mut" style="margin-top:12px">📱 للآيفون: افتح الرابط بـ Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية».</div></div>`;
  },
  bind(v) {
    bindForm(v, pr => {
      F.set('profile', pr); if (Math.abs(F.curWeight() - pr.w) > 0.04) F.addWeight(F.today(), pr.w);
      if (pr.goal === 'cut' && !F.get('plan', null)) F.startCut(0.15);
    }, F.profile() || {});
    F.api('/api/status').then(s => { const e = $('#aiTxt'); if (e) e.innerHTML = s.ai ? '<span class="okc">مفعّل ✓</span>' : '<span class="badc">غير مفعّل (ناقص GEMINI_API_KEY)</span>'; }).catch(() => { const e = $('#aiTxt'); if (e) e.textContent = 'غير معروف'; });
    v.addEventListener('click', async e => {
      const g = e.target.closest('[data-go]'); if (g) return F.go(g.dataset.go);
      const es = e.target.closest('[data-es]'); if (es) return F.openSuppEdit(es.dataset.es);
      const cf = e.target.closest('[data-cf]'); if (cf) { const l = (F.get('foods', { list: [] }).list || []).filter(x => x.n !== cf.dataset.cf); F.set('foods', { list: l }); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'newfood') F.openCustomFood();
      if (a.dataset.a === 'logout') { if (await F.confirm('تسجيل الخروج من هذا الجهاز؟', 'خروج', true)) { await F.logout(); location.reload(); } }
      if (a.dataset.a === 'export') { const b = new Blob([JSON.stringify(F.allDocs())], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'mahdi-fit-backup-' + F.today() + '.json'; document.body.append(l); l.click(); setTimeout(() => l.remove(), 2000); }
      if (a.dataset.a === 'import') { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json'; inp.onchange = async () => { try { const j = JSON.parse(await inp.files[0].text()); let n = 0; for (const id of Object.keys(j)) { const d = j[id]; if (d && typeof d === 'object') { const cur = F.get(id, null); if (!cur || (d.u || 0) > (cur.u || 0)) { F.allDocs()[id] = d; F.set(id, d); n++; } } } F.toast('تم استرجاع ' + n + ' ملف'); } catch (x) { F.toast('ملف غير صالح'); } }; inp.click(); }
    });
  }
};
})();
