import { isGenericTab, isDiscardedGenericTab, domainForTab, groupTabs, sortBrowserTabs } from './domains.js';

const list = document.querySelector('#domain-list');
const search = document.querySelector('#tab-search');
const sort = document.querySelector('#tab-sort');
const summary = document.querySelector('#tabs-summary');
const empty = document.querySelector('#tabs-empty');
const status = document.querySelector('#tabs-status');
const newTabUrl = chrome.runtime.getURL('newtab.html');
const cleanupActions = [
  { button: document.querySelector('#close-discarded-generic'), matches: tab => isDiscardedGenericTab(tab, newTabUrl) },
  { button: document.querySelector('#close-generic'), matches: tab => isGenericTab(tab, newTabUrl) },
  { button: document.querySelector('#close-discarded'), matches: tab => tab.discarded === true && !tab.active },
];
let tabs = [], sourceDomain, refreshTimer;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(className, label, text) {
  const node = element('button', className, text);
  node.type = 'button'; node.setAttribute('aria-label', label);
  return node;
}
function favicon(domain, domainTabs) {
  const symbol = element('span', 'domain-symbol', domain[0]?.toUpperCase());
  symbol.setAttribute('aria-hidden', 'true');
  const ownOrigin = chrome.runtime.getURL('');
  const candidates = new Set(domainTabs.map(tab => tab.favIconUrl || '').filter(url =>
    url.startsWith(ownOrigin) || /^data:image\//i.test(url)));
  const webTabs = domainTabs.filter(tab => /^https?:/i.test(tab.url || ''));
  // Load website icons from Chrome's cache. The manager does not fetch them
  // directly from third-party servers.
  const tab = webTabs.find(tab => tab.favIconUrl) || webTabs[0];
  if (tab) {
    const cached = new URL(chrome.runtime.getURL('/_favicon/'));
    cached.searchParams.set('pageUrl', tab.url);
    cached.searchParams.set('size', '16');
    candidates.add(cached.href);
  }
  if (candidates.size) {
    const icon = document.createElement('img');
    icon.alt = '';
    const sources = candidates.values();
    function loadNext() {
      const { value, done } = sources.next();
      if (done) icon.remove();
      else icon.src = value;
    }
    icon.addEventListener('error', loadNext);
    loadNext();
    symbol.append(icon);
  }
  return symbol;
}
async function switchToTab(tab) {
  try {
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
  } catch (error) { status.textContent = `Could not open tab: ${error.message}`; }
}
async function closeTabs(ids) {
  try {
    await chrome.tabs.remove(ids);
    status.textContent = '';
    await refresh();
  } catch (error) { status.textContent = `Could not close tabs: ${error.message}`; }
}
function render() {
  for (const action of cleanupActions) action.button.disabled = !tabs.some(action.matches);
  const allGroups = groupTabs(tabs);
  const tabsByDomain = new Map(allGroups.map(group => [group.domain, group.tabs]));
  const groups = groupTabs(tabs, sort.value, search.value);
  summary.textContent = `${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'} · ${allGroups.length} ${allGroups.length === 1 ? 'domain' : 'domains'}`;
  list.replaceChildren();
  empty.hidden = groups.length > 0;
  for (const group of groups) {
    const row = element('div', 'domain-row');
    const domainTabs = tabsByDomain.get(group.domain);
    const count = domainTabs.length;
    const isCurrent = group.domain === sourceDomain;
    const domainButton = button('domain-open', `Switch to ${group.domain}${isCurrent ? ', current domain' : ''}`);
    const name = element('span', 'domain-name', group.domain);
    const label = `${count} ${count === 1 ? 'tab' : 'tabs'}`;
    const detail = element('span', 'domain-detail', String(count));
    detail.setAttribute('aria-label', label);
    detail.title = label;
    domainButton.title = group.domain;
    row.classList.toggle('current-domain', isCurrent);
    domainButton.append(favicon(group.domain, domainTabs), name);
    domainButton.addEventListener('click', () => switchToTab(group.tabs[0]));
    const closeLabel = `Close ${count === 1 ? '1 tab' : `all ${label}`} from ${group.domain}`;
    const close = button('close-domain close-icon', closeLabel, '×');
    close.title = closeLabel;
    close.addEventListener('click', () => closeTabs(domainTabs.map(tab => tab.id)));
    row.append(domainButton, detail, close);
    list.append(row);
  }
}
async function managerTabs(query = {}) {
  const [ownWindow, self] = await Promise.all([chrome.windows.getCurrent(), chrome.tabs.getCurrent()]);
  const all = await chrome.tabs.query(query);
  return { tabs: all.filter(tab => tab.id !== self?.id && tab.incognito === ownWindow.incognito), ownWindow };
}
for (const action of cleanupActions) action.button.addEventListener('click', async () => {
  action.button.disabled = true;
  try {
    const { tabs: current } = await managerTabs();
    const ids = current.filter(action.matches).map(tab => tab.id);
    if (ids.length) await closeTabs(ids);
    else await refresh();
  } catch (error) {
    status.textContent = `Could not load tabs: ${error.message}`;
  } finally {
    action.button.disabled = !tabs.some(action.matches);
  }
});
async function refresh() {
  try {
    const { tabs: current, ownWindow } = await managerTabs();
    tabs = current;
    const source = tabs.find(tab => tab.active && tab.windowId === ownWindow.id);
    sourceDomain = source ? domainForTab(source) : undefined;
    render();
  } catch (error) { status.textContent = `Could not load tabs: ${error.message}`; }
}
function scheduleRefresh() { clearTimeout(refreshTimer); refreshTimer = setTimeout(refresh, 80); }
for (const event of [chrome.tabs.onCreated, chrome.tabs.onRemoved, chrome.tabs.onUpdated, chrome.tabs.onMoved, chrome.tabs.onAttached, chrome.tabs.onDetached, chrome.tabs.onActivated]) event.addListener(scheduleRefresh);
search.addEventListener('input', render);
sort.addEventListener('change', () => { chrome.storage.local.set({ tabDomainSort: sort.value }); render(); });
const saved = await chrome.storage.local.get('tabDomainSort');
if (['browser', 'alphabetical', 'count'].includes(saved.tabDomainSort)) sort.value = saved.tabDomainSort;
document.querySelectorAll('[data-view]').forEach(control => control.addEventListener('click', () => {
  const view = control.dataset.view;
  document.querySelector('#tabs-view').hidden = view !== 'tabs';
  document.querySelector('#veil-view').hidden = view !== 'veil';
  document.querySelectorAll('[data-view]').forEach(item => { item.classList.toggle('active', item === control); if (item === control) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current'); });
}));
document.querySelector('#sort-browser-tabs').addEventListener('click', async () => {
  try { const win = await chrome.windows.getCurrent(); await sortBrowserTabs(chrome, win.incognito); status.textContent = 'Browser tabs sorted by domain.'; await refresh(); }
  catch (error) { status.textContent = `Could not sort tabs: ${error.message}`; }
});
document.querySelector('[data-close-window]').addEventListener('click', () => window.close());
if (location.hash === '#veil') document.querySelector('[data-view="veil"]').click();
await refresh();
