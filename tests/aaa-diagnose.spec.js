// 暫時的診斷，不合併：比較不同 Chrome 啟動參數能不能開 WebGL、遊戲能不能開始。
const { test, chromium } = require('@playwright/test');
for (const args of [[], ['--enable-unsafe-swiftshader'], ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']])
  test('診斷 ' + args.join(' '), async () => {
    test.setTimeout(60000);
    const say = (...a) => console.log('DIAG', JSON.stringify(args), ...a);
    const b = await chromium.launch({ channel: 'chrome', args });
    const page = await b.newPage({ locale: 'zh-TW', baseURL: 'http://127.0.0.1:4173' });
    page.on('pageerror', e => say('pageerror', e.message.slice(0, 120)));
    await page.goto('/survive/');
    say('webgl', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return null; const x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'ok'; }));
    say('可以開始', await page.waitForFunction(() => window.CR && CR.mode && CR.state === 'menu', null, { timeout: 8000 }).then(async () => { await page.click('#sStartBtn', { timeout: 8000 }); await page.waitForFunction(() => CR.state === 'play', null, { timeout: 15000 }); return true; }).catch(e => 'fail ' + e.message.slice(0, 80)));
    await b.close();
  });
