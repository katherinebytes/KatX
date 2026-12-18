import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDiscardedGenericTab, domainForTab, groupTabs, sortBrowserTabs } from '../extension/domains.js';

test('groups exact hosts, handles special and pending URLs, searches and sorts', () => {
  const tabs = [
    { id: 1, url: 'https://z.test/a', title: 'Needle' },
    { id: 2, url: 'https://a.test/' },
    { id: 3, url: 'https://z.test/b' },
    { id: 4, url: 'https://z.test/', pendingUrl: 'https://sub.z.test/' },
    { id: 5, url: 'file:///a' },
    { id: 6, url: 'chrome://settings/' },
  ];
  assert.deepEqual(groupTabs(tabs).map(x => [x.domain, x.tabs.length]), [['z.test', 2], ['a.test', 1], ['sub.z.test', 1], ['Local files', 1], ['settings', 1]]);
  assert.deepEqual(groupTabs(tabs, 'count').map(x => x.domain)[0], 'z.test');
  assert.deepEqual(groupTabs(tabs, 'alphabetical').map(x => x.domain), ['a.test', 'Local files', 'settings', 'sub.z.test', 'z.test']);
  assert.deepEqual(groupTabs(tabs, 'browser', 'needle').map(x => x.tabs[0].id), [1]);
  assert.equal(domainForTab({ url: 'about:blank' }), 'about');
});

test('sorts actual tabs within each window and pinned partition', async () => {
  const tabs = [
    { id: 1, windowId: 1, index: 0, pinned: true, incognito: false, url: 'https://z.test' },
    { id: 2, windowId: 1, index: 1, pinned: false, incognito: false, url: 'https://z.test' },
    { id: 3, windowId: 1, index: 2, pinned: false, incognito: false, url: 'https://a.test' },
    { id: 4, windowId: 2, index: 0, pinned: false, incognito: true, url: 'https://a.test' },
  ];
  const moves = [];
  await sortBrowserTabs({ tabs: { query: async () => tabs, move: async (id, options) => moves.push([id, options.index]) } }, false);
  assert.deepEqual(moves, [[1, 0], [3, 1], [2, 2]]);
});

test('cleanup targets only discarded home pages and new tabs', () => {
  const start = 'chrome-extension://katx/newtab.html';
  const matches = (url, overrides) => isDiscardedGenericTab({ url, discarded: true, ...overrides }, start);
  for (const url of ['https://x.com/home', 'https://www.youtube.com/', 'https://google.com/',
    'https://www.google.com/', 'chrome://newtab/', 'chrome://new-tab-page/', start]) {
    assert.equal(matches(url), true, url);
    assert.equal(matches(url, { discarded: false }), false);
    assert.equal(matches(url, { active: true }), false);
    assert.equal(matches(url, { pendingUrl: 'https://example.org/' }), false);
  }
  for (const url of ['https://x.com/user/status/123', 'https://youtube.com/watch?v=123',
    'https://google.com/?q=test', 'https://www.google.com/search?q=test', 'https://maps.google.com/',
    'https://google.com.example.com/', 'chrome://settings/', start + '#wallpaper-settings', undefined]) {
    assert.equal(matches(url), false, url);
  }
});
