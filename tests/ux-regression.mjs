import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const root=process.cwd(),core=process.env.WEBTREES_DIST||'/tmp/webtrees';
const assets={
 '/vendor.js':[core+'/public/js/vendor.min.js','text/javascript'],
 '/vendor.css':[core+'/public/css/vendor.min.css','text/css'],
 '/foundation.css':[root+'/resources/css/foundation.min.css','text/css'],
 '/theme.css':[root+'/resources/css/theme.css','text/css'],
 '/theme.js':[root+'/resources/js/theme.js','text/javascript'],
 '/individual-tabs.js':[root+'/resources/js/individual-tabs.js','text/javascript'],
};
const attributes=await readFile('/tmp/potts-datatables-attributes.html','utf8');
let mediaRequests=0,factRequests=0;
const head='<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/vendor.css"><link rel="stylesheet" href="/foundation.css"><link rel="stylesheet" href="/theme.css"></head>';
const tabHtml=`<!doctype html><html lang="de" data-bs-theme="light">${head}<body class="wt-global wt-route-IndividualPage"><main id="content">
<div id="individual-tabs" class="wt-tabs-individual" data-potts-loading="Laden…" data-potts-load-failed="Inhalt konnte nicht geladen werden." data-potts-retry="Erneut versuchen">
<ul class="nav nav-tabs" role="tablist">
<li><a class="nav-link" role="tab" data-bs-toggle="tab" href="#bio">Bio</a></li>
<li><a class="nav-link" role="tab" data-bs-toggle="tab" href="#media" data-wt-href="/ajax/media">Media</a></li>
<li><a class="nav-link" role="tab" data-bs-toggle="tab" href="#personal_facts" data-wt-href="/ajax/facts">Facts</a></li></ul>
<div class="tab-content"><div class="tab-pane fade" role="tabpanel" id="bio"><div class="accordion"><button data-bs-toggle="collapse" data-bs-target="#details">Names and personal details</button><div class="collapse" id="details"><p>Details</p></div></div></div><div class="tab-pane fade" role="tabpanel" id="media"></div><div class="tab-pane fade" role="tabpanel" id="personal_facts"></div></div></div></main>
<script src="/vendor.js"></script><script>window.webtrees={httpGet:url=>fetch(url,{credentials:'same-origin',headers:{'x-requested-with':'XMLHttpRequest'}})};</script>
<script src="/theme.js"></script><script src="/individual-tabs.js"></script></body></html>`;
const facts=`<div class="wt-tab-facts"><table class="table wt-facts-table"><tbody>
<tr><td colspan="2"><label><input id="show-relatives-facts" type="checkbox" data-bs-toggle="collapse" data-bs-target=".wt-relation-fact">Events of close relatives</label></td></tr>
<tr id="birth"><th scope="row"><div class="wt-fact-label ut">Birth</div><div class="wt-fact-edit-links"><a class="edit-fact" href="#edit-fact" title="Edit">Edit</a><a class="copy-fact" href="#copy-fact" title="Copy">Copy</a></div><span class="wt-fact-icon" title="Birth"></span></th><td>1 January 1900<table class="table" id="nested"><tbody><tr><th>Birth</th><td>Relative detail</td></tr></tbody></table></td></tr>
<tr id="dutch-fact"><th scope="row">Voeg een feit/gebeurtenis toe</th><td><select aria-label="Fact"><option>Geboorte</option></select></td></tr>
<tr id="mixed-case"><th scope="row"><div class="wt-fact-label">DNA-test (mtDNA)</div></th><td>Example</td></tr>
<tr id="military"><th scope="row"><div class="wt-fact-label">Military service</div></th><td>Example</td></tr>
<tr class="wt-relation-fact collapse" id="relative"><th scope="row"><div class="wt-fact-label ut">Birth of a son</div></th><td>2 February 1930</td></tr>
</tbody></table></div>`;
const listHtml=`<!doctype html><html lang="en" data-bs-theme="light">${head}<body class="wt-global potts-list-page"><main><table id="people" class="table" ${attributes}><thead><tr><th>Name</th></tr></thead><tbody>${Array.from({length:25},(_,i)=>'<tr><td>Example '+String(i+1).padStart(2,'0')+'</td></tr>').join('')}</tbody></table></main><script src="/vendor.js"></script><script>$('#people').DataTable({pageLength:10});</script></body></html>`;
const server=createServer(async (req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(assets[pathname]){const [file,type]=assets[pathname];res.writeHead(200,{'content-type':type});res.end(await readFile(file));return;}
  if(pathname==='/ajax/media'){mediaRequests++;await new Promise(r=>setTimeout(r,900));res.writeHead(200,{'content-type':'text/html'});res.end('<div id="media-result">Media loaded</div><script>window.mediaInitialised=(window.mediaInitialised||0)+1;</script>');return;}
  if(pathname==='/ajax/facts'){factRequests++;await new Promise(r=>setTimeout(r,200));if(factRequests===1){res.writeHead(503);res.end('Do not display raw 503 response');}else{res.writeHead(200,{'content-type':'text/html'});res.end(facts);}return;}
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(pathname==='/list'?listHtml:tabHtml);
 }catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/tree/Example/individual/I1/Example');
 await page.locator('#bio.active').waitFor({state:'visible'});
 await page.getByRole('button',{name:'Names and personal details'}).click();
 await page.locator('#details.show').waitFor({state:'visible'});
 await page.getByRole('tab',{name:'Media',exact:true}).click();
 await page.locator('#media[aria-busy="true"] .potts-tab-load-status').waitFor({state:'visible'});
 assert.ok((await page.locator('#media .potts-tab-load-status').innerText()).includes('Laden'));
 await page.getByRole('tab',{name:'Bio',exact:true}).click();
 await page.locator('#bio.active').waitFor({state:'visible'});
 await new Promise(r=>setTimeout(r,1100));
 assert.equal(await page.locator('#media-result').count(),0,'hidden tab remains uninitialised');
 assert.equal(mediaRequests,1,'one request while switching away');
 await page.getByRole('tab',{name:'Media',exact:true}).click();
 await page.locator('#media-result').waitFor({state:'visible'});
 assert.equal(mediaRequests,1);
 assert.equal(await page.evaluate(()=>window.mediaInitialised),1);
 assert.equal(await page.locator('#media').getAttribute('aria-busy'),null);
 await page.getByRole('tab',{name:'Facts',exact:true}).click();
 await page.getByRole('button',{name:'Erneut versuchen'}).waitFor({state:'visible'});
 assert.ok((await page.locator('#personal_facts').innerText()).includes('Inhalt konnte nicht geladen werden.'));
 assert.ok(!(await page.locator('#personal_facts').innerText()).includes('raw 503'));
 await page.getByRole('button',{name:'Erneut versuchen'}).click();
 await page.locator('#birth').waitFor({state:'visible'});
 await page.locator('#birth .potts-responsive-fact-start').waitFor({state:'visible'});
 assert.equal(factRequests,2);
 assert.equal(await page.locator('#birth .edit-fact').isVisible(),true);
 assert.equal(await page.locator('#birth .copy-fact').isVisible(),true);
 assert.equal(await page.locator('#nested .potts-responsive-fact-tile').count(),0);
 assert.equal(await page.locator('#relative').isVisible(),false);
 await page.locator('#show-relatives-facts').check();
 await page.locator('#relative').waitFor({state:'visible'});
 assert.equal(await page.locator('#relative .wt-fact-label').count(),1);
 for (const [id,expected] of [['dutch-fact','Voeg een feit/gebeurtenis toe'],['mixed-case','DNA-test (mtDNA)'],['military','Military service']]) {
   const panel=page.locator('#'+id+' .potts-event-title-text');
   await panel.waitFor({state:'visible'});
   assert.equal(await panel.innerText(),expected,'Preserve original label for '+id);
   assert.equal(await page.locator('#'+id+' [data-potts-fact-title]').getAttribute('data-potts-fact-title'),expected);
 }
 assert.equal(await page.locator('#dutch-fact select').isVisible(),true);
 // Trigger another enhancement pass and verify titles are still unchanged.
 await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
 await page.waitForTimeout(500);
 assert.equal(await page.locator('#dutch-fact .potts-event-title-text').innerText(),'Voeg een feit/gebeurtenis toe');
 assert.equal(await page.locator('#mixed-case .potts-event-title-text').innerText(),'DNA-test (mtDNA)');
 assert.equal(await page.locator('#military .potts-modern-fact-icon').getAttribute('data-potts-icon'),'fact-military');
 assert.deepEqual(errors,[]);
 console.log('PASS AJAX loading, fast tab switching, HTTP error and retry, facts and edit controls');
 await page.goto(base+'/list');
 const filter=page.locator('.dt-search'),table=page.locator('#people'),paging=page.locator('.dt-paging');
 await paging.waitFor({state:'visible'});
 assert.ok((await filter.boundingBox()).y<(await table.boundingBox()).y,'filter above table');
 assert.ok((await paging.boundingBox()).y>(await table.boundingBox()).y+(await table.boundingBox()).height-1,'pagination below table');
 // DataTables supplies a localised aria-label (e.g. Page 2); the native button index is zero-based.
 await paging.locator('[data-dt-idx="1"]').click();
 assert.ok((await table.innerText()).includes('Example 11'),'pagination preserves next-page functionality');
 assert.equal(await table.locator('tbody tr').count(),10);
 console.log('PASS actual webtrees DataTables filter and bottom paging');
 await page.close();
}finally{
 if(browser)await browser.close();
 server.closeAllConnections();
 await new Promise(r=>server.close(r));
}
