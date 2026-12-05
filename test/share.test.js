import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseShare, shareURL, cleanName } from '../js/share.js';
import { toUTC } from '../js/dates.js';

const today = toUTC('2026-12-05');

test('parse a person link', () => {
  assert.deepEqual(parseShare('?d=2000-01-01&n=Ana&l=pt', today), { birth: '2000-01-01', name: 'Ana', lang: 'pt', m: null });
  assert.deepEqual(parseShare('?d=1993-06-15&n=Ana&m=12345', today), { birth: '1993-06-15', name: 'Ana', lang: null, m: 12345 });
});

test('invalid or missing d is ignored', () => {
  assert.equal(parseShare('', today), null);
  assert.equal(parseShare('?n=Ana', today), null);
  assert.equal(parseShare('?d=2030-01-01', today), null);
  assert.equal(parseShare('?d=2023-02-29', today), null);
  assert.equal(parseShare('?d=1993-06-15&m=abc', today).m, null);
  assert.equal(parseShare('?d=1993-06-15&l=fr', today).lang, null);
});

test('names are encoded and round-trip', () => {
  const url = shareURL('https://x.github.io/repo/?old=1#h', { birth: '1993-06-15', name: 'João & Zé', lang: 'pt', m: 12345 });
  assert.equal(url, 'https://x.github.io/repo/?d=1993-06-15&n=Jo%C3%A3o+%26+Z%C3%A9&l=pt&m=12345');
  assert.equal(parseShare(new URL(url).search, today).name, 'João & Zé');
});

test('cleanName trims, strips control chars and caps length', () => {
  assert.equal(cleanName('  Ana \n Maria '), 'Ana Maria');
  assert.equal(cleanName('x'.repeat(100)).length, 40);
  assert.equal(cleanName(null), '');
});
