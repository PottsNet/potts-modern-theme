// Test the delivered assets with webtrees' real bundled Bootstrap,
// representative genealogy controls, and a real browser storage origin.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const styles=await Promise.all([
  readFile(core+'/public/css/vendor.min.css','utf8'),
  readFile('resources/css/foundation.min.css','utf8'),
  readFile('resources/css/theme.css','utf8'),
  readFile('resources/css/appearance-dark.generated.css','utf8'),
  readFile('resources/css/appearance.css','utf8')
]);
const script=await readFile('resources/js/appearance.js','utf8');
const vendor=await readFile(core+'/public/js/vendor.min.js','utf8');
const theme=await readFile('resources/js/theme.js','utf8');
const key='potts-modern:appearance:v1';
const treePalette=':root{--potts-palette-accent:#246f98;--potts-palette-gold:#b18b45;--potts-palette-green:#4f746c;--potts-blue:#246f98;--potts-blue-dark:#17455f;--potts-bg:#eaf1f6;--potts-bg-2:#fbfdff;--potts-muted:#61727e;--potts-ink:#20313d}';
const fixture=(admin=false)=>`<!doctype html><html lang="en"${admin?'':' data-bs-theme="light"'}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${styles.map((s,i)=>'<style data-source="'+i+'">'+s+'</style>').join('')}
<style>${treePalette}</style><script>${script.replaceAll('</script','<\\/script')}</script></head><body class="wt-global wt-theme-_potts_modern_theme_">
<header class="wt-header-wrapper"><div class="container-lg wt-header-container"><div class="row wt-header-content"><h1 class="col wt-site-title">Example Family</h1><div class="col wt-secondary-navigation"><ul class="nav wt-user-menu"><li class="nav-item"><a class="nav-link" href="#login">Sign in</a></li></ul></div><nav class="col wt-primary-navigation"><ul class="nav wt-genealogy-menu"><li class="nav-item"><a class="nav-link" href="#charts">Charts</a></li></ul></nav></div></div></header>
<main id="content" class="wt-main-wrapper"><div class="container-lg wt-main-container"><h2>Family records</h2><div class="wt-block card"><div class="card-header wt-block-header">Research overview</div><div class="card-body wt-block-content" id="card"><p id="summary">A representative biography and research summary.</p><a id="link" href="#person">View individual</a><form class="mt-3"><label for="name">Person name</label><input class="form-control" id="name" placeholder="Search"><button class="btn btn-primary my-2" id="search" type="button">Search records</button></form><div class="dropdown"><button class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><a class="dropdown-item" id="action" href="#view">View record</a></div></div>
<table class="table table-striped mt-3"><thead><tr><th>Name</th><th>Birth</th></tr></thead><tbody><tr><td id="cell">Sample Person</td><td>1840</td></tr></tbody></table><div class="wt-chart-box wt-chart-box-m p-2" id="chart"><a href="#person">Sample ancestor</a></div></div></div>
<button class="btn btn-primary mt-3" data-bs-toggle="modal" data-bs-target="#dialog">Open editor</button><div class="modal" id="dialog" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><h3 class="modal-title">Edit fact</h3><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body" id="modal-body"><label for="fact">Description</label><textarea id="fact" class="form-control"></textarea></div></div></div></div></div></main><script>${vendor.replaceAll('</script','<\\/script')}</script>${admin?'':'<script>'+theme.replaceAll('</script','<\\/script')+'</script>'}</body></html>`;
const server=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fixture(req.url==='/admin'));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
function luminance(rgb){return rgb.slice(0,3).reduce((sum,value,i)=>{let v=value/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);}
function ratio(fg,bg){const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}
async function colors(page,sel){
  return page.locator(sel).evaluate(element=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=canvas.height=1;
    function rgba(css){ctx.clearRect(0,0,1,1);ctx.fillStyle=css;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);}
    let fg=rgba(getComputedStyle(element).color);
    let current=element,bg;
    while(current){
      const style=getComputedStyle(current);
      // For contrast of flat surfaces, find the nearest opaque background.
      const color=rgba(style.backgroundColor);
      if(color[3]===255){bg=color;break;}
      current=current.parentElement;
    }
    return {fg,bg};
  });
}
async function contrast(page,sel,min=4.5){
  const {fg,bg}=await colors(page,sel);
  assert.ok(bg,'opaque surface for '+sel);
  const r=ratio(fg,bg);
  assert.ok(r>=min,sel+' contrast '+r+' '+JSON.stringify({fg,bg}));
}
try{
  const page=await browser.newPage({viewport:{width:1440,height:970},colorScheme:'dark'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  const select=page.getByLabel('Appearance',{exact:true});
  assert.equal(await select.inputValue(),'light','existing light appearance remains default');
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'light');
  const light=await colors(page,'#name');
  await contrast(page,'.potts-appearance-control label');
  await page.screenshot({path:'/tmp/potts-appearance-light.png',fullPage:true});
  await select.selectOption('dark');
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'dark');
  const dark=await colors(page,'#name');
  assert.ok(luminance(dark.bg)<.12,'dark form surface');
  assert.ok(luminance(light.bg)>.45,'light form surface');
  await page.screenshot({path:'/tmp/potts-appearance-dark.png',fullPage:true});
  for(const sel of ['.potts-appearance-control label','#name','#search','#summary','#link','#cell','#chart a']) await contrast(page,sel);
  await page.getByRole('button',{name:'Actions'}).click();
  await page.locator('#action').waitFor({state:'visible'});
  await contrast(page,'#action');
  await page.getByRole('button',{name:'Actions'}).click();
  await page.getByRole('button',{name:'Open editor'}).click();
  await page.locator('#dialog').waitFor({state:'visible'});
  await contrast(page,'#fact');
  await page.screenshot({path:'/tmp/potts-appearance-modal.png',fullPage:true});
  await page.getByRole('button',{name:'Close'}).click();
  await page.reload();
  assert.equal(await select.inputValue(),'dark','preference survives reload');
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
  await select.selectOption('system');
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
  await page.emulateMedia({colorScheme:'light'});
  await page.waitForFunction(()=>document.documentElement.dataset.bsTheme==='light');
  await page.emulateMedia({colorScheme:'dark'});
  await page.waitForFunction(()=>document.documentElement.dataset.bsTheme==='dark');
  await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'light');
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
  await select.selectOption('light');
  assert.deepEqual(await colors(page,'#name'),light,'switching back restores light');
  await page.evaluate(key=>localStorage.setItem(key,'bad'),key);
  await page.reload();
  assert.equal(await select.inputValue(),'light','invalid stored values ignored');
  await page.goto(url+'/admin');
  assert.equal(await page.locator('#potts-appearance').count(),0,'no control in administration layout');
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),null);
  assert.deepEqual(errors,[]);
  await page.close();

  const blocked=await browser.newPage();
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage denied')}}));
  await blocked.goto(url);
  await blocked.getByLabel('Appearance',{exact:true}).selectOption('dark');
  assert.equal(await blocked.locator('html').getAttribute('data-bs-theme'),'dark','storage denied does not break preference on current page');
  await blocked.close();
  console.log('PASS appearance: light/dark/system, screen contrast, forms, menu, modal, persistence, print and denied storage');
}finally{
  await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
