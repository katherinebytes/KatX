import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportText, filename } from '../extension/open-pages.js';

test('keeps legacy ordering, pending URLs, duplicates, and the final newline', () => {
  const tabs = [
    { url: 'https://sub.a.test/path' },
    { url: 'https://a.test/z' },
    { url: 'https://a.test/a' },
    { url: 'https://a.test/a' },
    { url: 'https://removed.test', pendingUrl: 'https://a.test/b' },
    { url: 'chrome://settings/' },
    { url: 'file:///tmp/local%20file.html' },
    { url: 'about:blank' },
    {},
  ];
  assert.equal(exportText(tabs), [
    'https://a.test/a', 'https://a.test/a', 'https://a.test/b', 'https://a.test/z',
    'about:blank', 'file:///tmp/local%20file.html', 'chrome://settings/', 'https://sub.a.test/path', '',
  ].join('\n'));
  assert.equal(exportText([{}, { url: '' }]), '');
  assert.equal(filename(new Date(2026, 0, 3, 23)), 'OpenPages2026-01-03.txt');
});

test('export message and keyboard shortcut share the download and recover after an error', async t => {
  const downloads = [];
  let fail = true;
  let badge, title, command, message, resolveCommand;
  const origin = 'chrome-extension://test/';
  globalThis.chrome = {
    runtime: {
      id: 'test', getURL: path => origin + path,
      onMessage: { addListener: handle => { message = handle; } },
    },
    commands: { onCommand: { addListener: handle => { command = handle; } } },
    tabs: { query: async options => {
      assert.deepEqual(options, {});
      return [{ url: 'https://a.test/é' }];
    } },
    downloads: { download: async options => {
      if (fail) throw new Error('Download unavailable');
      downloads.push(options);
    } },
    action: {
      setBadgeBackgroundColor: async () => {},
      setBadgeText: async options => { badge = options.text; },
      setTitle: async options => { title = options.title; resolveCommand?.(); },
    },
  };
  t.mock.method(console, 'error', () => {});
  t.after(() => { delete globalThis.chrome; });
  await import('../extension/background.js');

  function request(path) {
    return new Promise(resolve => {
      assert.equal(message({ type: 'export-open-pages' }, { id: 'test', url: origin + path }, resolve), true);
    });
  }
  assert.deepEqual(await request('popup.html'), { ok: false, error: 'Download unavailable' });
  assert.equal(badge, '!');
  assert.match(title, /Download unavailable/);
  fail = false;
  assert.deepEqual(await request('newtab.html#wallpaper-settings'), { ok: true });
  assert.equal(badge, '');
  assert.equal(title, 'KatX');
  assert.deepEqual(downloads[0], {
    url: 'data:text/plain;charset=utf-8,https%3A%2F%2Fa.test%2F%C3%A9%0A',
    filename: filename(), saveAs: false, conflictAction: 'uniquify',
  });
  assert.equal(message({ type: 'export-open-pages' }, { id: 'test', url: 'https://a.test/' }, assert.fail), undefined);
  assert.equal(downloads.length, 1);
  const complete = new Promise(resolve => { resolveCommand = resolve; });
  command('export-open-pages');
  await complete;
  assert.deepEqual(downloads[1], downloads[0]);
});
