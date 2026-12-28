// Interaction and colour regressions against the pinned, real Hero Slideshow
// stylesheet. No live genealogy data or third-party photos are used.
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
  readFile('resources/css/appearance.css','utf8'),
  readFile(process.env.POTTS_HERO_CSS||'/tmp/potts-hero.css','utf8')
]);
const appearance=await readFile('resources/js/appearance.js','utf8');
const palettes={
  copper:['#765038','#b27b33','#68745a','#4e3424'],
  blue:['#246f98','#b18b45','#4f746c','#17455f'],
  bright:['#eeeeee','#eeeeee','#eeeeee','#666666']
};
const hero=(id,layout,palette)=>`<section id="${id}" class="ourfamily-hero ourfamily-hero-layout-${layout} ourfamily-hero-palette-${palette} ourfamily-hero-frame-vintage ourfamily-hero-caption-overlay">
  <div class="ourfamily-hero-copy"><span class="ourfamily-hero-kicker">Family history</span><h2 class="ourfamily-hero-title">Welcome to our family</h2><p>Discover the people, places and stories in the family records.</p><div class="ourfamily-hero-actions"><a href="#example">Explore the tree</a><a class="secondary" href="#example">Discover stories</a></div></div>
  <div class="ourfamily-hero-visual"><div class="ourfamily-hero-frame"><div class="ourfamily-hero-media"><figure class="ourfamily-hero-slide is-active"><div style="background:#aca9a4;width:100%;height:100%"></div><figcaption>Example historical photograph</figcaption></figure></div></div></div></section>`;
const fixture=([accent,gold,green,dark])=>`<!doctype html><html lang="en" data-bs-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${styles.map(s=>'<style>'+s+'</style>').join('')}
<style>:root{--potts-palette-accent:${accent};--potts-palette-gold:${gold};--potts-palette-green:${green};--potts-blue:${accent};--potts-blue-dark:${dark};--potts-gold:${gold};--potts-green:${green};--potts-icon-family-tree:linear-gradient(#17455f,#17455f)}</style>
<script>${appearance.replaceAll('</script','<\\/script')}</script></head><body class="wt-global wt-theme-_potts_modern_theme_ potts-home-page">
<header class="wt-header-wrapper"><div class="container-lg wt-header-container"><div class="row wt-header-content"><h1 class="col wt-site-title">Example Family</h1><div class="col wt-secondary-navigation"><ul class="nav wt-user-menu"><li class="nav-item"><a class="nav-link" href="#login">Sign in</a></li></ul></div><nav class="col wt-primary-navigation"><ul class="nav wt-genealogy-menu"><li class="nav-item menu-tree potts-nav-feature potts-nav-icon-family-tree"><a class="nav-link potts-nav-feature-link" href="#tree"><span class="potts-nav-icon"></span><span class="potts-nav-label">Family tree</span></a></li></ul></nav></div></div></header>
<main id="content" class="wt-main-wrapper"><div class="container-lg wt-main-container"><div class="potts-homepage"><div class="potts-home-hero">${hero('classic','classic','auto')}${hero('editorial','editorial','auto')}${hero('explicit','classic','neutral-light')}</div></div></div></main></body></html>`;
const server=createServer((req,res)=>{const palette=palettes[req.url.slice(1)]||palettes.copper;res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fixture(palette))});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
function luminance(rgb){return rgb.slice(0,3).reduce((sum,value,i)=>{const v=value/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0)}
const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
// Hero buttons animate background changes over 180 ms. Inspect the settled
// colours, not a transient blend between the old and new appearance.
async function settleHeroButtons(page){
  await page.locator('.ourfamily-hero-actions').first().evaluate(async el=>{
    getComputedStyle(el.querySelector('a.secondary')).backgroundColor;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    await Promise.all(document.getAnimations().filter(a=>a instanceof CSSTransition && a.effect?.target?.closest('.ourfamily-hero-actions')).map(a=>a.finished.catch(()=>{})));
  });
}
const inspect=async(page,id)=>page.locator('#'+id).evaluate(hero=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function rgba(css){ctx.clearRect(0,0,1,1);ctx.fillStyle=css;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data)}
  function color(selector){const el=hero.querySelector(selector);const cs=getComputedStyle(el);return {fg:rgba(cs.color),bg:rgba(cs.backgroundColor)}}
  function token(name){const probe=document.createElement('span');probe.style.color='var('+name+')';hero.append(probe);const rgb=rgba(getComputedStyle(probe).color);probe.remove();return rgb}
  const cs=getComputedStyle(hero);
  return {
    title:color('.ourfamily-hero-title'),text:color('.ourfamily-hero-copy p'),kicker:color('.ourfamily-hero-kicker'),
    primary:color('.ourfamily-hero-actions a'),secondary:color('.ourfamily-hero-actions a.secondary'),
    stops:['--ourfamily-hero-dark','--ourfamily-hero-primary','--potts-hero-shadow-end'].map(token),
    gradient:cs.backgroundImage,
    caption:color('figcaption')
  };
});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const palette of Object.keys(palettes)){
    await page.goto(url+'/'+palette);
    const select=page.getByLabel('Appearance',{exact:true});
    await select.selectOption('light');
    await settleHeroButtons(page);
    const light=await inspect(page,'classic'),explicitLight=await inspect(page,'explicit');
    const originalFilter=await page.locator('.potts-nav-icon').evaluate(el=>getComputedStyle(el).filter);
    await select.selectOption('dark');
    await settleHeroButtons(page);
    for(const id of ['classic','editorial']){
      const dark=await inspect(page,id);
      for(const stop of dark.stops){
        assert.ok(luminance(stop)<.083,palette+' '+id+' dark surface '+stop);
        for(const [name,f] of [['title',dark.title.fg],['description',dark.text.fg],['kicker',dark.kicker.fg]])assert.ok(ratio(f,stop)>=4.5,palette+' '+id+' '+name+' contrast '+ratio(f,stop));
      }
      for(const [name,button] of [['primary',dark.primary],['secondary',dark.secondary]]){
        assert.equal(button.bg[3],255,palette+' '+id+' '+name+' background should be opaque: '+JSON.stringify(button));
        assert.ok(ratio(button.fg,button.bg)>=4.5,palette+' '+id+' '+name+' action contrast '+ratio(button.fg,button.bg)+' '+JSON.stringify(button));
      }
      assert.notEqual(dark.gradient,light.gradient,'dark gradient changes');
    }
    const explicitDark=await inspect(page,'explicit');
    assert.equal(explicitDark.gradient,explicitLight.gradient,'explicit neutral-light palette unchanged');
    assert.deepEqual(explicitDark.title,explicitLight.title,'explicit neutral-light text unchanged');
    const filter=await page.locator('.potts-nav-icon').evaluate(el=>getComputedStyle(el).filter);
    assert.match(filter,/brightness\(0\).*invert\(0\.88\)/,'dark menu icon is lightened');
    if(palette==='copper')await page.screenshot({path:'/tmp/potts-appearance-hero-dark.png',fullPage:true});
    await select.selectOption('light');
    await settleHeroButtons(page);
    const restored=await inspect(page,'classic');
    assert.equal(restored.gradient,light.gradient,'original light gradient restored');
    assert.deepEqual(restored.primary,light.primary,'light action colours restored');
    assert.equal(await page.locator('.potts-nav-icon').evaluate(el=>getComputedStyle(el).filter),originalFilter,'light icons restored');
    if(palette==='copper')await page.screenshot({path:'/tmp/potts-appearance-hero-light.png',fullPage:true});
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS Hero: dark classic and editorial gradients, text/action contrast, bright accents, explicit palette and light restoration, navigation icon contrast');
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
