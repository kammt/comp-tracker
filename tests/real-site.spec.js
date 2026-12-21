// HtmlSource (html-source.js) against the real scoring.dance, compared with the scoring.dance API
// at the same moment, from a server that offers it without a key. It reads about 30 pages and
// 10 API answers, so it only runs when asked to:
//
//   REAL_SITE=1 REAL_SITE_API_URL=<the API's address> npx playwright test tests/real-site.spec.js
//
// Event 474 (Berlin Swing Revolution 2026, Jack&Jill only) still had its wall open when this was
// written, and closed it by December 21; event 467 (Winter White 2026) has Strictly (couple)
// rounds and its wall had closed. Event 476 (Swiss Open WCS 2026) has rounds with results but no
// heat list. Cloudflare keeps the pages for minutes (see html-source.js), so a round that changed
// just now can differ; those events are over.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { eventFields, roundFields, resultFields, heatListFields, participantFields } from './html-source-fields.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const API = process.env.REAL_SITE_API_URL || '';

test.skip(!process.env.REAL_SITE || !API, 'Set REAL_SITE=1 and REAL_SITE_API_URL to compare with the real scoring.dance.');
test.describe.configure({ mode: 'serial' });
test.setTimeout(120000);

// Whether scoring.dance has closed an event's wall (see html-source.js): then the wall redirects
// to the results, and heats are gone from the pages.
async function wallClosed(request, eventId) {
  const response = await request.get(`https://scoring.dance/enUS/events/${eventId}/wall`, { maxRedirects: 0 });
  return response.status() >= 300 && response.status() < 400;
}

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

test('reads events 474, 467 and 476 as the API gives them', async ({ page, request }) => {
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

  // Once the wall has closed, who danced what comes from the results, which have no heats.
  const open = !(await wallClosed(request, 474));
  const participant = await call(page, 'participant', '474', '83');
  expect(participantFields(participant.value, { heats: open })).toEqual(participantFields(await apiResult(request, 'participant.info', { event: 474, bib: 83 }), { heats: open }));
  if (open) expect(participant.requests).toHaveLength(1);

  for (const roundId of ['7571', '7573']) {
    const result = await call(page, 'roundResult', '474', roundId);
    expect(result.value, `round ${roundId}`).toEqual(resultFields(await apiResult(request, 'round.result', { round: roundId })));
    // A closed wall's competitor came from the results, which are kept.
    expect(result.requests).toHaveLength(open ? 1 : 0);
  }

  // Not read for the round list (its results are out), so read now. A closed wall has none.
  if (open) {
    const list = await call(page, 'heatList', '474', '7571');
    expect(heatListFields(list.value)).toEqual(heatListFields(await apiResult(request, 'round.marshlist', { round: 7571 })));
    expect(list.requests).toHaveLength(1);
  } else {
    await expect(call(page, 'heatList', '474', '7571')).rejects.toThrow(/aren't public/);
  }

  // Event 476: the Chocolate contest Semis semi (7680) and final (7681) had no heat list, so
  // only the results index links them, and bib 100's card shows them in grey, without a link.
  // Heats are unknown for them.
  const chocolate = (await call(page, 'rounds', '476')).value.filter((round) => ['7680', '7681'].includes(round.id));
  expect(chocolate.map(({ id, name, results_published }) => ({ id, name, results_published }))).toEqual([
    { id: '7680', name: 'Chocolate contest Semis semi', results_published: true },
    { id: '7681', name: 'Chocolate contest Semis final', results_published: true },
  ]);
  const dancer = await call(page, 'participant', '476', '100');
  expect(participantFields(dancer.value, { heats: false })).toEqual(participantFields(await apiResult(request, 'participant.info', { event: 476, bib: 100 }), { heats: false }));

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
