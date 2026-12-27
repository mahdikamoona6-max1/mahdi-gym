/* الشاشات التفاعلية: اختيار الطعام، الكمية، الصور، المكملات، الكارديو، الوزن */
(function () {
'use strict';
const F = window.FIT, $ = F.$, $$ = F.$$, esc = F.esc, fmt = F.fmt, r0 = F.r0, r1 = F.r1;
const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ـ/g, '').trim();
const mealList = () => { const n = (F.profile() || {}).meals || 4; return F.mealNames(n); };
const mealChips = sel => `<div class="chips" id="mChips">${mealList().map((nm, i) => `<button class="pill ${sel === i + 1 ? 'on' : ''}" data-m="${i + 1}">${nm}</button>`).join('')}</div>`;
const macBlock = m => `<div class="grid2" style="grid-template-columns:repeat(4,1fr);gap:8px;text-align:center"><div class="pill" style="display:block;padding:10px 4px"><div class="xs mut">سعرات</div><b class="num cK" data-mk>${fmt(m.k)}</b></div><div class="pill" style="display:block;padding:10px 4px"><div class="xs mut">بروتين</div><b class="num cP" data-mp>${r1(m.p)}</b></div><div class="pill" style="display:block;padding:10px 4px"><div class="xs mut">كارب</div><b class="num cC" data-mc>${r1(m.c)}</b></div><div class="pill" style="display:block;padding:10px 4px"><div class="xs mut">دهون</div><b class="num cF" data-mf>${r1(m.f)}</b></div></div>`;
const setMac = (root, m) => { $('[data-mk]', root).textContent = fmt(m.k); $('[data-mp]', root).textContent = r1(m.p); $('[data-mc]', root).textContent = r1(m.c); $('[data-mf]', root).textContent = r1(m.f); };
const pickChip = (root, cb) => root.addEventListener('click', e => { const b = e.target.closest('#mChips [data-m]'); if (!b) return; $$('#mChips .pill', root).forEach(x => x.classList.remove('on')); b.classList.add('on'); cb && cb(+b.dataset.m); });
const selMeal = root => { const b = $('#mChips .on', root); return b ? +b.dataset.m : 1; };

/* ---------- اختيار الطعام ---------- */
F.openFoodPicker = (date, meal) => {
  const cats = [...new Set(F.FOODS.map(f => f.cat))];
  let q = '', cat = 'all';
  const recents = () => { const cnt = {}; for (let i = 0; i < 21; i++) { const d = F.get('day-' + F.addDays(F.today(), -i), null); if (d) (d.entries || []).forEach(e => { if (e.fid) cnt[e.fid] = (cnt[e.fid] || 0) + 1; }); } return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(n => F.food(n)).filter(Boolean); };
  const sh = F.sheet(`<h2>إضافة طعام <span class="tag">${mealList()[meal - 1] || 'وجبة'}</span></h2>
    <input class="inp" id="fq" placeholder="🔍 ابحث: بيض، دجاج، رز، دولمة…" autocomplete="off"><div class="chips" style="margin:12px 0" id="fcats"></div><div id="flist"></div>
    <div class="grid2" style="margin-top:14px"><button class="btn sm" id="fNew">+ طعام جديد</button><button class="btn sm" id="fPh">📷 تصوير الوجبة</button></div>`);
  const catBtns = () => { $('#fcats', sh).innerHTML = [['all', 'الكل'], ['rec', '⭐ الأخيرة'], ['mine', 'أطعمتي']].concat(cats.map(c => [c, c])).map(c => `<button class="pill ${cat === c[0] ? 'on' : ''}" data-c="${esc(c[0])}">${esc(c[1])}</button>`).join(''); };
  const draw = () => {
    let list = F.foods();
    if (cat === 'rec') list = recents(); else if (cat === 'mine') list = list.filter(f => f.custom); else if (cat !== 'all') list = list.filter(f => f.cat === cat);
    if (q) { const nq = norm(q).split(/\s+/); list = list.filter(f => { const n = norm(f.n); return nq.every(t => n.includes(t)); }); }
    const more = list.length > 60; list = list.slice(0, 60);
    $('#flist', sh).innerHTML = list.length ? list.map(f => `<button class="fcard" style="width:100%;text-align:start" data-f="${esc(f.n)}"><div class="grow"><b>${esc(f.n)}</b>${f.custom ? '<span class="tag">أنت</span>' : ''}<div class="mac"><span class="num"><b class="cK">${f.k}</b> سعرة/100غ</span><span>P <b class="num cP">${f.p}</b></span><span>C <b class="num cC">${f.c}</b></span><span>F <b class="num cF">${f.f}</b></span></div></div><span class="chev">+</span></button>`).join('') + (more ? '<div class="empty sm">اكتب أكثر لتضييق النتائج…</div>' : '') : '<div class="empty">ما لقيت. جرّب كلمة ثانية أو أضف طعام جديد</div>';
  };
  catBtns(); draw();
  $('#fq', sh).oninput = e => { q = e.target.value; draw(); };
  sh.onclick = e => {
    const c = e.target.closest('[data-c]'); if (c) { cat = c.dataset.c; catBtns(); draw(); return; }
    const f = e.target.closest('[data-f]'); if (f) { F.openQty(F.food(f.dataset.f), date, meal); return; }
    if (e.target.closest('#fNew')) F.openCustomFood(() => F.openFoodPicker(date, meal));
    if (e.target.closest('#fPh')) { F.closeSheet(true); F.openPhoto('meal', date, meal); }
  };
};

/* ---------- الكمية ---------- */
F.openQty = (food, date, meal) => {
  const units = [{ n: 'غرام', g: 1 }].concat(food.u || []);
  let ui = food.u && food.u.length ? 1 : 0, qty = ui ? 1 : 100;
  const sh = F.sheet(`<h2>${esc(food.n)}</h2><div class="mut sm" style="margin-top:-8px;margin-bottom:12px">لكل 100 غ: <span class="num">${food.k}</span> سعرة · P${food.p} · C${food.c} · F${food.f}</div>
    <div class="field"><label>الوحدة</label><select class="inp" id="qU">${units.map((u, i) => `<option value="${i}" ${i === ui ? 'selected' : ''}>${esc(u.n)}${u.g !== 1 ? ' (' + u.g + ' غ)' : ''}</option>`).join('')}</select></div>
    <div class="stepper" style="margin:14px 0"><button id="qM">−</button><input id="qV" inputmode="decimal" value="${qty}"><button id="qP">+</button></div>
    <div class="mut sm" style="text-align:center;margin-bottom:12px" id="qG"></div><div id="qMac"></div>
    <div class="field" style="margin-top:14px"><label>الوجبة</label>${mealChips(meal)}</div><button class="btn amb blk" id="qAdd" style="margin-top:6px">أضف للوجبة</button>`);
  const grams = () => F.num($('#qV', sh), 0) || 0;
  const g = () => { const u = units[+$('#qU', sh).value]; return F.num($('#qV', sh).value, 0) * u.g; };
  sh.back = () => F.openFoodPicker(date, meal);
  const upd = () => { const gg = g(), m = gg / 100; const mm = { k: food.k * m, p: food.p * m, c: food.c * m, f: food.f * m }; $('#qG', sh).textContent = '= ' + r0(gg) + ' غرام'; $('#qMac', sh).innerHTML = macBlock(mm); };
  const step = () => units[+$('#qU', sh).value].g === 1 ? 10 : 0.5;
  upd(); pickChip(sh);
  $('#qU', sh).onchange = () => { const u = units[+$('#qU', sh).value]; $('#qV', sh).value = u.g === 1 ? 100 : 1; upd(); };
  $('#qV', sh).oninput = upd;
  $('#qM', sh).onclick = () => { $('#qV', sh).value = Math.max(0, F.num($('#qV', sh).value) - step()); upd(); };
  $('#qP', sh).onclick = () => { $('#qV', sh).value = F.num($('#qV', sh).value) + step(); upd(); };
  $('#qAdd', sh).onclick = () => {
    const gg = g(); if (gg <= 0) return F.toast('اكتب كمية');
    const u = units[+$('#qU', sh).value], q = F.num($('#qV', sh).value);
    F.addEntry(date, F.entryFromFood(food, gg, selMeal(sh), u.g === 1 ? r0(q) + ' غ' : q + ' ' + u.n + ' (' + r0(gg) + ' غ)'));
    F.closeSheet(); F.toast('تمت الإضافة ✓');
  };
};

/* ---------- تعديل عنصر مسجل ---------- */
F.openEntry = (date, id) => {
  const doc = F.dayDoc(date), e = (doc.entries || []).find(x => x.id === id); if (!e) return;
  const isSupp = e.src === 'supp', s = isSupp ? F.supps().find(x => x.id === e.sid) : null;
  const sh = F.sheet(`<h2>${esc(e.n)}</h2><div class="mut sm" style="margin-top:-8px">${esc(e.lbl || '')}</div>
    <div class="stepper" style="margin:16px 0"><button id="eM">−</button><input id="eV" inputmode="decimal" value="${isSupp ? e.q || 1 : r0(e.g)}"><button id="eP">+</button></div><div class="mut sm" style="text-align:center">${isSupp ? 'عدد السكوبات' : 'الوزن بالغرام'}</div>
    <div id="eMac" style="margin:12px 0"></div>${isSupp ? '' : `<div class="field"><label>الوجبة</label>${mealChips(e.meal)}</div>`}
    <div class="grid2"><button class="btn amb" id="eOk">حفظ</button><button class="btn red" id="eDel">حذف</button></div>`);
  const base = isSupp ? 1 : (e.g || 100);
  const cur = () => { const v = F.num($('#eV', sh).value, 0); if (isSupp) { const q = v; return { q, k: s.k * q, p: s.p * q, c: s.c * q, f: s.f * q }; } const r = v / (e.g || 100); return { g: v, k: e.k * r, p: e.p * r, c: e.c * r, f: e.f * r }; };
  const upd = () => { $('#eMac', sh).innerHTML = macBlock(cur()); };
  upd(); if (!isSupp) pickChip(sh);
  $('#eV', sh).oninput = upd; const st = isSupp ? 1 : 10;
  $('#eM', sh).onclick = () => { $('#eV', sh).value = Math.max(0, F.num($('#eV', sh).value) - st); upd(); };
  $('#eP', sh).onclick = () => { $('#eV', sh).value = F.num($('#eV', sh).value) + st; upd(); };
  $('#eDel', sh).onclick = () => { F.delEntry(date, id); F.closeSheet(); F.toast('تم الحذف'); };
  $('#eOk', sh).onclick = () => {
    const c = cur(); if ((isSupp ? c.q : c.g) <= 0) { F.delEntry(date, id); F.closeSheet(); return; }
    const d = F.dayDoc(date), x = d.entries.find(z => z.id === id);
    if (isSupp) Object.assign(x, { q: c.q, g: s.g * c.q, lbl: c.q + ' ' + s.unit, k: c.k, p: c.p, c: c.c, f: c.f });
    else Object.assign(x, { g: r1(c.g), lbl: r0(c.g) + ' غ', k: r1(c.k), p: r1(c.p), c: r1(c.c), f: r1(c.f), meal: selMeal(sh) });
    F.saveDay(date, d); F.closeSheet(); F.toast('تم الحفظ ✓');
  };
};

/* ---------- طعام خاص ---------- */
F.openCustomFood = cb => {
  const sh = F.sheet(`<h2>طعام جديد</h2><div class="field"><label>الاسم</label><input class="inp" id="cfN" placeholder="مثلاً: كبة أمي"></div>
    <div class="mut sm" style="margin-bottom:8px">القيم لكل 100 غرام (من ملصق المنتج)</div><div class="grid2"><div class="field"><label>سعرات</label><input class="inp n" id="cfK" inputmode="decimal"></div><div class="field"><label>بروتين (غ)</label><input class="inp n" id="cfP" inputmode="decimal"></div><div class="field"><label>كارب (غ)</label><input class="inp n" id="cfC" inputmode="decimal"></div><div class="field"><label>دهون (غ)</label><input class="inp n" id="cfF" inputmode="decimal"></div></div>
    <div class="grid2"><div class="field"><label>اسم وحدة (اختياري)</label><input class="inp" id="cfU" placeholder="قطعة"></div><div class="field"><label>وزنها بالغرام</label><input class="inp n" id="cfG" inputmode="decimal"></div></div><button class="btn amb blk" id="cfS">حفظ</button>`);
  $('#cfS', sh).onclick = () => {
    const n = $('#cfN', sh).value.trim(); if (!n) return F.toast('اكتب الاسم'); if (F.food(n)) return F.toast('الاسم موجود');
    const k = F.num($('#cfK', sh).value), p = F.num($('#cfP', sh).value), c = F.num($('#cfC', sh).value), f = F.num($('#cfF', sh).value);
    const un = $('#cfU', sh).value.trim(), ug = F.num($('#cfG', sh).value);
    const kk = k || Math.round(4 * p + 4 * c + 9 * f);
    const l = (F.get('foods', { list: [] }).list || []).concat([{ n, cat: 'أطعمتي', k: kk, p, c, f, u: un && ug ? [{ n: un, g: ug }] : [] }]);
    F.set('foods', { list: l }); F.closeSheet(); F.toast('تم حفظ الطعام'); cb && cb();
  };
};

/* ---------- المكملات ---------- */
F.openSupp = date => {
  const draw = () => {
    const doc = F.dayDoc(date);
    return `<h2>المكملات <span class="tag">${F.dateShort(date)}</span></h2>${F.supps().map(s => { const e = (doc.entries || []).find(x => x.src === 'supp' && x.sid === s.id), q = e ? e.q : 0; return `<div class="lrow"><div class="ic">${s.ic || '💊'}</div><div class="grow"><div class="tt">${esc(s.n)}</div><div class="ds num">سكوب: ${s.g} غ · ${s.k} سعرة · P${s.p} C${s.c} F${s.f}</div></div><div class="stepper" style="gap:6px"><button style="width:40px;height:40px" data-sm="${esc(s.id)}">−</button><b class="num" style="min-width:22px;text-align:center">${q}</b><button style="width:40px;height:40px" data-sp="${esc(s.id)}">+</button></div></div>`; }).join('')}<button class="btn blk sm" style="margin-top:12px" id="sNew">+ مكمل جديد / تعديل القيم</button>`;
  };
  const sh = F.sheet(draw());
  sh.onclick = e => {
    const m = e.target.closest('[data-sm]'), p = e.target.closest('[data-sp]');
    if (m || p) { const s = F.supps().find(x => x.id === (m || p).dataset[m ? 'sm' : 'sp']); F.addSuppEntry(date, s, m ? -1 : 1); sh.innerHTML = '<div class="grab"></div>' + draw(); return; }
    if (e.target.closest('#sNew')) { F.closeSheet(true); F.go('settings'); }
  };
};
F.openSuppEdit = id => {
  const list = F.supps().slice(), isNew = id === 'new', s = isNew ? { id: 's_' + F.uid(), n: '', unit: 'سكوب', g: 30, k: 0, p: 0, c: 0, f: 0, ic: '💊' } : Object.assign({}, list.find(x => x.id === id));
  const sh = F.sheet(`<h2>${isNew ? 'مكمل جديد' : 'تعديل ' + esc(s.n)}</h2><div class="grid2"><div class="field"><label>الاسم</label><input class="inp" id="sN" value="${esc(s.n)}"></div><div class="field"><label>رمز</label><input class="inp" id="sI" value="${esc(s.ic || '💊')}"></div></div>
    <div class="mut sm" style="margin-bottom:8px">القيم لسكوب واحد (من العلبة)</div><div class="grid3"><div class="field"><label>الوزن (غ)</label><input class="inp n" id="sG" inputmode="decimal" value="${s.g}"></div><div class="field"><label>سعرات</label><input class="inp n" id="sK" inputmode="decimal" value="${s.k}"></div><div class="field"><label>بروتين</label><input class="inp n" id="sP" inputmode="decimal" value="${s.p}"></div><div class="field"><label>كارب</label><input class="inp n" id="sC" inputmode="decimal" value="${s.c}"></div><div class="field"><label>دهون</label><input class="inp n" id="sF" inputmode="decimal" value="${s.f}"></div></div>
    <div class="grid2"><button class="btn amb" id="sS">حفظ</button>${isNew ? '<button class="btn" id="sX">إلغاء</button>' : '<button class="btn red" id="sD">حذف</button>'}</div>`);
  $('#sS', sh).onclick = () => {
    const n = $('#sN', sh).value.trim(); if (!n) return F.toast('اكتب الاسم');
    const o = Object.assign(s, { n, ic: $('#sI', sh).value.trim() || '💊', g: F.num($('#sG', sh).value), k: F.num($('#sK', sh).value), p: F.num($('#sP', sh).value), c: F.num($('#sC', sh).value), f: F.num($('#sF', sh).value) });
    const i = list.findIndex(x => x.id === o.id); if (i >= 0) list[i] = o; else list.push(o);
    F.set('supps', { list }); F.closeSheet(); F.toast('تم الحفظ');
  };
  const d = $('#sD', sh); if (d) d.onclick = () => { F.set('supps', { list: list.filter(x => x.id !== s.id) }); F.closeSheet(); };
  const x = $('#sX', sh); if (x) x.onclick = () => F.closeSheet();
};

/* ---------- الوزن ---------- */
F.openWeight = () => {
  const last = F.weights().slice(-1)[0], w = last ? last.w : (F.profile() || {}).w || 75;
  const sh = F.sheet(`<h2>تسجيل الوزن</h2><div class="stepper" style="margin:10px 0"><button id="wM">−</button><input id="wV" inputmode="decimal" value="${w}"><button id="wP">+</button></div><div class="mut sm" style="text-align:center;margin-bottom:12px">كغ — الأفضل صباحاً قبل الأكل</div><div class="field"><label>التاريخ</label><input class="inp n" type="date" id="wD" value="${F.today()}" max="${F.today()}"></div><button class="btn amb blk" id="wS">حفظ</button>`);
  $('#wM', sh).onclick = () => { $('#wV', sh).value = r1(F.num($('#wV', sh).value) - 0.1); }; $('#wP', sh).onclick = () => { $('#wV', sh).value = r1(F.num($('#wV', sh).value) + 0.1); };
  $('#wS', sh).onclick = () => { const v = F.num($('#wV', sh).value); if (v < 30 || v > 300) return F.toast('وزن غير منطقي'); F.addWeight($('#wD', sh).value || F.today(), v); F.runCheckpoints(); F.closeSheet(); F.toast('تم تسجيل الوزن ⚖️'); };
};

/* ---------- الكارديو ---------- */
F.openCardioAdd = (date, pre) => {
  const grid = () => `<h2>اختار الجهاز</h2><div class="grid2">${F.MACHINES.map(m => `<button class="btn" style="flex-direction:column;padding:16px 8px;gap:4px" data-mm="${m.id}"><span style="font-size:28px">${m.ic}</span><span class="sm">${esc(m.n)}</span></button>`).join('')}</div>`;
  const sh = F.sheet(grid());
  const form = (mid, pv) => {
    pv = pv || {}; const m = F.machine(mid), w = F.curWeight();
    sh.innerHTML = `<div class="grab"></div><h2>${m.ic} ${esc(m.n)}</h2>${m.hint ? `<div class="mut sm" style="margin-top:-8px;margin-bottom:10px">${m.hint}</div>` : ''}
      <div class="field"><label>المدة (دقيقة)</label><input class="inp n" id="cMin" inputmode="decimal" value="${pv.min || 20}"></div>
      ${m.mode === 'speed' ? `<div class="grid2"><div class="field"><label>السرعة (كم/ساعة)</label><input class="inp n" id="cSp" inputmode="decimal" value="${pv.sp || 5}"></div>${m.noIncline ? '' : `<div class="field"><label>الميلان %</label><input class="inp n" id="cInc" inputmode="decimal" value="${pv.inc || 0}"></div>`}</div>` : ''}
      ${m.mode === 'level' ? `<div class="field"><label>المستوى / المقاومة: <b class="num" id="cLvT">${pv.lv || 5}</b></label><input type="range" id="cLv" min="1" max="10" value="${pv.lv || 5}" style="width:100%;accent-color:#a78bfa"></div>` : ''}
      ${m.mode === 'manual' ? `<div class="field"><label>السعرات المحروقة</label><input class="inp n" id="cKc" inputmode="decimal" value="${pv.kcal || ''}"></div>` : ''}
      <div class="field"><label>المسافة (كم) اختياري</label><input class="inp n" id="cDist" inputmode="decimal" value="${pv.dist || ''}"></div>
      <div class="card" style="text-align:center;margin:8px 0 14px"><div class="mut sm">السعرات المحروقة (صافي) لوزن ${w} كغ</div><div class="big num ambc" id="cOut">0</div></div>
      <div class="grid2"><button class="btn amb" id="cSave">تسجيل</button><button class="btn" id="cBack">رجوع</button></div>`;
    const read = () => ({ min: F.num($('#cMin', sh).value), sp: $('#cSp', sh) ? F.num($('#cSp', sh).value) : null, inc: $('#cInc', sh) ? F.num($('#cInc', sh).value) : null, lv: $('#cLv', sh) ? F.num($('#cLv', sh).value) : null, kcal: $('#cKc', sh) ? F.num($('#cKc', sh).value) : null, dist: F.num($('#cDist', sh).value) || null });
    const upd = () => { const o = read(); if ($('#cLvT', sh)) $('#cLvT', sh).textContent = o.lv; $('#cOut', sh).textContent = fmt(F.cardioKcal(mid, o.min, o, w)); };
    sh.oninput = upd; upd();
    $('#cBack', sh).onclick = () => { sh.innerHTML = '<div class="grab"></div>' + grid(); };
    $('#cSave', sh).onclick = () => {
      const o = read(); if (o.min <= 0) return F.toast('اكتب المدة'); const k = F.cardioKcal(mid, o.min, o, w); if (k <= 0 && m.mode === 'manual') return F.toast('اكتب السعرات');
      const d = F.dayDoc(date); d.cardio = (d.cardio || []).concat([{ id: F.uid(), m: mid, min: o.min, sp: o.sp, inc: o.inc, lv: o.lv, dist: o.dist, kcal: k, src: 'manual' }]); F.saveDay(date, d); F.closeSheet(); F.toast('تم تسجيل الكارديو 🔥');
    };
  };
  sh.onclick = e => { const b = e.target.closest('[data-mm]'); if (b) form(b.dataset.mm); };
  if (pre) form(pre.m, pre);
};

/* ---------- تحليل الصور بالذكاء الاصطناعي ---------- */
function compress(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { let w = img.naturalWidth, h = img.naturalHeight; const s = Math.min(1, max / Math.max(w, h)); w = Math.round(w * s); h = Math.round(h * s); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url;
  });
}
F.openPhoto = (kind, date, meal) => {
  const MAXN = 4; let imgs = [], note = '';
  const pick = (cb) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.style.cssText = 'position:fixed;left:-999px;opacity:0';
    document.body.append(inp);
    inp.onchange = async () => {
      const files = Array.from(inp.files || []).slice(0, MAXN - imgs.length); inp.remove(); if (!files.length) return;
      try { for (const f of files) imgs.push(await compress(f, 900)); } catch (e) { F.toast('تعذر قراءة الصورة'); }
      if (imgs.length) cb();
    };
    inp.click();
  };
  const isMeal = kind === 'meal';
  let sh = null;
  const compose = () => {
    const body = `<h2>${isMeal ? 'تحليل الوجبة' : 'قراءة شاشة الجهاز'}</h2>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${imgs.map((d, i) => `<div style="position:relative;width:92px;height:92px"><img src="${d}" style="width:92px;height:92px;object-fit:cover;border-radius:16px"><button class="btn sm red" data-rm="${i}" style="position:absolute;top:4px;left:4px;width:26px;height:26px;padding:0;border-radius:50%;background:rgba(10,8,22,.8)" aria-label="حذف">✕</button></div>`).join('')}
        ${imgs.length < MAXN ? `<button class="btn" id="phAdd" style="width:92px;height:92px;flex-direction:column;gap:2px;border-style:dashed"><span style="font-size:1.6rem">+</span><span class="sm mut">صورة أخرى</span></button>` : ''}</div>
      <div class="field"><label>${isMeal ? 'توضيح للذكاء الاصطناعي (اختياري)' : 'ملاحظة (اختياري)'}</label>
      <textarea class="inp" id="phNote" rows="3" maxlength="400" placeholder="${isMeal ? 'مثلاً: هذا تمن مع مرق باميا وقطعتين دجاج، ما فيه زيت زايد…' : 'مثلاً: شاشة جهاز الجري، المدة 25 دقيقة'}">${esc(note)}</textarea></div>
      <button class="btn amb blk" id="phGo">🔍 حلّل ${imgs.length > 1 ? imgs.length + ' صور' : 'الصورة'}</button>`;
    if (!sh) sh = F.sheet(body); else { sh.oninput = null; sh.onclick = null; sh.innerHTML = '<div class="grab"></div>' + body; }
    const ta = $('#phNote', sh); ta.oninput = () => { note = ta.value; };
    const ad = $('#phAdd', sh); if (ad) ad.onclick = () => { note = ta.value; pick(compose); };
    $$('[data-rm]', sh).forEach(b => { b.onclick = () => { note = ta.value; imgs.splice(+b.dataset.rm, 1); if (!imgs.length) { F.closeSheet(); sh = null; return; } compose(); }; });
    $('#phGo', sh).onclick = () => { note = ta.value; analyze(); };
  };
  const analyze = async () => {
    sh.oninput = null; sh.onclick = null;
    sh.innerHTML = `<div class="grab"></div><h2>${isMeal ? 'تحليل الوجبة' : 'قراءة شاشة الجهاز'}</h2><img src="${imgs[0]}" style="width:100%;max-height:220px;object-fit:cover;border-radius:20px;margin-bottom:14px"><div id="aiBox" class="empty"><span class="spin"></span><div style="margin-top:10px">الذكاء الاصطناعي يحلل ${imgs.length > 1 ? imgs.length + ' صور' : 'الصورة'}…</div></div>`;
    try {
      let r, lastE; const payload = JSON.stringify({ kind, images: imgs, note });
      for (let i = 0; i < 2 && !r; i++) {
        try { r = await F.api('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload }); }
        catch (e2) { lastE = e2; if (e2.status === 401 || e2.status === 413 || e2.status === 503 || e2.status === 429) break; }
      }
      if (!r) throw lastE || new Error('ai');
      if (isMeal) showMeal(sh, r, date, meal); else showMachine(sh, r, date);
    } catch (e) {
      const code = e.body && e.body.error; let msg = 'صار خطأ بالتحليل، حاول مرة ثانية.' + (e.body && e.body.st ? ' (كود ' + esc(String(e.body.st)) + ')' : '') + (e.body && e.body.msg ? '<div class="mut sm" style="margin-top:6px;direction:ltr;text-align:left">' + esc(e.body.msg) + '</div>' : '');
      if (code === 'nokey') msg = 'ميزة الصور غير مفعلة: لازم تضيف GEMINI_API_KEY بإعدادات Vercel.'; else if (code === 'quota') msg = 'خلصت حصة Gemini المجانية مؤقتاً. جرّب بعد دقيقة.'; else if (e.status === 401) msg = 'سجّل دخول من جديد.'; else if (e.status === 413) msg = 'الصور كبيرة، قلّل عددها أو جرّب صورة ثانية.'; else if (!navigator.onLine) msg = 'لا يوجد اتصال بالإنترنت.';
      const b = $('#aiBox', sh); if (b) b.innerHTML = `<div class="badc" style="margin-bottom:10px">${msg}</div><button class="btn amb blk" id="aiRe" style="margin-bottom:8px">↻ حاول مرة ثانية</button>${isMeal ? '<button class="btn blk" id="aiMan">أضف يدوياً</button>' : ''}`;
      const re = $('#aiRe', sh); if (re) re.onclick = () => compose();
      const m = $('#aiMan', sh); if (m) m.onclick = () => F.openFoodPicker(date, meal);
    }
  };
  pick(compose);
};
F.openTextMeal = (date, meal) => {
  const ex = ['٣ بيضات مسلوقة ورغيف خبز وجبن قليل', 'صحن تمن حوالي ٢٠٠ غرام مع مرق باميا وقطعتين دجاج', 'زبادي يوناني مع ملعقة عسل وحفنة لوز'];
  const sh = F.sheet(`<h2>اكتب وجبتك</h2><div class="mut sm" style="margin:-6px 0 12px">اوصف شنو أكلت بالكميات، والذكاء الاصطناعي يحسب السعرات والماكروز ويضيفها كوجبة.</div>
    <div class="field"><textarea class="inp" id="txM" rows="4" maxlength="600" placeholder="مثلاً: ${esc(ex[Math.floor(Math.random() * ex.length)])}"></textarea><div class="xs mut" style="margin-top:6px">🎤 تقدر تستخدم الميكروفون اللي بكيبورد الآيفون للإملاء.</div></div>
    <button class="btn amb blk" id="txGo">✨ حلّل وأضف</button>`);
  const ta = $('#txM', sh); setTimeout(() => ta.focus(), 350);
  const run = async () => {
    const text = ta.value.trim(); if (text.length < 2) { F.toast('اكتب شنو أكلت'); return; }
    sh.oninput = null; sh.onclick = null;
    sh.innerHTML = `<div class="grab"></div><h2>تحليل الوجبة</h2><div class="card" style="margin-bottom:12px"><div class="sm" style="white-space:pre-wrap">${esc(text)}</div></div><div id="aiBox" class="empty"><span class="spin"></span><div style="margin-top:10px">الذكاء الاصطناعي يحلل وصفك…</div></div>`;
    try {
      let r, lastE; const payload = JSON.stringify({ kind: 'text', text });
      for (let k = 0; k < 2 && !r; k++) {
        try { r = await F.api('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload }); }
        catch (e2) { lastE = e2; if (e2.status === 401 || e2.status === 413 || e2.status === 503 || e2.status === 429) break; }
      }
      if (!r) throw lastE || new Error('ai');
      showMeal(sh, r, date, meal);
    } catch (e) {
      const code = e.body && e.body.error; let msg = 'صار خطأ بالتحليل، حاول مرة ثانية.' + (e.body && e.body.st ? ' (كود ' + esc(String(e.body.st)) + ')' : '');
      if (code === 'nokey') msg = 'ميزة الذكاء الاصطناعي غير مفعلة: لازم GEMINI_API_KEY بإعدادات Vercel.'; else if (code === 'quota') msg = 'خلصت حصة Gemini المجانية مؤقتاً. جرّب بعد دقيقة.'; else if (e.status === 401) msg = 'سجّل دخول من جديد.'; else if (!navigator.onLine) msg = 'لا يوجد اتصال بالإنترنت.';
      const b = $('#aiBox', sh); if (b) b.innerHTML = `<div class="badc" style="margin-bottom:10px">${msg}</div><button class="btn amb blk" id="aiRe" style="margin-bottom:8px">↻ عدّل الوصف وحاول</button><button class="btn blk" id="aiMan">أضف يدوياً</button>`;
      const re = $('#aiRe', sh); if (re) re.onclick = () => { F.openTextMeal(date, meal); setTimeout(() => { const t2 = $('#txM'); if (t2) t2.value = text; }, 50); };
      const m = $('#aiMan', sh); if (m) m.onclick = () => F.openFoodPicker(date, meal);
    }
  };
  $('#txGo', sh).onclick = run;
};

function showMeal(sh, r, date, meal) {
  const items = (r.items || []).filter(x => x && x.name && (x.grams || x.kcal)).map(x => ({ n: String(x.name), g: F.num(x.grams, 100) || 100, k: F.num(x.kcal), p: F.num(x.protein), c: F.num(x.carbs), f: F.num(x.fat), g0: F.num(x.grams, 100) || 100, on: true }));
  const box = $('#aiBox', sh);
  if (!items.length) { box.innerHTML = '<div class="mut" style="margin-bottom:10px">ما لقيت أكل واضح. وضّح أكثر، أو جرّب صورة أقرب وإضاءة أحسن.</div><button class="btn blk" id="aiMan">أضف يدوياً</button>'; $('#aiMan', sh).onclick = () => F.openFoodPicker(date, meal); return; }
  const conf = { high: 'ثقة عالية', medium: 'ثقة متوسطة', low: 'ثقة منخفضة، راجع الأوزان' }[r.confidence] || '';
  const draw = () => {
    const tot = items.filter(i => i.on).reduce((a, i) => { const m = i.g / i.g0; a.k += i.k * m; a.p += i.p * m; a.c += i.c * m; a.f += i.f * m; return a; }, { k: 0, p: 0, c: 0, f: 0 });
    box.className = ''; box.innerHTML = `<div class="mut sm" style="margin-bottom:10px">${esc(r.note || '')} ${conf ? '· <b>' + conf + '</b>' : ''}</div>
      ${items.map((i, ix) => { const m = i.g / i.g0; return `<div class="fcard" style="opacity:${i.on ? 1 : .4}"><div class="grow"><b>${esc(i.n)}</b><div class="mac"><span class="num"><b class="cK">${fmt(i.k * m)}</b> سعرة</span><span>P <b class="num cP">${r1(i.p * m)}</b></span><span>C <b class="num cC">${r1(i.c * m)}</b></span><span>F <b class="num cF">${r1(i.f * m)}</b></span></div></div><input class="inp n" style="width:84px;padding:9px" inputmode="decimal" data-ig="${ix}" value="${r0(i.g)}"><span class="xs mut">غ</span><button class="btn sm red" data-ix="${ix}">${i.on ? '✕' : '↺'}</button></div>`; }).join('')}
      <div class="card" style="margin:12px 0">${macBlock(tot)}</div><div class="field"><label>الوجبة</label>${mealChips(meal)}</div><button class="btn amb blk" id="aiAdd">أضف للوجبة</button><div class="xs mut" style="margin-top:8px;text-align:center">تقدير تقريبي. عدّل الأوزان إذا تعرف الوزن الحقيقي.</div>`;
  };
  draw(); pickChip(sh);
  sh.oninput = e => { const g = e.target.dataset.ig; if (g == null) return; items[+g].g = F.num(e.target.value, 0); const tot = items.filter(i => i.on).reduce((a, i) => { const m = i.g / i.g0; a.k += i.k * m; a.p += i.p * m; a.c += i.c * m; a.f += i.f * m; return a; }, { k: 0, p: 0, c: 0, f: 0 }); setMac($('.card', box), tot); const row = e.target.closest('.fcard'); const m = items[+g].g / items[+g].g0, it = items[+g]; $('.mac', row).innerHTML = `<span class="num"><b class="cK">${fmt(it.k * m)}</b> سعرة</span><span>P <b class="num cP">${r1(it.p * m)}</b></span><span>C <b class="num cC">${r1(it.c * m)}</b></span><span>F <b class="num cF">${r1(it.f * m)}</b></span>`; };
  sh.addEventListener('click', e => {
    const x = e.target.closest('[data-ix]'); if (x) { items[+x.dataset.ix].on = !items[+x.dataset.ix].on; const mm = selMeal(sh); draw(); $$('#mChips .pill', sh).forEach(p => p.classList.toggle('on', +p.dataset.m === mm)); return; }
    if (e.target.closest('#aiAdd')) {
      const on = items.filter(i => i.on && i.g > 0); if (!on.length) return F.toast('ما كو شي للإضافة'); const mm = selMeal(sh);
      on.forEach(i => { const m = i.g / i.g0; F.addEntry(date, { id: F.uid(), meal: mm, n: i.n, g: r1(i.g), lbl: r0(i.g) + ' غ', k: r1(i.k * m), p: r1(i.p * m), c: r1(i.c * m), f: r1(i.f * m), src: 'ai' }); });
      F.closeSheet(); F.toast('تمت إضافة ' + on.length + ' عنصر ✓');
    }
  });
}
const MAP = { treadmill: 'treadmill', run: 'treadmill', walk: 'treadmill', elliptical: 'elliptical', bike: 'bike', spin: 'spin', rower: 'rower', stair: 'stair', cross: 'cross', jumprope: 'jumprope', swim: 'swim', other: 'other' };
function showMachine(sh, r, date) {
  const mid = MAP[r.machine] || 'other', box = $('#aiBox', sh), w = F.curWeight();
  const dur = F.num(r.duration_min, 0) || '', kc = r.calories != null ? F.num(r.calories, 0) : '';
  box.className = ''; box.innerHTML = `<div class="mut sm" style="margin-bottom:10px">${esc(r.note || '')} ${r.confidence ? '· ثقة ' + ({ high: 'عالية', medium: 'متوسطة', low: 'منخفضة' }[r.confidence] || '') : ''}</div>
    <div class="field"><label>الجهاز</label><select class="inp" id="mmM">${F.MACHINES.map(m => `<option value="${m.id}" ${m.id === mid ? 'selected' : ''}>${esc(m.n)}</option>`).join('')}</select></div>
    <div class="grid3"><div class="field"><label>المدة (د)</label><input class="inp n" id="mmD" inputmode="decimal" value="${dur}"></div><div class="field"><label>السعرات</label><input class="inp n" id="mmK" inputmode="decimal" value="${kc}"></div><div class="field"><label>المسافة (كم)</label><input class="inp n" id="mmDist" inputmode="decimal" value="${r.distance_km != null ? F.num(r.distance_km) : ''}"></div></div>
    <div class="xs mut" style="margin:-4px 0 10px">إذا تركت السعرات فارغة، تنحسب من المدة والسرعة والوزن.${r.speed_kmh ? ' (السرعة المقروءة: ' + r.speed_kmh + ' كم/س)' : ''}</div>
    <button class="btn amb blk" id="mmS">تسجيل الجلسة</button>`;
  $('#mmS', sh).onclick = () => {
    const mm = $('#mmM', sh).value, min = F.num($('#mmD', sh).value), k0 = F.num($('#mmK', sh).value), dist = F.num($('#mmDist', sh).value) || null;
    if (min <= 0 && k0 <= 0) return F.toast('اكتب المدة أو السعرات');
    const o = { sp: r.speed_kmh ? F.num(r.speed_kmh) : (dist && min ? dist / (min / 60) : null), inc: r.incline_pct != null ? F.num(r.incline_pct) : 0, lv: r.level != null ? F.num(r.level) : 5, kcal: k0 };
    const k = k0 > 0 ? k0 : F.cardioKcal(mm, min, o, w);
    const d = F.dayDoc(date); d.cardio = (d.cardio || []).concat([{ id: F.uid(), m: mm, min, sp: o.sp ? r1(o.sp) : null, inc: o.inc || null, dist, kcal: r0(k), src: 'ai' }]); F.saveDay(date, d); F.closeSheet(); F.toast('تم تسجيل الجلسة 🔥');
  };
}
})();
