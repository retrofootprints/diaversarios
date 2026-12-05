import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseISO, toUTC, todayUTC, dayNumber, dateOfDay, isoOf, validateBirth, birthdayUTC, birthdayDay, lifeYearFn, lastDay, MS_DAY } from '../js/dates.js';

test('parseISO accepts real dates only', () => {
  assert.deepEqual(parseISO('1993-06-15'), { y: 1993, m: 6, d: 15 });
  assert.deepEqual(parseISO('2000-02-29'), { y: 2000, m: 2, d: 29 });
  assert.equal(parseISO('1900-02-29'), null); // 1900 is not a leap year
  assert.equal(parseISO('2023-02-29'), null);
  assert.equal(parseISO('2023-04-31'), null);
  assert.equal(parseISO('2023-13-01'), null);
  assert.equal(parseISO('23-1-1'), null);
  assert.equal(parseISO(''), null);
  assert.equal(parseISO(undefined), null);
});

test('day 0 is the birth date; day 10,000 is birth + 10,000', () => {
  const b = toUTC('1993-06-15');
  assert.equal(dayNumber(b, b), 0);
  assert.equal(isoOf(dateOfDay(b, 10000)), '2020-10-31');
  assert.equal(dayNumber(b, toUTC('2020-10-31')), 10000);
});

test('leap years are counted', () => {
  assert.equal(dayNumber(toUTC('2000-01-01'), toUTC('2001-01-01')), 366);
  assert.equal(dayNumber(toUTC('2001-01-01'), toUTC('2002-01-01')), 365);
  assert.equal(dayNumber(toUTC('1900-01-01'), toUTC('2000-01-01')), 36524);
});

test('todayUTC uses the local calendar date, even on DST-change days', () => {
  // Local times just after midnight / just before midnight on DST switch days.
  for (const [y, m, d] of [[2024, 2, 31], [2024, 9, 27], [2024, 2, 10], [2024, 10, 3]]) {
    const early = new Date(y, m, d, 0, 30), late = new Date(y, m, d, 23, 30);
    assert.equal(todayUTC(early), Date.UTC(y, m, d));
    assert.equal(todayUTC(late), Date.UTC(y, m, d));
  }
  // Day numbers across a DST change are whole numbers with no off-by-one.
  const b = toUTC('2024-03-30');
  assert.equal(dayNumber(b, todayUTC(new Date(2024, 2, 31, 12))), 1);
  assert.equal(dayNumber(b, todayUTC(new Date(2024, 3, 1, 0, 5))), 2);
});

test('validateBirth', () => {
  const today = toUTC('2026-12-05');
  assert.equal(validateBirth('1993-06-15', today), null);
  assert.equal(validateBirth('2026-12-05', today), null); // birth = today
  assert.equal(validateBirth('2026-12-06', today), 'future');
  assert.equal(validateBirth('1899-12-31', today), 'tooOld');
  assert.equal(validateBirth('1900-01-01', today), null);
  assert.equal(validateBirth('2023-02-29', today), 'invalid');
});

test('birth = today is day 0, life year 0', () => {
  const t = toUTC('2026-12-05');
  assert.equal(dayNumber(t, t), 0);
  assert.equal(lifeYearFn('2026-12-05')(0), 0);
});

test('Feb 29 births have their birthday on Feb 28 in common years', () => {
  assert.equal(isoOf(birthdayUTC('2000-02-29', 1)), '2001-02-28');
  assert.equal(isoOf(birthdayUTC('2000-02-29', 4)), '2004-02-29');
  assert.equal(isoOf(birthdayUTC('2000-02-29', 100)), '2100-02-28'); // 2100 is not leap
  assert.equal(birthdayDay('2000-02-29', 1), 365);
  const y = lifeYearFn('2000-02-29');
  assert.equal(y(364), 0);
  assert.equal(y(365), 1);
  assert.equal(y(birthdayDay('2000-02-29', 4) - 1), 3);
  assert.equal(y(birthdayDay('2000-02-29', 4)), 4);
});

test('life years follow calendar birthdays', () => {
  const y = lifeYearFn('1993-06-15');
  for (let k = 0; k <= 100; k++) {
    const start = birthdayDay('1993-06-15', k);
    assert.equal(y(start), k);
    if (k) assert.equal(y(start - 1), k - 1);
  }
  assert.equal(lastDay('1993-06-15'), birthdayDay('1993-06-15', 101) - 1);
  assert.equal(y(lastDay('1993-06-15')), 100);
});

test('MS_DAY', () => assert.equal(MS_DAY, 86400000));
