const { chromium, executablePath, extensionId } = require('./browser-runtime.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const extension = path.resolve(__dirname, '../extension');

(async () => {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'katx-updates-'));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      executablePath, headless: true, ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--load-extension=' + extension],
    });
    const page = await context.newPage();
    let count = 0, tag;
    await page.route('https://api.github.com/repos/katherinebytes/KatX/releases/latest', route => {
      count++;
      const req = route.request();
      assert.equal(req.method(), 'GET');
      assert(!req.postData() && !req.headers().cookie && !req.headers().referer);
      return route.fulfill({ status: tag ? 200 : 403, headers: {'Access-Control-Allow-Origin': '*'},
        json: {tag_name: tag, assets: [{name:'KatX.zip', state:'uploaded'}]} });
    });
    page.setDefaultTimeout(5000);
    await page.goto('chrome-extension://' + extensionId(extension) + '/popup.html');
    const installed = await page.evaluate(() => chrome.runtime.getManifest().version);
    assert.equal(count, 0);
    const button = page.locator('#check-updates');
    const result = page.locator('#update-status');
    for (const [value, expected] of [['v'+installed, 'up to date'], ['v65535.0.0', 'Download 65535.0.0'],
                                    ['v2.1.7/other','View releases'], [null,'View releases']]) {
      tag = value;
      await button.click();
      await result.filter({hasText:expected}).waitFor();
      if (expected.startsWith('Download')) assert.equal(await result.locator('a').getAttribute('href'),
        'https://github.com/katherinebytes/KatX/releases/download/v65535.0.0/KatX.zip');
    }
    assert.equal(count,4);
    console.log('PASS manual update check, new version, invalid release and GitHub error');
  } finally {
    await context?.close();
    await fs.rm(profile,{recursive:true,force:true});
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
