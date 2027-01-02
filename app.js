// All app state lives in one localStorage record so a reload never loses the events.
const STORAGE_KEY = 'comptracker-state';

const elements = {
  setup: document.querySelector('#setup-view'),
  dashboard: document.querySelector('#dashboard-view'),
  setupForm: document.querySelector('#setup-form'),
  findEventButton: document.querySelector('#find-event-button'),
  findEventLabel: document.querySelector('#find-event-label'),
  eventId: document.querySelector('#event-id'),
  setupStatus: document.querySelector('#setup-status'),
  eventPreviewTitle: document.querySelector('#event-preview-title'),
  continueButton: document.querySelector('#continue-button'),
  eventIdHelp: document.querySelector('#event-id-help'),
  eventIdDialog: document.querySelector('#event-id-dialog'),
  eventPreviewDialog: document.querySelector('#event-preview-dialog'),
  eventPreviewCopy: document.querySelector('#event-preview-copy'),
  setupBack: document.querySelector('#setup-back-button'),
  setupEyebrow: document.querySelector('#setup-eyebrow'),
  setupTitle: document.querySelector('#setup-title'),
  setupLede: document.querySelector('#setup-lede'),
  liveEvents: document.querySelector('#live-events-list'),
  eventLabel: document.querySelector('#event-label'),
  results: document.querySelector('#results'),
  status: document.querySelector('#status-banner'),
  statusLine: document.querySelector('#status-line'),
  refresh: document.querySelector('#refresh-button'),
  addButton: document.querySelector('#add-person-button'),
  eventsButtons: document.querySelectorAll('.events-button'),
  roundsEventsButton: document.querySelector('#rounds-events-button'),
  eventsDialog: document.querySelector('#events-dialog'),
  closeEventsDialog: document.querySelector('#close-events-dialog'),
  eventsCopy: document.querySelector('#events-copy'),
  eventsList: document.querySelector('#events-list'),
  addEventButton: document.querySelector('#add-event-button'),
  resetAllButton: document.querySelector('#reset-all-button'),
  roundsEventTabs: document.querySelector('#rounds-event-tabs'),
  addFormNote: document.querySelector('#add-form-note'),
  addBibSubmit: document.querySelector('#add-bib-submit'),
  chooseEventDialog: document.querySelector('#choose-event-dialog'),
  closeChooseEventDialog: document.querySelector('#close-choose-event-dialog'),
  chooseEventEyebrow: document.querySelector('#choose-event-eyebrow'),
  chooseEventCopy: document.querySelector('#choose-event-copy'),
  chooseEventList: document.querySelector('#choose-event-list'),
  addDialog: document.querySelector('#add-dialog'),
  closeAddDialog: document.querySelector('#close-add-dialog'),
  addForm: document.querySelector('#add-form'),
  personQuery: document.querySelector('#person-query'),
  addTabs: [...document.querySelectorAll('#add-dialog [role="tab"]')],
  nameForm: document.querySelector('#name-form'),
  rosterCopy: document.querySelector('#roster-copy'),
  rosterButton: document.querySelector('#roster-button'),
  rosterButtonLabel: document.querySelector('#roster-button-label'),
  nameSearch: document.querySelector('#name-search'),
  nameQuery: document.querySelector('#name-query'),
  nameSuggestions: document.querySelector('#name-suggestions'),
  confirmDialog: document.querySelector('#confirm-dialog'),
  closeConfirmDialog: document.querySelector('#close-confirm-dialog'),
  confirmTitle: document.querySelector('#confirm-title'),
  confirmCopy: document.querySelector('#confirm-copy'),
  confirmAction: document.querySelector('#confirm-reset'),
  confirmForm: document.querySelector('#confirm-form'),
  resultsView: document.querySelector('#results-view'),
  resultsEventLabel: document.querySelector('#results-event-label'),
  resultsList: document.querySelector('#results-list'),
  backButton: document.querySelector('#back-button'),
  backLabel: document.querySelector('#back-label'),
  showResults: document.querySelector('#show-results-button'),
  roundsTabLabel: document.querySelector('#rounds-tab-label'),
  viewTabs: document.querySelector('#view-tabs'),
  viewTabButtons: [...document.querySelectorAll('[data-view-tab]')],
  roundsView: document.querySelector('#rounds-view'),
  roundsBack: document.querySelector('#rounds-back-button'),
  roundsBackLabel: document.querySelector('#rounds-back-label'),
  roundsEventLabel: document.querySelector('#rounds-event-label'),
  roundsEventSub: document.querySelector('#rounds-event-sub'),
  roundsTitle: document.querySelector('#rounds-title'),
  roundsSubtitle: document.querySelector('#rounds-subtitle'),
  roundsRefresh: document.querySelector('#rounds-refresh-button'),
  roundsStatus: document.querySelector('#rounds-status'),
  roundsNote: document.querySelector('#rounds-note'),
  roundsContent: document.querySelector('#rounds-content'),
  pullIndicator: document.querySelector('#pull-indicator'),
  refreshProgress: document.querySelector('#refresh-progress'),
  listToolbar: document.querySelector('#list-toolbar'),
  sortSelect: document.querySelector('#sort-select'),
  sortLabel: document.querySelector('#sort-label'),
  collapseAll: document.querySelector('#collapse-all-button'),
  reorderButton: document.querySelector('#reorder-button'),
  reorderDialog: document.querySelector('#reorder-dialog'),
  reorderList: document.querySelector('#reorder-list'),
  favouritesView: document.querySelector('#favourites-view'),
  favouritesBack: document.querySelector('#favourites-back-button'),
  favouritesSub: document.querySelector('#favourites-sub'),
  favouritesChoice: document.querySelector('#favourites-choice'),
  favouritesModeButtons: [...document.querySelectorAll('[data-favourites-mode]')],
  addFavourite: document.querySelector('#add-favourite-button'),
  favouriteDialog: document.querySelector('#favourite-dialog'),
  favouriteForm: document.querySelector('#favourite-form'),
  favouriteDialogTitle: document.querySelector('#favourite-dialog-title'),
  favouriteDialogCopy: document.querySelector('#favourite-dialog-copy'),
  favouriteQuery: document.querySelector('#favourite-query'),
  favouriteFormNote: document.querySelector('#favourite-form-note'),
  favouriteSubmit: document.querySelector('#favourite-submit'),
  favouriteSubmitLabel: document.querySelector('#favourite-submit-label'),
  favouriteClear: document.querySelector('#favourite-clear'),
  closeFavouriteDialog: document.querySelector('#close-favourite-dialog'),
  favouritesRefresh: document.querySelector('#favourites-refresh-button'),
  favouritesStatus: document.querySelector('#favourites-status'),
  favouritesNote: document.querySelector('#favourites-note'),
  favouritesList: document.querySelector('#favourites-list'),
  favouritesAccount: document.querySelector('#favourites-account'),
  swingPointsForm: document.querySelector('#swingpoints-form'),
  swingPointsEmail: document.querySelector('#swingpoints-email'),
  swingPointsPassword: document.querySelector('#swingpoints-password'),
  swingPointsSubmit: document.querySelector('#swingpoints-submit'),
  swingPointsSubmitLabel: document.querySelector('#swingpoints-submit-label'),
  swingPointsStorageNote: document.querySelector('#swingpoints-storage-note'),
  swingPointsSignOut: document.querySelector('#swingpoints-sign-out'),
  favouritesBanner: document.querySelector('#favourites-banner'),
  favouritesBannerCopy: document.querySelector('#favourites-banner-copy'),
  favouritesBannerButton: document.querySelector('#favourites-banner-button'),
  bulkDialog: document.querySelector('#bulk-dialog'),
  closeBulkDialog: document.querySelector('#close-bulk-dialog'),
  bulkForm: document.querySelector('#bulk-form'),
  bulkCopy: document.querySelector('#bulk-copy'),
  bulkList: document.querySelector('#bulk-list'),
  bulkReload: document.querySelector('#bulk-reload'),
  bulkReloadLabel: document.querySelector('#bulk-reload-label'),
  bulkSubmit: document.querySelector('#bulk-submit'),
  settingsView: document.querySelector('#settings-view'),
  settingsForm: document.querySelector('#settings-form'),
  sourceChoices: [...document.querySelectorAll('#settings-form input[name="dataSource"]')],
  apiSettings: document.querySelector('#api-settings'),
  fullRoster: document.querySelector('#full-roster'),
  apiKey: document.querySelector('#api-key'),
  apiKeyToggle: document.querySelector('#api-key-toggle'),
  rateLimitRow: document.querySelector('#rate-limit-row'),
  rateLimitValue: document.querySelector('#rate-limit-value'),
  dataUsageValue: document.querySelector('#data-usage-value'),
  testConnection: document.querySelector('#test-connection-button'),
  testConnectionLabel: document.querySelector('#test-connection-label'),
  testConnectionResult: document.querySelector('#test-connection-result'),
  settingsAdvanced: document.querySelector('#settings-advanced'),
  proxySettings: document.querySelector('#proxy-settings'),
  proxyAddress: document.querySelector('#proxy-address'),
  proxyNote: document.querySelector('#proxy-note'),
  apiUrlSettings: document.querySelector('#api-url-settings'),
  apiUrl: document.querySelector('#api-url'),
  apiUrlNote: document.querySelector('#api-url-note'),
  toastRegion: document.querySelector('#toast-region'),
};

let state = readState();
let pendingEvent = null;
let pendingRemoval = null;
// The confirm dialog is shared by Reset everything, Remove person, Remove event and Sign out of SwingPoints.
let pendingSignOut = false;
let pendingEventRemoval = null;
let changedIndicatorTimer = null;
let refreshInFlight = null;
let refreshQueued = false;

// Several events can be tracked at once, on one watch list. Each event keeps what belongs to it
// (its rounds, competitor list and caches) in `state.events`; everything about the watched people
// is shared. A bib only means something within its event, so each person is kept under a key
// that names both: "<event ID>/<bib>", or "<event ID>/name:<name>" for someone without a bib.
function readState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored?.version === 2 && Array.isArray(stored.events) && stored.events.length && Array.isArray(stored.watchList)) return stored;
    // Saved before more than one event could be tracked.
    if (stored?.eventId && Array.isArray(stored.watchList)) return migrateState(stored);
    return null;
  } catch (error) {
    return null;
  }
}

function migrateState(old) {
  // The old setup form kept leading zeros ("0393"); events are matched without them now.
  const eventId = String(old.eventId).replace(/^0+(?=\d)/, '');
  const key = (query) => watchKey(eventId, query);
  const { eventTitle, rounds, roundsFetchedAt, roundCache, coupleLists, roster, resultsAvailable } = old;
  return {
    version: 2,
    events: [{ eventId, eventTitle, rounds, roundsFetchedAt, roundCache, coupleLists, roster, resultsAvailable }],
    watchList: old.watchList.map(key),
    results: (old.results || []).map((result) => ({ ...result, query: key(result.query) })),
    collapsed: old.collapsed?.map(key),
    customOrder: old.customOrder?.map(key),
    fetchedAt: old.fetchedAt || null,
    changedCount: old.changedCount || 0,
  };
}

function watchKey(eventId, query) {
  return `${eventId}/${query}`;
}

// Event IDs are numbers, and a query on its own (a bib, or "name:…") never starts with one and a slash.
function keyEvent(key) {
  return (String(key).match(/^(\d+)\//) || [])[1] || '';
}

function keyQuery(key) {
  const match = String(key).match(/^\d+\/([^]*)$/);
  return match ? match[1] : String(key);
}

function eventOf(eventId) {
  return state?.events.find((event) => event.eventId === String(eventId)) || null;
}

function eventTitleOf(event) {
  return event?.eventTitle || `Event #${event?.eventId}`;
}

function hasManyEvents() {
  return (state?.events.length || 0) > 1;
}

// Each event has a colour, so its people can be told apart at a glance.
function eventColor(eventId) {
  const index = Math.max(0, (state?.events || []).findIndex((event) => event.eventId === String(eventId)));
  return `var(--event-${(index % 4) + 1})`;
}

// The event a person (or a list entry) belongs to, shown only when more than one is tracked.
function eventTag(eventId, className = 'event-tag') {
  if (!hasManyEvents()) return '';
  return `<span class="${className}"><i class="event-dot" style="--event-color: ${eventColor(eventId)}" aria-hidden="true"></i><span class="event-title">${escapeHtml(eventTitleOf(eventOf(eventId)))}</span></span>`;
}

function eventsNameText() {
  const titles = (state?.events || []).map(eventTitleOf);
  return titles.length > 2 ? `${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}` : titles.join(' and ');
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Display preferences outlive the events, so a reset keeps them.
const PREFS_KEY = 'comptracker-prefs';
const SORT_ORDERS = ['added', 'recent', 'name', 'changed', 'custom'];
let prefs = readPrefs();

function readPrefs() {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFS_KEY));
    return stored && typeof stored === 'object' ? stored : {};
  } catch (error) {
    return {};
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (error) {
    // The order still applies until the page is closed.
  }
}

function sortOrder() {
  return SORT_ORDERS.includes(prefs.sort) ? prefs.sort : 'added';
}

// Where scoring.dance's data comes from (see data-source.js) is a preference too, so a reset
// doesn't make the user enter their API key again. `prefs.dataSource` is
// { kind: 'html' | 'api', apiKey, apiUrl, proxy }: the public web pages (through `proxy`, if
// set) or the JSON API (at `apiUrl`, or RapidAPI's address when that is empty).
const DATA_SOURCE_KINDS = ['html', 'api'];
let currentDataSource = null;

function dataSourceSettings(stored = prefs.dataSource) {
  const settings = stored && typeof stored === 'object' ? stored : {};
  const text = (value) => (typeof value === 'string' ? value.trim() : '');
  return {
    kind: DATA_SOURCE_KINDS.includes(settings.kind) ? settings.kind : 'html',
    apiKey: text(settings.apiKey),
    apiUrl: text(settings.apiUrl),
    proxy: text(settings.proxy),
  };
}

function createDataSource(settings = dataSourceSettings()) {
  if (settings.kind === 'html') {
    return new HtmlSource({ proxy: settings.proxy });
  }
  return new ApiSource({ baseUrl: settings.apiUrl || undefined, key: settings.apiKey });
}

function dataSource() {
  currentDataSource ||= createDataSource();
  return currentDataSource;
}

// For Settings: saves the changed settings (any of `prefs.dataSource`'s fields) and reads from
// the new source from the next request on. What the old source got wrong, it got wrong for
// itself, so the errors kept for the round pages and the competitor list go with it; the data
// saved with the events is scoring.dance's either way and stays. Requests still under way finish
// with the old source. Returns the new source.
function setDataSourceSettings(next = {}) {
  prefs.dataSource = dataSourceSettings({ ...dataSourceSettings(), ...next });
  savePrefs();
  currentDataSource = createDataSource(prefs.dataSource);
  roundErrors.clear();
  roundsErrors.clear();
  rosterError = '';
  return currentDataSource;
}

// The API's key and plan problems are the user's to fix, whichever request ran into them, so
// they are worth naming wherever a failure is summed up.
function isAccountError(error) {
  return error?.kind === 'auth' || error?.kind === 'quota';
}

// The tab bar has two sets of pages: Home, Favourites and Settings before an event is picked,
// Watch list, All rounds and Settings during one. Settings is in both, so an API key that stops
// working (or runs out) can be fixed without leaving the event.
const EVENT_TABS = ['dashboard', 'rounds', 'settings'];
const HOME_TABS = ['setup', 'favourites', 'settings'];

// Short names for the sort button; the menu itself lists the full names.
const SORT_LABELS = { added: 'Added', recent: 'Newest', name: 'A–Z', changed: 'Changed', custom: 'Custom' };

// `tab` is the tab bar entry to highlight; the tab bar only shows on the top-level pages.
function showView(view, tab = null) {
  const tabs = state ? EVENT_TABS : HOME_TABS;
  elements.viewTabButtons.forEach((button) => { button.hidden = !tabs.includes(button.dataset.viewTab); });
  elements.setup.hidden = view !== 'setup';
  elements.dashboard.hidden = view !== 'dashboard';
  elements.resultsView.hidden = view !== 'results';
  elements.roundsView.hidden = view !== 'rounds';
  elements.favouritesView.hidden = view !== 'favourites';
  elements.settingsView.hidden = view !== 'settings';
  elements.viewTabs.hidden = !tab;
  // A toast speaks about the page it was shown on.
  if (currentToast && currentToast.view !== view) dismissToast();
  elements.addButton.hidden = view !== 'dashboard';
  // On phones the tab bar is pinned to the bottom, so the page needs room below its content.
  document.body.classList.toggle('has-tab-bar', Boolean(tab));
  elements.viewTabButtons.forEach((button) => button.setAttribute('aria-selected', String(button.dataset.viewTab === tab)));
  // The glass lens on the selected tab slides to it; CSS places it from these two numbers.
  const visibleTabs = elements.viewTabButtons.filter((button) => !button.hidden);
  elements.viewTabs.style.setProperty('--tab-count', visibleTabs.length);
  elements.viewTabs.style.setProperty('--tab-index', Math.max(0, visibleTabs.findIndex((button) => button.dataset.viewTab === tab)));
}

// The watch list keeps progress and "Updated …" notes to one quiet line under the nav bar;
// only errors get a banner.
function setStatus(message, kind = 'info', statusElement = elements.status) {
  if (statusElement === elements.status) {
    const isError = kind === 'error' && Boolean(message);
    elements.statusLine.textContent = isError ? updatedText() : message;
    if (!isError) message = '';
  }
  statusElement.textContent = message;
  statusElement.dataset.kind = kind;
  statusElement.hidden = !message;
}

function normalizeQuery(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function keepDigitsOnly(event) {
  event.target.value = event.target.value.replace(/\D/g, '');
}

const ROLE_NAMES = { L: 'Leader', F: 'Follower' };

// In couple competitions (Strictly, routines) the couple dances under the leader's bib, and the
// follower's own participant info leaves those competitions out. Followers who dance nothing
// else have no bib at all, so they are watched by name: their watch list entry is "name:<name>".
const NAME_QUERY_PREFIX = 'name:';

function nameQuery(name) {
  return `${NAME_QUERY_PREFIX}${cleanName(name)}`;
}

// Both take a watch list key as well as a query within one event.
function queryName(query) {
  const local = keyQuery(query);
  return local.startsWith(NAME_QUERY_PREFIX) ? local.slice(NAME_QUERY_PREFIX.length) : '';
}

function bibLabel(query) {
  return queryName(query) ? 'No bib' : `Bib ${keyQuery(query)}`;
}

// Couple lists can spell a follower's name differently from their own registration (accents,
// case, "Mai- Linh" for "Mai Linh"), so names are compared without any of those.
function personKey(name) {
  return searchKey(cleanName(name)).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Every round of the event, in running order. Round names are "<competition> <round>".
async function fetchEventRounds(eventId) {
  const rounds = inRunningOrder((await dataSource().rounds(eventId)) || []);
  return withheldResults(eventId, rounds);
}

// A round can be marked as published while the event still holds back its results: event 467
// listed its Strictly rounds so, yet each one's results gave "Event results not published yet".
// One such round is checked; if the event withholds them, no round counts as published, so
// their heat lists are shown and read instead. Any other failure leaves the rounds as listed.
async function withheldResults(eventId, rounds) {
  const first = rounds.find((round) => round.results_published);
  if (!first) return rounds;
  try {
    await dataSource().roundResult(eventId, first.id);
    return rounds;
  } catch (error) {
    if (error.kind !== 'notPublished') return rounds;
    return rounds.map((round) => ({ ...round, results_published: false }));
  }
}

const ROUND_STAGES = ['prelim', 'quarter', 'semi', 'final'];

// scoring.dance usually lists each competition's rounds in order, but not always (event 467 gave
// "final, prelim, semi"). So within each competition, sort them by stage, or by their scheduled
// start (given even when hidden) if a round is named otherwise. Competitions keep their order.
function inRunningOrder(rounds) {
  const competitions = new Map();
  rounds.forEach((round) => {
    const { competition } = roundCompetition(cleanName(round.name));
    if (!competitions.has(competition)) competitions.set(competition, []);
    competitions.get(competition).push(round);
  });
  return [...competitions.values()].flatMap((items) => {
    const stages = items.map((round) => ROUND_STAGES.indexOf(roundCompetition(cleanName(round.name)).round.toLowerCase()));
    if (stages.every((stage) => stage >= 0)) return items.map((round, index) => [round, stages[index]]).sort((a, b) => a[1] - b[1]).map(([round]) => round);
    if (items.every((round) => Number.isFinite(round.start?.unix))) return [...items].sort((a, b) => a.start.unix - b.start.unix);
    return items;
  });
}

// `infos`, if given, collects the raw participant info by bib (couple lookups reuse it).
async function fetchParticipant(eventId, query, eventRounds, infos = null) {
  // Without a bib there is nothing to look up; their couple competitions are added later.
  if (queryName(query)) return { query, name: queryName(query), competitions: [] };
  let info;
  try {
    info = await dataSource().participant(eventId, query);
  } catch (error) {
    if (error.kind === 'notFound') throw new Error(`Bib number ${query} does not exist in event ${eventId}.`);
    throw error;
  }
  infos?.set(String(query), info);
  const competitions = inCompetitionOrder((info.competitions || []).map((competition) => ({
    title: competition.name,
    role: ROLE_NAMES[competition.role] || competition.role || '',
    partner: competition.partner_name || '',
    rounds: competitionRounds(competition, eventRounds),
  })), eventRounds);
  return { query, name: info.name || query, competitions };
}

// A person's competitions in the event's running order. The sources list them in different
// orders (the website gave event 474's bib 83 Novice before Newcomer, the API the other way
// round), so the card doesn't depend on which one it came from. Competitions the round list
// doesn't name keep their place among themselves, after the others.
function inCompetitionOrder(competitions, eventRounds) {
  const order = new Map();
  eventRounds.forEach((round, index) => {
    const { competition } = roundCompetition(cleanName(round.name));
    if (!order.has(competition)) order.set(competition, index);
  });
  const position = (competition) => order.get(cleanName(competition.title)) ?? Infinity;
  return competitions.map((competition, index) => ({ competition, index }))
    .sort((a, b) => position(a.competition) - position(b.competition) || a.index - b.index)
    .map(({ competition }) => competition);
}

// A participant only lists the rounds they made it into, so the competition's other rounds come
// from the event's round list. They are out of such a round only once it lists its dancers (it has
// heats, or results); before that it is pending, as callbacks for it may still be coming.
function competitionRounds(competition, eventRounds) {
  const own = new Map((competition.rounds || []).filter((round) => !round.is_canceled).map((round) => [String(round.id), round]));
  const prefix = `${competition.name} `;
  const skipped = skippedRounds(eventRounds);
  const listed = eventRounds
    // The rest must be one word ("prelim", "semi", …), or "Triple Challenge" would also claim the
    // rounds of "Triple Challenge (WCS)".
    .filter((round) => round.name.startsWith(prefix) && !/\s/.test(round.name.slice(prefix.length).trim()))
    .filter((round) => !skipped.has(String(round.id)) || own.get(String(round.id))?.is_in)
    .map((round) => ({ id: String(round.id), name: round.name.slice(prefix.length).trim(), listed: Number(round.heats) > 0 || Boolean(round.results_published) }));
  const listedIds = new Set(listed.map((round) => round.id));
  const unlisted = [...own.values()].filter((round) => !listedIds.has(String(round.id))).map((round) => ({ id: String(round.id), name: round.type, listed: true }));
  return [...listed, ...unlisted].map(({ id, name, listed: hasDancers }) => {
    const round = own.get(id);
    const isIn = Boolean(round?.is_in);
    return { id, name, status: isIn ? 'in' : hasDancers ? 'out' : 'pending', heat: isIn ? (round.heats || []).map((heat) => `heat${heat}`).join(' ') : '' };
  });
}

// Rounds that were never danced: no heats and no results, though a round planned after them
// already has its results. Event 476 planned a second "Chocolate contest LowLeader HighFollower
// prelim" (7626) at 6:15pm that never took place; the API still lists it after the event, and
// it would stay "Not out yet" for good. The website doesn't list it. Without start times (the
// website's, without a proxy), none are found.
function skippedRounds(eventRounds) {
  const unix = (round) => Number(round.start?.unix) || Date.parse(round.start?.iso8601 || '') / 1000 || null;
  const lastResults = Math.max(...eventRounds.filter((round) => round.results_published && unix(round)).map(unix));
  return new Set(eventRounds
    .filter((round) => !(Number(round.heats) > 0) && !round.results_published && unix(round) && unix(round) < lastResults)
    .map((round) => String(round.id)));
}

const PRELIM_SCORE_LABELS = { YES: 'Yes', NO: 'No' };

function prelimScoreLabel(value) {
  if (!value) return '';
  return PRELIM_SCORE_LABELS[value] || String(value).replace(/^A(\d+)$/, 'Alt$1');
}

function ordinal(number) {
  const tens = number % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[number % 10] || 'th';
  return `${number}${suffix}`;
}

// Prelims and semis have one list per role, finals a single list of couples.
// A chief judge only scores to break a tie, and that score is in `raws`.
// A list can come without judges: event 474's History Jack&Jill prelim judged only its
// leaders, and listed its followers with no judges, scores or state. Such a list is
// `unscored`, and so is each of its rows, rather than a field of no-callbacks.
async function fetchRoundResults(eventId, roundId) {
  const round = await dataSource().roundResult(eventId, roundId);
  const kind = round.is_final ? 'final' : 'callback';
  const lists = round.lists || [];
  const roleLabels = kind === 'callback' && lists.length === 2 ? ['Leaders', 'Followers'] : [];
  const tables = lists.map((list, listIndex) => {
    const judges = list.judges || [];
    const unscored = !judges.length;
    return {
      label: roleLabels[listIndex] || '',
      unscored,
      judges: judges.map((judge) => ({ initials: judge.name?.short || '', name: judge.name?.long || '', chief: Boolean(judge.cj) })),
      rows: (list.rows || []).map((row) => {
        const marks = (kind === 'final' ? row.places : row.prelimscores) || [];
        return {
          bib: String(row.dancer?.bib ?? ''),
          name: row.dancer?.fullname || '',
          partnerBib: String(row.partner?.bib ?? ''),
          partnerName: row.partner?.fullname || '',
          state: row.state || '',
          unscored,
          result: unscored ? '' : kind === 'final' ? ordinal(row.total) : String(row.total ?? ''),
          placement: kind === 'final' && !unscored ? row.total : null,
          scores: judges.map((judge, index) => {
            const raw = row.raws?.[index];
            if (raw !== null && raw !== undefined) return { value: String(raw), tiebreak: true };
            const mark = marks[index];
            return { value: kind === 'final' ? String(mark ?? '') : prelimScoreLabel(mark), tiebreak: false };
          }),
        };
      }),
    };
  }).filter((table) => table.rows.length);
  if (!tables.length) throw new Error(`No results found for round ${roundId}.`);
  return { id: String(roundId), kind, tables };
}

// `follower`: in a couple competition, the name the person dances under with the leader whose
// bib this is. Their row is the leader's row with that name, or else (as results may spell it
// differently) the leader's row, unless `shared`: a leader who dances twice has a row per
// partner, and a row with someone else is their other couple's result.
// `name`: the person's own name, for rows that name their partner without a bib (a source
// without partner bibs, see DataSource.capabilities). Only a single such row counts, and only
// when no row has their bib.
function findPersonResult(page, bib, follower = '', shared = false, name = '') {
  const asFollower = Boolean(follower);
  const nameKey = personKey(name);
  for (const table of page.tables) {
    const rows = table.rows.filter((candidate) => candidate.bib === bib || candidate.partnerBib === bib);
    const byName = asFollower || rows.length || !nameKey ? [] : table.rows.filter((candidate) => !candidate.partnerBib && candidate.partnerName && personKey(candidate.partnerName) === nameKey);
    const row = asFollower
      ? rows.find((candidate) => candidate.bib === bib && personKey(candidate.partnerName) === personKey(follower)) || (!shared && rows.find((candidate) => candidate.bib === bib))
      : rows[0] || (byName.length === 1 ? byName[0] : null);
    if (!row) continue;
    return {
      kind: page.kind,
      ...(row.unscored ? { unscored: true } : {}),
      value: row.result,
      placement: row.placement,
      fieldSize: table.rows.length,
      state: row.state,
      partner: row.bib === bib && !asFollower ? row.partnerName : row.name,
      judges: table.judges.map((judge, index) => ({ ...judge, score: row.scores[index]?.value || '', tiebreak: Boolean(row.scores[index]?.tiebreak) })),
    };
  }
  return { notFound: true };
}

function cleanName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim();
}

// Heat lists of a round that has not published results yet. In couple competitions
// (Strictly, routines) the couple dances under the leader's bib, so followers have none and
// list position pairs them up. In Jack&Jill rounds the two lists are independent.
// An empty list counts as one that is not public: either way there is nothing to read yet.
async function fetchMarshalList(eventId, roundId) {
  let list;
  const notListed = (message) => dataSourceError('notListed', message);
  try {
    list = await dataSource().heatList(eventId, roundId);
  } catch (error) {
    if (error.kind === 'notListed') throw notListed('The heat lists for this round are not public yet.');
    throw error;
  }
  const heats = Object.entries(list?.heats || {})
    .map(([key, heat]) => ({ number: Number(heat?.heat ?? key), leaders: (heat?.leader || []).map(heatPerson), followers: (heat?.follower || []).map(heatPerson) }))
    .filter((heat) => heat.leaders.length || heat.followers.length)
    .sort((a, b) => a.number - b.number);
  if (!heats.length) throw notListed('The heat lists for this round are empty.');
  const couples = heats.every((heat) => heat.followers.length === heat.leaders.length && heat.followers.every((follower) => !follower.bib));
  return { id: String(roundId), heats, couples };
}

// Someone in a heat list (or among a round's alternates), as the source gives them.
function heatPerson(entry) {
  return {
    bib: entry?.bib === null || entry?.bib === undefined ? '' : String(entry.bib),
    name: cleanName(entry?.name),
    scratched: Boolean(entry?.scratched),
    // "(1/2)": this person dances twice in the round (here for the first time).
    twice: (String(entry?.hoh || '').match(/(\d+)\s*\/\s*(\d+)/) || []).slice(1).join('/'),
  };
}

// A round's alternates (see DataSource.alternates): [{ number, leader, follower }], in order,
// with an empty side as null.
async function fetchAlternates(eventId, roundId) {
  const entries = await dataSource().alternates(eventId, roundId);
  return (entries || [])
    .map((entry) => ({ number: Number(entry?.number), leader: entry?.leader?.name ? heatPerson(entry.leader) : null, follower: entry?.follower?.name ? heatPerson(entry.follower) : null }))
    .filter((entry) => entry.number > 0 && (entry.leader || entry.follower))
    .sort((a, b) => a.number - b.number);
}

// A round's heat lists as the round view shows them: with its alternates below, as on the wall.
// Those come from another page with the API (see DataSource.alternates); without them the heat
// lists still show.
async function fetchHeatListsToShow(eventId, roundId) {
  const [list, alternates] = await Promise.all([fetchMarshalList(eventId, roundId), fetchAlternates(eventId, roundId).catch(() => [])]);
  return { ...list, alternates };
}

// The event's round list, reduced to what the app shows and keeps offline.
function slimRound(round) {
  return {
    id: String(round.id),
    name: cleanName(round.name),
    heats: Number(round.heats) || 0,
    published: Boolean(round.results_published),
    start: round.start && !round.start.hidden ? round.start.iso8601 || null : null,
  };
}

// One request returns every public event (a few hundred), newest first.
function fetchEvents() {
  return dataSource().events().then((events) => events || []);
}

async function fetchEvent(eventId) {
  const event = (await fetchEvents()).find((item) => String(item.id) === String(eventId));
  if (event) return String(event.name).trim();
  // Events left out of the public list can still have rounds.
  if ((await fetchEventRounds(eventId)).length) return `Event #${eventId}`;
  throw new Error('No event found for that ID.');
}

// The API gives the event's real start (local midnight) and end (local 23:59) as Unix times
// but not its time zone. Shifting each by 12 hours towards the middle of the event and
// reading the date in UTC gives the event's own calendar dates for any time zone.
function eventDates(event) {
  const start = new Date((event.start.unix + 12 * 3600) * 1000);
  const end = new Date((event.end.unix - 12 * 3600) * 1000);
  const format = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return end > start ? format.formatRange(start, end) : format.format(start);
}

// Same rule as the scoring.dance start page's "Lists" button: the event is running right now.
async function fetchLiveEvents() {
  const now = Date.now() / 1000;
  return (await fetchEvents())
    .filter((event) => /^\d+$/.test(String(event.id)) && event.name && event.start?.unix <= now && now <= event.end?.unix)
    .map((event) => ({
      id: String(event.id),
      name: String(event.name).trim(),
      dates: eventDates(event),
      place: event.country || '',
    }));
}

// Fetches each published round the watched people danced in once, however many of them were in it.
async function fetchResultPages(eventId, eventRounds, participants, fetched = new Map()) {
  const pages = new Map(fetched);
  const published = new Set(eventRounds.filter((round) => round.results_published).map((round) => String(round.id)));
  const roundIds = [...new Set(participants.flatMap((participant) => participant.competitions.flatMap((competition) => competition.rounds
    .filter((round) => round.status === 'in' && published.has(round.id))
    .map((round) => round.id))))].filter((id) => !pages.has(id));
  const settled = await Promise.allSettled(roundIds.map((id) => fetchRoundResults(eventId, id)));
  settled.forEach((item, index) => { if (item.status === 'fulfilled') pages.set(roundIds[index], item.value); });
  return { pages, failed: settled.filter((item) => item.status === 'rejected').length };
}

// ---- Couple competitions: finding followers, who dance under their leader's bib ----

// Who danced with whom in a heat list, by position: { bib, leader, followerBib, follower, heat }.
// Only meant for couple and pairs competitions; a Jack&Jill's heat lists pair no one.
function pairsFromHeats(list) {
  return list.heats.flatMap((heat) => heat.leaders.map((leader, index) => ({
    bib: leader.bib, leader: leader.name, followerBib: heat.followers[index]?.bib || '', follower: heat.followers[index]?.name || '', heat: heat.number,
  })));
}

// A list is only taken as Jack&Jill when followers carry bibs, and as couples when none of them
// do. Anything else (no followers listed yet) is left unknown and read again next time. Through
// the API, a pairs competition's heat lists look like a Jack&Jill's (see fetchCoupleLists), so
// they come with their `pairs`, which aren't kept: a heat list can still change.
function couplesFromHeats(list) {
  const followers = list.heats.flatMap((heat) => heat.followers);
  if (followers.some((follower) => follower.bib)) return { kind: 'solo', pairs: pairsFromHeats(list) };
  if (!followers.length) return null;
  const couples = pairsFromHeats(list).map(({ bib, leader, follower, heat }) => ({ bib, leader, follower, heat }));
  return { kind: 'couples', settled: false, couples };
}

// Couple results are one list whose rows pair a bib with a partner who has none; Jack&Jill
// prelims have two lists and Jack&Jill finals give both partners a bib. So do the rounds of a
// pairs competition, in which both partners have their own bib (event 476's Chocolate contest
// Semis, event 467's Avalanche Jack&Jill): one list of them before the final tells one. A
// source that leaves partner bibs out (see DataSource.capabilities) makes a Jack&Jill final
// look like couples, so fetchCoupleLists checks that verdict against the round's heat list.
function couplesFromResults(page) {
  const rows = page.tables.flatMap((table) => table.rows);
  const pairs = () => rows.map((row) => ({ bib: row.bib, leader: cleanName(row.name), followerBib: row.partnerBib, follower: cleanName(row.partnerName), heat: 0 }));
  if (page.tables.length === 1 && rows.length && rows.every((row) => row.partnerBib)) return { kind: page.kind === 'final' ? 'solo' : 'pairs', settled: true, pairs: pairs() };
  // Published results are final, so a list without any partners (a solo format) is settled too.
  if (page.tables.length > 1 || rows.some((row) => row.partnerBib) || (rows.length && !rows.some((row) => row.partnerName))) return { kind: 'solo', settled: true };
  if (!rows.length || !rows.every((row) => row.partnerName)) return null;
  return { kind: 'couples', settled: true, couples: rows.map((row) => ({ bib: row.bib, leader: cleanName(row.name), follower: cleanName(row.partnerName) })) };
}

// A round's pairs as read for fetchCoupleLists, from either kind of entry.
function entryPairs(entry) {
  if (!entry || entry.failed) return null;
  return entry.pairs || entry.couples?.map(({ bib, leader, follower, heat }) => ({ bib, leader, followerBib: '', follower, heat: heat || 0 })) || null;
}

// Who dances with whom, per competition. Its first round with public lists tells whether it is
// a couple competition at all; for couple competitions every listed round is read, as a couple
// can join later (say, seeded into the final). Gives a Map of competition → { kind: 'solo' } |
// { kind: 'couples', couples, rounds } | { kind: 'pairs', rounds }, either with `failed` when
// some round could not be read this time (its couples then come from the cache, if any), the
// cache to keep (by round), and the results pages and heat list requests it made. `rounds` has
// each round's pairs read this time (see pairsFromHeats), by round ID. A round's kind never
// changes and published results are final, so only couple and pairs heat lists are read again
// later.
async function fetchCoupleLists(eventId, eventRounds, cache) {
  const competitionRoundLists = new Map();
  eventRounds.forEach((round) => {
    if (!(Number(round.heats) > 0 || round.results_published)) return;
    const { competition } = roundCompetition(cleanName(round.name));
    if (!competitionRoundLists.has(competition)) competitionRoundLists.set(competition, []);
    competitionRoundLists.get(competition).push(round);
  });
  const nextCache = {};
  const pages = new Map();
  const heatLists = new Map();
  // Kept as the request, so one that failed isn't made again this refresh.
  const readHeatList = (id) => {
    if (!heatLists.has(id)) {
      const request = fetchMarshalList(eventId, id);
      request.catch(() => {});
      heatLists.set(id, request);
    }
    return heatLists.get(id);
  };
  const readResults = (id) => {
    if (!pages.has(id)) {
      const request = fetchRoundResults(eventId, id);
      request.catch(() => {});
      pages.set(id, request);
    }
    return pages.get(id);
  };
  // `fresh`: for a competition whose pairs are wanted, so only results are taken from the cache,
  // and a heat list (kept as no more than "solo" when it looks like a Jack&Jill's) is read again.
  const readRound = async (round, fresh = false) => {
    const id = String(round.id);
    const cached = cache?.[id];
    if (cached && (fresh ? cached.settled : cached.kind === 'solo' || cached.settled)) {
      nextCache[id] = cached;
      return cached;
    }
    try {
      let entry;
      if (round.results_published) {
        const page = await readResults(id);
        entry = couplesFromResults(page);
        // Without partner bibs only the heat list can tell couples from a Jack&Jill final: its
        // followers have bibs of their own. Without one, the round stays unknown until next time.
        if (entry?.kind === 'couples' && !dataSource().capabilities.partnerBibs) {
          const fromHeats = await readHeatList(id).then(couplesFromHeats, () => null);
          entry = fromHeats?.kind === 'solo' ? fromHeats : fromHeats ? entry : null;
        }
      } else {
        entry = couplesFromHeats(await readHeatList(id));
      }
      // A heat list's pairs aren't final, so they aren't kept.
      if (entry) nextCache[id] = entry.kind === 'solo' && !entry.settled ? { kind: 'solo' } : entry;
      else if (cached) nextCache[id] = cached;
      return entry || cached || null;
    } catch (error) {
      if (cached) nextCache[id] = cached;
      // A list that is not public (yet, or any more) is no failure; the couples known stay.
      if (error.kind === 'notListed') return cached || null;
      return { ...(cached || {}), failed: true };
    }
  };
  const entries = await Promise.all([...competitionRoundLists].map(async ([competition, rounds]) => {
    const first = await readRound(rounds[0]);
    if (first?.kind === 'solo' && !first.failed) {
      // Through the API, a pairs competition's heat lists look like a Jack&Jill's (both partners
      // have a bib), and only results of a round before the final tell: one list of pairs. A
      // Jack&Jill's first round has results before any other round does, so asking costs nothing.
      if (rounds[0].results_published) return [competition, first];
      const callbacks = rounds.slice(1).filter((round) => round.results_published && roundCompetition(cleanName(round.name)).round !== 'final');
      const checked = await Promise.all(callbacks.map((round) => readRound(round, true)));
      if (!checked.some((entry) => entry?.kind === 'pairs')) return [competition, first];
    } else if (first?.kind !== 'couples' && first?.kind !== 'pairs') {
      return [competition, first];
    }
    const read = await Promise.all(rounds.map((round) => readRound(round, true)));
    const failed = read.some((entry) => entry?.failed) ? { failed: true } : {};
    const roundPairs = Object.fromEntries(rounds.map((round, index) => [String(round.id), entryPairs(read[index])]).filter(([, pairs]) => pairs));
    if (read.some((entry) => entry?.kind === 'pairs')) return [competition, { kind: 'pairs', rounds: roundPairs, ...failed }];
    const seen = new Set();
    const couples = read.filter(Boolean).flatMap((entry) => entry.couples || []).filter((couple) => {
      const coupleKey = `${couple.bib}|${personKey(couple.follower)}`;
      return !seen.has(coupleKey) && seen.add(coupleKey);
    });
    return [competition, { kind: 'couples', couples, rounds: roundPairs, ...failed }];
  }));
  // Results that could not be read aren't handed on.
  const pageEntries = await Promise.all([...pages].map(([id, request]) => request.then((page) => [id, page], () => null)));
  return { lists: new Map(entries.filter(([, entry]) => entry)), cache: nextCache, pages: new Map(pageEntries.filter(Boolean)), heatLists };
}

// The leader's rounds are the follower's, unless the leader dances the competition with someone
// else too: then each round they made is checked for this couple (its results, or else its heat
// list, which also gives the couple's own heat). `read(kind, roundId)` fetches a round's
// 'results' or heat 'list' once per refresh. A round that can't be read keeps what was found
// for it last time (`previous`), and `failed` says so.
async function followerRounds(rounds, couple, eventRounds, read, previous = []) {
  const key = personKey(couple.follower);
  const published = new Set(eventRounds.filter((round) => round.results_published).map((round) => String(round.id)));
  const heatIn = (list) => list.heats.find((item) => item.leaders.some((leader, index) => leader.bib === couple.bib && personKey(item.followers[index]?.name) === key));
  const oneHeat = (round) => (round.heat.split(' ').length > 1 ? '' : round.heat);
  let failed = false;
  const checked = await Promise.all(rounds.map(async (round) => {
    if (round.status !== 'in') return round;
    const before = previous.find((item) => item.id === round.id);
    try {
      if (published.has(round.id)) {
        // attachResults marks the round out if the couple isn't in its results.
        await read('results', round.id);
        if (oneHeat(round)) return round;
        // Which of the leader's heats was theirs: as found before, or from the heat list.
        if (before?.status === 'in' && before.heat) return { ...round, heat: before.heat };
        const heat = await read('list', round.id).then(heatIn, () => null);
        return { ...round, heat: heat ? `heat${heat.number}` : '' };
      }
      const heat = heatIn(await read('list', round.id));
      return heat ? { ...round, heat: `heat${heat.number}` } : { ...round, status: 'out', heat: '' };
    } catch (error) {
      if (error.kind !== 'notListed') failed = true;
      if (!before) return { ...round, heat: oneHeat(round) };
      return { ...round, status: before.status, heat: before.heat, ...(before.status === 'alt' ? { alternate: before.alternate } : {}) };
    }
  }));
  return { rounds: checked, failed };
}

// Adds the couple competitions each person follows in, read from their leader's participant
// info (rounds made, heats). `lists` is null when the round list could not be loaded; then,
// as for competitions whose couples could not be read, what was found before is kept.
// `infos` holds participant info already fetched this refresh, by bib, so watched leaders
// aren't fetched twice; `pages` the results pages already fetched and `heatLists` the heat list
// requests already made, by round.
async function addCoupleCompetitions(eventId, eventRounds, lists, participants, previousResults, { infos = new Map(), pages = new Map(), heatLists = new Map() } = {}) {
  const wanted = participants.map((participant) => {
    const key = personKey(participant.name);
    const own = new Set(participant.competitions.map((competition) => competition.title));
    const listed = [...(lists || [])].flatMap(([title, entry]) => (entry.kind === 'couples' && !own.has(title)
      ? entry.couples.filter((couple) => couple.bib && personKey(couple.follower) === key)
        .map((couple) => ({ title, couple, shared: entry.couples.filter((other) => other.bib === couple.bib).length > 1 }))
      : []));
    // Before a couple competition's heat lists are out, only its leader's entry knows the couple
    // (event 350's bib 1260 named Octavia Ciora, bib 524, as his Strictly Intermediate partner;
    // her own entry listed only her Jack&Jill), and the website may not even list the event's
    // rounds yet. So a watched leader's entry that names this person counts too, until the lists
    // can say; without them, what was found before for the competition stands. A Jack&Jill's
    // drawn partner (see withoutDrawnPartner) has the Jack&Jill on their own entry, so isn't
    // taken for one.
    const before = previousResults.find((result) => result.query === participant.query)?.competitions || [];
    const open = (title) => !own.has(title) && !listed.some((item) => item.title === title)
      && (lists ? lists.get(title)?.kind !== 'couples' : !before.some((item) => item.coupleBib && item.title === title));
    const named = [...infos].flatMap(([bib, info]) => (bib === String(participant.query) ? [] : (info?.competitions || [])
      .filter((item) => item.partner_name && personKey(item.partner_name) === key)
      .map((item) => ({ title: cleanName(item.name), couple: { bib: String(bib), leader: cleanName(info.name), follower: cleanName(item.partner_name) }, shared: false, named: item.role }))
      .filter(({ title }) => open(title))));
    return [...listed, ...named];
  });
  const leaderBibs = [...new Set(wanted.flat().map(({ couple }) => couple.bib))].filter((bib) => !infos.has(bib));
  const settled = await Promise.allSettled(leaderBibs.map((bib) => dataSource().participant(eventId, bib)));
  const leaders = new Map([...infos, ...leaderBibs.map((bib, index) => [bib, settled[index].status === 'fulfilled' ? settled[index].value : null])]);
  const failed = settled.some((item) => item.status === 'rejected') || [...(lists?.values() || [])].some((entry) => entry.failed);
  // Rounds read for followers whose leader dances twice, shared between followers.
  const reads = new Map([...heatLists].map(([id, request]) => [`list:${id}`, request]));
  const read = (kind, id) => {
    const readKey = `${kind}:${id}`;
    if (!reads.has(readKey)) {
      reads.set(readKey, kind === 'list' ? fetchMarshalList(eventId, id)
        : pages.has(id) ? Promise.resolve(pages.get(id)) : fetchRoundResults(eventId, id).then((page) => pages.set(id, page).get(id)));
    }
    return reads.get(readKey);
  };
  let roundsFailed = false;
  const enriched = await Promise.all(participants.map(async (participant, index) => {
    const before = previousResults.find((result) => result.query === participant.query)?.competitions || [];
    const previous = before.filter((competition) => competition.coupleBib);
    const found = (await Promise.all(wanted[index].map(async ({ title, couple, shared, named }) => {
      const info = leaders.get(couple.bib);
      const competition = info?.competitions?.find((item) => cleanName(item.name) === title);
      if (!info) return previous.find((item) => item.title === title && item.coupleBib === couple.bib) || null;
      if (!competition) return null;
      let rounds = competitionRounds(competition, eventRounds);
      if (shared) {
        const checked = await followerRounds(rounds, couple, eventRounds, read, previous.find((item) => item.title === title && item.coupleBib === couple.bib)?.rounds);
        rounds = checked.rounds;
        roundsFailed = roundsFailed || checked.failed;
      }
      return {
        // A leader's entry says they lead; one that names their partner while following, the other way round.
        title, role: named === 'F' ? ROLE_NAMES.L : ROLE_NAMES.F, partner: cleanName(info.name) || couple.leader, coupleBib: couple.bib, coupleFollower: couple.follower,
        // The leader's results rows then belong to different couples.
        ...(shared ? { coupleShared: true } : {}),
        rounds,
      };
    }))).filter(Boolean);
    const kept = previous.filter((competition) => (!lists || lists.get(competition.title)?.failed) && !found.some((item) => item.title === competition.title));
    const couples = [...kept, ...found];
    const own = participant.competitions.map((competition) => pairedCompetition(withoutDrawnPartner(competition, lists, before), lists, participant, before));
    // All of them follow the event's running order, so a refresh that keeps an old entry for a
    // couple competition doesn't reorder (and so "change") the card.
    return { ...participant, competitions: inCompetitionOrder([...own, ...couples], eventRounds) };
  }));
  return { participants: enriched, failed: failed || roundsFailed };
}

// Jack&Jill partners are drawn, so a partner named in a Jack&Jill's participant info is no
// partner of theirs: event 474's History Jack&Jill named, for each leader, a follower they
// never danced with. A Jack&Jill final's results give the real one. Without the lists, what
// was decided last time stands.
function withoutDrawnPartner(competition, lists, before) {
  if (!competition.partner) return competition;
  const drawn = lists
    ? lists.get(cleanName(competition.title))?.kind === 'solo'
    : before.some((item) => item.title === competition.title && !item.coupleBib && !item.partner);
  return drawn ? { ...competition, partner: '' } : competition;
}

// In a pairs competition both partners have their own bib, yet scoring.dance keeps the rounds
// after the first on one partner's entry only: event 476's leaders, event 467's Avalanche
// followers. The other's entry has them out of those rounds, and can give a heat they didn't
// dance in (event 476's bib 235: heat 2 of a round whose heat 2 was empty). So each round there
// is read from its lists instead, by bib, or by name for a follower that a heat list names
// without one (the website's), along with their partner, who can change between rounds (event
// 467's bib 567). A round whose lists couldn't be read keeps what was found before, if anything.
// Followers that a couple competition's heat lists name without a bib, but who have an entry of
// their own, are read the same way.
function pairedCompetition(competition, lists, participant, before) {
  const previous = before.find((item) => item.title === competition.title && !item.coupleBib && item.paired);
  const entry = lists?.get(cleanName(competition.title));
  if (!lists) return previous ? { ...competition, partner: previous.partner, rounds: previous.rounds, paired: true } : competition;
  if (!(entry?.kind === 'pairs' || (entry?.kind === 'couples' && competition.role === ROLE_NAMES.F))) return competition;
  const bib = queryName(participant.query) ? '' : String(participant.query);
  const key = personKey(participant.name);
  const isFollower = competition.role === ROLE_NAMES.F;
  let partner = '';
  const rounds = competition.rounds.map((round) => {
    const pairs = entry.rounds?.[round.id];
    if (!pairs) return previous?.rounds?.find((item) => item.id === round.id) || round;
    const found = pairs.filter((item) => (bib && (item.bib === bib || item.followerBib === bib)) || (isFollower && !item.followerBib && key && personKey(item.follower) === key));
    if (!found.length) return { ...round, status: 'out', heat: '' };
    // Someone can dance a round twice (event 467's bib 567, with two partners): then both heats.
    const partners = new Set(found.map((pair) => (pair.bib && pair.bib === bib ? pair.follower : pair.leader)));
    if (partners.size === 1) partner = [...partners][0];
    const heats = [...new Set(found.map((pair) => pair.heat).filter(Boolean))].sort((a, b) => a - b);
    // Results don't say which heat; the person's own entry does, if it has the round.
    return { ...round, status: 'in', heat: heats.length ? heats.map((heat) => `heat${heat}`).join(' ') : round.status === 'in' ? round.heat : '' };
  });
  return { ...competition, partner: partner || competition.partner, rounds, paired: true };
}

// The most people one participant search gives, however many are asked for. The tests lower it.
const ROSTER_SEARCH_LIMIT = window.COMPTRACKER_SEARCH_LIMIT || 100;
// "Find everyone" (Settings, API only; off unless turned on): past the first search's limit,
// fetchRoster searches for each of these letters too. On the real site that found 271 of 273
// people at an event of that size; searching letter pairs as well found the other 2, for ~120
// more requests, so it stops at single letters.
const SWEEP_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
// Letter searches under way at once, per event.
const SWEEP_CONCURRENCY = 4;

function fullRosterEnabled() {
  return prefs.fullRoster === true;
}

// The people every letter's search gives (see SWEEP_LETTERS), and whether any search failed.
// A problem with the API key or plan stops the rest, which would fail the same way.
async function sweepSearch(eventId) {
  const people = [];
  let failed = false;
  const queue = [...SWEEP_LETTERS];
  await Promise.all(Array.from({ length: SWEEP_CONCURRENCY }, async () => {
    while (queue.length) {
      const letter = queue.shift();
      try {
        people.push(...((await dataSource().search(eventId, letter, ROSTER_SEARCH_LIMIT))?.results || []));
      } catch (error) {
        failed = true;
        if (isAccountError(error)) queue.length = 0;
      }
    }
  }));
  return { people, failed };
}

// Everyone a round's heat list (round.marshlist, as the source gives it) names, with or without a bib.
function heatListEntries(list) {
  return Object.values(list?.heats || {}).flatMap((heat) => ['leader', 'follower'].flatMap((role) => heat?.[role] || []));
}

function hasBib(person) {
  return person?.bib !== null && person?.bib !== undefined && String(person.bib).trim() !== '';
}

// People watched by name who have since got a bib (say, they entered a Jack&Jill), as a Map of
// name entry → bib. The search only knows people with a bib, ignores accents and case and
// matches part of a name, so it is given the name's longest word and the full names are
// compared here. A source without a search offers the people in the event's heat lists (or
// results, see roundEntries) instead (`eventRounds`, the round list or a promise of it, says which
// rounds have them); a new entrant is in one as soon as their round's lists are out. A name that two people with a bib share
// stays a name entry.
async function findNewBibs(eventId, queries, eventRounds = null) {
  const named = queries.filter(queryName);
  if (!named.length) return new Map();
  let candidates;
  if (dataSource().capabilities.search) {
    const settled = await Promise.allSettled(named.map((query) => {
      const words = cleanName(queryName(query)).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      const longest = words.reduce((best, word) => (word.length > best.length ? word : best), '');
      return dataSource().search(eventId, longest, ROSTER_SEARCH_LIMIT);
    }));
    candidates = settled.map((item) => (item.status === 'fulfilled' ? item.value?.results || [] : []));
  } else {
    const listed = ((await eventRounds) || []).filter((round) => Number(round.heats) > 0 || round.results_published);
    const lists = await Promise.allSettled(listed.map((round) => roundEntries(eventId, round)));
    const people = lists.flatMap((item) => (item.status === 'fulfilled' ? item.value : []));
    candidates = named.map(() => people);
  }
  const found = new Map();
  candidates.forEach((people, index) => {
    const key = personKey(queryName(named[index]));
    const bibs = new Set(people.filter((person) => hasBib(person) && personKey(person.name) === key).map((person) => String(person.bib).trim()));
    if (bibs.size === 1) found.set(named[index], [...bibs][0]);
  });
  return found;
}

// Moves a watch list entry to a new key wherever the watch list is kept, so the person keeps
// their place, folded state and cached results. If `to` is watched already, `from` just goes.
// Both are keys within the same event.
function renameWatched(current, from, to) {
  // A person watched under both keeps the place of the entry that stays.
  const rename = (list) => list && (list.includes(to) ? list.filter((query) => query !== from) : list.map((query) => (query === from ? to : query)));
  current.watchList = rename(current.watchList);
  current.collapsed = rename(current.collapsed);
  current.customOrder = rename(current.customOrder);
  // The competitor list loaded earlier still has them without a bib.
  const name = queryName(from);
  const event = current.events.find((item) => item.eventId === keyEvent(from));
  const bib = keyQuery(to);
  if (name && event?.roster) {
    const people = event.roster.people.filter((person) => person.bib || personKey(person.name) !== personKey(name));
    if (!people.some((person) => person.bib === bib)) people.push({ bib, name });
    event.roster = { ...event.roster, people: people.sort((a, b) => a.name.localeCompare(b.name)) };
  }
  const results = current.results || [];
  current.results = results.some((result) => result.query === to)
    ? results.filter((result) => result.query !== from)
    : results.map((result) => (result.query === from ? { ...result, query: to } : result));
}

// Builds the list of everyone competing, for searching by name. The API has no "list all"
// call: its participant search matches everyone with `q=%` but returns at most 100 people,
// so the start list of every round is read as well. The search still covers people whose
// start lists are not public yet. With "Find everyone" on, an event the first search can't
// cover is searched letter by letter as well (sweepSearch). A source without a search (see
// DataSource.capabilities) has the start lists alone, so before any is public it knows no one.
async function fetchRoster(eventId) {
  const rounds = await fetchEventRounds(eventId);
  const searchable = dataSource().capabilities.search;
  const [search, ...lists] = await Promise.allSettled([
    searchable ? dataSource().search(eventId, '%', ROSTER_SEARCH_LIMIT) : Promise.resolve(null),
    ...rounds.map((round) => roundEntries(eventId, round)),
  ]);
  const people = new Map();
  const add = (bib, name) => {
    const key = String(bib ?? '').trim();
    const cleanName = String(name || '').replace(/\s+/g, ' ').trim();
    if (key && cleanName && !people.has(key)) people.set(key, cleanName);
  };
  // Followers in couple competitions have no bib there; those with none anywhere are added by name.
  const withoutBib = [];
  lists.filter((item) => item.status === 'fulfilled').forEach((item) => item.value.forEach((person) => {
    if (hasBib(person)) add(person.bib, person.name);
    else withoutBib.push(person.name);
  }));
  const searchResults = search.status === 'fulfilled' ? search.value?.results || [] : [];
  searchResults.forEach((person) => add(person.bib, person.name));
  const capped = searchResults.length >= ROSTER_SEARCH_LIMIT;
  const allListed = rounds.length > 0 && lists.every((item) => item.status === 'fulfilled');
  const sweep = searchable && capped && !allListed && fullRosterEnabled() ? await sweepSearch(eventId) : null;
  sweep?.people.forEach((person) => add(person.bib, person.name));
  const known = new Set([...people.values()].map(personKey));
  const nameOnly = new Map();
  withoutBib.map(cleanName).filter((name) => name && !known.has(personKey(name))).forEach((name) => { if (!nameOnly.has(personKey(name))) nameOnly.set(personKey(name), name); });
  const listsLoaded = lists.some((item) => item.status === 'fulfilled');
  if (!listsLoaded && search.status === 'rejected') throw search.reason;
  // Without a search, lists that failed (rather than not being public yet) are worth an error.
  const listsFailed = lists.find((item) => item.status === 'rejected' && item.reason?.kind !== 'notListed');
  if (!listsLoaded && !searchable && listsFailed) throw listsFailed.reason;
  return {
    eventId: String(eventId),
    fetchedAt: new Date().toISOString(),
    people: [...[...people].map(([bib, name]) => ({ bib, name })), ...[...nameOnly.values()].map((name) => ({ bib: '', name }))].sort((a, b) => a.name.localeCompare(b.name)),
    // Without any public start list only the search's first 100 people are known (unless the
    // letter searches all answered), or no one without a search (`searched: false`).
    partial: !listsLoaded && (!searchable || (capped && (!sweep || sweep.failed))),
    // Every round's list was read, so no one can be missing.
    ...(allListed ? { complete: true } : {}),
    ...(searchable ? {} : { searched: false }),
    // The letters were searched too (`swept`), so a partial list has more than the first 100.
    ...(sweep ? { swept: true } : {}),
  };
}

// Everyone in a round, as [{ bib, name }]: from its heat list, or, once that is gone, from its
// results. The website shows no heat lists after an event (its wall closes and leads to the
// results), but the results name everyone who danced the round, partners included.
async function roundEntries(eventId, round) {
  try {
    return heatListEntries(await dataSource().heatList(eventId, round.id));
  } catch (error) {
    if (error.kind !== 'notListed' || !round.results_published) throw error;
    const result = await dataSource().roundResult(eventId, round.id);
    return (result?.lists || []).flatMap((list) => list.rows || [])
      .flatMap((row) => [row.dancer, row.partner].filter((person) => person?.fullname))
      .map((person) => ({ bib: person.bib, name: person.fullname }));
  }
}

// Who an alternate entry is for a competition someone watches: by their bib, or in a couple
// competition by their couple's (and, if the leader dances it twice, the follower's name too).
// Their place among the alternates, or 0.
function alternateNumber(alternates, participant, competition) {
  const bib = competition.coupleBib || (queryName(participant.query) ? '' : String(participant.query));
  if (!bib) return 0;
  const follower = competition.coupleBib && competition.coupleShared ? personKey(competition.coupleFollower) : '';
  const entry = alternates.find((item) => (follower
    ? item.leader?.bib === bib && personKey(item.follower?.name) === follower
    : item.leader?.bib === bib || item.follower?.bib === bib));
  return entry?.number || 0;
}

// Someone out of a round right after one they were in may be one of its alternates: they dance
// it if someone recalled can't, so they are not out yet. Until the results of the round before
// are out, only the round's heat list page says so (see DataSource.alternates), so it is read
// for each such round; after that, the callbacks say so (see withAlternatesFromResults). A page
// that can't be read keeps what was found last time (`previousResults`), and `failed` says so.
async function markAlternates(eventId, eventRounds, participants, previousResults) {
  const published = new Set(eventRounds.filter((round) => round.results_published).map((round) => String(round.id)));
  const candidates = (competition) => competition.rounds.flatMap((round, index) => (index > 0 && round.id && round.status === 'out'
    && competition.rounds[index - 1].status === 'in' && !published.has(String(competition.rounds[index - 1].id)) ? [index] : []));
  const roundIds = [...new Set(participants.flatMap((participant) => participant.competitions.flatMap((competition) => candidates(competition).map((index) => competition.rounds[index].id))))];
  let failed = false;
  const lists = new Map(await Promise.all(roundIds.map(async (id) => {
    try {
      return [id, await fetchAlternates(eventId, id)];
    } catch (error) {
      if (error.kind !== 'notFound') failed = true;
      return [id, null];
    }
  })));
  const marked = participants.map((participant) => {
    const before = previousResults.find((result) => result.query === participant.query);
    return {
      ...participant,
      competitions: participant.competitions.map((competition) => {
        const indexes = candidates(competition);
        if (!indexes.length) return competition;
        const rounds = [...competition.rounds];
        indexes.forEach((index) => {
          const round = rounds[index];
          const list = lists.get(round.id);
          const previous = before?.competitions?.find((item) => item.title === competition.title && item.coupleBib === competition.coupleBib)?.rounds?.find((item) => item.id === round.id);
          const number = list ? alternateNumber(list, participant, competition) : previous?.status === 'alt' ? previous.alternate : 0;
          if (number) rounds[index] = { ...round, status: 'alt', alternate: number };
        });
        return { ...competition, rounds };
      }),
    };
  });
  return { participants: marked, failed };
}

// Once a round's results are out, its callbacks say who the next round's alternates are, also
// once the wall (and with it the list of alternates) has closed.
function withAlternatesFromResults(rounds) {
  return rounds.map((round, index) => {
    const before = rounds[index - 1];
    if (round.status !== 'out' || before?.status !== 'in' || before.result?.unscored) return round;
    const number = Number((String(before.result?.state || '').match(/^alt\s*(\d+)$/i) || [])[1]);
    return number ? { ...round, status: 'alt', alternate: number } : round;
  });
}

// Rounds whose results page could not be loaded this time keep the result cached last time.
function attachResults(participant, pages, previous) {
  const competitions = participant.competitions.map((competition) => {
    const previousCompetition = previous?.competitions?.find((item) => item.title === competition.title && item.coupleBib === competition.coupleBib);
    return {
      ...competition,
      rounds: withAlternatesFromResults(competition.rounds.map((round) => {
        // By ID, as a competition can have two rounds of a name (event 476's two semis), or by
        // name for rounds cached before they had IDs.
        const previousRound = previousCompetition?.rounds?.find((item) => (item.id ? item.id === round.id : item.name === round.name));
        const previousResult = previousRound?.result || null;
        const page = round.status === 'in' && round.id ? pages?.get(round.id) : null;
        const result = page ? findPersonResult(page, competition.coupleBib || participant.query, competition.coupleBib ? competition.coupleFollower || participant.name : '', Boolean(competition.coupleShared), participant.name) : previousResult;
        // The leader made this round, but with their other partner.
        if (competition.coupleBib && page && result.notFound) return { ...round, status: 'out', heat: '', result: null };
        return { ...round, result };
      })),
    };
  });
  return { ...participant, competitions };
}

function sameParticipant(previous, next) {
  // Round IDs are bookkeeping only; leaving them out keeps older cached data from looking changed.
  // So is the competitions' order, which changed once when they were put in running order.
  const byTitle = (a, b) => `${a.title}|${a.coupleBib || ''}`.localeCompare(`${b.title}|${b.coupleBib || ''}`);
  const comparable = (participant) => JSON.stringify({
    query: participant.query,
    name: participant.name,
    competitions: [...(participant.competitions || [])].sort(byTitle).map((competition) => ({
      ...competition,
      // In one order, as a round kept from before can have its fields in another.
      rounds: competition.rounds.map(({ id, ...round }) => Object.fromEntries(Object.entries({ ...round, result: round.result || null }).sort(([a], [b]) => a.localeCompare(b)))),
    })),
  });
  return comparable(previous) === comparable(next);
}

function changeSummaryText(changedCount) {
  if (!changedCount) return 'no changes';
  return `${changedCount} ${changedCount === 1 ? 'person' : 'people'} changed`;
}

function updatedText() {
  return state?.fetchedAt ? `Updated ${formatTime(state.fetchedAt, true)} · ${changeSummaryText(state.changedCount || 0)}` : '';
}

let stopRefreshProgress = null;

// `expected`: how many requests the refresh makes at least, as a floor for the progress bar's total.
function setRefreshing(isRefreshing, expected = 0) {
  elements.refresh.disabled = isRefreshing;
  elements.refresh.classList.toggle('is-loading', isRefreshing);
  setRefreshProgress(isRefreshing, expected);
}

// The bar along the top of the header: the refresh's requests answered out of those made so far.
// Answers lead to more requests (the round list to everyone's lookups, those to round results),
// so the total is at least `expected`, or the round list alone would fill it; and as the share
// can still drop, the bar never goes back.
function setRefreshProgress(isRefreshing, expected = 0) {
  const bar = elements.refreshProgress;
  stopRefreshProgress?.();
  stopRefreshProgress = null;
  if (!isRefreshing) {
    if (bar.classList.contains('is-active')) {
      bar.style.setProperty('--progress', 1);
      bar.classList.remove('is-active');
    }
    return;
  }
  let shown = 0;
  // Starts from empty at once, not by shrinking back from the last refresh's full bar.
  bar.style.transition = 'none';
  bar.style.setProperty('--progress', 0);
  bar.getBoundingClientRect();
  bar.style.transition = '';
  bar.classList.add('is-active');
  stopRefreshProgress = trackRequests(({ started, done }) => {
    const total = Math.max(started, expected);
    shown = Math.max(shown, total ? done / total : 0);
    // Not full until the refresh says it is done: more requests may follow.
    bar.style.setProperty('--progress', Math.min(shown, 0.95));
  });
}

// Only one refresh runs at a time; a request made meanwhile (e.g. adding a person)
// queues exactly one follow-up refresh so nobody is left out.
function refreshResults() {
  if (refreshInFlight) {
    refreshQueued = true;
    return refreshInFlight;
  }
  refreshInFlight = runRefresh().finally(() => {
    refreshInFlight = null;
    if (refreshQueued) {
      refreshQueued = false;
      refreshResults();
    }
  });
  return refreshInFlight;
}

async function runRefresh() {
  const current = state;
  if (!current) return;
  if (current.watchList.length === 0) {
    setStatus('Add a person to start tracking their results.');
    return;
  }
  // Only events with someone watched are asked for anything.
  const events = current.events.filter((event) => current.watchList.some((key) => keyEvent(key) === event.eventId));
  // Each event's round list, and everyone with a bib looked up.
  setRefreshing(true, events.length + current.watchList.filter((key) => !queryName(key)).length);
  const keysOf = (event, list) => list.filter((key) => keyEvent(key) === event.eventId);
  // Without the round list people still load, just without the rounds they are out of.
  const roundsRequests = new Map(events.map((event) => [event.eventId, fetchEventRounds(event.eventId).catch(() => null)]));
  const switched = [];
  if (current.watchList.some(queryName)) {
    setStatus('Checking for new bibs…');
    const found = await Promise.all(events.map((event) => findNewBibs(event.eventId, keysOf(event, current.watchList).map(keyQuery), roundsRequests.get(event.eventId))
      .catch(() => new Map())
      .then((newBibs) => [event, newBibs])));
    if (state !== current) {
      setRefreshing(false);
      return;
    }
    found.forEach(([event, newBibs]) => newBibs.forEach((bib, query) => {
      const from = watchKey(event.eventId, query);
      const to = watchKey(event.eventId, bib);
      if (!current.watchList.includes(from)) return;
      renameWatched(current, from, to);
      if (pendingRemoval === from) pendingRemoval = to;
      // An open reorder sheet saves its items' keys on the next move.
      [...elements.reorderList.children].forEach((item) => {
        if (item.dataset.query !== from) return;
        if ([...elements.reorderList.children].some((other) => other.dataset.query === to)) item.remove();
        else {
          item.dataset.query = to;
          item.querySelector('.reorder-name small').innerHTML = reorderDetail(to);
        }
      });
      numberReorderItems();
      switched.push(`${queryName(query)} got bib ${bib}`);
    }));
    if (switched.length) {
      saveState();
      renderAll();
    }
  }
  // Snapshot the list: the user can add or remove people while requests are in flight.
  const watchList = [...current.watchList];
  setStatus(`Refreshing ${watchList.length} ${watchList.length === 1 ? 'person' : 'people'}…`);
  try {
    const outcomes = await Promise.all(events.map((event) => refreshEvent(event, keysOf(event, watchList).map(keyQuery), roundsRequests.get(event.eventId), current.results || [])));
    // The events were reset (or replaced) while we were waiting; drop these results.
    if (state !== current) return;
    const fetchedAt = new Date().toISOString();
    let changedCount = 0;
    let failed = 0;
    let resultsFailed = false;
    let couplesFailed = false;
    let alternatesFailed = false;
    let accountError = null;
    const results = outcomes.flatMap((outcome) => {
      const { event, queries, settled, loadedByQuery, resultPages, previousResults } = outcome;
      failed += settled.filter((item) => item.status === 'rejected').length;
      accountError ||= settled.find((item) => item.status === 'rejected' && isAccountError(item.reason))?.reason || null;
      resultsFailed = resultsFailed || outcome.resultsFailed;
      couplesFailed = couplesFailed || outcome.couplesFailed;
      alternatesFailed = alternatesFailed || outcome.alternatesFailed;
      event.resultsAvailable = outcome.resultsAvailable;
      event.coupleLists = outcome.coupleCache;
      if (outcome.eventRounds) {
        event.rounds = outcome.eventRounds.map(slimRound);
        event.roundsFetchedAt = fetchedAt;
      }
      return settled.map((item, index) => {
        const query = queries[index];
        const key = watchKey(event.eventId, query);
        const oldResult = previousResults.find((result) => result.query === query);
        if (item.status === 'fulfilled') {
          const participant = attachResults(loadedByQuery.get(query) || item.value, resultPages, oldResult);
          const changed = Boolean(oldResult && !oldResult.neverLoaded && !sameParticipant(oldResult, participant));
          if (changed) changedCount += 1;
          // When this person's info last changed, for the "Most recent changes" order. Someone just
          // added counts as changed when they were added, so they sort with the newest changes.
          const firstLoad = !oldResult || oldResult.neverLoaded;
          const addedAt = oldResult?.addedAt || (firstLoad ? fetchedAt : null);
          return { ...participant, query: key, changed, addedAt, changedAt: changed ? fetchedAt : oldResult?.changedAt || (firstLoad ? addedAt : null) };
        }
        return oldResult
          ? { ...oldResult, query: key, changed: false, error: item.reason.message }
          : { query: key, name: query, competitions: [], neverLoaded: true, changed: false, addedAt: fetchedAt, changedAt: fetchedAt, error: item.reason.message };
      });
    }).filter((result) => current.watchList.includes(result.query));
    current.results = results;
    current.changedCount = changedCount;
    current.fetchedAt = fetchedAt;
    saveState();
    renderAll();
    let resultsNote = resultsFailed ? ' Some competition results could not be loaded; cached results are shown where available.' : '';
    if (couplesFailed) resultsNote += ' Some couple competitions (Strictly, routines) could not be checked for followers; what was found before is shown.';
    if (alternatesFailed) resultsNote += ' Some lists of alternates could not be checked; what was found before is shown.';
    if (switched.length) resultsNote += ` ${switched.join(', ')}.`;
    if (failed || resultsFailed || couplesFailed || alternatesFailed) {
      const why = accountError ? ` ${accountError.message}` : '';
      setStatus(failed ? `${failed} ${failed === 1 ? 'person' : 'people'} could not be refreshed.${why} Cached data is shown where available.${resultsNote}` : resultsNote.trim(), 'error');
    } else {
      setStatus([updatedText(), ...switched].join(' · '));
    }
    scheduleChangedIndicatorReset();
  } finally {
    setRefreshing(false);
  }
}

// Loads one event's watched people (`queries`, its bibs and "name:" entries), their couple
// competitions and results. Works on the event's own queries throughout, so results from before
// (`previousResults`, kept under watch list keys) are handed over the same way.
async function refreshEvent(event, queries, roundsRequest, previous) {
  const eventId = event.eventId;
  const previousResults = previous.filter((result) => keyEvent(result.query) === eventId).map((result) => ({ ...result, query: keyQuery(result.query) }));
  const eventRounds = await roundsRequest;
  const infos = new Map();
  const settled = await Promise.allSettled(queries.map((query) => fetchParticipant(eventId, query, eventRounds || [], infos)));
  let loaded = settled.filter((item) => item.status === 'fulfilled').map((item) => item.value);
  // Without the round list no couple list is read, so people watched by name weren't looked for.
  let couplesFailed = !eventRounds?.length && queries.some(queryName);
  let coupleCache = event.coupleLists;
  let couplePages = new Map();
  let coupleHeatLists = new Map();
  if (loaded.length) {
    setStatus('Checking couple competitions…');
    let couples = null;
    try {
      // An empty round list (a glitch, as the people loaded do have rounds) would drop every couple competition.
      couples = eventRounds?.length ? await fetchCoupleLists(eventId, eventRounds, event.coupleLists) : null;
    } catch (error) {
      couplesFailed = true;
    }
    if (couples) {
      coupleCache = couples.cache;
      couplePages = couples.pages;
      coupleHeatLists = couples.heatLists;
    }
    // Without the couple lists, the couple competitions found before are kept as they were.
    const added = await addCoupleCompetitions(eventId, eventRounds || [], couples?.lists || null, loaded, previousResults, { infos, pages: couplePages, heatLists: coupleHeatLists });
    loaded = added.participants;
    couplesFailed = couplesFailed || added.failed;
  }
  let alternatesFailed = false;
  if (loaded.length && eventRounds?.length) {
    const marked = await markAlternates(eventId, eventRounds, loaded, previousResults);
    loaded = marked.participants;
    alternatesFailed = marked.failed;
  }
  const resultsAvailable = eventRounds ? eventRounds.some((round) => round.results_published) : Boolean(event.resultsAvailable);
  let resultPages = null;
  let resultsFailed = resultsAvailable && !eventRounds;
  if (resultsAvailable && eventRounds && loaded.length) {
    setStatus('Loading results…');
    try {
      const fetched = await fetchResultPages(eventId, eventRounds, loaded, couplePages);
      resultPages = fetched.pages;
      resultsFailed = fetched.failed > 0;
    } catch (error) {
      resultsFailed = true;
    }
  }
  return {
    event, queries, settled, previousResults, eventRounds, resultsAvailable, coupleCache, resultPages, resultsFailed, couplesFailed, alternatesFailed,
    loadedByQuery: new Map(loaded.map((participant) => [participant.query, participant])),
  };
}

// The Changed marks stay 10 seconds for up to 4 people, then 2 seconds more for each one past that.
function changedIndicatorDuration(count) {
  return 10000 + Math.max(0, count - 4) * 2000;
}

function scheduleChangedIndicatorReset() {
  clearTimeout(changedIndicatorTimer);
  const count = (state?.results || []).filter((result) => result.changed).length;
  if (!count) return;
  changedIndicatorTimer = setTimeout(() => {
    if (!state?.results) return;
    state.results = state.results.map((result) => ({ ...result, changed: false }));
    saveState();
    renderAll();
  }, changedIndicatorDuration(count));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

const nameCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

// The watch list entries that are you: the dancer your SwingPoints account is linked to, matched
// by name like a favourite. There is one at each event you compete at.
function myQueries() {
  const me = favourites?.me;
  if (!me || !state) return new Set();
  const people = state.watchList.map((query) => ({ query, name: personName(query) }));
  return new Set(matchFavourites([me], people)[0].people.map((person) => person.query));
}

// The watch list order: `state.watchList` keeps people in the order they were added.
// Your own cards come first, whatever the order.
function sortedResults(results) {
  const mine = myQueries();
  const pinned = (list) => [...list.filter((item) => mine.has(item.query)), ...list.filter((item) => !mine.has(item.query))];
  return pinned(sortedByOrder(results));
}

function sortedByOrder(results) {
  const position = new Map((state?.watchList || []).map((query, index) => [query, index]));
  const byAdded = (a, b) => (position.get(a.query) ?? Infinity) - (position.get(b.query) ?? Infinity);
  const sorted = [...results];
  switch (sortOrder()) {
    case 'recent': return sorted.sort((a, b) => byAdded(b, a));
    case 'name': return sorted.sort((a, b) => nameCollator.compare(a.name, b.name) || byAdded(a, b));
    // People whose info never changed follow, newest addition first.
    case 'changed': return sorted.sort((a, b) => (b.changedAt || '').localeCompare(a.changedAt || '') || byAdded(b, a));
    case 'custom': {
      const custom = new Map(customOrder().map((query, index) => [query, index]));
      return sorted.sort((a, b) => (custom.get(a.query) ?? Infinity) - (custom.get(b.query) ?? Infinity));
    }
    default: return sorted.sort(byAdded);
  }
}

// The order the user arranged by hand (`state.customOrder`). People added since
// follow at the end, in the order they were added.
function customOrder() {
  const watchList = state?.watchList || [];
  const saved = (state?.customOrder || []).filter((query) => watchList.includes(query));
  return [...saved, ...watchList.filter((query) => !saved.includes(query))];
}

function isCollapsed(query) {
  return (state?.collapsed || []).includes(query);
}

const CHEVRON_RIGHT = '<svg class="row-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';

function renderResults() {
  const results = state?.results || [];
  elements.listToolbar.hidden = results.length < 2;
  elements.sortSelect.value = sortOrder();
  elements.sortLabel.textContent = SORT_LABELS[sortOrder()];
  elements.reorderButton.hidden = sortOrder() !== 'custom';
  updateCollapseAllButton();
  if (!results.length) {
    elements.results.innerHTML = '<div class="empty-state">No one on your watch list yet. Tap + to add a person.</div>';
    return;
  }
  const groupByChange = sortOrder() === 'changed';
  const mine = myQueries();
  let lastGroup;
  // A group whose people were all just added then, rather than changed, says so.
  const sorted = sortedResults(results);
  const changedGroups = new Set(sorted.filter((participant) => participant.changedAt !== participant.addedAt).map((participant) => participant.changedAt || ''));
  // Each person is a grouped list: a header row, then one row per competition. Expanded,
  // every competition also lists its rounds as indented rows that open the round.
  elements.results.innerHTML = sorted.map((participant, index) => {
    const collapsed = isCollapsed(participant.query);
    const bodyId = `person-body-${index}`;
    // Sorted by change, a small line with the time of the refresh that changed them (one
    // refresh, one time) parts each group of cards from the one before. The first has none.
    const group = participant.changedAt || '';
    const separator = groupByChange && index > 0 && group !== lastGroup
      ? `<div class="change-separator" role="separator"><span>${group ? `${changedGroups.has(group) ? 'Changed' : 'Added'} ${escapeHtml(formatTime(group, true))}` : 'No changes'}</span></div>`
      : '';
    lastGroup = group;
    return `${separator}
    <article class="participant swipe-row${participant.changed ? ' is-changed' : ''}${collapsed ? ' is-collapsed' : ''}${mine.has(participant.query) ? ' is-me' : ''}" data-person="${escapeHtml(participant.query)}">
      <button class="swipe-delete" type="button" data-swipe-delete="${escapeHtml(participant.query)}" tabindex="-1" aria-hidden="true">${TRASH_ICON}</button>
      <div class="swipe-track">
      <header class="participant-header"><h2 class="participant-name"><button class="participant-toggle" type="button" aria-expanded="${!collapsed}" aria-controls="${bodyId}">${escapeHtml(participant.name)}</button>${eventTag(keyEvent(participant.query), 'participant-event')}</h2>${mine.has(participant.query) ? '<span class="you-label">You</span>' : ''}${participant.changed ? '<strong class="change-label">Changed</strong>' : ''}<span class="bib">${escapeHtml(bibLabel(participant.query))}</span><button class="remove-button" type="button" data-remove-query="${escapeHtml(participant.query)}" aria-label="Remove ${escapeHtml(participant.name)}" title="Remove person"${collapsed ? ' tabindex="-1"' : ''}>${TRASH_ICON}</button><span class="participant-chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></header>
      <div id="${bodyId}" class="participant-body panel">${renderParticipantBody(participant, collapsed)}</div>
      </div>
    </article>`;
  }).join('');
}

function setCardCollapsed(card, collapsed) {
  card.classList.toggle('is-collapsed', collapsed);
  card.querySelector('.participant-toggle').setAttribute('aria-expanded', String(!collapsed));
  // Keeps the folded rounds out of the tab order and away from screen readers.
  card.querySelectorAll('.comp-rounds').forEach((rounds) => { rounds.inert = collapsed; });
  const remove = card.querySelector('.remove-button');
  if (collapsed) remove.setAttribute('tabindex', '-1');
  else remove.removeAttribute('tabindex');
}

// Updates the cards in place (instead of re-rendering) so they animate open and shut.
function setCollapsed(queries) {
  state.collapsed = [...new Set(queries)].filter((query) => state.watchList.includes(query));
  saveState();
  elements.results.querySelectorAll('[data-person]').forEach((card) => setCardCollapsed(card, isCollapsed(card.dataset.person)));
  updateCollapseAllButton();
}

function toggleParticipant(query) {
  setCollapsed(isCollapsed(query) ? state.collapsed.filter((item) => item !== query) : [...(state.collapsed || []), query]);
}

function allCollapsed() {
  const results = state?.results || [];
  return results.length > 0 && results.every((participant) => isCollapsed(participant.query));
}

function updateCollapseAllButton() {
  elements.collapseAll.textContent = allCollapsed() ? 'Expand all' : 'Collapse all';
}

// Round IDs are unique across scoring.dance, so a round is found in whichever event has it.
function roundInfo(roundId) {
  for (const event of state?.events || []) {
    const round = (event.rounds || []).find((item) => item.id === String(roundId));
    if (round) return round;
  }
  return null;
}

function eventForRound(roundId) {
  return (state?.events || []).find((event) => (event.rounds || []).some((round) => round.id === String(roundId))) || null;
}

function renderParticipantBody(participant, collapsed) {
  const competitions = (participant.competitions || []).map((competition) => renderCompetition(competition, participant, collapsed)).join('');
  if (!participant.error) return competitions || `<p class="participant-error">${queryName(participant.query) ? 'Not found in the couples of any Strictly or routine yet. They show up here once the heat lists are public.' : 'No competition details found.'}</p>`;
  const prefix = competitions ? 'Showing cached results. ' : '';
  return `<p class="participant-error">${escapeHtml(prefix + participant.error)}</p>${competitions}`;
}

// "heat1 heat4" → "Heat 1, 4"
function heatText(heat) {
  const numbers = String(heat || '').match(/\d+/g);
  return numbers ? `Heat ${numbers.join(', ')}` : '';
}

function competitionMeta(competition) {
  return [competition.role, competition.partner && `with ${competition.partner}`].filter(Boolean).map(escapeHtml).join(' · ');
}

// A competition row (with the latest round they danced on the right); its rounds fold away.
function renderCompetition(competition, participant, collapsed) {
  // An alternate for the next round is still in the running, so that round is the one shown.
  const latest = competition.rounds.filter((round) => round.status === 'in' || round.status === 'alt').at(-1);
  // A later round that lists its dancers without them is the latest news: they are out of it.
  // Once their round has its results, its "No CB" (shown with that round's name) says so instead,
  // with their score, so it isn't taken for a result of the round they are out of.
  const noCallback = latest?.status === 'in' && hasResult(latest.result) && latest.result.kind !== 'final' && callbackOutcome(latest.result).kind === 'no-callback';
  const outOf = latest && !noCallback && competition.rounds.slice(competition.rounds.indexOf(latest) + 1).find((round) => round.status === 'out');
  let progress = '<span class="comp-progress is-out">Not in a round</span>';
  if (outOf) {
    progress = `<span class="comp-progress"><span class="comp-round">${escapeHtml(outOf.name)}</span><span class="round-result out">Out</span></span>`;
  } else if (latest) {
    // Once the round before is out, its callback says the same, with their score.
    const before = competition.rounds[competition.rounds.indexOf(latest) - 1];
    const detail = latest.status === 'alt'
      ? (hasResult(before?.result) && before.result.kind !== 'final' && callbackOutcome(before.result).kind === 'alternate' ? renderRoundResultChip(before.result) : `<span class="round-result alternate">Alt ${escapeHtml(latest.alternate)}</span>`)
      : renderRoundResultChip(latest.result) || (latest.heat ? `<span class="heat">${escapeHtml(heatText(latest.heat))}</span>` : '');
    progress = `<span class="comp-progress"><span class="comp-round">${escapeHtml(latest.name)}</span>${detail}</span>`;
  }
  const meta = competitionMeta(competition);
  // Collapsed cards show one dot per round instead of the round rows: filled for rounds they
  // made, hollow for the rest, and a medal colour for a top-5 final placement.
  const final = latest && hasResult(latest.result) && latest.result.kind === 'final' ? latest : null;
  const pips = `<span class="pips" aria-hidden="true">${competition.rounds.map((round) => `<i class="pip ${round.status}${round === final ? ` final ${placeClass(round.result.placement)}` : ''}"></i>`).join('')}</span>`;
  const rounds = competition.rounds.map((round) => {
    const label = `${competition.title} ${round.name}: ${isRoundPublished(round) ? 'show results' : 'show heat lists'}`;
    const detail = round.status === 'in' ? escapeHtml(heatText(round.heat) || 'In')
      : round.status === 'alt' ? `Alternate ${escapeHtml(round.alternate)}`
      : round.status === 'out' ? 'Out' : 'Not out yet';
    return `<li><button class="round-row round-link is-${round.status}" type="button" data-open-round="${escapeHtml(round.id || '')}" data-bib="${escapeHtml(participant.query)}" data-heat="${escapeHtml((String(round.heat || '').match(/\d+/) || [''])[0])}" aria-label="${escapeHtml(label)}"><span class="round-row-name">${escapeHtml(round.name)}</span><span class="round-row-detail">${detail}</span>${round.status === 'in' ? renderRoundResultChip(round.result) : ''}${CHEVRON_RIGHT}</button></li>`;
  }).join('');
  return `<section class="competition"><div class="comp-row"><div class="comp-main"><h3 class="competition-title">${escapeHtml(competition.title)}</h3>${meta ? `<p class="meta-line">${meta}</p>` : ''}</div>${pips}${progress}</div>${rounds ? `<div class="comp-rounds collapsible"${collapsed ? ' inert' : ''}><div><ul class="round-rows">${rounds}</ul></div></div>` : ''}</section>`;
}

function isRoundPublished(round) {
  const info = roundInfo(round.id);
  return info ? info.published : hasResult(round.result);
}

function hasResult(result) {
  return Boolean(result && !result.notFound);
}

function callbackOutcome(result) {
  if (result.unscored) return { kind: 'unscored', short: 'Not judged', long: 'Not judged' };
  const alternate = result.state.match(/^alt\s*(\d+)$/i);
  if (/^cb$/i.test(result.state)) return { kind: 'callback', short: 'CB', long: 'Callback' };
  if (alternate) return { kind: 'alternate', short: `Alt ${alternate[1]}`, long: `Alternate ${alternate[1]}` };
  return { kind: 'no-callback', short: 'No CB', long: 'No callback' };
}

function renderRoundResultChip(result) {
  if (!hasResult(result)) return '';
  // A final the judges didn't place falls through to "Not judged", like an unscored prelim.
  if (result.kind === 'final' && !result.unscored) {
    return `<span class="round-result final ${placeClass(result.placement)}">${escapeHtml(result.value)}<small> of ${result.fieldSize}</small></span>`;
  }
  const outcome = callbackOutcome(result);
  return `<span class="round-result ${outcome.kind}">${outcome.short}${result.value ? ` · Σ${escapeHtml(result.value)}` : ''}</span>`;
}

// Gold, silver and bronze for the podium, one highlight for 4th and 5th place.
function placeClass(placement) {
  const place = Number(placement);
  return place >= 1 && place <= 5 ? `place-${place}` : '';
}

function renderPlacement(value) {
  const [, number, suffix] = String(value).match(/^(\d+)\s*(\D*)$/) || [null, value, ''];
  return `${escapeHtml(number)}<sup>${escapeHtml(suffix)}</sup>`;
}

function renderResultsView() {
  const participants = sortedResults(state?.results || []);
  const blocks = participants.map(renderParticipantResults).join('');
  const empty = (state?.watchList || []).length
    ? 'No results yet. Refresh the watch list once results are published.'
    : 'Add a person to your watch list to see their results.';
  elements.resultsList.innerHTML = blocks || `<div class="empty-state">${empty}</div>`;
}

function renderParticipantResults(participant) {
  const competitions = (participant.competitions || []).filter((competition) => competition.rounds.some((round) => round.status === 'in'));
  const body = competitions.map((competition) => renderCompetitionResults(competition, participant)).join('') || '<p class="participant-error">No competition details found.</p>';
  return `<article class="participant" data-focus-key="${escapeHtml(participant.query)}">
      <header class="participant-header"><h2 class="participant-name">${escapeHtml(participant.name)}${eventTag(keyEvent(participant.query), 'participant-event')}</h2><span class="bib">${escapeHtml(bibLabel(participant.query))}</span></header>
      <div class="participant-body panel">${body}</div>
    </article>`;
}

function renderCompetitionResults(competition, participant) {
  const danced = competition.rounds.filter((round) => round.status === 'in');
  const final = danced.find((round) => hasResult(round.result) && round.result.kind === 'final');
  const partner = final?.result.partner && !competition.partner ? `with ${escapeHtml(final.result.partner)}` : '';
  const meta = [competitionMeta(competition), partner].filter(Boolean).join(' · ');
  // Newest round first, so the final (the result that matters most) leads.
  const rounds = [...danced].reverse().map((round) => renderRoundResults(round, participant, competition)).join('');
  let placement = final ? `<span class="placement ${placeClass(final.result.placement)}" aria-label="Final placement ${escapeHtml(final.result.value)} of ${final.result.fieldSize}"><span>${renderPlacement(final.result.value)}</span><small>of ${final.result.fieldSize}</small></span>` : '';
  if (final?.result.unscored) placement = renderRoundResultChip(final.result);
  // Judges are shown by initials; their full names are listed once per competition.
  const judges = new Map();
  danced.forEach((round) => (hasResult(round.result) ? round.result.judges : []).forEach((judge) => judges.set(judge.initials, judge)));
  const key = judges.size ? `<details class="judge-key"><summary>Judges</summary><p>${[...judges.values()].map((judge) => `<span><b>${judge.chief ? '♛' : ''}${escapeHtml(judge.initials)}</b> ${escapeHtml(judge.name)}${judge.chief ? ' (chief judge)' : ''}</span>`).join('')}</p></details>` : '';
  return `<section class="competition"><div class="comp-row"><div class="comp-main"><h3 class="competition-title">${escapeHtml(competition.title)}</h3>${meta ? `<p class="meta-line">${meta}</p>` : ''}</div>${placement}</div><ul class="round-rows">${rounds}</ul>${key}</section>`;
}

function renderRoundResults(round, participant, competition) {
  const result = round.result;
  let outcome = '<span class="outcome pending">No results yet</span>';
  if (result?.notFound) outcome = '<span class="outcome pending">Not in the results</span>';
  // A final's placement already leads the competition, so its row doesn't repeat it.
  else if (hasResult(result)) outcome = result.kind === 'final' ? '' : renderRoundResultChip(result);
  // The competition line already names a fixed partner (Strictly, routines).
  const partner = hasResult(result) && result.partner && result.kind !== 'final' && result.partner !== competition.partner ? ` <span class="round-row-detail">with ${escapeHtml(result.partner)}</span>` : '';
  const marks = hasResult(result) ? `<div class="judge-marks">${result.judges.map(renderJudgeScore).join('')}</div>` : '';
  const head = `<span class="round-row-name">${escapeHtml(round.name)}</span>${partner}<span class="round-row-detail">${hasResult(result) ? 'Everyone' : 'Heat lists'}</span>${outcome}`;
  const row = round.id
    ? `<button class="round-row round-link" type="button" data-open-round="${escapeHtml(round.id)}" data-bib="${escapeHtml(participant.query)}" aria-label="${escapeHtml(`${round.name}: ${hasResult(result) ? 'everyone in this round' : 'heat lists'}`)}">${head}${CHEVRON_RIGHT}</button>`
    : `<div class="round-row">${head}</div>`;
  return `<li class="round-results" data-focus-key="${escapeHtml(`${participant.query}:${round.id}`)}">${row}${marks}</li>`;
}

function judgeScoreKind(score) {
  if (/^yes$/i.test(score)) return 'yes';
  if (/^no$/i.test(score)) return 'no';
  if (/^alt/i.test(score)) return 'alt';
  return score ? 'rank' : 'empty';
}

// One compact mark per judge: initials, then their score (full name on hover and in the Judges list).
function renderJudgeScore(judge) {
  const kind = judgeScoreKind(judge.score);
  const score = judge.score ? `${judge.tiebreak ? '<span aria-label="Tie-break score">⚖</span>' : ''}${escapeHtml(judge.score)}` : '–';
  return `<span class="judge-mark${judge.chief ? ' chief' : ''}" title="${escapeHtml(`${judge.name}${judge.chief ? ' (chief judge)' : ''}`)}"><abbr title="${escapeHtml(judge.name)}">${judge.chief ? '♛' : ''}${escapeHtml(judge.initials)}</abbr><b class="mark ${kind}">${score}</b></span>`;
}

function hasAnyResults() {
  return (state?.results || []).some((participant) => (participant.competitions || []).some((competition) => competition.rounds.some((round) => hasResult(round.result))));
}

function renderAll() {
  renderResults();
  // Judges' scores are shown per watched person, so there is nothing to open until someone is added.
  const hasPeople = (state?.watchList || []).length > 0;
  elements.showResults.hidden = !(hasPeople && ((state?.events || []).some((event) => event.resultsAvailable) || hasAnyResults()));
  elements.roundsTabLabel.textContent = roundsTitleText();
  if (state) elements.eventLabel.textContent = eventLabelText();
  if (elements.eventsDialog.open) renderEventsDialog();
  if (!elements.resultsView.hidden) renderResultsView();
  if (!elements.roundsView.hidden) renderRoundsView();
  if (!elements.favouritesView.hidden) renderFavourites();
}

function formatTime(value, short = false) {
  const date = new Date(value);
  const isToday = date.toDateString() === new Date().toDateString();
  // Browsers pick 12/24-hour from the language (en-US → AM/PM) and can't see the phone's
  // 24-hour setting, so force a 24-hour clock.
  const options = isToday
    ? { hour: '2-digit', minute: '2-digit', ...(short ? {} : { second: '2-digit' }), hourCycle: 'h23' }
    : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

let addTab = 'bib';
let rosterLoading = false;
let rosterError = '';
let rosterIndex = { rosters: [], entries: [] };
const MAX_SUGGESTIONS = 8;

function openAddDialog() {
  elements.personQuery.value = '';
  elements.nameQuery.value = '';
  rosterError = '';
  setAddNote('');
  renderRosterStatus();
  renderNameSuggestions();
  elements.addDialog.showModal();
  selectAddTab(addTab);
}

function selectAddTab(tab) {
  addTab = tab;
  elements.addTabs.forEach((button) => button.setAttribute('aria-selected', String(button.dataset.tab === tab)));
  elements.addForm.hidden = tab !== 'bib';
  elements.nameForm.hidden = tab !== 'name';
  if (tab === 'bib') elements.personQuery.focus();
  else (loadedRosters().length ? elements.nameQuery : elements.rosterButton).focus();
}

function setAddNote(message) {
  elements.addFormNote.textContent = message;
  elements.addFormNote.hidden = !message;
}

// Whether a watch list entry already stands for this person at their event. Name entries compare
// as names, so a competitor list reloaded with other spacing or accents doesn't add them twice,
// nor add someone by name whose bib is watched. (A competitor list never has a person without a
// bib who shares a name with someone with one, unless it was loaded before they got their bib.)
function isWatched(key, personName = '') {
  const eventId = keyEvent(key);
  const sameEvent = state.watchList.filter((item) => keyEvent(item) === eventId);
  if (sameEvent.includes(key)) return true;
  const name = queryName(key) || personName;
  if (!name) return false;
  // Someone with a bib is watched by name until the next refresh switches the entry.
  if (!queryName(key)) return sameEvent.some((item) => queryName(item) && personKey(queryName(item)) === personKey(name));
  const nameOf = (item) => queryName(item) || state.results?.find((result) => result.query === item)?.name || '';
  return sameEvent.some((item) => personKey(nameOf(item)) === personKey(name));
}

function addToWatchList(key) {
  elements.addDialog.close();
  if (!key) return;
  if (isWatched(key)) {
    setStatus(`${queryName(key) || bibLabel(key)} is already on your watch list.`);
    return;
  }
  state.watchList.push(key);
  saveState();
  openDashboard();
  refreshResults();
}

// With one event a bib is added straight away (a wrong one shows as an error on its card). With
// more, the bib is looked up at each: it is added for the event that has it, and if several do,
// the user picks, seeing who it is at each.
let bibLookup = 0;

async function addBib(bib) {
  if (!bib) return;
  if (!hasManyEvents()) {
    addToWatchList(watchKey(state.events[0].eventId, bib));
    return;
  }
  const lookup = ++bibLookup;
  const current = state;
  setAddNote('');
  setBibLookupBusy(true);
  const lookups = await Promise.all(current.events.map(async (event) => {
    try {
      const info = await dataSource().participant(event.eventId, bib);
      return { event, name: cleanName(info?.name) || `Bib ${bib}` };
    } catch (error) {
      return error.kind === 'notFound' ? null : { event, error };
    }
  }));
  if (lookup !== bibLookup) return;
  setBibLookupBusy(false);
  if (state !== current || !elements.addDialog.open) return;
  const found = lookups.filter((item) => item && !item.error);
  const failed = lookups.filter((item) => item?.error);
  // Only added without asking when every event answered: the bib may be someone at an event
  // that couldn't be checked.
  if (found.length === 1 && !failed.length) {
    addToWatchList(watchKey(found[0].event.eventId, bib));
    return;
  }
  if (found.length) {
    elements.addDialog.close();
    openChooseEventDialog(bib, found, failed);
    return;
  }
  if (failed.length) {
    setAddNote(`Could not look up bib ${bib} at ${failed.map((item) => eventTitleOf(item.event)).join(' and ')}. ${failed[0].error.message}`);
    return;
  }
  setAddNote(`Bib ${bib} isn't registered at ${current.events.length === 2 ? 'either event' : 'any of your events'}.`);
}

function setBibLookupBusy(busy) {
  elements.addBibSubmit.disabled = busy;
  elements.addBibSubmit.classList.toggle('is-loading', busy);
  elements.addBibSubmit.textContent = busy ? 'Looking up…' : 'Add person';
}

// `failed`: events where the bib couldn't be looked up.
function openChooseEventDialog(bib, found, failed = []) {
  elements.chooseEventEyebrow.textContent = `BIB ${bib}`;
  const where = found.length === 1 ? `at ${eventTitleOf(found[0].event)}` : `at ${found.length === state.events.length && found.length === 2 ? 'both events' : `${found.length} of your events`}`;
  const unchecked = failed.length ? ` Could not check ${failed.map((item) => eventTitleOf(item.event)).join(' and ')}: ${failed[0].error.message}` : '';
  elements.chooseEventCopy.textContent = found.length === 1
    ? `Bib ${bib} is ${found[0].name} ${where}.${unchecked} Add them anyway?`
    : `Bib ${bib} is taken ${where}. Pick the person you want to watch.${unchecked}`;
  elements.chooseEventList.innerHTML = found.map(({ event, name }) => {
    const key = watchKey(event.eventId, bib);
    const tracked = isWatched(key, name);
    return `<button class="suggestion choice" type="button" data-query="${escapeHtml(key)}"${tracked ? ' disabled' : ''}><span class="suggestion-name">${escapeHtml(name)}${eventTag(event.eventId, 'suggestion-event')}</span>${tracked ? '<span class="suggestion-tag">On list</span>' : ''}<span class="suggestion-bib">#${escapeHtml(bib)}</span></button>`;
  }).join('');
  elements.chooseEventDialog.showModal();
}

// What competitor lists loaded before any start list was public leave out: past the search's
// first 100 people (or whoever letter searches that failed would have found), or everyone for a
// source without a search (fetchRoster). With the API, `hint` points to "Find everyone" while
// it is off.
function partialRosterText(events, many, included, nobody, hint = false) {
  const partial = events.filter((event) => event.roster.partial);
  if (!partial.length) return '';
  const where = many ? ` at ${partial.map(eventTitleOf).join(' and ')}` : '';
  let what;
  if (partial.every((event) => event.roster.searched === false)) what = nobody;
  else if (partial.every((event) => event.roster.swept)) what = 'some registered people may be missing';
  else what = `only the first ${ROSTER_SEARCH_LIMIT} registered people ${included}`;
  const more = hint && !fullRosterEnabled() && partial.some((event) => event.roster.searched !== false)
    ? ' Turn on Find everyone in Settings to load the rest.' : '';
  return ` No start lists are public yet${where}, so ${what}.${more}`;
}

// Events whose competitor list came back empty although it was searched: no one is registered
// on scoring.dance yet (the organisers enter them later). A list read without a search is
// partialRosterText's to explain.
function emptyRosterText(events, many) {
  const empty = events.filter((event) => !event.roster.people.length && !event.roster.partial);
  if (!empty.length) return '';
  return ` No one is registered yet${many ? ` at ${empty.map(eventTitleOf).join(' and ')}` : ''}.`;
}

function loadedRosters() {
  return (state?.events || []).filter((event) => event.roster);
}

function renderRosterStatus() {
  const events = state?.events || [];
  const loaded = loadedRosters();
  const missing = events.filter((event) => !event.roster);
  elements.rosterButton.disabled = rosterLoading;
  elements.rosterButton.classList.toggle('is-loading', rosterLoading);
  elements.rosterButtonLabel.textContent = rosterLoading ? 'Loading…' : loaded.length ? 'Reload' : 'Load competitor list';
  elements.nameSearch.hidden = !loaded.length;
  let copy;
  if (rosterLoading) copy = 'Loading the name and bib of everyone competing from scoring.dance…';
  else if (loaded.length) {
    const count = loaded.reduce((sum, event) => sum + event.roster.people.length, 0);
    const oldest = loaded.map((event) => event.roster.fetchedAt).sort()[0];
    // Only the events where someone was found count; emptyRosterText names the others.
    const listed = loaded.filter((event) => event.roster.people.length);
    copy = `${count} competitor${count === 1 ? '' : 's'}${events.length > 1 && listed.length ? ` at ${listed.length === 1 ? eventTitleOf(listed[0]) : `${listed.length} events`}` : ''} · loaded ${formatTime(oldest)}.`;
    copy += emptyRosterText(loaded, events.length > 1);
    copy += partialRosterText(loaded, events.length > 1, 'are included', 'no one is listed until they are', true);
    // A list read without a search has only the start lists that are out, which can be some of them.
    if (loaded.some((event) => event.roster.searched === false && !event.roster.partial && !event.roster.complete)) copy += ' Someone missing? They show up once their start lists are out.';
    if (missing.length) copy += ` Reload to add ${missing.map(eventTitleOf).join(' and ')}.`;
  } else {
    copy = `Load everyone's name and bib from scoring.dance to search by name${events.length > 1 ? ' at all your events' : ''}.`;
    if (!dataSource().capabilities.search) copy += ' People show up once their start lists are out.';
  }
  elements.rosterCopy.textContent = rosterError ? `${rosterError} ${loaded.length ? 'The list loaded earlier is still used.' : ''}`.trim() : copy;
  elements.rosterCopy.classList.toggle('is-error', Boolean(rosterError));
  renderFavouritesBanner();
}

// The add dialog and bulk add share one request; a second caller waits for the first.
let rosterRequest = null;

function loadRoster() {
  if (!state) return Promise.resolve();
  if (!rosterRequest) rosterRequest = fetchAndStoreRoster().finally(() => { rosterRequest = null; });
  return rosterRequest;
}

// Loads the competitor list of every event at once.
async function fetchAndStoreRoster() {
  const current = state;
  const events = [...current.events];
  rosterLoading = true;
  rosterError = '';
  renderRosterStatus();
  try {
    const settled = await Promise.allSettled(events.map((event) => fetchRoster(event.eventId)));
    if (state !== current) return;
    const failed = [];
    settled.forEach((item, index) => {
      if (item.status === 'fulfilled') events[index].roster = item.value;
      else failed.push([events[index], item.reason]);
    });
    saveState();
    if (failed.length) {
      const where = events.length > 1 ? ` of ${failed.map(([event]) => eventTitleOf(event)).join(' and ')}` : '';
      rosterError = `Could not load the competitor list${where}. ${failed[0][1].message}`;
    }
  } finally {
    rosterLoading = false;
    if (state) {
      renderRosterStatus();
      renderNameSuggestions();
      if (loadedRosters().length && elements.addDialog.open && addTab === 'name') elements.nameQuery.focus();
      if (elements.bulkDialog.open) renderBulkDialog();
    }
  }
}

// Names are searched without accents or case, so "lukasz" finds "Łukasz".
function searchKey(text) {
  return String(text || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/ß/g, 'ss');
}

// The search key of a name plus, for each key character, where it came from in the name,
// so a match in the key can be highlighted in the original spelling.
function indexName(name) {
  let key = '';
  const starts = [];
  const ends = [];
  let position = 0;
  for (const character of name) {
    const part = searchKey(character);
    for (let index = 0; index < part.length; index += 1) {
      starts.push(position);
      ends.push(position + character.length);
    }
    key += part;
    position += character.length;
  }
  return { key, starts, ends };
}

// What adding a competitor puts on the watch list: their bib, or their name if they have none,
// at the event whose competitor list they come from.
function rosterQuery(person) {
  return watchKey(person.eventId, person.bib || nameQuery(person.name));
}

// Everyone on the loaded competitor lists, each with the event they compete at.
function rosterPeople(event) {
  return (event.roster?.people || []).map((person) => ({ ...person, eventId: event.eventId }));
}

function rosterEntries() {
  const rosters = (state?.events || []).map((event) => event.roster || null);
  if (rosters.length !== rosterIndex.rosters.length || rosters.some((roster, index) => roster !== rosterIndex.rosters[index])) {
    rosterIndex = { rosters, entries: (state?.events || []).flatMap(rosterPeople).map((person) => ({ ...person, ...indexName(person.name) })) };
  }
  return rosterIndex.entries;
}

function isWordStart(key, index) {
  return index === 0 || !/[\p{L}\p{N}]/u.test(key[index - 1]);
}

// Every typed word has to appear somewhere in the name; names where the words start
// a first or last name come first.
function matchRoster(query) {
  const words = searchKey(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return [];
  return rosterEntries().map((entry) => {
    let wordStarts = 0;
    const ranges = [];
    for (const word of words) {
      const first = entry.key.indexOf(word);
      if (first < 0) return null;
      let index = first;
      while (index >= 0 && !isWordStart(entry.key, index)) index = entry.key.indexOf(word, index + 1);
      if (index >= 0) wordStarts += 1;
      else index = first;
      ranges.push([entry.starts[index], entry.ends[index + word.length - 1]]);
    }
    return { entry, wordStarts, ranges };
  }).filter(Boolean).sort((a, b) => b.wordStarts - a.wordStarts || a.entry.name.localeCompare(b.entry.name));
}

function highlightName(name, ranges) {
  const merged = [...ranges].sort((a, b) => a[0] - b[0]).reduce((list, range) => {
    const last = list[list.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else list.push([...range]);
    return list;
  }, []);
  let html = '';
  let position = 0;
  for (const [start, end] of merged) {
    html += `${escapeHtml(name.slice(position, start))}<mark>${escapeHtml(name.slice(start, end))}</mark>`;
    position = end;
  }
  return html + escapeHtml(name.slice(position));
}

function renderNameSuggestions() {
  const query = elements.nameQuery.value.trim();
  const hasRoster = loadedRosters().length > 0;
  if (!hasRoster || !query) {
    elements.nameSuggestions.innerHTML = '';
    return;
  }
  const matches = matchRoster(query);
  if (!matches.length) {
    elements.nameSuggestions.innerHTML = `<p class="suggestions-empty">No competitor matches “${escapeHtml(query)}”.</p>`;
    return;
  }
  const more = matches.length - MAX_SUGGESTIONS;
  elements.nameSuggestions.innerHTML = matches.slice(0, MAX_SUGGESTIONS).map(({ entry, ranges }) => {
    const key = rosterQuery(entry);
    const tracked = isWatched(key, entry.name);
    return `<button class="suggestion" type="button" data-query="${escapeHtml(key)}"><span class="suggestion-name">${highlightName(entry.name, ranges)}${eventTag(entry.eventId, 'suggestion-event')}</span>${tracked ? '<span class="suggestion-tag">On list</span>' : ''}<span class="suggestion-bib">${entry.bib ? `#${escapeHtml(entry.bib)}` : 'No bib'}</span></button>`;
  }).join('') + (more > 0 ? `<p class="suggestions-empty">${more} more. Keep typing to narrow it down.</p>` : '');
}

let liveEventsRequest = 0;

async function loadLiveEvents() {
  const request = ++liveEventsRequest;
  const adding = Boolean(state);
  elements.liveEvents.innerHTML = '<p class="live-events-note is-loading">Loading current events…</p>';
  let markup;
  try {
    const events = await fetchLiveEvents();
    markup = events.length
      ? events.map((event) => renderLiveEvent(event, adding && Boolean(eventOf(event.id)))).join('')
      : '<p class="live-events-note">No events have lists open right now.</p>';
  } catch (error) {
    // An event ID gets nowhere either while the API turns the key away.
    markup = `<p class="live-events-note">Could not load current events from scoring.dance. ${isAccountError(error) ? escapeHtml(error.message) : 'You can still enter an event ID below.'}</p>`;
  }
  if (request === liveEventsRequest) elements.liveEvents.innerHTML = markup;
}

// `tracked`: the event is already on the watch list (when adding another one).
function renderLiveEvent(event, tracked = false) {
  const meta = [event.dates, event.place].filter(Boolean).map(escapeHtml).join(' · ');
  return `<button class="live-event" type="button" data-event-id="${escapeHtml(event.id)}" data-event-title="${escapeHtml(event.name)}"${tracked ? ' disabled' : ''}>
      <span class="live-event-copy"><strong class="live-event-name">${escapeHtml(event.name)}</strong><span class="live-event-meta">${meta ? `${meta} · ` : ''}#${escapeHtml(event.id)}</span></span>
      ${tracked ? '<span class="live-event-tag">Tracking</span>' : '<span class="live-event-arrow" aria-hidden="true">→</span>'}
    </button>`;
}

function newEvent(eventId, eventTitle) {
  return { eventId: String(eventId), eventTitle, rounds: null, roundsFetchedAt: null, roundCache: {}, coupleLists: {}, roster: null, resultsAvailable: false };
}

// The first event starts the watch list; any later one joins it.
function startEvent(eventId, eventTitle) {
  pendingEvent = null;
  if (!state) {
    state = { version: 2, events: [newEvent(eventId, eventTitle)], watchList: [], results: [], fetchedAt: null, changedCount: 0 };
    saveState();
    openDashboard();
    window.scrollTo(0, 0);
    return;
  }
  const known = eventOf(eventId);
  if (!known) {
    state.events.push(newEvent(eventId, eventTitle));
    saveState();
  }
  const message = known
    ? `You already track ${eventTitleOf(known)}.`
    : `Now tracking ${eventTitle || `event #${eventId}`} as well. Tap + to add people there.`;
  const done = () => {
    window.scrollTo(0, 0);
    setStatus(message, 'info', currentPage() === 'rounds' ? elements.roundsStatus : elements.status);
  };
  // Back to the page the event was added from, so the picker leaves no step in the history.
  if (currentPage() === 'add-event' && history.state?.from) {
    window.addEventListener('popstate', done, { once: true });
    history.back();
    return;
  }
  history.replaceState(null, '', `${location.pathname}${location.search}`);
  route();
  done();
}

// `adding`: picking another event for an existing watch list, rather than the first one.
function openSetup(adding = false) {
  eventLookup += 1;
  showView('setup', adding ? null : 'setup');
  elements.setup.classList.toggle('is-adding', adding);
  elements.setupBack.hidden = !adding;
  elements.setupEyebrow.textContent = adding ? 'ADD AN EVENT' : 'CompTracker';
  elements.setupTitle.textContent = adding ? 'Track another event.' : 'Keep an eye on your friends.';
  elements.setupLede.textContent = adding
    ? 'Its people join the same watch list, and one refresh updates everything.'
    : 'Save an event once, then pull the latest results whenever you need them.';
  elements.eventPreviewCopy.textContent = adding
    ? "Add this event's people to the same watch list."
    : elements.eventPreviewCopy.dataset.defaultText || elements.eventPreviewCopy.textContent;
  setStatus('', 'info', elements.setupStatus);
  loadLiveEvents();
  if (!adding) offerApiKeyToast();
}
elements.eventPreviewCopy.dataset.defaultText = elements.eventPreviewCopy.textContent;
elements.setupBack.addEventListener('click', () => goBack());

elements.liveEvents.addEventListener('click', (event) => {
  const button = event.target.closest('[data-event-id]');
  if (button && !button.disabled) startEvent(button.dataset.eventId, button.dataset.eventTitle);
});

// Leaving the setup page (or opening it again) drops an event lookup still under way.
let eventLookup = 0;

elements.setupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const lookup = ++eventLookup;
  const stale = () => lookup !== eventLookup || elements.setup.hidden;
  // "0393" is event 393, not another one.
  const eventId = normalizeQuery(elements.eventId.value).replace(/^0+(?=\d)/, '');
  elements.findEventButton.disabled = true;
  elements.findEventButton.classList.add('is-loading');
  elements.findEventLabel.textContent = 'Finding event...';
  setStatus('Finding event…', 'info', elements.setupStatus);
  try {
    const eventTitle = await fetchEvent(eventId);
    if (stale()) return;
    pendingEvent = { eventId, eventTitle };
    elements.eventPreviewTitle.textContent = pendingEvent.eventTitle;
    setStatus('', 'info', elements.setupStatus);
    elements.eventPreviewDialog.showModal();
  } catch (error) {
    if (stale()) return;
    pendingEvent = null;
    setStatus(`Could not find that event. ${error.message}`, 'error', elements.setupStatus);
  } finally {
    elements.findEventButton.disabled = false;
    elements.findEventButton.classList.remove('is-loading');
    elements.findEventLabel.textContent = 'Find event';
  }
});

elements.personQuery.addEventListener('input', keepDigitsOnly);
elements.continueButton.addEventListener('click', () => {
  if (!pendingEvent) return;
  const { eventId, eventTitle } = pendingEvent;
  elements.eventPreviewDialog.close();
  startEvent(eventId, eventTitle);
});
elements.eventPreviewDialog.addEventListener('close', () => elements.eventId.focus());
elements.eventIdHelp.addEventListener('click', () => elements.eventIdDialog.showModal());

elements.refresh.addEventListener('click', refreshResults);
elements.addButton.addEventListener('click', openAddDialog);
elements.closeAddDialog.addEventListener('click', () => elements.addDialog.close());
function removePerson(query) {
  if (!state) return;
  const name = personName(query);
  removeKeys((key) => key === query);
  saveState();
  renderAll();
  setStatus(`${name} removed from the watch list.`);
}

function removeKeys(matches) {
  const keep = (key) => !matches(key);
  state.watchList = state.watchList.filter(keep);
  state.results = (state.results || []).filter((result) => keep(result.query));
  state.collapsed = (state.collapsed || []).filter(keep);
  if (state.customOrder) state.customOrder = state.customOrder.filter(keep);
}

// Removing the last event is the same as resetting.
function removeEvent(eventId) {
  if (!state) return;
  if (state.events.length <= 1) {
    resetEverything();
    return;
  }
  const event = eventOf(eventId);
  removeKeys((key) => keyEvent(key) === String(eventId));
  state.events = state.events.filter((item) => item !== event);
  if (state.roundsEventId === String(eventId)) delete state.roundsEventId;
  saveState();
  if (elements.eventsDialog.open) renderEventsDialog();
  route();
  setStatus(`${eventTitleOf(event)} removed.`, 'info', currentPage() === 'rounds' ? elements.roundsStatus : elements.status);
}

function resetEverything() {
  localStorage.removeItem(STORAGE_KEY);
  clearTimeout(changedIndicatorTimer);
  state = null;
  pendingEvent = null;
  elements.eventsDialog.close();
  elements.setupForm.reset();
  elements.eventPreviewTitle.textContent = '';
  if (location.hash) history.replaceState(null, '', `${location.pathname}${location.search}`);
  openSetup();
}

function eventPeopleCount(eventId) {
  return state.watchList.filter((key) => keyEvent(key) === String(eventId)).length;
}

function renderEventsDialog() {
  if (!state) return;
  const many = state.events.length > 1;
  elements.eventsCopy.textContent = many
    ? 'Everyone you watch at these events shares one list and one refresh.'
    : 'Add another event to watch people there in the same list.';
  elements.eventsList.innerHTML = state.events.map((event) => {
    const count = eventPeopleCount(event.eventId);
    return `<li class="events-row"><i class="event-dot" style="--event-color: ${eventColor(event.eventId)}"></i><span class="events-row-copy"><strong>${escapeHtml(eventTitleOf(event))}</strong><span>#${escapeHtml(event.eventId)} · ${count} ${count === 1 ? 'person' : 'people'}</span></span>${many ? `<button class="icon-button events-remove" type="button" data-remove-event="${escapeHtml(event.eventId)}" aria-label="Remove ${escapeHtml(eventTitleOf(event))}">${TRASH_ICON}</button>` : ''}</li>`;
  }).join('');
}

function openEventsDialog() {
  renderEventsDialog();
  elements.eventsDialog.showModal();
}

function openConfirm(title, copy, action) {
  elements.confirmTitle.textContent = title;
  elements.confirmCopy.textContent = copy;
  elements.confirmAction.textContent = action;
  elements.confirmDialog.showModal();
}

elements.results.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-query]');
  if (!removeButton) {
    // A click anywhere on a card opens or closes it, except on the round rows (they open the
    // round) and other links; the name button is the keyboard control.
    const card = event.target.closest('[data-person]');
    if (!card || event.target.closest('[data-swipe-delete], [data-open-round], a')) return;
    toggleParticipant(card.dataset.person);
    return;
  }
  const query = removeButton.dataset.removeQuery;
  const name = personName(query);
  pendingRemoval = query;
  pendingSignOut = false;
  pendingEventRemoval = null;
  openConfirm(`Remove ${name}?`, 'This removes the person and their cached results from the watch list.', 'Remove person');
});
elements.sortSelect.addEventListener('change', () => {
  const next = elements.sortSelect.value;
  // The first custom order starts from the order on screen, so picking Custom after A–Z means
  // tweaking the alphabetical list rather than starting over. The editor opens straight away.
  const firstCustom = next === 'custom' && state && !state.customOrder;
  if (firstCustom) {
    state.customOrder = sortedResults(state.results || []).map((participant) => participant.query);
    state.customOrder = customOrder();
    saveState();
  }
  prefs.sort = next;
  savePrefs();
  renderAll();
  if (firstCustom && state.watchList.length > 1) openReorderDialog();
});
elements.reorderButton.addEventListener('click', openReorderDialog);
elements.collapseAll.addEventListener('click', () => {
  setCollapsed(allCollapsed() ? [] : (state.results || []).map((participant) => participant.query));
});
elements.addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addBib(normalizeQuery(elements.personQuery.value));
});
elements.personQuery.addEventListener('input', () => setAddNote(''));
elements.addDialog.addEventListener('close', () => {
  bibLookup += 1;
  setBibLookupBusy(false);
});
elements.closeChooseEventDialog.addEventListener('click', () => elements.chooseEventDialog.close());
elements.chooseEventList.addEventListener('click', (event) => {
  const choice = event.target.closest('[data-query]');
  if (!choice || choice.disabled) return;
  elements.chooseEventDialog.close();
  addToWatchList(choice.dataset.query);
});
elements.addTabs.forEach((tab) => tab.addEventListener('click', () => selectAddTab(tab.dataset.tab)));
elements.rosterButton.addEventListener('click', loadRoster);
elements.nameQuery.addEventListener('input', renderNameSuggestions);
elements.nameSuggestions.addEventListener('click', (event) => {
  const suggestion = event.target.closest('[data-query]');
  if (suggestion) addToWatchList(suggestion.dataset.query);
});
// The keyboard's Go/Enter key picks the top suggestion.
elements.nameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const first = elements.nameSuggestions.querySelector('[data-query]');
  if (first) addToWatchList(first.dataset.query);
});
elements.eventsButtons.forEach((button) => button.addEventListener('click', openEventsDialog));
elements.closeEventsDialog.addEventListener('click', () => elements.eventsDialog.close());
elements.addEventButton.addEventListener('click', () => {
  elements.eventsDialog.close();
  navigate('#add-event', currentPage() === 'rounds' ? 'rounds' : 'dashboard');
});
elements.resetAllButton.addEventListener('click', () => {
  pendingRemoval = null;
  pendingSignOut = false;
  pendingEventRemoval = null;
  openConfirm('Reset everything?', `This removes the saved event${state?.events.length > 1 ? 's' : ''}, watch list, and cached results from this device.`, 'Reset everything');
});
elements.eventsList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-event]');
  if (!button) return;
  const target = eventOf(button.dataset.removeEvent);
  if (!target) return;
  const count = eventPeopleCount(target.eventId);
  pendingRemoval = null;
  pendingSignOut = false;
  pendingEventRemoval = target.eventId;
  openConfirm(`Remove ${eventTitleOf(target)}?`, count
    ? `This removes the event and the ${count === 1 ? 'person' : `${count} people`} you watch there.`
    : 'This removes the event from your watch list.', 'Remove event');
});
elements.closeConfirmDialog.addEventListener('click', () => elements.confirmDialog.close());
elements.confirmForm.addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'confirm') return;
  if (pendingSignOut) {
    pendingSignOut = false;
    elements.confirmDialog.close();
    forgetFavourites();
    return;
  }
  if (pendingRemoval) {
    removePerson(pendingRemoval);
    pendingRemoval = null;
    elements.confirmDialog.close();
    return;
  }
  if (pendingEventRemoval) {
    const eventId = pendingEventRemoval;
    pendingEventRemoval = null;
    elements.confirmDialog.close();
    removeEvent(eventId);
    return;
  }
  elements.confirmDialog.close();
  resetEverything();
});

// The nav bar's second line: the event, or with several the titles of all of them.
function eventLabelText(event = null) {
  if (event) return event.eventTitle ? `${event.eventTitle} · #${event.eventId}` : `#${event.eventId}`;
  if (!state) return '';
  return hasManyEvents() ? state.events.map(eventTitleOf).join(' + ') : eventLabelText(state.events[0]);
}

function openDashboard() {
  showView('dashboard', 'dashboard');
  elements.eventLabel.textContent = eventLabelText();
  renderAll();
  scheduleChangedIndicatorReset();
  if (state.fetchedAt) setStatus(updatedText());
}

function openResultsView(params) {
  showView('results');
  elements.resultsEventLabel.textContent = eventLabelText();
  elements.backLabel.textContent = `Back to ${backLabelText('Watch list')}`;
  renderResultsView();
  const bib = params.get('bib');
  if (bib) focusElement(elements.resultsList, params.get('round') ? `${bib}:${params.get('round')}` : bib, bib);
}

// Marks the person (or their round) the user came for and scrolls it into view.
// `fallback`: the key to mark when `key` isn't on the page (the person, for one of their rounds).
function focusElement(container, key, fallback = '') {
  const target = container.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)
    || (fallback && container.querySelector(`[data-focus-key="${CSS.escape(fallback)}"]`));
  if (!target) return;
  target.classList.add('is-focused');
  requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
}

// ---- All rounds: every round's heat lists, or its full results once published ----

const roundLoads = new Map();
const roundErrors = new Map();
// Round list requests and their errors, by event.
const roundsLoading = new Map();
const roundsErrors = new Map();
let roundsParams = new URLSearchParams();
// The person to scroll to once the round's lists have loaded.
let pendingRoundFocus = '';

function roundCompetition(name) {
  const match = name.match(/^(.*\S)\s+(\S+)$/);
  return match ? { competition: match[1], round: match[2] } : { competition: name, round: '' };
}

// The schedule's own local time ("Sat 17:10"), whatever time zone the phone is in.
function roundTime(iso) {
  const match = String(iso || '').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!match) return '';
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${match[1]}T12:00:00Z`));
  return `${weekday} ${match[2]}`;
}

// The event whose rounds the list shows: the one in the address, else the tab picked last.
function roundsEvent() {
  return eventOf(roundsParams.get('event')) || eventOf(state?.roundsEventId) || state?.events[0] || null;
}

function loadRounds(event = roundsEvent()) {
  if (!state || !event) return Promise.resolve();
  if (roundsLoading.has(event.eventId)) return roundsLoading.get(event.eventId);
  const current = state;
  roundsErrors.delete(event.eventId);
  const request = fetchEventRounds(event.eventId)
    .then((rounds) => {
      if (state !== current) return;
      event.rounds = rounds.map(slimRound);
      event.roundsFetchedAt = new Date().toISOString();
      saveState();
    })
    .catch((error) => { roundsErrors.set(event.eventId, `Could not load the rounds of ${hasManyEvents() ? eventTitleOf(event) : 'this event'}. ${error.message}`); })
    .finally(() => {
      roundsLoading.delete(event.eventId);
      setRoundsRefreshing();
      if (state === current && !elements.roundsView.hidden) {
        renderRoundsView();
        // Only once the round list is in: without it loadRoundDetail would ask for it again,
        // and a failing request would then repeat without end.
        const roundId = roundsParams.get('round');
        if (roundId && event.rounds) loadRoundDetail(roundId);
      }
    });
  roundsLoading.set(event.eventId, request);
  setRoundsRefreshing();
  return request;
}

function wantedRoundKind(roundId) {
  return roundInfo(roundId)?.published ? 'results' : 'marshal';
}

// Fetches a round's heat lists or results. Without `force`, a copy of the right kind
// already on this device is used, so opening a round does not hit scoring.dance again.
function loadRoundDetail(roundId, force = false) {
  if (!state || roundLoads.has(roundId)) return;
  const event = eventForRound(roundId) || roundsEvent();
  if (!event.rounds) {
    loadRounds(event);
    return;
  }
  const kind = wantedRoundKind(roundId);
  const cached = event.roundCache?.[roundId];
  if (!force && cached?.kind === kind) return;
  const current = state;
  roundErrors.delete(roundId);
  const request = (kind === 'results' ? fetchRoundResults(event.eventId, roundId) : fetchHeatListsToShow(event.eventId, roundId))
    .then((data) => {
      if (state !== current) return;
      event.roundCache = { ...(event.roundCache || {}), [roundId]: { kind, fetchedAt: new Date().toISOString(), data } };
      saveState();
    })
    .catch((error) => roundErrors.set(roundId, error.message))
    .finally(() => {
      roundLoads.delete(roundId);
      setRoundsRefreshing();
      if (state === current && !elements.roundsView.hidden && roundsParams.get('round') === roundId) renderRoundsView();
    });
  roundLoads.set(roundId, request);
  setRoundsRefreshing();
}

function setRoundsRefreshing() {
  const busy = Boolean(roundsLoading.size || roundLoads.size);
  elements.roundsRefresh.disabled = busy;
  elements.roundsRefresh.classList.toggle('is-loading', busy);
}

// Watched people by the rounds they dance in, for marking them in lists.
function watchedByRound() {
  const byRound = new Map();
  (state?.results || []).forEach((participant) => (participant.competitions || []).forEach((competition) => competition.rounds.forEach((round) => {
    if (round.status !== 'in' || !round.id) return;
    if (!byRound.has(round.id)) byRound.set(round.id, []);
    byRound.get(round.id).push(participant);
  })));
  return byRound;
}

// Followers in couple competitions have no bib of their own, so they are matched by name.
// Bibs only mean someone at one event, so only that event's watch list counts. The matcher
// returns the watch list key of the person.
function watchedMatcher(eventId = (eventForRound(roundsParams.get('round')) || roundsEvent())?.eventId) {
  const keys = (state?.watchList || []).filter((key) => keyEvent(key) === String(eventId));
  const bibs = new Map(keys.filter((key) => !queryName(key)).map((key) => [keyQuery(key), key]));
  const names = new Map((state?.results || []).filter((participant) => keyEvent(participant.query) === String(eventId) && participant.name !== keyQuery(participant.query)).map((participant) => [personKey(participant.name), participant.query]));
  keys.filter(queryName).forEach((key) => names.set(personKey(queryName(key)), key));
  return (person) => (person.bib && bibs.has(person.bib) ? bibs.get(person.bib) : names.get(personKey(person.name)) || '');
}

function openRoundsView(params) {
  roundsParams = params;
  const roundId = params.get('round');
  showView('rounds', roundId ? null : 'rounds');
  const event = (roundId && eventForRound(roundId)) || roundsEvent();
  elements.roundsEventLabel.textContent = roundId || !hasManyEvents() ? eventLabelText(event) : eventLabelText();
  elements.roundsBack.hidden = !roundId;
  elements.roundsBackLabel.textContent = `Back to ${backLabelText(roundsTitleText())}`;
  // In a round the nav bar's second line names the round instead of the event.
  elements.roundsEventSub.hidden = Boolean(roundId);
  setStatus('', 'info', elements.roundsStatus);
  if (!event.rounds) loadRounds(event);
  else if (roundId) loadRoundDetail(roundId);
  pendingRoundFocus = (roundId && params.get('bib')) || '';
  renderRoundsView();
}

function renderRoundsView() {
  const roundId = roundsParams.get('round');
  const event = (roundId && eventForRound(roundId)) || roundsEvent();
  setStatus(roundsErrors.get(event?.eventId) || '', 'error', elements.roundsStatus);
  // The events button sits in the nav bar of the round list only, not inside a single round.
  elements.roundsEventsButton.hidden = Boolean(roundId);
  elements.roundsEventTabs.hidden = Boolean(roundId) || !hasManyEvents();
  if (roundId) renderRoundDetail(roundId);
  else renderRoundIndex();
}

// Once results are out the round list is where people go for them, so the tab says so.
// With several events the label stays the same whichever event's rounds are shown.
function roundsTitleText() {
  const published = (state?.events || []).some((event) => (event.rounds ? event.rounds.some((round) => round.published) : event.resultsAvailable));
  return published ? 'Results' : 'All rounds';
}

function renderRoundsEventTabs(current) {
  if (!hasManyEvents()) {
    elements.roundsEventTabs.innerHTML = '';
    return;
  }
  elements.roundsEventTabs.style.setProperty('--event-count', state.events.length);
  elements.roundsEventTabs.innerHTML = state.events.map((event) => `<button class="tab event-tab" type="button" role="tab" aria-selected="${event === current}" data-event-tab="${escapeHtml(event.eventId)}"><i class="event-dot" style="--event-color: ${eventColor(event.eventId)}"></i><span>${escapeHtml(eventTitleOf(event))}</span></button>`).join('');
}

function renderRoundIndex() {
  elements.roundsTitle.textContent = roundsTitleText();
  elements.roundsTabLabel.textContent = roundsTitleText();
  elements.roundsTitle.classList.remove('is-round');
  elements.roundsSubtitle.hidden = true;
  const event = roundsEvent();
  renderRoundsEventTabs(event);
  const rounds = event.rounds || [];
  elements.roundsNote.textContent = event.roundsFetchedAt ? `Updated ${formatTime(event.roundsFetchedAt, true)} · tap a round for heats or results` : 'Tap a round for its heat lists or results';
  if (!rounds.length) {
    elements.roundsContent.innerHTML = roundsLoading.has(event.eventId)
      ? '<div class="empty-state is-loading">Loading rounds…</div>'
      : '<div class="empty-state">No rounds found for this event yet.</div>';
    return;
  }
  const watched = watchedByRound();
  const competitions = new Map();
  rounds.forEach((round) => {
    const { competition } = roundCompetition(round.name);
    if (!competitions.has(competition)) competitions.set(competition, []);
    competitions.get(competition).push(round);
  });
  elements.roundsContent.innerHTML = [...competitions].map(([competition, items]) => `<section class="group"><h2 class="group-title">${escapeHtml(competition)}</h2><ul class="round-rows panel">${items.map((round) => {
    const people = watched.get(round.id) || [];
    const kind = round.published ? '<span class="round-kind results">Results</span>' : round.heats ? `<span class="round-kind heats">${round.heats} heat${round.heats === 1 ? '' : 's'}</span>` : '<span class="round-kind pending">Not out yet</span>';
    const time = roundTime(round.start);
    return `<li><button class="round-row round-link" type="button" data-open-round="${escapeHtml(round.id)}"><span class="round-row-name">${escapeHtml(roundCompetition(round.name).round || round.name)}</span>${people.length ? `<span class="round-watch" title="${escapeHtml(people.map((person) => person.name).join(', '))}">${people.length} of yours</span>` : ''}<span class="round-row-detail">${kind}${time ? ` · <span class="round-time">${escapeHtml(time)}</span>` : ''}</span>${CHEVRON_RIGHT}</button></li>`;
  }).join('')}</ul></section>`).join('');
}

function renderRoundDetail(roundId) {
  const info = roundInfo(roundId);
  const name = info?.name || `Round #${roundId}`;
  const { competition, round } = roundCompetition(name);
  elements.roundsTitle.textContent = competition;
  elements.roundsTitle.classList.add('is-round');
  const event = eventForRound(roundId) || roundsEvent();
  const cached = event.roundCache?.[roundId];
  const kind = event.rounds ? wantedRoundKind(roundId) : cached?.kind;
  const time = roundTime(info?.start);
  elements.roundsSubtitle.innerHTML = [round && `<strong>${escapeHtml(round)}</strong>`, kind === 'results' ? 'Results' : 'Heat lists', time && escapeHtml(time)].filter(Boolean).join(' · ');
  elements.roundsSubtitle.hidden = false;
  const loading = roundLoads.has(roundId) || (!event.rounds && roundsLoading.has(event.eventId));
  const error = roundErrors.get(roundId);
  const usable = cached && (!kind || cached.kind === kind) ? cached : null;
  const noun = kind === 'results' ? 'Results' : 'Heat lists';
  elements.roundsNote.textContent = usable ? `${noun} loaded ${formatTime(usable.fetchedAt, true)} · pull down to update` : '';
  if (error) setStatus(`${error}${usable ? ' Showing the copy loaded earlier.' : ''}`, usable ? 'error' : 'info', elements.roundsStatus);
  if (!usable) {
    elements.roundsContent.innerHTML = loading
      ? `<div class="empty-state is-loading">Loading ${noun.toLowerCase()}…</div>`
      : `<div class="empty-state">${escapeHtml(error ? 'Nothing to show yet. Use ↻ to try again later.' : `No ${noun.toLowerCase()} loaded.`)}</div>`;
    return;
  }
  elements.roundsContent.innerHTML = usable.kind === 'results' ? renderRoundStandings(usable.data) : renderMarshalList(usable.data);
  if (pendingRoundFocus && !loading) {
    focusElement(elements.roundsContent, pendingRoundFocus);
    pendingRoundFocus = '';
  }
}

function personEntry(person, matchWatched) {
  const watched = matchWatched(person);
  const classes = ['lineup-person', watched && 'is-watched', person.scratched && 'is-scratched'].filter(Boolean).join(' ');
  const twice = person.twice ? `<span class="lineup-tag" title="Dances twice in this round; this is time ${escapeHtml(person.twice.replace('/', ' of '))}">${escapeHtml(person.twice)}</span>` : '';
  return { watched, html: `<span class="lineup-bib">${escapeHtml(person.bib || '')}</span><span class="lineup-name">${escapeHtml(person.name)}${person.scratched ? ' <em>scratched</em>' : ''}</span>${twice}`, classes };
}

function renderMarshalList(data) {
  const matchWatched = watchedMatcher();
  const focusBib = roundsParams.get('bib') || '';
  const heatHasWatched = (heat) => [...heat.leaders, ...heat.followers].some((person) => matchWatched(person));
  const heatHas = (heat, bib) => [...heat.leaders, ...heat.followers].some((person) => matchWatched(person) === bib);
  const requested = Number(roundsParams.get('heat'));
  const alternates = data.alternates || [];
  const isAlternate = (bib) => alternates.some((item) => [item.leader, item.follower].some((person) => person && matchWatched(person) === bib));
  // Opened for one of the alternates, the first heat is shown, with the alternates below it.
  const heat = data.heats.find((item) => item.number === requested)
    || (focusBib && !isAlternate(focusBib) && data.heats.find((item) => heatHas(item, focusBib)))
    || data.heats.find(heatHasWatched)
    || data.heats[0];
  const tabs = data.heats.length > 1 ? `<div class="tabs heat-tabs" role="tablist" aria-label="Heat">${data.heats.map((item) => `<button class="tab" type="button" role="tab" aria-selected="${item === heat}" data-heat-tab="${item.number}">Heat ${item.number}${heatHasWatched(item) ? '<span class="heat-dot" aria-label=" (your people dance here)"></span>' : ''}</button>`).join('')}</div>` : '';
  const item = (person) => {
    const entry = personEntry(person, matchWatched);
    return `<li class="${entry.classes}"${entry.watched ? ` data-focus-key="${escapeHtml(entry.watched)}"` : ''}>${entry.html}</li>`;
  };
  let body;
  if (data.couples) {
    body = `<ol class="lineup couples">${heat.leaders.map((leader, index) => {
      const follower = heat.followers[index] || { bib: '', name: '' };
      const lead = personEntry(leader, matchWatched);
      const follow = personEntry({ ...follower, bib: '' }, matchWatched);
      // When both partners are watched, the one this page was opened for is the one to scroll to.
      const watched = [lead.watched, follow.watched].find((key) => key && key === focusBib) || lead.watched || follow.watched;
      const scratched = leader.scratched || follower.scratched;
      return `<li class="lineup-person${watched ? ' is-watched' : ''}${scratched ? ' is-scratched' : ''}"${watched ? ` data-focus-key="${escapeHtml(watched)}"` : ''}><span class="lineup-bib">${escapeHtml(leader.bib)}</span><span class="lineup-name">${escapeHtml(leader.name)} <span class="lineup-amp">&amp;</span> ${escapeHtml(follower.name)}${scratched ? ' <em>scratched</em>' : ''}</span></li>`;
    }).join('')}</ol>`;
  } else {
    const column = (title, people) => `<section class="lineup-column"><h4 class="lineup-title">${title} <span>${people.length}</span></h4><ol class="lineup">${people.map(item).join('')}</ol></section>`;
    body = `<div class="lineup-columns">${column('Leaders', heat.leaders)}${column('Followers', heat.followers)}</div>`;
  }
  const twiceNote = [...heat.leaders, ...heat.followers].some((person) => person.twice) ? '<p class="field-note lineup-note">1/2 and 2/2 mark people who dance twice in this round.</p>' : '';
  const heading = `<h2 class="group-title">Heat ${heat.number}${data.heats.length > 1 ? ` <span class="of-heats">of ${data.heats.length}</span>` : ''}</h2>`;
  return `${tabs}<section class="group">${heading}<div class="panel lineup-panel">${body}</div>${twiceNote}</section>${renderAlternates(data, matchWatched, focusBib)}`;
}

// The alternates below the heats, as on the wall: whoever is first in line dances if someone
// recalled can't. Couples as a row each, everyone else in the column of their role.
function renderAlternates(data, matchWatched, focusBib) {
  const alternates = data.alternates || [];
  if (!alternates.length) return '';
  const tag = (number) => `<span class="lineup-tag">Alt ${number}</span>`;
  let body;
  if (data.couples) {
    body = `<ol class="lineup couples">${alternates.filter((entry) => entry.leader).map(({ number, leader, follower }) => {
      const lead = personEntry(leader, matchWatched);
      const follow = follower ? personEntry({ ...follower, bib: '' }, matchWatched) : {};
      const watched = [lead.watched, follow.watched].find((key) => key && key === focusBib) || lead.watched || follow.watched;
      return `<li class="lineup-person${watched ? ' is-watched' : ''}"${watched ? ` data-focus-key="${escapeHtml(watched)}"` : ''}><span class="lineup-bib">${escapeHtml(leader.bib)}</span><span class="lineup-name">${escapeHtml(leader.name)}${follower ? ` <span class="lineup-amp">&amp;</span> ${escapeHtml(follower.name)}` : ''}</span>${tag(number)}</li>`;
    }).join('')}</ol>`;
  } else {
    const column = (title, role) => {
      const people = alternates.filter((entry) => entry[role]);
      const items = people.map(({ number, [role]: person }) => {
        const entry = personEntry(person, matchWatched);
        return `<li class="${entry.classes}"${entry.watched ? ` data-focus-key="${escapeHtml(entry.watched)}"` : ''}>${entry.html}${tag(number)}</li>`;
      });
      return `<section class="lineup-column"><h4 class="lineup-title">${title} <span>${people.length}</span></h4><ol class="lineup">${items.join('')}</ol></section>`;
    };
    body = `<div class="lineup-columns">${column('Leaders', 'leader')}${column('Followers', 'follower')}</div>`;
  }
  return `<section class="group"><h2 class="group-title">Alternates</h2><div class="panel lineup-panel">${body}</div><p class="field-note lineup-note">If someone recalled can't dance, the alternates step in, in this order.</p></section>`;
}

function shortMark(value, kind) {
  if (kind === 'final') return value;
  if (/^yes$/i.test(value)) return 'Y';
  if (/^no$/i.test(value)) return 'N';
  return value.replace(/^Alt/i, 'A');
}

function renderRoundStandings(data) {
  const matchWatched = watchedMatcher();
  const focusBib = roundsParams.get('bib') || '';
  const tables = data.tables.map((table) => {
    // The chief judge's column is usually empty: it only scores to break a tie.
    const shown = table.judges.map((judge, index) => ({ ...judge, index })).filter((judge) => table.rows.some((row) => row.scores[judge.index]?.value));
    const legend = `<p class="judge-legend">${shown.map((judge) => `<abbr title="${escapeHtml(judge.name)}">${judge.chief ? '♛' : ''}${escapeHtml(judge.initials)}</abbr>`).join('<span aria-hidden="true"> · </span>')}</p>`;
    const totals = table.rows.map((row) => Number(row.result) || 0);
    const rows = table.rows.map((row, index) => {
      const partners = [matchWatched({ bib: row.bib, name: row.name }), matchWatched({ bib: row.partnerBib, name: row.partnerName })];
      const watched = partners.find((key) => key && key === focusBib) || partners[0] || partners[1];
      const rank = table.unscored ? '' : data.kind === 'final' ? row.placement || index + 1 : 1 + totals.filter((total) => total > totals[index]).length;
      const outcome = data.kind === 'final' || table.unscored
        ? ''
        : (() => { const callback = callbackOutcome(row); return `<span class="round-result ${callback.kind}">${callback.short}${row.result ? ` · Σ${escapeHtml(row.result)}` : ''}</span>`; })();
      const marks = shown.map((judge) => {
        const score = row.scores[judge.index] || { value: '' };
        const value = score.value ? shortMark(score.value, data.kind) : '–';
        return `<span class="mark ${judgeScoreKind(score.value)}${score.tiebreak ? ' tiebreak' : ''}" title="${escapeHtml(`${judge.name}: ${score.value || 'no score'}${score.tiebreak ? ' (tie-break)' : ''}`)}">${escapeHtml(value)}</span>`;
      }).join('');
      // A couple is two equal names, one per line: neither partner is the "main" one.
      const dancer = (name, bib) => `<span class="standing-name">${escapeHtml(name)}${bib ? ` <span class="standing-bib">#${escapeHtml(bib)}</span>` : ''}</span>`;
      const names = dancer(row.name, row.bib) + (row.partnerName ? dancer(row.partnerName, row.partnerBib) : '');
      const place = data.kind === 'final' ? placeClass(rank) : '';
      return `<li class="standing${watched ? ' is-watched' : ''}${place ? ` ${place}` : ''}"${watched ? ` data-focus-key="${escapeHtml(watched)}"` : ''}><span class="standing-rank">${data.kind === 'final' && rank ? renderPlacement(ordinal(rank)) : rank}</span><span class="standing-main">${names}<span class="standing-marks">${marks}</span></span>${outcome}</li>`;
    }).join('');
    const label = table.label ? `${table.label} <span class="of-heats">${table.rows.length}</span>` : `${table.rows.length} couples`;
    const note = table.unscored ? '<p class="judge-legend">Not judged in this round.</p>' : legend;
    return `<section class="group"><h2 class="group-title">${label}</h2>${note}<ol class="standings panel">${rows}</ol></section>`;
  });
  return tables.join('');
}

function backLabelText(fallback) {
  return { dashboard: 'Watch list', rounds: roundsTitleText(), results: "Judges' scores" }[history.state?.from] || fallback;
}

function currentPage() {
  return location.hash.slice(1).split('?')[0];
}

// Pages live in the URL hash (#results, #rounds?round=…) so the phone's back gesture works.
function route() {
  const [page, query = ''] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  if (!state) {
    if (page === 'favourites') openFavouritesView();
    else if (page === 'settings') openSettingsView();
    else if (elements.setup.hidden || elements.setup.classList.contains('is-adding')) openSetup();
  }
  else if (page === 'add-event') openSetup(true);
  else if (page === 'settings') openSettingsView();
  else if (page === 'results') openResultsView(params);
  else if (page === 'rounds') openRoundsView(params);
  else {
    // Favourites belongs to the home screen; during an event its address opens the watch list.
    if (page) history.replaceState(null, '', `${location.pathname}${location.search}`);
    openDashboard();
  }
}

function navigate(hash, from) {
  history.pushState({ from }, '', hash);
  route();
  if (!new URLSearchParams(hash.split('?')[1] || '').get('bib')) window.scrollTo(0, 0);
}

function pageHash(page, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return `#${page}${query ? `?${query}` : ''}`;
}

// From the watch list or results: rounds with published results jump to that person's
// scores, other rounds open the heat lists on the person's heat.
function openRoundFor(button, from) {
  const roundId = button.dataset.openRound;
  if (!roundId) return;
  const bib = button.dataset.bib || '';
  const participant = (state?.results || []).find((item) => item.query === bib);
  const round = participant?.competitions?.flatMap((competition) => competition.rounds).find((item) => item.id === roundId);
  if (from === 'dashboard' && round?.status === 'in' && isRoundPublished(round)) {
    navigate(pageHash('results', { bib, round: roundId }), from);
    return;
  }
  navigate(pageHash('rounds', { event: keyEvent(bib), round: roundId, bib, heat: button.dataset.heat }), from);
}

elements.results.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-round]');
  if (button) openRoundFor(button, 'dashboard');
});
elements.resultsList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-round]');
  if (button) openRoundFor(button, 'results');
});
elements.roundsContent.addEventListener('click', (event) => {
  const roundButton = event.target.closest('[data-open-round]');
  if (roundButton) {
    navigate(pageHash('rounds', { event: roundsEvent()?.eventId, round: roundButton.dataset.openRound }), 'rounds');
    return;
  }
  const heatTab = event.target.closest('[data-heat-tab]');
  if (heatTab) {
    const params = new URLSearchParams(roundsParams);
    params.set('heat', heatTab.dataset.heatTab);
    history.replaceState(history.state, '', `#rounds?${params}`);
    roundsParams = params;
    renderRoundsView();
  }
});
function selectViewTab(name) {
  const hashes = { rounds: '#rounds', favourites: '#favourites', settings: '#settings' };
  history.replaceState(null, '', hashes[name] || `${location.pathname}${location.search}`);
  route();
  window.scrollTo(0, 0);
}
elements.roundsEventTabs.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-event-tab]');
  if (!tab || !state || tab.getAttribute('aria-selected') === 'true') return;
  state.roundsEventId = tab.dataset.eventTab;
  saveState();
  history.replaceState(history.state, '', '#rounds');
  roundsParams = new URLSearchParams();
  // Loading starts first, so the page says it is loading rather than that there are no rounds.
  const current = roundsEvent();
  if (!current.rounds) loadRounds(current);
  renderRoundsView();
  window.scrollTo(0, 0);
});
elements.viewTabs.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-view-tab]');
  if (!tab || tab.getAttribute('aria-selected') === 'true') return;
  selectViewTab(tab.dataset.viewTab);
});
async function refreshRounds() {
  const openRound = roundsParams.get('round');
  const event = (openRound && eventForRound(openRound)) || roundsEvent();
  await loadRounds(event);
  const roundId = roundsParams.get('round');
  // While the round list can't be loaded there is no telling which kind of list to fetch.
  if (roundId && currentPage() === 'rounds' && event?.rounds) {
    loadRoundDetail(roundId, true);
    await roundLoads.get(roundId);
  }
}
elements.roundsRefresh.addEventListener('click', refreshRounds);

function goBack(fallbackHash) {
  if (history.state?.from) {
    history.back();
    return;
  }
  history.replaceState(null, '', fallbackHash || `${location.pathname}${location.search}`);
  route();
  window.scrollTo(0, 0);
}
elements.backButton.addEventListener('click', () => goBack());
elements.showResults.addEventListener('click', () => navigate('#results', 'dashboard'));
elements.roundsBack.addEventListener('click', () => goBack('#rounds'));
window.addEventListener('popstate', route);

// ---- Favourites: the dancers you follow on SwingPoints, or a list of your own ----
// SwingPoints (the WSDC points app) has no public API. This is the GraphQL API its own app
// uses; it accepts calls from any website (CORS), so CompTracker talks to it directly.
const SWINGPOINTS_URL = window.COMPTRACKER_SWINGPOINTS_URL || 'https://swingpoints-prod.herokuapp.com/graphql';
const SWINGPOINTS_CLIENT_VERSION = '8.2.0';
const SWINGPOINTS_PAGE_SIZE = 100;
const FAVOURITES_KEY = 'comptracker-favourites';
const SWINGPOINTS_LOGIN = `mutation authenticate($serviceName: String!, $params: AuthenticateParamsInput!) {
  authenticate(serviceName: $serviceName, params: $params) { tokens { accessToken } }
}`;
const SWINGPOINTS_DANCER_FIELDS = 'fullName wsdcId roles highestDivision { totalPoints division { name } }';
const SWINGPOINTS_FOLLOWED = `query FollowedDancers($first: Int, $after: String) {
  getUser { followedDancers(first: $first, after: $after) {
    pageInfo { endCursor hasNextPage }
    edges { node { ${SWINGPOINTS_DANCER_FIELDS} } }
  } }
}`;
// The dancer the account is linked to: the WSDC number set as "your profile" in the SwingPoints app.
const SWINGPOINTS_PROFILE = `query ProfileDancer { getUser { profileDancer { ${SWINGPOINTS_DANCER_FIELDS} } } }`;

// Favourites outlive the event, so they have their own record and a reset keeps them. Its `mode`
// says where they come from, one or the other, never both:
// - 'swingpoints': the `dancers` followed on SwingPoints, as of `syncedAt`, and `me`: the account's
//   own dancer, or null if it has none set. Lists saved before there was a choice are these.
// - 'local': `dancers` added here, by name or WSDC number, and `me`: the dancer set as you, or
//   null. Never empty: once neither is left, the list is removed.
// With no list, the Favourites page asks which to use.
let favourites = readFavourites();
// The way picked on that page before there is a list to save: null while choosing, then
// 'swingpoints' (signing in) or 'local' (adding the first dancer or yourself). Never saved, so leaving
// without a list asks again next time.
let favouritesChoice = null;
// The saved login's email: undefined until the vault has been read, null when there is none.
let savedLoginEmail;
let loginLookup = null;
let favouritesSync = null;
// The WSDC number being looked up for your own list, so a second Add waits for it; dropped when
// it no longer counts.
let favouritesLookup = null;

function readFavourites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVOURITES_KEY));
    if (!stored || !Array.isArray(stored.dancers)) return null;
    if (stored.mode === 'local') return stored.dancers.length || stored.me ? { ...stored, me: stored.me || null } : null;
    return { ...stored, mode: 'swingpoints' };
  } catch (error) {
    return null;
  }
}

function saveFavourites() {
  try {
    if (favourites) localStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
    else localStorage.removeItem(FAVOURITES_KEY);
  } catch (error) {
    // The list still shows until the page is closed.
  }
}

function sentence(text) {
  const trimmed = String(text || '').trim();
  return !trimmed || /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

async function swingPointsRequest(query, variables, token) {
  const headers = { 'Content-Type': 'application/json', clientVersion: SWINGPOINTS_CLIENT_VERSION };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(SWINGPOINTS_URL, { method: 'POST', headers, body: JSON.stringify({ query, variables }), cache: 'no-store' });
  } catch (error) {
    throw new Error('Could not reach SwingPoints. Check your connection and try again.');
  }
  let body;
  try {
    body = await response.json();
  } catch (error) {
    throw new Error(`SwingPoints returned error code ${response.status}.`);
  }
  if (body?.errors?.length) {
    const message = body.errors.map((item) => sentence(item.message)).filter(Boolean).join(' ');
    throw Object.assign(new Error(message || 'SwingPoints returned an error.'), { fromServer: true });
  }
  if (!response.ok) throw new Error(`SwingPoints returned error code ${response.status}.`);
  return body.data;
}

const FAVOURITE_ROLES = { leader: 'Leader', follower: 'Follower' };

function swingPointsDancer(node) {
  if (!node?.fullName) return null;
  return {
    name: cleanName(node.fullName),
    wsdcId: node.wsdcId ? String(node.wsdcId) : '',
    roles: (node.roles || []).map((role) => FAVOURITE_ROLES[String(role).toLowerCase()] || String(role)),
    division: node.highestDivision?.division?.name || '',
    points: Number.isFinite(node.highestDivision?.totalPoints) ? node.highestDivision.totalPoints : null,
  };
}

// Logs in (the password goes to SwingPoints only, over HTTPS) and reads the account's own dancer
// and every followed dancer. The access token is kept for this sync only.
async function fetchSwingPoints({ email, password }) {
  let token;
  try {
    const data = await swingPointsRequest(SWINGPOINTS_LOGIN, { serviceName: 'password', params: { user: { email }, password } });
    token = data?.authenticate?.tokens?.accessToken;
  } catch (error) {
    // SwingPoints turned the login down, as opposed to the network failing.
    if (error.fromServer) error.login = true;
    throw error;
  }
  if (!token) throw Object.assign(new Error('SwingPoints did not accept the login.'), { login: true });
  const profile = await swingPointsRequest(SWINGPOINTS_PROFILE, {}, token);
  const me = swingPointsDancer(profile?.getUser?.profileDancer);
  const dancers = [];
  let after = null;
  // A cap on pages, in case the API ever keeps saying there is more.
  for (let page = 0; page < 50; page += 1) {
    const data = await swingPointsRequest(SWINGPOINTS_FOLLOWED, { first: SWINGPOINTS_PAGE_SIZE, after }, token);
    const connection = data?.getUser?.followedDancers;
    if (!connection) throw new Error('SwingPoints did not return your followed dancers.');
    (connection.edges || []).forEach(({ node }) => {
      const dancer = swingPointsDancer(node);
      if (dancer) dancers.push(dancer);
    });
    if (!connection.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    after = connection.pageInfo.endCursor;
  }
  return { me, dancers: dancers.sort((a, b) => nameCollator.compare(a.name, b.name)) };
}

// ---- The SwingPoints login, kept encrypted on this device ----
// A web page has no keychain of its own. The login is encrypted with AES-GCM under a key the
// browser generates as non-extractable and keeps in IndexedDB: this page can use the key, but
// its bytes can never be read out, so the stored data on its own does not reveal the password.
const VAULT_DB = 'comptracker-vault';
const VAULT_STORE = 'items';
const VAULT_KEY_ITEM = 'key';
const LOGIN_ITEM = 'swingpoints-login';

function canStoreLogin() {
  return Boolean(window.isSecureContext && window.crypto?.subtle && window.indexedDB);
}

function vaultTransaction(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(VAULT_DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(VAULT_STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(VAULT_STORE, mode);
      const request = action(transaction.objectStore(VAULT_STORE));
      transaction.oncomplete = () => {
        db.close();
        resolve(request?.result);
      };
      transaction.onerror = transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

async function vaultKey() {
  const stored = await vaultTransaction('readonly', (store) => store.get(VAULT_KEY_ITEM));
  if (stored) return stored;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await vaultTransaction('readwrite', (store) => store.put(key, VAULT_KEY_ITEM));
  return key;
}

async function saveLogin(login) {
  if (!canStoreLogin()) throw new Error('No secure storage available.');
  const key = await vaultKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(login)));
  await vaultTransaction('readwrite', (store) => store.put({ iv, data }, LOGIN_ITEM));
}

async function readLogin() {
  if (!canStoreLogin()) return null;
  const [key, stored] = await Promise.all([
    vaultTransaction('readonly', (store) => store.get(VAULT_KEY_ITEM)),
    vaultTransaction('readonly', (store) => store.get(LOGIN_ITEM)),
  ]);
  if (!key || !stored) return null;
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: stored.iv }, key, stored.data);
  const login = JSON.parse(new TextDecoder().decode(plain));
  return login?.email && typeof login.password === 'string' ? login : null;
}

// Drops the key as well, so nothing encrypted under it can be read again.
async function forgetLogin() {
  if (!canStoreLogin()) return;
  await vaultTransaction('readwrite', (store) => {
    store.delete(LOGIN_ITEM);
    store.delete(VAULT_KEY_ITEM);
  });
}

function lookUpSavedLogin() {
  if (savedLoginEmail !== undefined || loginLookup) return;
  loginLookup = readLogin().catch(() => null).then((login) => {
    loginLookup = null;
    if (savedLoginEmail === undefined) savedLoginEmail = login?.email || null;
    if (!elements.favouritesView.hidden) renderFavourites();
  });
}

// ---- Favourites page ----

function openFavouritesView() {
  showView('favourites', 'favourites');
  if (!favouritesSync && !favouritesLookup) setStatus('', 'info', elements.favouritesStatus);
  lookUpSavedLogin();
  renderFavourites();
}

// Where the favourites come from: the saved list's, a saved login's, or the one being set up.
function favouritesMode() {
  if (favourites) return favourites.mode;
  if (savedLoginEmail) return 'swingpoints';
  return favouritesChoice;
}

// Names compared as their words in any order, without accents or case.
function nameWords(name) {
  return searchKey(name).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function nameKey(name) {
  return nameWords(name).sort().join(' ');
}

function renderFavourites() {
  const loginKnown = savedLoginEmail !== undefined;
  const hasLogin = Boolean(savedLoginEmail);
  const mode = favouritesMode();
  // Until the saved login has been looked up, it may yet make this SwingPoints'.
  elements.favouritesChoice.hidden = !loginKnown || Boolean(mode);
  // Back to the choice, as long as nothing has been saved yet.
  elements.favouritesBack.hidden = !mode || Boolean(favourites) || hasLogin;
  elements.favouritesSub.hidden = !mode;
  elements.favouritesSub.textContent = mode === 'local' ? 'My own list' : 'From SwingPoints';
  elements.swingPointsForm.hidden = mode !== 'swingpoints' || !loginKnown || hasLogin;
  elements.addFavourite.hidden = mode !== 'local';
  elements.favouritesRefresh.hidden = !hasLogin;
  elements.favouritesAccount.hidden = !hasLogin && !favourites;
  renderFavouritesBusy();
  if (mode === 'local') {
    renderLocalFavourites();
    return;
  }
  const dancers = followedDancers();
  elements.swingPointsSignOut.textContent = hasLogin ? 'Log out' : 'Remove';
  elements.swingPointsStorageNote.textContent = canStoreLogin()
    ? 'Your login is stored encrypted on this device only and is sent to nobody but SwingPoints.'
    : 'This browser cannot store the login securely here, so it is used for this sync only and not kept.';
  const note = [];
  if (favourites) note.push(`${dancers.length} dancer${dancers.length === 1 ? '' : 's'}`, `synced ${formatTime(favourites.syncedAt)}`);
  if (hasLogin) note.push(`signed in as ${savedLoginEmail}`);
  elements.favouritesNote.textContent = note.join(' · ');
  if (!favourites) {
    elements.favouritesList.innerHTML = hasLogin ? '<div class="empty-state">Tap ↻ to sync your favourites.</div>' : '';
    return;
  }
  const following = dancers.length
    ? `<ul class="favourites">${dancers.map((dancer) => renderFavourite(dancer)).join('')}</ul>`
    : '<div class="empty-state">You do not follow anyone on SwingPoints yet.</div>';
  // Favourites synced before the own dancer was read have no `me` at all: nothing to say until the next sync.
  if (favourites.me === undefined) {
    elements.favouritesList.innerHTML = following;
    return;
  }
  const you = favourites.me
    ? `<ul class="favourites">${renderFavourite(favourites.me)}</ul><p class="list-section-note">When you compete, add yourself from Add person → By name. Your card stays at the top of the watch list.</p>`
    : '<p class="list-section-note list-section-empty">Your SwingPoints account has no dancer profile. Set your WSDC number as your profile in the SwingPoints app, then sync again to add yourself at events.</p>';
  elements.favouritesList.innerHTML = `<h2 class="list-section-title">You</h2>${you}<h2 class="list-section-title">Following</h2>${following}`;
}

// Your own list: you, set or not, then the dancers you added.
function renderLocalFavourites() {
  const dancers = favourites?.dancers || [];
  const me = favourites?.me || null;
  elements.swingPointsSignOut.textContent = 'Remove all';
  elements.favouritesNote.textContent = `${dancers.length} dancer${dancers.length === 1 ? '' : 's'} · on this device`;
  const action = `<button class="favourite-action" type="button" data-set-me aria-label="${me ? 'Change' : 'Set'} your name or WSDC number">${me ? 'Change' : 'Set'}</button>`;
  // Not set: a dashed outline in place of the card.
  const you = me
    ? `<ul class="favourites"><li class="favourite">${favouriteContent(me)}${action}</li></ul><p class="list-section-note">When you compete, add yourself from Add person → By name. Your card stays at the top of the watch list.</p>`
    : `<div class="favourite favourite-unset"><span class="favourite-main"><span class="favourite-name">Not set</span><span class="favourite-meta">Your name or WSDC number</span></span>${action}</div><p class="list-section-note">Set yourself to add yourself at events with your favourites, and to keep your card at the top of the watch list.</p>`;
  const following = dancers.length
    ? `<ul class="favourites">${dancers.map((dancer) => renderFavourite(dancer, true)).join('')}</ul><p class="list-section-note">Swipe a dancer to the left to remove them.</p>`
    : '<div class="empty-state">Tap + to add the dancers you like to watch.</div>';
  elements.favouritesList.innerHTML = `<h2 class="list-section-title">You</h2>${you}<h2 class="list-section-title">Following</h2>${following}`;
}

function favouriteContent(dancer) {
  const roles = dancer.roles.length === 2 ? `${dancer.roles[0]} & ${dancer.roles[1].toLowerCase()}` : dancer.roles.join(', ');
  const meta = [dancer.wsdcId && `WSDC #${dancer.wsdcId}`, roles].filter(Boolean).map(escapeHtml).join(' · ');
  const points = dancer.points === null ? '' : ` <small>${escapeHtml(dancer.points)} pt${dancer.points === 1 ? '' : 's'}</small>`;
  const division = dancer.division ? `<span class="division-chip">${escapeHtml(dancer.division)}${points}</span>` : '';
  return `<span class="favourite-main"><span class="favourite-name">${escapeHtml(dancer.name)}</span>${meta ? `<span class="favourite-meta">${meta}</span>` : ''}</span><span class="favourite-tags">${division}</span>`;
}

// A favourite of your own list can be removed: swiped away on a touch screen, or with its
// trash button with a mouse or keyboard.
function renderFavourite(dancer, removable = false) {
  const content = favouriteContent(dancer);
  if (!removable) return `<li class="favourite">${content}</li>`;
  const key = escapeHtml(favouriteKey(dancer));
  return `<li class="favourite swipe-row" data-favourite="${key}"><button class="swipe-delete" type="button" data-swipe-delete tabindex="-1" aria-hidden="true">${TRASH_ICON}</button><div class="swipe-track">${content}<button class="remove-button" type="button" data-remove-favourite="${key}" aria-label="Remove ${escapeHtml(dancer.name)}" title="Remove">${TRASH_ICON}</button></div></li>`;
}

// A dancer of your own list is the same dancer as another with the same WSDC number, or, added
// by name, with the same name.
function favouriteKey(dancer) {
  return dancer.wsdcId ? `wsdc:${dancer.wsdcId}` : `name:${nameKey(dancer.name)}`;
}

function renderFavouritesBusy() {
  const looking = Boolean(favouritesLookup);
  elements.favouriteSubmit.disabled = looking;
  elements.favouriteSubmit.classList.toggle('is-loading', looking);
  elements.favouriteSubmitLabel.textContent = looking ? 'Looking up…' : favouriteDialogFor === 'me' ? 'Save' : 'Add';
  const busy = Boolean(favouritesSync);
  elements.favouritesRefresh.disabled = busy;
  elements.favouritesRefresh.classList.toggle('is-loading', busy);
  elements.swingPointsSubmit.disabled = busy;
  elements.swingPointsSubmit.classList.toggle('is-loading', busy);
  elements.swingPointsSubmitLabel.textContent = busy ? 'Signing in…' : 'Sign in and sync';
}

// One sync at a time; `newLogin` comes from the sign-in form, otherwise the saved login is used.
function syncFavourites(newLogin = null) {
  if (favouritesSync) return favouritesSync;
  favouritesSync = runFavouritesSync(newLogin).finally(() => {
    favouritesSync = null;
    renderFavouritesBusy();
  });
  renderFavouritesBusy();
  return favouritesSync;
}

function refreshFavourites() {
  return savedLoginEmail ? syncFavourites() : Promise.resolve();
}

async function runFavouritesSync(newLogin) {
  const status = (message, kind = 'info') => setStatus(message, kind, elements.favouritesStatus);
  status(newLogin ? 'Signing in to SwingPoints…' : 'Syncing favourites from SwingPoints…');
  const login = newLogin || await readLogin().catch(() => null);
  if (!login) {
    savedLoginEmail = null;
    favouritesChoice = 'swingpoints';
    renderFavourites();
    status('Sign in to SwingPoints to sync your favourites.');
    return;
  }
  let me;
  let dancers;
  try {
    ({ me, dancers } = await fetchSwingPoints(login));
  } catch (error) {
    if (error.login && !newLogin) {
      // The password was changed on SwingPoints, or the account is gone: ask for it again.
      await forgetLogin().catch(() => {});
      savedLoginEmail = null;
      favouritesChoice = 'swingpoints';
      elements.swingPointsEmail.value = login.email;
      renderFavourites();
      status(`SwingPoints did not accept the saved login: ${error.message} Please sign in again.`, 'error');
      return;
    }
    status(`${error.login ? 'Could not sign in to SwingPoints.' : 'Could not sync favourites.'} ${error.message}`, 'error');
    return;
  }
  let storageNote = '';
  if (newLogin) {
    try {
      await saveLogin(newLogin);
      savedLoginEmail = newLogin.email;
    } catch (error) {
      savedLoginEmail = null;
      storageNote = ' This browser could not store the login, so you will need to sign in again to sync next time.';
    }
    elements.swingPointsPassword.value = '';
  }
  favourites = { mode: 'swingpoints', me, dancers, syncedAt: new Date().toISOString() };
  favouritesChoice = null;
  saveFavourites();
  renderFavourites();
  const count = followedDancers().length;
  status(`Synced ${count} favourite${count === 1 ? '' : 's'} from SwingPoints.${storageNote}`);
}

// Logs out of SwingPoints, or removes your own list: either way the page asks again where
// favourites should come from.
async function forgetFavourites() {
  const local = favouritesMode() === 'local';
  await forgetLogin().catch(() => {});
  savedLoginEmail = null;
  favourites = null;
  favouritesChoice = null;
  saveFavourites();
  elements.swingPointsForm.reset();
  elements.favouriteDialog.close();
  renderFavourites();
  setStatus(local
    ? 'Your favourites were removed from this device.'
    : 'Logged out. Your SwingPoints login and favourites were removed from this device.', 'info', elements.favouritesStatus);
}

elements.swingPointsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const email = elements.swingPointsEmail.value.trim();
  const password = elements.swingPointsPassword.value;
  if (email && password) syncFavourites({ email, password });
});
elements.favouritesRefresh.addEventListener('click', refreshFavourites);
elements.swingPointsSignOut.addEventListener('click', () => {
  pendingRemoval = null;
  pendingEventRemoval = null;
  pendingSignOut = true;
  const hasLogin = Boolean(savedLoginEmail);
  if (favouritesMode() === 'local') {
    const count = favourites?.dancers.length || 0;
    const what = [count && `the ${count === 1 ? 'dancer' : `${count} dancers`} on your list`, favourites?.me && 'who you are'].filter(Boolean).join(' and ');
    openConfirm('Remove all favourites?', `This removes ${what || 'your list'} from this device. Your watch list stays as it is.`, 'Remove all');
    return;
  }
  openConfirm(hasLogin ? 'Log out of SwingPoints?' : 'Remove favourites?', hasLogin
    ? 'This deletes your saved SwingPoints login, its encryption key and your favourites from this device. Your watch list stays as it is.'
    : 'This removes the synced favourites from this device. Your watch list stays as it is.', hasLogin ? 'Log out' : 'Remove favourites');
});

elements.favouritesModeButtons.forEach((button) => button.addEventListener('click', () => {
  favouritesChoice = button.dataset.favouritesMode;
  setStatus('', 'info', elements.favouritesStatus);
  renderFavourites();
  (favouritesChoice === 'local' ? elements.addFavourite : elements.swingPointsEmail).focus();
}));
elements.favouritesBack.addEventListener('click', () => {
  favouritesChoice = null;
  favouritesLookup = null;
  elements.swingPointsForm.reset();
  elements.favouriteDialog.close();
  setStatus('', 'info', elements.favouritesStatus);
  renderFavourites();
});

// ---- Your own list: dancers added by name or WSDC number ----
// A WSDC number is looked up in the WSDC registry, whose lookup any website may call. Should it
// fail, the scoring.dance API (when that is the data source) looks numbers up as well.
const WSDC_URL = window.COMPTRACKER_WSDC_URL || 'https://worldsdc.com/wp-json/wsdcregistry/v1/find.json';
const WSDC_TIMEOUT_MS = 15000;

function lookupError(message, kind) {
  return Object.assign(new Error(message), { kind });
}

// The registry answers a number it has no dancer for with a 503 and "upstream_unavailable", the
// same as when it can't reach its own database, so that failure is 'unknown': either.
async function fetchWsdcRegistry(id) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WSDC_TIMEOUT_MS);
  let response;
  let body;
  try {
    response = await fetch(`${WSDC_URL}?${new URLSearchParams({ num: id })}`, { signal: controller.signal });
    body = await response.json().catch(() => null);
  } catch (error) {
    throw lookupError('Could not reach the WSDC registry.', 'network');
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 503 || response.status === 404) throw lookupError(`No dancer found for WSDC #${id}.`, 'unknown');
  const name = cleanName(`${body?.dancer_first || ''} ${body?.dancer_last || ''}`);
  if (!response.ok || !name) throw lookupError('The WSDC registry sent an answer that could not be read.', 'network');
  const level = (value) => (value && value !== 'N/A' ? String(value) : '');
  const division = level(body.dominate_role_highest_level);
  const points = Number(body.dominate_role_highest_level_points);
  const roles = [body.short_dominate_role, level(body.non_dominate_role_highest_level) && body.short_non_dominate_role]
    .filter(Boolean).map((role) => FAVOURITE_ROLES[String(role).toLowerCase()] || String(role));
  return { name, wsdcId: String(body.dancer_wsdcid || id), roles, division, points: division && Number.isFinite(points) ? points : null };
}

function scoringDanceWsdcDancer(result, id) {
  const name = cleanName(`${result?.firstname || ''} ${result?.lastname || ''}`);
  if (!name) throw lookupError('scoring.dance sent an answer that could not be read.', 'network');
  const has = (division) => Boolean(division && String(division.id) !== '0' && division.name && division.name !== 'N/A');
  // The primary role first, then any other role the dancer has a division in.
  const roles = [...new Set([
    { L: 'Leader', F: 'Follower' }[result.role_primary],
    has(result.max_div_l) && 'Leader',
    has(result.max_div_f) && 'Follower',
  ].filter(Boolean))];
  const points = Number(result.max_div?.points);
  const division = has(result.max_div) ? result.max_div.name : '';
  return { name, wsdcId: String(result.id || id), roles, division, points: division && Number.isFinite(points) ? points : null };
}

async function lookUpWsdcDancer(id) {
  let registryError;
  try {
    return await fetchWsdcRegistry(id);
  } catch (error) {
    registryError = error;
  }
  const source = dataSource();
  if (source.capabilities.wsdc) {
    try {
      return scoringDanceWsdcDancer(await source.wsdcDancer(id), id);
    } catch (error) {
      if (error.kind === 'notFound') throw lookupError(`No dancer has WSDC number ${id}. Check the number, or add them by name.`, 'unknown');
    }
  }
  if (registryError.kind === 'unknown') {
    throw lookupError(`The WSDC registry found no dancer with number ${id}. Check the number, or add them by name. (The registry says the same when it's having trouble, so it may also be worth trying again later.)`, 'unknown');
  }
  throw lookupError(`${registryError.message} Check your connection and try again, or add them by name.`, 'network');
}

// What the dialog is for: adding a dancer ('dancer') or setting who you are ('me').
let favouriteDialogFor = 'dancer';

function openFavouriteDialog(target) {
  favouriteDialogFor = target;
  const me = target === 'me' ? favourites?.me || null : null;
  elements.favouriteDialogTitle.textContent = target === 'me' ? 'You' : 'Add a dancer';
  elements.favouriteDialogCopy.textContent = target === 'me'
    ? 'Enter your WSDC number to look yourself up in the WSDC registry, or your name as it appears on start lists.'
    : 'Enter a WSDC number to look the dancer up in the WSDC registry, or their name as it appears on start lists.';
  elements.favouriteQuery.value = me ? me.wsdcId || me.name : '';
  elements.favouriteClear.hidden = !me;
  setFavouriteNote('');
  renderFavouritesBusy();
  elements.favouriteDialog.showModal();
  elements.favouriteQuery.focus();
  elements.favouriteQuery.select();
}

function setFavouriteNote(message) {
  elements.favouriteFormNote.textContent = message;
  elements.favouriteFormNote.hidden = !message;
}

// A number, with or without "#", is looked up as a WSDC number; anything else is taken as a name.
function addLocalFavourite(text) {
  const query = cleanName(text);
  if (favouritesLookup) return favouritesLookup;
  if (!query) {
    setFavouriteNote(favouriteDialogFor === 'me' ? 'Enter your name or WSDC number.' : 'Enter a name or WSDC number.');
    return Promise.resolve();
  }
  const target = favouriteDialogFor;
  const id = query.replace(/^#\s*/, '');
  setFavouriteNote('');
  if (!/^\d+$/.test(id)) {
    saveLocalFavourite({ name: query, wsdcId: '', roles: [], division: '', points: null }, target);
    return Promise.resolve();
  }
  const known = target === 'dancer' && favourites?.dancers.find((dancer) => dancer.wsdcId === id);
  if (known) {
    setFavouriteNote(`${known.name} (WSDC #${id}) is already on your list.`);
    return Promise.resolve();
  }
  const lookup = lookUpWsdcDancer(id).then(
    (dancer) => {
      // The dialog was closed meanwhile.
      if (favouritesLookup !== lookup) return;
      favouritesLookup = null;
      saveLocalFavourite(dancer, target);
    },
    (error) => {
      if (favouritesLookup !== lookup) return;
      setFavouriteNote(error.message);
    },
  ).finally(() => {
    if (favouritesLookup === lookup) favouritesLookup = null;
    renderFavouritesBusy();
  });
  favouritesLookup = lookup;
  renderFavouritesBusy();
  return lookup;
}

// Saves a dancer to your own list, or as you, and closes the dialog. A dancer already there
// leaves the dialog open saying so.
function saveLocalFavourite(dancer, target) {
  const local = favourites?.mode === 'local' ? favourites : { mode: 'local', me: null, dancers: [] };
  const key = favouriteKey(dancer);
  const sameAs = (other) => other && (favouriteKey(other) === key || (!dancer.wsdcId && nameKey(other.name) === nameKey(dancer.name)));
  let message;
  if (target === 'me') {
    favourites = { ...local, me: dancer };
    message = `Saved you as ${dancer.name}${dancer.wsdcId ? ` (WSDC #${dancer.wsdcId})` : ''}.`;
  } else {
    // The same WSDC number, or for a dancer added by name, anyone of that name. A dancer added
    // by name and then by number becomes the one with the number.
    if (sameAs(local.me)) {
      setFavouriteNote(`${local.me.name} is already set as you.`);
      return;
    }
    const same = local.dancers.find(sameAs);
    if (same) {
      setFavouriteNote(`${same.name} is already on your list.`);
      return;
    }
    const byName = local.dancers.find((other) => !other.wsdcId && nameKey(other.name) === nameKey(dancer.name));
    favourites = {
      ...local,
      dancers: [...local.dancers.filter((other) => other !== byName), dancer].sort((a, b) => nameCollator.compare(a.name, b.name)),
    };
    message = dancer.wsdcId ? `Added ${dancer.name} (WSDC #${dancer.wsdcId}).` : `Added ${dancer.name}.`;
  }
  favouritesChoice = null;
  saveFavourites();
  elements.favouriteDialog.close();
  renderFavourites();
  setStatus(message, 'info', elements.favouritesStatus);
}

// Your list without this dancer, or without you; once neither is left, there is no list and
// the page asks again where favourites come from.
function updateLocalFavourites(change, message) {
  const next = { ...favourites, ...change };
  favourites = next.dancers.length || next.me ? next : null;
  saveFavourites();
  renderFavourites();
  setStatus(favourites ? message : `${message} Your list is empty, so you can choose again where your favourites come from.`, 'info', elements.favouritesStatus);
}

function removeLocalFavourite(key) {
  if (favourites?.mode !== 'local') return;
  const dancer = favourites.dancers.find((other) => favouriteKey(other) === key);
  if (dancer) updateLocalFavourites({ dancers: favourites.dancers.filter((other) => other !== dancer) }, `${dancer.name} removed from your favourites.`);
}

elements.addFavourite.addEventListener('click', () => openFavouriteDialog('dancer'));
elements.closeFavouriteDialog.addEventListener('click', () => elements.favouriteDialog.close());
elements.favouriteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addLocalFavourite(elements.favouriteQuery.value);
});
elements.favouriteQuery.addEventListener('input', () => setFavouriteNote(''));
elements.favouriteClear.addEventListener('click', () => {
  if (favourites?.mode !== 'local' || !favourites.me) return;
  elements.favouriteDialog.close();
  updateLocalFavourites({ me: null }, 'You are no longer set on your list.');
});
// Closing the dialog drops a lookup still running.
elements.favouriteDialog.addEventListener('close', () => {
  favouritesLookup = null;
  renderFavouritesBusy();
});
elements.favouritesList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-favourite]');
  if (button) removeLocalFavourite(button.dataset.removeFavourite);
  if (event.target.closest('[data-set-me]')) openFavouriteDialog('me');
});

// ---- Bulk add: favourites competing at the current event, added to the watch list at once ----

function renderBulkBusy() {
  elements.bulkReload.disabled = rosterLoading;
  elements.bulkReload.classList.toggle('is-loading', rosterLoading);
  elements.bulkReloadLabel.textContent = rosterLoading ? 'Loading…' : 'Reload competitor list';
}

// The same words in any order match. Failing that, one name may have extra words (a middle
// name, a second surname) as long as it holds every word of the other and that has two or more.
function matchFavourites(dancers, people) {
  const roster = people.map((person) => ({ person, words: nameWords(person.name) }));
  const byKey = new Map();
  roster.forEach((entry) => {
    const key = [...entry.words].sort().join(' ');
    byKey.set(key, [...(byKey.get(key) || []), entry.person]);
  });
  const contains = (outer, inner) => inner.every((word) => outer.includes(word));
  return dancers.map((dancer) => {
    const words = nameWords(dancer.name);
    const exact = byKey.get([...words].sort().join(' ')) || [];
    if (exact.length || words.length < 2) return { dancer, people: exact };
    const partial = roster.filter((entry) => entry.words.length >= 2 && (contains(entry.words, words) || contains(words, entry.words)));
    return { dancer, people: partial.map((entry) => entry.person) };
  });
}

// The dancers followed on SwingPoints, without the account's own dancer if it follows itself.
function followedDancers() {
  const me = favourites?.me;
  return (favourites?.dancers || []).filter((dancer) => !(me?.wsdcId && dancer.wsdcId === me.wsdcId));
}

// Favourites matched against each event's competitor list on its own: a dancer competing at
// two events is two matches, not one ambiguous one.
function favouriteMatches(dancers = followedDancers()) {
  if (!dancers.length) return [];
  return loadedRosters().flatMap((event) => matchFavourites(dancers, rosterPeople(event)));
}

// The account's own dancer, found on the competitor lists the same way.
function myMatches() {
  return favourites?.me ? favouriteMatches([favourites.me]) : [];
}

// Dancers who compete at an event where none of their matching bibs is watched yet.
function unwatchedDancers(matches) {
  const unwatched = matches
    .filter((match) => match.people.length && !match.people.some((person) => isWatched(rosterQuery(person), person.name)));
  return [...new Set(unwatched.map((match) => match.dancer))];
}

// Banner in Add person → By name, once the competitor list is loaded.
function renderFavouritesBanner() {
  const count = unwatchedDancers(favouriteMatches()).length;
  const me = unwatchedDancers(myMatches()).length > 0;
  elements.favouritesBanner.hidden = count === 0 && !me;
  const favouritesText = `${count} favourite${count === 1 ? '' : 's'}`;
  if (me) elements.favouritesBannerCopy.textContent = count
    ? `You and ${favouritesText} here aren't on your watch list yet.`
    : 'You compete here but aren\'t on your watch list yet.';
  else if (count) elements.favouritesBannerCopy.textContent = `${favouritesText} here ${count === 1 ? 'isn\'t' : 'aren\'t'} on your watch list yet.`;
}

function renderBulkDialog() {
  renderBulkBusy();
  const rosters = loadedRosters();
  if (!rosters.length || !favourites) {
    elements.bulkCopy.textContent = rosterError || 'The competitor list is not loaded.';
    elements.bulkList.innerHTML = '';
    updateBulkSubmit();
    return;
  }
  const dancers = followedDancers();
  // The account's own dancer comes first, marked as you.
  const mine = myMatches().filter((match) => match.people.length).map((match) => ({ ...match, me: true }));
  const found = favouriteMatches(dancers).filter((match) => match.people.length);
  const foundDancers = new Set(found.map((match) => match.dancer));
  const missing = dancers.filter((dancer) => !foundDancers.has(dancer)).map((dancer) => ({ dancer }));
  const seen = new Set();
  // People not on the watch list yet come first, the ones already on it after them (you still lead
  // your group).
  const entries = [...mine, ...found].flatMap(({ dancer, people, me }) => people
    .filter((person) => !seen.has(rosterQuery(person)) && seen.add(rosterQuery(person)))
    .map((person) => ({ dancer, people, me, person, onList: isWatched(rosterQuery(person), person.name) })));
  entries.sort((a, b) => a.onList - b.onList);
  const rows = entries.map(({ dancer, people, me, person, onList }) => {
    const query = rosterQuery(person);
    const ambiguous = people.length > 1;
    let hint = '';
    if (ambiguous) hint = me ? 'Several competitors match your name' : `Several competitors match ${dancer.name}`;
    else if (nameKey(person.name) !== nameKey(dancer.name)) hint = `${favourites.mode === 'local' ? 'In your favourites' : 'On SwingPoints'}: ${dancer.name}`;
    const name = me ? `<span class="bulk-me">${escapeHtml(person.name)}<span class="you-label">You</span></span>` : escapeHtml(person.name);
    return `<label class="bulk-item${onList ? ' is-tracked' : ''}"><input type="checkbox" name="query" value="${escapeHtml(query)}"${onList || !ambiguous ? ' checked' : ''}${onList ? ' disabled' : ''} /><span class="bulk-name">${name}${eventTag(person.eventId, 'suggestion-event')}${hint ? `<small>${escapeHtml(hint)}</small>` : ''}</span>${onList ? '<span class="suggestion-tag">On list</span>' : ''}<span class="suggestion-bib">${person.bib ? `#${escapeHtml(person.bib)}` : 'No bib'}</span></label>`;
  });
  const total = dancers.length;
  const many = state.events.length > 1;
  const where = many ? eventsNameText() : eventTitleOf(state.events[0]);
  const oldest = rosters.map((event) => event.roster.fetchedAt).sort()[0];
  const favouritesText = `${foundDancers.size} of your ${total} favourite${total === 1 ? '' : 's'}`;
  let copy;
  if (!mine.length) copy = `${favouritesText} ${foundDancers.size === 1 ? 'competes' : 'compete'} at ${where}.`;
  else copy = total ? `You and ${favouritesText} compete at ${where}.` : `You compete at ${where}.`;
  copy += ` Competitor list${rosters.length > 1 ? 's' : ''} loaded ${formatTime(oldest)}.`;
  copy += emptyRosterText(rosters, many);
  copy += partialRosterText(rosters, many, 'were checked', 'no one could be checked');
  const missingRosters = state.events.filter((event) => !event.roster);
  if (missingRosters.length) copy += ` ${missingRosters.map(eventTitleOf).join(' and ')} not checked yet: reload the competitor list.`;
  if (rosterError) copy = `${rosterError} ${copy}`;
  elements.bulkCopy.textContent = copy;
  const missingList = missing.length
    ? `<details class="bulk-missing"><summary>${missing.length} not ${many ? 'at these events' : 'in this event'}</summary><p>${missing.map((match) => escapeHtml(match.dancer.name)).join(', ')}</p></details>`
    : '';
  elements.bulkList.innerHTML = (rows.length ? `<div class="bulk-items">${rows.join('')}</div>` : `<p class="suggestions-empty">None of your favourites are on ${many ? "these events' competitor lists" : "this event's competitor list"} yet.</p>`) + missingList;
  updateBulkSubmit();
}

function selectedBulkQueries() {
  return [...elements.bulkList.querySelectorAll('input[name="query"]:checked:not(:disabled)')].map((input) => input.value);
}

function updateBulkSubmit() {
  const count = selectedBulkQueries().length;
  elements.bulkSubmit.disabled = count === 0;
  elements.bulkSubmit.textContent = count ? `Add ${count} ${count === 1 ? 'person' : 'people'}` : 'Add people';
}

function addManyToWatchList(queries) {
  const added = [...new Set(queries)].filter((query) => query && !isWatched(query));
  if (!added.length) return;
  state.watchList.push(...added);
  saveState();
  history.replaceState(null, '', `${location.pathname}${location.search}`);
  route();
  window.scrollTo(0, 0);
  refreshResults();
}

elements.favouritesBannerButton.addEventListener('click', () => {
  elements.addDialog.close();
  renderBulkDialog();
  elements.bulkDialog.showModal();
});
elements.closeBulkDialog.addEventListener('click', () => elements.bulkDialog.close());
elements.bulkList.addEventListener('change', updateBulkSubmit);
elements.bulkReload.addEventListener('click', () => {
  loadRoster();
  renderBulkBusy();
});
elements.bulkForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const queries = selectedBulkQueries();
  elements.bulkDialog.close();
  addManyToWatchList(queries);
});

// ---- Settings: where scoring.dance's data comes from ----
// A change redoes nothing by itself: whatever loads next (the next refresh, a round opened, Home's
// "Happening now") reads from the new source. What the watch list shows until then is
// scoring.dance's data either way.

// Counts connection tests, so one that finishes after the settings changed shows nothing.
let connectionTest = 0;

function openSettingsView() {
  showView('settings', 'settings');
  // Whoever found Settings on their own needs no toast pointing at it.
  markApiKeyToastShown();
  fillSettingsForm();
}

// Puts the saved settings in the fields. Only on opening the page: afterwards the fields are the
// truth, including an address that is still being corrected and so isn't saved.
function fillSettingsForm() {
  const settings = dataSourceSettings();
  elements.sourceChoices.forEach((input) => { input.checked = input.value === settings.kind; });
  elements.apiKey.value = settings.apiKey;
  elements.fullRoster.checked = fullRosterEnabled();
  elements.proxyAddress.value = settings.proxy;
  elements.apiUrl.value = settings.apiUrl;
  [elements.proxyAddress, elements.apiUrl].forEach((input) => setFieldError(input, ''));
  resetConnectionTest();
  renderSettings();
}

// Shows what belongs to the chosen source, and the API plan's allowance once an answer gave it.
function renderSettings() {
  const api = dataSourceSettings().kind === 'api';
  elements.apiSettings.hidden = !api;
  elements.proxySettings.hidden = api;
  elements.apiUrlSettings.hidden = !api;
  const rateLimit = api ? dataSource().rateLimit : null;
  const count = (value) => Number(value).toLocaleString();
  elements.rateLimitRow.hidden = rateLimit?.remaining === null || rateLimit?.remaining === undefined;
  elements.rateLimitValue.textContent = elements.rateLimitRow.hidden ? ''
    : rateLimit.limit === null ? count(rateLimit.remaining) : `${count(rateLimit.remaining)} of ${count(rateLimit.limit)}`;
  renderDataUsage();
}

// ---- Settings: data used today (counted by data-usage.js) ----

let dataUsageMidnightTimer = null;

// In decimal units, as phone plans count them: "0 KB", "850 KB", "1.4 MB", "12 MB".
function formatDataUsage(bytes) {
  const kilobytes = Math.ceil(bytes / 1000);
  if (kilobytes < 1000) return `${kilobytes.toLocaleString()} KB`;
  const megabytes = bytes / 1e6;
  return `${megabytes.toLocaleString(undefined, { maximumFractionDigits: megabytes < 10 ? 1 : 0 })} MB`;
}

// Kept up to date whether or not Settings is showing, as each request is counted, and at
// midnight, when the count starts again from zero.
function renderDataUsage(bytes = dataUsedToday()) {
  elements.dataUsageValue.textContent = formatDataUsage(bytes);
  clearTimeout(dataUsageMidnightTimer);
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  // A second past, so the day has surely turned by the clock data-usage.js reads.
  dataUsageMidnightTimer = setTimeout(() => renderDataUsage(), midnight - Date.now() + 1000);
}

// Anything a browser can fetch from starts with http(s); the rest is left to the connection test.
function addressError(value) {
  if (!value) return '';
  try {
    if (['https:', 'http:'].includes(new URL(value).protocol)) return '';
  } catch (error) {
    // Not an address at all.
  }
  return 'Enter an address that starts with https:// or http://.';
}

// The field's note says what is wrong while it is, and its usual help otherwise.
function setFieldError(input, message) {
  const note = document.getElementById(input.getAttribute('aria-describedby'));
  note.dataset.defaultText ||= note.textContent;
  note.textContent = message || note.dataset.defaultText;
  note.classList.toggle('is-error', Boolean(message));
  input.toggleAttribute('aria-invalid', Boolean(message));
}

// Each field's input, by ID, and the setting it holds.
const SETTINGS_FIELDS = new Map([['api-key', 'apiKey'], ['proxy-address', 'proxy'], ['api-url', 'apiUrl']]);

// Saves one field if it changed and holds up. Returns false for an address that doesn't.
function saveSettingsField(input) {
  const field = SETTINGS_FIELDS.get(input.id);
  const value = input.value.trim();
  const error = field === 'apiKey' ? '' : addressError(value);
  if (field !== 'apiKey') setFieldError(input, error);
  if (error) return false;
  if (value !== dataSourceSettings()[field]) applyDataSource({ [field]: value });
  return true;
}

function applyDataSource(next) {
  setDataSourceSettings(next);
  resetConnectionTest();
  renderSettings();
}

function resetConnectionTest() {
  connectionTest += 1;
  elements.testConnection.disabled = false;
  elements.testConnection.classList.remove('is-loading');
  elements.testConnectionLabel.textContent = 'Test connection';
  elements.testConnectionResult.hidden = true;
  elements.testConnectionResult.textContent = '';
}

// The source's messages are written for the other pages and point to Settings, which is here.
function connectionErrorText(error) {
  if (error?.kind === 'auth' && !dataSourceSettings().apiKey) return 'Enter your API key first.';
  const message = String(error?.message || '').replace(/\s*(Check it|Add your API key) in Settings\.$/, '');
  return `Could not connect. ${message || 'Something went wrong.'}`.trim();
}

async function runConnectionTest() {
  // A field still being typed in counts, as if the user had left it first.
  const api = dataSourceSettings().kind === 'api';
  const fields = api ? [elements.apiKey, elements.apiUrl] : [elements.proxyAddress];
  const invalid = fields.find((input) => !saveSettingsField(input));
  if (invalid) {
    elements.settingsAdvanced.open = true;
    invalid.focus();
    return;
  }
  resetConnectionTest();
  const test = connectionTest;
  elements.testConnection.disabled = true;
  elements.testConnection.classList.add('is-loading');
  elements.testConnectionLabel.textContent = 'Testing…';
  let text;
  let kind = 'ok';
  try {
    const events = (await dataSource().events()) || [];
    text = `Connected — ${events.length.toLocaleString()} event${events.length === 1 ? '' : 's'}`;
  } catch (error) {
    text = connectionErrorText(error);
    kind = 'error';
  }
  if (test !== connectionTest) return;
  resetConnectionTest();
  elements.testConnectionResult.textContent = text;
  elements.testConnectionResult.dataset.kind = kind;
  elements.testConnectionResult.hidden = false;
  renderSettings();
}

elements.settingsForm.addEventListener('change', (event) => {
  const input = event.target;
  if (input.name === 'dataSource') applyDataSource({ kind: input.value });
  else if (input === elements.fullRoster) {
    // Applies from the next time a competitor list loads.
    prefs.fullRoster = input.checked;
    savePrefs();
  }
  else if (SETTINGS_FIELDS.has(input.id)) saveSettingsField(input);
});
// Enter in a field saves it and puts the keyboard away. A form with several fields and no submit
// button doesn't submit on Enter, so the key is caught here.
elements.settingsForm.addEventListener('keydown', (event) => {
  const input = event.target;
  if (event.key !== 'Enter' || !SETTINGS_FIELDS.has(input.id)) return;
  event.preventDefault();
  if (saveSettingsField(input)) input.blur();
});
elements.settingsForm.addEventListener('submit', (event) => event.preventDefault());
elements.apiKeyToggle.addEventListener('click', () => {
  const show = elements.apiKey.type === 'password';
  elements.apiKey.type = show ? 'text' : 'password';
  elements.apiKeyToggle.setAttribute('aria-pressed', String(show));
  elements.apiKeyToggle.setAttribute('aria-label', show ? 'Hide key' : 'Show key');
});
elements.testConnection.addEventListener('click', runConnectionTest);
onDataUsage(renderDataUsage);
// A phone asleep past midnight may not run the midnight timer on time.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') renderDataUsage();
});
renderDataUsage();

// ---- Toasts: a short note floating above the tab bar, with an optional action ----

let currentToast = null;

// Shows `message` until it is dismissed, its action is taken, or the page it was shown on
// (`view`, as given to showView) is left. `action`: { label, run }. One toast at a time.
function showToast({ message, action = null, view = null }) {
  dismissToast();
  const toast = document.createElement('div');
  toast.className = 'toast';
  const text = document.createElement('p');
  text.className = 'toast-message';
  text.textContent = message;
  toast.append(text);
  if (action) {
    const button = document.createElement('button');
    button.className = 'toast-action';
    button.type = 'button';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      dismissToast();
      action.run();
    });
    toast.append(button);
  }
  const close = document.createElement('button');
  close.className = 'toast-close';
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss');
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  close.addEventListener('click', dismissToast);
  toast.append(close);
  elements.toastRegion.append(toast);
  currentToast = { element: toast, view };
}

function dismissToast() {
  if (!currentToast) return;
  const { element } = currentToast;
  currentToast = null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.remove();
    return;
  }
  element.classList.add('is-leaving');
  element.addEventListener('animationend', () => element.remove(), { once: true });
  setTimeout(() => element.remove(), 400);
}

function markApiKeyToastShown() {
  if (prefs.apiKeyToastShown) return;
  prefs.apiKeyToastShown = true;
  savePrefs();
}

// Once ever, on Home: the website is read unless the user says otherwise, and an API key does
// more. Not for anyone who chose the API already. It counts as shown the moment it shows, so it
// never comes back, dismissed or not.
function offerApiKeyToast() {
  if (prefs.apiKeyToastShown || dataSourceSettings().kind === 'api') return;
  markApiKeyToastShown();
  showToast({
    message: "Reading scoring.dance's website. Have an API key?",
    action: { label: 'Settings', run: () => selectViewTab('settings') },
    view: 'setup',
  });
}

// ---- Pull to refresh ----
// A browser's own pull-to-refresh reloads the page, which only shows the cached results.
// styles.css turns it off (overscroll-behavior) and this gesture runs the app's refresh instead.
// Where the browser's gesture can't be turned off, the reload itself fetches fresh results (see below).
const PULL_THRESHOLD = 72;
const PULL_MAX = 110;
const PULL_REST = 60;
const APP_RELOAD_KEY = 'comptracker-app-reload';

// What "refresh" means on the page that is showing; an update already running is reused.
function refreshCurrentView() {
  if (!elements.setup.hidden) return loadLiveEvents();
  if (!elements.favouritesView.hidden) return refreshFavourites();
  if (!state) return Promise.resolve();
  if (!elements.roundsView.hidden) return refreshRounds();
  return refreshInFlight || refreshResults();
}

// ---- Custom order: a compact list of names in a sheet, dragged by their handles ----
// Cards on the watch list are tall once expanded, so dragging them would mean dragging across
// screens. The sheet shows one slim row per person, so a dozen or more fit at once.

const GRIP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
const TO_TOP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12M12 20V9M7 13l5-5 5 5"/></svg>';

function personName(query) {
  const participant = (state?.results || []).find((result) => result.query === query);
  if (queryName(query)) return queryName(query);
  return participant?.name && participant.name !== keyQuery(query) ? participant.name : bibLabel(query);
}

// Under a name in the reorder list: the bib, and with several events where they compete.
function reorderDetail(query) {
  return `<span class="reorder-bib">${escapeHtml(bibLabel(query))}</span>${eventTag(keyEvent(query))}`;
}

// Your own cards stay at the top whatever the order, so they are not in the sheet.
function openReorderDialog() {
  if (!state) return;
  const mine = myQueries();
  elements.reorderList.innerHTML = customOrder().filter((query) => !mine.has(query)).map((query) => {
    const name = escapeHtml(personName(query));
    return `<li class="reorder-item" data-query="${escapeHtml(query)}"><span class="reorder-rank"></span><span class="reorder-name">${name}<small>${reorderDetail(query)}</small></span><button class="reorder-top" type="button" data-move-top aria-label="Move ${name} to the top">${TO_TOP_ICON}</button><button class="reorder-handle" type="button" data-drag-handle>${GRIP_ICON}</button></li>`;
  }).join('');
  numberReorderItems();
  elements.reorderDialog.showModal();
  elements.reorderList.scrollTop = 0;
}

function numberReorderItems() {
  const items = [...elements.reorderList.children];
  items.forEach((item, index) => {
    item.querySelector('.reorder-rank').textContent = index + 1;
    item.querySelector('[data-move-top]').disabled = index === 0;
    item.querySelector('[data-drag-handle]').setAttribute('aria-label', `Move ${personName(item.dataset.query)}, ${index + 1} of ${items.length}. Arrow keys move up and down.`);
  });
}

// Every move is saved at once, so closing the sheet any way keeps it.
function saveReorder() {
  numberReorderItems();
  // Your own cards, left out of the sheet, keep the top of the order they are shown at.
  const mine = myQueries();
  state.customOrder = [...customOrder().filter((query) => mine.has(query)), ...[...elements.reorderList.children].map((item) => item.dataset.query)];
  saveState();
  renderAll();
}

// Moves rows in the DOM, then slides each from where it was to where it is now.
function animateReorder(mutate) {
  const items = [...elements.reorderList.children];
  const before = new Map(items.map((item) => [item, item.getBoundingClientRect().top]));
  mutate();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  items.forEach((item) => {
    const delta = before.get(item) - item.getBoundingClientRect().top;
    if (!delta) return;
    item.style.transition = 'none';
    item.style.transform = `translateY(${delta}px)`;
  });
  elements.reorderList.getBoundingClientRect();
  items.forEach((item) => {
    item.style.transition = '';
    item.style.transform = '';
  });
}

function flashReorderItem(item) {
  item.classList.remove('is-moved');
  void item.offsetWidth;
  item.classList.add('is-moved');
}

elements.reorderList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-move-top]');
  if (!button) return;
  const item = button.closest('.reorder-item');
  animateReorder(() => elements.reorderList.prepend(item));
  flashReorderItem(item);
  saveReorder();
  // The button is now hidden on the first row; keep keyboard focus on the person moved.
  item.querySelector('[data-drag-handle]').focus({ preventScroll: true });
});

elements.reorderList.addEventListener('keydown', (event) => {
  const handle = event.target.closest('[data-drag-handle]');
  if (!handle || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const item = handle.closest('.reorder-item');
  const neighbour = event.key === 'ArrowUp' ? item.previousElementSibling : item.nextElementSibling;
  if (!neighbour) return;
  animateReorder(() => (event.key === 'ArrowUp' ? neighbour.before(item) : neighbour.after(item)));
  saveReorder();
  handle.focus();
});

// Dragging a handle lifts its row; the rows it passes slide out of the way, and the list scrolls
// by itself while the finger rests near its top or bottom edge.
function setupReorderDrag() {
  const list = elements.reorderList;
  const EDGE = 56;
  const MAX_SPEED = 16;
  let drag = null;

  const update = () => {
    const { slots, from } = drag;
    const self = slots[from];
    const last = slots[slots.length - 1];
    const moved = drag.y - drag.startY + list.scrollTop - drag.startScroll;
    // The row stays within the list.
    const offset = Math.min(Math.max(moved, -self.top), last.top + last.height - self.top - self.height);
    drag.item.style.transform = `translateY(${offset}px) scale(1.03)`;
    // A row gives way once the leading edge of the lifted row passes its middle.
    const top = self.top + offset;
    const bottom = top + self.height;
    const middle = (slot) => slot.top + slot.height / 2;
    drag.to = from
      + slots.slice(from + 1).filter((slot) => middle(slot) < bottom).length
      - slots.slice(0, from).filter((slot) => middle(slot) > top).length;
    slots.forEach((slot, index) => {
      if (index === from) return;
      let shift = 0;
      if (from < drag.to && index > from && index <= drag.to) shift = -self.height;
      else if (drag.to < from && index >= drag.to && index < from) shift = self.height;
      if (slot.shift === shift) return;
      slot.shift = shift;
      slot.item.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  };

  const autoScroll = () => {
    if (!drag || drag.settling) return;
    const rect = list.getBoundingClientRect();
    let speed = 0;
    if (drag.y < rect.top + EDGE) speed = -Math.min(1, (rect.top + EDGE - drag.y) / EDGE) * MAX_SPEED;
    else if (drag.y > rect.bottom - EDGE) speed = Math.min(1, (drag.y - rect.bottom + EDGE) / EDGE) * MAX_SPEED;
    if (speed) {
      const before = list.scrollTop;
      list.scrollTop += speed;
      if (list.scrollTop !== before) update();
    }
    drag.frame = requestAnimationFrame(autoScroll);
  };

  list.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-drag-handle]');
    if (!handle || drag || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    const item = handle.closest('.reorder-item');
    const items = [...list.children];
    // Row positions within the scrolled content, so scrolling mid-drag does not move them.
    const origin = list.getBoundingClientRect().top - list.scrollTop;
    const slots = items.map((element) => {
      const rect = element.getBoundingClientRect();
      return { item: element, top: rect.top - origin, height: rect.height, shift: 0 };
    });
    handle.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, handle, item, slots, from: items.indexOf(item), to: items.indexOf(item), startY: event.clientY, y: event.clientY, startScroll: list.scrollTop, frame: 0, settling: false };
    list.classList.add('is-sorting');
    item.classList.add('is-lifted');
    navigator.vibrate?.(8);
    update();
    drag.frame = requestAnimationFrame(autoScroll);
  });

  list.addEventListener('pointermove', (event) => {
    if (!drag || drag.settling || event.pointerId !== drag.pointerId) return;
    drag.y = event.clientY;
    update();
  });

  const drop = (event) => {
    if (!drag || drag.settling || event.pointerId !== drag.pointerId) return;
    cancelAnimationFrame(drag.frame);
    drag.settling = true;
    const { item, slots, from, to } = drag;
    // Glide into the gap the other rows opened, then make the move for real.
    const offset = to > from
      ? slots.slice(from + 1, to + 1).reduce((sum, slot) => sum + slot.height, 0)
      : -slots.slice(to, from).reduce((sum, slot) => sum + slot.height, 0);
    item.classList.remove('is-lifted');
    item.classList.add('is-settling');
    item.style.transform = offset ? `translateY(${offset}px)` : '';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      list.classList.add('no-anim');
      if (to > from) slots[to].item.after(item);
      else if (to < from) slots[to].item.before(item);
      slots.forEach((slot) => { slot.item.style.transform = ''; });
      list.getBoundingClientRect();
      list.classList.remove('no-anim', 'is-sorting');
      item.classList.remove('is-settling');
      drag = null;
      if (to !== from) saveReorder();
    }, reduce ? 0 : 180);
  };
  list.addEventListener('pointerup', drop);
  list.addEventListener('pointercancel', drop);
}

// The touch gesture that owns the current drag, so a pull to refresh and a swipe on a card never run together.
let activeGesture = null;

// The tab bar's glass lens, as in iOS: press the bar and the lens lifts and swells, drag it from
// tab to tab, and let go to drop it on the nearest one and open that page. A tap lifts it too, so
// it travels to the tapped tab as a drop of glass. The lens shows a tinted copy of the tabs, which
// CSS magnifies; this keeps the copy in step with the real tabs.
function setupTabLens() {
  const bar = elements.viewTabs;
  const lens = document.createElement('span');
  lens.className = 'tab-lens';
  lens.setAttribute('aria-hidden', 'true');
  const track = document.createElement('span');
  track.className = 'tab-lens-track';
  lens.append(track);
  bar.append(lens);

  const visibleTabs = () => elements.viewTabButtons.filter((button) => !button.hidden);
  const syncTrack = () => {
    track.replaceChildren(...visibleTabs().map((button) => {
      const ghost = document.createElement('span');
      ghost.className = 'tab tab-ghost';
      ghost.append(...[...button.childNodes].map((node) => node.cloneNode(true)));
      ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      return ghost;
    }));
  };
  // Tabs show and hide as the app moves between home and an event, and the rounds tab renames itself.
  const observer = new MutationObserver(syncTrack);
  elements.viewTabButtons.forEach((button) => observer.observe(button, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true }));
  syncTrack();

  const SLOP = 6;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointerId = null;
  let startX = 0;
  let startPos = 0;
  let pos = 0;
  let dragging = false;
  let dropTimer = null;
  let frame = 0;
  let lastTime = 0;
  let lastPos = 0;
  let velocity = 0;
  let swallowClick = false;
  let pressedTab = null;

  const setPos = (value) => {
    pos = value;
    bar.style.setProperty('--tab-pos', value.toFixed(4));
  };
  // Past the first and last tab the lens still follows, but ever more reluctantly.
  const rubberBand = (value, max) => {
    if (value < 0) return -(-value * 0.35) / (1 + -value);
    if (value > max) return max + ((value - max) * 0.35) / (1 + value - max);
    return value;
  };
  // Speed stretches the lens along the drag, measured each frame and smoothed so it flows.
  const tick = (now) => {
    const dt = Math.max(1, now - lastTime);
    const speed = ((pos - lastPos) * lens.offsetWidth) / dt;
    lastTime = now;
    lastPos = pos;
    velocity += (speed - velocity) * 0.3;
    bar.style.setProperty('--lens-stretch', Math.min(0.26, Math.abs(velocity) * 0.12).toFixed(3));
    frame = requestAnimationFrame(tick);
  };
  const drop = (delay) => {
    clearTimeout(dropTimer);
    dropTimer = setTimeout(() => {
      bar.classList.remove('is-lifted');
      bar.style.removeProperty('--tab-pos');
    }, delay);
  };
  const endGesture = () => {
    pointerId = null;
    cancelAnimationFrame(frame);
    bar.style.setProperty('--lens-stretch', '0');
    bar.classList.remove('is-dragging');
    if (activeGesture === 'tabs') activeGesture = null;
  };

  bar.addEventListener('pointerdown', (event) => {
    if (pointerId !== null || !event.isPrimary || event.button !== 0) return;
    const tabs = visibleTabs();
    const selected = Math.max(0, tabs.findIndex((button) => button.getAttribute('aria-selected') === 'true'));
    pressedTab = event.target.closest('[data-view-tab]');
    const pressed = tabs.indexOf(pressedTab);
    pointerId = event.pointerId;
    startX = event.clientX;
    dragging = false;
    swallowClick = false;
    if (!activeGesture) activeGesture = 'tabs';
    clearTimeout(dropTimer);
    // The lens lifts, gliding to the pressed tab if that is another one.
    bar.classList.add('is-lifted');
    startPos = pressed >= 0 ? pressed : selected;
    setPos(startPos);
  });
  bar.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) < SLOP) return;
      dragging = true;
      bar.setPointerCapture(pointerId);
      bar.classList.add('is-dragging');
      lastPos = pos;
      lastTime = performance.now();
      velocity = 0;
      if (!reduceMotion()) frame = requestAnimationFrame(tick);
    }
    setPos(rubberBand(startPos + dx / lens.offsetWidth, visibleTabs().length - 1));
  });
  bar.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointerId) return;
    const wasDragging = dragging;
    endGesture();
    // The page opens here rather than on the click that follows: iOS sends no click for a tap
    // that lands while the page is still scrolling or bouncing, as just after reaching the top.
    // Any click that does follow must not count again.
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 400);
    if (!wasDragging) {
      // A tap opens the tab while the lens is still lifted and travelling.
      if (pressedTab && pressedTab.getAttribute('aria-selected') !== 'true') selectViewTab(pressedTab.dataset.viewTab);
      pressedTab = null;
      drop(220);
      return;
    }
    pressedTab = null;
    const tabs = visibleTabs();
    const target = tabs[Math.round(Math.min(tabs.length - 1, Math.max(0, pos)))];
    if (target && target.getAttribute('aria-selected') !== 'true') selectViewTab(target.dataset.viewTab);
    bar.style.removeProperty('--tab-pos');
    drop(140);
  });
  bar.addEventListener('pointercancel', (event) => {
    if (event.pointerId !== pointerId) return;
    endGesture();
    drop(0);
  });
  bar.addEventListener('click', (event) => {
    if (!swallowClick) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

// Swipe a row left to reveal Delete; tap it, or keep swiping past half the row, to remove it.
// Rows are `rowSelector` in `container`, each a .swipe-row holding a .swipe-delete button and the
// .swipe-track that slides; `onRemove` gets the row once it has slid and folded away.
// Watch list cards and the dancers of your own favourites list both work this way.
function setupSwipeToDelete(container, { rowSelector, onRemove, collapseMargin = '0px' }) {
  // The Delete hint is a circle that pops in, then stretches into a capsule as the swipe goes on.
  // Its size and the gap beside it come from the row's --swipe-size and --swipe-gap.
  const SLOP = 10;
  const sizes = (target) => {
    const style = getComputedStyle(target);
    const circle = parseFloat(style.getPropertyValue('--swipe-size')) || 52;
    const gap = parseFloat(style.getPropertyValue('--swipe-gap')) || 10;
    return { circle, gap, action: circle + gap };
  };
  let card = null;
  let startX = 0;
  let startY = 0;
  let startOffset = 0;
  let offset = 0;
  let swiping = false;
  let openCard = null;
  let swallowClick = false;
  let swallowTimer = null;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trackOf = (target) => target.querySelector(':scope > .swipe-track');
  const setOffset = (target, value, animate) => {
    const targetTrack = trackOf(target);
    target.classList.toggle('is-dragging', !animate);
    targetTrack.style.transform = value ? `translateX(${value}px)` : '';
    const reveal = Math.max(0, -value);
    const { circle, gap } = sizes(target);
    target.style.setProperty('--swipe-reveal', `${reveal}px`);
    target.style.setProperty('--swipe-scale', String(Math.min(1, Math.max(0, (reveal - gap) / circle))));
    target.classList.toggle('is-swiped', value < 0);
  };
  const close = (target) => {
    if (!target) return;
    setOffset(target, 0, true);
    if (target === openCard) openCard = null;
  };
  const open = (target) => {
    if (openCard && openCard !== target) close(openCard);
    setOffset(target, -sizes(target).action, true);
    openCard = target;
  };
  // Slides the row off, folds its space away, then removes it.
  const remove = (target) => {
    if (openCard === target) openCard = null;
    if (reduceMotion()) {
      onRemove(target);
      return;
    }
    target.classList.add('is-removing');
    setOffset(target, -target.offsetWidth, true);
    target.style.height = `${target.offsetHeight}px`;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onRemove(target);
    };
    requestAnimationFrame(() => requestAnimationFrame(() => {
      target.style.height = '0px';
      target.style.marginBottom = collapseMargin;
      target.style.opacity = '0';
      setTimeout(finish, 420);
    }));
  };

  // A tap anywhere while a card is open just closes it, as in iOS lists.
  document.addEventListener('touchstart', (event) => {
    clearTimeout(swallowTimer);
    swallowClick = false;
    if (!openCard || !openCard.isConnected) {
      openCard = null;
      return;
    }
    if (event.target.closest('[data-swipe-delete]')) return;
    if (!openCard.contains(event.target)) close(openCard);
    swallowClick = true;
  }, { capture: true, passive: true });
  document.addEventListener('click', (event) => {
    if (!swallowClick) return;
    swallowClick = false;
    if (openCard) close(openCard);
    event.preventDefault();
    event.stopPropagation();
  }, true);

  container.addEventListener('touchstart', (event) => {
    card = null;
    if (event.touches.length !== 1 || document.querySelector('dialog[open]')) return;
    const target = event.target.closest(rowSelector);
    if (!target || target.classList.contains('is-removing') || event.target.closest('[data-swipe-delete]')) return;
    card = target;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    startOffset = card === openCard ? -sizes(card).action : 0;
    offset = startOffset;
    swiping = false;
  }, { passive: true });

  // Not passive: once the drag is sideways it has to stop the page from scrolling.
  container.addEventListener('touchmove', (event) => {
    if (!card) return;
    const touch = event.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (!swiping) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      // Mostly vertical, already scrolling, or a pull to refresh: leave it to them.
      if (activeGesture || event.touches.length !== 1 || Math.abs(dx) <= Math.abs(dy) * 1.2 || !event.cancelable) {
        card = null;
        return;
      }
      // Starting sideways from a closed card only counts when it goes left.
      if (startOffset === 0 && dx > 0) {
        card = null;
        return;
      }
      swiping = true;
      activeGesture = 'swipe';
      if (openCard && openCard !== card) close(openCard);
      startX = touch.clientX;
    }
    event.preventDefault();
    const raw = startOffset + (touch.clientX - startX);
    // Rubber-bands past the closed position instead of sliding right.
    offset = raw > 0 ? raw * 0.2 : Math.max(raw, -card.offsetWidth);
    setOffset(card, offset, false);
  }, { passive: false });

  const end = () => {
    if (!card) return;
    const target = card;
    card = null;
    if (!swiping) return;
    swiping = false;
    if (activeGesture === 'swipe') activeGesture = null;
    // The drag ends as a swipe, not a tap, so the click that may follow must not toggle the card.
    swallowClick = true;
    if (-offset > target.offsetWidth * 0.5) remove(target);
    else if (-offset > sizes(target).action * 0.5) open(target);
    else close(target);
    // A click only follows a touch that did not move; clear the flag so it cannot eat the next real tap.
    swallowTimer = setTimeout(() => { swallowClick = false; }, 400);
  };
  container.addEventListener('touchend', end);
  container.addEventListener('touchcancel', end);

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-swipe-delete]');
    if (!button) return;
    event.stopPropagation();
    remove(button.closest(rowSelector));
  });
}

// iOS ignores `user-scalable=no`, so its pinch gestures are cancelled by hand; double-tap
// zoom is off through `touch-action` in the stylesheet.
function preventZoom() {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((type) => {
    document.addEventListener(type, (event) => event.preventDefault(), { passive: false });
  });
  document.addEventListener('touchmove', (event) => {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  }, { passive: false });
}

function setupPullToRefresh() {
  const indicator = elements.pullIndicator;
  let startX = 0;
  let startY = 0;
  let distance = 0;
  let tracking = false;
  let pulling = false;
  let busy = false;

  const show = (pull, dragging) => {
    indicator.classList.toggle('is-dragging', dragging);
    indicator.classList.toggle('is-armed', dragging && pull >= PULL_THRESHOLD);
    indicator.style.setProperty('--pull', `${pull}px`);
    indicator.style.setProperty('--pull-turn', `${(pull / PULL_THRESHOLD) * 270}deg`);
    indicator.style.opacity = String(Math.min(1, pull / (PULL_THRESHOLD * 0.6)));
  };
  const stop = () => {
    tracking = false;
    if (!pulling) return false;
    pulling = false;
    if (activeGesture === 'pull') activeGesture = null;
    return true;
  };

  document.addEventListener('touchstart', (event) => {
    tracking = !busy && event.touches.length === 1 && window.scrollY <= 0 && !document.querySelector('dialog[open]');
    if (!tracking) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    distance = 0;
  }, { passive: true });

  // Not passive: the pull has to cancel the browser's own scroll (and on iOS, its bounce and pull-to-refresh).
  document.addEventListener('touchmove', (event) => {
    if (!tracking) return;
    const touch = event.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (!pulling) {
      if (dx === 0 && dy === 0) return;
      // Sideways, upward, or already scrolled: ordinary scrolling. If the browser has already
      // committed to scrolling (not cancelable), leave the gesture to it as well.
      if (activeGesture || event.touches.length !== 1 || dy <= 0 || Math.abs(dx) > dy || window.scrollY > 0 || !event.cancelable) {
        tracking = false;
        return;
      }
      pulling = true;
      activeGesture = 'pull';
    }
    if (event.cancelable) event.preventDefault();
    distance = Math.min(Math.max(dy, 0) * 0.5, PULL_MAX);
    show(distance, true);
  }, { passive: false });

  document.addEventListener('touchend', async () => {
    if (!stop()) return;
    if (distance < PULL_THRESHOLD) {
      show(0, false);
      return;
    }
    busy = true;
    indicator.classList.add('is-refreshing');
    show(PULL_REST, false);
    const started = Date.now();
    try {
      await refreshCurrentView();
    } catch (error) {
      // Each view reports its own errors in its status banner.
    }
    // A refresh with nothing to fetch finishes at once; keep the spinner long enough to be seen.
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 500 - (Date.now() - started))));
    indicator.classList.remove('is-refreshing');
    show(0, false);
    busy = false;
  });

  document.addEventListener('touchcancel', () => {
    if (stop()) show(0, false);
  });
}

// Lets the next page load tell an update reload by the app apart from one by the user.
function markAppReload() {
  try {
    sessionStorage.setItem(APP_RELOAD_KEY, '1');
  } catch (error) {
    // Without storage the update reload just fetches results once more.
  }
}

// True when the user reloaded the page: the browser's reload button, or a pull-to-refresh
// the browser would not let the app take over.
function isUserReload() {
  let byApp = false;
  try {
    byApp = sessionStorage.getItem(APP_RELOAD_KEY) === '1';
    sessionStorage.removeItem(APP_RELOAD_KEY);
  } catch (error) {
    byApp = false;
  }
  const [navigation] = performance.getEntriesByType?.('navigation') || [];
  return !byApp && navigation?.type === 'reload';
}

function setupServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // A controller change while one was already active means a new version was deployed.
  // The very first install also fires it, but there is nothing to reload then.
  let hasController = Boolean(navigator.serviceWorker.controller);
  let reloadPending = false;
  const isBusy = () => Boolean(refreshInFlight || favouritesSync || favouritesLookup || document.querySelector('dialog[open]'));
  const reloadWhenIdle = () => {
    if (!reloadPending) return;
    // Don't yank the page away mid-refresh or while a dialog is being filled in;
    // reload as soon as the app is hidden instead, where nobody sees it.
    if (document.visibilityState === 'visible' && isBusy()) return;
    reloadPending = false;
    markAppReload();
    window.location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    reloadPending = true;
    reloadWhenIdle();
  });
  window.addEventListener('load', async () => {
    const registration = await navigator.serviceWorker.register('./sw.js').catch(() => null);
    if (!registration) return;
    // Home-screen apps on iOS are usually resumed rather than relaunched, which skips the
    // browser's own update check, so check every time the app comes back to the foreground.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
      else reloadWhenIdle();
    });
  });
}

// styles.css loads without blocking the first paint (see index.html), so the app starts once it
// has arrived: before that, views would render, scroll and measure unstyled.
function whenStylesLoaded() {
  const link = document.getElementById('app-styles');
  if (!link || link.media === 'all') return Promise.resolve();
  return new Promise((resolve) => {
    link.addEventListener('load', resolve, { once: true });
    // Offline with nothing cached there are no styles to wait for; show what there is.
    link.addEventListener('error', resolve, { once: true });
  });
}

// Fades out the splash from index.html once the first view is styled and on screen. Fonts get a
// short grace period so the text doesn't visibly swap typefaces right after the splash goes.
async function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  await Promise.race([document.fonts?.ready, new Promise((resolve) => setTimeout(resolve, 400))]);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    splash.remove();
    return;
  }
  splash.addEventListener('transitionend', () => splash.remove(), { once: true });
  setTimeout(() => splash.remove(), 500);
  splash.classList.add('is-done');
}

setupServiceWorker();
whenStylesLoaded().then(() => {
  route();
  setupPullToRefresh();
  // The cards sit 20px apart (.results), a gap that folds away with the card.
  setupSwipeToDelete(elements.results, { rowSelector: '.participant[data-person]', onRemove: (row) => removePerson(row.dataset.person), collapseMargin: '-20px' });
  setupSwipeToDelete(elements.favouritesList, { rowSelector: '[data-favourite]', onRemove: (row) => removeLocalFavourite(row.dataset.favourite) });
  setupTabLens();
  setupReorderDrag();
  preventZoom();
  // The setup page already loads the live events on its own.
  if (state && isUserReload()) refreshCurrentView();
  hideSplash();
});
