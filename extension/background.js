import { exportText, filename } from './open-pages.js';
import { domainForTab, sortBrowserTabs } from './domains.js';

const actionTitle = 'KatX';
const exportCommand = 'export-open-pages';
const exportPages = ['popup.html', 'newtab.html'].map(path => chrome.runtime.getURL(path));

async function setExportFeedback(error) {
  try {
    if (error) await chrome.action.setBadgeBackgroundColor({ color: '#B42318' });
    await chrome.action.setBadgeText({ text: error ? '!' : '' });
    await chrome.action.setTitle({ title: error ? `Export failed: ${error} Click to retry.` : actionTitle });
  } catch (feedbackError) {
    console.warn('Could not set KatX toolbar feedback.', feedbackError);
  }
}

async function exportOpenPages() {
  let result;
  try {
    const tabs = await chrome.tabs.query({});
    const text = exportText(tabs);
    await chrome.downloads.download({
      url: 'data:text/plain;charset=utf-8,' + encodeURIComponent(text),
      filename: filename(),
      saveAs: false,
      conflictAction: 'uniquify',
    });
    result = { ok: true };
  } catch (error) {
    const message = error.message || String(error);
    console.error('Open Pages export failed:', error);
    result = { ok: false, error: message };
  }
  await setExportFeedback(result.error);
  return result;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== exportCommand || sender.id !== chrome.runtime.id ||
      !exportPages.includes(sender.url?.split(/[?#]/, 1)[0])) return;
  exportOpenPages().then(sendResponse);
  return true;
});

chrome.commands.onCommand.addListener(command => {
  if (command === exportCommand) void exportOpenPages();
});

chrome.runtime.onInstalled?.addListener(() => {
  chrome.contextMenus.create({ id: 'close-domain-tabs', title: 'Close tabs from this domain', contexts: ['page'] });
  chrome.contextMenus.create({ id: 'sort-domain-tabs', title: 'Sort tabs alphabetically by domain', contexts: ['page'] });
});
chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (!tab) return;
  if (info.menuItemId === 'sort-domain-tabs') {
    try { await sortBrowserTabs(chrome, tab.incognito); } catch (error) { console.error('Could not sort tabs:', error); }
    return;
  }
  if (info.menuItemId !== 'close-domain-tabs') return;
  const domain = domainForTab({ url: info.pageUrl || tab.url });
  const tabs = await chrome.tabs.query({});
  const ids = tabs.filter(item => item.incognito === tab.incognito && domainForTab(item) === domain).map(item => item.id).filter(Number.isInteger);
  if (ids.length) await chrome.tabs.remove(ids);
});
