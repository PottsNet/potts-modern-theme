// Verify the PHP-generated palette CSS in the same order as the real layout.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const styles=await Promise.all([
  readFile(core+'/public/css/vendor.min.css','utf8'),
  readFile('resources/css/foundation.min.css','utf8'),
  readFile('resources/css/theme.css','utf8')
]);
const cases=JSON.parse(await readFile('/tmp/potts-tree-palette-fixtures.json','utf8'));
const browser=await chromium.launch({headless:true});
try {
  for(const test of cases){
    const page=await browser.newPage();
    await page.setContent('<!doctype html><html data-bs-theme="light"><body class="wt-global wt-theme-_potts_modern_theme_"><header class="wt-header-wrapper"><h1>Example tree</h1></header><main>Example</main></body></html>');
    for(const content of styles)await page.addStyleTag({content});
    for(const content of [...test.style.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1])) await page.addStyleTag({content});
    const actual=await page.evaluate(()=>({
      blue:getComputedStyle(document.documentElement).getPropertyValue('--potts-blue').trim(),
      background:getComputedStyle(document.querySelector('header')).backgroundImage
    }));
    assert.equal(actual.blue,test.blue);
    assert.ok(actual.background.includes(test.header),JSON.stringify(actual));
    console.log('PASS tree palette CSS',test.blue);
    await page.close();
  }
}finally{await browser.close();}
