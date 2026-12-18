function domain(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase() || parsed.protocol;
  } catch {
    return url.toLowerCase();
  }
}

export function exportText(tabs) {
  const urls = tabs.map(tab => tab.pendingUrl || tab.url).filter(Boolean);
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  urls.sort((a, b) => compare(domain(a), domain(b)) || compare(a, b));
  return urls.length ? urls.join('\n') + '\n' : '';
}

export function filename(date = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return `OpenPages${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.txt`;
}
