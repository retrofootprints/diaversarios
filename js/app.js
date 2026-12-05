// Boot, state, rendering and event wiring.
import { todayUTC, toUTC, dayNumber, dateOfDay, lastDay, lifeYearFn, validateBirth, ageYears } from './dates.js';
import { candidates, mergeByDay, PLANETS } from './milestones.js';
import { curate } from './curate.js';
import { drawOrrery, planetAge } from './orrery.js';
import { makeI18n, detectLang, normLang, LANGS } from './i18n.js';
import { parseShare, shareURL, baseURL, shareLink, cleanName, canShareFile } from './share.js';
import { icsText, googleURL, outlookURL, platform, buttonOrder, deliverIcs, sendIcsFile } from './calendar.js';

const KEY = 'dayversary.v2', OLD_KEY = 'dayversary.v1';
const SAMPLE = { name: '', birth: '1993-06-15' };
const NUMBER_KINDS = new Set(['days100', 'half', 'thousand', 'seqUp', 'seqDown', 'repdigit', 'custom']);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- storage -----------------------------------------------------------------
const DEFAULT_CATS = { thousands: true, sequences: true, planets: true };

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  if (!s) {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (old) s = { me: { name: '', birth: old.bd || '' }, cats: old.cats };
    } catch { /* ignore */ }
  }
  s = s && typeof s === 'object' ? s : {};
  const me = s.me && typeof s.me === 'object' ? s.me : {};
  const store = {
    me: { name: cleanName(me.name), birth: me.birth && !validateBirth(me.birth) ? me.birth : '' },
    lang: normLang(s.lang),
    cats: { ...DEFAULT_CATS, ...(s.cats && typeof s.cats === 'object' ? s.cats : {}) },
  };
  for (const k of Object.keys(DEFAULT_CATS)) store.cats[k] = !!store.cats[k];
  return store;
}
const store = load();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ me: store.me, lang: store.lang, cats: store.cats }));
    localStorage.removeItem(OLD_KEY);
  } catch { /* private mode */ }
}
try { if (localStorage.getItem(OLD_KEY) && !localStorage.getItem(KEY)) save(); } catch { /* ignore */ }

// ---- state -------------------------------------------------------------------
let today = todayUTC();
const shared = parseShare(location.search, today);
let view = shared ? { name: shared.name, birth: shared.birth } : null; // someone else's page
let focusDay = shared?.m ?? null;
let i18n = makeI18n(store.lang || shared?.lang || detectLang());
let nUp = 12;
const openX = new Set();
let partyShown = false;
const plat = platform();

/** The person on screen. */
function person() {
  if (view) return { ...view, shared: true };
  if (store.me.birth) return { ...store.me, mine: true };
  return { ...SAMPLE, sample: true };
}

let cache = { key: '', list: [], all: null };
function entriesFor(birth) {
  const key = birth + JSON.stringify(store.cats);
  if (cache.key !== key) cache = { key, list: curate(mergeByDay(candidates(lastDay(birth)), store.cats), lifeYearFn(birth)), all: null };
  return cache.list;
}
/** Any milestone day, even one not picked (used by shared ?m= links). */
function entryForDay(birth, day) {
  const picked = entriesFor(birth).find(e => e.day === day);
  if (picked) return picked;
  if (!cache.all) cache.all = mergeByDay(candidates(lastDay(birth)));
  return cache.all.find(e => e.day === day) || { day, items: [{ day, kind: 'custom', score: 0 }], score: 0, star: false };
}

// ---- helpers -----------------------------------------------------------------
const t = (...a) => i18n.t(...a);
function summaryOf(e, p) {
  const parts = [...new Set(e.items.map(c => (NUMBER_KINDS.has(c.kind) ? t('daysOldSummary', { n: i18n.num(e.day) }) : i18n.label(c))))];
  return (p.name ? p.name + ': ' : '') + parts.join(' · ');
}
const milestoneURL = (p, day) => shareURL(baseURL(), { birth: p.birth, name: p.name, lang: i18n.lang, m: day });
const personURL = p => shareURL(baseURL(), { birth: p.birth, name: p.name, lang: i18n.lang });
const eventOf = (e, p) => {
  const url = milestoneURL(p, e.day);
  const description = `${i18n.explain(e)[0]}\n\n${url}`;
  return { birth: p.birth, day: e.day, date: dateOfDay(toUTC(p.birth), e.day), summary: summaryOf(e, p), description, url };
};

function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast.tm);
  toast.tm = setTimeout(() => el.classList.remove('on'), ms);
}

const svg = d => `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
const ICON_CAL = svg('M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 12v5M9.5 14.5h5');
const ICON_SHARE = svg('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6');
const ICON_FILE = svg('M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 14l2 2 4-4');

// ---- rendering -----------------------------------------------------------------
function renderStatic() {
  document.documentElement.lang = i18n.lang === 'pt' ? 'pt-PT' : 'en';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === i18n.lang));
  $('orb').setAttribute('aria-label', t('orreryLabel'));
}

function render() {
  renderStatic();
  const p = person();
  const birthUTC = toUTC(p.birth);
  const now = dayNumber(birthUTC, today);
  const list = entriesFor(p.birth);
  const up = list.filter(e => e.day >= now);
  const past = list.filter(e => e.day < now).reverse();

  // banner
  $('banner').hidden = !p.shared;
  if (p.shared) {
    $('bannerText').textContent = p.name ? t('viewing', { name: p.name }) : t('viewingAnon');
    $('backMine').hidden = !store.me.birth;
  }

  // title + count
  const title = p.name ? t('titleName', { name: p.name }) : t('titleYou');
  $('title').textContent = title;
  document.title = `${p.name ? title + ' · ' : ''}${t('brand')}`;
  $('todayPre').textContent = p.name ? t('todayName', { name: p.name }) : t('todayYou');
  $('count').textContent = i18n.num(now);

  // form + notes
  $('f').hidden = !!p.shared;
  $('note').hidden = !!p.shared;
  if (document.activeElement !== $('name')) $('name').value = store.me.name;
  if (document.activeElement !== $('bd')) $('bd').value = store.me.birth;
  $('bd').max = new Date(today).toISOString().slice(0, 10);
  $('note').textContent = p.sample ? t('sampleNote') : t('savedNote');
  $('shareBox').hidden = !!p.sample;

  renderNext(p, birthUTC, now, up);
  drawOrb();
  $('orbInfo').textContent = t('x_picture');

  // chips
  $('chips').innerHTML = Object.keys(DEFAULT_CATS).map(k => `<button class="chip" type="button" data-k="${k}" aria-pressed="${store.cats[k]}">${esc(t('cat_' + k))}</button>`).join('');

  // focus milestone
  const focus = focusDay != null && p.shared ? entryForDay(p.birth, focusDay) : null;
  renderFocus(focus, birthUTC, now);
  if (focus) {
    const idx = up.findIndex(e => e.day === focus.day);
    if (idx >= nUp) nUp = idx + 1;
    if (past.some(e => e.day === focus.day)) $('pastBox').open = true;
  }

  const anyCat = Object.values(store.cats).some(Boolean);
  $('up').innerHTML = up.length ? up.slice(0, nUp).map(e => rowHTML(e, birthUTC, now, 'up', focus)).join('') : `<li class="empty">${esc(t(anyCat ? 'noneYet' : 'empty'))}</li>`;
  $('moreUp').hidden = up.length <= nUp;
  $('past').innerHTML = past.length ? past.map(e => rowHTML(e, birthUTC, now, 'past', focus)).join('') : `<li class="empty">${esc(t(anyCat ? 'noneYet' : 'empty'))}</li>`;
  $('pastSum').textContent = t('past', { n: i18n.num(past.length) });

  renderHow();
}

function renderNext(p, birthUTC, now, up) {
  const nx = $('next');
  const hit = up.find(e => e.day === now);
  const age = d => t('age', { n: i18n.dec(ageYears(d)) });
  let h = '';
  if (hit) {
    nx.className = 'next party';
    h = `<small>${esc(t('todayIs'))}</small><div class="big">${esc(i18n.what(hit))}</div><p>${esc(t('celebrate', { n: i18n.num(now) }))}</p>`;
    if (!partyShown) { partyShown = true; confetti(); }
  } else if (up.length) {
    const n = up[0];
    nx.className = 'next';
    h = `<small>${esc(t('nextIn', { when: i18n.rel(n.day - now) }))}</small><div class="big">${esc(i18n.what(n))}</div><p>${esc(i18n.date(dateOfDay(birthUTC, n.day)))} · ${esc(age(n.day))}</p>`;
  } else {
    nx.className = 'next';
    h = `<small>${esc(t('nothingLeft'))}</small><div class="big">${esc(t(Object.values(store.cats).every(Boolean) ? 'past100' : 'pickCat'))}</div>`;
  }
  const from = hit ? now : up[0]?.day ?? Infinity;
  const big = up.find(e => e.star && e.day > from);
  if (big) h += `<p class="nb">${esc(t('nextBig', { what: i18n.what(big), date: i18n.date(dateOfDay(birthUTC, big.day)), when: i18n.rel(big.day - now) }))}</p>`;
  nx.innerHTML = h;
}

const explainHTML = e => i18n.explain(e).map(s => `<p>${esc(s)}</p>`).join('');

function rowHTML(e, birthUTC, now, where, focus) {
  const id = `${where}-${e.day}`;
  const xo = openX.has(id);
  const cls = ['row', e.star && 'star', focus && focus.day === e.day && 'hl'].filter(Boolean).join(' ');
  const tag = e.star ? `<span class="tag">★ ${esc(t('big'))}</span>` : '';
  const cal = where === 'up' ? `<button class="info" type="button" data-cal="${e.day}" aria-haspopup="dialog" aria-label="${esc(t('shareCal'))}">${ICON_CAL}<span>${esc(t('sheetTitle'))}</span></button>` : '';
  return `<li class="${cls}" id="r-${id}">
<div class="when">${esc(i18n.date(dateOfDay(birthUTC, e.day)))}<small>${esc(i18n.rel(e.day - now))}</small></div>
<div class="dn">${i18n.num(e.day)}</div>
<div class="what">${esc(i18n.what(e))}${tag}<small>${esc(t('age', { n: i18n.dec(ageYears(e.day)) }))}</small></div>
<div class="acts"><button class="info" type="button" data-x="${id}" aria-expanded="${xo}" aria-controls="x-${id}"><span aria-hidden="true">i</span><span>${esc(t('explain'))}</span></button>${cal}</div>
<div class="x-text" id="x-${id}"${xo ? '' : ' hidden'}>${explainHTML(e)}</div>
</li>`;
}

function actionsHTML(e) {
  const btn = {
    ics: ['ics', t('calIcs')],
    google: ['google', t('calGoogle')],
    outlook: ['outlook', t('calOutlook')],
  };
  let h = buttonOrder(plat).map((k, n) => `<button class="btn${n === 0 ? ' primary' : ''}" type="button" data-act="${btn[k][0]}" data-day="${e.day}">${ICON_CAL}${esc(btn[k][1])}</button>`).join('');
  if (plat.crios) h += `<p class="hint">${esc(t('crios'))}</p>`;
  h += '<hr>';
  h += `<button class="btn" type="button" data-act="link" data-day="${e.day}">${ICON_SHARE}${esc(t('shareLink'))}</button>`;
  if (canShareFile(new File(['x'], 'x.ics', { type: 'text/calendar' }))) h += `<button class="btn" type="button" data-act="file" data-day="${e.day}">${ICON_FILE}${esc(t('sendFile'))}</button>`;
  return `<div class="acts-list">${h}</div>`;
}

function renderFocus(e, birthUTC, now) {
  const el = $('focus');
  el.hidden = !e;
  if (!e) return;
  const d = e.day - now;
  el.innerHTML = `<small>${esc(t('focusKicker'))}</small>
<h2>${esc(i18n.what(e))}${e.star ? ` <span class="tag">★ ${esc(t('big'))}</span>` : ''}</h2>
<p class="when">${esc(i18n.dateFull(dateOfDay(birthUTC, e.day)))} · ${esc(i18n.rel(d))} · ${esc(t('age', { n: i18n.dec(ageYears(e.day)) }))}</p>
<div class="x-text">${explainHTML(e)}${d < 0 ? `<p>${esc(t('focusPast'))}</p>` : ''}</div>
${d >= 0 ? actionsHTML(e) : ''}`;
}

function renderHow() {
  const P = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus'];
  const nums = ['thousand', 'seqUp', 'seqDown', 'repdigit', 'days100'];
  $('howBody').innerHTML = `<h2>${esc(t('how'))}</h2><div class="cols"><div>
<h3>${esc(t('howWhat'))}</h3><p>${esc(t('x_what'))}</p>
<ul>${nums.map(k => `<li>${esc(t('x_' + k))}</li>`).join('')}</ul><p>${esc(t('x_star'))}</p>
<h3>${esc(t('howPlanets'))}</h3><p>${esc(t('x_planets'))}</p>
<ul>${P.map(id => `<li><b>${esc(i18n.planet(id))}</b>: ${esc(i18n.planetLine(id))}</li>`).join('')}</ul>
</div><div>
<h3>${esc(t('howPicture'))}</h3><p>${esc(t('x_picture'))}</p>
<h3>${esc(t('howAlign'))}</h3>${['birthSky', 'grand', 'five'].map(a => `<p><b>${esc(i18n.alignHead(a))}</b><br>${esc(i18n.alignText(a))}</p>`).join('')}
<h3>${esc(t('howPick'))}</h3><p>${esc(t('x_pick'))}</p>
</div></div>`;
}

const orb = $('orb');
function drawOrb() {
  const p = person();
  const now = Math.max(0, (today - toUTC(p.birth)) / 86_400_000);
  drawOrrery(orb, now, PLANETS.map(pl => ({ name: i18n.planet(pl.id), period: pl.period, color: pl.color })));
  $('leg').innerHTML = PLANETS.map(pl => {
    const { years, pct } = planetAge(now, pl.period);
    return `<span><i style="background:${pl.color}"></i>${esc(t('legend', { planet: i18n.planet(pl.id), y: i18n.num(years), p: pct }, years))}</span>`;
  }).join('');
}
new ResizeObserver(drawOrb).observe(orb);

// ---- confetti (one burst) --------------------------------------------------------
function confetti() {
  if (reducedMotion()) return;
  const c = Object.assign(document.createElement('canvas'), { className: 'confetti' });
  c.setAttribute('aria-hidden', 'true');
  document.body.append(c);
  const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const cols = ['#ffd23f', '#ff6b4a', '#8fe3ec', '#ffffff', '#5fb8ff', '#f6cf86'];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, s: 5 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0] }));
  const t0 = performance.now();
  (function tick(tm) {
    const k = (tm - t0) / 1800;
    g.clearRect(0, 0, W, H);
    for (const q of ps) {
      q.vy += 0.35; q.vx *= 0.99; q.x += q.vx; q.y += q.vy; q.r += q.vr;
      g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); g.restore();
    }
    if (k < 1) requestAnimationFrame(tick); else c.remove();
  })(t0);
}

// ---- calendar sheet + actions ------------------------------------------------------
function openSheet(day) {
  const p = person();
  const b = toUTC(p.birth);
  const e = entryForDay(p.birth, day);
  $('sheetTitle').textContent = i18n.what(e);
  $('sheetDate').textContent = `${i18n.dateFull(dateOfDay(b, day))} · ${i18n.rel(day - dayNumber(b, today))}`;
  $('sheetBody').innerHTML = actionsHTML(e);
  const d = $('sheet');
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
}

async function act(kind, day) {
  const p = person();
  const ev = eventOf(entryForDay(p.birth, day), p);
  const filename = `${i18n.lang === 'pt' ? 'diaversario' : 'dayversary'}-${day}.ics`;
  if (kind === 'ics') {
    const r = await deliverIcs(icsText(ev), filename, plat);
    if (r === 'downloaded') toast(t('icsDone'));
  } else if (kind === 'google') {
    window.open(googleURL(ev), '_blank', 'noopener');
  } else if (kind === 'outlook') {
    window.open(outlookURL(ev), '_blank', 'noopener');
  } else if (kind === 'link') {
    const r = await shareLink({ title: ev.summary, text: t('shareMilestoneText', { summary: ev.summary, date: i18n.date(ev.date) }), url: ev.url });
    if (r === 'copied') toast(t('copied'));
    else if (r === 'failed') prompt(t('copyFail'), ev.url);
  } else if (kind === 'file') {
    await sendIcsFile(icsText(ev), filename, ev.summary);
  }
}

// ---- events ------------------------------------------------------------------------
document.querySelector('.seg').addEventListener('click', e => {
  const b = e.target.closest('[data-lang]');
  if (!b || !LANGS.includes(b.dataset.lang)) return;
  store.lang = b.dataset.lang;
  i18n = makeI18n(store.lang);
  save();
  render();
});

$('f').addEventListener('submit', e => {
  e.preventDefault();
  const birth = $('bd').value;
  const err = validateBirth(birth, today);
  $('err').textContent = err ? t('err_' + err) : '';
  if (err) { $('bd').focus(); return; }
  store.me = { name: cleanName($('name').value), birth };
  save();
  nUp = 12;
  render();
});
$('clr').addEventListener('click', () => {
  store.me = { name: '', birth: '' };
  $('err').textContent = '';
  $('name').value = ''; $('bd').value = '';
  save();
  render();
});

function leaveShared() {
  view = null; focusDay = null; nUp = 12;
  history.replaceState(null, '', baseURL());
  render();
  window.scrollTo({ top: 0 });
}
$('saveMine').addEventListener('click', () => {
  store.me = { name: view.name, birth: view.birth };
  save();
  leaveShared();
});
$('backMine').addEventListener('click', leaveShared);

$('sharePage').addEventListener('click', async () => {
  const p = person();
  const url = personURL(p);
  const title = p.name ? t('titleName', { name: p.name }) : t('titleYou');
  const r = await shareLink({ title: `${title} · ${t('brand')}`, text: t('shareText', { title }), url });
  if (r === 'copied') toast(t('copied'));
  else if (r === 'failed') prompt(t('copyFail'), url);
});

$('chips').addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (!c) return;
  store.cats[c.dataset.k] = !store.cats[c.dataset.k];
  save();
  render();
});
$('moreUp').addEventListener('click', () => { nUp += 24; render(); });

function onListClick(e) {
  const x = e.target.closest('[data-x]');
  if (x) {
    const id = x.dataset.x, panel = $('x-' + id), open = panel.hidden;
    panel.hidden = !open;
    x.setAttribute('aria-expanded', String(open));
    if (open) openX.add(id); else openX.delete(id);
    return;
  }
  const c = e.target.closest('[data-cal]');
  if (c) openSheet(+c.dataset.cal);
}
$('up').addEventListener('click', onListClick);
$('past').addEventListener('click', onListClick);

const onAct = e => {
  const b = e.target.closest('[data-act]');
  if (b) { e.preventDefault(); act(b.dataset.act, +b.dataset.day); }
};
$('sheetBody').addEventListener('click', onAct);
$('focus').addEventListener('click', onAct);
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); }); // tap on the backdrop

$('orbInfoBtn').addEventListener('click', () => {
  const b = $('orbInfoBtn'), box = $('orbInfo'), open = box.hidden;
  box.hidden = !open;
  b.setAttribute('aria-expanded', String(open));
});

// A new day while the tab stayed open
const refresh = () => { const t0 = todayUTC(); if (t0 !== today) { today = t0; render(); } };
window.addEventListener('focus', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

render();
