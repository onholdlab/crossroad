// 規格（2026-12-23）：排行榜會公開裝置代碼，所以它只用自己的 cr-device，不拿 8 棒接力認人的 ohl-device；以前上過榜的人沿用舊代碼。
const { test, expect } = require('@playwright/test');
const OLD = 'old-shared-device-0001';
async function submitted(page, seed) {
  let id = null;
  await page.addInitScript(o => { for (const k in o) localStorage.setItem(k, o[k]); }, seed);
  await page.route(/supabase\.co|ohl-api/, r => {
    if (r.request().method() === 'POST') id = (r.request().postDataJSON() || {}).device;
    return r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, json: [] });
  });
  await page.goto('/survive/');
  await page.waitForFunction(() => window.CR && CR.board);
  await page.evaluate(() => { localStorage.setItem('scramble-best', '12'); return CR.board.submit('survive', 'A', 12); });
  await expect.poll(() => id).toBeTruthy();
  return id;
}
test('沒上過榜：不公開舊的共用代碼', async ({ page }) => { expect(await submitted(page, { 'ohl-device': OLD })).not.toBe(OLD); });
test('上過榜：沿用舊代碼', async ({ page }) => { expect(await submitted(page, { 'ohl-device': OLD, 'bump-best': '9' })).toBe(OLD); });
