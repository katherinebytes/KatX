const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const executablePath = process.env.CHROME_EXECUTABLE || chromium.executablePath();

function extensionId(directory) {
  const { key } = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
  return createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex')
    .slice(0, 32).replace(/[0-9a-f]/g, digit => String.fromCharCode(97 + parseInt(digit, 16)));
}

module.exports = { chromium, executablePath, extensionId };
