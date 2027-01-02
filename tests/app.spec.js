// End-to-end tests: the real app in Chromium, talking to tests/mock-server.mjs.
import { test as base, expect } from '@playwright/test';

// The data source settings (prefs.dataSource in the app) each `source` option runs the suite
// with, given this test's mock address.
const SOURCES = {
  // The JSON API, at the mock's address as a custom endpoint.
  api: (mockUrl) => ({ kind: 'api', apiUrl: `${mockUrl}/api/` }),
  // scoring.dance's web pages, which the page fixture points at the mock's (site/) with
  // COMPTRACKER_SITE_URL.
  html: () => ({ kind: 'html' }),
};

// Saves data source settings before the app starts, on every page load, keeping the other
// preferences the app saved. A later call overrides an earlier one.
function useDataSource(page, settings, apiUrl = null) {
  return page.addInitScript(({ settings, apiUrl }) => {
    if (apiUrl) window.COMPTRACKER_API_URL = apiUrl;
    let prefs;
    try {
      prefs = JSON.parse(localStorage.getItem('comptracker-prefs')) || {};
    } catch (error) {
      prefs = {};
    }
    localStorage.setItem('comptracker-prefs', JSON.stringify({ ...prefs, dataSource: settings }));
  }, { settings, apiUrl });
}

// Both sources keep what they read in the last few seconds (SITE_PAGE_MEMO_MS in html-source.js,
// API_MEMO_MS in data-source.js), so a refresh right after another asks for nothing. This lets
// the time pass.
function forgetRecentPages(page) {
  return page.evaluate(() => {
    if (typeof currentDataSource === 'undefined') return;
    currentDataSource?.pages?.clear();
    currentDataSource?.answers?.clear();
    // The API source reads the lists of alternates from the website (see DataSource.alternates).
    currentDataSource?.website?.pages?.clear();
  }).catch(() => {});
}

// What a request to the mock's scoring.dance asks for, the same way for either source: the
// API method with its parameters ("round.result.json?event=393&round=201") or the page under
// the event ("wall/202.html", "wall?q=1"). null for any other request.
function scoringDanceRequest(request) {
  const url = new URL(request.url());
  const api = url.pathname.match(/\/api\/([^/]+)$/);
  if (api) return api[1] + url.search;
  const site = url.pathname.match(/\/site\/enUS\/events\/\d+\/(.*)$/);
  return site ? site[1] + url.search : null;
}

// Each test talks to its own copy of the mock data (see mock-server.mjs).
const test = base.extend({
  // Which way the app reads scoring.dance in this run (a key of SOURCES); set per project in
  // playwright.config.js.
  source: ['api', { option: true }],
  // The one-time toast on Home (offerApiKeyToast in app.js) would float over the page in every
  // test that reads the website, so it counts as seen unless a test asks for it.
  apiKeyToast: [false, { option: true }],
  mockUrl: async ({}, use, testInfo) => {
    await use(`/mock/${testInfo.testId}-${testInfo.retry}`);
  },
  page: async ({ page, mockUrl, source, apiKeyToast, baseURL }, use) => {
    // The website's address is set in every run, so a test that switches to the Website in
    // Settings reads the mock's pages too, never scoring.dance's.
    await page.addInitScript(({ base, site }) => {
      window.COMPTRACKER_SWINGPOINTS_URL = `${base}/graphql`;
      window.COMPTRACKER_WSDC_URL = `${base}/wsdc/find.json`;
      window.COMPTRACKER_SITE_URL = site;
    }, { base: mockUrl, site: `${baseURL}${mockUrl}/site/` });
    await useDataSource(page, SOURCES[source](mockUrl));
    if (!apiKeyToast) {
      await page.addInitScript(() => {
        const prefs = JSON.parse(localStorage.getItem('comptracker-prefs') || '{}');
        localStorage.setItem('comptracker-prefs', JSON.stringify({ ...prefs, apiKeyToastShown: true }));
      });
    }
    await use(page);
  },
  // Changes what this test's mock APIs return from now on (see INITIAL_STATE in mock-server.mjs).
  // A change stands for one that comes some time later, so the website source forgets the
  // pages it just read (see forgetRecentPages).
  setMock: async ({ request, mockUrl, page }, use) => {
    await use(async (changes) => {
      expect((await request.post(`${mockUrl}/state`, { data: changes })).ok()).toBe(true);
      await forgetRecentPages(page);
    });
  },
});

// Ada (1) and Grace (2) are in heat 2 of the prelim, Alan (3) and Émilie (4) in heat 1.
// In Strictly Novice, Grace, Rózsa (9) and Mary (6) follow under their leaders' bibs (3, 8, 5),
// spelled slightly differently; Hedy Lamarr follows Charles (7) and has no bib at all.
function card(page, name) {
  return page.locator('#results .participant').filter({ hasText: name });
}

async function openEvent(page) {
  await page.goto('/');
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 · #393');
}

async function addByBib(page, bib) {
  await page.locator('#add-person-button').click();
  // The dialog opens on the tab used last.
  await page.getByRole('tab', { name: 'By bib' }).click();
  await page.locator('#person-query').fill(bib);
  await page.locator('#add-form').getByRole('button', { name: 'Add person' }).click();
}

async function refresh(page) {
  await page.locator('#refresh-button').click();
  await expect(page.locator('#refresh-button')).toBeEnabled();
}

test('looks up an event by its ID', async ({ page, source }) => {
  await page.goto('/');
  // Only the events running right now are offered under "Happening now".
  await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);

  await page.locator('#event-id').fill('999');
  await page.getByRole('button', { name: 'Find event' }).click();
  // The website's 404 for the event says which one it is; the API only has no rounds for it.
  const notFound = { api: 'No event found for that ID.', html: 'scoring.dance has no event 999.' }[source];
  await expect(page.locator('#setup-status')).toHaveText(`Could not find that event. ${notFound}`);

  await page.locator('#event-id').fill('393');
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#event-preview-title')).toHaveText('Mock Swing Open 2026');
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 · #393');
  await expect(page.locator('#results')).toContainText('No one on your watch list yet.');
});

test('fetches a competitor by bib number', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '1');

  const ada = card(page, 'Ada Lovelace');
  await expect(ada.locator('.bib')).toHaveText('Bib 1');
  await expect(ada.locator('.competition-title')).toHaveText('Novice Jack&Jill');
  await expect(ada.locator('.meta-line')).toHaveText('Leader');
  await expect(ada.locator('.comp-progress')).toHaveText('prelimHeat 2');
  // The final has no heats yet, so she is neither in nor out of it.
  await expect(ada.locator('.round-row.is-pending')).toContainText('Not out yet');
  // The API lists the final first; the rounds still show in running order.
  await expect(ada.locator('.round-row-name')).toHaveText(['prelim', 'final']);

  await addByBib(page, '77');
  await expect(card(page, '77')).toContainText('Bib number 77 does not exist in event 393.');
});

test('marks people whose info changed since the last refresh', async ({ page, setMock }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await addByBib(page, '2');
  await expect(card(page, 'Grace Hopper')).toBeVisible();

  await refresh(page);
  await expect(page.locator('#status-line')).toContainText('no changes');
  await expect(page.locator('#results .is-changed')).toHaveCount(0);

  await setMock({ adaMovedHeat: true });
  await refresh(page);
  // The app clears the marks 10 seconds after a refresh (longer with more than 4 changed), so check them right away.
  await expect(page.locator('#status-line')).toContainText('1 person changed');
  await expect(card(page, 'Ada Lovelace')).toHaveClass(/is-changed/);
  await expect(card(page, 'Ada Lovelace').locator('.change-label')).toHaveText('Changed');
  await expect(card(page, 'Ada Lovelace').locator('.comp-progress')).toHaveText('prelimHeat 3');
  await expect(card(page, 'Grace Hopper')).not.toHaveClass(/is-changed/);

  // Sorted by change, small lines with the refresh's time part the groups of cards (none
  // above the first), and the cards themselves show no time.
  await page.locator('#sort-select').selectOption('changed');
  const items = page.locator('#results > .change-separator, #results .participant-toggle');
  // Grace never changed, so she sits where she was added, under the time she was added.
  await expect(items).toHaveText(['Ada Lovelace', /^Added /, 'Grace Hopper']);
  await expect(card(page, 'Ada Lovelace').locator('.bib')).toHaveText('Bib 1');
  await page.locator('#sort-select').selectOption('added');
  await expect(page.locator('#results > .change-separator')).toHaveCount(0);
});

test('sorted by change, someone just added counts as changed when added', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await refresh(page);
  await addByBib(page, '2');
  await expect(card(page, 'Grace Hopper')).toBeVisible();
  await page.locator('#sort-select').selectOption('changed');
  // The newest addition comes first, not below everyone as if it never changed.
  const items = page.locator('#results > .change-separator, #results .participant-toggle');
  await expect(items).toHaveText(['Grace Hopper', /^Added /, 'Ada Lovelace']);
  await expect(page.locator('#results .is-changed')).toHaveCount(0);
});

test('shows a refresh\'s progress along the top of the header, moving nothing', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await addByBib(page, '3');
  await expect(card(page, 'Alan')).toBeVisible();
  await expect(page.locator('#refresh-button')).toBeEnabled();
  await forgetRecentPages(page);
  const bar = page.locator('#refresh-progress');
  const header = page.locator('#dashboard-view .navbar');
  const progress = () => bar.evaluate((element) => Number(element.style.getPropertyValue('--progress')));
  const headerBox = await header.boundingBox();
  const cardBox = await card(page, 'Ada').boundingBox();

  // The first request is answered; the rest wait until let go.
  const held = [];
  let passed = 0;
  let letGo = false;
  await page.route((url) => scoringDanceRequest({ url: () => url.toString() }) !== null, (route) => {
    if (letGo || passed++ === 0) return route.continue();
    held.push(route);
  });
  await page.locator('#refresh-button').click();
  await expect(bar).toHaveClass(/is-active/);
  await expect.poll(progress).toBeGreaterThan(0);
  expect(await progress()).toBeLessThan(1);
  const barBox = await bar.boundingBox();
  expect(barBox.y).toBe(headerBox.y);
  expect(barBox.height).toBe(3);
  expect(await header.boundingBox()).toEqual(headerBox);
  expect(await card(page, 'Ada').boundingBox()).toEqual(cardBox);

  letGo = true;
  await Promise.all(held.map((route) => route.continue()));
  await expect(page.locator('#refresh-button')).toBeEnabled();
  await expect(bar).not.toHaveClass(/is-active/);
  expect(await progress()).toBe(1);
});

test('keeps the Changed marks longer when more people changed', async ({ page }) => {
  await page.goto('/');
  const durations = await page.evaluate(() => [1, 4, 5, 8].map(changedIndicatorDuration));
  // 10 seconds for up to 4 people, then 2 seconds more for each one past that.
  expect(durations).toEqual([10000, 10000, 12000, 18000]);
});

test('shows results once they are released', async ({ page, setMock }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await expect(page.locator('#show-results-button')).toBeHidden();

  await setMock({ resultsReleased: true });
  await refresh(page);
  const ada = card(page, 'Ada Lovelace');
  await expect(ada).toHaveClass(/is-changed/);
  // She got a callback from the prelim and is in heat 1 of the final.
  await expect(ada.locator('.round-row', { hasText: 'prelim' }).locator('.round-result')).toHaveText('CB · Σ2');
  await expect(ada.locator('.comp-progress')).toHaveText('finalHeat 1');

  await page.locator('#show-results-button').click();
  const marks = page.locator('#results-list .round-results', { hasText: 'prelim' }).locator('.judge-mark');
  await expect(marks).toHaveText(['ABYes', 'CDYes']);
});

test('shows a list the judges did not score as not judged', async ({ page, setMock }) => {
  await setMock({ resultsReleased: true, followersUnjudged: true });
  await openEvent(page);
  await addByBib(page, '1');
  await addByBib(page, '2');
  await expect(page.locator('#status-banner')).not.toContainText('could not');
  const prelim = (name) => competition(card(page, name), 'Novice Jack&Jill').locator('.round-row', { hasText: 'prelim' });
  await expect(prelim('Ada Lovelace').locator('.round-result')).toHaveText('CB · Σ2');
  await expect(prelim('Grace Hopper').locator('.round-result')).toHaveText('Not judged');

  await page.locator('#show-results-button').click();
  const grace = page.locator('#results-list .participant', { hasText: 'Grace Hopper' });
  const graceRow = competition(grace, 'Novice Jack&Jill').locator('.round-results', { hasText: 'prelim' });
  await expect(graceRow.locator('.round-result')).toHaveText('Not judged');
  await expect(graceRow.locator('.judge-mark')).toHaveCount(0);

  // The round lists the followers without ranks or scores.
  await graceRow.locator('.round-link').click();
  const followers = page.locator('#rounds-content .group', { hasText: 'Followers' });
  await expect(followers.locator('.judge-legend')).toHaveText('Not judged in this round.');
  await expect(followers.locator('.standing-rank').first()).toHaveText('');
  await expect(followers.locator('.round-result')).toHaveCount(0);
});

test('ignores the partner a Jack&Jill names, and shows the one from the final', async ({ page, setMock }) => {
  await setMock({ resultsReleased: true, jackJillPartnerNamed: true });
  await openEvent(page);
  await addByBib(page, '1');
  const jackJill = () => competition(card(page, 'Ada Lovelace'), 'Novice Jack&Jill');
  // Her info names Émilie, but Jack&Jill partners are drawn.
  await expect(jackJill().locator('.comp-progress')).toHaveText('finalHeat 1');
  await expect(jackJill().locator('.meta-line')).toHaveText('Leader');

  await setMock({ jackJillFinalScored: true });
  await refresh(page);
  await expect(jackJill().locator('.comp-progress')).toContainText('1st');
  await page.locator('#show-results-button').click();
  const results = competition(page.locator('#results-list .participant', { hasText: 'Ada Lovelace' }), 'Novice Jack&Jill');
  await expect(results.locator('.meta-line')).toHaveText('Leader · with Grace Hopper');
});

test('loads the competitor list of an event that is over from its results', async ({ page, setMock, source }) => {
  await setMock({ resultsReleased: true, wallClosed: true });
  await openEvent(page);
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  // The API still gives every heat list. The website only has the results that are out, which
  // name some partners without a bib or spelled otherwise.
  await expect(page.locator('#roster-copy')).toContainText(source === 'api' ? '11 competitors' : '10 competitors');
  await expect(page.locator('#roster-copy')).not.toContainText('Someone missing?');
  await page.locator('#name-query').fill('emilie');
  const suggestions = page.locator('#name-suggestions .suggestion');
  await expect(suggestions).toHaveCount(1);
  await expect(suggestions).toContainText('Émilie du Châtelet');
  await expect(suggestions).toContainText('#4');
});

test('loads every competitor\'s name and adds one by name', async ({ page }) => {
  await openEvent(page);
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  // Nine with a bib, and Hedy Lamarr, who only follows in couple competitions.
  await expect(page.locator('#roster-copy')).toContainText('10 competitors');

  // Accents and case don't matter.
  await page.locator('#name-query').fill('emilie');
  const suggestions = page.locator('#name-suggestions .suggestion');
  await expect(suggestions).toHaveCount(1);
  await expect(suggestions).toContainText('Émilie du Châtelet');
  await expect(suggestions).toContainText('#4');
  await suggestions.click();

  const emilie = card(page, 'Émilie du Châtelet');
  await expect(emilie.locator('.bib')).toHaveText('Bib 4');
  await expect(emilie.locator('.meta-line')).toHaveText('Follower');
});

test('syncs SwingPoints favourites and adds those competing', async ({ page }) => {
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await page.locator('#swingpoints-email').fill('dancer@example.com');
  await page.locator('#swingpoints-password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Could not sign in to SwingPoints. Incorrect password.');

  await page.locator('#swingpoints-password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  // Two pages of followed dancers, sorted by name.
  await expect(page.locator('#favourites-status')).toHaveText('Synced 3 favourites from SwingPoints.');
  await expect(page.locator('#favourites-list .favourite-name')).toHaveText(['Alan Turing', 'Emilie du Chatelet', 'Someone Elsewhere']);
  await expect(page.locator('#favourites-list .favourite').first()).toContainText('WSDC #1001 · Leader');
  await expect(page.locator('#favourites-note')).toContainText('signed in as dancer@example.com');

  // At the event, the two who compete there are offered for the watch list.
  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#favourites-banner-copy')).toHaveText('2 favourites here aren\'t on your watch list yet.');
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-list')).toContainText('1 not in this event');
  await page.getByRole('button', { name: 'Add 2 people' }).click();

  await expect(card(page, 'Alan Turing')).toBeVisible();
  await expect(card(page, 'Émilie du Châtelet')).toBeVisible();
});

test('adds yourself from your SwingPoints profile and keeps your card at the top', async ({ page, setMock }) => {
  // The account's profile is Grace Hopper, who also follows herself.
  await setMock({ swingPointsProfile: true });
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await page.locator('#swingpoints-email').fill('dancer@example.com');
  await page.locator('#swingpoints-password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Synced 3 favourites from SwingPoints.');
  await expect(page.locator('#favourites-list .list-section-title')).toHaveText(['You', 'Following']);
  await expect(page.locator('#favourites-list .favourite-name')).toHaveText(['Grace Hopper', 'Alan Turing', 'Emilie du Chatelet', 'Someone Elsewhere']);
  await expect(page.locator('#favourites-list .favourite').first()).toContainText('WSDC #2002 · Follower');

  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();

  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#favourites-banner-copy')).toHaveText('You and 2 favourites here aren\'t on your watch list yet.');
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-copy')).toContainText('You and 2 of your 3 favourites compete at Mock Swing Open 2026.');
  const you = page.locator('#bulk-list .bulk-item').first();
  await expect(you).toContainText('Grace Hopper');
  await expect(you.locator('.you-label')).toHaveText('You');
  await expect(you.locator('input')).toBeChecked();
  await expect(page.locator('#bulk-list .bulk-item', { hasText: 'Grace Hopper' })).toHaveCount(1);
  // A long list scrolls, instead of its rows being cut off at the sheet's height.
  const sizes = await page.evaluate(() => {
    const list = document.querySelector('#bulk-list');
    const items = list.querySelector('.bulk-items');
    const rows = [...items.children];
    for (let copy = 0; copy < 5; copy += 1) rows.forEach((row) => items.append(row.cloneNode(true)));
    const result = { items: items.clientHeight, rows: items.scrollHeight, list: list.clientHeight, content: list.scrollHeight };
    items.replaceChildren(...rows);
    return result;
  });
  expect(sizes.items).toBe(sizes.rows);
  expect(sizes.content).toBeGreaterThan(sizes.list);
  // On a short screen the sheet, lower down to clear the notch, still ends above the bottom edge,
  // with its buttons in view.
  await page.setViewportSize({ width: 390, height: 600 });
  const fit = await page.evaluate(() => {
    const items = document.querySelector('#bulk-list .bulk-items');
    const rows = [...items.children];
    for (let copy = 0; copy < 5; copy += 1) rows.forEach((row) => items.append(row.cloneNode(true)));
    const dialog = document.querySelector('#bulk-dialog').getBoundingClientRect();
    const submit = document.querySelector('#bulk-submit').getBoundingClientRect();
    items.replaceChildren(...rows);
    return { dialogBottom: dialog.bottom, submitBottom: submit.bottom, height: innerHeight };
  });
  expect(fit.dialogBottom).toBeLessThanOrEqual(fit.height);
  expect(fit.submitBottom).toBeLessThanOrEqual(fit.dialogBottom);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Add 3 people' }).click();

  // A–Z, except that you come first.
  const names = page.locator('#results .participant-toggle');
  await expect(names).toHaveCount(4);
  await page.locator('#sort-select').selectOption('name');
  await expect(names).toHaveText(['Grace Hopper', 'Ada Lovelace', 'Alan Turing', 'Émilie du Châtelet']);
  await expect(card(page, 'Grace Hopper').locator('.you-label')).toHaveText('You');
  await expect(card(page, 'Ada Lovelace').locator('.you-label')).toHaveCount(0);
  await page.locator('#sort-select').selectOption('recent');
  await expect(names).toHaveText(['Grace Hopper', 'Émilie du Châtelet', 'Alan Turing', 'Ada Lovelace']);

  // You aren't in the custom order sheet, and stay first whatever it says.
  await page.locator('#sort-select').selectOption('custom');
  await expect(page.locator('#reorder-list .reorder-name')).toHaveCount(3);
  await expect(page.locator('#reorder-list')).not.toContainText('Grace Hopper');
  await page.locator('#reorder-list .reorder-item', { hasText: 'Ada Lovelace' }).getByRole('button', { name: /to the top/ }).click();
  await page.locator('#reorder-dialog').getByRole('button', { name: 'Done' }).click();
  await expect(names).toHaveText(['Grace Hopper', 'Ada Lovelace', 'Émilie du Châtelet', 'Alan Turing']);
});

test('asks where favourites come from, and asks again after logging out of SwingPoints', async ({ page }) => {
  await page.goto('/#favourites');
  const choice = page.locator('#favourites-choice');
  const add = page.getByRole('button', { name: 'Add a dancer' });
  await expect(choice).toBeVisible();
  await expect(choice.locator('.settings-row-title')).toHaveText(['SwingPoints', 'My own list']);
  await expect(page.locator('#swingpoints-form')).toBeHidden();
  await expect(add).toBeHidden();

  // Until there is a list, Back returns to the choice.
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await expect(choice).toBeHidden();
  await expect(page.locator('#swingpoints-form')).toBeVisible();
  await expect(page.locator('#favourites-sub')).toHaveText('From SwingPoints');
  await page.getByRole('button', { name: 'Choose another way' }).click();
  await expect(choice).toBeVisible();
  await page.getByRole('button', { name: /^My own list/ }).click();
  await expect(add).toBeVisible();
  await expect(add).toBeFocused();
  await expect(page.locator('#swingpoints-form')).toBeHidden();
  await page.getByRole('button', { name: 'Choose another way' }).click();

  // With SwingPoints synced there is no way to add someone by hand, and no Back.
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await page.locator('#swingpoints-email').fill('dancer@example.com');
  await page.locator('#swingpoints-password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Synced 3 favourites from SwingPoints.');
  await expect(page.getByRole('button', { name: 'Choose another way' })).toBeHidden();
  await expect(add).toBeHidden();
  await expect(page.locator('#favourites-list .remove-button, #favourites-list [data-set-me]')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('#favourites-list .favourite-name')).toHaveText(['Alan Turing', 'Emilie du Chatelet', 'Someone Elsewhere']);
  await expect(choice).toBeHidden();
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.locator('#confirm-dialog').getByRole('button', { name: 'Log out' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Logged out. Your SwingPoints login and favourites were removed from this device.');
  await expect(choice).toBeVisible();
  await expect(page.locator('#favourites-list .favourite')).toHaveCount(0);
});

// Adds a dancer to your own list with the + button's dialog.
async function addOwnFavourite(page, text) {
  await page.getByRole('button', { name: 'Add a dancer' }).click();
  await expect(page.locator('#favourite-dialog')).toBeVisible();
  await page.locator('#favourite-query').fill(text);
  await page.locator('#favourite-query').press('Enter');
}

test('keeps a list of your own, added by name and WSDC number', async ({ page, source }) => {
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^My own list/ }).click();
  const status = page.locator('#favourites-status');
  const dialog = page.locator('#favourite-dialog');
  const query = page.locator('#favourite-query');
  const note = page.locator('#favourite-form-note');
  const followed = page.locator('#favourites-list .swipe-row .favourite-name');
  await expect(page.locator('#favourites-list .empty-state')).toHaveText('Tap + to add the dancers you like to watch.');

  await page.getByRole('button', { name: 'Add a dancer' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('Add a dancer');
  await expect(query).toBeFocused();
  await query.fill('1001');
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(status).toHaveText('Added Alan Turing (WSDC #1001).');
  const alan = page.locator('#favourites-list .favourite', { hasText: 'Alan Turing' });
  await expect(alan.locator('.favourite-meta')).toHaveText('WSDC #1001 · Leader');
  await expect(alan.locator('.division-chip')).toHaveText('Novice 12 pts');
  // Once there is a list, there is no going back to the choice but by emptying it.
  await expect(page.getByRole('button', { name: 'Choose another way' })).toBeHidden();
  await expect(page.locator('#favourites-sub')).toHaveText('My own list');
  await expect(page.locator('#favourites-refresh-button')).toBeHidden();

  await addOwnFavourite(page, 'Émilie du Châtelet');
  await expect(status).toHaveText('Added Émilie du Châtelet.');
  // Someone already there keeps the dialog open, saying so.
  await addOwnFavourite(page, '#1001');
  await expect(note).toHaveText('Alan Turing (WSDC #1001) is already on your list.');
  await query.fill('émilie DU châtelet');
  await expect(note).toBeHidden();
  await query.press('Enter');
  await expect(note).toHaveText('Émilie du Châtelet is already on your list.');
  await query.fill('Alan Turing');
  await query.press('Enter');
  await expect(note).toHaveText('Alan Turing is already on your list.');

  // A number no one has. The registry can't tell that from being down; scoring.dance's API can.
  await query.fill('9999');
  await query.press('Enter');
  await expect(note).toContainText(source === 'api' ? 'No dancer has WSDC number 9999.' : 'The WSDC registry found no dancer with number 9999.');
  await expect(query).toHaveValue('9999');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  // Someone added by name and then by number is one dancer, with the number.
  await addOwnFavourite(page, 'Grace Hopper');
  await expect(status).toHaveText('Added Grace Hopper.');
  await addOwnFavourite(page, '2002');
  await expect(status).toHaveText('Added Grace Hopper (WSDC #2002).');
  await expect(followed).toHaveText(['Alan Turing', 'Émilie du Châtelet', 'Grace Hopper']);
  await expect(page.locator('#favourites-list .favourite', { hasText: 'Grace Hopper' }).locator('.favourite-meta')).toHaveText('WSDC #2002 · Follower & leader');
  await expect(page.locator('#favourites-note')).toHaveText('3 dancers · on this device');

  // With a mouse, each dancer has a trash button.
  await page.getByRole('button', { name: 'Remove Grace Hopper' }).click();
  await expect(status).toHaveText('Grace Hopper removed from your favourites.');

  // The list stays, and works at events as SwingPoints' does.
  await page.reload();
  await expect(followed).toHaveText(['Alan Turing', 'Émilie du Châtelet']);
  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#favourites-banner-copy')).toHaveText('2 favourites here aren\'t on your watch list yet.');
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-copy')).toContainText('2 of your 2 favourites compete at Mock Swing Open 2026.');
  await page.getByRole('button', { name: 'Add 2 people' }).click();
  await expect(card(page, 'Alan Turing')).toBeVisible();
  await expect(card(page, 'Émilie du Châtelet')).toBeVisible();
});

test('sets who you are on your own list, apart from the dancers you follow', async ({ page }) => {
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^My own list/ }).click();
  const status = page.locator('#favourites-status');
  const dialog = page.locator('#favourite-dialog');
  const you = page.locator('#favourites-list .favourite').first();
  await expect(page.locator('#favourites-list .list-section-title')).toHaveText(['You', 'Following']);
  // Not set: an outline with a Set button.
  await expect(you).toHaveClass(/favourite-unset/);
  await expect(you.locator('.favourite-name')).toHaveText('Not set');
  await expect(you).toHaveCSS('border-top-style', 'dashed');

  await page.getByRole('button', { name: 'Set your name or WSDC number' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('You');
  await expect(page.locator('#favourite-clear')).toBeHidden();
  await page.locator('#favourite-query').fill('3003');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(status).toHaveText('Saved you as Ada King Lovelace (WSDC #3003).');
  await expect(you).not.toHaveClass(/favourite-unset/);
  await expect(you).toHaveCSS('border-top-style', 'none');
  await expect(you.locator('.favourite-name')).toHaveText('Ada King Lovelace');
  // You alone make a list: there is no going back to the choice.
  await expect(page.getByRole('button', { name: 'Choose another way' })).toBeHidden();
  await expect(page.locator('#favourites-note')).toHaveText('0 dancers · on this device');

  // You aren't one of the dancers you follow.
  await addOwnFavourite(page, 'ada lovelace king');
  await expect(page.locator('#favourite-form-note')).toHaveText('Ada King Lovelace is already set as you.');
  await page.locator('#favourite-query').fill('Grace Hopper');
  await page.locator('#favourite-query').press('Enter');
  await expect(status).toHaveText('Added Grace Hopper.');

  // Change shows who you are; Remove yourself clears it, and the dancers stay.
  await page.getByRole('button', { name: 'Change your name or WSDC number' }).click();
  await expect(page.locator('#favourite-query')).toHaveValue('3003');
  await page.locator('#favourite-clear').click();
  await expect(dialog).toBeHidden();
  await expect(status).toHaveText('You are no longer set on your list.');
  await expect(you).toHaveClass(/favourite-unset/);
  await expect(page.locator('#favourites-list .swipe-row .favourite-name')).toHaveText(['Grace Hopper']);

  // Remove all takes you too, and the page asks again.
  await page.getByRole('button', { name: 'Set your name or WSDC number' }).click();
  await page.locator('#favourite-query').fill('Ada Lovelace');
  await page.locator('#favourite-query').press('Enter');
  await expect(status).toHaveText('Saved you as Ada Lovelace.');
  await page.getByRole('button', { name: 'Remove all' }).click();
  await expect(page.locator('#confirm-copy')).toHaveText('This removes the dancer on your list and who you are from this device. Your watch list stays as it is.');
  await page.locator('#confirm-dialog').getByRole('button', { name: 'Remove all' }).click();
  await expect(status).toHaveText('Your favourites were removed from this device.');
  await expect(page.locator('#favourites-choice')).toBeVisible();

  // At an event you come first in bulk add, and your card stays at the top.
  await page.getByRole('button', { name: /^My own list/ }).click();
  await page.getByRole('button', { name: 'Set your name or WSDC number' }).click();
  await page.locator('#favourite-query').fill('3003');
  await page.locator('#favourite-query').press('Enter');
  await expect(status).toHaveText('Saved you as Ada King Lovelace (WSDC #3003).');
  await addOwnFavourite(page, 'Grace Hopper');
  await expect(status).toHaveText('Added Grace Hopper.');
  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#favourites-banner-copy')).toHaveText('You and 1 favourite here aren\'t on your watch list yet.');
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-list .bulk-name').first()).toContainText('You');
  await expect(page.locator('#bulk-list .bulk-name').first()).toContainText('In your favourites: Ada King Lovelace');
  await page.getByRole('button', { name: 'Add 2 people' }).click();
  await expect(page.locator('#results .participant-name')).toHaveText(['Ada Lovelace', 'Grace Hopper']);
});

test('looks a WSDC number up on scoring.dance when the registry fails', async ({ page, setMock, source }) => {
  await setMock({ wsdcDown: true });
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^My own list/ }).click();
  await addOwnFavourite(page, '2002');
  if (source === 'api') {
    await expect(page.locator('#favourites-status')).toHaveText('Added Grace Hopper (WSDC #2002).');
    await expect(page.locator('#favourites-list .swipe-row .favourite-meta')).toHaveText('WSDC #2002 · Follower & leader');
    await expect(page.locator('#favourites-list .swipe-row .division-chip')).toHaveText('Novice 3 pts');
  } else {
    // The website's WSDC pages can't be read by other sites, so all that is left is to say what
    // the registry said.
    await expect(page.locator('#favourite-form-note')).toContainText('The WSDC registry found no dancer with number 2002.');
    await expect(page.locator('#favourites-list .swipe-row')).toHaveCount(0);
  }
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  // Drags a finger from the right end of `row` to the left by `distance` pixels.
  async function swipeLeft(page, row, distance) {
    const box = await row.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    const x = box.x + box.width - 30;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - (distance * step) / 8, y }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  test('removes dancers of your own list by swiping, and asks again once it is empty', async ({ page }) => {
    await page.goto('/#favourites');
    await page.getByRole('button', { name: /^My own list/ }).click();
    for (const name of ['Ada Lovelace', 'Alan Turing']) {
      await addOwnFavourite(page, name);
      await expect(page.locator('#favourites-status')).toHaveText(`Added ${name}.`);
    }
    const rows = page.locator('#favourites-list .swipe-row');

    // A short swipe reveals Delete; tapping it removes the dancer.
    await swipeLeft(page, rows.first(), 70);
    await expect(rows.first()).toHaveClass(/is-swiped/);
    await rows.first().locator('.swipe-delete').tap();
    await expect(page.locator('#favourites-status')).toHaveText('Ada Lovelace removed from your favourites.');
    await expect(rows).toHaveCount(1);

    // A long one removes the last, and the page asks again where favourites should come from.
    await swipeLeft(page, rows.first(), 300);
    await expect(page.locator('#favourites-status')).toHaveText('Alan Turing removed from your favourites. Your list is empty, so you can choose again where your favourites come from.');
    await expect(page.locator('#favourites-choice')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add a dancer' })).toBeHidden();
    await page.reload();
    await expect(page.locator('#favourites-choice')).toBeVisible();
  });
});

function competition(person, title) {
  return person.locator('.competition').filter({ has: person.page().locator('.competition-title', { hasText: title }) });
}

test('finds the couple competitions followers dance under their leader\'s bib', async ({ page, setMock }) => {
  await openEvent(page);
  // Grace's own info only lists the Jack&Jill; the Strictly is found through Alan, her leader,
  // although the couple list spells her "grace  hopper".
  await addByBib(page, '2');
  const grace = card(page, 'Grace Hopper');
  await expect(grace.locator('.competition-title')).toHaveText(['Novice Jack&Jill', 'Strictly Novice']);
  const graceStrictly = competition(grace, 'Strictly Novice');
  await expect(graceStrictly.locator('.meta-line')).toHaveText('Follower · with Alan Turing');
  await expect(graceStrictly.locator('.comp-progress')).toHaveText('prelimHeat 1');

  // Accents ("Rozsa Peter") and punctuation ("Mary- Somerville") don't matter either.
  await addByBib(page, '9');
  await expect(competition(card(page, 'Rózsa Péter'), 'Strictly Novice').locator('.meta-line')).toHaveText('Follower · with John von Neumann');
  await addByBib(page, '6');
  await expect(competition(card(page, 'Mary Somerville'), 'Strictly Novice').locator('.meta-line')).toHaveText('Follower · with Tim Berners-Lee');

  // Her heat list marks the couples of everyone watched, and scrolls to hers.
  await graceStrictly.locator('.round-row', { hasText: 'prelim' }).click();
  await expect(page.locator('#rounds-title')).toHaveText('Strictly Novice');
  await expect(page.locator('#rounds-content .lineup-person.is-watched')).toHaveText(['3Alan Turing & grace hopper', '8John von Neumann & Rozsa Peter']);
  await expect(page.locator('#rounds-content .is-focused')).toHaveText('3Alan Turing & grace hopper');
  await page.locator('#rounds-back-button').click();

  // Results are looked up under the leader's bib.
  await setMock({ resultsReleased: true });
  await refresh(page);
  await expect(graceStrictly.locator('.round-row', { hasText: 'prelim' }).locator('.round-result')).toHaveText('CB · Σ2');
  await expect(graceStrictly.locator('.comp-progress')).toHaveText('finalHeat 1');
  await expect(competition(card(page, 'Rózsa Péter'), 'Strictly Novice').locator('.comp-progress .round-result')).toHaveText('Alt 1 · Σ1');

  await page.locator('#show-results-button').click();
  const results = page.locator('#results-list .participant').filter({ hasText: 'Grace Hopper' });
  const strictly = competition(results, 'Strictly Novice');
  await expect(strictly.locator('.meta-line')).toHaveText('Follower · with Alan Turing');
  await expect(strictly.locator('.round-results', { hasText: 'prelim' }).locator('.judge-mark')).toHaveText(['ABYes', 'CDYes']);
});

test('watches a follower without a bib by name', async ({ page, setMock }) => {
  await openEvent(page);
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await page.locator('#name-query').fill('hedy');
  const suggestion = page.locator('#name-suggestions .suggestion');
  await expect(suggestion).toHaveCount(1);
  await expect(suggestion).toContainText('Hedy Lamarr');
  await expect(suggestion.locator('.suggestion-bib')).toHaveText('No bib');
  await suggestion.click();

  const hedy = card(page, 'Hedy Lamarr');
  await expect(hedy.locator('.bib')).toHaveText('No bib');
  // The Routines heat list isn't public yet, so only the Strictly is found.
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice']);
  await expect(hedy.locator('.meta-line')).toHaveText('Follower · with Charles Babbage');
  await expect(hedy.locator('.comp-progress')).toHaveText('prelimHeat 2');

  await setMock({ routinesListed: true });
  await refresh(page);
  await expect(hedy).toHaveClass(/is-changed/);
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Routines']);
  await competition(hedy, 'Routines').locator('.round-row', { hasText: 'final' }).click();
  await expect(page.locator('#rounds-content .lineup-person.is-watched')).toHaveText('7Charles Babbage & Hedy Lamarr');
  await page.locator('#rounds-back-button').click();

  // She is on the list by name, so the search shows her as added.
  await page.locator('#add-person-button').click();
  await page.locator('#name-query').fill('hedy');
  await expect(suggestion.locator('.suggestion-tag')).toHaveText('On list');
});

test('switches a follower watched by name to their bib once they get one', async ({ page, setMock }) => {
  await openEvent(page);
  await addByBib(page, '2');
  await expect(card(page, 'Grace Hopper')).toBeVisible();
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await page.locator('#name-query').fill('hedy');
  await page.locator('#name-suggestions .suggestion').click();
  const hedy = card(page, 'Hedy Lamarr');
  await expect(hedy.locator('.bib')).toHaveText('No bib');
  await hedy.locator('.participant-toggle').click();
  await expect(hedy).toHaveClass(/is-collapsed/);

  // While two people with a bib share her name, there's no telling which is her.
  await setMock({ hedyRegistered: true, hedyNamesake: true });
  await refresh(page);
  await expect(hedy.locator('.bib')).toHaveText('No bib');

  // With only her own registration left, the search finds her with a bib.
  await setMock({ hedyNamesake: false });
  await refresh(page);
  await expect(page.locator('#status-line')).toContainText('Hedy Lamarr got bib 10');
  await expect(hedy).toHaveCount(1);
  await expect(hedy.locator('.bib')).toHaveText('Bib 10');
  await expect(hedy).toHaveClass(/is-changed/);
  // Her own entry gives the Jack&Jill; the Strictly still comes through Charles, her leader.
  await expect(hedy.locator('.competition-title')).toHaveText(['Novice Jack&Jill', 'Strictly Novice']);
  await expect(hedy.locator('.comp-row .meta-line')).toHaveText(['Follower', 'Follower · with Charles Babbage']);
  // She keeps her place on the list and stays folded.
  await expect(page.locator('#results .participant-name')).toHaveText(['Grace Hopper', 'Hedy Lamarr']);
  await expect(hedy).toHaveClass(/is-collapsed/);

  // The competitor list loaded before now lists her bib, and as already watched.
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.locator('#name-query').fill('hedy');
  await expect(page.locator('#name-suggestions .suggestion-bib')).toHaveText('#10');
  await expect(page.locator('#name-suggestions .suggestion-tag')).toHaveText('On list');
});

async function addByName(page, query) {
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  if (await page.getByRole('button', { name: 'Load competitor list' }).isVisible()) {
    await page.getByRole('button', { name: 'Load competitor list' }).click();
  }
  await page.locator('#name-query').fill(query);
  await page.locator('#name-suggestions .suggestion').first().click();
}

test('keeps couple competitions found before when their list can\'t be read', async ({ page, setMock }) => {
  await setMock({ routinesListed: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  const hedy = card(page, 'Hedy Lamarr');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Routines']);

  // A failed request keeps what was found, in the same order, without marking her changed.
  await setMock({ routinesBroken: true });
  await refresh(page);
  await expect(page.locator('#status-banner')).toContainText('could not be checked');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Routines']);
  await expect(hedy).not.toHaveClass(/is-changed/);

  // So does a list that goes private again.
  await setMock({ routinesBroken: false, routinesListed: false });
  await refresh(page);
  await expect(page.locator('#status-line')).toContainText('no changes');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Routines']);
});

test('gives a follower their own result when their leader dances twice', async ({ page, setMock }) => {
  // Charles dances the Strictly final with Lise Meitner (1st) and with Hedy (3rd).
  await setMock({ resultsReleased: true, strictlyFinalScored: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  const hedy = competition(card(page, 'Hedy Lamarr'), 'Strictly Novice');
  await expect(hedy.locator('.comp-progress')).toHaveText('final3rd of 3');
  await addByBib(page, '2');
  await expect(competition(card(page, 'Grace Hopper'), 'Strictly Novice').locator('.comp-progress')).toHaveText('final2nd of 3');

  await page.locator('#show-results-button').click();
  const results = page.locator('#results-list .participant').filter({ hasText: 'Hedy Lamarr' });
  await expect(competition(results, 'Strictly Novice').locator('.placement')).toHaveText('3rdof 3');
});

test('shows a final the judges did not place as not judged', async ({ page, setMock }) => {
  await setMock({ resultsReleased: true, strictlyFinalUnjudged: true });
  await openEvent(page);
  await addByBib(page, '2');
  const strictly = competition(card(page, 'Grace Hopper'), 'Strictly Novice');
  await expect(strictly.locator('.comp-progress')).toHaveText('finalNot judged');
  await expect(strictly.locator('.round-row', { hasText: 'final' }).locator('.round-result')).toHaveText('Not judged');
  await expect(strictly).not.toContainText('of 3');

  await page.locator('#show-results-button').click();
  const results = competition(page.locator('#results-list .participant', { hasText: 'Grace Hopper' }), 'Strictly Novice');
  await expect(results.locator('.placement')).toHaveCount(0);
  await expect(results.locator('.comp-row .round-result')).toHaveText('Not judged');
});

test('keeps a follower out of the rounds only their leader\'s other couple made', async ({ page, setMock }) => {
  // Charles dances the Strictly prelim with Hedy (heat 2) and with Lise (heat 1).
  await setMock({ charlesTwiceInPrelim: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  const hedy = competition(card(page, 'Hedy Lamarr'), 'Strictly Novice');
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Not out yet']);

  // Only Charles and Lise make the final; Charles and Hedy are its second alternates.
  await setMock({ resultsReleased: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Alternate 2']);

  // The final's results have Charles only with Lise, who won it.
  await setMock({ strictlyFinalScored: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Alternate 2']);
  await expect(hedy.locator('.comp-progress')).not.toContainText('1st');
  await page.locator('#show-results-button').click();
  const results = page.locator('#results-list .participant').filter({ hasText: 'Hedy Lamarr' });
  await expect(competition(results, 'Strictly Novice').locator('.placement')).toHaveCount(0);
});

test('keeps what it knew of a follower whose leader dances twice when a list can\'t be read', async ({ page, setMock, source }) => {
  await setMock({ charlesTwiceInPrelim: true, resultsReleased: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  const card_ = card(page, 'Hedy Lamarr');
  const hedy = competition(card_, 'Strictly Novice');
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Alternate 2']);
  // Lise, Charles's other partner, is watched too; their rounds are read once for both.
  await addByName(page, 'lise');
  await expect(competition(card(page, 'Lise Meitner'), 'Strictly Novice').locator('.round-row-detail')).toHaveText(['Heat 1', 'Heat 1']);
  await refresh(page);

  const requests = [];
  page.on('request', (request) => requests.push(scoringDanceRequest(request)));
  await setMock({ strictlyFinalBroken: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Alternate 2']);
  await expect(card_).not.toHaveClass(/is-changed/);
  await expect(page.locator('#status-banner')).toContainText('could not be checked');
  // Both sources keep results once read, so the prelim's aren't read again at all.
  if (source === 'api') {
    expect(requests.filter((request) => request === 'round.marshlist.json?round=202')).toHaveLength(1);
    expect(requests.filter((request) => request === 'round.result.json?round=201')).toHaveLength(0);
  } else {
    expect(requests.filter((request) => request === 'wall/202.html')).toHaveLength(1);
    expect(requests.filter((request) => request === 'results/201.html')).toHaveLength(0);
  }
});

test('finds a couple that first dances in a later round', async ({ page, setMock }) => {
  // Charles and Lise only dance the Strictly final; Charles also dances it with Hedy.
  await setMock({ resultsReleased: true });
  await openEvent(page);
  await addByName(page, 'lise');
  const lise = competition(card(page, 'Lise Meitner'), 'Strictly Novice');
  await expect(lise.locator('.meta-line')).toHaveText('Follower · with Charles Babbage');
  await expect(lise.locator('.round-row-detail')).toHaveText(['Out', 'Heat 1']);

  await setMock({ strictlyFinalScored: true });
  await refresh(page);
  await expect(lise.locator('.comp-progress')).toHaveText('final1st of 3');
});

test('tells an alternate from someone out before the results are out', async ({ page, setMock }) => {
  // The finals' heat lists are out but the prelims' results aren't: only the website's heat list
  // page (the wall) names the alternates, so both sources read it.
  await setMock({ finalsListed: true });
  await openEvent(page);
  await addByBib(page, '3');
  const alan = competition(card(page, 'Alan Turing'), 'Novice Jack&Jill');
  await expect(alan.locator('.round-row-detail')).toHaveText(['Heat 1', 'Alternate 1']);
  await expect(alan.locator('.comp-progress')).toHaveText('finalAlt 1');
  await expect(alan.locator('.round-row.is-alt')).toHaveCount(1);
  // Rózsa follows under John's bib; Mary, neither recalled nor an alternate, is out.
  await addByBib(page, '9');
  await expect(competition(card(page, 'Rózsa Péter'), 'Strictly Novice').locator('.round-row-detail')).toHaveText(['Heat 1', 'Alternate 1']);
  await addByBib(page, '6');
  const mary = competition(card(page, 'Mary Somerville'), 'Strictly Novice');
  await expect(mary.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out']);
  // Her card shows the latest news: out of the final, not her prelim heat.
  await expect(mary.locator('.comp-progress')).toHaveText('finalOut');

  // The final's heat list has its alternates below the heats, Alan's marked.
  await alan.locator('.round-row', { hasText: 'final' }).click();
  await expect(page.locator('#rounds-content .group-title')).toHaveText(['Heat 1', 'Alternates']);
  const alternates = page.locator('#rounds-content .group', { hasText: 'Alternates' });
  await expect(alternates.locator('.lineup-person.is-watched')).toContainText('Alan Turing');
  await expect(alternates.locator('.lineup-tag')).toHaveText(['Alt 1']);
  await page.locator('#rounds-back-button').click();

  // Once the prelim's results are out, its callback says the same, with the score.
  await setMock({ resultsReleased: true });
  await refresh(page);
  await expect(alan.locator('.round-row-detail')).toHaveText(['Heat 1', 'Alternate 1']);
  await expect(alan.locator('.comp-progress')).toHaveText('finalAlt 1 · Σ1');
  // Mary's prelim "No CB" says she is out of the final, with her score, under the prelim's name.
  await expect(mary.locator('.comp-progress .comp-round')).toHaveText('prelim');
  await expect(mary.locator('.comp-progress .round-result')).toHaveClass(/no-callback/);
});

test('keeps who was an alternate when the list of alternates can\'t be read', async ({ page, setMock }) => {
  await setMock({ finalsListed: true });
  await openEvent(page);
  await addByBib(page, '3');
  const alan = competition(card(page, 'Alan Turing'), 'Novice Jack&Jill');
  await expect(alan.locator('.round-row-detail')).toHaveText(['Heat 1', 'Alternate 1']);

  await page.route(/\/wall\/102\.html/, (route) => route.fulfill({ status: 500, body: '' }));
  await forgetRecentPages(page);
  await refresh(page);
  await expect(page.locator('#status-banner')).toContainText('alternates could not be checked');
  await expect(alan.locator('.round-row-detail')).toHaveText(['Heat 1', 'Alternate 1']);
});

test('stays gentle on scoring.dance when refreshing', async ({ page, source }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await refresh(page);
  const requests = [];
  page.on('request', (request) => requests.push(scoringDanceRequest(request)));
  await forgetRecentPages(page);
  await refresh(page);
  // The Jack&Jill prelim is known to be a Jack&Jill, so it isn't read again. The Strictly's
  // heat list is (its couples may still change), as is the Routines list, still private.
  if (source === 'api') {
    expect(requests.filter(Boolean).map((request) => request.split('?')[0]).sort()).toEqual(['participant.info.json', 'round.marshlist.json', 'round.marshlist.json', 'rounds.list.json']);
  } else {
    // The website has no round list with heat counts: the round list is the wall, which comes
    // with the participant info (the competitor card) and the heat lists of the rounds whose heats
    // aren't out yet, to see whether they are. The Routines list, still private, is one of them.
    expect(requests.filter(Boolean).sort()).toEqual(['wall', 'wall/102.html', 'wall/201.html', 'wall/202.html', 'wall/301.html', 'wall?q=1']);
  }
});

test('asks scoring.dance for nothing twice in one go', async ({ page, setMock }) => {
  // Home's event list is the one "Find event" looks the event up in.
  const requests = [];
  page.on('request', (request) => { if (/\/mock\//.test(request.url()) && !/\/state$/.test(request.url())) requests.push(new URL(request.url()).pathname + new URL(request.url()).search); });
  await setMock({ resultsReleased: true });
  await page.goto('/');
  await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);
  await page.locator('#event-id').fill('393');
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#event-preview-title')).toHaveText('Mock Swing Open 2026');
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace').locator('.round-result').first()).toBeVisible();
  expect(requests.filter((url) => /events\.list|\/site\/enUS\/(recent)?$/.test(url)).length).toBeGreaterThan(0);
  const twice = (list) => list.filter((url, index) => list.indexOf(url) !== index);
  expect(twice(requests.filter((url) => /events\.list|\/site\/enUS\/(recent)?$/.test(url)))).toEqual([]);

  // A refresh checks whether the event withholds its results by reading one round's, which it
  // then shows too. Results don't change once out, so neither source reads any again.
  requests.length = 0;
  await forgetRecentPages(page);
  await refresh(page);
  await expect(card(page, 'Ada Lovelace').locator('.round-result').first()).toBeVisible();
  expect(requests.filter((url) => /round\.result|\/results\/\d+\.html/.test(url))).toEqual([]);
  expect(twice(requests)).toEqual([]);
});

test('follows both partners of a pairs contest through every round, though only one\'s entry has them', async ({ page, setMock }) => {
  // Like event 476's Chocolate contest Semis: the followers' own entries stop after the quarter
  // (Karen's with a heat the quarter doesn't have), and the prelim was never danced.
  await setMock({ pairsContest: true });
  await openEvent(page);
  for (const bib of ['13', '15', '12']) await addByBib(page, bib);
  // By the card's name: the others name their partner too.
  const pairs = (name) => competition(page.locator('#results .participant').filter({ has: page.locator('.participant-name', { hasText: name }) }), 'Pairs Contest');
  const rows = (name) => pairs(name).locator('.round-row');
  await expect(pairs('Barbara Liskov').locator('.comp-progress')).toHaveText('final1st of 2');
  // The followers made every round with their leaders, in the quarter's one heat. The prelim,
  // planned before the quarter but never danced, isn't shown as still to come.
  await expect(rows('Frances Allen')).toHaveText(['quarterHeat 1', 'semiInCB · Σ2', 'finalIn1st of 2']);
  await expect(rows('Karen Spärck Jones')).toHaveText(['quarterHeat 1', 'semiInCB · Σ2', 'finalIn2nd of 2']);
  await expect(rows('Barbara Liskov')).toHaveText(['quarterHeat 1', 'semiHeat 1CB · Σ2', 'finalHeat 11st of 2']);
  // Each with their partner, the leader too: their entry is a Jack&Jill's, where partners are drawn.
  await expect(pairs('Frances Allen').locator('.meta-line')).toHaveText('Follower · with Barbara Liskov');
  await expect(pairs('Karen Spärck Jones').locator('.meta-line')).toHaveText('Follower · with Edsger Dijkstra');
  await expect(pairs('Barbara Liskov').locator('.meta-line')).toHaveText('Leader · with Frances Allen');
  // A refresh keeps it so.
  await refresh(page);
  await expect(rows('Frances Allen')).toHaveText(['quarterHeat 1', 'semiInCB · Σ2', 'finalIn1st of 2']);
  await expect(page.locator('#results .participant.is-changed')).toHaveCount(0);
});

test('finds a couple competition added during the event', async ({ page, setMock }) => {
  await openEvent(page);
  await addByName(page, 'hedy');
  const hedy = card(page, 'Hedy Lamarr');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice']);

  await setMock({ advancedAdded: true });
  await refresh(page);
  await expect(hedy).toHaveClass(/is-changed/);
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Strictly Advanced']);
  await expect(competition(hedy, 'Strictly Advanced').locator('.meta-line')).toHaveText('Follower · with Tim Berners-Lee');
  await expect(competition(hedy, 'Strictly Advanced').locator('.comp-progress')).toHaveText('prelimHeat 1');
});

test('finds a couple competition through a watched leader before its heat lists are out', async ({ page, setMock }) => {
  await setMock({ advancedAdded: true, advancedUnlisted: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  // Tim's card names her too.
  const hedy = page.locator('#results .participant').filter({ has: page.locator('.participant-name', { hasText: 'Hedy Lamarr' }) });
  // Nothing tells yet that she dances the Strictly Advanced.
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice']);

  // Tim's entry names her as his partner in it.
  await addByBib(page, '5');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Strictly Advanced']);
  const advanced = competition(hedy, 'Strictly Advanced');
  await expect(advanced.locator('.meta-line')).toHaveText('Follower · with Tim Berners-Lee');
  await expect(advanced.locator('.round-row-detail')).toHaveText('Not out yet');

  // Once the heat list is out, it gives her heat.
  await setMock({ advancedUnlisted: false });
  await refresh(page);
  await expect(advanced.locator('.comp-progress')).toHaveText('prelimHeat 1');
  await expect(hedy.locator('.competition-title')).toHaveText(['Strictly Novice', 'Strictly Advanced']);
});

test('shows heat lists while the event withholds results it lists as published', async ({ page, setMock }) => {
  await setMock({ resultsReleased: true, resultsWithheld: true });
  await openEvent(page);
  await addByBib(page, '2');
  const grace = card(page, 'Grace Hopper');
  const graceStrictly = competition(grace, 'Strictly Novice');
  await expect(graceStrictly.locator('.comp-progress')).toHaveText('finalHeat 1');
  await expect(page.locator('#status-banner')).not.toContainText('could not');
  await expect(page.locator('#show-results-button')).toBeHidden();

  // Her rounds open their heat lists, not results that can't be loaded.
  await graceStrictly.locator('.round-row', { hasText: 'prelim' }).click();
  await expect(page.locator('#rounds-title')).toHaveText('Strictly Novice');
  await expect(page.locator('#rounds-content .is-focused')).toHaveText('3Alan Turing & grace hopper');
});

test('drags the tab bar lens to another tab', async ({ page }) => {
  await page.goto('/');
  const home = page.getByRole('tab', { name: 'Home' });
  const favourites = page.getByRole('tab', { name: 'Favourites' });
  await expect(home).toHaveAttribute('aria-selected', 'true');
  const from = await home.boundingBox();
  const to = await favourites.boundingBox();
  const y = from.y + from.height / 2;

  // Let go short of halfway and the lens drops back on Home.
  await page.mouse.move(from.x + from.width / 2, y);
  await page.mouse.down();
  await expect(page.locator('#view-tabs')).toHaveClass(/is-lifted/);
  await page.mouse.move(from.x + from.width * 0.8, y, { steps: 5 });
  await page.mouse.up();
  await expect(home).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#view-tabs')).not.toHaveClass(/is-lifted/);

  // Past halfway it drops on Favourites and opens it.
  await page.mouse.move(from.x + from.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, y, { steps: 8 });
  await page.mouse.up();
  await expect(favourites).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/#favourites$/);
  await expect(page.locator('#favourites-view')).toBeVisible();
});

test('a tap on a tab opens it even when the browser sends no click', async ({ page }) => {
  await page.goto('/');
  // iOS drops the click of a tap that lands while the page still bounces from a scroll.
  await page.evaluate(() => window.addEventListener('click', (event) => {
    if (event.target.closest('#view-tabs')) event.stopImmediatePropagation();
  }, true));
  await page.getByRole('tab', { name: 'Favourites' }).click();
  await expect(page.getByRole('tab', { name: 'Favourites' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#favourites-view')).toBeVisible();
  await expect(page.locator('#view-tabs')).not.toHaveClass(/is-lifted/);
});

test('a tab bar tab still opens from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Favourites' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tab', { name: 'Favourites' })).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/#favourites$/);
});

// ---- Several events: Mock Winter Swing 2026 (#512) runs at the same time. Its bib 1 is
// Katherine Johnson; 12 Dorothy Vaughan, 13 Margaret Hamilton and 14 Claude Shannon only dance there.

async function addWinterEvent(page) {
  // Marks the current history entry, to check the event picker goes back to it.
  await page.evaluate(() => history.replaceState({ ...history.state, marker: true }, ''));
  await page.getByRole('button', { name: 'Events', exact: true }).first().click();
  await expect(page.locator('#events-list .events-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add another event' }).click();
  await expect(page.locator('#setup-title')).toHaveText('Track another event.');
  // The event already tracked can't be picked again.
  await expect(page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ })).toBeDisabled();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Winter Swing 2026/ }).click();
  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 + Mock Winter Swing 2026');
  // The event picker leaves no step behind for the back button.
  await expect.poll(() => page.evaluate(() => history.state?.marker)).toBe(true);
}

test('tracks people at two events in one watch list', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '2');
  await expect(card(page, 'Grace Hopper')).toBeVisible();
  // With one event there is nothing to tell apart.
  await expect(card(page, 'Grace Hopper').locator('.participant-event')).toHaveCount(0);

  await addWinterEvent(page);
  await expect(page.locator('#status-line')).toContainText('Now tracking Mock Winter Swing 2026 as well.');
  await expect(card(page, 'Grace Hopper').locator('.participant-event')).toHaveText('Mock Swing Open 2026');

  // A bib only one event has is added for that event, without asking.
  await addByBib(page, '13');
  const margaret = card(page, 'Margaret Hamilton');
  await expect(margaret.locator('.participant-event')).toHaveText('Mock Winter Swing 2026');
  await expect(margaret.locator('.competition-title')).toHaveText('Intermediate Jack&Jill');
  await expect(margaret.locator('.comp-progress')).toHaveText('prelimHeat 2');

  // Bib 1 is someone at each event: the user picks who they mean.
  await addByBib(page, '1');
  const choices = page.locator('#choose-event-list .suggestion');
  await expect(page.locator('#choose-event-dialog')).toBeVisible();
  await expect(page.locator('#choose-event-copy')).toContainText('Bib 1 is taken at both events.');
  await expect(choices).toHaveCount(2);
  await expect(choices.nth(0)).toContainText('Ada Lovelace');
  await expect(choices.nth(0)).toContainText('Mock Swing Open 2026');
  await expect(choices.nth(1)).toContainText('Katherine Johnson');
  await choices.filter({ hasText: 'Katherine Johnson' }).click();
  await expect(card(page, 'Katherine Johnson').locator('.participant-event')).toHaveText('Mock Winter Swing 2026');
  await expect(card(page, 'Ada Lovelace')).toHaveCount(0);

  // Asked again, the one already watched can't be added twice; the other one still can.
  await addByBib(page, '1');
  await expect(choices.filter({ hasText: 'Katherine Johnson' })).toBeDisabled();
  await expect(choices.filter({ hasText: 'Katherine Johnson' })).toContainText('On list');
  await choices.filter({ hasText: 'Ada Lovelace' }).click();
  await expect(card(page, 'Ada Lovelace').locator('.participant-event')).toHaveText('Mock Swing Open 2026');
  await expect(page.locator('#results .participant')).toHaveCount(4);

  // A bib no event has is caught before it reaches the list.
  await addByBib(page, '77');
  await expect(page.locator('#add-form-note')).toHaveText("Bib 77 isn't registered at either event.");
  await expect(page.locator('#add-dialog')).toBeVisible();
  await page.locator('#person-query').fill('7');
  await expect(page.locator('#add-form-note')).toBeHidden();
  await page.locator('#close-add-dialog').click();

  // One refresh updates both events, and everything survives a reload.
  await refresh(page);
  await page.reload();
  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 + Mock Winter Swing 2026');
  await expect(page.locator('#results .participant')).toHaveCount(4);
  await expect(card(page, 'Katherine Johnson').locator('.bib')).toHaveText('Bib 1');
  await expect(card(page, 'Ada Lovelace').locator('.bib')).toHaveText('Bib 1');
});

test('shows the rounds of each event and marks only that event\'s people', async ({ page, setMock }) => {
  await openEvent(page);
  await addWinterEvent(page);
  await addByBib(page, '13');
  await expect(card(page, 'Margaret Hamilton')).toBeVisible();

  // From a card, the round opens on the heat list of its own event.
  await card(page, 'Margaret Hamilton').locator('.round-row', { hasText: 'prelim' }).click();
  await expect(page.locator('#rounds-title')).toHaveText('Intermediate Jack&Jill');
  await expect(page.locator('#rounds-event-label')).toHaveText('Mock Winter Swing 2026 · #512');
  await expect(page.locator('#rounds-content .lineup-person.is-watched')).toHaveText(/Margaret Hamilton/);
  await expect(page.locator('#rounds-event-tabs')).toBeHidden();

  await page.locator('#rounds-back-button').click();
  await expect(page.locator('#dashboard-view')).toBeVisible();

  await page.getByRole('tab', { name: 'All rounds' }).click();
  const tabs = page.locator('#rounds-event-tabs .event-tab');
  await expect(tabs).toHaveText(['Mock Swing Open 2026', 'Mock Winter Swing 2026']);
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#rounds-content')).toContainText('Novice Jack&Jill');
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#rounds-content .group-title')).toHaveText(['Intermediate Jack&Jill']);
  await expect(page.locator('#rounds-content .round-watch')).toHaveText('1 of yours');

  // Bib 1 at the winter event is Katherine, not Ada: watching Ada marks no one there.
  await page.getByRole('tab', { name: 'Watch list' }).click();
  await addByBib(page, '1');
  await page.locator('#choose-event-list .suggestion', { hasText: 'Ada Lovelace' }).click();
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await card(page, 'Margaret Hamilton').locator('.round-row', { hasText: 'prelim' }).click();
  await page.locator('#rounds-content [data-heat-tab="1"]').click();
  await expect(page.locator('#rounds-content .lineup-person', { hasText: 'Katherine Johnson' })).not.toHaveClass(/is-watched/);

  // Results of one event show up beside the other event's.
  await setMock({ winterResultsReleased: true });
  await page.locator('#rounds-back-button').click();
  await refresh(page);
  await expect(card(page, 'Margaret Hamilton').locator('.round-row', { hasText: 'prelim' }).locator('.round-result')).toHaveText('CB · Σ2');
});

test('searches the competitor lists of every event by name', async ({ page }) => {
  await openEvent(page);
  await addWinterEvent(page);
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#roster-copy')).toContainText('15 competitors at 2 events');

  await page.locator('#name-query').fill('ma');
  const suggestions = page.locator('#name-suggestions .suggestion');
  await expect(suggestions.filter({ hasText: 'Margaret Hamilton' })).toContainText('Mock Winter Swing 2026');
  await expect(suggestions.filter({ hasText: 'Hedy Lamarr' }).first()).toContainText('Mock Swing Open 2026');
  await suggestions.filter({ hasText: 'Margaret Hamilton' }).click();
  await expect(card(page, 'Margaret Hamilton').locator('.participant-event')).toHaveText('Mock Winter Swing 2026');
});

test('says which events have no one registered yet', async ({ page, setMock, source }) => {
  await setMock({ winterNobodyRegistered: true });
  await openEvent(page);
  await addWinterEvent(page);
  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  const copy = page.locator('#roster-copy');
  // The count names the one event where anyone was found, not "at 2 events".
  await expect(copy).toContainText(/\d+ competitors at Mock Swing Open 2026 · loaded \S+\./);
  // The API's search finds no one there; the website, which has no search, knows no one
  // before the start lists are out and says so instead.
  await expect(copy).toContainText(source === 'api'
    ? 'No one is registered yet at Mock Winter Swing 2026.'
    : 'No start lists are public yet at Mock Winter Swing 2026, so no one is listed until they are.');
  if (source !== 'api') await expect(copy).not.toContainText('No one is registered yet');
});

test('finds everyone past the search\'s limit only with Find everyone on', async ({ page, setMock, source }) => {
  test.skip(source === 'html', 'The website has no search; Find everyone is an API setting.');
  // The search gives 4 people at most here; the winter event has 5, and no public start lists.
  await page.addInitScript(() => { window.COMPTRACKER_SEARCH_LIMIT = 4; });
  await setMock({ winterListsPrivate: true });
  const searches = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/participant.search.json')) searches.push(url.searchParams.get('q'));
  });
  await page.goto('/');
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Winter Swing 2026/ }).click();
  const loadList = async (name) => {
    searches.length = 0;
    await page.locator('#add-person-button').click();
    await page.getByRole('tab', { name: 'By name' }).click();
    await page.getByRole('button', { name }).click();
    await expect(page.locator('#roster-button-label')).toHaveText('Reload');
  };

  // Off by default: one search, its first 4 people, and a pointer to the setting.
  await loadList('Load competitor list');
  await expect(page.locator('#roster-copy')).toContainText('4 competitors · loaded');
  await expect(page.locator('#roster-copy')).toContainText('so only the first 4 registered people are included. Turn on Find everyone in Settings to load the rest.');
  expect(searches).toEqual(['%']);
  await page.locator('#close-add-dialog').click();

  // The setting is shown with the API only, off, and with what it costs.
  await page.getByRole('tab', { name: 'Settings' }).click();
  const toggle = page.getByRole('switch', { name: 'Find everyone' });
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('#full-roster-note')).toContainText('26 more requests per event with over 100 people');
  await page.locator('.settings-switch').click();
  await expect(toggle).toBeChecked();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('comptracker-prefs')).fullRoster)).toBe(true);

  // On: a search per letter as well, which finds Alan Turing, bib 15.
  await page.getByRole('tab', { name: 'Watch list' }).click();
  await loadList('Reload');
  await expect(page.locator('#roster-copy')).toContainText('5 competitors · loaded');
  await expect(page.locator('#roster-copy')).not.toContainText('No start lists');
  // (The first search is still remembered from a moment ago; see API_MEMO_MS.)
  expect(searches.filter((query) => query !== '%').sort()).toEqual([...'abcdefghijklmnopqrstuvwxyz']);
  await page.locator('#name-query').fill('turing');
  await expect(page.locator('#name-suggestions .suggestion')).toContainText(['Alan Turing']);

  // Settings shows no such switch for the website.
  await page.locator('#close-add-dialog').click();
  await page.getByRole('tab', { name: 'Settings' }).click();
  await sourceChoice(page, 'Website').click();
  await expect(toggle).toBeHidden();
});

test('removes an event with the people watched there', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '2');
  await expect(card(page, 'Grace Hopper')).toBeVisible();
  await addWinterEvent(page);
  await addByBib(page, '13');
  await expect(card(page, 'Margaret Hamilton')).toBeVisible();

  await page.getByRole('button', { name: 'Events', exact: true }).first().click();
  const rows = page.locator('#events-list .events-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText('#512 · 1 person');
  await rows.nth(1).getByRole('button', { name: 'Remove Mock Winter Swing 2026' }).click();
  await expect(page.locator('#confirm-title')).toHaveText('Remove Mock Winter Swing 2026?');
  await expect(page.locator('#confirm-copy')).toHaveText('This removes the event and the person you watch there.');
  await page.locator('#confirm-dialog').getByRole('button', { name: 'Remove event' }).click();
  await expect(rows).toHaveCount(1);
  // The last event can only be reset, not removed.
  await expect(rows.getByRole('button')).toHaveCount(0);
  await page.locator('#close-events-dialog').click();

  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 · #393');
  await expect(page.locator('#results .participant')).toHaveCount(1);
  await expect(card(page, 'Grace Hopper').locator('.participant-event')).toHaveCount(0);
});

test('keeps a watch list saved before several events could be tracked', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('comptracker-state')) return;
    localStorage.setItem('comptracker-state', JSON.stringify({
      version: 1, eventId: '0393', eventTitle: 'Mock Swing Open 2026', watchList: ['1', 'name:Hedy Lamarr'],
      results: [{ query: '1', name: 'Ada Lovelace', competitions: [] }], collapsed: ['1'], customOrder: ['name:Hedy Lamarr', '1'],
      fetchedAt: null, changedCount: 0,
    }));
  });
  await page.goto('/');
  await expect(page.locator('#event-label')).toHaveText('Mock Swing Open 2026 · #393');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await refresh(page);
  await expect(card(page, 'Ada Lovelace').locator('.competition-title')).toHaveText('Novice Jack&Jill');
  await expect(card(page, 'Hedy Lamarr').locator('.bib')).toHaveText('No bib');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('comptracker-state')));
  expect(saved.version).toBe(2);
  expect(saved.watchList).toEqual(['393/1', '393/name:Hedy Lamarr']);
  expect(saved.customOrder).toEqual(['393/name:Hedy Lamarr', '393/1']);
});

test('asks before adding a bib that one event could not be checked for', async ({ page, setMock, source }) => {
  await openEvent(page);
  await addWinterEvent(page);
  await setMock({ winterInfoBroken: true });
  await addByBib(page, '2');
  // The API names its error; the website's error page only has its HTTP status.
  const error = { api: 'Internal error', html: 'scoring.dance returned error code 500.' }[source];
  await expect(page.locator('#choose-event-copy')).toHaveText(`Bib 2 is Grace Hopper at Mock Swing Open 2026. Could not check Mock Winter Swing 2026: ${error} Add them anyway?`);
  await expect(page.locator('#results .participant')).toHaveCount(0);
  await page.locator('#choose-event-list .suggestion', { hasText: 'Grace Hopper' }).click();
  await expect(card(page, 'Grace Hopper').locator('.participant-event')).toHaveText('Mock Swing Open 2026');
});

test('offers a favourite at each event they compete at', async ({ page }) => {
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await page.locator('#swingpoints-email').fill('dancer@example.com');
  await page.locator('#swingpoints-password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Synced 3 favourites from SwingPoints.');
  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await addWinterEvent(page);

  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await expect(page.locator('#favourites-banner-copy')).toHaveText('2 favourites here aren\'t on your watch list yet.');
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-copy')).toContainText('2 of your 3 favourites compete at Mock Swing Open 2026 and Mock Winter Swing 2026.');
  // Alan competes at both events: one row for each, both picked, neither "ambiguous".
  const alan = page.locator('#bulk-list .bulk-item', { hasText: 'Alan Turing' });
  await expect(alan).toHaveCount(2);
  await expect(alan.locator('input')).toHaveCount(2);
  await expect(alan.nth(0).locator('input')).toBeChecked();
  await expect(alan.nth(1).locator('input')).toBeChecked();
  await expect(page.locator('#bulk-list')).not.toContainText('Several competitors match');
  await expect(page.locator('#bulk-list')).toContainText('1 not at these events');
  await page.getByRole('button', { name: 'Add 3 people' }).click();
  await expect(card(page, 'Alan Turing')).toHaveCount(2);
  await expect(card(page, 'Alan Turing').locator('.participant-event')).toHaveText(['Mock Swing Open 2026', 'Mock Winter Swing 2026']);
});

test('lists favourites not on the watch list yet before the ones already on it', async ({ page }) => {
  await page.goto('/#favourites');
  await page.getByRole('button', { name: /^SwingPoints/ }).click();
  await page.locator('#swingpoints-email').fill('dancer@example.com');
  await page.locator('#swingpoints-password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in and sync' }).click();
  await expect(page.locator('#favourites-status')).toHaveText('Synced 3 favourites from SwingPoints.');
  await page.getByRole('tab', { name: 'Home' }).click();
  await page.locator('#live-events-list').getByRole('button', { name: /Mock Swing Open 2026/ }).click();
  await addByBib(page, '3');
  await expect(card(page, 'Alan Turing')).toBeVisible();

  await page.locator('#add-person-button').click();
  await page.getByRole('tab', { name: 'By name' }).click();
  await page.getByRole('button', { name: 'Load competitor list' }).click();
  await page.locator('#favourites-banner-button').click();
  await expect(page.locator('#bulk-list .bulk-name')).toHaveText([/Émilie du Châtelet/, /Alan Turing/]);
  await expect(page.locator('#bulk-list .bulk-item').last()).toContainText('On list');
});

test('resets everything from the events dialog', async ({ page }) => {
  await openEvent(page);
  await addWinterEvent(page);
  await page.getByRole('button', { name: 'Events', exact: true }).first().click();
  await page.getByRole('button', { name: 'Reset everything' }).click();
  await expect(page.locator('#confirm-copy')).toHaveText('This removes the saved events, watch list, and cached results from this device.');
  await page.locator('#confirm-dialog').getByRole('button', { name: 'Reset everything' }).click();
  await expect(page.locator('#setup-title')).toHaveText('Keep an eye on your friends.');
  await expect(page.locator('#setup-back-button')).toBeHidden();
  await expect(page.locator('#live-events-list .live-event:disabled')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('comptracker-state'))).toBeNull();
});

test('opens a round once when its event\'s round list can\'t be loaded', async ({ page, setMock }) => {
  await openEvent(page);
  await setMock({ winterRoundsBroken: true });
  await addWinterEvent(page);
  await addByBib(page, '13');
  const prelim = card(page, 'Margaret Hamilton').locator('.round-row').first();
  await expect(prelim).toBeVisible();

  let roundLists = 0;
  // The website's round list is the wall (the plain one, not a competitor card).
  page.on('request', (request) => { if (/^(rounds\.list\.json\b|wall$)/.test(scoringDanceRequest(request) || '')) roundLists += 1; });
  await forgetRecentPages(page);
  await prelim.click();
  await expect(page.locator('#rounds-status')).toContainText('Could not load the rounds of Mock Winter Swing 2026.');
  await page.waitForTimeout(500);
  expect(roundLists).toBe(1);

  // Once the list loads again, ↻ opens the round.
  await setMock({ winterRoundsBroken: false });
  await page.locator('#rounds-refresh-button').click();
  await expect(page.locator('#rounds-content .lineup-person.is-watched')).toHaveText(/Margaret Hamilton/);
});

// ---- The paid API on RapidAPI ----
// window.COMPTRACKER_API_URL stands in for RapidAPI's address: the API source uses it when
// no address of its own is set, and expects a key there as it would on RapidAPI.

const API_KEY = 'mock-rapidapi-key';

test('sends the API key to RapidAPI and notes the plan\'s request limit', async ({ page, mockUrl, setMock }) => {
  await setMock({ rapidApiKey: API_KEY });
  await useDataSource(page, { kind: 'api', apiKey: API_KEY, apiUrl: '' }, `${mockUrl}/api/`);
  const request = page.waitForRequest((item) => item.url().includes('/api/events.list.json'));
  // The mock's gateway turns away any request without the key and the API's host.
  await openEvent(page);
  expect(await (await request).allHeaders()).toMatchObject({ 'x-rapidapi-key': API_KEY, 'x-rapidapi-host': 'scoring-dance.p.rapidapi.com' });
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace').locator('.competition-title')).toHaveText('Novice Jack&Jill');
  const rateLimit = await page.evaluate(() => dataSource().rateLimit);
  expect(rateLimit.limit).toBe(500);
  expect(rateLimit.remaining).toBeLessThan(500);
});

test('asks for an API key before calling RapidAPI without one', async ({ page, mockUrl }) => {
  await useDataSource(page, { kind: 'api', apiKey: '', apiUrl: '' }, `${mockUrl}/api/`);
  const requests = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) requests.push(request.url()); });
  await page.goto('/');
  await expect(page.locator('#live-events-list')).toHaveText('Could not load current events from scoring.dance. Add your API key in Settings.');
  await page.locator('#event-id').fill('393');
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#setup-status')).toHaveText('Could not find that event. Add your API key in Settings.');
  expect(requests).toEqual([]);
});

test('says so when RapidAPI does not accept the API key', async ({ page, mockUrl, setMock }) => {
  await setMock({ rapidApiKey: API_KEY });
  await useDataSource(page, { kind: 'api', apiKey: 'someone-elses-key', apiUrl: '' }, `${mockUrl}/api/`);
  await page.goto('/');
  // The gateway's own 403 ({ message }, no `err`) is about the key, not the event's results.
  await expect(page.locator('#live-events-list')).toHaveText('Could not load current events from scoring.dance. scoring.dance API key not accepted. Check it in Settings.');
  await page.locator('#event-id').fill('393');
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#setup-status')).toHaveText('Could not find that event. scoring.dance API key not accepted. Check it in Settings.');
});

test('says so when the API plan\'s request limit is used up', async ({ page, setMock, source }) => {
  test.skip(source === 'html', 'The website has no request limit; only the API plans on RapidAPI do.');
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace').locator('.competition-title')).toHaveText('Novice Jack&Jill');

  await setMock({ quotaUsedUp: true });
  await refresh(page);
  await expect(page.locator('#status-banner')).toHaveText('1 person could not be refreshed. Your scoring.dance API plan\'s request limit is used up. Cached data is shown where available.');
  // What was loaded before stays.
  await expect(card(page, 'Ada Lovelace').locator('.competition-title')).toHaveText('Novice Jack&Jill');
});

test('reads scoring.dance errors sent with an HTTP status, as RapidAPI documents them', async ({ page, setMock }) => {
  // 403 for results the event withholds, 410 for the private Routines heat list, 404 for a bib
  // no one has: each means what it does with HTTP 200, and none is a key problem.
  await setMock({ errorsWithStatus: true, resultsReleased: true, resultsWithheld: true });
  await openEvent(page);
  await addByBib(page, '2');
  const graceStrictly = competition(card(page, 'Grace Hopper'), 'Strictly Novice');
  await expect(graceStrictly.locator('.comp-progress')).toHaveText('finalHeat 1');
  await expect(page.locator('#status-banner')).toBeHidden();
  await expect(page.locator('#show-results-button')).toBeHidden();

  await addByBib(page, '77');
  await expect(card(page, '77')).toContainText('Bib number 77 does not exist in event 393.');
});

// ---- Settings: choosing where scoring.dance's data comes from ----
// Settings opens from Home, so most of these tests don't open an event. The website source reads
// the mock's pages (the page fixture points it there).

function useWebsite(page, mockUrl) {
  return useDataSource(page, { kind: 'html' }, `${mockUrl}/api/`);
}

// The fixture saves its data source settings on every page load; this puts back the ones the app
// saved before a reload, so a test can see them survive it.
function keepSavedSettings(page) {
  return page.addInitScript(() => {
    const saved = sessionStorage.getItem('test-saved-prefs');
    if (saved) localStorage.setItem('comptracker-prefs', saved);
    window.addEventListener('pagehide', () => sessionStorage.setItem('test-saved-prefs', localStorage.getItem('comptracker-prefs')));
  });
}

function savedDataSource(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('comptracker-prefs')).dataSource);
}

// By title: the API's description mentions the website too.
function sourceChoice(page, name) {
  return page.locator('.settings-choice', { has: page.locator('.settings-row-title', { hasText: new RegExp(`^${name}$`) }) });
}

test('shows Settings among the Home tabs and during an event', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#view-tabs [data-view-tab]:visible')).toHaveText(['Home', 'Favourites', 'Settings']);
  await page.getByRole('tab', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/#settings$/);
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true');

  await openEvent(page);
  await expect(page.locator('#view-tabs [data-view-tab]:visible')).toHaveText(['Watch list', 'All rounds', 'Settings']);
  await page.getByRole('tab', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/#settings$/);
  await expect(page.locator('#settings-view')).toBeVisible();
  await expect(page.locator('#dashboard-view')).toBeHidden();
  await page.getByRole('tab', { name: 'Watch list' }).click();
  await expect(page.locator('#dashboard-view')).toBeVisible();
  await expect(page.locator('#settings-view')).toBeHidden();
});

test.describe('data usage', () => {
  test.use({ timezoneId: 'Europe/Vienna' });

  test('shows the data used today in Settings, from zero again after midnight', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-01-01T23:50:00+01:00') });
    await page.addInitScript(() => {
      if (!localStorage.getItem('comptracker-data-usage')) localStorage.setItem('comptracker-data-usage', JSON.stringify({ day: '2027-01-01', bytes: 5e6 }));
    });
    await page.goto('/#settings');
    const value = page.locator('#data-usage-value');
    await expect(page.locator('#settings-view .settings-value', { has: value })).toContainText('Today');
    await expect(value).toHaveText(/^5(\.\d)? MB$/);

    // Loading Home's events is counted.
    await page.getByRole('tab', { name: 'Home' }).click();
    await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);
    await expect.poll(() => page.evaluate(() => dataUsedToday())).toBeGreaterThan(5e6);
    await page.getByRole('tab', { name: 'Settings' }).click();
    await expect(value).toHaveText(/^5(\.\d)? MB$/);

    await page.clock.fastForward('20:00');
    await expect(value).toHaveText(/^\d+ KB$/);
  });
});

test('switches to the API with a key, which RapidAPI gets from then on', async ({ page, mockUrl, setMock }) => {
  await setMock({ rapidApiKey: API_KEY });
  await useWebsite(page, mockUrl);
  await keepSavedSettings(page);
  await page.goto('/#settings');
  await expect(page.getByRole('radio', { name: /^Website/ })).toBeChecked();
  await expect(page.locator('#api-key')).toBeHidden();

  await sourceChoice(page, 'scoring.dance API').click();
  await expect(page.getByRole('radio', { name: /^scoring\.dance API/ })).toBeChecked();
  await expect(page.locator('#api-key')).toHaveAttribute('type', 'password');
  await page.locator('#api-key').fill(` ${API_KEY} `);
  await page.locator('#api-key').press('Enter');
  expect(await savedDataSource(page)).toMatchObject({ kind: 'api', apiKey: API_KEY, apiUrl: '' });
  await page.getByRole('button', { name: 'Show key' }).click();
  await expect(page.locator('#api-key')).toHaveAttribute('type', 'text');

  // Back on Home, "Happening now" comes from the API, with the key.
  const request = page.waitForRequest((item) => item.url().includes('/api/events.list.json'));
  await page.getByRole('tab', { name: 'Home' }).click();
  expect(await (await request).allHeaders()).toMatchObject({ 'x-rapidapi-key': API_KEY });
  await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);
  await page.getByRole('tab', { name: 'Settings' }).click();
  await expect(page.locator('#rate-limit-row')).toHaveText(/Requests left\s*499 of 500/);

  await page.reload();
  await expect(page.getByRole('radio', { name: /^scoring\.dance API/ })).toBeChecked();
  await expect(page.locator('#api-key')).toHaveValue(API_KEY);
});

test('reads the API from a custom address once it is a web address', async ({ page, mockUrl }) => {
  await useWebsite(page, mockUrl);
  await keepSavedSettings(page);
  await page.goto('/#settings');
  await sourceChoice(page, 'scoring.dance API').click();
  await page.getByText('Advanced').click();
  await expect(page.locator('#proxy-address')).toBeHidden();

  await page.locator('#api-url').fill('mock.example/api');
  await page.locator('#api-url').blur();
  await expect(page.locator('#api-url-note')).toHaveText('Enter an address that starts with https:// or http://.');
  expect(await savedDataSource(page)).toMatchObject({ kind: 'api', apiUrl: '' });

  const address = new URL(`${mockUrl}/api/`, page.url()).href;
  await page.locator('#api-url').fill(address);
  await page.locator('#api-url').blur();
  await expect(page.locator('#api-url-note')).toHaveText('Leave blank to use RapidAPI. Any server that offers the same API works.');
  expect(await savedDataSource(page)).toMatchObject({ kind: 'api', apiUrl: address });
  await page.getByRole('button', { name: 'Test connection' }).click();
  await expect(page.locator('#test-connection-result')).toHaveText('Connected — 3 events');

  await page.reload();
  await page.getByText('Advanced').click();
  await expect(page.locator('#api-url')).toHaveValue(address);
  await page.getByRole('tab', { name: 'Home' }).click();
  await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);
});

test('saves a proxy for the website', async ({ page, mockUrl }) => {
  await useWebsite(page, mockUrl);
  await page.goto('/#settings');
  await expect(page.locator('#proxy-address')).toBeHidden();
  await page.getByText('Advanced').click();
  await expect(page.locator('#api-url')).toBeHidden();

  await page.locator('#proxy-address').fill('ftp://proxy.example/');
  await page.locator('#proxy-address').press('Enter');
  await expect(page.locator('#proxy-note')).toHaveText('Enter an address that starts with https:// or http://.');
  await expect(page.locator('#proxy-address')).toHaveAttribute('aria-invalid', '');

  await page.locator('#proxy-address').fill('https://api.allorigins.win/raw?url=');
  await page.locator('#proxy-address').press('Enter');
  await expect(page.locator('#proxy-address')).not.toHaveAttribute('aria-invalid');
  expect(await savedDataSource(page)).toMatchObject({ kind: 'html', proxy: 'https://api.allorigins.win/raw?url=' });
  expect(await page.evaluate(() => dataSource().proxy)).toBe('https://api.allorigins.win/raw?url=');
});

test('tests the connection with the settings as they are', async ({ page, mockUrl, setMock }) => {
  await setMock({ rapidApiKey: API_KEY });
  await useDataSource(page, { kind: 'api', apiKey: '', apiUrl: '' }, `${mockUrl}/api/`);
  await page.goto('/#settings');
  const result = page.locator('#test-connection-result');
  const testButton = page.getByRole('button', { name: 'Test connection' });
  await testButton.click();
  await expect(result).toHaveText('Enter your API key first.');

  await page.locator('#api-key').fill('someone-elses-key');
  await testButton.click();
  await expect(result).toHaveText('Could not connect. scoring.dance API key not accepted.');
  await expect(result).toHaveAttribute('data-kind', 'error');

  // The key is saved as the button is tapped, without leaving the field first.
  await page.locator('#api-key').fill(API_KEY);
  await testButton.click();
  await expect(result).toHaveText('Connected — 3 events');
  await expect(result).toHaveAttribute('data-kind', 'ok');
  await expect(page.locator('#rate-limit-value')).toHaveText('499 of 500');
  // A change makes the result out of date.
  await sourceChoice(page, 'Website').click();
  await expect(result).toBeHidden();
});

test.describe('the toast about API keys', () => {
  test.use({ apiKeyToast: true });

  test('shows once on Home and opens Settings', async ({ page, mockUrl }) => {
    await useWebsite(page, mockUrl);
    await page.goto('/');
    const toast = page.locator('.toast');
    await expect(toast).toContainText("Reading scoring.dance's website. Have an API key?");
    await toast.getByRole('button', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/#settings$/);
    await expect(page.locator('#settings-view')).toBeVisible();
    await expect(toast).toHaveCount(0);

    await page.getByRole('tab', { name: 'Home' }).click();
    await page.reload();
    await expect(page.locator('#live-events-list')).not.toBeEmpty();
    await expect(toast).toHaveCount(0);
  });

  test('can be dismissed, and is gone for good', async ({ page, mockUrl }) => {
    await useWebsite(page, mockUrl);
    await page.goto('/');
    await page.locator('.toast').getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.locator('.toast')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('#live-events-list')).not.toBeEmpty();
    await expect(page.locator('.toast')).toHaveCount(0);
  });

  test('is not shown to someone who reads the API already', async ({ page, mockUrl }) => {
    await useDataSource(page, { kind: 'api', apiUrl: `${mockUrl}/api/` });
    await page.goto('/');
    await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);
    await expect(page.locator('.toast')).toHaveCount(0);
  });
});
