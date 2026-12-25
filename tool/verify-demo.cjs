const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 820 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL('docs/index.html').href + '?lang=en');
    await page.locator('#result .big').waitFor();
    const code = () => page.locator('#code').inputValue();
    const first = await code();
    assert.ok(first.includes('document-checklist-engine'));
    await page.check('#reuse');
    await page.getByText('Ready to submit').waitFor();
    await page.check('#minor');
    await page.getByText('1 more document').waitFor();
    assert.notEqual(await code(), first);
    await page.locator('#reset').click();
    await page.check('#conflict');
    await page.getByText('Policy conflict').waitFor();
    await page.getByText('reuse is disabled').waitFor();
    await page.check('#reuse');
    await page.getByText('Ready to submit').waitFor();
    await page.locator('#copy').click();
    await page
      .locator('#msg')
      .filter({ hasText: /Copied|Selected/ })
      .waitFor();
    await page.locator('#reset').click();
    assert.equal(await code(), first);
    if (await page.locator('details[open]').count()) await page.locator('summary').click();
    assert.deepEqual(errors, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({ width: 1120, height: 880 });
    await page.screenshot({ path: 'document-checklist-engine-demo.png', fullPage: true });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
