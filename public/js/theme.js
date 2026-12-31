/* الوضع الليلي/النهاري + هيدر ثابت + ظهور العناصر عند التمرير */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'thm';
  /* تطبيق الثيم وحفظه */
  function apply(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#f5f3fb' : '#0b0a14');
    document.querySelectorAll('.thm').forEach(function (b) { b.textContent = t === 'light' ? '🌙' : '☀️'; });
  }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved === 'light' ? 'light' : 'dark');
  /* تحديث إجباري: يمسح الكاش ويعيد التحميل */
  function forceUpdate() {
    var go = function () { location.reload(); };
    var p = [];
    if (navigator.serviceWorker) p.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    if (window.caches) p.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    Promise.all(p).then(go, go);
  }
  function toggle() { apply(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); }

  /* إضافة زر الوضع داخل الهيدر */
  function addBtn(h) {
    if (h.querySelector('.thm')) return;
    var b = document.createElement('button');
    b.className = 'thm'; b.type = 'button'; b.setAttribute('aria-label', 'تبديل الوضع الليلي والنهاري');
    b.textContent = root.getAttribute('data-theme') === 'light' ? '🌙' : '☀️';
    var rf = document.createElement('button'); rf.className = 'thm rfr'; rf.type = 'button'; rf.textContent = '🔄'; rf.setAttribute('aria-label', 'تحديث التطبيق');
    var last = h.lastElementChild;
    if (last && (last.classList.contains('hbtns') || last.classList.contains('row'))) { last.insertBefore(rf, last.firstChild); last.insertBefore(b, last.firstChild); }
    else if (last && last.classList.contains('ibtn')) { var w = document.createElement('div'); w.className = 'hbtns'; h.replaceChild(w, last); w.appendChild(b); w.appendChild(rf); w.appendChild(last); }
    else { h.appendChild(b); h.appendChild(rf); }
  }
  document.addEventListener('click', function (e) { if (e.target.closest('.rfr')) { e.stopPropagation(); forceUpdate(); return; } if (e.target.closest('.thm')) { e.stopPropagation(); toggle(); } }, true);

  /* ظل الهيدر عند التمرير */
  function onScroll(e) { var t = e && e.target && e.target.scrollTop, y = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0, t || 0) > 6; document.querySelectorAll('.hdr').forEach(function (h) { h.classList.toggle('scrolled', y); }); }
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });

  /* ظهور ناعم للعناصر اللي تحت الشاشة (IntersectionObserver) */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }) : null;
  function reveal(view) {
    if (!io || !view.classList.contains('page-in')) return;
    Array.prototype.forEach.call(view.children, function (c) {
      if (c.classList.contains('rv') || c.classList.contains('hdr')) return;
      if (c.getBoundingClientRect().top > window.innerHeight - 40) { c.classList.add('rv'); io.observe(c); }
    });
  }
  function setup() {
    var view = document.getElementById('view'); if (!view) return false;
    var busy = false;
    function run() { if (busy) return; busy = true; document.querySelectorAll('.hdr').forEach(addBtn); reveal(view); onScroll(); busy = false; }
    new MutationObserver(function () { setTimeout(run, 0); }).observe(view, { childList: true });
    run(); return true;
  }
  if (!setup()) document.addEventListener('DOMContentLoaded', function () { if (!setup()) { var t = setInterval(function () { if (setup()) clearInterval(t); }, 300); } });
})();
