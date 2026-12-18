import { compareVersions } from './versions.js';

const button = document.querySelector('#check-updates');
const status = document.querySelector('#update-status');
const installed = chrome.runtime.getManifest().version;
const releases = 'https://github.com/katherinebytes/KatX/releases';
button.title = 'KatX ' + installed + ' · Check GitHub for updates';

function link(text, path) {
  const a = document.createElement('a');
  a.href = releases + path;
  a.textContent = text;
  a.rel = 'noopener noreferrer';
  a.target = '_blank';
  status.append(a);
}

button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Checking GitHub…';
  try {
    const response = await fetch('https://api.github.com/repos/katherinebytes/KatX/releases/latest', {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Release unavailable');
    const release = await response.json();
    if (!release.tag_name.startsWith('v') || release.prerelease || release.draft ||
        !release.assets.some(asset => asset.name === 'KatX.zip' && asset.state === 'uploaded'))
      throw new Error('Incomplete release');
    const latest = release.tag_name.slice(1);
    if (compareVersions(latest, installed) > 0) {
      status.textContent = 'Installed ' + installed + '. ';
      link('Download ' + latest, '/download/v' + latest + '/KatX.zip');
      status.append(' · Extract over the old folder and reload KatX in chrome://extensions.');
    } else {
      status.textContent = 'KatX ' + installed + ' is up to date.';
    }
  } catch {
    status.textContent = 'Couldn’t check for updates. ';
    link('View releases on GitHub', '/latest');
  } finally {
    button.disabled = false;
  }
});
