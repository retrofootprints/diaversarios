import { test } from 'node:test';
import assert from 'node:assert/strict';
import { icsText, escapeText, fold, googleURL, outlookURL, platform, buttonOrder } from '../js/calendar.js';
import { toUTC } from '../js/dates.js';

const ev = {
  birth: '1993-06-15', day: 12345, date: toUTC('2027-04-03'),
  summary: 'Ana: 12,345 days old',
  description: 'Os algarismos seguem por ordem, a subir; vê mais em https://x.github.io/repo/?d=1993-06-15&n=Ana&m=12345\nlinha 2',
  url: 'https://x.github.io/repo/?d=1993-06-15&n=Ana&m=12345',
  now: new Date(Date.UTC(2026, 11, 5, 10, 20, 30)),
};

test('ics: one all-day event with alarm, CRLF, stable UID', () => {
  const s = icsText(ev);
  assert.ok(s.endsWith('\r\n'));
  assert.ok(!/[^\r]\n/.test(s), 'every newline is CRLF');
  const unfolded = s.replace(/\r\n /g, '');
  const lines = unfolded.split('\r\n');
  assert.ok(lines.includes('UID:1993-06-15-12345@dayversary'));
  assert.ok(lines.includes('DTSTAMP:20261205T102030Z'));
  assert.ok(lines.includes('DTSTART;VALUE=DATE:20270403'));
  assert.ok(lines.includes('DTEND;VALUE=DATE:20270404'));
  assert.ok(lines.includes('SUMMARY:Ana: 12\\,345 days old'));
  assert.ok(lines.includes('TRIGGER:-PT15H'));
  assert.equal(lines.filter(l => l === 'BEGIN:VEVENT').length, 1);
  assert.ok(lines.includes('CALSCALE:GREGORIAN') && lines.includes('METHOD:PUBLISH'));
  assert.equal(icsText({ ...ev, now: new Date() }).match(/UID:.*/)[0], 'UID:1993-06-15-12345@dayversary');
});

test('ics: lines are folded at 75 octets without splitting UTF-8 characters', () => {
  const s = icsText(ev);
  for (const l of s.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  const long = 'DESCRIPTION:' + 'ção'.repeat(60);
  const f = fold(long);
  assert.equal(f.replace(/\r\n /g, ''), long);
  for (const l of f.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
});

test('ics: text escaping', () => {
  assert.equal(escapeText('a\\b;c,d\ne'), String.raw`a\\b\;c\,d\ne`);
});

test('ics: year boundary end date', () => {
  const s = icsText({ ...ev, date: toUTC('2027-12-31') });
  assert.match(s, /DTEND;VALUE=DATE:20280101/);
});

test('Google and Outlook links', () => {
  const g = new URL(googleURL(ev));
  assert.equal(g.origin + g.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(g.searchParams.get('action'), 'TEMPLATE');
  assert.equal(g.searchParams.get('dates'), '20270403/20270404');
  assert.equal(g.searchParams.get('text'), ev.summary);
  const o = new URL(outlookURL(ev));
  assert.equal(o.searchParams.get('startdt'), '2027-04-03');
  assert.equal(o.searchParams.get('enddt'), '2027-04-04');
  assert.equal(o.searchParams.get('allday'), 'true');
});

test('platform ordering', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1';
  const crios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/120.0 Mobile/15E148 Safari/604.1';
  const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
  assert.deepEqual(platform(ios), { os: 'ios', crios: false });
  assert.deepEqual(platform(crios), { os: 'ios', crios: true });
  assert.deepEqual(platform(mac, 5), { os: 'ios', crios: false }); // iPadOS
  assert.deepEqual(buttonOrder(platform(ios)), ['ics', 'google', 'outlook']);
  assert.deepEqual(buttonOrder(platform(crios)), ['google', 'ics', 'outlook']);
  assert.deepEqual(buttonOrder(platform(android)), ['google', 'ics', 'outlook']);
  assert.deepEqual(buttonOrder(platform(mac)), ['ics', 'google', 'outlook']);
});
