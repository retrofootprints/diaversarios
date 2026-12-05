# Dayversary — build plan for Claude Code

You are building **Dayversary**: a static website, hosted on GitHub Pages, that shows the fun "day-versaries" in someone's life (10,000 days old, 12,345 days old, 3rd Jupiter birthday, a personal planet alignment…). There is no backend and no build step. Everything runs in the browser.

A working prototype is included as `index.html` (single file). **Keep its look**: ultramarine hero band, sun-yellow accent, Unbounded + DM Sans, the live planet picture ("orrery"), the "Coming up" list, the collapsible "Already happened" list. Restructure the code as described below and add the new features.

---

## 0. Ground rules

- **Mobile first.** Design and test at 360 px wide first, then tablet/desktop. No horizontal scrolling at 360 px. Tap targets ≥ 44 px. Inputs ≥ 16 px font (stops iOS zoom).
- Plain HTML + CSS + vanilla JS **ES modules** (`<script type="module">`). No framework, no bundler, no npm runtime deps. Node is only used for tests.
- All paths relative (site may live at `https://<user>.github.io/<repo>/`).
- Nothing leaves the browser. No analytics, no external requests except Google Fonts.
- Light and dark mode via `prefers-color-scheme` (prototype already uses `light-dark()`).
- `prefers-reduced-motion` respected.

## 1. Repo layout

```
/
├─ index.html
├─ css/style.css
├─ js/
│  ├─ app.js          # boot, state, rendering, event wiring
│  ├─ dates.js        # pure date math (UTC-based)
│  ├─ milestones.js   # pure: candidate generation + scoring
│  ├─ curate.js       # pure: pick 0–3 per life year
│  ├─ orrery.js       # SVG planet picture
│  ├─ calendar.js     # .ics + Google/Outlook links
│  ├─ share.js        # URL params, Web Share, clipboard
│  └─ i18n.js         # strings EN + PT-PT, formatting helpers
├─ test/              # node --test, for the pure modules
├─ .nojekyll
├─ README.md          # what it is + how to deploy to GitHub Pages
└─ PLAN.md            # this file
```

`package.json` only for `"test": "node --test"`; no dependencies.

## 2. Date math (`dates.js`)

- Parse `YYYY-MM-DD` into a UTC midnight timestamp: `Date.UTC(y, m-1, d)`. Never `new Date("YYYY-MM-DD")` mixed with local time.
- "Today" = the user's **local** calendar date converted to UTC midnight: `Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())`.
- `dayNumber(today) = (todayUTC - birthUTC) / 86_400_000`. **Day 0 is the birth date.** "10,000 days old" falls on birth + 10,000.
- `dateOfDay(n) = birthUTC + n * 86_400_000`, formatted with `timeZone: 'UTC'`.
- **Life year** (used for curation): year *k* runs from the k-th Earth birthday (inclusive) to the (k+1)-th (exclusive), using real calendar birthdays. Born 29 Feb → birthday on 28 Feb in non-leap years.
- Validation: date must be a real date, not in the future, not before 1900.

Unit test: leap years, Feb 29 births, DST-change days (no off-by-one), birth = today.

## 3. Milestone candidates (`milestones.js`)

Generate every candidate day from 1 to the end of life year 100. Each candidate: `{ day, kind, n?, key, score }`. `key` is used for i18n labels and explanations.

| Kind | Days | Score |
|---|---|---|
| `days100` | 100 | 70 |
| `half` | 500, 1,500, 2,500 … (x,500 that aren't thousands) | 30 if < 10,000, else 12 |
| `thousand` | every 1,000 | 100 if multiple of 10,000 · 80 if multiple of 5,000 · else 50 |
| `seqUp` | 1234, 2345 … 6789, 12345, 23456, 34567 | 4-digit 62 · 5-digit 95 |
| `seqDown` | 4321, 5432 … 9876 (5-digit ones fall past 100 y) | 4-digit 45 · 5-digit 85 |
| `repdigit` | 1111 … 9999, 11111, 22222, 33333 | 4-digit 55 · 5-digit 90 |
| `planet` Mercury | **1st, then only every 100th** | 1st 40 · 100th/200th… 60 |
| `planet` Venus | **1st, then only every 10th** | 1st 40 · multiple of 50 → 55 · other multiples of 10 → 35 |
| `planet` Mars | **1st, then only every 10th** | 1st 40 · 10th/20th… 58 |
| `planet` Jupiter | every one | 72 |
| `planet` Saturn | every one | 92 |
| `planet` Uranus | every one | 96 |
| `align` birthSky | day 11,698 | 75 |
| `align` grand | day 14,023 | 88 |
| `align` five | day 16,342 | 70 |

Planet orbital periods (Earth days): Mercury 87.969 · Venus 224.701 · Earth 365.2425 · Mars 686.980 · Jupiter 4,332.59 · Saturn 10,759.22 · Uranus 30,688.5. The n-th planet birthday is day `Math.round(n * period)`.

**Merging:** if two candidates fall on the same day, merge them into one entry with both labels, score = max + 5.

**Star (★ "Big one"):** score ≥ 70.

**Alignments** — compute them, don't hard-code only the numbers: write a function that, for days 1…36,600, finds the days where the angles `(day / period) mod 1` of a set of planets fit in the smallest arc. Expected results (assert in tests):
- Mercury + Venus + Earth + Mars all within ~22° of 0° (their birth position): around **day 11,698** (age 32.0).
- Mercury + Venus + Earth + Mars within a 7° arc (any direction): **day 14,023** (age 38.4). The only time in 100 years within 10°.
- Mercury + Venus + Earth + Mars + Jupiter within a 22° arc: **day 16,342** (age 44.7). The only one after birth.
These day numbers are the same for everyone, because everyone starts aligned at day 0.

## 4. Curation (`curate.js`)

For each life year 0…100:
1. Take that year's candidates (only from categories the user has switched on), sorted by score, highest first.
2. Pick at most 2. Skip a candidate if it's within 45 days of one already picked.
3. A 3rd pick is allowed only if its score ≥ 70.
4. A year may end up with 1 or 0 picks. That is fine. Do **not** add filler.

The "Coming up" and "Already happened" lists show **curated picks only**.

Test: snapshot the curated list for years 0–100 and compare it with the table in Appendix A.

## 5. UI

Keep the prototype layout and style. Changes:

### Header
- Brand "Dayversary" on the left. **Language toggle EN | PT** on the right (segmented button, 44 px).

### Hero (blue band)
- Name field (optional) + birthdate field + Save. Name is used as "Ana's dayversaries" / "Os dayversários da Ana".
- "Today you are N days old".
- Next-up card: what, date, "in X days", age. If there's a ★ one further away, show "Next big one: …".
- On the day itself: yellow celebration card (+ one confetti burst; skip it if reduced motion is on).
- Orrery picture + legend (planet: age, % of the way to the next birthday). Add an **ⓘ** button that opens the "How the planet picture works" explanation.
- "Saved only in this browser." note.

### Coming up
- Category filter chips: Thousands · Sequences · Planets (alignments are part of Planets). Saved in localStorage.
- Each row: date · "in X days" · label(s) + ★ · age · day number.
- Each row has two actions:
  - **ⓘ** expands an explanation inline (no hover tooltips, because it has to work on phones). See §7.
  - **Share / add to calendar** (one button) opens a small sheet. See §6.
- Show the next 12. "Show more" adds 24.

### Already happened
- Collapsible `<details>`, newest first, same rows (no calendar action).

### How it works
- A section at the bottom with the full explanations from §7: what a dayversary is, planet birthdays, the planet picture, the three alignments, and how picks are chosen per year.

### Remove
- The prototype's "Add all to calendar" button. Don't export everything.

## 6. Sharing and calendar

### 6.1 Share link for a person (gift use case)
- URL format: `?d=1993-06-15&n=Ana&l=pt`. `d` required, `n` and `l` optional. Use `URLSearchParams`. Always encode the name.
- Opening a link with `d`:
  - Show that person's page. **Don't overwrite** the visitor's own saved birthdate.
  - Show a banner: "You're viewing Ana's dayversaries." with buttons **Save as mine** / **Back to mine** (the second only if the visitor has their own saved date).
  - `l` sets the language for that visit if the visitor has no saved language.
- "Share this page" button in the hero. It uses `navigator.share({ title, text, url })` where available (phones). Otherwise it copies to the clipboard and shows a "Link copied" toast.
- Note under the button: "The link contains the birthdate."

### 6.2 Share one milestone
- URL format: `?d=1993-06-15&n=Ana&m=12345` (`m` = day number).
- Opening it: the page renders normally, then shows a **focused milestone card** at the top (what, date, countdown, explanation, calendar buttons), and that row is highlighted in the list.
- The row's share sheet offers:
  1. **Add to calendar** buttons (§6.3).
  2. **Share link** to this milestone (Web Share / copy).
  3. On phones that support it (`navigator.canShare({ files: [file] })`): **Send as calendar file**, which shares the `.ics` file via the share sheet (WhatsApp, Mail…).

### 6.3 Calendar: what is standard
- The universal format is **iCalendar (`.ics`, RFC 5545)**. Apple Calendar, Outlook (desktop + Windows) and Google Calendar all import it. How it's *opened* differs by platform, so offer three buttons and order them by platform:
  - **Apple / Outlook / other (.ics)**: a single-event `.ics` file.
  - **Google Calendar**: a URL template, no file needed (most reliable on Android):
    `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=YYYYMMDD/YYYYMMDD&details=…`
    All-day: end date = the day after (exclusive).
  - **Outlook.com / Microsoft 365**: a deeplink compose URL (`https://outlook.live.com/calendar/0/deeplink/compose?subject=…&startdt=YYYY-MM-DD&enddt=YYYY-MM-DD&allday=true&body=…`). Check it works before shipping. If it's unreliable, drop it, since `.ics` covers Outlook desktop.
  - Order: iOS/macOS → .ics first. Android → Google first. Others → .ics first.
- `.ics` content, one VEVENT:
  ```
  BEGIN:VCALENDAR
  VERSION:2.0
  PRODID:-//Dayversary//EN
  CALSCALE:GREGORIAN
  METHOD:PUBLISH
  BEGIN:VEVENT
  UID:<d>-<day>@dayversary
  DTSTAMP:<UTC now, YYYYMMDDTHHMMSSZ>
  DTSTART;VALUE=DATE:<YYYYMMDD>
  DTEND;VALUE=DATE:<YYYYMMDD + 1>
  SUMMARY:<"Ana: 12,345 days old">
  DESCRIPTION:<short explanation + milestone share URL>
  URL:<milestone share URL>
  BEGIN:VALARM
  ACTION:DISPLAY
  DESCRIPTION:<summary>
  TRIGGER:-PT15H
  END:VALARM
  END:VEVENT
  END:VCALENDAR
  ```
  - CRLF line endings, UTF-8 (Portuguese accents), escape `\ ; ,` and newlines (`\n`), fold lines at 75 octets.
  - DTEND **must** differ from DTSTART (iOS rejects equal ones).
  - Use the *same* UID for the same person + milestone, so re-adding updates it instead of duplicating.
  - The alarm fires at 09:00 the day before (all-day event starts at 00:00, so −15 h).
- How to deliver the `.ics`:
  - Default: `Blob([text], {type: 'text/calendar;charset=utf-8'})` + `<a download="dayversary-12345.ics">`.
  - iOS Safari has a history of trouble with blob downloads. On iOS, try `navigator.share({ files: [new File([text], name, {type:'text/calendar'})] })` first. If that isn't available, fall back to the blob link, then to a `data:text/calendar;charset=utf-8,…` URL.
  - Chrome on iOS historically fails `.ics` downloads. Detect it (`CriOS` in the UA) and put the Google button first, with a hint: "For Apple Calendar, open this page in Safari."
- **Test matrix (real devices):** iPhone Safari, iPhone Chrome, Android Chrome (Google Calendar + Samsung Calendar), Windows Chrome/Edge → Outlook, macOS Safari → Calendar. Write the results in the README.

### 6.4 Share previews
- GitHub Pages can't make per-person previews. Add static Open Graph tags (title, description, a 1200×630 `og.png` of the orrery in brand colours) so shared links look good everywhere.

## 7. Explanations (EN + PT-PT copy)

Put all of these in `i18n.js`. Use them in the row ⓘ panels, the focused milestone card, the .ics DESCRIPTION, and the "How it works" section.

**What's a dayversary?**
- EN: A dayversary is a day when you reach a fun number of days alive, like 10,000 or 12,345. Day 0 is the day you were born.
- PT: Um dayversário é o dia em que chegas a um número especial de dias de vida, como 10 000 ou 12 345. O dia 0 é o dia em que nasceste.

**Planet birthdays (generic)**
- EN: Your Mars birthday is the day you'd turn a year older if you lived on Mars. A year there is how long the planet takes to go once around the Sun: 687 Earth days. So your 10th Mars birthday is 6,870 days after you were born. Mercury and Venus are so fast that we only count their round ones.
- PT: O teu aniversário em Marte é o dia em que farias anos se vivesses em Marte. Lá, um ano é o tempo que o planeta demora a dar uma volta ao Sol: 687 dias terrestres. Por isso, o teu 10.º aniversário em Marte é 6870 dias depois de nasceres. Mercúrio e Vénus são tão rápidos que só contamos os números redondos.

Per-planet one-liners (year length → how often):
- Mercury / Mercúrio: 88 days, about 4 a year / 88 dias, cerca de 4 por ano
- Venus / Vénus: 225 days, about every 7½ months / 225 dias, cerca de 7 meses e meio
- Mars / Marte: 687 days, every 1 year and 10½ months / 687 dias, a cada 1 ano e 10 meses e meio
- Jupiter / Júpiter: 11.9 years / 11,9 anos
- Saturn / Saturno: 29.5 years. Astrologers call the first one the "Saturn return" / 29,5 anos. Os astrólogos chamam ao primeiro o "regresso de Saturno"
- Uranus / Úrano: 84 years, which few people reach / 84 anos, e poucas pessoas lá chegam

**The planet picture (orrery)**
- EN: This is your personal solar system, not the real sky. On the day you were born every planet starts at the top, like clock hands at 12. Each one goes round once per year on that planet: Mercury every 88 days, Saturn every 29½ years. The coloured trail shows how far each one is into its current year.
- PT: Este é o teu sistema solar pessoal, não o céu real. No dia em que nasceste, todos os planetas começam no topo, como ponteiros de um relógio nas 12. Cada um dá uma volta por cada ano nesse planeta: Mercúrio a cada 88 dias, Saturno a cada 29 anos e meio. O rasto colorido mostra quanto já percorreu do ano atual.

**Back to your birth sky (day 11,698, ~32 years)**
- EN: Mercury, Venus, Earth and Mars all come back close to the top together, the closest they ever get to the picture on the day you were born. Mercury has done 132 laps, Venus 52, Earth 32 and Mars 17.
- PT: Mercúrio, Vénus, Terra e Marte voltam juntos para perto do topo. É o mais perto que alguma vez ficam da imagem do dia em que nasceste. Mercúrio deu 132 voltas, Vénus 52, a Terra 32 e Marte 17.

**Grand alignment (day 14,023, ~38.4 years)**
- EN: The four inner planets line up within 7° of each other, all pointing the same way. It's the tightest line-up of your life and happens only once in 100 years. It falls on the same day number for everyone, because everyone starts aligned.
- PT: Os quatro planetas interiores alinham-se a menos de 7° uns dos outros, todos a apontar para o mesmo lado. É o alinhamento mais perfeito da tua vida e só acontece uma vez em 100 anos. Cai no mesmo dia para toda a gente, porque todos começamos alinhados.

**Five-planet line-up (day 16,342, ~44.7 years)**
- EN: Jupiter joins the four inner planets: all five fit in a 22° slice. Apart from the day you were born, it's the only time it happens. Saturn and Uranus never rejoin.
- PT: Júpiter junta-se aos quatro planetas interiores: os cinco cabem numa fatia de 22°. Além do dia em que nasceste, é a única vez que acontece. Saturno e Úrano nunca voltam a juntar-se.

**Number milestones** (short ⓘ text per kind)
- thousand: EN "Every 1,000 days, about every 2 years and 9 months." · PT "A cada 1000 dias, cerca de 2 anos e 9 meses."
- seqUp / seqDown: EN "The digits count up (or down) in order." · PT "Os algarismos seguem por ordem, a subir (ou a descer)."
- repdigit: EN "Every digit is the same." · PT "Todos os algarismos são iguais."
- days100: EN "Many cultures celebrate a baby's first 100 days." · PT "Em muitas culturas celebram-se os primeiros 100 dias de um bebé."

**How we pick** (How it works section)
- EN: Lots of numbers are "special", so we pick at most two per year of your life, the best ones, and add a third only if it's a big one. Some years have only one, and that's fine.
- PT: Há muitos números "especiais", por isso escolhemos no máximo dois por cada ano de vida, os melhores, e só juntamos um terceiro se for um dos grandes. Alguns anos têm só um, e não faz mal.

## 8. Language (`i18n.js`)

- Two languages only: **English (`en`)** and **European Portuguese (`pt-PT`)**.
- First visit: `navigator.language` starts with `pt` → PT, otherwise EN. The toggle saves the choice in localStorage. The `?l=` share param applies when nothing is saved.
- Set `<html lang>` on switch and re-render everything (no reload).
- Dates/numbers via `Intl` with the active locale (`pt-PT` / `en-GB`). Note: pt-PT groups thousands with a space ("10 000").
- Ordinals: EN "10th Mars birthday" · PT "10.º aniversário em Marte".
- Plurals via `Intl.PluralRules`.
- Product name: keep "Dayversary" as the brand in both. In Portuguese body text use "dayversário".

## 9. Storage

localStorage key `dayversary.v2`:
```json
{ "me": { "name": "", "birth": "1993-06-15" }, "lang": "pt", "cats": { "thousands": true, "sequences": true, "planets": true } }
```
Migrate `dayversary.v1` (prototype: `{bd, cats}`) if present. Wrap all access in try/catch, since private modes can throw.

(Several people + comparisons are planned for a later version. Keep `me` as an object so a `people: []` array can be added later.)

## 10. Build order (one commit each)

1. Restructure into the files in §1, no behaviour change. Mobile layout pass at 360 px.
2. `dates.js` + tests.
3. `milestones.js` + `curate.js` + tests (Appendix A snapshot). Wire into the UI. Remove the "all to calendar" button.
4. i18n (EN/PT-PT) + toggle.
5. Explanations: row ⓘ, orrery ⓘ, How it works.
6. Share links (person + milestone), viewing banner.
7. Calendar: .ics + Google + Outlook buttons, platform ordering, iOS fallbacks.
8. OG image + meta, README with GitHub Pages deploy steps and the device test results.

## 11. Done when

- Works with no horizontal scroll at 360 px, in light and dark mode.
- `npm test` passes, including the curated-list snapshot and the alignment days.
- A link like `?d=2000-01-01&n=Ana&l=pt` opens Ana's page in Portuguese without touching the visitor's saved date.
- A milestone link opens with the focused card. Its calendar file adds a single all-day event with a reminder on iPhone (Safari) and Mac, and the Google button works on Android.
- Deployed on GitHub Pages from `main` (root), with `.nojekyll`.

---

## Appendix A — expected curated list (all categories on; age = life year; ★ = big one)

0 ★100 days · 1st Venus | 1 500 · 1st Mars | 2 1,000 | 3 1,111 · 1,234 | 4 1,500 | 5 2,000 | 6 2,222 · 2,345 | 7 — | 8 3,000 | 9 3,333 · 3,456 | 10 4,000 | 11 ★1st Jupiter | 12 4,444 · 4,567 | 13 ★5,000 | 14 5,432 | 15 5,555 · 5,678 | 16 6,000 | 17 6,543 | 18 6,789 · 10th Mars | 19 7,000 | 20 7,500 · 7,654 | 21 7,777 · 8,000 | 22 — | 23 ★2nd Jupiter · 8,765 | 24 100th Mercury · 8,888 | 25 — | 26 9,500 | 27 9,876 · ★10,000 | 28 10,500 | 29 ★1st Saturn | 30 ★11,111 · 50th Venus | 31 11,500 | 32 ★Back to your birth sky · 12,000 | 33 ★12,345 | 34 12,500 | 35 ★3rd Jupiter | 36 60th Venus | 37 20th Mars | 38 ★Grand alignment | 39 14,500 | 40 — | 41 ★15,000 | 42 15,500 | 43 70th Venus · 16,000 | 44 ★Five-planet line-up | 45 16,500 | 46 17,000 | 47 ★4th Jupiter · 17,500 | 48 200th Mercury | 49 18,000 | 50 18,500 | 51 — | 52 19,000 | 53 19,500 | 54 ★20,000 | 55 90th Venus | 56 20,500 · 30th Mars | 57 21,000 | 58 ★2nd Saturn | 59 ★5th Jupiter | 60 22,000 · ★22,222 | 61 100th Venus | 62 23,000 | 63 — | 64 ★23,456 | 65 24,000 | 66 — | 67 24,500 · 110th Venus | 68 ★25,000 | 69 25,500 | 70 — | 71 ★6th Jupiter | 72 300th Mercury · 26,500 | 73 27,000 | 74 — | 75 40th Mars | 76 28,000 | 77 — | 78 28,500 | 79 29,000 · 130th Venus | 80 29,500 | 81 — | 82 ★30,000 | 83 ★7th Jupiter · 30,500 | 84 ★1st Uranus · 31,000 | 85 — | 86 140th Venus | 87 32,000 | 88 ★3rd Saturn · 32,500 | 89 — | 90 33,000 | 91 ★33,333 · 33,500 | 92 150th Venus | 93 34,000 | 94 ★34,567 · ★8th Jupiter | 95 ★35,000 | 96 400th Mercury | 97 35,500 | 98 160th Venus · 36,000 | 99 36,500 | 100 —

This list was made with life years of 365.2425 days. With real calendar birthdays (§2), a milestone within a day or two of a birthday may move to the neighbouring year. That's expected. Update the snapshot and note any changes in the commit.
