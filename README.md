# Dayversary

**Live:** https://retrofootprints.github.io/diaversarios/

A small static site that shows the fun day-versaries of someone's life: 10,000 days old, 12,345 days old, the 3rd Jupiter birthday, a personal planet line-up. It works in English and European Portuguese.

- No backend, no build step, no dependencies. Plain HTML, CSS and ES modules.
- Nothing leaves the browser. The birthdate is kept in `localStorage`. The only external request is Google Fonts.
- Share a person (`?d=1993-06-15&n=Ana&l=pt`) or one milestone (`&m=12345`). Add any milestone to Apple Calendar, Outlook or Google Calendar.

See [PLAN.md](PLAN.md) for the full spec.

## Layout

```
index.html        page shell + Open Graph tags
css/style.css     mobile-first styles, light + dark
js/app.js         boot, state, rendering, events
js/dates.js       UTC date math, life years (pure)
js/milestones.js  candidates, scores, alignments (pure)
js/curate.js      0–3 picks per life year (pure)
js/orrery.js      SVG planet picture
js/calendar.js    .ics, Google and Outlook links
js/share.js       share URLs, Web Share, clipboard
js/i18n.js        EN + PT-PT strings and formatting
test/             node --test for the pure modules
og.png            1200×630 share preview
```

## Run locally

ES modules need a web server, so `file://` won't work:

```sh
python -m http.server 8000     # then open http://localhost:8000
npm test                       # Node 20+, no install needed
```

## Deploy to GitHub Pages

1. Push to `main`.
2. In the repo, go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then **`main`** and **`/ (root)`**, and save.
3. A minute later the site is at `https://<user>.github.io/<repo>/`. `.nojekyll` makes Pages serve the files as they are.

All paths are relative, so the site works under any repo name. The only absolute URLs are `og:url` / `og:image` in `index.html`, because link-preview crawlers require them. If the repo or user name changes, update those.

## Notes and decisions

- **Alignment days are computed, not hard-coded.** The scan gives *back to your birth sky* = day **11,696** (PLAN says ~11,698), *grand alignment* = **14,023** (exact) and *five-planet line-up* = **16,344** (PLAN says ~16,342). All three still meet the plan's limits (≤ 22°, < 7°, ≤ 22°). The tests allow ±3 days for the two approximate ones.
- **Curated list:** it matches PLAN.md Appendix A exactly with 365.2425-day years. With real calendar birthdays, the three snapshot birthdates (1993-06-15, 2000-02-29, 1980-01-01) produce exactly the same years.
- **Portuguese name:** the word is *diaversário* and the brand shows as *Diaversário* in Portuguese. Technical IDs (storage key, calendar UID, PRODID) stay `dayversary`.
- **Portuguese name phrasing:** "Diaversários de Ana" instead of "da Ana", because the app can't know whether a name needs *da* or *do*.
- **Earth in the orrery:** Earth is drawn and listed in the legend, because the alignments include it.

## Device test results

Calendar handling differs by platform, so it needs real phones. Status:

| Device / browser | .ics | Google | Outlook.com | Share link | Send .ics file |
|---|---|---|---|---|---|
| iPhone Safari | not tested yet | not tested yet | not tested yet | not tested yet | not tested yet |
| iPhone Chrome | not tested yet (Google first + Safari hint shown) | not tested yet | — | not tested yet | not tested yet |
| Android Chrome (Google / Samsung Calendar) | not tested yet | not tested yet | — | not tested yet | not tested yet |
| Windows Chrome/Edge → Outlook | not tested yet | — | not tested yet | — | — |
| macOS Safari → Calendar | not tested yet | — | — | — | — |

Checked automatically in headless Chrome (desktop + 360 px mobile emulation):

- No horizontal scroll at 360, 768 and 1280 px, in light and dark mode.
- `.ics` content: one VEVENT, CRLF, folding, alarm, stable UID (also covered by unit tests).
- Shared links don't overwrite the saved date. `?l=pt` switches language when none is saved. The `?m=` focus card shows and the row is highlighted.
- v1 → v2 storage migration, validation messages, celebration card + confetti.

The Outlook.com deeplink uses the documented `deeplink/compose` format but hasn't been tried with a signed-in account. If it turns out to be unreliable, remove `outlook` from `buttonOrder()` in `js/calendar.js`. The `.ics` button already covers Outlook desktop.
