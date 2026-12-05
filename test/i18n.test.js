import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeI18n, detectLang, normLang } from '../js/i18n.js';
import { candidates, mergeByDay } from '../js/milestones.js';

const en = makeI18n('en'), pt = makeI18n('pt');
const entry = (...items) => mergeByDay(items)[0];

test('language detection', () => {
  assert.equal(detectLang({ language: 'pt-PT' }), 'pt');
  assert.equal(detectLang({ language: 'pt-BR' }), 'pt');
  assert.equal(detectLang({ language: 'en-US' }), 'en');
  assert.equal(detectLang({ language: 'de' }), 'en');
  assert.equal(detectLang(undefined), 'en');
  assert.equal(normLang('pt'), 'pt');
  assert.equal(normLang('xx'), null);
});

test('number formatting: pt-PT groups with a space from 10 000', () => {
  assert.equal(en.num(12345), '12,345');
  assert.equal(pt.num(12345).replace(/\s/g, ' '), '12 345');
  assert.equal(pt.num(1000), '1000');
});

test('ordinals', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 100].map(en.ord), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '100th']);
  assert.equal(pt.ord(10), '10.º');
});

test('labels', () => {
  const mars = { day: 6870, kind: 'planet', planet: 'mars', n: 10, score: 58 };
  assert.equal(en.label(mars), '10th Mars birthday');
  assert.equal(pt.label(mars), '10.º aniversário em Marte');
  assert.equal(en.label({ day: 10000, kind: 'thousand' }), '10,000 days');
  assert.equal(pt.label({ day: 10000, kind: 'thousand' }).replace(/\s/g, ' '), '10 000 dias');
  assert.equal(pt.label({ day: 0, kind: 'align', align: 'grand' }), 'Grande alinhamento');
});

test('plurals and relative days', () => {
  assert.equal(en.rel(0), 'Today!');
  assert.equal(en.rel(1), 'tomorrow');
  assert.equal(en.rel(5), 'in 5 days');
  assert.equal(en.rel(-1), 'yesterday');
  assert.equal(en.rel(-2), '2 days ago');
  assert.equal(pt.rel(5), 'daqui a 5 dias');
  assert.equal(pt.t('legend', { planet: 'Júpiter', y: 1, p: 3 }, 1), 'Júpiter: 1 ano, 3%');
  assert.equal(pt.t('legend', { planet: 'Júpiter', y: 2, p: 3 }, 2), 'Júpiter: 2 anos, 3%');
});

test('explanations exist for every candidate kind, in both languages', () => {
  for (const i of [en, pt]) {
    for (const c of candidates(36890)) {
      const x = i.explain(entry(c));
      assert.ok(x.length && x.every(s => typeof s === 'string' && s.length > 10 && !s.includes('{')), `${i.lang} ${c.key}`);
    }
  }
  assert.match(en.alignText('birthSky'), /Mercury has done 132 laps, Venus 52, Earth 32 and Mars 17/);
  assert.match(pt.alignText('birthSky'), /Mercúrio deu 132 voltas, Vénus 52, a Terra 32 e Marte 17/);
});

test('every English key has a Portuguese translation', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../js/i18n.js', import.meta.url), 'utf8');
  const block = name => src.split(`  ${name}: {`)[1];
  const keys = s => [...s.matchAll(/^    (\w+):/gm)].map(m => m[1]);
  const enKeys = keys(block('en').split('\n  pt: {')[0]);
  const ptKeys = new Set(keys(block('pt')));
  assert.deepEqual(enKeys.filter(k => !ptKeys.has(k)), []);
});
