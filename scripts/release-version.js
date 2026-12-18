import { readFileSync, writeFileSync } from 'node:fs';
import { compareVersions } from '../extension/versions.js';

const path = 'extension/manifest.json';
const manifest = JSON.parse(readFileSync(path));
const base = manifest.version;
if (base.split('.').length !== 3 || JSON.parse(readFileSync('package.json')).version !== base)
  throw new Error('Use the same three-part version in both manifests');
const tag = process.argv[2];
if (tag) {
  if (!tag.startsWith('v')) throw new Error('Unexpected release tag');
  const previous = tag.slice(1);
  const fields = previous.split('.');
  const order = compareVersions(base, fields.slice(0, 3).join('.'));
  if (order < 0) throw new Error('Refusing to release an older version');
  if (order === 0) manifest.version = base + '.' + (Number(fields[3] || 0) + 1);
  if (compareVersions(manifest.version, previous) <= 0) throw new Error('Version must increase');
}
compareVersions(manifest.version, base);
writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
console.log(manifest.version);
