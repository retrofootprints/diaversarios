// Strings (EN + PT-PT) and locale-aware formatting helpers.
import { ALIGN, period } from './milestones.js';

export const LANGS = ['en', 'pt'];
const LOCALE = { en: 'en-GB', pt: 'pt-PT' };

/** First-visit language: Portuguese if the browser prefers it, else English. */
export const detectLang = (nav = globalThis.navigator) => (/^pt\b/i.test(nav?.language || '') ? 'pt' : 'en');
export const normLang = l => (l === 'pt' || /^pt-/i.test(l || '') ? 'pt' : l === 'en' || /^en-/i.test(l || '') ? 'en' : null);

const S = {
  en: {
    brand: 'Dayversary',
    langLabel: 'Language',
    titleYou: 'Your dayversaries',
    titleName: "{name}'s dayversaries",
    todayYou: 'Today you are',
    todayName: 'Today {name} is',
    daysOld: 'days old',
    nameLabel: 'Name (optional)',
    birthLabel: 'Birthdate',
    save: 'Save',
    forget: 'Forget',
    savedNote: 'Saved only in this browser. Nothing is sent anywhere.',
    sampleNote: 'Showing a sample birthdate (15 June 1993). Enter yours above.',
    err_invalid: 'Enter a real date.',
    err_future: 'That date is in the future.',
    err_tooOld: 'Pick a date from 1900 onwards.',
    nextIn: 'Next up, {when}',
    nextBig: 'Next big one: {what}, {date} ({when})',
    todayIs: 'Today is a dayversary!',
    celebrate: 'Day {n} · go celebrate 🎉',
    nothingLeft: 'Nothing left in range',
    pickCat: 'Turn on a category below',
    past100: 'Past 100 years. Impressive!',
    today: 'Today!',
    tomorrow: 'tomorrow',
    yesterday: 'yesterday',
    inDays: { one: 'in {n} day', other: 'in {n} days' },
    daysAgo: { one: '{n} day ago', other: '{n} days ago' },
    age: 'age {n}',
    big: 'Big one',
    comingUp: 'Coming up',
    sub: 'Day 0 is the day you were born. Dates use your local calendar.',
    cat_thousands: 'Thousands',
    cat_sequences: 'Sequences',
    cat_planets: 'Planets',
    showMore: 'Show more',
    empty: 'Turn on a category to see dayversaries.',
    noneYet: 'None yet.',
    past: 'Already happened ({n})',
    legend: '{planet}: age {y}, {p}%',
    orreryLabel: "Your position in each planet's year",
    orreryInfo: 'How the planet picture works',
    explain: 'Explain',
    shareCal: 'Share or add to calendar',
    // sharing
    sharePage: 'Share this page',
    shareNote: 'The link contains the birthdate.',
    copied: 'Link copied',
    copyFail: 'Copy this link:',
    viewing: "You're viewing {name}'s dayversaries.",
    viewingAnon: "You're viewing someone's shared dayversaries.",
    saveAsMine: 'Save as mine',
    backToMine: 'Back to mine',
    focusKicker: 'Shared dayversary',
    focusPast: 'This one already happened.',
    shareText: 'Fun day-versaries: {title}',
    shareMilestoneText: '{summary} on {date}',
    // calendar sheet
    sheetTitle: 'Save the date',
    calIcs: 'Apple / Outlook / other (.ics)',
    calGoogle: 'Google Calendar',
    calOutlook: 'Outlook.com / Microsoft 365',
    shareLink: 'Share link',
    sendFile: 'Send as calendar file',
    close: 'Close',
    crios: 'For Apple Calendar, open this page in Safari.',
    icsDone: 'Calendar file ready. Open it to add the event.',
    daysOldSummary: '{n} days old',
    dayOfLife: 'Day {n} of your life.',
    // how it works
    how: 'How it works',
    howWhat: "What's a dayversary?",
    howPlanets: 'Planet birthdays',
    howPicture: 'The planet picture',
    howAlign: 'Three line-ups',
    howPick: 'How we pick',
    // labels
    days: '{n} days',
    planetBday: '{ord} {planet} birthday',
    align_birthSky: 'Back to your birth sky',
    align_grand: 'Grand alignment',
    align_five: 'Five-planet line-up',
    planet: { mercury: 'Mercury', venus: 'Venus', earth: 'Earth', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus' },
    // explanations
    x_what: 'A dayversary is a day when you reach a fun number of days alive, like 10,000 or 12,345. Day 0 is the day you were born.',
    x_planets: "Your Mars birthday is the day you'd turn a year older if you lived on Mars. A year there is how long the planet takes to go once around the Sun: 687 Earth days. So your 10th Mars birthday is 6,870 days after you were born. Mercury and Venus are so fast that we only count their round ones.",
    x_planet: {
      mercury: '88 days, about 4 a year',
      venus: '225 days, about every 7½ months',
      mars: '687 days, every 1 year and 10½ months',
      jupiter: '11.9 years',
      saturn: '29.5 years. Astrologers call the first one the "Saturn return"',
      uranus: '84 years, which few people reach',
    },
    x_planetLine: 'A year on {planet}: {text}.',
    x_picture: "This is your personal solar system, not the real sky. On the day you were born every planet starts at the top, like clock hands at 12. Each one goes round once per year on that planet: Mercury every 88 days, Saturn every 29½ years. The coloured trail shows how far each one is into its current year.",
    x_birthSky: 'Mercury, Venus, Earth and Mars all come back close to the top together, the closest they ever get to the picture on the day you were born. Mercury has done {mercury} laps, Venus {venus}, Earth {earth} and Mars {mars}.',
    x_grand: "The four inner planets line up within 7° of each other, all pointing the same way. It's the tightest line-up of your life and happens only once in 100 years. It falls on the same day number for everyone, because everyone starts aligned.",
    x_five: "Jupiter joins the four inner planets: all five fit in a 22° slice. Apart from the day you were born, it's the only time it happens. Saturn and Uranus never rejoin.",
    x_alignHead: '{label} (day {day}, ~{age} years)',
    x_thousand: 'Every 1,000 days, about every 2 years and 9 months.',
    x_half: 'Halfway between two thousands.',
    x_seqUp: 'The digits count up in order.',
    x_seqDown: 'The digits count down in order.',
    x_repdigit: 'Every digit is the same.',
    x_days100: "Many cultures celebrate a baby's first 100 days.",
    x_pick: 'Lots of numbers are "special", so we pick at most two per year of your life, the best ones, and add a third only if it\'s a big one. Some years have only one, and that\'s fine.',
    x_star: '★ marks a big one.',
  },
  pt: {
    brand: 'Diaversário',
    langLabel: 'Idioma',
    titleYou: 'Os teus diaversários',
    titleName: 'Diaversários de {name}',
    todayYou: 'Hoje tens',
    todayName: 'Hoje, {name} tem',
    daysOld: 'dias de vida',
    nameLabel: 'Nome (opcional)',
    birthLabel: 'Data de nascimento',
    save: 'Guardar',
    forget: 'Esquecer',
    savedNote: 'Guardado só neste navegador. Nada é enviado para lado nenhum.',
    sampleNote: 'A mostrar uma data de exemplo (15 de junho de 1993). Escreve a tua acima.',
    err_invalid: 'Escreve uma data válida.',
    err_future: 'Essa data ainda não chegou.',
    err_tooOld: 'Escolhe uma data a partir de 1900.',
    nextIn: 'A seguir, {when}',
    nextBig: 'O próximo grande: {what}, {date} ({when})',
    todayIs: 'Hoje é dia de diaversário!',
    celebrate: 'Dia {n} · vai celebrar 🎉',
    nothingLeft: 'Não há mais nenhum',
    pickCat: 'Liga uma categoria abaixo',
    past100: 'Mais de 100 anos. Impressionante!',
    today: 'Hoje!',
    tomorrow: 'amanhã',
    yesterday: 'ontem',
    inDays: { one: 'daqui a {n} dia', other: 'daqui a {n} dias' },
    daysAgo: { one: 'há {n} dia', other: 'há {n} dias' },
    age: '{n} anos',
    big: 'Dos grandes',
    comingUp: 'A seguir',
    sub: 'O dia 0 é o dia em que nasceste. As datas usam o teu calendário local.',
    cat_thousands: 'Milhares',
    cat_sequences: 'Sequências',
    cat_planets: 'Planetas',
    showMore: 'Mostrar mais',
    empty: 'Liga uma categoria para veres diaversários.',
    noneYet: 'Ainda nenhum.',
    past: 'Já passaram ({n})',
    legend: { one: '{planet}: {y} ano, {p}%', other: '{planet}: {y} anos, {p}%' },
    orreryLabel: 'A tua posição no ano de cada planeta',
    orreryInfo: 'Como funciona a imagem dos planetas',
    explain: 'Explicar',
    shareCal: 'Partilhar ou adicionar ao calendário',
    sharePage: 'Partilhar esta página',
    shareNote: 'O link inclui a data de nascimento.',
    copied: 'Link copiado',
    copyFail: 'Copia este link:',
    viewing: 'Estás a ver os diaversários de {name}.',
    viewingAnon: 'Estás a ver diaversários partilhados contigo.',
    saveAsMine: 'Guardar como meus',
    backToMine: 'Voltar aos meus',
    focusKicker: 'Diaversário partilhado',
    focusPast: 'Este já passou.',
    shareText: 'Diaversários: {title}',
    shareMilestoneText: '{summary} a {date}',
    sheetTitle: 'Guardar a data',
    calIcs: 'Apple / Outlook / outro (.ics)',
    calGoogle: 'Google Calendar',
    calOutlook: 'Outlook.com / Microsoft 365',
    shareLink: 'Partilhar link',
    sendFile: 'Enviar como ficheiro de calendário',
    close: 'Fechar',
    crios: 'Para o Calendário da Apple, abre esta página no Safari.',
    icsDone: 'Ficheiro de calendário pronto. Abre-o para adicionar o evento.',
    daysOldSummary: '{n} dias de vida',
    dayOfLife: 'Dia {n} de vida.',
    how: 'Como funciona',
    howWhat: 'O que é um diaversário?',
    howPlanets: 'Aniversários nos planetas',
    howPicture: 'A imagem dos planetas',
    howAlign: 'Três alinhamentos',
    howPick: 'Como escolhemos',
    days: '{n} dias',
    planetBday: '{ord} aniversário em {planet}',
    align_birthSky: 'De volta ao céu em que nasceste',
    align_grand: 'Grande alinhamento',
    align_five: 'Alinhamento de cinco planetas',
    planet: { mercury: 'Mercúrio', venus: 'Vénus', earth: 'Terra', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno', uranus: 'Úrano' },
    x_what: 'Um diaversário é o dia em que chegas a um número especial de dias de vida, como 10 000 ou 12 345. O dia 0 é o dia em que nasceste.',
    x_planets: 'O teu aniversário em Marte é o dia em que farias anos se vivesses em Marte. Lá, um ano é o tempo que o planeta demora a dar uma volta ao Sol: 687 dias terrestres. Por isso, o teu 10.º aniversário em Marte é 6870 dias depois de nasceres. Mercúrio e Vénus são tão rápidos que só contamos os números redondos.',
    x_planet: {
      mercury: '88 dias, cerca de 4 por ano',
      venus: '225 dias, cerca de 7 meses e meio',
      mars: '687 dias, a cada 1 ano e 10 meses e meio',
      jupiter: '11,9 anos',
      saturn: '29,5 anos. Os astrólogos chamam ao primeiro o "regresso de Saturno"',
      uranus: '84 anos, e poucas pessoas lá chegam',
    },
    x_planetLine: 'Um ano em {planet}: {text}.',
    x_picture: 'Este é o teu sistema solar pessoal, não o céu real. No dia em que nasceste, todos os planetas começam no topo, como ponteiros de um relógio nas 12. Cada um dá uma volta por cada ano nesse planeta: Mercúrio a cada 88 dias, Saturno a cada 29 anos e meio. O rasto colorido mostra quanto já percorreu do ano atual.',
    x_birthSky: 'Mercúrio, Vénus, Terra e Marte voltam juntos para perto do topo. É o mais perto que alguma vez ficam da imagem do dia em que nasceste. Mercúrio deu {mercury} voltas, Vénus {venus}, a Terra {earth} e Marte {mars}.',
    x_grand: 'Os quatro planetas interiores alinham-se a menos de 7° uns dos outros, todos a apontar para o mesmo lado. É o alinhamento mais perfeito da tua vida e só acontece uma vez em 100 anos. Cai no mesmo dia para toda a gente, porque todos começamos alinhados.',
    x_five: 'Júpiter junta-se aos quatro planetas interiores: os cinco cabem numa fatia de 22°. Além do dia em que nasceste, é a única vez que acontece. Saturno e Úrano nunca voltam a juntar-se.',
    x_alignHead: '{label} (dia {day}, ~{age} anos)',
    x_thousand: 'A cada 1000 dias, cerca de 2 anos e 9 meses.',
    x_half: 'A meio caminho entre dois milhares.',
    x_seqUp: 'Os algarismos seguem por ordem, a subir.',
    x_seqDown: 'Os algarismos seguem por ordem, a descer.',
    x_repdigit: 'Todos os algarismos são iguais.',
    x_days100: 'Em muitas culturas celebram-se os primeiros 100 dias de um bebé.',
    x_pick: 'Há muitos números "especiais", por isso escolhemos no máximo dois por cada ano de vida, os melhores, e só juntamos um terceiro se for um dos grandes. Alguns anos têm só um, e não faz mal.',
    x_star: '★ marca um dos grandes.',
  },
};

const fill = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

/** Build a translator for a language. */
export function makeI18n(lang) {
  lang = LANGS.includes(lang) ? lang : 'en';
  const locale = LOCALE[lang];
  const dict = S[lang];
  const nf = new Intl.NumberFormat(locale);
  const df = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pr = new Intl.PluralRules(locale);
  const ordRules = new Intl.PluralRules(locale, { type: 'ordinal' });
  // pt-PT turns a short month into 15/01/2027, so Portuguese uses the long month name.
  const dateLong = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: lang === 'pt' ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' });
  const dateFull = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const EN_ORD = { one: 'st', two: 'nd', few: 'rd', other: 'th' };

  /** t('key', vars) or t('key', vars, count) for plural objects. */
  const t = (key, vars = {}, count) => {
    let v = dict[key] ?? S.en[key] ?? key;
    if (v && typeof v === 'object') v = v[pr.select(count ?? vars.count ?? 0)] ?? v.other;
    return fill(v, vars);
  };
  const num = n => nf.format(n);
  const dec = n => df.format(n);
  const ord = n => (lang === 'pt' ? `${n}.º` : n + EN_ORD[ordRules.select(n)]);
  const planet = id => dict.planet[id];
  const planetLine = id => dict.x_planet[id];

  const rel = diff => {
    if (diff === 0) return t('today');
    if (diff === 1) return t('tomorrow');
    if (diff === -1) return t('yesterday');
    return diff > 0 ? t('inDays', { n: num(diff) }, diff) : t('daysAgo', { n: num(-diff) }, -diff);
  };

  /** Label for one candidate. */
  const label = c => {
    switch (c.kind) {
      case 'planet': return fill(dict.planetBday, { ord: ord(c.n), planet: planet(c.planet) });
      case 'align': return dict['align_' + c.align];
      default: return fill(dict.days, { n: num(c.day) });
    }
  };
  const labels = e => e.items.map(label);
  const what = e => labels(e).join(' · ');

  /** Explanation paragraphs for a merged entry. */
  const explain = e => {
    const out = [];
    for (const c of e.items) {
      if (c.kind === 'planet') {
        out.push(fill(dict.x_planetLine, { planet: planet(c.planet), text: dict.x_planet[c.planet] }));
        out.push(dict.x_planets);
      } else if (c.kind === 'align') {
        out.push(alignText(c.align));
      } else if (dict['x_' + c.kind]) {
        out.push(dict['x_' + c.kind]);
      }
    }
    if (e.items.some(c => c.kind !== 'planet' && c.kind !== 'align')) out.push(dict.x_what);
    return [...new Set(out)];
  };

  const alignText = id => {
    const day = ALIGN[id].day;
    const laps = Object.fromEntries(['mercury', 'venus', 'earth', 'mars'].map(p => [p, num(Math.floor(day / period(p)))]));
    return fill(dict['x_' + id], laps);
  };
  const alignHead = id => fill(dict.x_alignHead, { label: dict['align_' + id], day: num(ALIGN[id].day), age: dec(ALIGN[id].day / 365.2425) });

  return {
    lang, locale, t, num, dec, ord, planet, planetLine, rel, label, labels, what, explain, alignText, alignHead,
    date: ts => dateLong.format(ts),
    dateFull: ts => dateFull.format(ts),
  };
}
