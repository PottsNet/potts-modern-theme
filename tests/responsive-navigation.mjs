// Regression fixture based on webtrees 2.2.7 layouts/default.phtml and components/menu-item.phtml.
// The test uses real webtrees vendor CSS/JS and the theme's original assets.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const root = process.cwd();
const core = process.env.WEBTREES_DIST || '/tmp/webtrees';
const routes = {
  '/vendor.css': [core + '/public/css/vendor.min.css', 'text/css'],
  '/vendor.js': [core + '/public/js/vendor.min.js', 'text/javascript'],
  '/foundation.css': [root + '/resources/css/foundation.min.css', 'text/css'],
  '/appearance.css': [root + '/resources/css/appearance.css', 'text/css'],
  '/appearance-dark.css': [root + '/resources/css/appearance-dark.generated.css', 'text/css'],
  '/appearance.js': [root + '/resources/js/appearance.js', 'text/javascript'],
  '/theme.css': [root + '/resources/css/theme.css', 'text/css'],
  '/theme.js': [root + '/resources/js/theme.js', 'text/javascript'],
  '/compat.js': [root + '/resources/js/alpha9-fixes.js', 'text/javascript'],
};
const fixtures = [];
function html(queryMode, guest) {
  const action = queryMode ? '/family/index.php?route=%2Ffamily%2Ftree%2FOur%2520Family%2Fsearch-quick' : '/family/tree/Our%20Family/search-quick';
  const target = queryMode ? '/family/index.php?route=%2Ffamily%2Ftree%2FOur%2520Family' : '/family/tree/Our%20Family';
  return `<!DOCTYPE html><html lang="de" dir="ltr" data-bs-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/vendor.css"><link rel="stylesheet" href="/foundation.css"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/appearance-dark.css"><link rel="stylesheet" href="/appearance.css"><script src="/appearance.js"></script></head>
    <body class="wt-global wt-theme-potts-modern wt-route-TreePage">
    <header class="wt-header-wrapper d-print-none"><div class="container-lg wt-header-container"><div class="row wt-header-content">
      <div class="wt-accessibility-links position-fixed"><a class="visually-hidden visually-hidden-focusable btn btn-info" href="#content">Skip to content</a></div>
      <div class="col wt-site-logo"></div><h1 class="col wt-site-title">Unsere sehr lange Familiengeschichte</h1>
      <div class="col wt-header-search"><form method="post" action="${action}" class="wt-header-search-form" role="search">
        <label class="visually-hidden" for="quick-search">Suche</label><div class="input-group"><input type="search" class="form-control wt-header-search-field" id="quick-search" name="query" size="15"><button type="submit" class="btn btn-primary wt-header-search-button" aria-label="Suche">Suche</button></div><input type="hidden" name="csrf" value="fixture-only">
      </form></div><div class="col wt-secondary-navigation"><ul class="nav wt-user-menu">
        <li class="nav-item dropdown menu-language"><a href="#" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" role="button" aria-expanded="false">Sprache</a><div class="dropdown-menu" role="menu"><a class="dropdown-item" href="#english">English</a></div></li>
        ${guest ? '<li class="nav-item menu-login"><a class="nav-link" href="/login">Anmelden</a></li>' : '<li class="nav-item dropdown menu-mymenu"><a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">Meine Seiten</a><div class="dropdown-menu"><a class="dropdown-item" href="/my-page">Meine Seite</a><a class="dropdown-item" href="/admin">Verwaltung</a></div></li><li class="nav-item menu-logout"><a class="nav-link" href="#" data-wt-post-url="/logout" data-wt-reload-url="/">Abmelden</a></li>'}
        <li class="nav-item custom-extension"><button type="button" id="custom-account">Custom account action</button></li>
      </ul></div><nav class="col wt-primary-navigation"><ul class="nav wt-genealogy-menu"><li class="nav-item dropdown menu-tree potts-nav-feature"><a href="#" class="nav-link dropdown-toggle potts-nav-feature-link" data-bs-toggle="dropdown"><span class="potts-nav-icon" aria-hidden="true"></span><span class="potts-nav-label">Stammbäume</span></a><div class="dropdown-menu"><a class="dropdown-item active" href="${target}">Unsere Familie</a><a class="dropdown-item" href="/family/tree/Other">Other tree</a></div></li><li class="nav-item potts-nav-feature"><a class="nav-link potts-nav-feature-link" id="charts" href="#charts"><span class="potts-nav-label">Diagramme und Familienbeziehungen</span></a></li></ul></nav>
    </div></div></header><main id="content" class="wt-main-wrapper"><a href="https://example.org/tree/wrong/person">Unrelated link</a></main>
    <script src="/vendor.js"></script><script>window.PottsModernThemeLabels={menu:'Menü',openMenu:'Menü öffnen',closeMenu:'Menü schliessen',accountSettings:'Konto',explore:'Erkunden'};window.original={search:document.querySelector('.wt-header-search'),utility:document.querySelector('.wt-secondary-navigation'),genealogy:document.querySelector('.wt-primary-navigation')};document.querySelector('#custom-account').addEventListener('click',()=>window.customClicked=true);</script>
    <script src="/compat.js"></script><script src="/theme.js"></script></body></html>`;
}
const server = createServer(async (req,res)=>{
  try {
    const pathname = new URL(req.url,'http://localhost').pathname;
    const asset = routes[pathname];
    if(asset){res.writeHead(200,{'content-type':asset[1]});res.end(await readFile(asset[0]));return;}
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end(html(req.url.includes('route='),req.url.includes('guest=1')));
  }catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;

// A visible element can still be horizontally clipped or have white-on-white text.
async function checkDrawerRows(page, selector) {
  const checks=await page.locator(selector).evaluateAll(elements=>{
    const body=document.querySelector('.potts-mobile-menu-body');
    const bounds=body.getBoundingClientRect();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    function rgba(css){
      ctx.clearRect(0,0,1,1);ctx.fillStyle=css;ctx.fillRect(0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data);
    }
    function lum(rgb){return rgb.slice(0,3).reduce((sum,value,i)=>{
      const v=value/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    },0);}
    return elements.map(el=>{
      const rect=el.getBoundingClientRect();
      let node=el,bg;
      while(node){const color=rgba(getComputedStyle(node).backgroundColor);if(color[3]===255){bg=color;break;}node=node.parentElement;}
      const fg=rgba(getComputedStyle(el).color);
      const contrast=bg?(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05):0;
      return {text:el.textContent.trim(),inside:rect.left>=bounds.left+1 && rect.right<=bounds.right-1,contrast};
    });
  });
  assert.ok(checks.length,'drawer rows exist');
  for(const check of checks){
    assert.ok(check.inside,'drawer row extends beyond drawer: '+JSON.stringify(check));
    assert.ok(check.contrast>=4.5,'drawer row contrast: '+JSON.stringify(check));
  }
}

try{
  browser=await chromium.launch({headless:true});
  for(const queryMode of [false,true]){
    for(const guest of [false,true]){
      const page=await browser.newPage({viewport:{width:390,height:800}});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      const url=queryMode?'/family/index.php?route=%2Ffamily%2Ftree%2FOur%2520Family%2Findividual%2FI1':'/family/tree/Our%20Family/individual/I1';
      await page.goto(base+url+(url.includes('?')?'&':'?')+'guest='+(guest?'1':'0'));
      await page.locator('.potts-mobile-menu-toggle').waitFor({state:'visible'});
      const expected=queryMode?'/family/index.php?route=%2Ffamily%2Ftree%2FOur%2520Family':'/family/tree/Our%20Family';
      const title=page.locator('.wt-site-title > a');
      assert.equal(await title.count(),1);
      assert.equal(await title.getAttribute('href'),base+expected);
      for(const width of [390,574,767,768,996,1199,1200,1440,768,390]){
        await page.setViewportSize({width,height:width>=768?550:800});
        const mobile=width<1200;
        const toggle=page.locator('.potts-mobile-menu-toggle');
        const drawer=page.locator('.potts-mobile-menu-drawer');
        const header=page.locator('.wt-header-content');
        await page.waitForFunction(mobile=>document.body.classList.contains('potts-mobile-navigation-ready')===mobile,mobile);
        assert.equal(await toggle.isVisible(),mobile,'toggle at '+width);
        assert.equal(await title.isVisible(),true,'title at '+width);
        assert.equal(await page.evaluate(mobile=>{
          return Object.values(window.original).every(node=>node.closest(mobile?'.potts-mobile-menu-drawer':'.wt-header-content'));
        },mobile),true,'actual nodes at '+width);
        for(const selector of ['#quick-search','.wt-user-menu','.wt-genealogy-menu','#custom-account']){
          assert.equal(await page.locator(selector).count(),1,'no duplicate '+selector);
        }
        if(mobile){
          const bounds=await title.boundingBox(),button=await toggle.boundingBox();
          assert.ok(bounds && button && bounds.x+bounds.width<=button.x+1,'title does not overlap button at '+width);
          await toggle.click();
          await drawer.waitFor({state:'visible'});
          assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          assert.equal(await page.evaluate(()=>document.activeElement.className),'potts-mobile-menu-close');
          // Wait for the drawer's slide-in transition before measuring geometry.
          await page.waitForFunction(()=>Math.abs(document.querySelector('.potts-mobile-menu-drawer').getBoundingClientRect().right-innerWidth)<1);
          const links='.potts-mobile-menu-drawer :is(.wt-user-menu,.wt-genealogy-menu) > .nav-item > a';
          const appearance=page.getByLabel('Appearance',{exact:true});
          await checkDrawerRows(page,links);
          await appearance.selectOption('dark');
          await checkDrawerRows(page,links);
          await appearance.selectOption('light');
          await page.locator('.menu-language .dropdown-toggle').click();
          assert.equal(await page.locator('.menu-language .dropdown-item').isVisible(),true);
          await checkDrawerRows(page,'.menu-language .dropdown-item');
          await page.locator('.menu-language .dropdown-toggle').click();
          assert.equal(await page.locator('.menu-language .dropdown-item').isVisible(),false);
          await page.locator('.menu-tree .dropdown-toggle').click();
          await checkDrawerRows(page,'.menu-tree .dropdown-item');
          await page.locator('.menu-tree .dropdown-toggle').click();
          assert.equal(await page.getByLabel('Appearance',{exact:true}).isVisible(),true,'appearance in mobile navigation');
          assert.equal(await page.locator(guest?'.menu-login a':'.menu-logout a').isVisible(),true);
          if(!guest) assert.equal(await page.locator('.menu-logout a').getAttribute('data-wt-post-url'),'/logout');
          await page.locator('#custom-account').click();
          assert.equal(await page.evaluate(()=>window.customClicked),true);
          await page.keyboard.press('Escape');
          await page.locator('.potts-mobile-menu-layer').waitFor({state:'hidden'});
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          assert.equal(await page.evaluate(()=>document.activeElement.className),'potts-mobile-menu-toggle');
        }else{
          assert.equal(await header.locator('.wt-header-search').isVisible(),true);
          assert.equal(await header.locator('.wt-user-menu').isVisible(),true);
          assert.equal(await page.getByLabel('Appearance',{exact:true}).isVisible(),true,'appearance in desktop navigation');
          assert.equal(await header.locator('.wt-genealogy-menu').isVisible(),true);
          assert.equal(await page.locator('.potts-mobile-menu-layer').isVisible(),false);
        }
        console.log('PASS',queryMode?'query URL':'pretty URL',guest?'guest':'admin',width);
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }
}finally{
  if(browser) await browser.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
