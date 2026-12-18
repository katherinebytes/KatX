// Group by exact host, keeping subdomains distinct, as the original extension does.
export function domainForTab(tab) {
  const url = tab.pendingUrl || tab.url || '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase() || (parsed.protocol === 'file:' ? 'Local files' : parsed.protocol.replace(':', ''));
  } catch {
    return 'Other tabs';
  }
}

export function groupTabs(tabs, sort = 'browser', query = '') {
  const groups = new Map();
  const needle = query.trim().toLocaleLowerCase();
  for (const tab of tabs) {
    const domain = domainForTab(tab);
    if (needle && !`${domain} ${tab.title || ''} ${tab.pendingUrl || tab.url || ''}`.toLocaleLowerCase().includes(needle)) continue;
    if (!groups.has(domain)) groups.set(domain, []);
    groups.get(domain).push(tab);
  }
  const result = [...groups].map(([domain, tabs]) => ({ domain, tabs }));
  if (sort === 'alphabetical') result.sort((a, b) => a.domain.localeCompare(b.domain));
  if (sort === 'count') result.sort((a, b) => b.tabs.length - a.tabs.length || a.domain.localeCompare(b.domain));
  return result;
}

// Move within each window and pinned partition; Chrome cannot move pinned tabs past unpinned tabs.
export async function sortBrowserTabs(api, incognito) {
  const tabs = (await api.tabs.query({})).filter(tab => tab.incognito === incognito && Number.isInteger(tab.id));
  const byWindow = new Map();
  for (const tab of tabs) {
    if (!byWindow.has(tab.windowId)) byWindow.set(tab.windowId, []);
    byWindow.get(tab.windowId).push(tab);
  }
  for (const items of byWindow.values()) {
    const ordered = [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned) || domainForTab(a).localeCompare(domainForTab(b)) || a.index - b.index);
    for (let index = 0; index < ordered.length; index++) await api.tabs.move(ordered[index].id, { index });
  }
}

export function isGenericTab(tab, newTabUrl) {
  if (tab.pendingUrl || !tab.url) return false;
  return tab.url === newTabUrl ||
    /^chrome:\/\/(?:newtab|new-tab-page|new-tab-page-third-party)\/?$/.test(tab.url) ||
    /^https?:\/\/(?:www\.)?(?:x\.com\/home|youtube\.com|google\.com)\/?$/i.test(tab.url);
}

export function isDiscardedGenericTab(tab, newTabUrl) {
  return tab.discarded === true && !tab.active && isGenericTab(tab, newTabUrl);
}
