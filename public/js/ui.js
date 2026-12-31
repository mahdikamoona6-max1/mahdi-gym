/* مكونات الواجهة: الحلقات، الأشرطة، الشاشات السفلية، التنقل */
(function () {
'use strict';
const F = window.FIT, $ = F.$, esc = F.esc;
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
F.dayName = s => DAYS[F.parseD(s).getDay()];
F.dateLong = s => { const d = F.parseD(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
F.dateShort = s => { const d = F.parseD(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
F.scoreColor = s => s == null ? 'rgba(255,255,255,.12)' : s >= 80 ? '#34d399' : s >= 60 ? '#fbbf24' : '#fb7185';

/* حلقة تقدم */
F.ring = (pct, o) => {
  o = o || {}; const C = 2 * Math.PI * 42, p = Math.max(0, Math.min(1, pct || 0));
  const col = o.color || '#a78bfa', sw = o.stroke || 9;
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="${sw}"/><circle class="rg" cx="50" cy="50" r="42" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-to="${(C * (1 - p)).toFixed(1)}" style="transition:stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)"/></svg>`;
};
F.animateRings = root => { requestAnimationFrame(() => requestAnimationFrame(() => { F.$$('.rg', root).forEach(c => { c.style.strokeDashoffset = c.dataset.to; }); })); };
F.macroRing = (label, val, tgt, color, unit) => {
  const over = tgt && val > tgt * 1.05;
  return `<div><div class="ringw">${F.ring(tgt ? val / tgt : 0, { color: over ? '#fb7185' : color })}<div class="t"><b class="num">${F.fmt(val)}</b><span class="num">/${F.fmt(tgt)}${unit || ''}</span></div></div><div class="rlab">${label}</div></div>`;
};
F.bar = (label, val, tgt, color, unit) => {
  const pct = tgt ? Math.max(0, Math.min(100, val / tgt * 100)) : 0, over = tgt && val > tgt * 1.05;
  return `<div class="mrow"><div class="l"><span>${label}</span><span class="num mut"><b style="color:${over ? '#fb7185' : 'var(--tx)'}">${F.fmt(val)}</b> / ${F.fmt(tgt)} ${unit || ''}</span></div><div class="bar"><i style="width:${pct}%;background:${over ? '#fb7185' : color}"></i></div></div>`;
};
/* أعمدة */
F.barsChart = (items, h) => {
  h = h || 120;
  return `<div style="display:flex;align-items:flex-end;gap:6px;height:${h}px">${items.map(i => {
    const v = i.v == null ? 0 : Math.max(4, Math.min(100, i.v));
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px"><span class="xs num mut">${i.v == null ? '' : i.t != null ? i.t : Math.round(i.v)}</span><div style="width:100%;max-width:34px;height:${v}%;border-radius:9px 9px 4px 4px;background:${i.c || F.scoreColor(i.v)};opacity:${i.v == null ? .25 : 1};transition:height .7s"></div><span class="xs mut">${i.l}</span></div>`;
  }).join('')}</div>`;
};
/* خط بياني */
F.lineChart = (pts, o) => {
  o = o || {}; const W = 320, H = o.h || 150, P = 24;
  if (!pts.length) return '<div class="empty sm">ما كو بيانات بعد</div>';
  let ys = pts.map(p => p.y).concat(o.target != null ? [o.target] : []);
  let mn = Math.min(...ys), mx = Math.max(...ys); if (mx - mn < 1) { mx += 1; mn -= 1; } const pad = (mx - mn) * 0.15; mn -= pad; mx += pad;
  const xs = pts.map(p => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const X = x => x1 === x0 ? W / 2 : P + (x - x0) / (x1 - x0) * (W - 2 * P), Y = y => H - P - (y - mn) / (mx - mn) * (H - 2 * P);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  const area = d + ` L${X(pts[pts.length - 1].x).toFixed(1)} ${H - P} L${X(pts[0].x).toFixed(1)} ${H - P} Z`;
  const col = o.color || '#a78bfa', id = 'g' + Math.random().toString(36).slice(2, 6);
  const tl = o.target != null ? `<line x1="${P}" x2="${W - P}" y1="${Y(o.target)}" y2="${Y(o.target)}" stroke="#34d399" stroke-dasharray="5 5" stroke-width="1.5"/><text x="${W - P}" y="${Y(o.target) - 5}" fill="#34d399" font-size="10" text-anchor="end">${o.targetLabel || 'الهدف'}</text>` : '';
  const lbl = pts.length > 1 ? pts.filter((p, i) => i === 0 || i === pts.length - 1 || pts.length <= 8 && i % 2 === 0).map(p => `<text x="${X(p.x).toFixed(1)}" y="${Y(p.y) - 8}" fill="#f3f0ff" font-size="11" text-anchor="middle">${p.t != null ? p.t : p.y}</text>`).join('') : `<text x="${X(pts[0].x)}" y="${Y(pts[0].y) - 8}" fill="#f3f0ff" font-size="11" text-anchor="middle">${pts[0].t != null ? pts[0].t : pts[0].y}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>${tl}<path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.5" fill="${col}"/>`).join('')}${lbl}</svg>`;
};

/* شاشة سفلية */
let curSheet = null, histOn = false, skipPop = 0;
F.sheet = html => {
  F.closeSheet(true);
  const bg = document.createElement('div'), sh = document.createElement('div'), btn = document.createElement('button');
  bg.className = 'sheetbg'; sh.className = 'sheet'; sh.innerHTML = '<div class="grab"></div>' + html;
  btn.type = 'button'; btn.className = 'sback'; btn.setAttribute('aria-label', 'رجوع'); btn.innerHTML = '<span>→</span> رجوع';
  // زر الرجوع: يرجع للخطوة السابقة إن وُجدت، وإلا يسكّر الشاشة. يُعاد وضعه إذا استُبدل محتوى الشاشة.
  btn.onclick = e => { e.stopPropagation(); const cb = sh.querySelector('#cBack'); if (cb) { cb.click(); return; } if (typeof sh.back === 'function') { sh.back(); return; } F.closeSheet(); };
  const place = () => { if (!sh.contains(btn)) { const g = sh.querySelector('.grab'); if (g) g.after(btn); else sh.prepend(btn); } };
  place(); new MutationObserver(place).observe(sh, { childList: true });
  document.body.append(bg, sh); curSheet = { bg, sh };
  if (!histOn) { try { history.pushState({ fitSheet: 1 }, ''); histOn = true; } catch (e) {} }
  bg.onclick = () => F.closeSheet();
  requestAnimationFrame(() => requestAnimationFrame(() => { bg.classList.add('show'); sh.classList.add('show'); }));
  return sh;
};
// instant = إغلاق بدون حركة (يُستعمل قبل فتح شاشة جديدة، فلا نلمس سجل المتصفح)
F.closeSheet = (instant, fromPop) => {
  if (!curSheet) return; const { bg, sh } = curSheet; curSheet = null;
  if (instant) { bg.remove(); sh.remove(); } else { bg.classList.remove('show'); sh.classList.remove('show'); setTimeout(() => { bg.remove(); sh.remove(); F.emit('sheetclosed'); }, 300); }
  if (!instant && !fromPop && histOn) { histOn = false; skipPop++; try { history.back(); } catch (e) { skipPop = 0; } }
  if (fromPop) histOn = false;
};
// زر الرجوع بالجوال/الإيماءة: يسكّر الشاشة المفتوحة بدل ما يطلع من التطبيق
window.addEventListener('popstate', () => {
  if (skipPop > 0) { skipPop--; if (curSheet && !histOn) { try { history.pushState({ fitSheet: 1 }, ''); histOn = true; } catch (e) {} } return; }
  if (curSheet) F.closeSheet(false, true);
});
F.sheetOpen = () => !!curSheet;
F.confirm = (msg, okLabel, danger) => new Promise(res => {
  const sh = F.sheet(`<h2>${esc(msg)}</h2><div class="grid2"><button class="btn ${danger ? 'red' : 'pri'}" id="cfOk">${esc(okLabel || 'تأكيد')}</button><button class="btn" id="cfNo">إلغاء</button></div>`);
  $('#cfOk', sh).onclick = () => { F.closeSheet(); res(true); }; $('#cfNo', sh).onclick = () => { F.closeSheet(); res(false); };
});
let tt = null;
F.toast = msg => {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
  t.textContent = msg; requestAnimationFrame(() => t.classList.add('show')); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400);
};

/* ---------- التنقل ---------- */
const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  meals: '<path d="M7 3v7a3 3 0 0 0 3 3v8"/><path d="M4 3v6a3 3 0 0 0 3 3M10 3v6"/><path d="M18 3c-2.2 1.6-3 4.2-3 7h3v11"/>',
  cardio: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  progress: '<path d="M5 20V11M11 20V4M17 20v-6"/><path d="M3 20h18"/>'
};
const TABS = ['home', 'meals', 'fab', 'cardio', 'progress'];
const TN = { home: 'الرئيسية', meals: 'الوجبات', cardio: 'الكارديو', progress: 'التقدم' };
F.pages = {}; F.curPage = 'home'; F.hideTabs = false;
function drawTabs() {
  const tb = $('#tabbar'); if (!tb) return;
  tb.innerHTML = TABS.map(t => t === 'fab' ? '<div class="fabw"><button class="fab" id="fabBtn" aria-label="إضافة">+</button></div>' : `<button class="tb ${F.curPage === t ? 'on' : ''}" data-tab="${t}"><svg viewBox="0 0 24 24">${ICON[t]}</svg><span>${TN[t]}</span></button>`).join('');
  tb.style.display = F.hideTabs ? 'none' : 'flex';
}
F.go = id => { if (location.hash === '#/' + id) render(id, true); else location.hash = '#/' + id; };
const order = ['home', 'meals', 'cardio', 'progress'];
let lastId = null;
function render(id, force) {
  const p = F.pages[id] || F.pages.home; if (!F.pages[id]) id = 'home';
  const view = $('#view'), prev = lastId; lastId = id; F.curPage = id;
  F.hideTabs = !!p.noTabs; drawTabs();
  view.className = ''; view.innerHTML = p.render(); void view.offsetWidth; view.className = 'page-in';
  const oi = order.indexOf(prev), ni = order.indexOf(id);
  if (prev && prev !== id && view.animate) { const dir = (oi >= 0 && ni >= 0) ? (ni > oi ? -1 : 1) : -1; view.animate([{ transform: `translateX(${dir * -28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  p.bind && p.bind(view); F.animateRings(view);
  if (!force || prev !== id) window.scrollTo(0, 0);
}
F.refresh = () => {
  if (!lastId) return;
  if (F.sheetOpen()) { F.pendingRefresh = true; return; }
  const a = document.activeElement; if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && $('#view').contains(a)) return;
  const y = window.scrollY, view = $('#view'), p = F.pages[lastId] || F.pages.home;
  view.innerHTML = p.render(); view.className = ''; p.bind && p.bind(view); F.animateRings(view); window.scrollTo(0, y); drawTabs();
};
F.on('sheetclosed', () => { if (F.pendingRefresh) { F.pendingRefresh = false; F.refresh(); } });
let rt = null; F.on('data', () => { clearTimeout(rt); rt = setTimeout(F.refresh, 60); });
F.on('sync', () => { const d = $('.sy'); if (d) d.className = 'sy ' + F.sync.state; });
window.addEventListener('hashchange', () => render((location.hash.replace(/^#\//, '') || 'home')));
F.start = () => render((location.hash.replace(/^#\//, '') || 'home'));
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { F.go(t.dataset.tab); return; }
  if (e.target.closest('#fabBtn')) { const fb = $('#fabBtn'); if (fb) { fb.classList.add('spin'); setTimeout(() => fb.classList.remove('spin'), 420); } F.fabMenu(); }
});
F.fabMenu = () => {
  const items = [['🍽️', 'إضافة طعام', 'ابحث بقاعدة الأطعمة', 'food'], ['📷', 'تصوير وجبة (ذكاء اصطناعي)', 'صوّر أكلك وأحسب لك كل شي', 'photo'], ['✍️', 'اكتب وجبتك (ذكاء اصطناعي)', 'اوصف أكلك بالكتابة ويحسبه', 'text'], ['🥤', 'إضافة سكوب مكمل', 'بروتين، كرياتين، بور', 'supp'], ['🏃', 'تسجيل كارديو', 'اختار الجهاز والمدة', 'cardio'], ['📷', 'تصوير شاشة جهاز الكارديو', 'يقرأ الوقت والسعرات منها', 'machine'], ['⚖️', 'تسجيل الوزن', 'يحسب عليه نظام التنشيف', 'weight']];
  const sh = F.sheet(`<h2>شنو تريد تضيف؟</h2>${items.map(i => `<button class="lrow" style="width:100%;text-align:start" data-fa="${i[3]}"><div class="ic">${i[0]}</div><div class="grow"><div class="tt">${i[1]}</div><div class="ds">${i[2]}</div></div><span class="chev">‹</span></button>`).join('')}`);
  sh.onclick = e => { const b = e.target.closest('[data-fa]'); if (!b) return; const a = b.dataset.fa; F.closeSheet(true); const d = F.curPage === 'meals' ? F.ui.date : F.today();
    if (a === 'food') F.openFoodPicker(d, F.defaultMeal()); else if (a === 'photo') F.openPhoto('meal', d, F.defaultMeal()); else if (a === 'text') F.openTextMeal(d, F.defaultMeal()); else if (a === 'supp') F.openSupp(d); else if (a === 'cardio') F.openCardioAdd(d); else if (a === 'machine') F.openPhoto('machine', d); else F.openWeight(); };
};
/* الوجبة الافتراضية حسب الوقت */
F.defaultMeal = () => { const n = (F.profile() || {}).meals || 4, h = F.nowH(); const names = F.mealNames(n); const cuts = { 3: [11, 17], 4: [11, 16, 18.5], 5: [10, 13, 16, 18.5], 6: [10, 13, 16, 18.5, 21.5] }[n] || [11, 17]; let i = 0; while (i < cuts.length && h >= cuts[i]) i++; return Math.min(i, names.length - 1) + 1; };
})();
