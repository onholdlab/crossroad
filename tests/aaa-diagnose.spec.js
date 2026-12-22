// 暫時的診斷，不合併：印出 CI 環境能不能載入 three.js、開 WebGL、畫面多快。
const { test } = require('@playwright/test');
test('診斷', async ({ page, browser }) => {
  test.setTimeout(60000);
  const say = (...a) => console.log('DIAG', new Date().toISOString(), ...a);
  say('chrome', browser.version());
  page.on('pageerror', e => say('pageerror', e.message.slice(0, 200)));
  page.on('console', m => m.type() === 'error' && say('console', m.text().slice(0, 200)));
  page.on('requestfailed', r => say('requestfailed', r.url().slice(0, 120), r.failure().errorText));
  page.on('response', r => { if (/three|ohl-api|supabase/.test(r.url())) say('response', r.status(), r.url().slice(0, 120)); });
  const t = Date.now();
  await page.goto('/survive/', { waitUntil: 'domcontentloaded', timeout: 30000 }).then(() => say('goto ms', Date.now() - t), e => say('goto fail', e.message.slice(0, 200)));
  const ev = (n, f) => Promise.race([page.evaluate(f), new Promise(r => setTimeout(() => r('逾時 8 秒'), 8000))]).then(v => say(n, JSON.stringify(v)), e => say(n, 'fail', e.message.slice(0, 200)));
  await ev('state', () => ({ three: !!window.THREE, cr: !!window.CR, state: window.CR && CR.state }));
  await ev('webgl', () => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return null; const x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'ok'; });
  await ev('fps', () => new Promise(r => { let n = 0; const s = performance.now(); (function f() { n++; performance.now() - s > 3000 ? r(n / 3) : requestAnimationFrame(f); })(); }));
  say('done');
});
