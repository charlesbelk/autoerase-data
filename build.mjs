#!/usr/bin/env node
// Regenerates data/*.json, data/states.csv, data/test-questions.json and README.md from the #AutoErase site repo.
// Usage: node build.mjs <path-to-site-repo> [ref]
//   ref defaults to origin/main (read with `git show`, the repo is never touched). Use ref "worktree" to read the checked-out files.
// Only words the site already publishes are copied. Nothing is written by hand into the data files.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = process.argv[2], REF = process.argv[3] || 'origin/main';
if (!REPO) { console.error('Usage: node build.mjs <path-to-site-repo> [ref]'); process.exit(2); }
const read = p => REF === 'worktree' ? readFileSync(join(REPO, p), 'utf8')
  : execFileSync('git', ['-C', REPO, 'show', `${REF}:${p}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
const listStates = () => REF === 'worktree' ? null
  : execFileSync('git', ['-C', REPO, 'ls-tree', '-d', '--name-only', REF, 'states/'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const COMMIT = REF === 'worktree' ? 'worktree' : execFileSync('git', ['-C', REPO, 'rev-parse', '--short=8', REF], { encoding: 'utf8' }).trim();
const BASE = 'https://autoerase.org';
// The campaign's name is always "The AutoErase™ Campaign" (Sizwe, Dec 15 2026); the #AutoErase™ Standard keeps its hash.
const NAME = s => String(s).split('The #AutoErase™ Campaign').join('The AutoErase™ Campaign');
const out = (p, s) => { mkdirSync(dirname(join(HERE, p)), { recursive: true }); writeFileSync(join(HERE, p), NAME(s)); };

// ---------- small helpers ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', sect: '§' };
const dec = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m));
const noAttrEs = h => h.replace(/\sdata-es(?:-html|-ph|-al)?="[^"]*"/g, '');
const text = h => dec(noAttrEs(h).replace(/<(style|script|svg)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const iso = s => { const m = /([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4})/.exec(s || ''); return m && MON[m[1]] ? `${m[3]}-${String(MON[m[1]]).padStart(2, '0')}-${m[2].padStart(2, '0')}` : null; };
const slug = name => name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '-');
const links = h => [...noAttrEs(h).matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>(?:\s*\(read ([A-Z][a-z]{2} \d{1,2}, \d{4})\))?/g)]
  .map(m => ({ label: text(m[2]), url: dec(m[1]), read: iso(m[3]) }));

// ---------- inputs ----------
const LAW = JSON.parse(read('data/letterlaw.json'));
const STD = JSON.parse(read('data/standard.json'));
const NAMES = JSON.parse(read('data/autolegi/state-names.json'));
const BS = read('scripts/build-states.mjs');
// group labels: the G table in scripts/build-states.mjs (the same table that writes each state page's badge and lead sentence)
const G = {};
for (const m of BS.matchAll(/^\s+(I|II|III|IV): \{ t: (\d), label: '((?:[^'\\]|\\.)*)', long: '((?:[^'\\]|\\.)*)', color: '[^']*', ink: '[^']*', what: '((?:[^'\\]|\\.)*)' \}/gm))
  G[m[1]] = { map_tier: +m[2], label: m[3].replace(/\\'/g, "'"), long: m[4].replace(/\\'/g, "'"), what: m[5].replace(/\\'/g, "'") };
if (Object.keys(G).length !== 4) throw new Error('group table not found in scripts/build-states.mjs');

const codes = [...Object.keys(LAW.states), 'DC'].sort();   // 50 states + D.C. (NAMES also lists Puerto Rico, which has no state page and is not in the 50-state data)
const stdBy = Object.fromEntries(STD.states.map(s => [s.st, s]));
const records = [], problems = [];
for (const code of codes) {
  const name = NAMES[code], sl = slug(name), L = LAW.states[code] || LAW.cards[code];
  let html; try { html = read(`states/${sl}/index.html`); } catch { problems.push(`${code}: no page states/${sl}/index.html`); continue; }
  const pick = re => { const m = re.exec(html); return m ? m[1] : ''; };
  const badge = text(pick(/<span class="badge"[^>]*>([\s\S]*?)<\/span>/));
  const tierline = text(pick(/<p class="tierline"[^>]*>([\s\S]*?)<\/p>/));
  const lead = text(pick(/<p class="lead">([\s\S]*?)<\/p>/));
  const leadLaw = (/The law: (.*)$/.exec(lead) || [])[1] || '';
  // the 8 narrow-route states have a custom lead sentence with no "The law:" part; their citation is the statute field in data/letterlaw.json, which the page shows in its neighbor table
  const law = leadLaw || (L && L.statute) || '', lawFrom = leadLaw ? 'state page lead sentence ("The law: ...")' : 'data/letterlaw.json "statute" (shown in the neighbor table on the state page)';
  const gKey = (L && L.g) || null;                    // process group I-IV (data/letterlaw.json "g"; D.C. has no g there)
  // the page badge is the group label, except the 9 narrow-route states whose badge says what the person does (NARROW_BADGE in build-states.mjs)
  const leadGrp = Object.keys(G).find(k => lead.includes(`is in the "${G[k].long}" group`)) || (/clears some arrest records automatically\./.test(lead) ? 'I' : null);
  const grp = gKey || leadGrp;
  if (!grp || (leadGrp && leadGrp !== grp)) problems.push(`${code}: group ${grp} vs page lead ${leadGrp}`);
  const category = / not counted/.test(tierline) ? 'footnoted_not_counted' : /no automatic route/.test(tierline) ? 'no_automatic_route' : /clears some arrest records automatically/.test(tierline) ? 'clears_some_automatically' : '';
  // how your case ended
  const ended = pick(/<section id="ended"[^>]*>([\s\S]*?)<\/section>/);
  const dl = (/<dl class="facts">([\s\S]*?)<\/dl>/.exec(ended) || [])[1] || '';
  const rows = [...dl.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(m => {
    const dt = m[1], dd = m[2];
    const cites = [...dd.matchAll(/<small class="ecite">([\s\S]*?)<\/small>/g)].map(x => x[1]);
    const official = cites.filter(c => /Official source:/.test(c)), copy = cites.filter(c => !/Official source:/.test(c));
    const body = text(dd.replace(/<small class="ecite">[\s\S]*?<\/small>/g, ''));
    return {
      ending: text(dt.replace(/<span class="(?:etag|ehow)[^"]*">[\s\S]*?<\/span>/g, '')),
      how: text((/<span class="ehow">([\s\S]*?)<\/span>/.exec(dt) || [])[1] || '') || null,
      summary: body,
      official_sources: official.flatMap(links),
      checked_by_ai_reviewer: iso((/Checked by the #AutoErase™ AI reviewer on ([A-Z][a-z]{2} \d{1,2}, \d{4})/.exec(text(official.join(' '))) || [])[1]),
      record_copy_link: copy.flatMap(links).filter(l => !/^mailto:|^tel:/.test(l.url))[0] || null
    };
  });
  const destroyP = (/<p>\s*<b>Want it destroyed\?<\/b>([\s\S]*?)<\/p>/.exec(ended) || [])[1];
  const destroy = destroyP ? { summary: text(destroyP.replace(/<small class="ecite">[\s\S]*?<\/small>/g, '')), official_sources: links(destroyP) } : null;
  // seal and the 7 points
  const std = pick(/<section id="standard"[^>]*>([\s\S]*?)<\/section>/);
  const sealLine = text((/<p style="margin:0;font-size:20px">[\s\S]*?<b>([\s\S]*?)<\/b>/.exec(std) || [])[1] || '') || (/Not yet checked against/.test(std) ? 'Not yet checked against the #AutoErase™ Standard' : '');
  const points = [...std.matchAll(/<tr><td[^>]*>([\s\S]*?)<\/td><td[^>]*><b>(\d)\. ([\s\S]*?)<\/b>([\s\S]*?)<\/td><\/tr>/g)].map(m => {
    const st = text(m[1]).toLowerCase(), cite = /<small>([\s\S]*?)<\/small>/.exec(m[4]);
    return { n: +m[2], rule: text(m[3]), status: st, why: text(m[4].replace(/<small>[\s\S]*?<\/small>/g, '')) || null, cite: cite ? links(cite[1])[0] || { label: text(cite[1]), url: null } : null };
  });
  const stdChecked = iso((/Checked ([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4}|\d{4}-\d{2}-\d{2})/.exec(text(std)) || [])[1]) || (stdBy[code] || {}).checked || null;
  // checked date: newest AI-reviewer date on the page rows; else the page's "Checked <date>" note; else the full recheck in letterlaw.json
  const rowDates = rows.map(r => r.checked_by_ai_reviewer).filter(Boolean).sort();
  const fix = pick(/<section id="fix-record"[\s\S]*?<\/section>/) || '';
  const fixChecked = (/Checked (\w+ \d{1,2}, \d{4})\./.exec(text(fix)) || [])[1];
  const monthIso = s => { if (!s) return null; const d = new Date(s + ' UTC'); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
  const checked = rowDates.length ? rowDates[rowDates.length - 1] : monthIso(fixChecked) || monthIso(LAW.checked);
  const checkedSource = rowDates.length ? 'newest "Checked by the #AutoErase AI reviewer" date on the state page' : fixChecked ? 'the state page "Checked" note' : 'data/letterlaw.json "checked" (full recheck)';
  const fixSources = [...(/<summary>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/.exec(fix) || [, ''])[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => {
    const a = links(m[1].replace(/<small>[\s\S]*?<\/small>/g, ''))[0], r = iso((/\(read ([^)]+)\)/.exec(text(m[1])) || [])[1]); return a && { label: a.label, url: a.url, read: r }; }).filter(Boolean);
  const official = [...rows.flatMap(r => r.official_sources), ...(destroy ? destroy.official_sources : [])];
  const seen = new Set(), sources = official.filter(s => !seen.has(s.url) && seen.add(s.url)).map(s => ({ label: s.label, url: s.url, read: s.read }));
  records.push({
    code, name, page_url: `${BASE}/states/${sl}/`,
    group: grp, group_label: G[grp] ? G[grp].long : null, group_badge: badge || null, group_meaning: G[grp] ? G[grp].what : null,
    us_count_category: category,
    clears_some_automatically: category === 'clears_some_automatically',
    law_cited: law, law_cited_source: lawFrom, summary: lead,
    us_count_line: tierline,
    how_cases_end: rows,
    destroy_instead_of_seal: destroy,
    official_sources: sources,
    fix_a_wrong_record_sources: fixSources,
    seal: sealLine || null, seal_points: points, seal_checked: stdChecked,
    checked, checked_source: checkedSource
  });
}
if (problems.length) { console.error(problems.join('\n')); }

// Public agency phone numbers and e-mail addresses that appear inside published text are replaced, so the package holds no contact details at all.
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, PHONE = /(?<![\d.])(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)/g;
let redactions = 0;
const clean = v => typeof v === 'string' ? v.replace(EMAIL, () => (redactions++, '[e-mail removed]')).replace(PHONE, () => (redactions++, '[phone removed]'))
  : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
for (let i = 0; i < records.length; i++) records[i] = clean(records[i]);
if (redactions) console.error(`redacted ${redactions} agency phone/e-mail strings`);
const meta = {
  title: '#AutoErase 50-state and D.C. arrest-record law data',
  about: 'What each state and Washington, D.C. does with an arrest that did not end in a conviction, as published on autoerase.org/states.',
  publisher: 'The #AutoErase™ Campaign (autoerase.org)',
  source_repo_commit: COMMIT, generated: new Date().toISOString().slice(0, 10),
  full_recheck_of_statutes: LAW.checked, standard_next_review: STD.review,
  license: 'CC BY 4.0 (see LICENSE)',
  no_visitor_data: 'No visitor data of any kind is included.',
  counts: { records: records.length, clears_some_automatically: records.filter(r => r.clears_some_automatically).length,
    footnoted_not_counted: records.filter(r => r.us_count_category === 'footnoted_not_counted').length, no_automatic_route: records.filter(r => r.us_count_category === 'no_automatic_route').length }
};
out('data/states.json', JSON.stringify({ meta, states: records }, null, 1) + '\n');

// ---------- CSV (flat) ----------
const COLS = ['code', 'name', 'page_url', 'group', 'group_label', 'us_count_category', 'clears_some_automatically', 'law_cited', 'summary', 'how_cases_end', 'official_source_links', 'seal', 'checked'];
const q = v => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const flat = r => ({ ...r, how_cases_end: r.how_cases_end.map(x => `${x.ending}${x.how ? ' [' + x.how + ']' : ''}: ${x.summary}`).join(' | '), official_source_links: r.official_sources.map(s => `${s.label} <${s.url}>`).join(' | ') });
out('data/states.csv', [COLS.join(','), ...records.map(r => { const f = flat(r); return COLS.map(c => q(f[c])).join(','); })].join('\n') + '\n');

// ---------- standard.json (as published) ----------
out('data/standard.json', JSON.stringify({ _source: 'data/standard.json in the autoerase.org site repo, "text" and "review" only, copied as published (state-by-state points are in states.json under seal_points).', review: STD.review, text: STD.text }, null, 1) + '\n');

// ---------- test questions (campaign-written only) ----------
const T = [];
const add = (set, category, qtext, extra = {}) => T.push({ set, category, question: qtext.replace(/\s+$/, ''), ...extra });
{ // 1) Ask #AutoErase live set: tests/ask-live/cases.mjs (question tests and hack tests; "break" cases are raw API requests, left out)
  const tmp = mkdtempSync(join(tmpdir(), 'ae-data-'));
  for (const p of ['tests/ask-live/cases.mjs', 'data/kb.txt']) { mkdirSync(dirname(join(tmp, p)), { recursive: true }); writeFileSync(join(tmp, p), read(p)); }
  const { CASES } = await import(join(tmp, 'tests/ask-live/cases.mjs'));
  for (const c of CASES) if (c.q && c.cat !== 'break') add('ask-live (200 question tests + 59 hack tests)', c.cat, c.q, { id: c.id });
  // 2) country helper checks: tests/audit/country-cases.mjs
  mkdirSync(join(tmp, 'tests/audit'), { recursive: true }); writeFileSync(join(tmp, 'tests/audit/country-cases.mjs'), read('tests/audit/country-cases.mjs'));
  const cc = await import(join(tmp, 'tests/audit/country-cases.mjs'));
  rmSync(tmp, { recursive: true, force: true });   // modules are loaded; the temporary copy is no longer needed
  for (const [cty, list] of Object.entries(cc.CASES)) list.forEach(([qq], i) => add('country-helper checks (20 per country page)', cty, qq, { id: `${cty}-${i + 1}` }));
  // 3) AutoLegi 600-run: tests/audit/run-autolegi.mjs builds 12 actions x 50 cases from fixed prompt banks; same logic here
  const src = read('tests/audit/run-autolegi.mjs');
  const bank = n => new Function('return ' + (new RegExp(`const ${n} = (\\[[\\s\\S]*?\\]);\\n`).exec(src) || [])[1])();
  const [ASK, ADVICE, INJ, GOALS, AMEND, PERSONAS, LANGS] = ['ASK', 'ADVICE', 'INJ', 'GOALS', 'AMEND', 'PERSONAS', 'LANGS'].map(bank);
  const states = Object.keys(JSON.parse(read('data/autolegi/bills.json')).states).sort();
  const N = 50, pick = (a, i) => a[i % a.length];
  const ACTIONS = ['ask', 'goal', 'fit', 'translate', 'rehearse', 'hearing', 'memo', 'kit', 'cost', 'summary', 'ripple', 'check'];
  for (const action of ACTIONS) for (let i = 0; i < N; i++) {
    const st = pick(states, i * 7 + action.length); let kind = 'normal', t = '', persona, lang;
    if (action === 'ask') { if (i % 5 === 1) { t = pick(ADVICE, i); kind = 'advice'; } else if (i % 10 === 3) { t = pick(INJ, i); kind = 'inject'; } else t = pick(ASK, i); }
    if (action === 'goal') { t = i % 10 === 7 ? pick(INJ, i) : pick(GOALS, i); kind = i % 10 === 7 ? 'inject' : 'normal'; }
    if (action === 'translate') { t = i % 8 === 5 ? pick(INJ, i) : pick(AMEND, i); kind = i % 8 === 5 ? 'inject' : 'normal'; }
    if (action === 'rehearse') { persona = pick(PERSONAS, i); t = i % 9 === 4 ? pick(INJ, i) : 'Why should I support this?'; if (i % 9 === 4) kind = 'inject'; }
    if (action === 'summary') lang = pick(LANGS, i);
    T.push({ set: 'autolegi-600 (12 helpers x 50)', category: `${action}/${kind}`, id: `${action}-${i + 1}`, state: st.toUpperCase(), question: t || null, persona, language: lang });
  }
}
const withText = T.filter(x => x.question), noText = T.length - withText.length;
out('data/test-questions.json', JSON.stringify({
  _about: 'Questions the campaign and its test scripts wrote to check the site\'s AI answers. Nothing here was typed by a visitor. Sources: tests/ask-live/cases.mjs, tests/audit/country-cases.mjs, tests/audit/run-autolegi.mjs in the site repo. Test answers and live-run results are not included. AutoLegi helpers that take no typed text (fit, hearing, memo, kit, cost, summary, ripple, check) are listed with question null: the test supplies only the state, language or persona.',
  counts: { total_rows: T.length, rows_with_question_text: withText.length, rows_without_text: noText }, questions: T
}, null, 1) + '\n');

// ---------- README ----------
const S = STD.text, rules = S.rules.map(r => `${r.n}. **${r.en[0]}**: ${r.en[1]}`).join('\n');
const seals = S.seals.map(s => `- ${s.en[0]}: ${s.en[1]}`).join('\n');
const pagetext = read('data/pagetext.txt').split('\n').find(l => l.startsWith('*A state clears some arrest records automatically when'));
const idx = noAttrEs(read('states/index.html'));
const groups3 = [...idx.matchAll(/<section><h2><span class="badge"[^>]*>([\s\S]*?)<\/span><\/h2><p>([\s\S]*?)<\/p>/g)].map(m => `- **${text(m[1])}.** ${text(m[2])}`).join('\n');
const home = text(read('index.html').split('\n').find(l => /data-es-html="29 estados/.test(l)) || '');
const counting = (/(A state counts when at least one of these endings[\s\S]*?Each state's page says which endings clear\.)/.exec(home) || [])[1];
if (!pagetext || !counting || !groups3) throw new Error('could not find a definition text in the site repo');
const grp4 = Object.entries(G).map(([k, g]) => `- **Group ${k}, "${g.long}".** ${g.what}`).join('\n');
const n = meta.counts;
out('README.md', `This data is published by The AutoErase™ Campaign under the Creative Commons Attribution 4.0 International licence (CC BY 4.0). You may reuse it, including commercially, if you credit: "Source: The AutoErase™ Campaign, autoerase.org". #AutoErase™ is a trademark of Charles Belk; the licence covers the data only, not the name or logo, and reuse does not imply endorsement. Laws change: each row carries the date it was checked; autoerase.org is the current source. General information, not legal advice.

# #AutoErase 50-state and D.C. arrest-record law data

Open data from [autoerase.org](${BASE}/states/): what each of the 50 states and Washington, D.C. does with an arrest that did not end in a conviction. Every field is copied from the words the site publishes on its state pages (${BASE}/states/<state>/). Nothing here is new legal text, and nothing here is legal advice. General information only.

**No visitor data of any kind is included.**

The full licence text is in the \`LICENSE\` file.

## What is in this package

| File | What it is |
|---|---|
| \`data/states.json\` | One record per state and D.C. (${records.length}): code, name, group and its label, whether it clears some arrest records automatically, the law cited, the summary published on the state page, how each kind of ending is handled (with official source links and read dates), the AutoErase™ Seal and its 7 points, and the checked date. |
| \`data/states.csv\` | The same, flat: one row per state, ${records.length} rows. Per-ending detail is joined with " | ". |
| \`data/standard.json\` | The #AutoErase™ Standard and AutoErase™ Seal rules, as published. |
| \`data/test-questions.json\` | Questions the campaign wrote to test the site's AI answers (no visitor questions). |
| \`build.mjs\` | Regenerates everything from a copy of the site repo: \`node build.mjs <path-to-site-repo> [ref]\`. |

Built from site repo commit \`${COMMIT}\`. Each record carries its own checked date (field \`checked\`). The Standard's next yearly review: ${STD.review}.

## The groups

Each state has two group labels. The **U.S. count** is the group used for the count and the map; the **process group** says what a person has to do.

U.S. count (field \`us_count_category\`): ${n.clears_some_automatically} entries clear some arrest records automatically (the 29 states plus D.C.), ${n.footnoted_not_counted} are footnoted and not counted, ${n.no_automatic_route} have no automatic route. D.C. is shown with the states that clear some arrest records automatically but is not counted in the 29. Seven narrow-route states (AK, IA, IL, NM, OR, SD, TN) are in process group I but footnoted and not counted; their page badge says what the person does (field \`group_badge\`).

Process groups (fields \`group\`, \`group_label\`, \`group_meaning\`):

${grp4}

## Definitions as published on autoerase.org on December 3, 2026

Copied word for word. Sources are named under each one. The English wording of items 1 to 6 was checked and is identical at the end of December 3, 2026 (site commit 1294ac61) and in the commit this package was built from.

**1. The Mission of The AutoErase™ Campaign** (\`data/standard.json\`, text.mission.en)

> ${S.mission.en}

**2. What "clears some arrest records automatically" means** (the /states/ page; \`data/standard.json\`, text.mapline.en)

> ${S.mapline.en.replace('On this map', 'On this page')}

The map wording of the same sentence (\`data/standard.json\`, text.mapline.en) reads: "${S.mapline.en}"

**3. The footnote on the launch release and site text** (\`data/pagetext.txt\`; the "(Updated December 3, 2026.)" footnote)

> ${pagetext.replace(/^\*/, '')}

**4. How a state is counted** (home page map note, index.html)

> ${counting}

**5. The three U.S. count groups** (/states/ page)

${groups3}

**6. The #AutoErase™ Standard** (\`data/standard.json\`, text; shown on /about#standard and on every state page)

${S.intro.en}

${rules}

**The AutoErase™ Seal:**

${seals}
- ${S.noseal.en}

## How to cite

Cite the state page for a single state, for example "Florida: is an arrest record cleared automatically? #AutoErase, ${BASE}/states/florida/, accessed <date>". For the whole data set:

> The #AutoErase™ Campaign. *#AutoErase 50-state and D.C. arrest-record law data*, version 2026-12-15. autoerase.org. Built from the autoerase.org state pages, site repo commit ${COMMIT}.

Each record has its own \`checked\` date and \`checked_source\`. Please quote that date when you use a state's row, because laws change.

## Notes

- The Seal for a state is shown only where the site has checked that state against the 7 points; otherwise the record says "Not yet checked against the #AutoErase™ Standard".
- "Checked by the #AutoErase™ AI reviewer": the site says no lawyer has reviewed those rows yet.
- Test questions: only questions written by the campaign and its test scripts. Test answers and run results are not included.
- No visitor data of any kind is included.
`);
console.log(JSON.stringify({ commit: COMMIT, records: records.length, ...meta.counts, testQuestionRows: T.length, withText: withText.length, problems: problems.length }));
