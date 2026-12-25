// HtmlSource (html-source.js) against copies of scoring.dance's pages, compared with what the
// scoring.dance API answered for the same rounds at the same time. Both were saved on
// 2026-12-16 (event 476's round list, competitors and Chocolate contest on 2026-12-21) under
// tests/fixtures/scoring-dance: site/ holds the pages (trimmed of scripts, styles and other
// events), api/ the API's full responses.
//
// The pages are served from https://scoring.dance/ itself, by intercepting the browser's
// requests, so HtmlSource runs as in the app; `fetch` only records what it asks for.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { eventFields, roundFields, resultFields, heatListFields, participantFields } from './html-source-fields.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FIXTURES = `${ROOT}tests/fixtures/scoring-dance`;
const SITE = 'https://scoring.dance/';
const NOT_FOUND_PAGE = 'site/enUS/events/999999/wall.html';

function fixture(path) {
  return readFileSync(`${FIXTURES}/${path}`, 'utf8');
}

function api(name) {
  return JSON.parse(fixture(`api/${name}.json`)).result;
}

// The fixture a scoring.dance address is saved as: { status, body }. A page that wasn't saved is
// scoring.dance's "404 not found" page.
function sitePage(url) {
  const { pathname, search } = new URL(url);
  const path = pathname.replace(/^\//, '');
  const query = new URLSearchParams(search);
  let file;
  if (path === 'enUS/') file = 'enUS/index.html';
  else if (path === 'enUS/recent') file = 'enUS/recent.html';
  else if (/\/wall$/.test(path)) file = query.has('q') ? `${path}-q-${query.get('q')}.html` : `${path}.html`;
  else if (/\/wall\/schedule$/.test(path) && query.get('act') === 'getdatajson') file = `${path}.json`;
  else if (/\/results\/$/.test(path)) file = `${path}index.html`;
  else file = path;
  if (!existsSync(`${FIXTURES}/site/${file}`)) return { status: 404, body: fixture(NOT_FOUND_PAGE) };
  // A heat list that isn't public comes with HTTP 404 (event 476's, before the event).
  const status = file === 'enUS/events/476/wall/7613.html' ? 404 : 200;
  return { status, body: fixture(`site/${file}`) };
}

// Serves the fixtures at scoring.dance (and through a test proxy that takes the address as its
// `url` parameter); `overrides` maps a path (with its query) to { status, body, cors } instead.
// The real site lets other origins read its pages (`cors`), but not its schedule's data; here
// the schedule is readable, unless a test says otherwise.
async function serveSite(page, overrides = {}) {
  // Playwright lets the page read any answer it makes up, so one the browser wouldn't let it
  // read fails the request instead, as the browser would. A proxy lets anyone read what it
  // passes on.
  const answer = (route, url, proxied = false) => {
    const { pathname, search } = new URL(url);
    const override = overrides[`${pathname.slice(1)}${search}`];
    const { status, body, cors = true } = override || sitePage(url);
    if (!cors && !proxied) return route.abort('accessdenied');
    return route.fulfill({ status, body, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Access-Control-Allow-Origin': '*' } });
  };
  await page.route(`${SITE}**`, (route) => answer(route, route.request().url()));
  await page.route('https://proxy.test/**', (route) => answer(route, new URL(route.request().url()).searchParams.get('url'), true));
}

// A blank page with the data sources loaded and `window.makeSource(options)`, which makes an
// HtmlSource whose requests end up in `window.requests` as { url, cache }.
async function setUp(page, overrides) {
  await serveSite(page, overrides);
  await page.goto('about:blank');
  await page.addScriptTag({ path: `${ROOT}data-source.js` });
  await page.addScriptTag({ path: `${ROOT}html-source.js` });
  await page.evaluate(() => {
    window.requests = [];
    window.makeSource = (options = {}) => new HtmlSource({
      fetch: (url, init) => {
        window.requests.push({ url, cache: init?.cache });
        return window.fetch(url, init);
      },
      ...options,
    });
  });
}

// What a call ends with: { value } or { error: { kind, message } }, plus the requests it made
// as paths.
async function call(page, method, ...args) {
  return page.evaluate(async ({ method, args }) => {
    window.source ||= window.makeSource();
    const before = window.requests.length;
    let outcome;
    try {
      outcome = { value: await window.source[method](...args) };
    } catch (error) {
      outcome = { error: { kind: error.kind, message: error.message } };
    }
    outcome.requests = window.requests.slice(before).map((request) => request.url.replace('https://scoring.dance/', ''));
    return outcome;
  }, { method, args });
}

test('lists current and past events as the API does, without cancelled ones', async ({ page }) => {
  await setUp(page);
  const { value, requests } = await call(page, 'events');
  const expected = api('events.list')
    // Event 47 was cancelled (for corona); the API still lists it.
    .filter((event) => event.id !== '47')
    .map(eventFields);
  expect(value).toEqual(expected);
  expect(requests).toEqual(['enUS/', 'enUS/recent']);
});

test('lists an event\'s rounds with heats, published results and the start times it shows', async ({ page }) => {
  await setUp(page);
  const { value, requests } = await call(page, 'rounds', '474');
  // Event 474 hides most start times; the pages only know the others.
  const expected = api('rounds.list-474').map(roundFields);
  expect(value).toEqual(expected);
  // The wall, the schedule, the results index and the event lists for the event's time zone (a
  // past event's is on the second; the app has usually read both already, for its event list).
  // Every round's results are out, so no heat list is read.
  expect(requests.sort()).toEqual(['enUS/', 'enUS/events/474/results/', 'enUS/events/474/wall', 'enUS/events/474/wall/schedule?act=getdatajson', 'enUS/recent']);

  // A later refresh (once the pages it read have gone stale) reads the same pages again.
  await page.evaluate(() => window.source.pages.clear());
  const again = await call(page, 'rounds', '474');
  expect(again.value).toEqual(expected);
  expect(again.requests.sort()).toEqual(['enUS/events/474/results/', 'enUS/events/474/wall', 'enUS/events/474/wall/schedule?act=getdatajson']);
  // A published round's heat list is read when asked for, and only once: it can't change any more.
  const list = await call(page, 'heatList', '474', '7571');
  expect(list.requests).toEqual(['enUS/events/474/wall/7571.html']);
  expect(heatListFields(list.value)).toEqual(heatListFields(api('round.marshlist-7571')));
  await page.evaluate(() => window.source.pages.clear());
  expect((await call(page, 'heatList', '474', '7571')).requests).toEqual([]);
});

test('reads the heat lists of rounds whose results aren\'t out, and each one\'s heats once', async ({ page }) => {
  // Without the results index (as before an event's first results), every round's heat list
  // tells whether it has heats.
  await setUp(page, { 'enUS/events/474/results/': { status: 404, body: fixture(NOT_FOUND_PAGE) } });
  const { value, requests } = await call(page, 'rounds', '474');
  expect(requests.filter((url) => /\/wall\/\d+\.html$/.test(url))).toHaveLength(value.length);
  expect(value.find((round) => round.id === '7571').heats).toBe(api('rounds.list-474').find((round) => round.id === '7571').heats);
  // Once a round's heats are known, its heat list isn't read for the round list again.
  await page.evaluate(() => window.source.pages.clear());
  const again = await call(page, 'rounds', '474');
  expect(again.requests.filter((url) => /\/wall\/\d+\.html$/.test(url))).toEqual([]);
});

test('lists rounds that have results but never had a heat list on the wall', async ({ page }) => {
  // Saved on 2026-12-21, the day after event 476: its Chocolate contest Semis semi (7680) and
  // final (7681) were scored without heat lists, so only the results index links them.
  await setUp(page);
  const { value, requests } = await call(page, 'rounds', '476');
  // The wall doesn't list a round before it has a heat list, the API does (7626, never danced).
  // The page's HTML also folds the double space in 7625's name.
  const expected = api('rounds.list-476').filter((round) => round.id !== '7626').map((round) => ({ ...roundFields(round), name: round.name.replace(/\s+/g, ' ') }));
  expect(value.map((round) => round.id)).toEqual(expected.map((round) => round.id));
  // Two rounds each share a name (7668 and 7680, 7625 and 7626), and still get their own times.
  const times = (rounds) => rounds.map(({ id, name, start, results_published }) => ({ id, name, start, results_published }));
  expect(times(value)).toEqual(times(expected));
  // 7668's page says "Heat 1 of 2" but lists one heat. The schedule's status 4 (the API's
  // "display", 7613) isn't told apart from the others it doesn't name; the app doesn't need it.
  expect(value.filter((round) => !['7668', '7613'].includes(round.id))).toEqual(expected.filter((round) => !['7668', '7613'].includes(round.id)));
  expect(requests).not.toContain('enUS/events/476/wall/7680.html');
  expect(requests).not.toContain('enUS/events/476/wall/7681.html');
});

test('leaves start times out when the schedule can\'t be read, and stops asking for it', async ({ page }) => {
  await setUp(page, { 'enUS/events/474/wall/schedule?act=getdatajson': { status: 200, body: fixture('site/enUS/events/474/wall/schedule.json'), cors: false } });
  const expected = api('rounds.list-474').map((round) => ({ ...roundFields(round), start: null }));
  const first = await call(page, 'rounds', '474');
  expect(first.value).toEqual(expected);
  expect(first.requests).toContain('enUS/events/474/wall/schedule?act=getdatajson');
  // Nor the event lists, then, for the time zone.
  expect(first.requests).not.toContain('enUS/');
  await page.evaluate(() => window.source.pages.clear());
  const again = await call(page, 'rounds', '474');
  expect(again.value).toEqual(expected);
  expect(again.requests.sort()).toEqual(['enUS/events/474/results/', 'enUS/events/474/wall']);
  // Through a proxy, it is.
  const proxied = await page.evaluate(async () => {
    const source = window.makeSource({ proxy: 'https://proxy.test/get?url=' });
    return (await source.rounds('474')).filter((round) => round.start).map((round) => round.id);
  });
  expect(proxied).toEqual(['7579', '7581', '7585', '7504']);
});

test('reads a competitor card as the API\'s participant info', async ({ page }) => {
  await setUp(page);
  for (const bib of ['83', '53']) {
    const { value, requests } = await call(page, 'participant', '474', bib);
    // The card lists competitions in another order than the API (bib 83's Novice first).
    expect(participantFields(value)).toEqual(participantFields(api(`participant.info-474-${bib}`)));
    expect(requests).toEqual([`enUS/events/474/wall?q=${bib}`]);
  }
  // Bib 53 dances History Jack&Jill with a partner of their choosing.
  const { value } = await call(page, 'participant', '474', '53');
  expect(value.competitions.find((competition) => competition.name === 'History Jack&Jill').partner_name).toBe('Leonie Schwan');
});

test('finds a competitor in the rounds that had no heat list from their results', async ({ page }) => {
  // Event 476's card shows the Chocolate contest Semis semi (7680) and final (7681) in grey and
  // without a link, as if still to come, though bib 100 danced both (see the rounds test above).
  await setUp(page);
  const { value, requests } = await call(page, 'participant', '476', '100');
  // Without a heat list, which heats they were in is unknown.
  const expected = api('participant.info-476-100');
  expected.competitions.forEach((competition) => competition.rounds.forEach((round) => {
    if (round.id === 7680 || round.id === 7681) round.heats = [];
  }));
  expect(participantFields(value)).toEqual(participantFields(expected));
  expect(requests.sort()).toEqual(['enUS/events/476/results/', 'enUS/events/476/results/7680.html', 'enUS/events/476/results/7681.html', 'enUS/events/476/wall?q=100']);

  // Bib 133 entered the Semis but danced neither. The results are read once for everyone.
  const other = await call(page, 'participant', '476', '133');
  expect(participantFields(other.value)).toEqual(participantFields(api('participant.info-476-133')));
  expect(other.requests).toEqual(['enUS/events/476/wall?q=133']);
});

test('reads results as the API gives them', async ({ page }) => {
  await setUp(page);
  // 7571: a prelim with the chief judge's tie-break score; 7573: a Jack&Jill final, where only
  // the page's structured data has the partners' bibs; 7581: a prelim whose followers weren't
  // judged; 7504: a final of one heat; 7477: a prelim with a scratched dancer; 7490 and 7505: a
  // Strictly prelim and final (partners without bibs); 7496: a Jack&Jill prelim danced with one
  // partner throughout, both bibs in one cell ("738/737"); 7004: a final no judge placed.
  for (const [eventId, roundId] of [['474', '7571'], ['474', '7573'], ['474', '7581'], ['474', '7504'], ['467', '7477'], ['467', '7490'], ['467', '7505'], ['467', '7496'], ['450', '7004']]) {
    const { value, requests } = await call(page, 'roundResult', eventId, roundId);
    expect(value, `round ${roundId}`).toEqual(resultFields(api(`round.result-${roundId}`)));
    expect(requests).toEqual([`enUS/events/${eventId}/results/${roundId}.html`]);
  }
  // Results are read once.
  const again = await call(page, 'roundResult', '474', '7573');
  expect(again.requests).toEqual([]);
});

test('reads heat lists as the API gives them', async ({ page }) => {
  await setUp(page);
  // 7571: three heats and dancers dancing twice; 7573: a final with alternates (which the API
  // leaves out); 7581: a heat with more leaders than followers; 7583: a Switch prelim, one
  // column of dancers. 7490 (event 467) is a couple competition's list. Event 467's wall had
  // closed before it could be saved, and no open event had couples, so that page was made by
  // hand: the API's list for it, set in the markup of event 474's heat lists, with an empty bib
  // cell for each follower. It shows how such a follower reads, if the site writes them so.
  for (const [eventId, roundId] of [['474', '7571'], ['474', '7573'], ['474', '7581'], ['474', '7583'], ['467', '7490']]) {
    const { value } = await call(page, 'heatList', eventId, roundId);
    expect(heatListFields(value), `round ${roundId}`).toEqual(heatListFields(api(`round.marshlist-${roundId}`)));
  }
});

test('reads a round\'s alternates from its heat list page', async ({ page }) => {
  await setUp(page);
  // The API has no call that names them; the wall lists them below the heats, "ALT1" first. 7572's
  // third alternate is only a follower.
  const alternates = async (roundId) => (await call(page, 'alternates', '474', roundId)).value
    .map(({ number, leader, follower }) => [number, leader && `${leader.bib} ${leader.name}`, follower && `${follower.bib} ${follower.name}`]);
  expect(await alternates('7572')).toEqual([
    [1, '78 Janine Schön', '151 Svenja Beck'],
    [2, '114 Simon Kaufmann', '33 Quentin Falcand'],
    [3, null, '37 Agnes Piwek'],
  ]);
  expect(await alternates('7573')).toEqual([[1, '130 Niklas Schumacher', '85 Tim Aberle'], [2, '42 Valentin Vogel', '123 Nynke de Roest']]);
  // A round without any.
  expect(await alternates('7571')).toEqual([]);
});

test('says what isn\'t there', async ({ page }) => {
  await setUp(page);
  // Event 476's results were held back until its awards; the API said error 42.
  expect((await call(page, 'roundResult', '476', '7613')).error.kind).toBe('notPublished');
  // Its heat lists weren't public before the event; the API said error 87.
  expect((await call(page, 'heatList', '476', '7613')).error.kind).toBe('notListed');
  expect((await call(page, 'participant', '474', '9999')).error.kind).toBe('notFound');
  expect((await call(page, 'rounds', '999999')).error.kind).toBe('notFound');
  expect((await call(page, 'participant', '999999', '1')).error.kind).toBe('notFound');
  expect((await call(page, 'search', '474', '%', 100)).error.kind).toBe('unsupported');
  expect((await call(page, 'wsdcDancer', '15000')).error.kind).toBe('unsupported');
  expect(await page.evaluate(() => window.makeSource().capabilities)).toEqual({ search: false, partnerBibs: true, startTimes: false, wsdc: false });
});

test('reads a closed event from its results', async ({ page }) => {
  // Once an event is over, every wall address redirects to the results (event 467's did). A
  // browser can't follow that redirect (it doesn't allow other origins), so asked directly the
  // wall just fails; a proxy follows it. Event 474's results index stands in for event 467's
  // here, cut down to its Newcomer and Novice rounds.
  const index = fixture('site/enUS/events/474/results/index.html')
    .replace(/<a href="\/enUS\/events\/474\/results\/(\d+)\.html"[^>]*>[^<]*<\/a>/g, (link, id) => (Number(id) >= 7569 && Number(id) <= 7573 ? link : ''));
  const redirected = { status: 200, body: index, cors: false };
  await setUp(page, {
    'enUS/events/474/results/': { status: 200, body: index },
    'enUS/events/474/wall': redirected,
    'enUS/events/474/wall?q=83': redirected,
    'enUS/events/474/wall/7571.html': { status: 200, body: fixture('site/enUS/events/474/results/7571.html'), cors: false },
  });
  const expectedRounds = ['7569', '7570', '7571', '7572', '7573'].map((id) => [id, true, null, null]);

  const rounds = await call(page, 'rounds', '474');
  expect(rounds.value.map((round) => [round.id, round.results_published, round.heats, round.start])).toEqual(expectedRounds);
  expect(rounds.requests).toEqual(['enUS/events/474/wall', 'enUS/events/474/results/']);

  // Bib 83 is in both competitions' first rounds, so the later rounds are read as well; heats
  // are unknown. The wall isn't asked for again.
  await page.evaluate(() => window.source.pages.clear());
  const { value, requests } = await call(page, 'participant', '474', '83');
  expect(participantFields(value)).toEqual(participantFields(api('participant.info-474-83'), { heats: false }));
  expect(requests.sort()).toEqual(['enUS/events/474/results/', ...['7569', '7570', '7571', '7572', '7573'].map((id) => `enUS/events/474/results/${id}.html`)]);
  expect((await call(page, 'heatList', '474', '7571')).error.kind).toBe('notListed');

  // Through a proxy, the wall's address gives the results.
  const proxied = await page.evaluate(async () => {
    const source = window.makeSource({ proxy: 'https://proxy.test/get?url=' });
    const before = window.requests.length;
    const ids = (await source.rounds('474')).map((round) => round.id);
    return { ids, requests: window.requests.length - before };
  });
  expect(proxied).toEqual({ ids: ['7569', '7570', '7571', '7572', '7573'], requests: 1 });
});

test('asks through a proxy, checking the browser\'s copy with the site', async ({ page }) => {
  await setUp(page);
  const urls = await page.evaluate(() => [
    window.makeSource({ proxy: 'https://api.allorigins.win/raw?url=' }).pageUrl('enUS/events/474/wall?q=83'),
    window.makeSource({ proxy: 'https://proxy.test/get?url={url}&raw=1' }).pageUrl('enUS/'),
  ]);
  expect(urls).toEqual([
    'https://api.allorigins.win/raw?url=https%3A%2F%2Fscoring.dance%2FenUS%2Fevents%2F474%2Fwall%3Fq%3D83',
    'https://proxy.test/get?url=https%3A%2F%2Fscoring.dance%2FenUS%2F&raw=1',
  ]);
  const rounds = await page.evaluate(async () => {
    const source = window.makeSource({ proxy: 'https://proxy.test/get?url=' });
    return (await source.participant('474', '83')).competitions.length;
  });
  expect(rounds).toBe(2);
  const requests = await page.evaluate(() => window.requests);
  expect(requests).toEqual([{ url: 'https://proxy.test/get?url=https%3A%2F%2Fscoring.dance%2FenUS%2Fevents%2F474%2Fwall%3Fq%3D83', cache: 'no-cache' }]);
});

test('gives up on a page that takes too long, or doesn\'t come', async ({ page }) => {
  await setUp(page);
  const outcomes = await page.evaluate(async () => {
    const outcome = (promise) => promise.then(() => null, (error) => ({ kind: error.kind, message: error.message }));
    // Answers only when the request is aborted.
    const hanging = (url, init) => new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    });
    const offline = () => Promise.reject(new TypeError('Failed to fetch'));
    const broken = () => Promise.resolve(new Response('<h1>Bad gateway</h1>', { status: 502 }));
    return Promise.all([
      outcome(new HtmlSource({ fetch: hanging, timeoutMs: 50 }).rounds('474')),
      outcome(new HtmlSource({ fetch: offline }).participant('474', '83')),
      outcome(new HtmlSource({ fetch: broken }).roundResult('474', '7571')),
      outcome(new HtmlSource({ fetch: broken }).events()),
    ]);
  });
  expect(outcomes).toEqual([
    { kind: 'network', message: 'scoring.dance took too long to answer.' },
    { kind: 'network', message: 'Could not reach scoring.dance. Check your connection.' },
    { kind: 'network', message: 'scoring.dance returned error code 502.' },
    { kind: 'network', message: 'scoring.dance returned error code 502.' },
  ]);
});

test('shares a page between calls made at the same time', async ({ page }) => {
  await setUp(page);
  const { requests } = await page.evaluate(async () => {
    const source = window.makeSource();
    await Promise.all([source.heatList('474', '7573'), source.rounds('474'), source.heatList('474', '7573')]);
    return { requests: window.requests.map((request) => request.url) };
  });
  expect(requests.filter((url) => url.endsWith('/wall/7573.html'))).toHaveLength(1);
});
