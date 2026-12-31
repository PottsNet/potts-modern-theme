import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const root = process.cwd(), core = process.env.WEBTREES_DIST || '/tmp/webtrees';
const assets = {
  '/vendor.js': [core + '/public/js/vendor.min.js', 'text/javascript'],
  '/vendor.css': [core + '/public/css/vendor.min.css', 'text/css'],
  '/foundation.css': [root + '/resources/css/foundation.min.css', 'text/css'],
  '/theme.css': [root + '/resources/css/theme.css', 'text/css'],
  '/dark.css': [root + '/resources/css/appearance-dark.generated.css', 'text/css'],
  '/theme.js': [root + '/resources/js/theme.js', 'text/javascript'],
  '/alpha9.js': [root + '/resources/js/alpha9-fixes.js', 'text/javascript'],
};

function fixture(url) {
  const lang = url.searchParams.get('lang') || 'en';
  const signedIn = url.searchParams.has('member');
  const dashboard = url.pathname.includes('my-page');
  const labels = {
    en: ['Welcome to the tree', 'Favorites', 'Individuals', 'Save'],
    is: ['Velkomin', 'Uppáhald', 'Einstaklingar', 'Vista'],
    ca: ['Benvinguts', 'Preferits', 'Individus', 'Desa'],
  }[lang];
  const type = dashboard ? 'user-favorites' : 'tree-favorites';
  // The native favorites view uses chart-box.phtml, including the
  // position-static trigger, inline position and overflow-hidden person box.
  const favorites = `<div class="card mb-4 wt-block wt-block-${type}" id="favorites">
    <div class="card-header wt-block-header">${labels[1]}</div>
    <div class="card-body wt-block-content">
      <div class="pt-2"><div class="wt-chart-box wt-chart-box-f overflow-hidden" data-wt-chart-xref="I1" data-tree="Example">
        <div class="wt-chart-box-extra d-print-none float-end ms-1">
          <div class="dropdown position-static wt-chart-box-links">
            <a class="wt-chart-box-icon" href="#" role="button" id="chart-box-menu-1" data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false" title="Links">Links</a>
            <div class="dropdown-menu dropdown-menu-end wt-chart-box-dropdown wt-chart-box-links-dropdown" style="position: inherit" aria-labelledby="#chart-box-menu-1">
              <a href="#family" class="dropdown-item p-1"><strong>Family</strong></a>
              ${Array.from({length: 16}, (_, i) => '<a class="dropdown-item p-1" href="#relative-' + (i + 1) + '">Relative ' + (i + 1) + '</a>').join('')}
            </div>
          </div>
        </div>
        <div class="wt-chart-box-name"><a href="#person">Example Person</a></div>
        <div class="wt-chart-box-lifespan">1900–1980</div>
      </div></div>
      ${signedIn ? `<div class="modal fade" id="favorite-form-1"><div class="modal-dialog"><div class="modal-content">
        <form method="post" action="/module/favorites/AddFavorite"><input name="title"><textarea name="note"></textarea><button type="submit">${labels[3]}</button></form>
      </div></div></div>` : ''}
    </div>
  </div>`;
  const neighbour = `<div class="card wt-block mb-4" id="neighbour"><div class="card-header wt-block-header">${labels[2]}</div>
    <div class="card-body wt-block-content"><table class="table wt-table-individual"><tbody><tr><td>Example</td></tr></tbody></table></div></div>`;
  const content = dashboard ? `<div class="wt-blocks-page"><div class="row"><div class="col-md-8">${favorites}${neighbour}</div></div></div>` :
    `<div class="potts-homepage" data-potts-homepage data-potts-hero-integration="0">
      <div class="potts-home-blocks"><div class="row potts-home-columns potts-home-columns-split">
        <div class="col-md-8 wt-main-blocks potts-home-main-column">${favorites}${neighbour}</div>
        <div class="col-md-4 wt-side-blocks potts-home-side-column"><div class="card wt-block"><div class="card-header wt-block-header">${labels[0]}</div><div class="card-body">Example tree</div></div></div>
      </div></div>
    </div>`;
  return `<!doctype html><html lang="${lang}" dir="ltr" data-bs-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/vendor.css"><link rel="stylesheet" href="/foundation.css"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/dark.css">
    </head><body class="potts-modern wt-global wt-route-${dashboard ? 'UserPage' : 'TreePage'}">
    <main class="wt-page-content" id="content">${content}</main>
    <script src="/vendor.js"></script><script>document.addEventListener('click', e => {const a=e.target.closest('a[href^="#relative-"]');if(a){e.preventDefault();document.body.dataset.selectedRelative=a.textContent;}});</script>
    <script src="/alpha9.js"></script><script src="/theme.js"></script></body></html>`;
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (assets[url.pathname]) {
      const [file, type] = assets[url.pathname];
      res.writeHead(200, {'content-type': type});
      res.end(await readFile(file));
    } else {
      res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
      res.end(fixture(url));
    }
  } catch (error) {
    res.writeHead(500); res.end(String(error));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({headless: true});
  for (const {lang, member, width, dashboard} of [
    {lang: 'en', member: true, width: 1280},
    {lang: 'is', member: true, width: 1280},
    {lang: 'ca', member: true, width: 390},
    {lang: 'is', member: false, width: 390},
    {lang: 'en', member: true, width: 1280, dashboard: true},
  ]) {
    const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + (dashboard ? '/tree/Example/my-page' : '/tree/Example') + '?lang=' + lang + (member ? '&member=1' : ''));
    await page.locator(dashboard ? 'body.potts-dashboard-page' : 'body.potts-home-page').waitFor();
    await page.waitForFunction(() => document.querySelector('body').classList.contains('potts-modern'));
    if (!dashboard) {
      const layout = await page.evaluate(() => {
        const main = document.querySelector('main');
        const heading = document.querySelector('#favorites .card-header');
        const card = document.querySelector('#favorites');
        const columns = document.querySelector('.potts-home-columns');
        return {
          pageClasses: document.body.className, contentClasses: main.className,
          display: getComputedStyle(columns).display,
          cardCount: document.querySelectorAll('.potts-home-blocks > .potts-home-columns > div > .wt-block').length,
          radius: getComputedStyle(heading).borderTopLeftRadius,
          cardRadius: getComputedStyle(card).borderTopLeftRadius,
        };
      });
      assert.match(layout.pageClasses, /potts-home-page/);
      assert.doesNotMatch(layout.pageClasses, /potts-(?:edit|dashboard|structured|list|utility)-page/);
      assert.doesNotMatch(layout.contentClasses, /potts-(?:edit|dashboard|structured|utility)-content/);
      assert.equal(layout.display, 'grid');
      assert.equal(layout.cardCount, 3);
      assert.equal(layout.radius, layout.cardRadius);
      assert.notEqual(layout.radius, '0px');
    }
    const card = page.locator('#favorites');
    const person = card.locator('.wt-chart-box');
    const neighbour = page.locator('#neighbour');
    assert.equal(await card.evaluate(el => getComputedStyle(el).overflowX), 'hidden');
    assert.equal(await person.evaluate(el => getComputedStyle(el).overflowX), 'hidden');
    await page.locator('#chart-box-menu-1').click();
    const menu = card.locator('.wt-chart-box-links-dropdown.show');
    await menu.waitFor({state: 'visible'});
    assert.equal(await card.evaluate(el => getComputedStyle(el).overflowX), 'visible');
    assert.equal(await person.evaluate(el => getComputedStyle(el).overflowX), 'visible');
    assert.equal(await neighbour.evaluate(el => getComputedStyle(el).overflowX), 'hidden');
    assert.equal(await menu.locator('a.dropdown-item').count(), 17);
    // Last relative must be reachable even if the menu extends beyond its
    // card and is taller than the available viewport. Clicking also exercises
    // actual hit-testing (including sibling card stacking), not just CSS.
    await menu.getByText('Relative 16', {exact: true}).click();
    assert.equal(await page.locator('body').getAttribute('data-selected-relative'), 'Relative 16');
    await menu.waitFor({state: 'hidden'});
    assert.equal(await card.evaluate(el => getComputedStyle(el).overflowX), 'hidden');
    assert.equal(await person.evaluate(el => getComputedStyle(el).overflowX), 'hidden');
    assert.deepEqual(errors, []);
    console.log('PASS', {lang, member, width, dashboard: Boolean(dashboard)});
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
