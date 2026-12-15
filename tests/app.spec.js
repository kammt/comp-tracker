// End-to-end tests: the real app in Chromium, talking to tests/mock-server.mjs.
import { test as base, expect } from '@playwright/test';

// Each test talks to its own copy of the mock data (see mock-server.mjs).
const test = base.extend({
  mockUrl: async ({}, use, testInfo) => {
    await use(`/mock/${testInfo.testId}-${testInfo.retry}`);
  },
  page: async ({ page, mockUrl }, use) => {
    await page.addInitScript((base) => {
      window.COMPTRACKER_API_URL = `${base}/api/`;
      window.COMPTRACKER_SWINGPOINTS_URL = `${base}/graphql`;
    }, mockUrl);
    await use(page);
  },
  // Changes what this test's mock APIs return from now on (see INITIAL_STATE in mock-server.mjs).
  setMock: async ({ request, mockUrl }, use) => {
    await use(async (changes) => {
      expect((await request.post(`${mockUrl}/state`, { data: changes })).ok()).toBe(true);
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

test('looks up an event by its ID', async ({ page }) => {
  await page.goto('/');
  // Only the events running right now are offered under "Happening now".
  await expect(page.locator('#live-events-list .live-event')).toHaveCount(2);

  await page.locator('#event-id').fill('999');
  await page.getByRole('button', { name: 'Find event' }).click();
  await expect(page.locator('#setup-status')).toHaveText('Could not find that event. No event found for that ID.');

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
  // The app clears the marks 10 seconds after a refresh, so check them right away.
  await expect(page.locator('#status-line')).toContainText('1 person changed');
  await expect(card(page, 'Ada Lovelace')).toHaveClass(/is-changed/);
  await expect(card(page, 'Ada Lovelace').locator('.change-label')).toHaveText('Changed');
  await expect(card(page, 'Ada Lovelace').locator('.comp-progress')).toHaveText('prelimHeat 3');
  await expect(card(page, 'Grace Hopper')).not.toHaveClass(/is-changed/);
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

  // Only Charles and Lise make the final.
  await setMock({ resultsReleased: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out']);

  // The final's results have Charles only with Lise, who won it.
  await setMock({ strictlyFinalScored: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out']);
  await expect(hedy.locator('.comp-progress')).not.toContainText('1st');
  await page.locator('#show-results-button').click();
  const results = page.locator('#results-list .participant').filter({ hasText: 'Hedy Lamarr' });
  await expect(competition(results, 'Strictly Novice').locator('.placement')).toHaveCount(0);
});

test('keeps what it knew of a follower whose leader dances twice when a list can\'t be read', async ({ page, setMock }) => {
  await setMock({ charlesTwiceInPrelim: true, resultsReleased: true });
  await openEvent(page);
  await addByName(page, 'hedy');
  const card_ = card(page, 'Hedy Lamarr');
  const hedy = competition(card_, 'Strictly Novice');
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out']);
  // Lise, Charles's other partner, is watched too; their rounds are read once for both.
  await addByName(page, 'lise');
  await expect(competition(card(page, 'Lise Meitner'), 'Strictly Novice').locator('.round-row-detail')).toHaveText(['Heat 1', 'Heat 1']);
  await refresh(page);

  const requests = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) requests.push(new URL(request.url()).pathname.split('/').pop() + new URL(request.url()).search); });
  await setMock({ strictlyFinalBroken: true });
  await refresh(page);
  await expect(hedy.locator('.round-row-detail')).toHaveText(['Heat 2', 'Out']);
  await expect(card_).not.toHaveClass(/is-changed/);
  await expect(page.locator('#status-banner')).toContainText('could not be checked');
  expect(requests.filter((request) => request === 'round.marshlist.json?round=202')).toHaveLength(1);
  expect(requests.filter((request) => request === 'round.result.json?round=201')).toHaveLength(1);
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

test('stays gentle on scoring.dance when refreshing', async ({ page }) => {
  await openEvent(page);
  await addByBib(page, '1');
  await expect(card(page, 'Ada Lovelace')).toBeVisible();
  await refresh(page);
  const requests = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) requests.push(new URL(request.url()).pathname.split('/').pop()); });
  await refresh(page);
  // The Jack&Jill prelim is known to be a Jack&Jill, so it isn't read again. The Strictly's
  // heat list is (its couples may still change), as is the Routines list, still private.
  expect(requests.sort()).toEqual(['participant.info.json', 'round.marshlist.json', 'round.marshlist.json', 'rounds.list.json']);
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

test('asks before adding a bib that one event could not be checked for', async ({ page, setMock }) => {
  await openEvent(page);
  await addWinterEvent(page);
  await setMock({ winterInfoBroken: true });
  await addByBib(page, '2');
  await expect(page.locator('#choose-event-copy')).toHaveText('Bib 2 is Grace Hopper at Mock Swing Open 2026. Could not check Mock Winter Swing 2026: Internal error Add them anyway?');
  await expect(page.locator('#results .participant')).toHaveCount(0);
  await page.locator('#choose-event-list .suggestion', { hasText: 'Grace Hopper' }).click();
  await expect(card(page, 'Grace Hopper').locator('.participant-event')).toHaveText('Mock Swing Open 2026');
});

test('offers a favourite at each event they compete at', async ({ page }) => {
  await page.goto('/#favourites');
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
  page.on('request', (request) => { if (request.url().includes('rounds.list')) roundLists += 1; });
  await prelim.click();
  await expect(page.locator('#rounds-status')).toContainText('Could not load the rounds of Mock Winter Swing 2026.');
  await page.waitForTimeout(500);
  expect(roundLists).toBe(1);

  // Once the list loads again, ↻ opens the round.
  await setMock({ winterRoundsBroken: false });
  await page.locator('#rounds-refresh-button').click();
  await expect(page.locator('#rounds-content .lineup-person.is-watched')).toHaveText(/Margaret Hamilton/);
});
