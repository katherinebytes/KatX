const { chromium, executablePath, extensionId } = require('./browser-runtime.cjs');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const extension = path.resolve(__dirname, '../extension');
const id = extensionId(extension);
const origin = `chrome-extension://${id}`;
const artifacts = path.join(__dirname, 'artifacts');
const legacyStill = process.env.LEGACY_STILL_DIR;
const legacyOpenPages = process.env.LEGACY_OPEN_PAGES_JS;
const maxWait = 10000;

async function launch(profile, directory) {
  const downloadsPath = path.join(path.dirname(profile), 'downloads');
  await fs.mkdir(path.join(profile, 'Default'), { recursive: true });
  await fs.mkdir(downloadsPath);
  await fs.writeFile(path.join(profile, 'Default', 'Preferences'), JSON.stringify({
    download: { default_directory: downloadsPath },
  }));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath, downloadsPath, headless: true, viewport: { width: 1360, height: 900 },
    ignoreDefaultArgs: ['--disable-extensions'],
    args: [
      `--load-extension=${directory}`,
      '--enable-unsafe-extension-debugging',
    ],
  });
  context.setDefaultTimeout(maxWait);
  return context;
}

async function openPage(context, url) {
  const page = await context.newPage();
  await page.goto(url);
  return page;
}

async function wallpaperReady(page) {
  await page.waitForFunction(() => document.getElementById('storageStatus')?.textContent === 'Protected extension storage');
}

async function upgradeStill(context, scratch) {
  assert.equal(extensionId(legacyStill), id);
  const still = await openPage(context, `${origin}/newtab.html`);
  await wallpaperReady(still);
  assert.equal(await still.title(), 'Still');
  const originals = ['#ff7533', '#324f39', '#204971'].map(color =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6"><rect width="10" height="6" fill="${color}"/></svg>`);
  const hashes = originals.map(svg => createHash('sha256').update(svg).digest('hex'));
  const order = [hashes[0], hashes[2], hashes[1]];
  const previousSettings = { mode: 'sequential', fit: 'contain', slideshow: false, minDelay: 12, maxDelay: 26, effect: 'wipe', duration: 1.4, hdr: false };
  const backup = await still.evaluate(async ({ originals, hashes, previousSettings }) => {
    const vault = await import('./db.js');
    const images = originals.map((svg, index) => {
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      return { id: hashes[index], name: `Original ${index + 1}.svg`, size: blob.size, type: blob.type, width: 10, height: 6, blob };
    });
    await vault.addImages(images);
    await vault.moveImage(hashes[2], -1);
    await vault.saveSettings(previousSettings);
    await vault.setCursor(hashes[0]);
    return Array.from(new Uint8Array(await (await vault.makeBackup()).arrayBuffer()));
  }, { originals, hashes, previousSettings });
  await still.close();

  const browser = await context.browser().newBrowserCDPSession();
  assert.equal((await browser.send('Extensions.loadUnpacked', { path: extension })).id, id);
  const fromNewTab = await openPage(context, 'chrome://newtab/');
  await wallpaperReady(fromNewTab);
  assert.equal(await fromNewTab.title(), 'Still · KatX');
  assert.equal(await fromNewTab.locator('.tile.selected').getAttribute('data-id'), hashes[2]);
  const vault = await fromNewTab.evaluate(async () => {
    const db = await import('./db.js');
    const images = await db.listImages();
    return {
      images: images.map(image => image.id),
      checksums: await Promise.all(images.map(async image => db.digest(await db.getAsset(image.id)))),
      settings: await db.getSettings(),
    };
  });
  assert.deepEqual(vault, { images: order, checksums: order, settings: previousSettings });
  assert.equal(await fromNewTab.locator('#fit').evaluate(select => select.value), 'contain');
  assert.equal(await fromNewTab.locator('#effect').evaluate(select => select.value), 'wipe');
  assert.equal(await fromNewTab.locator('.wallpaper').evaluate(image => image.style.objectFit), 'contain');
  assert.match(await fromNewTab.locator('#hdrStatus').textContent(), /Standard brightness/);

  const backupPath = path.join(scratch, 'original-still.still');
  await fs.writeFile(backupPath, Buffer.from(backup));
  await fromNewTab.evaluate(async hash => (await import('./db.js')).removeImage(hash), hashes[1]);
  await fromNewTab.locator('#backupFile').setInputFiles(backupPath);
  await fromNewTab.waitForFunction(() => document.querySelector('#notice').textContent.startsWith('Backup restored'));
  assert.equal(await fromNewTab.evaluate(async hash => {
    const db = await import('./db.js');
    return db.digest(await db.getAsset(hash));
  }, hashes[1]), hashes[1]);
  console.log('PASS same-ID upgrade in Chrome preserves originals, order, settings and cursor; old .still backup restores');
  await fromNewTab.close();
}

function fixture(req, res) {
  if (req.url === '/fixture-icon.png') {
    res.setHeader('Content-Type', 'image/png');
    res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNQzftIEmIY1TCqYfhqAAB5z4QQklNPrwAAAABJRU5ErkJggg==', 'base64'));
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.url === '/veil' || req.url === '/frame') {
    res.end(`<!doctype html><title>Veil fixture</title>
      <script>
        window.cancelled = [];
        window.addEventListener('contextmenu', e => { cancelled.push(e.target.id); e.preventDefault(); }, true);
      </script>
      <p id="masked">A se<strong>cr</strong>et in the open.</p>
      <input disabled id="field" value="secret name">
      <img id="image" alt="Fixture" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">
      <div id="ordinary">Ordinary context menu</div>
      ${req.url === '/veil' ? `<iframe src="/frame" id="child"></iframe>
        <iframe src="about:blank" id="blank" onload="this.contentDocument.body.textContent='blank secret'"></iframe>` : ''}`);
  } else {
    const icon = req.headers.host.startsWith('localhost:')
      ? 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
      : '/fixture-icon.png';
    res.end(`<!doctype html><title>Tab export fixture</title><link rel="icon" href="${icon}">`);
  }
}

async function exerciseVeil(context, base) {
  const popup = await openPage(context, `${origin}/popup.html`);
  const { width, height } = await popup.locator('html').boundingBox();
  assert.equal(width, 420);
  assert(height >= 160 && height <= 560, 'Popup should size to its content within the height cap');
  await popup.getByRole('button', { name: 'Veil', exact: true }).click();
  assert.equal(await popup.evaluate(() => typeof navigator.locks.request), 'function');
  const commands = await popup.evaluate(() => chrome.commands.getAll());
  assert(commands.some(command => command.name === 'export-open-pages' && command.description === 'Download open tab URLs'));
  const page = await openPage(context, `${base}/veil`);
  await popup.locator('#word-input').fill('secret, Secret, ending');
  await popup.getByRole('button', { name: 'Add words' }).click();
  await page.waitForFunction(() => document.querySelectorAll('#masked [data-veil-hidden]').length === 3);
  await page.frameLocator('#child').locator('#masked [data-veil-hidden]').first().waitFor();
  await page.frameLocator('#blank').locator('[data-veil-hidden]').waitFor();
  await page.locator('#field[data-veil-field]').waitFor();
  assert.equal(await page.locator('#field').inputValue(), 'secret name');
  const cover = await page.locator('#masked [data-veil-hidden]').first().elementHandle();
  await page.locator('#masked').evaluate(element => element.append(' Another secret.'));
  await page.waitForFunction(() => document.querySelectorAll('#masked [data-veil-hidden]').length === 4);
  assert(await cover.evaluate(element => element === document.querySelector('#masked [data-veil-hidden]') && element.getAnimations().length > 0));
  await page.locator('#masked [data-veil-hidden]').first().press('Enter');
  assert.equal(await page.locator('#masked [data-veil-hidden]').count(), 1);
  const menuResult = await page.evaluate(() => {
    function openMenu(id) {
      return document.getElementById(id).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
    }
    return { image: openMenu('image'), ordinary: openMenu('ordinary'), cancelled };
  });
  assert.deepEqual(menuResult, { image: true, ordinary: false, cancelled: ['ordinary'] });

  const secondView = await openPage(context, `${origin}/popup.html`);
  await secondView.getByRole('button', { name: 'Veil', exact: true }).click();
  await popup.locator('#word-input').fill('first update');
  await secondView.locator('#word-input').fill('second update');
  await Promise.all([popup.locator('#add-form').evaluate(form => form.requestSubmit()), secondView.locator('#add-form').evaluate(form => form.requestSubmit())]);
  await secondView.waitForFunction(() => document.querySelectorAll('.chip').length === 4);
  await secondView.locator('#transfer summary').click();
  await secondView.locator('#legacy-settings').fill('{"words":[3],"enabled":false}');
  await secondView.getByRole('button', { name: 'Review import' }).click();
  assert.match(await secondView.locator('#import-review').textContent(), /original Veil settings/);
  assert.equal(await secondView.locator('#confirm-import').isVisible(), false);
  await secondView.locator('#legacy-settings').fill('{"words":["secret","original phrase"],"enabled":false}');
  await secondView.getByRole('button', { name: 'Review import' }).click();
  await secondView.getByRole('button', { name: 'Merge and apply' }).click();
  await popup.waitForFunction(() => document.querySelectorAll('.chip').length === 5 && !document.getElementById('enabled').checked);
  await page.waitForFunction(() => !document.querySelector('[data-veil-token], [data-veil-field]'));
  await page.frameLocator('#child').locator('[data-veil-hidden]').first().waitFor({ state: 'detached' });
  assert(await page.locator('#image').evaluate(image => image.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))));
  await secondView.close();
  console.log('PASS installed Veil scripts, same-origin and about:blank frames, keyboard reveal, stable particles, image menus, concurrent edits and migration');
  return popup;
}

async function legacyDownload(tabs) {
  if (!legacyOpenPages) {
    const { exportText, filename } = await import('../extension/open-pages.js');
    return {
      url: 'data:text/plain;charset=utf-8,' + encodeURIComponent(exportText(tabs)),
      filename: filename(), saveAs: false, conflictAction: 'uniquify',
    };
  }
  let run;
  let download;
  vm.runInNewContext(await fs.readFile(legacyOpenPages, 'utf8'), {
    URL, console,
    chrome: {
      tabs: { query: async () => tabs },
      downloads: { download: async options => { download = options; } },
      action: { onClicked: { addListener: listener => { run = listener; } }, setBadgeText: async () => {}, setTitle: async () => {} },
    },
  });
  await run();
  return { ...download, saveAs: false };
}

async function exerciseExport(context, popup, drawer, base, scratch) {
  await popup.getByRole('button', { name: 'Tabs', exact: true }).click();
  await openPage(context, `${base}/alpha`);
  await popup.evaluate(url => chrome.windows.create({ url: [url + '/alpha', url.replace('127.0.0.1', 'localhost') + '/beta'] }), base);
  await openPage(context, 'chrome://version/');
  const local = path.join(scratch, 'local fixture.html');
  await fs.writeFile(local, '<!doctype html><title>Local export fixture</title>');
  const localUrl = pathToFileURL(local).href;
  await openPage(context, localUrl);
  const tabs = await popup.evaluate(() => chrome.tabs.query({}));
  assert.equal(tabs.filter(tab => tab.url === `${base}/alpha`).length, 2);
  assert(tabs.some(tab => tab.url === 'chrome://version/'));
  assert(tabs.some(tab => tab.url === localUrl));
  assert(new Set(tabs.map(tab => tab.windowId)).size >= 2);
  const expected = await legacyDownload(tabs);

  const worker = context.serviceWorkers().find(worker => worker.url() === `${origin}/background.js`);
  assert(worker);
  await worker.evaluate(() => {
    globalThis.originalDownload = chrome.downloads.download;
    chrome.downloads.download = options => {
      globalThis.exportOptions = options;
      return globalThis.originalDownload(options);
    };
  });
  // Headless CDP allows file writes without the system Save As dialog.
  const cdp = await context.browser().newBrowserCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(scratch, 'downloads') });
  await popup.getByRole('button', { name: 'Download tab URLs' }).click();
  let saved;
  for (const deadline = Date.now() + maxWait; !saved && Date.now() < deadline;) {
    [saved] = await popup.evaluate(() => chrome.downloads.search({ state: 'complete' }));
    if (!saved) await delay(100);
  }
  assert(saved, 'No completed file in Chrome’s download history');
  assert.deepEqual(await worker.evaluate(() => globalThis.exportOptions), expected);
  const savedPath = await fs.realpath(saved.filename);
  assert(savedPath.startsWith(await fs.realpath(path.join(scratch, 'downloads')) + path.sep));
  assert.deepEqual(await fs.readFile(savedPath),
    Buffer.from(decodeURIComponent(expected.url.slice(expected.url.indexOf(',') + 1))));
  await popup.waitForFunction(() => document.querySelector('[data-export-status]').textContent === 'Download started.');
  console.log('PASS popup downloads across two Chrome windows; Chrome API options and saved text match legacy output');

  await worker.evaluate(() => {
    chrome.downloads.download = async () => { throw new Error('Simulated write failure'); };
  });
  await popup.getByRole('button', { name: 'Download tab URLs' }).click();
  await popup.waitForFunction(() => document.querySelector('[data-export-status]').textContent.includes('Simulated write failure'));
  assert.equal(await popup.evaluate(() => chrome.action.getBadgeText({})), '!');
  await worker.evaluate(() => { chrome.downloads.download = globalThis.originalDownload; });
  await drawer.getByRole('button', { name: 'Download tab URLs' }).click();
  await drawer.waitForFunction(() => document.querySelector('[data-export-status]').textContent === 'Download started.');
  assert.equal(await popup.evaluate(() => chrome.action.getBadgeText({})), '');
  console.log('PASS popup and toolbar show errors and clear them after retry');
}

async function exerciseNavigation(context, popup) {
  await popup.setViewportSize({ width: 392, height: 590 });
  await popup.screenshot({ path: path.join(artifacts, 'katx-popup.png'), fullPage: true, animations: 'disabled' });
  const opened = context.waitForEvent('page');
  await popup.getByRole('button', { name: /Wallpapers/ }).click();
  const settings = await opened;
  await wallpaperReady(settings);
  assert.equal(settings.url(), `${origin}/newtab.html#wallpaper-settings`);
  assert.equal(await settings.locator('#panel').getAttribute('inert'), null);
  await settings.locator('#panel').waitFor({ state: 'visible' });
  await settings.waitForFunction(() => ['mode', 'fit', 'effect'].every(id => document.getElementById(id).displayText));
  await settings.screenshot({ path: path.join(artifacts, 'katx-wallpaper-settings.png'), animations: 'disabled' });
  const newVeil = context.waitForEvent('page');
  await settings.getByRole('link', { name: 'Manage Veil' }).click();
  const veil = await newVeil;
  await veil.waitForFunction(() => document.querySelectorAll('.chip').length === 5);
  await veil.close();
  await settings.bringToFront();
  await settings.keyboard.press('Escape');
  await settings.locator('#panel').waitFor({ state: 'hidden' });
  await settings.keyboard.press('s');
  assert.equal(await settings.locator('#panel').getAttribute('inert'), null);
  console.log('PASS popup and drawer cross-navigation, shared Veil state, keyboard open and close');
  return settings;
}

async function exerciseTabManager(controller, base) {
  const sourceWindowId = await controller.evaluate(async base => {
    const win = await chrome.windows.create({ url: [base + '/first', base + '/second'] });
    return win.id;
  }, base);
  // Exercise popup controls on an extension page in a normal browser window.
  const manager = controller;
  assert.equal(await manager.evaluate(() => chrome.action.getPopup({})), origin + '/popup.html');
  const domain = manager.getByRole('button', { name: /^Switch to 127\.0\.0\.1/ });
  await domain.waitFor();
  assert.equal(await domain.getAttribute('aria-expanded'), null);
  assert.equal(await manager.locator('#tabs-view').isVisible(), true);
  assert.equal(await manager.getByRole('button', { name: 'Download tab URLs' }).isVisible(), true);
  assert.equal(await manager.locator('#tab-sort').inputValue(), 'count');
  // Sample a distinctive pixel so Chrome's generic fallback icon can't pass.
  await manager.waitForFunction(() => {
    const icon = document.querySelector('[aria-label^="Switch to 127.0.0.1"] img');
    if (!icon?.complete || !icon.naturalWidth || !icon.src.includes('/_favicon/')) return false;
    const context = document.createElement('canvas').getContext('2d');
    context.drawImage(icon, 0, 0);
    const [r, g, b] = context.getImageData(8, 8, 1, 1).data;
    return r === 37 && g === 110 && b === 241;
  });
  await manager.waitForFunction(async () => {
    const tab = (await chrome.tabs.query({})).find(item => item.favIconUrl?.startsWith('data:image/gif'));
    return tab && [...document.querySelectorAll('.domain-symbol img')].some(img => img.src === tab.favIconUrl && img.complete && img.naturalWidth > 0);
  });
  await manager.locator('#tab-sort').selectOption('browser');
  await manager.reload();
  assert.equal(await manager.locator('#tab-sort').inputValue(), 'browser');
  await manager.locator('#tab-sort').selectOption('count');
  await manager.locator('#tab-search').fill('second');
  const close = manager.getByRole('button', { name: /Close all .* tabs from 127\.0\.0\.1/ });
  assert.equal(await close.textContent(), '×');
  await manager.bringToFront();
  await close.hover();
  // Tab events can replace the entire list between hovering and reading its style.
  await manager.waitForFunction(() => {
    const current = document.querySelector('.close-domain:hover[aria-label$="from 127.0.0.1"]');
    return current && getComputedStyle(current).color === 'rgb(161, 39, 38)';
  });
  await close.click();
  await manager.waitForFunction(() => !document.querySelector('#domain-list').textContent.includes('127.0.0.1'));
  assert.equal(manager.isClosed(), false);
  assert.equal((await manager.evaluate(id => chrome.tabs.query({ windowId: id }).catch(() => []), sourceWindowId)).length, 0);
  await manager.locator('#tab-search').fill('');
  assert.equal(await manager.locator('#tab-sort').inputValue(), 'count');
  await manager.setViewportSize({ width: 440, height: 620 });
  await manager.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await manager.screenshot({ path: path.join(artifacts, 'katx-tabs.png'), animations: 'disabled' });
  await manager.close();
  console.log('PASS tab manager renders cached and embedded favicons, sorts, searches, and closes grouped tabs');
}

(async () => {
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'katx-integration-'));
  const server = http.createServer(fixture);
  let context;
  try {
    await fs.mkdir(artifacts, { recursive: true });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    context = await launch(path.join(scratch, 'profile'), legacyStill || extension);
    const errors = [];
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    if (legacyStill) await upgradeStill(context, scratch);
    const popup = await exerciseVeil(context, base);
    const drawer = await exerciseNavigation(context, popup);
    await exerciseExport(context, popup, drawer, base, scratch);
    await exerciseTabManager(popup, base);
    assert.deepEqual(errors, []);
  } finally {
    await context?.close();
    server.close();
    await fs.rm(scratch, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
