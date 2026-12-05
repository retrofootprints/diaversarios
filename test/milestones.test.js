import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { candidates, mergeByDay, ALIGN, alignmentEpisodes, arcSpan, maxFromZero, angle, period, STAR } from '../js/milestones.js';
import { curate } from '../js/curate.js';
import { lifeYearFn, lastDay } from '../js/dates.js';
import { byYear } from './helpers.js';

const INNER = ['mercury', 'venus', 'earth', 'mars'];
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} not within ${tol} of ${b}`);

test('alignment: back to your birth sky (inner 4 within ~22° of 0°, ~day 11,698)', () => {
  near(ALIGN.birthSky.day, 11698, 3, 'birthSky day');
  assert.ok(ALIGN.birthSky.value <= 22);
  assert.equal((ALIGN.birthSky.day / 365.2425).toFixed(1), '32.0');
  // laps done, as quoted in the copy
  assert.deepEqual(INNER.map(id => Math.floor(ALIGN.birthSky.day / period(id))), [132, 52, 32, 17]);
});

test('alignment: grand (inner 4 within a 7° arc on day 14,023, only time < 10°)', () => {
  assert.equal(ALIGN.grand.day, 14023);
  assert.ok(ALIGN.grand.value < 7);
  assert.equal((ALIGN.grand.day / 365.2425).toFixed(1), '38.4');
  assert.equal(alignmentEpisodes(INNER, arcSpan, 10).length, 1);
});

test('alignment: five planets within a 22° arc (~day 16,342, only one after birth)', () => {
  near(ALIGN.five.day, 16342, 3, 'five day');
  assert.ok(ALIGN.five.value <= 22);
  assert.equal((ALIGN.five.day / 365.2425).toFixed(1), '44.7');
  const eps = alignmentEpisodes([...INNER, 'jupiter'], arcSpan, 22);
  assert.equal(eps.length, 1);
  assert.equal(eps[0].day, ALIGN.five.day);
});

test('geometry helpers', () => {
  assert.equal(arcSpan([350, 10]), 20);
  assert.equal(arcSpan([0, 90, 180]), 180);
  assert.equal(maxFromZero([350, 10, 5]), 10);
  assert.equal(angle(0, 100), 0);
  assert.equal(angle(50, 100), 180);
});

test('candidate kinds and scores', () => {
  const c = candidates(36890);
  const at = (day, kind) => c.find(x => x.day === day && x.kind === kind);
  assert.equal(at(100, 'days100').score, 70);
  assert.equal(at(500, 'half').score, 30);
  assert.equal(at(10500, 'half').score, 12);
  assert.equal(at(1000, 'thousand').score, 50);
  assert.equal(at(5000, 'thousand').score, 80);
  assert.equal(at(10000, 'thousand').score, 100);
  assert.equal(at(1234, 'seqUp').score, 62);
  assert.equal(at(34567, 'seqUp').score, 95);
  assert.equal(at(45678, 'seqUp'), undefined); // beyond 100 years
  assert.equal(at(9876, 'seqDown').score, 45);
  assert.equal(at(3333, 'repdigit').score, 55);
  assert.equal(at(33333, 'repdigit').score, 90);
  assert.equal(c.filter(x => x.kind === 'repdigit' && x.day > 9999).length, 3);
  const pl = id => c.filter(x => x.planet === id).map(x => x.n);
  assert.deepEqual(pl('mercury'), [1, 100, 200, 300, 400]);
  assert.deepEqual(pl('venus').slice(0, 4), [1, 10, 20, 30]);
  assert.equal(c.find(x => x.planet === 'venus' && x.n === 50).score, 55);
  assert.equal(c.find(x => x.planet === 'venus' && x.n === 40).score, 35);
  assert.equal(c.find(x => x.planet === 'mars' && x.n === 10).score, 58);
  assert.equal(c.find(x => x.planet === 'saturn' && x.n === 1).day, 10759);
  assert.equal(c.find(x => x.planet === 'uranus' && x.n === 1).day, 30689);
  assert.equal(c.filter(x => x.kind === 'align').length, 3);
  assert.ok(c.every(x => x.day >= 1 && x.day <= 36890));
});

test('merging same-day candidates: both labels, score = max + 5', () => {
  const m = mergeByDay([{ day: 10, kind: 'thousand', score: 50 }, { day: 10, kind: 'planet', score: 40 }, { day: 11, kind: 'half', score: 30 }]);
  assert.equal(m.length, 2);
  assert.equal(m[0].items.length, 2);
  assert.equal(m[0].score, 55);
  assert.equal(m[1].score, 30);
  assert.equal(mergeByDay([{ day: 1, kind: 'thousand', score: STAR - 5 }, { day: 1, kind: 'half', score: 1 }])[0].star, true);
});

test('category filter', () => {
  const all = candidates(36890);
  const m = mergeByDay(all, { thousands: false, sequences: true, planets: false });
  assert.ok(m.every(e => e.items.every(c => ['seqUp', 'seqDown', 'repdigit'].includes(c.kind))));
});

function appendixA() {
  const plan = readFileSync(new URL('../PLAN.md', import.meta.url), 'utf8');
  const line = plan.split('## Appendix A')[1].split('\n').find(l => /^0 /.test(l));
  return Object.fromEntries(line.split(' | ').map(s => { const i = s.indexOf(' '); return [s.slice(0, i), s.slice(i + 1).trim()]; }));
}

test('curated list (average 365.2425-day years) matches PLAN.md Appendix A', () => {
  const cur = curate(mergeByDay(candidates(lastDay(null))), lifeYearFn(null));
  assert.deepEqual(byYear(cur), appendixA());
});

test('curation rules hold: ≤2 per year, 3rd only if big, ≥45 days apart', () => {
  const cur = curate(mergeByDay(candidates(lastDay('1993-06-15'))), lifeYearFn('1993-06-15'));
  for (let y = 0; y <= 100; y++) {
    const ys = cur.filter(e => e.year === y).sort((a, b) => b.score - a.score);
    assert.ok(ys.length <= 3);
    if (ys.length === 3) assert.ok(ys[2].score >= STAR);
    for (let i = 0; i < ys.length; i++) for (let j = i + 1; j < ys.length; j++) assert.ok(Math.abs(ys[i].day - ys[j].day) >= 45);
  }
});

// Real calendar birthdays for a few birthdates. Differences from Appendix A are
// expected only for milestones within a day or two of a birthday.
for (const birth of ['1993-06-15', '2000-02-29', '1980-01-01']) {
  test(`curated snapshot with calendar birthdays: ${birth}`, () => {
    const cur = curate(mergeByDay(candidates(lastDay(birth))), lifeYearFn(birth));
    const snap = JSON.parse(readFileSync(new URL('./fixtures/curated.json', import.meta.url), 'utf8'));
    assert.deepEqual(byYear(cur), snap[birth]);
  });
}
