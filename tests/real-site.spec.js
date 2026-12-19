// HtmlSource (html-source.js) against the real scoring.dance, compared with the scoring.dance API
// at the same moment, from a server that offers it without a key. It reads about 30 pages and
// 8 API answers, so it only runs when asked to:
//
//   REAL_SITE=1 REAL_SITE_API_URL=<the API's address> npx playwright test tests/real-site.spec.js
//
// Event 474 (Berlin Swing Revolution 2026, Jack&Jill only) still had its wall open when this was
// written; event 467 (Winter White 2026) has Strictly (couple) rounds and its wall had closed.
// Cloudflare keeps the pages for minutes (see html-source.js), so a round that changed just now
// can differ; those two events are over.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { eventFields, roundFields, resultFields, heatListFields, participantFields } from './html-source-fields.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const API = process.env.REAL_SITE_API_URL || '';

test.skip(!process.env.REAL_SITE || !API, 'Set REAL_SITE=1 and REAL_SITE_API_URL to compare with the real scoring.dance.');
test.describe.configure({ mode: 'serial' });
test.setTimeout(120000);

async function apiResult(request, method, params) {
  const response = await request.get(`${API}${method}.json?${new URLSearchParams(params)}`);
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.err?.id || 0, `${method} ${JSON.stringify(params)}: ${body.err?.msg}`).toBe(0);
  return body.result;
}

// Runs `method` of one HtmlSource that lives for the whole page (so its caches count) and
// returns { value, requests }.
async function call(page, method, ...args) {
  return page.evaluate(async ({ method, args }) => {
    window.requests ||= [];
    window.source ||= new HtmlSource({
      fetch: (url, init) => {
        window.requests.push(url);
        return window.fetch(url, init);
      },
    });
    const before = window.requests.length;
    const value = await window.source[method](...args);
    return { value, requests: window.requests.slice(before) };
  }, { method, args });
}

test('reads event 474 and event 467 as the API gives them', async ({ page, request }) => {
  await page.goto('about:blank');
  await page.addScriptTag({ path: `${ROOT}data-source.js` });
  await page.addScriptTag({ path: `${ROOT}html-source.js` });

  // Events: the same ones (but cancelled events and placeholders no page lists), with the same
  // start and end, apart from the few whose time zone the site has wrong ("CET", "PST").
  const events = await call(page, 'events');
  const apiEvents = new Map((await apiResult(request, 'events.list', { limit: 1000 })).map((event) => [event.id, eventFields(event)]));
  const differing = events.value.filter((event) => JSON.stringify(event) !== JSON.stringify(apiEvents.get(event.id)));
  console.log(`events: ${events.value.length} from the pages, ${apiEvents.size} from the API, ${differing.length} differing: ${differing.map((event) => event.id).join(', ')}`);
  expect(events.value.filter((event) => !apiEvents.has(event.id))).toEqual([]);
  expect(differing.length).toBeLessThan(events.value.length / 20);
  expect(events.value.find((event) => event.id === '474')).toEqual(apiEvents.get('474'));

  // Event 474: rounds, a competitor, a prelim and a final, and a heat list.
  // The schedule can't be read without a proxy (see HtmlSource.schedule()), so no round has a
  // start time.
  const rounds = await call(page, 'rounds', '474');
  expect(rounds.value).toEqual((await apiResult(request, 'rounds.list', { event: 474 })).map((round) => ({ ...roundFields(round), start: null })));
  console.log(`rounds.list 474: ${rounds.requests.length} requests`);

  const participant = await call(page, 'participant', '474', '83');
  expect(participantFields(participant.value)).toEqual(participantFields(await apiResult(request, 'participant.info', { event: 474, bib: 83 })));
  expect(participant.requests).toHaveLength(1);

  for (const roundId of ['7571', '7573']) {
    const result = await call(page, 'roundResult', '474', roundId);
    expect(result.value, `round ${roundId}`).toEqual(resultFields(await apiResult(request, 'round.result', { round: roundId })));
    expect(result.requests).toHaveLength(1);
  }

  // Not read for the round list (its results are out), so read now.
  const list = await call(page, 'heatList', '474', '7571');
  expect(heatListFields(list.value)).toEqual(heatListFields(await apiResult(request, 'round.marshlist', { round: 7571 })));
  expect(list.requests).toHaveLength(1);

  // Event 467: its wall has closed, so the rounds come from its results (only those with
  // results), and a Strictly prelim and final, whose partners have no bib.
  const closed = await call(page, 'rounds', '467');
  const apiRounds = new Map((await apiResult(request, 'rounds.list', { event: 467 })).map((round) => [round.id, round]));
  expect(closed.value.length).toBeGreaterThan(0);
  closed.value.forEach((round) => {
    expect(apiRounds.get(round.id)?.name).toBe(round.name);
    expect(apiRounds.get(round.id)?.results_published).toBe(true);
  });
  for (const roundId of ['7490', '7505']) {
    const result = await call(page, 'roundResult', '467', roundId);
    expect(result.value, `round ${roundId}`).toEqual(resultFields(await apiResult(request, 'round.result', { round: roundId })));
  }
  console.log(`pages read in all: ${(await page.evaluate(() => window.requests.length))}`);
});
