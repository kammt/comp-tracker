// The app itself against the real scoring.dance. The app's files come from the mock server, but
// nothing points the app anywhere else (no COMPTRACKER_* addresses), so it reads scoring.dance as
// it does for anyone. It follows the same people at event 474 (Berlin Swing Revolution 2026, its
// wall open until December 2026) twice, from the website and from the API at a custom address,
// and both have to show the same (but for heats, once the wall has closed). Event 467 (Winter
// White 2026), whose wall has closed, and event 476 (Swiss Open WCS 2026), with rounds that had no
// heat list, get the same. It sends about 160 requests to scoring.dance and one to RapidAPI, so
// it only runs when asked to:
//
//   REAL_SITE=1 [REAL_SITE_API_URL=<the API's address>] npx playwright test tests/real-site-app.spec.js
//
// DUMP=1 prints what the app shows, and how many requests each test sent.
import { test, expect } from '@playwright/test';

test.skip(!process.env.REAL_SITE, 'Set REAL_SITE=1 to run the app against the real scoring.dance.');
test.describe.configure({ mode: 'serial' });
test.setTimeout(180000);

// The API runs need a server that offers the scoring.dance API without a key, given as
// REAL_SITE_API_URL; without one only the website runs (and the RapidAPI key check) happen.
const API_URL = process.env.REAL_SITE_API_URL || '';
const MODES = API_URL ? ['html', 'api'] : ['html'];
// The real pages can take a while, and the app reads several for each person.
const SLOW = { timeout: 45000 };

// Whether scoring.dance has closed an event's wall: then the website source can't tell heats any
// more (see html-source.js).
async function wallClosed(request, eventId) {
  const response = await request.get(`https://scoring.dance/enUS/events/${eventId}/wall`, { maxRedirects: 0 });
  return response.status() >= 300 && response.status() < 400;
}

function card(page, name) {
  return page.locator('#results .participant').filter({ hasText: name });
}

function competition(cardLocator, name) {
  return cardLocator.locator('.competition').filter({ has: cardLocator.page().locator('.competition-title', { hasText: name }) });
}

// Chooses where the app reads scoring.dance in Settings, as someone using it would.
async function chooseSource(page, mode) {
  await page.goto('/#settings');
  // By title: the API's description mentions the website too.
  const choice = (title) => page.locator('.settings-choice', { has: page.locator('.settings-row-title', { hasText: new RegExp(`^${title}$`) }) });
  if (mode === 'html') {
    await choice('Website').click();
  } else {
    await choice('scoring.dance API').click();
    await page.getByText('Advanced').click();
    await page.locator('#api-url').fill(API_URL);
    await page.locator('#api-url').blur();
    await expect(page.locator('#api-url-note')).toHaveText('Leave blank to use RapidAPI. Any server that offers the same API works.');
  }
  await page.getByRole('tab', { name: 'Home' }).click();
  // The one-time toast about API keys would float over the page.
  const toast = page.locator('.toast').getByRole('button', { name: 'Dismiss' });
  if (await toast.isVisible()) await toast.click();
}

async function openEventById(page, eventId, name) {
  await page.locator('#event-id').fill(eventId);
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#event-preview-title')).toHaveText(name, SLOW);
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page.locator('#event-label')).toHaveText(`${name} · #${eventId}`);
}

async function addByBib(page, bib) {
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By bib' }).click();
  await page.locator('#person-query').fill(bib);
  await page.locator('#add-form').getByRole('button', { name: 'Add person' }).click();
  await expect(page.locator('#results .participant .bib', { hasText: new RegExp(`^Bib ${bib}\\b`) })).toBeVisible(SLOW);
}

async function refresh(page) {
  await page.locator('#refresh-button').click();
  await expect(page.locator('#refresh-button')).not.toHaveClass(/is-loading/, SLOW);
  await expect(page.locator('#status-line')).toContainText('Updated');
}

// What the cards under `root` say: per person their name, bib and competitions, each as its text,
// in the order shown. The sources list a dancer's competitions in different orders; the app puts
// them in running order, so both show the same.
// With `heatsAsIn`, a round's heats ("Heat 1, 2") read as "In", which is all a closed event's
// results say.
function cards(page, root, { heatsAsIn = false } = {}) {
  return page.locator(root).evaluate((element, heatsAsIn) => {
    if (heatsAsIn) {
      element = element.cloneNode(true);
      element.querySelectorAll('.round-row-detail').forEach((detail) => { if (/^Heat\b/.test(detail.textContent)) detail.textContent = 'In'; });
    }
    const text = (node) => (node?.textContent || '').replace(/\s+/g, ' ').trim();
    return [...element.querySelectorAll('.participant')].map((person) => ({
      name: text(person.querySelector('.participant-name')),
      bib: text(person.querySelector('.bib')),
      error: text(person.querySelector('.participant-error')),
      competitions: [...person.querySelectorAll('.competition')].map((item) => text(item)),
    }));
  }, heatsAsIn);
}

// All rounds: each competition with its rounds, as listed, without start times (the website
// has none: the schedule's data can't be read from another site, see html-source.js).
function roundList(page) {
  return page.locator('#rounds-content').evaluate((element) => [...element.querySelectorAll('.group')].map((group) => {
    const copy = group.cloneNode(true);
    copy.querySelectorAll('.round-time').forEach((time) => {
      if (time.previousSibling?.nodeType === Node.TEXT_NODE) time.previousSibling.remove();
      time.remove();
    });
    return [copy.querySelector('.group-title'), ...copy.querySelectorAll('.round-link')].map((item) => item.textContent.replace(/\s+/g, ' ').trim());
  }));
}

async function openRound(page, competitionName, roundName) {
  await page.locator('#rounds-content .group', { hasText: competitionName }).locator('.round-link', { hasText: roundName }).click();
  await expect(page.locator('#rounds-title')).toHaveText(competitionName);
  await expect(page.locator('#rounds-content .empty-state')).toHaveCount(0, SLOW);
  const content = await page.locator('#rounds-content').innerText();
  await page.locator('#rounds-back-button').click();
  return content.replace(/\s+/g, ' ').trim();
}

function dump(label, value) {
  if (process.env.DUMP) console.log(`---- ${label}\n${JSON.stringify(value, null, 2)}`);
}

// With DUMP=1, also how many requests each test sent to scoring.dance.
test.beforeEach(async ({ page }, testInfo) => {
  if (!process.env.DUMP) return;
  let count = 0;
  page.on('request', (request) => { if (/scoring\.dance|rapidapi/.test(new URL(request.url()).hostname)) count += 1; });
  page.on('close', () => console.log(`${testInfo.title}: ${count} requests to scoring.dance`));
});

// What each source showed, to compare.
const seen = {};

for (const mode of MODES) {
  test(`follows people at event 474 from the ${mode === 'html' ? 'website' : 'API'}`, async ({ page, request }) => {
    const closed = await wallClosed(request, 474);
    await chooseSource(page, mode);
    await openEventById(page, '474', 'Berlin Swing Revolution 2026');
    // Karolina (83) follows in the Novice Jack&Jill and leads in the Newcomer's; Janine (61) won
    // the Novice Jack&Jill; Raphael (53) made three finals, one of them with a named partner.
    for (const bib of ['83', '61', '53']) await addByBib(page, bib);
    await refresh(page);
    await expect(page.locator('#status-banner')).toBeHidden();

    // Heats come from the competitor cards on the wall; once 474's wall has closed (it had by
    // December 21), the website can't tell them any more (see event 467 below).
    const heats = (text) => (closed && mode === 'html' && /^Heat\b/.test(text) ? 'In' : text);
    const karolina = card(page, 'Karolina Jozefowicz');
    const novice = competition(karolina, 'Novice Jack&Jill');
    await expect(novice.locator('.meta-line')).toHaveText('Follower');
    await expect(novice.locator('.round-row-name')).toHaveText(['prelim', 'semi', 'final']);
    await expect(novice.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out', 'Out'].map(heats));
    await expect(novice.locator('.round-row', { hasText: 'prelim' }).locator('.round-result')).toHaveText('No CB · Σ20');
    const newcomer = competition(karolina, 'Newcomer Jack&Jill');
    await expect(newcomer.locator('.meta-line')).toHaveText('Leader');
    await expect(newcomer.locator('.round-row-detail')).toHaveText(['Heat 1, 2', 'Heat 1'].map(heats));
    await expect(newcomer.locator('.comp-progress')).toHaveText('final3rd of 5');
    await expect(competition(card(page, 'Janine Schlaak'), 'Novice Jack&Jill').locator('.comp-progress')).toHaveText('final1st of 10');
    seen[mode] = { cards: await cards(page, '#results', { heatsAsIn: closed }) };

    // The judges' scores, with the partner each finalist danced with.
    await page.locator('#show-results-button').click();
    const scores = page.locator('#results-list');
    await expect(competition(scores.locator('.participant', { hasText: 'Karolina Jozefowicz' }), 'Newcomer Jack&Jill').locator('.meta-line')).toHaveText('Leader · with Stephanie Buljugic');
    await expect(scores.locator('.judge-mark').first()).toBeVisible();
    seen[mode].scores = await cards(page, '#results-list', { heatsAsIn: closed });
    await page.locator('#back-button').click();

    // All rounds (named "Results" once there are some): the event's rounds, a prelim's results
    // (two lists) and a final's.
    await page.locator('#view-tabs [data-view-tab="rounds"]').click();
    await expect(page.locator('#rounds-content .group-title').first()).toBeVisible(SLOW);
    await expect(page.locator('#rounds-content .group-title')).toContainText(['Newcomer Jack&Jill', 'Novice Jack&Jill']);
    seen[mode].rounds = await roundList(page);
    seen[mode].prelim = await openRound(page, 'Novice Jack&Jill', 'prelim');
    seen[mode].final = await openRound(page, 'Novice Jack&Jill', 'final');
    expect(seen[mode].final).toContain('Janine Schlaak');
    dump(mode, seen[mode]);
  });
}

test('shows event 474 the same from the website and from the API (but for heats, once its wall has closed)', async () => {
  test.skip(!API_URL, 'Set REAL_SITE_API_URL to compare with the API.');
  expect(seen.html, 'the website run').toBeTruthy();
  expect(seen.api, 'the API run').toBeTruthy();
  expect(seen.html.cards).toEqual(seen.api.cards);
  expect(seen.html.scores).toEqual(seen.api.scores);
  expect(seen.html.rounds).toEqual(seen.api.rounds);
  expect(seen.html.prelim).toEqual(seen.api.prelim);
  expect(seen.html.final).toEqual(seen.api.final);
});

// Event 467's wall has closed: its addresses redirect to the results, and the redirect comes
// without Access-Control-Allow-Origin, so the website source reads the results instead (see
// HtmlSource.wallPage()). Fredrik (726) leads in the Novice Jack&Jill and in the Strictly Novice
// (a couple competition), whose final he won.
const competitorCounts = {};
for (const mode of MODES) {
  test(`follows someone at event 467, whose wall has closed, from the ${mode === 'html' ? 'website' : 'API'}`, async ({ page }) => {
    await chooseSource(page, mode);
    await openEventById(page, '467', 'Winter White 2026');
    await addByBib(page, '726');
    await expect(page.locator('#status-banner')).toBeHidden();
    const strictly = competition(card(page, 'Fredrik Sjöstedt'), 'Strictly Novice');
    await expect(strictly.locator('.meta-line')).toHaveText('Leader · with Krisztina Kovacs');
    await expect(strictly.locator('.comp-progress')).toHaveText(/^final1st of \d+$/);
    seen[`467-${mode}`] = { cards: await cards(page, '#results', { heatsAsIn: true }) };

    // The competitor list: the API still gives the heat lists, the website only the results,
    // which name everyone who danced.
    await page.locator('#add-person-button').click();
    await page.getByRole('tab', { name: 'By name' }).click();
    await page.getByRole('button', { name: 'Load competitor list' }).click();
    await expect(page.locator('#roster-copy')).toContainText(/\d+ competitors · loaded/, SLOW);
    competitorCounts[mode] = Number((await page.locator('#roster-copy').textContent()).match(/(\d+) competitors/)[1]);
    expect(competitorCounts[mode]).toBeGreaterThan(50);
    await page.locator('#name-query').fill('sjostedt');
    await expect(page.locator('#name-suggestions .suggestion')).toContainText('#726');
    await page.locator('#close-add-dialog').click();

    await page.locator('#view-tabs [data-view-tab="rounds"]').click();
    await expect(page.locator('#rounds-content .group-title').first()).toBeVisible(SLOW);
    seen[`467-${mode}`].final = await openRound(page, 'Strictly Novice', 'final');
    expect(seen[`467-${mode}`].final).toContain('Fredrik Sjöstedt');
    dump(`467 ${mode}`, seen[`467-${mode}`]);
  });
}

test('shows event 467 the same from the website and from the API, but for heats', async () => {
  test.skip(!API_URL, 'Set REAL_SITE_API_URL to compare with the API.');
  expect(seen['467-html'], 'the website run').toBeTruthy();
  expect(seen['467-api'], 'the API run').toBeTruthy();
  expect(seen['467-html']).toEqual(seen['467-api']);
  // Someone in a heat list who never danced (or a name spelled otherwise) can be missing from
  // the results.
  expect(Math.abs(competitorCounts.html - competitorCounts.api)).toBeLessThanOrEqual(5);
});

// Event 476's Chocolate contest Semis semi (7680) and final (7681) were scored without heat
// lists, so the wall doesn't link them; Léo (100) danced both with Shelley (216) and came 3rd in
// the final. Both have their own bib in that contest, but only Léo's entry lists those rounds.
for (const mode of MODES) {
  test(`follows a pair through rounds that had no heat list at event 476, from the ${mode === 'html' ? 'website' : 'API'}`, async ({ page }) => {
    await chooseSource(page, mode);
    await openEventById(page, '476', 'Swiss Open WCS 2026');
    await addByBib(page, '100');
    await addByBib(page, '216');
    await expect(page.locator('#status-banner')).toBeHidden();
    for (const [name, meta] of [['Léo Lorenzo', 'Leader · with Shelley Cook'], ['Shelley Cook', 'Follower · with Léo Lorenzo']]) {
      const semis = competition(page.locator('#results .participant').filter({ has: page.locator('.participant-name', { hasText: name }) }), 'Chocolate contest Semis');
      await expect(semis.locator('.comp-progress')).toHaveText('final3rd of 4', SLOW);
      await expect(semis.locator('.meta-line')).toHaveText(meta);
      await expect(semis.locator('.round-row-name')).toHaveText(['quarter', 'semi', 'semi', 'final']);
      await expect(semis.locator('.round-row.is-out')).toHaveCount(0);
    }
    // Without a heat list, the website can't tell the heats of those two rounds.
    seen[`476-${mode}`] = await cards(page, '#results', { heatsAsIn: true });
    dump(`476 ${mode}`, seen[`476-${mode}`]);
  });
}

test('shows event 476 the same from the website and from the API, but for heats', async () => {
  test.skip(!API_URL, 'Set REAL_SITE_API_URL to compare with the API.');
  expect(seen['476-html'], 'the website run').toBeTruthy();
  expect(seen['476-api'], 'the API run').toBeTruthy();
  expect(seen['476-html']).toEqual(seen['476-api']);
});

test('says so when RapidAPI does not accept the API key', async ({ page }) => {
  await page.goto('/#settings');
  await page.locator('.settings-choice', { hasText: 'scoring.dance API' }).click();
  await page.locator('#api-key').fill('not-a-real-key');
  await page.locator('#api-key').press('Enter');
  await page.getByRole('tab', { name: 'Home' }).click();
  // RapidAPI answers 403 with { message: 'You are not subscribed to this API.' }.
  await expect(page.locator('#live-events-list')).toHaveText('Could not load current events from scoring.dance. scoring.dance API key not accepted. Check it in Settings.', SLOW);
});
