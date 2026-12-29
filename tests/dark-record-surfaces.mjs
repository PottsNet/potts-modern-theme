// Issue #46: real webtrees and Life Story styles, root-level text direction,
 // actual theme enhancement code, and synthetic (non-personal) record content.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const styles=await Promise.all([
 core+'/public/css/vendor.min.css','resources/css/foundation.min.css',
 'resources/css/theme.css','resources/css/appearance-dark.generated.css',
 'resources/css/appearance.css','/tmp/potts-life-story.css'
].map(file=>readFile(file,'utf8')));
const [vendor,appearance,theme]=await Promise.all([
 core+'/public/js/vendor.min.js','resources/js/appearance.js','resources/js/theme.js'
].map(file=>readFile(file,'utf8')));
const script=s=>'<script>'+s.replaceAll('</script','<\\/script')+'</script>';
const facts=(id,label,detail,cls='')=>'<tr id="'+id+'" class="'+cls+'"><th scope="row"><div class="wt-fact-label">'+label+'</div></th><td>'+detail+'</td></tr>';
const table=(id,label)=>'<table class="table wt-facts-table"><tbody><tr><th scope="row" id="'+id+'">'+label+'</th><td>Example record</td></tr></tbody></table>';
const fixture=dir=>`<!doctype html><html dir="${dir}" lang="en" data-bs-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${styles.map(s=>'<style>'+s+'</style>').join('')}${script(appearance)}</head><body class="wt-global wt-route-IndividualPage wt-theme-_potts_modern_theme_">
<header class="wt-header-wrapper"><div class="container-lg wt-header-container"><div class="row wt-header-content"><h1 class="col wt-site-title">Example Family</h1><nav class="col wt-secondary-navigation"><ul class="nav wt-user-menu"><li class="nav-item"><a href="#sign-in">Sign in</a></li></ul></nav></div></div></header>
<main class="wt-main-wrapper" id="content"><div class="container-lg wt-main-container">
<h1>Example person</h1>
<div id="individual-tabs" class="wt-tabs-individual"><div class="tab-content"><div class="tab-pane active show" id="fact-pane"><div class="wt-tab-facts" id="facts_content"><table class="table wt-facts-table"><tbody>
${facts('birth','Birth','1 January 1900')}${facts('relative','Birth of a son','1930','wt-relation-fact')}${facts('associate','Witness','1935','wt-associate-fact')}${facts('historic','Historic event','1940','wt-historic-fact')}
</tbody></table></div></div></div></div>
<aside class="wt-family-navigator"><h2>Family navigator</h2><table class="table"><tbody><tr><th class="wt-family-navigator-label" id="father">Father</th><td><a href="/tree/example/individual/I2/Example">Example Parent</a></td></tr><tr><th class="wt-family-navigator-label" id="self">Himself</th><td><a href="/tree/example/individual/I1/Example">Example Person</a></td></tr></tbody></table></aside>
<section id="stats">${table('stat','Individuals')}</section>
<section class="wt-tab-relatives">${table('family','Spouse')}</section>
<section class="wt-tab-notes">${table('notes','Note')}</section>
<section class="wt-tab-media">${table('media','Title')}</section>
<section class="wt-tab-sources">${table('source','Citation')}</section>
<section dir="${dir}">${table('nested-dir','Families')}</section>
<article class="potts-life-story">
<div class="potts-life-story__intro" id="bio"><p class="potts-life-story__eyebrow" id="eyebrow">Biography</p><h2 id="bio-title">Example Story</h2><p class="potts-life-story__biography" id="narrative">Example biography narrative.</p></div>
<nav class="potts-life-story__chapter-nav"><a id="chapter-link" href="#story-event">Early years</a></nav>
<section class="potts-life-story__history" id="context"><p>Historical context</p><time id="history-year">1900</time></section>
<article class="potts-story-event" id="story-event"><div class="potts-story-event__heading"><time id="event-year">1900</time></div><div class="potts-story-event__value">An example event</div></article>
<section class="potts-story-gallery" id="gallery"><header><h2>Gallery</h2><span id="badge">1 record</span></header><article class="potts-story-media-record" id="media-record"><span>1</span><p>Example media record</p></article></section>
</article></div></main>${script(vendor)}${script(theme)}</body></html>`;
const server=createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(fixture(req.url.includes('?rtl')?'rtl':'ltr'));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/tree/example/individual/I1/Example';
const browser=await chromium.launch({headless:true});
const luminance=rgb=>rgb.slice(0,3).reduce((sum,value,i)=>{const v=value/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
async function colors(page,selector){
 return page.locator(selector).evaluate(el=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});canvas.width=canvas.height=1;
  const rgba=css=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=css;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);};
  const over=(front,back)=>front.slice(0,3).map((x,i)=>x*front[3]/255+back[i]*(1-front[3]/255)).concat(255);
  const layers=[];let node=el;
  while(node){const style=getComputedStyle(node);const bg=rgba(style.backgroundColor);layers.push(bg);if(bg[3]===255)break;node=node.parentElement;}
  const bg=layers.reverse().reduce((back,front)=>over(front,back),[255,255,255,255]);
  return {bg,fg:over(rgba(getComputedStyle(el).color),bg),image:getComputedStyle(el).backgroundImage};
 });
}
async function darkContrast(page,sel){
 const {bg,fg}=await colors(page,sel);
 assert.ok(luminance(bg)<.16,sel+' remains a pale surface '+JSON.stringify(bg));
 assert.ok(ratio(fg,bg)>=4.5,sel+' contrast '+ratio(fg,bg)+' '+JSON.stringify({fg,bg}));
}
async function choose(page,value){
 await page.locator('#potts-appearance').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 assert.equal(await page.locator('html').getAttribute('data-bs-theme'),value);
 // Wait for any existing CSS transitions to settle.
 await page.waitForTimeout(400);
}
try {
 for(const [dir,width] of [['ltr',1440],['rtl',390]]){
  const page=await browser.newPage({viewport:{width,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+(dir==='rtl'?'?rtl':''));
  await page.locator('#birth .potts-responsive-fact-start').waitFor({state:'attached'});
  await page.locator('#father.potts-family-role-cell').waitFor({state:'attached'});
  await page.locator('#self.potts-family-self-cell').waitFor({state:'attached'});
  const light=await colors(page,'#birth th');
  const familyLight=await colors(page,'#father');
  assert.ok(luminance(light.bg)>.45,'light fact surface');
  assert.ok(luminance(familyLight.bg)>.45,'light family surface');
  await choose(page,'dark');
  for(const sel of ['#birth th','#birth td','#relative th','#associate th','#historic th','#father','#self','#stat','#family','#notes','#media','#source','#nested-dir','#bio','#bio-title','#eyebrow','#narrative','#chapter-link','#context','#history-year','#story-event','#event-year','#gallery','#badge','#media-record']) await darkContrast(page,sel);
  assert.equal((await colors(page,'#bio')).image,'none','Biography gradient must not stay light');
  // Browser enhancement must resolve variables when a new tab or fact arrives in dark mode.
  await page.locator('#fact-pane').evaluate(pane=>{
    // The core AJAX tab contract replaces the pane's direct payload.
    pane.innerHTML='<div class="wt-tab-facts" id="facts_content"><table class="table wt-facts-table"><tbody><tr id="ajax-fact"><th scope="row"><div class="wt-fact-label">Occupation</div></th><td>Example occupation</td></tr></tbody></table></div>';
  });
  await page.locator('#ajax-fact .potts-responsive-fact-start').waitFor({state:'attached'});
  await darkContrast(page,'#ajax-fact th');await darkContrast(page,'#ajax-fact td');
  await page.screenshot({path:'/tmp/potts-appearance-records-'+dir+'.png',fullPage:true});
  await page.reload();
  await page.locator('#birth .potts-responsive-fact-start').waitFor({state:'attached'});
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
  await darkContrast(page,'#birth th');
  await choose(page,'light');
  assert.deepEqual((await colors(page,'#birth th')).bg,light.bg,'fact light colour restored');
  assert.deepEqual((await colors(page,'#father')).bg,familyLight.bg,'family light colour restored');
  assert.deepEqual(errors,[]);
  console.log('PASS record and Biography surfaces, appearance changes and dynamic facts: '+dir+' '+width+'px');
  await page.close();
 }
} finally {
 await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));
}
