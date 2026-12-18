const { chromium, executablePath } = require('./browser-runtime.cjs');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const artifacts = path.join(__dirname, 'artifacts');
const source = file => fs.readFileSync(path.join(root, 'extension', file), 'utf8');
async function mock(page, words) {
  await page.evaluate(words => {
    const listeners = [];
    Object.defineProperty(navigator, 'locks', { value: { request: async (_name, work) => work() } });
    window.chrome = { storage: { onChanged: { addListener: fn => listeners.push(fn) }, local: {
      get: async () => ({ settings: structuredClone(window.testSettings) }),
      set: async ({ settings }) => {
        window.testSettings = structuredClone(settings);
        listeners.forEach(fn => fn({ settings: { newValue: settings } }, 'local'));
      }
    } } };
    window.testSettings = { words, enabled: true };
  }, words);
}
(async () => {
  fs.mkdirSync(artifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<style>body{font:18px/1.6 Arial;margin:40px}p{width:310px}a{color:blue}</style>
      <h1>Veil browser fixture</h1><p id="plain">A secret appears. SECRET too, but secretary stays. Here is a long paragraph with a big secret that wraps gracefully across lines.</p>
      <p id="split">A se<em>cr</em>et and <b>big</b> secret.</p>
      <p id="link"><a href="#followed">secret</a></p>
      <p id="dynamic">Nothing here yet.</p><div contenteditable="true" id="edit">secret</div><pre>secret</pre><input value="secret">
      <input id="disabled" disabled value="a secret name"><input id="readonly" readonly value="secret"><p id="neighbor">Some text <span id="marker">after</span> secret.</p>`);
    const before = await page.locator('#plain').boundingBox();
    const marker = await page.locator('#marker').boundingBox();
    await mock(page, ['secret', 'big secret']);
    await page.addStyleTag({ content: source('veil/content.css') });
    await page.addScriptTag({ content: source('veil/matcher.js') });
    await page.addScriptTag({ content: source('veil/content.js') });
    await page.addScriptTag({ content: source('veil/fields.js') });
    await page.waitForFunction(() => document.querySelectorAll('#plain [data-veil-hidden]').length === 3);
    assert.deepEqual(await page.locator('#plain').boundingBox(), before, 'paragraph dimensions unchanged');
    assert.deepEqual(await page.locator('#marker').boundingBox(), marker, 'neighbor position unchanged');
    assert.equal(await page.locator('#edit [data-veil-token], pre [data-veil-token]').count(), 0);
    assert.equal(await page.locator('#split [data-veil-hidden]').count(), 5, 'split words and phrases masked');
    await page.locator('#split [data-veil-hidden]').first().click();
    assert.equal(await page.locator('#split [data-veil-hidden]').count(), 2, 'all pieces of split word reveal');
    await page.locator('#link [data-veil-hidden]').click();
    assert.equal(new URL(page.url()).hash, '', 'reveal does not follow link');
    await page.locator('#link a').click();
    assert.equal(new URL(page.url()).hash, '#followed', 'second click follows link');
    await page.locator('#plain [data-veil-hidden]').first().focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#plain [data-veil-hidden]').count(), 2, 'keyboard reveal');
    const originalCover = await page.locator('#neighbor [data-veil-hidden]').elementHandle();
    await page.evaluate(() => document.querySelector('#neighbor').append(' Another secret.'));
    await page.waitForFunction(() => document.querySelectorAll('#neighbor [data-veil-hidden]').length === 2);
    assert.equal(await originalCover.evaluate(el => el === document.querySelector('#neighbor [data-veil-hidden]')), true,
      'a nearby update keeps the original cover and its animation');
    assert.equal(await originalCover.evaluate(el => {
      const [animation] = el.getAnimations();
      animation.pause();
      animation.currentTime = 10000;
      const position = getComputedStyle(el).backgroundPosition;
      animation.currentTime += 1000;
      const moved = getComputedStyle(el).backgroundPosition !== position;
      animation.play();
      return moved;
    }), true, 'particles move on page covers');
    await page.evaluate(() => { document.querySelector('#dynamic').textContent = 'A new secret'; });
    await page.waitForFunction(() => !!document.querySelector('#dynamic [data-veil-hidden]'));
    await page.evaluate(() => { document.querySelector('#dynamic [data-veil-token]').textContent = 'public'; });
    await page.waitForFunction(() => !document.querySelector('#dynamic [data-veil-token]'));
    await page.evaluate(() => { document.querySelector('#dynamic').textContent = 'secret'; });
    await page.waitForFunction(() => !!document.querySelector('#dynamic [data-veil-hidden]'));
    await page.evaluate(() => { document.querySelector('#dynamic').setAttribute('contenteditable', 'true'); });
    await page.waitForFunction(() => !document.querySelector('#dynamic [data-veil-token]'));
    assert.equal(await page.locator('#plain [data-veil-hidden]').count(), 2, 'unrelated changes preserve reveals');
    await page.evaluate(() => chrome.storage.local.set({ settings: { words: ['secret'], enabled: false } }));
    await page.waitForFunction(() => !document.querySelector('[data-veil-token]'));
    await page.evaluate(() => chrome.storage.local.set({ settings: { words: ['secretary'], enabled: true } }));
    await page.waitForFunction(() => document.querySelector('#plain [data-veil-token]')?.textContent === 'secretary');
    assert.equal(await page.locator('[data-veil-token]').count(), 1, 'blocklist replaces previous matches');
    await page.evaluate(() => chrome.storage.local.set({ settings: { words: ['secret', 'big secret'], enabled: true } }));
    await page.waitForFunction(() => document.querySelectorAll('#plain [data-veil-hidden]').length === 3);
    await page.screenshot({ path: path.join(artifacts, 'veil-page.png') });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('[data-veil-hidden]').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.waitForFunction(() => document.querySelector('#disabled').hasAttribute('data-veil-field'));
    assert.equal(await page.locator('#disabled').inputValue(), 'a secret name', 'underlying value unchanged');
    await page.evaluate(() => { document.body.style.height = '2000px'; scrollTo(0, 150); });
    const coverPoint = await page.waitForFunction(() => {
      const field = document.querySelector('#disabled').getBoundingClientRect();
      const y = field.top + field.height / 2;
      for (let x = field.left; x < field.right; x++) {
        if (document.elementFromPoint(x, y)?.matches('[data-veil-ui]')) return { x, y };
      }
      return null;
    });
    const { x, y } = await coverPoint.jsonValue();
    await page.mouse.click(x, y);
    await page.waitForFunction(() => !document.querySelector('#disabled').hasAttribute('data-veil-field'));
    await page.evaluate(() => document.querySelector('#disabled').value = 'secret updated');
    await page.waitForFunction(() => document.querySelector('#disabled').hasAttribute('data-veil-field'));
    await page.evaluate(() => document.querySelector('#readonly').readOnly = false);
    await page.waitForFunction(() => !document.querySelector('#readonly').hasAttribute('data-veil-field'));
    await page.evaluate(() => chrome.storage.local.set({ settings: { words: ['secret'], enabled: false } }));
    await page.waitForFunction(() => !document.querySelector('[data-veil-field]'));
    console.log('PASS: disabled/read-only fields, reveal, value updates, editable transitions, pause');
    console.log('PASS: matching, split formatting, layout, links, keyboard, dynamic updates, editing, storage updates, reduced motion');
    const social = await browser.newPage();
    social.on('pageerror', error => errors.push(error.message));
    await social.setContent(`<style>
      body{font:16px Arial} button{font:inherit} .row{display:flex;gap:12px}
      .name{display:block;font-weight:bold;pointer-events:none} .handle{display:block}
    </style><button id="account" type="button"><span class="row"><span class="name">Katie</span><span class="handle">Account</span></span></button>
    <div id="role-account" role="button" tabindex="0"><span class="name">Katie</span><span class="handle">Account</span></div>
    <article id="tweet"><div data-testid="tweetText">A post by <span>Katie</span>.</div></article>
    <div contenteditable="true" role="textbox">Katie</div>`);
    await social.evaluate(() => {
      window.menuClicks = 0; window.menuDowns = 0;
      document.querySelector('#account').addEventListener('pointerdown', () => window.menuDowns++);
      document.querySelector('#account').addEventListener('click', () => window.menuClicks++);
    });
    await mock(social, ['Katie']);
    await social.addStyleTag({ content: source('veil/content.css') });
    await social.addScriptTag({ content: source('veil/matcher.js') });
    await social.addScriptTag({ content: source('veil/content.js') });
    await social.waitForFunction(() => !!document.querySelector('#tweet [data-veil-hidden]'));
    assert.equal(await social.locator('#account [data-veil-hidden]').count(), 1, 'native account button is masked');
    assert.equal(await social.locator('#role-account [data-veil-hidden]').count(), 1, 'CSS block spans have separate word boundaries');
    await social.locator('#account [data-veil-hidden]').click();
    assert.equal(await social.evaluate(() => window.menuClicks), 0, 'first click only reveals');
    assert.equal(await social.evaluate(() => window.menuDowns), 0, 'reveal does not trigger button pointer-down handlers');
    await social.locator('#account').click();
    assert.equal(await social.evaluate(() => window.menuClicks), 1, 'second click opens account menu');
    await social.evaluate(() => document.querySelector('#account .name').textContent = 'Katie updated');
    await social.waitForFunction(() => !!document.querySelector('#account [data-veil-hidden]'));
    await social.locator('#account [data-veil-hidden]').focus();
    await social.keyboard.press('Space');
    assert.equal(await social.evaluate(() => window.menuClicks), 1, 'keyboard reveal does not activate account button');
    await social.evaluate(() => {
      document.querySelector('#tweet').innerHTML = '<div data-testid="tweetText">New post: Katie</div>';
      const article = document.createElement('article'); article.id = 'new-post'; article.textContent = 'Katie posted again'; document.body.append(article);
    });
    await social.waitForFunction(() => !!document.querySelector('#new-post [data-veil-hidden]') && !!document.querySelector('#tweet [data-veil-hidden]'));
    assert.equal(await social.locator('[contenteditable] [data-veil-token]').count(), 0, 'composer remains editable');
    console.log('PASS: social account buttons, CSS layout boundaries, reveal/menu actions, feed recycling and insertion');
    const menuPage = await browser.newPage();
    await menuPage.addInitScript({ content: source('veil/image-menu.js') });
    await menuPage.goto('data:text/html,<img id="image" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="><div id="other">Other</div>');
    const result = await menuPage.evaluate(() => {
      let imageHandler = 0, pageHandler = 0, downHandler = 0;
      document.querySelector('#image').addEventListener('contextmenu', event => { imageHandler++; event.preventDefault(); });
      document.addEventListener('contextmenu', event => { pageHandler++; event.preventDefault(); });
      document.addEventListener('mousedown', () => downHandler++);
      const image = document.querySelector('#image');
      image.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 }));
      const imageAllowed = image.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
      const ordinaryAllowed = document.querySelector('#other').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
      const dynamic = document.createElement('img'); document.body.append(dynamic);
      const dynamicAllowed = dynamic.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
      return { imageHandler, pageHandler, downHandler, imageAllowed, ordinaryAllowed, dynamicAllowed };
    });
    assert.deepEqual(result, { imageHandler: 0, pageHandler: 1, downHandler: 0, imageAllowed: true, ordinaryAllowed: false, dynamicAllowed: true });
    console.log('PASS: native image menu survives page blockers, including dynamic images; ordinary page menus unaffected');
    const popup = await browser.newPage({ viewport: { width: 370, height: 650 }, deviceScaleFactor: 2 });
    popup.on('pageerror', error => errors.push(error.message));
    await popup.setContent(source('popup.html').replace('id="veil-view" aria-labelledby="veil-title" hidden', 'id="veil-view" aria-labelledby="veil-title"').replace(/<script[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, ''));
    await mock(popup, []);
    await popup.addStyleTag({ content: source('theme.css') });
    await popup.addStyleTag({ content: source('popup.css') });
    await popup.addScriptTag({ content: source('veil/matcher.js') });
    await popup.addScriptTag({ content: source('veil/popup.js') });
    assert.equal(await popup.locator('.scope, footer, .intro p').count(), 0);
    const firstWord = await popup.locator('#preview span').textContent();
    await popup.locator('#preview').click();
    assert.equal(await popup.locator('#preview span').textContent(), firstWord);
    await popup.locator('#preview').click();
    assert.notEqual(await popup.locator('#preview span').textContent(), firstWord);
    await popup.locator('#word-input').fill('spoiler, plot twist, secret');
    await popup.getByRole('button', { name: 'Add words' }).click();
    await popup.waitForFunction(() => document.querySelectorAll('.chip').length === 3);
    await popup.getByRole('button', { name: 'Remove secret', exact: true }).click();
    await popup.waitForFunction(() => document.querySelectorAll('.chip').length === 2);
    await popup.locator('#enabled').uncheck();
    await popup.waitForFunction(() => window.testSettings.enabled === false);
    await popup.locator('#enabled').check();
    await popup.waitForFunction(() => window.testSettings.enabled === true);
    await popup.locator('#word-input').fill('ending, spoilers');
    await popup.getByRole('button', { name: 'Add words' }).click();
    await popup.waitForFunction(() => document.querySelectorAll('.chip').length === 4);
    await popup.locator('#word-input').blur();
    await popup.screenshot({ path: path.join(artifacts, 'veil-popup.png'), fullPage: true });
    assert.deepEqual(errors, []);
    console.log('PASS: popup add/remove/pause/persistence; no browser errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
