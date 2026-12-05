// Calendar: single-event .ics (RFC 5545) plus Google and Outlook.com links.
import { MS_DAY, compactOf, isoOf } from './dates.js';
import { canShareFile } from './share.js';

/** Escape TEXT values: backslash, semicolon, comma and newlines. */
export const escapeText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Fold a content line at 75 octets (UTF-8), continuation lines start with a space. */
export function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '', bytes = 0, limit = 75;
  for (const ch of line) { // iterates code points, so multi-byte chars are never split
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const stampOf = (now = new Date()) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * @param {{birth:string, day:number, date:number, summary:string, description:string, url?:string, now?:Date}} ev
 *   date = UTC midnight timestamp of the all-day event.
 */
export function icsText({ birth, day, date, summary, description, url, now }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dayversary//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${birth}-${day}@dayversary`,
    `DTSTAMP:${stampOf(now)}`,
    `DTSTART;VALUE=DATE:${compactOf(date)}`,
    `DTEND;VALUE=DATE:${compactOf(date + MS_DAY)}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(summary)}`,
    'TRIGGER:-PT15H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Google Calendar "create event" template link (all-day: end date is exclusive). */
export const googleURL = ({ summary, description, date }) =>
  'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE', text: summary, dates: `${compactOf(date)}/${compactOf(date + MS_DAY)}`, details: description,
  }).toString();

/** Outlook.com / Microsoft 365 compose deeplink. */
export const outlookURL = ({ summary, description, date }, host = 'outlook.live.com') =>
  `https://${host}/calendar/0/deeplink/compose?` + new URLSearchParams({
    path: '/calendar/action/compose', rru: 'addevent', subject: summary,
    startdt: isoOf(date), enddt: isoOf(date + MS_DAY), allday: 'true', body: description,
  }).toString();

/** Platform sniffing for button order. */
export function platform(ua = globalThis.navigator?.userAgent || '', touch = globalThis.navigator?.maxTouchPoints || 0) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1); // iPadOS reports as Mac
  return {
    os: ios ? 'ios' : /Android/.test(ua) ? 'android' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : 'other',
    crios: ios && /CriOS/.test(ua),
  };
}

/** Order of calendar buttons for a platform. */
export function buttonOrder({ os, crios }) {
  if (crios || os === 'android') return ['google', 'ics', 'outlook'];
  return ['ics', 'google', 'outlook'];
}

/**
 * Hand an .ics to the user. iOS: share sheet first; then blob download; then data: URL.
 * @returns {Promise<'shared'|'downloaded'|'opened'|'cancelled'>}
 */
export async function deliverIcs(text, filename, { os } = platform()) {
  if (os === 'ios') {
    const file = new File([text], filename, { type: 'text/calendar' });
    if (canShareFile(file)) {
      try { await navigator.share({ files: [file] }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'downloaded';
  } catch {
    location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text);
    return 'opened';
  }
}

/** Share the .ics as a file through the share sheet (WhatsApp, Mail…). */
export async function sendIcsFile(text, filename, title) {
  const file = new File([text], filename, { type: 'text/calendar' });
  try { await navigator.share({ files: [file], title }); return 'shared'; }
  catch (e) { return e && e.name === 'AbortError' ? 'cancelled' : 'failed'; }
}
