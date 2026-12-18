const exportButton = document.querySelector('[data-export-tabs]');
const exportStatus = document.querySelector('[data-export-status]');
const wallpaperButton = document.querySelector('[data-wallpaper-settings]');

function showStatus(element, message, error = false) {
  element.classList.toggle('error', error);
  element.textContent = message;
}

exportButton.addEventListener('click', async () => {
  exportButton.disabled = true;
  showStatus(exportStatus, 'Preparing download…');
  try {
    const result = await chrome.runtime.sendMessage({ type: 'export-open-pages' });
    if (!result?.ok) throw new Error(result?.error || 'Please try again.');
    showStatus(exportStatus, 'Download started.');
  } catch (error) {
    showStatus(exportStatus, `Export failed. ${error.message}`, true);
  } finally {
    exportButton.disabled = false;
  }
});

if (wallpaperButton) {
  chrome.action.getTitle({}).then(title => {
    if (title.startsWith('Export failed:') && !exportStatus.textContent) {
      showStatus(exportStatus, title, true);
    }
  }).catch(() => {});

  wallpaperButton.addEventListener('click', async () => {
    wallpaperButton.disabled = true;
    try {
      const url = chrome.runtime.getURL('newtab.html#wallpaper-settings');
      const windows = await chrome.windows.getAll({ windowTypes: ['normal'] });
      const normal = windows.find(win => win.focused && !win.incognito) || windows.find(win => !win.incognito);
      if (normal) {
        await chrome.tabs.create({ url, windowId: normal.id });
        await chrome.windows.update(normal.id, { focused: true });
      } else {
        await chrome.windows.create({ url, incognito: false });
      }
    } catch (error) {
      showStatus(exportStatus, `Could not open wallpaper settings. ${error.message}`, true);
    } finally {
      wallpaperButton.disabled = false;
    }
  });
}
