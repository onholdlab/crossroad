// 規格（2026-12-23）：線上版只有 https://onholdlab.com/crossroad/。從 onholdlab.github.io 打開會轉過去，? 和 # 照帶；其他地方不轉到官網。
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const page of ['', 'bump/', 'survive/']) test(`/${page} 從 github.io 轉到官網`, () => {
  const html = readFileSync(path.join(__dirname, '..', page, 'index.html'), 'utf8');
  const code = html.match(/<script id="own-domain">([\s\S]*?)<\/script>/)[1];
  const go = hostname => { const went = []; vm.runInNewContext(code, { location: { hostname, search: '?lang=en', hash: '#x', replace: u => went.push(u) } }); return went; };
  expect(go('onholdlab.github.io')).toEqual([`https://onholdlab.com/crossroad/${page}?lang=en#x`]);
  for (const h of ['onholdlab.com', 'localhost']) expect(go(h).some(u => u.startsWith('http'))).toBe(false);
});
