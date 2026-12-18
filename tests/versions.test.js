import test from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions } from '../extension/versions.js';

test('Compare numeric Chrome versions, including build numbers', () => {
  assert.equal(compareVersions('2.1.10','2.1.9'), 1);
  assert.equal(compareVersions('2.1.7.1','2.1.7'), 1);
  assert.equal(compareVersions('2.1','2.1.0.0'), 0);
  assert.equal(compareVersions('2.1.7.2','2.2.0'), -1);
});
test('Reject invalid tags before turning them into links', () => {
  for (const tag of ['0','2.01','2.1.7/anything','2.1.7-beta','2.1.65536','2.1.7.1.2',null])
    assert.throws(() => compareVersions(tag, '2'));
});
