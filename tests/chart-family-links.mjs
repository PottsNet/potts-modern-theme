// Regression for #47. Reproduce the link menu markup rendered by
// webtrees 2.2.7 resources/views/chart-box.phtml using its bundled Bootstrap.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const styles=await Promise.all([
  readFile(core+'/public/css/vendor.min.css','utf8'),
  readFile('resources/css/foundation.min.css','utf8'),
  readFile('resources/css/theme.css','utf8')
]);
const vendor=await readFile(core+'/public/js/vendor.min.js','utf8');
const browser=await chromium.launch({headless:true});
try {
  for(const [width,lang,dir,title,navigationWeight] of [
    [390,'en','ltr','Family with spouse','600'],
    [1280,'de','ltr','Familie mit Partner','700'],
    [768,'ar','rtl','العائلة مع الزوج','800']
  ]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.setContent(`<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="wt-global wt-theme-_potts_modern_theme_ potts-chart-page"><main><div class="wt-chart-box wt-chart-box-m overflow-hidden" data-wt-chart-xref="I1" data-tree="Example"><div class="wt-chart-box-extra d-print-none float-end ms-1"><div class="dropdown position-static wt-chart-box-links"><a class="wt-chart-box-icon" href="#" role="button" id="chart-box-menu-example" data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false" title="Links">Links</a><div class="dropdown-menu dropdown-menu-end wt-chart-box-dropdown wt-chart-box-links-dropdown" style="position: inherit" aria-labelledby="#chart-box-menu-example"><a class="dropdown-item p-1" href="/tree/Example/pedigree/I1">Pedigree</a><a class="dropdown-item p-1" href="/tree/Example/family/F1"><strong>${title}</strong></a><a class="dropdown-item p-1" href="/tree/Example/individual/I2"><span class="NAME">Example Spouse</span></a><a class="dropdown-item p-1" href="/tree/Example/individual/I3">Example Child</a><a class="dropdown-item p-1" href="/tree/Example/family/F2"><strong>${title}</strong></a></div></div></div><div class="wt-chart-box-name"><a href="/tree/Example/individual/I1">Example Person</a></div></div></main></body></html>`);
    for(const content of styles) await page.addStyleTag({content});
    // settingsStyle() also applies administrator-selected weights inline.
    // Load those rules last, as on the real site.
    await page.addStyleTag({content:`:root{--potts-weight-navigation:${navigationWeight};--potts-weight-emphasis:700;}html body :is(.wt-genealogy-menu,.wt-user-menu,.potts-nav-feature-link,.potts-submenu-item,.nav-link,.dropdown-item,.potts-nav-label,.potts-submenu-label){font-weight:var(--potts-weight-navigation)!important;}html body :is(strong,b,.fw-bold){font-weight:var(--potts-weight-emphasis)!important;}`});
    await page.addScriptTag({content:vendor});
    await page.getByRole('button',{name:'Links'}).click();
    const menu=page.locator('.wt-chart-box-links-dropdown');
    await menu.waitFor({state:'visible'});
    const weights=await menu.locator('a.dropdown-item').evaluateAll(links=>links.map(a=>({href:a.getAttribute('href'),weight:Number(getComputedStyle(a.querySelector('strong')||a).fontWeight)})));
    assert.deepEqual(weights.map(x=>x.weight),[400,750,400,400,750],'only spouse-family links should be emphasised');
    assert.deepEqual(weights.map(x=>x.href),['/tree/Example/pedigree/I1','/tree/Example/family/F1','/tree/Example/individual/I2','/tree/Example/individual/I3','/tree/Example/family/F2'],'unchanged navigation targets');
    assert.ok(await page.locator('.wt-chart-box-name a').evaluate(a=>Number(getComputedStyle(a).fontWeight)>=700),'person name stays bold');
    assert.equal(await menu.getByText(title,{exact:true}).count(),2,'translated family text stays intact');
    console.log('PASS family link distinction',width,lang,dir);
    await page.close();
  }
}finally{await browser.close();}
