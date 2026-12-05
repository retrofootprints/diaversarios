// URL params, Web Share and clipboard.
import { validateBirth } from './dates.js';
import { normLang } from './i18n.js';

const MAX_NAME = 40;
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

/**
 * Read share params from a query string. Returns null without a valid `d`.
 * @returns {{birth:string, name:string, lang:string|null, m:number|null} | null}
 */
export function parseShare(search, today) {
  const p = new URLSearchParams(search);
  const birth = p.get('d');
  if (!birth || validateBirth(birth, today)) return null;
  const m = p.get('m');
  const day = m != null && /^\d{1,6}$/.test(m) ? +m : null;
  return { birth, name: cleanName(p.get('n')), lang: normLang(p.get('l')), m: day };
}

/** Build a share URL for a person (and optionally one milestone). */
export function shareURL(base, { birth, name, lang, m }) {
  const p = new URLSearchParams();
  p.set('d', birth);
  if (name) p.set('n', cleanName(name));
  if (lang) p.set('l', lang);
  if (m != null) p.set('m', String(m));
  return base.split(/[?#]/)[0] + '?' + p.toString();
}

/** The page URL without query or hash. */
export const baseURL = (loc = globalThis.location) => loc.origin + loc.pathname;

/**
 * Share a link: Web Share where available, otherwise copy to the clipboard.
 * @returns {'shared'|'copied'|'cancelled'|'failed'}
 */
export async function shareLink({ title, text, url }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  return (await copyText(url)) ? 'copied' : 'failed';
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.append(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch { return false; }
  }
}

/** True if the browser can share this File through the system share sheet. */
export const canShareFile = file => {
  try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); }
  catch { return false; }
};
