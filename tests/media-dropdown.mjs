// Target the Media object edit form shown in #51 using the actual Tom Select
// library bundled with webtrees 2.2.7. No live records or network data.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
const core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const root=process.cwd();
const assets={
  '/vendor.css':[core+'/public/css/vendor.min.css','text/css'],
  '/vendor.js':[core+'/public/js/vendor.min.js','text/javascript'],
  '/foundation.css':[root+'/resources/css/foundation.min.css','text/css'],
  '/theme.css':[root+'/resources/css/theme.css','text/css'],
  '/theme.js':[root+'/resources/js/theme.js','text/javascript']
};
const html=`<!doctype html><html lang="en" data-bs-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/vendor.css"><link rel="stylesheet" href="/foundation.css"><link rel="stylesheet" href="/theme.css"></head><body class="wt-global wt-theme-_potts_modern_theme_ wt-route-AddNewFact potts-edit-page"><main class="wt-main-wrapper potts-edit-content" id="content"><div class="container-lg wt-main-container"><h2 class="wt-page-title">Example person – Media object</h2><form class="wt-page-content potts-edit-form" method="post"><div class="row mb-3 potts-form-row"><label class="col-sm-3 col-form-label" for="media">Media object</label><div class="col-sm"><div class="input-group"><button type="button" class="btn btn-secondary">+</button><select class="form-select tom-select" id="media" name="media"><option value=""></option>${Array.from({length:20},(_,i)=>'<option value="M'+i+'">Sample media '+i+'</option>').join('')}</select></div></div></div><div class="row mb-3"><div class="col-sm-3"></div><div class="col-sm-9"><div class="mb-3"><label><input type="checkbox"> Keep last change information</label></div><button type="button" class="btn btn-primary">Save</button><button type="button" class="btn btn-secondary">Cancel</button></div></div></form><div style="height:600px"></div></div></main><script src="/vendor.js"></script><script>window.mediaSelect=new TomSelect('#media',{plugins:['dropdown_input','clear_button'],maxOptions:20});</script><script src="/theme.js"></script></body></html>`;
const server=createServer(async (req,res)=>{
  try{const a=assets[req.url];if(a){res.writeHead(200,{'content-type':a[1]});res.end(await readFile(a[0]));}else{res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);}}catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({headless:true});
  for(const width of [390,768,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.goto('http://127.0.0.1:'+server.address().port+'/tree/Example/add-fact/I1/OBJE');
    const form=page.locator('form.wt-page-content');
    await page.locator('.ts-control').waitFor({state:'visible'});
    const closed=await form.evaluate(node=>getComputedStyle(node).overflow);
    assert.equal(closed,'hidden','normal rounded form clipping');
    await page.locator('.ts-control').click();
    await page.locator('.ts-wrapper.dropdown-active .ts-dropdown').waitFor({state:'visible'});
    assert.equal(await form.evaluate(node=>getComputedStyle(node).overflow),'visible','open selector must escape its form');
    const geometry=await page.evaluate(()=>{
      const form=document.querySelector('form.wt-page-content').getBoundingClientRect();
      const dropdown=document.querySelector('.ts-dropdown').getBoundingClientRect();
      const pane=document.querySelector('.ts-dropdown-content').getBoundingClientRect();
      const options=Array.from(document.querySelectorAll('.ts-dropdown .option'));
      const visibleOutside=options.find(option=>{
        const b=option.getBoundingClientRect();
        const x=b.left+b.width/2,y=b.top+b.height/2;
        return y>form.bottom && y<pane.bottom && y<innerHeight && option.contains(document.elementFromPoint(x,y));
      });
      return {dropdownBottom:dropdown.bottom,formBottom:form.bottom,dropdownRight:dropdown.right,viewport:innerWidth,outside:!!visibleOutside};
    });
    assert.ok(geometry.dropdownBottom>geometry.formBottom,'fixture reproduces overflow at '+width);
    assert.ok(geometry.outside,'a result below the form can be hit at '+width+' '+JSON.stringify(geometry));
    assert.ok(geometry.dropdownRight<=geometry.viewport+1,'dropdown remains inside viewport at '+width);
    await page.locator('.ts-dropdown input.dropdown-input').press('Escape');
    await page.locator('.ts-wrapper.dropdown-active').waitFor({state:'hidden'});
    assert.equal(await form.evaluate(node=>getComputedStyle(node).overflow),'hidden','clipping restored when closed');
    console.log('PASS media selector overflow and hit-testing at',width);
    await page.close();
  }
}finally{
  if(browser)await browser.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
