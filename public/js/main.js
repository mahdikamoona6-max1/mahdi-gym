/* التشغيل: التحقق من الدخول، المزامنة الأولى، الترحيب */
(function () {
'use strict';
const F = window.FIT, $ = F.$;
function loginScreen(msg) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'login';
    d.innerHTML = `<div style="font-size:54px">💪</div><h2 style="margin:0">نادي مهدي</h2><div class="mut">اكتب كلمة المرور للدخول</div><input class="inp" id="lpw" type="password" autocomplete="current-password" placeholder="••••••••"><div class="badc sm" id="lerr">${msg || ''}</div><button class="btn amb" id="lbtn">دخول</button>`;
    document.body.append(d); const go = async () => {
      const pw = $('#lpw', d).value; if (!pw) return; $('#lbtn', d).disabled = true;
      try { await F.login(pw); d.remove(); res(); } catch (e) { $('#lerr', d).textContent = e.message === 'many' ? 'محاولات كثيرة، انتظر 10 دقائق' : e.message === 'config' ? 'الموقع غير مجهز: ضيف APP_PASSWORD بـ Vercel' : 'كلمة المرور غلط'; $('#lbtn', d).disabled = false; }
    };
    $('#lbtn', d).onclick = go; $('#lpw', d).onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#lpw', d).focus(), 100);
  });
}
async function boot() {
  let needLogin = false;
  try { await Promise.race([F.pull(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))]); }
  catch (e) { if (e.status === 401) needLogin = true; }
  $('#splash').remove();
  while (needLogin) { await loginScreen(); try { await F.pull(); needLogin = false; } catch (e) { needLogin = e.status === 401; } }
  F.runCheckpoints();
  if (!F.profile()) location.hash = '#/welcome';
  F.start();
  F.on('auth', async () => { if (document.querySelector('.login')) return; await loginScreen(); try { await F.pull(); } catch (e) {} });
  const tick = async () => { if (document.visibilityState === 'visible' && !F.dirtyCount()) { try { await F.pull(); } catch (e) {} } };
  setInterval(tick, 45000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); F.runCheckpoints(); } });
  if (!F.pulled) F.push();
}
boot();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();

/* تحديث تلقائي: إذا نزلت نسخة جديدة يعيد تحميل التطبيق لوحده */
(function () {
  const ms = document.querySelector('script[src*="main.js"]'), cur = ms && (/v=(\d+)/.exec(ms.getAttribute('src')) || [])[1]; 
  async function chk() {
    if (!cur) return;
    try {
      const t = await (await fetch('/?_=' + Date.now(), { cache: 'no-store' })).text(), m = /main\.js\?v=(\d+)/.exec(t);
      if (m && m[1] !== cur) { let done = ''; try { done = sessionStorage.getItem('fit_rl') || ''; } catch (e) { } if (done === m[1]) return; try { sessionStorage.setItem('fit_rl', m[1]); } catch (e) { }
        try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.update())); const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) { }
        location.reload(); }
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chk(); }); setTimeout(chk, 1500);
})();
