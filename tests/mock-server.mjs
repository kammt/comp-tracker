// A stand-in for scoring.dance and SwingPoints that also serves the app itself, so the
// tests run the real app against crafted API responses on one origin. The tests point the
// app at it with the data source settings they save (an API address) or
// window.COMPTRACKER_API_URL (standing in for RapidAPI's), COMPTRACKER_SITE_URL (for
// scoring.dance's own address), COMPTRACKER_SWINGPOINTS_URL and COMPTRACKER_WSDC_URL (the WSDC
// registry's lookup).
//
//   node tests/mock-server.mjs            → http://localhost:4173 (PORT to change it)
//
// It serves scoring.dance twice over, from the same data: the API (api/) and the web pages
// (site/, for the app's "Website" source, made from the API's answers; see the section on them).
//
// Every test gets its own copy of the mock data under /mock/<test id>/ (api/, site/, graphql,
// wsdc/ and state), so tests run in parallel. A test changes what its APIs return with
// POST /mock/<test id>/state, which is merged into that test's state.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT) || 4173;

const EVENT_ID = 393;
// A second event running at the same time, for tracking two at once. Its bibs start at 1
// again, so bib 1 is Ada Lovelace at one event and Katherine Johnson at the other.
const WINTER_ID = 512;
const SWINGPOINTS_LOGIN = { email: 'dancer@example.com', password: 'correct horse' };

const INITIAL_STATE = {
  // The prelims' results and the finals' heat lists are out.
  resultsReleased: false,
  // The finals' heat lists are out, with their alternates on the website, but the prelims'
  // results aren't yet (as event 476's Chocolate contest semi was).
  finalsListed: false,
  // The event is over and the website has closed its wall: every wall page redirects to the
  // results without letting other origins read the redirect (as event 393's does), so the
  // browser sees a failed request. The API still gives the heat lists.
  wallClosed: false,
  // Ada was moved from heat 2 to heat 3 (a change to her info that isn't a result).
  adaMovedHeat: false,
  // The Routines final's heat list is public (it starts out private, as lists often do).
  routinesListed: false,
  // Requests for the Routines heat list fail (a server error, not a private list).
  routinesBroken: false,
  // The Strictly final is scored. Charles dances it twice: with Lise Meitner and with Hedy.
  strictlyFinalScored: false,
  // The Strictly final's results are out, but the judges didn't place it: its one list comes without
  // judges and every total is 0 (as event 450's Strictly Battle final did).
  strictlyFinalUnjudged: false,
  // Hedy Lamarr entered the Jack&Jill late, so she has a bib from then on.
  hedyRegistered: false,
  // Someone else called Hedy Lamarr entered the Jack&Jill.
  hedyNamesake: false,
  // The organisers added a Strictly Advanced, in which Hedy follows Tim, during the event.
  advancedAdded: false,
  // With advancedAdded: its heat list isn't out yet, so only Tim's entry, which names Hedy as
  // his partner, knows the couple (as event 350's Strictly Intermediate did for bib 1260 and 524).
  advancedUnlisted: false,
  // Charles dances the Strictly prelim with Lise Meitner as well, and only that couple makes the
  // final: Hedy is out of it although Charles, under whose bib she dances, is in.
  charlesTwiceInPrelim: false,
  // Requests for the Strictly final's heat list fail (a server error).
  strictlyFinalBroken: false,
  // The round list marks rounds as published, but the event still withholds their results
  // (as event 467 did): every results request fails with error 42.
  resultsWithheld: false,
  // The prelim judged only its leaders: its followers list comes without judges, scores or
  // state (as event 474's History Jack&Jill prelim did).
  followersUnjudged: false,
  // Ada's participant info names Émilie as her Novice Jack&Jill partner, although Jack&Jill
  // partners are drawn (as event 474's History Jack&Jill named followers its leaders never danced with).
  jackJillPartnerNamed: false,
  // The Novice Jack&Jill final is scored: Ada danced it with Grace.
  jackJillFinalScored: false,
  // The winter event's Intermediate prelim is scored.
  winterResultsReleased: false,
  // The winter event's participant info requests fail (a server error).
  winterInfoBroken: false,
  // The winter event's round list requests fail (a server error).
  winterRoundsBroken: false,
  // No one is registered at the winter event yet (as events 466 and 475 the day they began): its
  // search finds no one and its heat lists are not public.
  winterNobodyRegistered: false,
  // The winter event's people are registered, but its heat lists are not public yet.
  winterListsPrivate: false,
  // A pairs contest, in which both partners have their own bib (as event 476's Chocolate contest
  // Semis): see PAIRS below.
  pairsContest: false,
  // The SwingPoints account has a dancer profile set: Grace Hopper, who also follows herself.
  swingPointsProfile: false,
  // The WSDC registry's lookup fails for every number, as its own upstream does at times.
  wsdcDown: false,
  // The API sits behind RapidAPI's gateway, which only lets requests with this key (and the
  // API's host) through and reports the plan's rate limit on every answer. '' = no gateway.
  rapidApiKey: '',
  // The API plan's request limit is used up: the gateway answers 429.
  quotaUsedUp: false,
  // scoring.dance's errors come with the HTTP status RapidAPI documents for them (404, 403,
  // 410) instead of 200.
  errorsWithStatus: false,
};
const states = new Map();

function stateOf(id) {
  if (!states.has(id)) states.set(id, { ...INITIAL_STATE });
  return states.get(id);
}

// `heat`: their heat in the Novice Jack&Jill prelim. Charles only dances couple competitions.
const PEOPLE = {
  1: { name: 'Ada Lovelace', role: 'L', heat: 2 },
  2: { name: 'Grace Hopper', role: 'F', heat: 2 },
  3: { name: 'Alan Turing', role: 'L', heat: 1 },
  4: { name: 'Émilie du Châtelet', role: 'F', heat: 1 },
  5: { name: 'Tim Berners-Lee', role: 'L', heat: 3 },
  6: { name: 'Mary Somerville', role: 'F', heat: 3 },
  7: { name: 'Charles Babbage' },
  8: { name: 'John von Neumann', role: 'L', heat: 3 },
  9: { name: 'Rózsa Péter', role: 'F', heat: 3 },
  10: { name: 'Hedy Lamarr', role: 'F', heat: 3, lateEntry: 'hedyRegistered' },
  11: { name: 'Hedy Lamarr', role: 'L', heat: 3, lateEntry: 'hedyNamesake' },
  // The pairs contest's (see PAIRS).
  12: { name: 'Barbara Liskov', lateEntry: 'pairsContest' },
  13: { name: 'Frances Allen', lateEntry: 'pairsContest' },
  14: { name: 'Edsger Dijkstra', lateEntry: 'pairsContest' },
  15: { name: 'Karen Spärck Jones', lateEntry: 'pairsContest' },
};

// Everyone registered so far.
function peopleOf(state) {
  return Object.entries(PEOPLE).filter(([, person]) => !person.lateEntry || state[person.lateEntry]);
}

// Like scoring.dance's search: part of a name, ignoring accents and case but not punctuation.
// `%` matches everyone.
function search(query, state) {
  const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return peopleOf(state)
    .filter(([, person]) => query === '%' || fold(person.name).includes(fold(query)))
    .map(([bib, person]) => ({ bib: Number(bib), name: person.name }));
}
const WINTER_PEOPLE = {
  1: { name: 'Katherine Johnson', role: 'L', heat: 1 },
  12: { name: 'Dorothy Vaughan', role: 'F', heat: 1 },
  13: { name: 'Margaret Hamilton', role: 'F', heat: 2 },
  14: { name: 'Claude Shannon', role: 'L', heat: 2 },
  // Competes at both events, with another bib here (3 at the other one).
  15: { name: 'Alan Turing', role: 'L', heat: 1 },
};
const WINTER_PRELIM = 501;
const WINTER_FINAL = 502;

const PRELIM = 101;
const FINAL = 102;
const STRICTLY_PRELIM = 201;
const STRICTLY_FINAL = 202;
const ROUTINES_FINAL = 301;
const ADVANCED_PRELIM = 401;
const PAIRS_PRELIM = 600;
const PAIRS_QUARTER = 601;
const PAIRS_SEMI = 602;
const PAIRS_FINAL = 603;
const JUDGES = [{ name: { short: 'AB', long: 'Anna Berg' } }, { name: { short: 'CD', long: 'Carl Dahl' } }];

// Couple competitions: the couple dances under the leader's bib and the follower has none
// there, only a name, spelled as on the couple's registration. Like on scoring.dance, that
// can differ from the follower's own registration.
const STRICTLY = [
  { leader: 3, follower: 'grace  hopper', heat: 1, final: true }, // Grace Hopper (2): case and spacing
  { leader: 8, follower: 'Rozsa Peter', heat: 1 }, // Rózsa Péter (9): accents
  { leader: 5, follower: 'Mary- Somerville', heat: 2 }, // Mary Somerville (6): punctuation
  { leader: 7, follower: 'Hedy Lamarr', heat: 2, final: true }, // no bib anywhere, until she enters the Jack&Jill
];
const ROUTINES = [{ leader: 7, follower: 'Hedy Lamarr', heat: 1 }];
const ADVANCED = [{ leader: 5, follower: 'Hedy Lamarr', heat: 1 }];
// Charles's second couple in the Strictly final, with the same bib.
const SECOND_COUPLE = { leader: 7, follower: 'Lise Meitner', heat: 1 };

// The pairs contest, as event 476's: both partners have their own bib, and dance every round
// together. Its prelim was planned but never danced. Its quarter has a heat list, its semi and
// final results. The leaders' participant info lists every round; the followers' only the
// quarter, and Karen's with a heat the quarter doesn't have. The website's heat lists give the
// followers no bib.
const PAIRS = [
  { leader: 12, follower: 13, heats: { [PAIRS_QUARTER]: 1, [PAIRS_SEMI]: 1 }, followerHeat: 1, place: 1 },
  { leader: 14, follower: 15, heats: { [PAIRS_QUARTER]: 1, [PAIRS_SEMI]: 2 }, followerHeat: 2, place: 2 },
];
const PAIRS_ROUNDS = [PAIRS_QUARTER, PAIRS_SEMI, PAIRS_FINAL];

// The Strictly's couples as they stand: with charlesTwiceInPrelim, Charles also dances the
// prelim with Lise, and that couple makes the final in place of Charles and Hedy.
function strictlyCouples(state) {
  if (!state.charlesTwiceInPrelim) return STRICTLY;
  return [...STRICTLY.map((couple) => (couple.leader === 7 ? { ...couple, final: false } : couple)), { ...SECOND_COUPLE, final: true }];
}

// ---- scoring.dance: /api/<method>.json, errors as `err.id` with HTTP 200 ----

const ok = (result) => ({ err: { id: 0 }, result });
const apiError = (id, msg) => ({ err: { id, msg } });
const notPublic = () => apiError(87, 'List is not public');

function eventsList() {
  const now = Math.floor(Date.now() / 1000);
  return [
    // Running right now, so it is listed under "Happening now".
    { id: EVENT_ID, name: ' Mock Swing Open 2026 ', country: 'Austria', start: { unix: now - 86400 }, end: { unix: now + 86400 } },
    { id: WINTER_ID, name: 'Mock Winter Swing 2026', country: 'Germany', start: { unix: now - 86400 }, end: { unix: now + 2 * 86400 } },
    { id: 12, name: 'Old Swing Classic', country: 'Germany', start: { unix: 1500000000 }, end: { unix: 1500200000 } },
  ];
}

// Whether the finals' heat lists are out.
function finalsOut(state) {
  return state.resultsReleased || state.finalsListed;
}

function roundsList(state) {
  const start = (time) => ({ iso8601: `2026-11-24T${time}:00+01:00`, hidden: false });
  // Like the real API at times, a final comes before its prelim; the app puts them in order.
  return [
    { id: FINAL, name: 'Novice Jack&Jill final', heats: finalsOut(state) ? 1 : 0, results_published: state.jackJillFinalScored, start: start('18:00') },
    { id: PRELIM, name: 'Novice Jack&Jill prelim', heats: 3, results_published: state.resultsReleased, start: start('10:00') },
    { id: STRICTLY_PRELIM, name: 'Strictly Novice prelim', heats: 2, results_published: state.resultsReleased, start: start('12:00') },
    { id: STRICTLY_FINAL, name: 'Strictly Novice final', heats: finalsOut(state) ? 1 : 0, results_published: state.strictlyFinalScored || state.strictlyFinalUnjudged, start: start('19:00') },
    { id: ROUTINES_FINAL, name: 'Routines final', heats: 1, results_published: false, start: start('20:00') },
    ...(state.advancedAdded ? [{ id: ADVANCED_PRELIM, name: 'Strictly Advanced prelim', heats: state.advancedUnlisted ? 0 : 1, results_published: false, start: start('21:00') }] : []),
    // The prelim that never took place isn't on the website's wall (`wall`), as event 476's 7626.
    ...(state.pairsContest ? [
      { id: PAIRS_PRELIM, name: 'Pairs Contest prelim', heats: null, results_published: false, start: start('13:00'), wall: false },
      { id: PAIRS_QUARTER, name: 'Pairs Contest quarter', heats: 1, results_published: false, start: start('14:00') },
      { id: PAIRS_SEMI, name: 'Pairs Contest semi', heats: 2, results_published: true, start: start('15:00') },
      { id: PAIRS_FINAL, name: 'Pairs Contest final', heats: 1, results_published: true, start: start('16:00') },
    ] : []),
  ];
}

function winterRoundsList(state) {
  const start = (time) => ({ iso8601: `2026-11-24T${time}:00+01:00`, hidden: false });
  return [
    { id: WINTER_PRELIM, name: 'Intermediate Jack&Jill prelim', heats: 2, results_published: state.winterResultsReleased, start: start('11:00') },
    { id: WINTER_FINAL, name: 'Intermediate Jack&Jill final', heats: 0, results_published: false, start: start('17:30') },
  ];
}

function winterInfo(bib, state) {
  if (state.winterInfoBroken) return apiError(500, 'Internal error');
  const person = WINTER_PEOPLE[bib];
  if (!person) return apiError(95, 'Participant not found');
  const rounds = [{ id: WINTER_PRELIM, type: 'prelim', is_in: true, heats: [person.heat] }];
  return ok({ name: person.name, competitions: [{ name: 'Intermediate Jack&Jill', role: person.role, partner_name: '', rounds }] });
}

function winterSearch(query) {
  const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return Object.entries(WINTER_PEOPLE)
    .filter(([, person]) => query === '%' || fold(person.name).includes(fold(query)))
    .map(([bib, person]) => ({ bib: Number(bib), name: person.name }));
}

function heatOf(bib, state) {
  return bib === '1' && state.adaMovedHeat ? 3 : PEOPLE[bib].heat;
}

// A couple competition as its leader's participant info lists it.
function coupleCompetition(name, couple, rounds) {
  return { name, role: 'L', partner_name: couple.follower, rounds };
}

function participantInfo(bib, state) {
  const person = Object.fromEntries(peopleOf(state))[bib];
  if (!person) return apiError(95, 'Participant not found');
  const competitions = [];
  if (person.heat) {
    const rounds = [{ id: PRELIM, type: 'prelim', is_in: true, heats: [heatOf(bib, state)] }];
    // Ada and Grace made the final.
    if (finalsOut(state) && (bib === '1' || bib === '2')) rounds.push({ id: FINAL, type: 'final', is_in: true, heats: [1] });
    const partner = bib === '1' && state.jackJillPartnerNamed ? PEOPLE[4].name : '';
    competitions.push({ name: 'Novice Jack&Jill', role: person.role, partner_name: partner, rounds });
  }
  // Followers' own info leaves out the couple competitions they dance under someone else's bib.
  // A leader dancing twice is listed once, with all their heats, and with the first partner.
  const strictly = strictlyCouples(state).filter((couple) => String(couple.leader) === bib);
  if (strictly.length) {
    const rounds = [{ id: STRICTLY_PRELIM, type: 'prelim', is_in: true, heats: strictly.map((couple) => couple.heat).sort() }];
    if (finalsOut(state) && strictly.some((couple) => couple.final)) rounds.push({ id: STRICTLY_FINAL, type: 'final', is_in: true, heats: [1] });
    competitions.push(coupleCompetition('Strictly Novice', strictly[0], rounds));
  }
  const advanced = state.advancedAdded && ADVANCED.find((couple) => String(couple.leader) === bib);
  if (advanced) competitions.push(coupleCompetition('Strictly Advanced', advanced, state.advancedUnlisted ? [] : [{ id: ADVANCED_PRELIM, type: 'prelim', is_in: true, heats: [advanced.heat] }]));
  const routine = ROUTINES.find((couple) => String(couple.leader) === bib);
  if (routine) competitions.push(coupleCompetition('Routines', routine, [{ id: ROUTINES_FINAL, type: 'final', is_in: true, heats: [routine.heat] }]));
  const leading = PAIRS.find((pair) => String(pair.leader) === bib);
  if (leading) {
    const rounds = [[PAIRS_QUARTER, 'quarter'], [PAIRS_SEMI, 'semi'], [PAIRS_FINAL, 'final']].map(([id, type]) => ({ id, type, is_in: true, heats: [leading.heats[id] || 1] }));
    competitions.push({ name: 'Pairs Contest', role: 'L', partner_name: PEOPLE[leading.follower].name, rounds });
  }
  const following = PAIRS.find((pair) => String(pair.follower) === bib);
  if (following) competitions.push({ name: 'Pairs Contest', role: 'F', partner_name: null, rounds: [{ id: PAIRS_QUARTER, type: 'quarter', is_in: true, heats: [following.followerHeat] }] });
  return ok({ name: person.name, competitions });
}

function coupleHeats(couples) {
  const heats = {};
  for (const couple of couples) {
    heats[couple.heat] ||= { heat: couple.heat, leader: [], follower: [] };
    heats[couple.heat].leader.push({ pid: String(1000 + couple.leader), bib: String(couple.leader), name: PEOPLE[couple.leader].name, scratched: false, hoh: '' });
    heats[couple.heat].follower.push({ pid: null, bib: null, name: couple.follower, scratched: false, hoh: '' });
  }
  return heats;
}

// A pairs contest round's heats: both partners with their bib, side by side.
function pairHeats(roundId) {
  const heats = {};
  const person = (bib) => ({ bib: String(bib), name: PEOPLE[bib].name, scratched: false, hoh: '' });
  for (const pair of PAIRS) {
    const number = pair.heats[roundId] || 1;
    heats[number] ||= { heat: number, leader: [], follower: [] };
    heats[number].leader.push(person(pair.leader));
    heats[number].follower.push(person(pair.follower));
  }
  return heats;
}

function marshList(roundId, state) {
  if (state.pairsContest && PAIRS_ROUNDS.map(String).includes(roundId)) return ok({ heats: pairHeats(roundId) });
  switch (roundId) {
    case String(WINTER_PRELIM): {
      if (state.winterNobodyRegistered || state.winterListsPrivate) return apiError(87, 'Marshalling list not public yet. Come back later.');
      const heats = {};
      for (const [bib, person] of Object.entries(WINTER_PEOPLE)) {
        heats[person.heat] ||= { heat: person.heat, leader: [], follower: [] };
        heats[person.heat][person.role === 'L' ? 'leader' : 'follower'].push({ bib: Number(bib), name: person.name });
      }
      return ok({ heats });
    }
    case String(PRELIM): {
      const heats = {};
      for (const [bib, person] of peopleOf(state)) {
        if (!person.heat) continue;
        const number = heatOf(bib, state);
        heats[number] ||= { heat: number, leader: [], follower: [] };
        heats[number][person.role === 'L' ? 'leader' : 'follower'].push({ bib: Number(bib), name: person.name });
      }
      return ok({ heats });
    }
    // Ada and Grace made the final (the round list gives it its one heat from then on).
    case String(FINAL):
      return finalsOut(state) ? ok({ heats: { 1: { heat: 1, leader: [{ bib: 1, name: PEOPLE[1].name }], follower: [{ bib: 2, name: PEOPLE[2].name }] } } }) : notPublic();
    case String(STRICTLY_PRELIM): return ok({ heats: coupleHeats(strictlyCouples(state)) });
    case String(STRICTLY_FINAL): {
      if (state.strictlyFinalBroken) return apiError(500, 'Internal error');
      const finalists = strictlyCouples(state).filter((couple) => couple.final).map((couple) => ({ ...couple, heat: 1 }));
      return finalsOut(state) ? ok({ heats: coupleHeats(state.charlesTwiceInPrelim ? finalists : [...finalists, SECOND_COUPLE]) }) : notPublic();
    }
    case String(ADVANCED_PRELIM): return state.advancedAdded && !state.advancedUnlisted ? ok({ heats: coupleHeats(ADVANCED) }) : notPublic();
    case String(ROUTINES_FINAL):
      if (state.routinesBroken) return apiError(500, 'Internal error');
      return state.routinesListed ? ok({ heats: coupleHeats(ROUTINES) }) : notPublic();
    default: return notPublic();
  }
}

// A round's alternates, which only the website names (the API has no call for them): Alan, whose
// prelim callback is "alt1", for the Jack&Jill final, and Rózsa with John, likewise, for the
// Strictly's (with charlesTwiceInPrelim, Charles with Hedy after them, as "alt2").
// [{ number, leader, follower }], each side a person as in marshList or null.
function alternatesOf(roundId, state) {
  if (!finalsOut(state)) return [];
  if (roundId === String(FINAL)) return [{ number: 1, leader: { bib: 3, name: PEOPLE[3].name }, follower: null }];
  if (roundId === String(STRICTLY_FINAL)) {
    const couple = (number, { leader, follower }) => ({ number, leader: { bib: leader, name: PEOPLE[leader].name }, follower: { bib: null, name: follower } });
    const [, rozsa, , hedy] = STRICTLY;
    return state.charlesTwiceInPrelim ? [couple(1, rozsa), couple(2, hedy)] : [couple(1, rozsa)];
  }
  return [];
}

function roundResult(roundId, state) {
  if (roundId === String(WINTER_PRELIM)) {
    if (!state.winterResultsReleased) return apiError(88, 'No results yet');
    const row = (bib, total, prelimscores, rowState) => ({ dancer: { bib: String(bib), fullname: WINTER_PEOPLE[bib].name }, total, prelimscores, state: rowState });
    return ok({
      is_final: false,
      lists: [
        { judges: JUDGES, rows: [row(1, 2, ['YES', 'YES'], 'cb'), row(15, 1, ['A1', 'NO'], 'alt1'), row(14, 0, ['NO', 'NO'], '')] },
        { judges: JUDGES, rows: [row(13, 2, ['YES', 'YES'], 'cb'), row(12, 1, ['A1', 'NO'], 'alt1')] },
      ],
    });
  }
  if (roundId === String(WINTER_FINAL)) return apiError(88, 'No results yet');
  if (state.pairsContest && (roundId === String(PAIRS_SEMI) || roundId === String(PAIRS_FINAL))) {
    // One list of pairs, both partners with their bib, in either round.
    const dancer = (bib) => ({ bib: String(bib), fullname: PEOPLE[bib].name });
    const isFinal = roundId === String(PAIRS_FINAL);
    const rows = PAIRS.map((pair) => ({
      dancer: dancer(pair.leader), partner: dancer(pair.follower), total: isFinal ? pair.place : 2,
      ...(isFinal ? { places: [pair.place, pair.place] } : { prelimscores: ['YES', 'YES'], state: 'cb' }),
    }));
    return ok({ is_final: isFinal, lists: [{ judges: JUDGES, rows }] });
  }
  if (state.resultsWithheld) return apiError(42, 'Event results not published yet');
  if (!state.resultsReleased) return apiError(88, 'No results yet');
  const dancer = (bib) => ({ bib: String(bib), fullname: PEOPLE[bib].name });
  if (roundId === String(PRELIM)) {
    const row = (bib, total, prelimscores, rowState) => ({ dancer: dancer(bib), total, prelimscores, state: rowState });
    return ok({
      is_final: false,
      lists: [
        { judges: JUDGES, rows: [row(1, 2, ['YES', 'YES'], 'cb'), row(3, 1, ['NO', 'A1'], 'alt1')] },
        state.followersUnjudged
          ? { rows: [2, 4].map((bib) => ({ dancer: dancer(bib), total: 0, state: '', scratched: false })) }
          : { judges: JUDGES, rows: [row(2, 2, ['YES', 'YES'], 'cb'), row(4, 0, ['NO', 'NO'], '')] },
      ],
    });
  }
  if (roundId === String(FINAL) && state.jackJillFinalScored) {
    // One list of couples, both partners with their bib.
    return ok({ is_final: true, lists: [{ judges: JUDGES, rows: [{ dancer: dancer(1), partner: dancer(2), total: 1, places: [1, 1] }] }] });
  }
  if (roundId === String(STRICTLY_PRELIM)) {
    // One list of couples: the leader as `dancer`, the follower as a `partner` without a bib.
    const row = (couple, total, prelimscores, rowState) => ({ dancer: dancer(couple.leader), partner: { bib: null, fullname: couple.follower }, total, prelimscores, state: rowState });
    const [grace, rozsa, mary, hedy] = STRICTLY;
    const rows = state.charlesTwiceInPrelim
      ? [row(grace, 2, ['YES', 'YES'], 'cb'), row(SECOND_COUPLE, 2, ['YES', 'YES'], 'cb'), row(rozsa, 1, ['A1', 'NO'], 'alt1'), row(hedy, 1, ['NO', 'A2'], 'alt2'), row(mary, 0, ['NO', 'NO'], '')]
      : [row(grace, 2, ['YES', 'YES'], 'cb'), row(hedy, 2, ['YES', 'YES'], 'cb'), row(rozsa, 1, ['A1', 'NO'], 'alt1'), row(mary, 0, ['NO', 'NO'], '')];
    return ok({ is_final: false, lists: [{ judges: JUDGES, rows }] });
  }
  if (roundId === String(STRICTLY_FINAL) && state.strictlyFinalUnjudged) {
    const row = (couple) => ({ dancer: dancer(couple.leader), partner: { bib: null, fullname: couple.follower }, total: 0, scratched: false });
    const [grace, , , hedy] = STRICTLY;
    return ok({ is_final: true, lists: [{ rows: [row(SECOND_COUPLE), row(grace), row(hedy)] }] });
  }
  if (roundId === String(STRICTLY_FINAL) && state.strictlyFinalScored) {
    const [grace, , , hedy] = STRICTLY;
    const row = (couple, total, places) => ({ dancer: dancer(couple.leader), partner: { bib: null, fullname: couple.follower }, total, places });
    const rows = state.charlesTwiceInPrelim
      ? [row(SECOND_COUPLE, 1, [1, 1]), row(grace, 2, [2, 2])]
      : [row(SECOND_COUPLE, 1, [1, 1]), row(grace, 2, [2, 3]), row(hedy, 3, [3, 2])];
    return ok({ is_final: true, lists: [{ judges: JUDGES, rows }] });
  }
  return apiError(88, 'No results yet');
}

function scoringDance(method, params, state) {
  switch (method) {
    case 'events.list': return ok(eventsList());
    case 'rounds.list': {
      const event = params.get('event');
      if (event === String(WINTER_ID) && state.winterRoundsBroken) return apiError(500, 'Internal error');
      const rounds = event === String(EVENT_ID) ? roundsList(state) : event === String(WINTER_ID) ? winterRoundsList(state) : [];
      return ok(rounds.map(({ wall, ...round }) => round));
    }
    case 'participant.info':
      return params.get('event') === String(WINTER_ID) ? winterInfo(params.get('bib'), state) : participantInfo(params.get('bib'), state);
    case 'participant.search': {
      const results = params.get('event') === String(WINTER_ID) ? (state.winterNobodyRegistered ? [] : winterSearch(params.get('q') || '')) : search(params.get('q') || '', state);
      // Like the API, it gives the first `limit` people (by bib) and leaves out the rest.
      return ok({ results: results.slice(0, Number(params.get('limit')) || undefined) });
    }
    case 'round.marshlist': return marshList(params.get('round'), state);
    case 'round.result': return roundResult(params.get('round'), state);
    case 'wsdc.dancer': {
      const dancer = WSDC_DANCERS[params.get('id')];
      if (!dancer) return apiError(10, 'dancer not found');
      return ok(scoringDanceWsdc(params.get('id'), dancer));
    }
    default: return apiError(1, `Unknown method ${method}`);
  }
}

// ---- scoring.dance's web pages: /site/enUS/…, made from the API's answers above ----
//
// HtmlSource (html-source.js) reads these in the app's "Website" mode. Every page is built from
// what the API answers for the same state, in the markup of the real pages saved under
// tests/fixtures/scoring-dance/site (less what no one reads), so the app goes through the same
// parsing as with the real site, and both modes see the same data. Where the API answers with an
// error, the page is what the site shows instead: a heat list that isn't public is the wall with
// "not published yet" and HTTP 404 (event 476's), withheld results the "aren't published yet"
// note with HTTP 200, a server error HTTP 500. The schedule's data is the one address the real
// site doesn't let other origins read, so here its connection is dropped, which the browser
// reports the same way: a request that failed.

const SITE_ROUND_LISTS = { [EVENT_ID]: roundsList, [WINTER_ID]: winterRoundsList };
// The event lists give each event's time zone; these are where the mock events are.
const SITE_TIME_ZONES = { [EVENT_ID]: 'Europe/Vienna', [WINTER_ID]: 'Europe/Berlin', 12: 'Europe/Berlin' };
const SITE_STAGES = ['prelim', 'quarter', 'semi', 'final'];

function escapeHtml(text) {
  return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// JSON in a <script>, with slashes escaped as the site's PHP (json_encode) does.
function scriptJson(value) {
  return JSON.stringify(value).replace(/\//g, '\\/');
}

// A Unix time as the event lists give it: the local time in the event's time zone,
// "2026-11-24 09:00:00".
function siteLocalTime(unix, timeZone) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const parts = Object.fromEntries(format.formatToParts(new Date(unix * 1000)).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

// "Novice Jack&Jill final" → { competition: 'Novice Jack&Jill', stage: 'final' }
function siteRoundParts(name) {
  const match = String(name).trim().match(/^(.*\S)\s+(\S+)$/);
  return match ? { competition: match[1], stage: match[2] } : { competition: String(name).trim(), stage: '' };
}

// The rounds grouped by competition, as the wall shows them: each competition's rounds in running
// order (the API lists the Novice Jack&Jill's final first), competitions in the API's order.
function siteCompetitions(rounds) {
  const competitions = new Map();
  rounds.forEach((round) => {
    const { competition } = siteRoundParts(round.name);
    if (!competitions.has(competition)) competitions.set(competition, []);
    competitions.get(competition).push(round);
  });
  const stage = (round) => SITE_STAGES.indexOf(siteRoundParts(round.name).stage);
  return [...competitions].map(([name, items]) => [name, [...items].sort((a, b) => stage(a) - stage(b))]);
}

function sitePage(title, main, scripts = '') {
  return `<!doctype html>
<html lang="en-US" DIR="LTR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <title>${escapeHtml(title)}</title>
  </head>
  <body>
    <nav class="navbar navbar-expand-md navbar-dark bg-primary sticky-md-first">
      <a class="navbar-brand" href="/enUS/">scoring.dance</a>
      <ul class="navbar-nav">
        <li class="nav-item"><a class="nav-link" href="/enUS/"><i class="fa-solid fa-home-alt"></i>Home</a></li>
        <li class="nav-item"><a class="nav-link" href="/enUS/recent"><i class="fal fa-trophy"></i> Results</a></li>
      </ul>
    </nav>
    <main id="main" role="main" class="pb-4">${main}</main>
${scripts}  </body>
</html>`;
}

// scoring.dance's "404 not found", for an event or page that doesn't exist.
function siteNotFound() {
  return [404, sitePage('404 not found', `
      <div class="container mb-4">
        <h1>404 not found</h1>
        <p>Sorry, an error has occured, Requested page not found!</p>
        <a class="btn btn-primary btn-lg" href="/"><i class="far fa-home"></i> back to main page</a>
      </div>`)];
}

function siteServerError() {
  return [500, sitePage('Error', '<div class="container mb-4"><p>This page could not be displayed.</p></div>')];
}

// The start page (current and upcoming events) and /recent (past ones) hand their events to
// processEvents() in a script, as the site's database rows (keyed by column number and name).
function siteEventList(recent) {
  const now = Date.now() / 1000;
  const events = eventsList().filter((event) => (event.end.unix < now) === recent).map((event) => {
    const timeZone = SITE_TIME_ZONES[event.id] || 'Europe/Berlin';
    const row = { id: String(event.id), name: event.name, dt_event_from: siteLocalTime(event.start.unix, timeZone), dt_event_to: siteLocalTime(event.end.unix, timeZone), timezone: timeZone, country: event.country, event_status: 'scheduled' };
    return Object.fromEntries(Object.entries(row).flatMap(([key, value], index) => [[String(index), value], [key, value]]));
  });
  const script = `
<script>
  const app = {
    methods: {
      processEvents(rawEvents) {
        const lang = "enUS";
        return rawEvents.map(event => ({ ...event, url: \`/\${lang}/events/\${event.id}/\` }));
      }
    },
    mounted() {
      // Load events from PHP
      this.events = this.processEvents(${scriptJson(events)});
    }
  };
</script>
`;
  return [200, sitePage(recent ? 'Recent results' : 'scoring.dance', '<div class="container"><div id="app"></div></div>', script)];
}

// The wall's round list (#wallnav): a "show results" button once any results are out, the
// schedule, then a group of buttons per competition. On the competitor card page (`query`) the
// buttons keep the search.
function siteWallNav(eventId, rounds, { query = '', active = null } = {}) {
  const search = query ? `?q=${encodeURIComponent(query)}` : '';
  const results = rounds.some((round) => round.results_published)
    ? `<a class="btn btn-success" href="/enUS/events/${eventId}/results/"><i class="far fa-list-ol"></i> show results</a>`
    : '';
  const groups = siteCompetitions(rounds).map(([, items]) => `<div class="btn-group-vertical d-block mb-1">${items.map((round) => {
    const current = String(round.id) === String(active) ? ' active" aria-current="page' : '';
    return `<a href="/enUS/events/${eventId}/wall/${round.id}.html${search}" class="btn btn-outline-secondary${current}">${escapeHtml(round.name)}</a>`;
  }).join('')}</div>`).join('');
  return `<section id="wallnav" class="border border-info bg-white bg-dark-black rounded my-2 p-2">
                <div class="btn-group-vertical d-block mb-1">
            ${results}</div><div class="btn-group-vertical d-block mb-1 mt-3"><a class="btn btn-outline-secondary" href="/enUS/events/${eventId}/wall/schedule"><i class="fa-regular fa-clock"></i> Competition Schedule</a></div>${groups}
            </section>`;
}

// A wall page: the search, the round list, then `content` (#anzeige) and what comes below it.
function siteWall(event, rounds, { query = '', active = null, content, below = '' }) {
  const title = event.name.trim();
  const action = active ? `/enUS/events/${event.id}/wall/${active}.html` : `/enUS/events/${event.id}/wall`;
  const heading = active ? `<a href="/enUS/events/${event.id}/wall" class="text-reset">${escapeHtml(title)}</a>` : escapeHtml(title);
  return sitePage(`${title} Competition Announcements`, `<div class="container bg-light">
    <div class="card">
        <div class="card-body">
            <h1 class="h4">${heading} - marshalling lists</h1>
            <form method="GET" action="${action}">
            <div class="input-group mb-3">
                <input type="text" class="form-control" name="q" placeholder="Search by Bib, Name or WSDC-ID" value="${escapeHtml(query)}">
                <div class="input-group-append">
                    <button class="btn btn-outline-secondary" type="submit"><i class="far fa-search"></i><span class="d-none d-sm-inline"> search</span></button>
                </div>
            </div>
            </form>
        </div>
    </div>
    <div class="row">
        <div class="col-12 col-md-3 order-2 order-md-1">
            ${siteWallNav(event.id, rounds, { query, active })}
        </div>
        <div class="col-12 col-md-9 order-1 order-md-2" id="anzeige">
            ${content}
        </div>
    </div>
    ${below}</div>`);
}

const SITE_CHOOSE = `<div class="py-4">
                <span class="mr-2 d-md-none"><i class="fas fa-hand-point-up fa-2x"></i></span>
                <p> please choose your competition</p>
            </div>`;

// The competitor card (wall?q=<bib>): the name, then per competition its name, "Role: …", the
// partner if the entry names one, and a column per round of the competition: green with the
// dancer's heats ("heat2") for a round they are in, red for one they are out of. The API's info
// only lists the former, so the others come from the round list.
function siteCompetitorCard(eventId, bib, info, rounds) {
  const competitions = info.competitions.map((competition) => {
    const own = new Map(competition.rounds.map((round) => [String(round.id), round]));
    const listed = (siteCompetitions(rounds).find(([name]) => name === competition.name)?.[1] || [])
      .map((round) => ({ id: String(round.id), type: siteRoundParts(round.name).stage }));
    const unlisted = competition.rounds.filter((round) => !listed.some((item) => item.id === String(round.id))).map((round) => ({ id: String(round.id), type: round.type }));
    const columns = [...listed, ...unlisted].map(({ id, type }) => {
      const round = own.get(id);
      const link = `<a href="/enUS/events/${eventId}/wall/${id}.html?bib=${encodeURIComponent(bib)}" class="text-reset">${escapeHtml(type)}</a>`;
      if (!round?.is_in) return `<div class="col-12 col-lg"><span class="text-danger"><i class="far fa-times"></i> ${link}</span><br/></div>`;
      const heats = (round.heats || []).map((heat) => `<span class="badge badge-secondary mr-1">heat${heat}</span>`).join('');
      return `<div class="col-12 col-lg"><b class="text-success"><i class="far fa-check"></i> ${link}</b><br/>${heats}</div>`;
    }).join('');
    const role = { L: 'Leader', F: 'Follower' }[competition.role] || '';
    const partner = competition.partner_name ? `Partner: ${escapeHtml(competition.partner_name)}<br/>` : '';
    return `<div class="mt-4" style="border-bottom:1px solid #000;"><b>${escapeHtml(competition.name)}</b></div>Role: ${role}<br/>${partner}<div class="row border" style="background: #ddd;">${columns}</div>`;
  }).join('');
  return `<section class="container"><div class="card"><div class="card-header"><b>Competitor informations for bib #${escapeHtml(bib)}</b></div><div class="card-body"><table class="table table-striped text-dark"><tr><th>Name:</th><td>${escapeHtml(info.name)}</td></tr></table>${competitions}</div></div></section>`;
}

// One heat's table: a row per leader and follower side by side (couples are a row each, the
// follower without a bib), numbered; where one role has fewer dancers, its cells are empty.
function siteHeatTable(heat) {
  const leaders = heat.leader || [];
  const followers = heat.follower || [];
  const cells = (person) => {
    if (!person) return '<td class="wall-bib"></td><td></td>';
    const bib = person.bib === null || person.bib === undefined || person.bib === '' ? '' : `#${escapeHtml(person.bib)}`;
    const name = person.scratched ? `<del>${escapeHtml(person.name)}</del>` : escapeHtml(person.name);
    const hoh = person.hoh ? ` <small class="text-muted">${escapeHtml(person.hoh)}</small>` : '';
    return `<td class="wall-bib">${bib}</td><td>${name}${hoh}</td>`;
  };
  const rows = Array.from({ length: Math.max(leaders.length, followers.length) }, (_, index) => `<tr>${cells(leaders[index])}<td class="wall-num"><span class="badge badge-secondary">${index + 1}</span></td>${cells(followers[index])}</tr>`).join('');
  return `<div class="table-responsive"><table class="table table-sm wall-list mb-0"><thead class="text-dark"><tr><th class="wall-bib">Bib</th><th>Leader</th><th class="wall-num">#</th><th class="wall-bib">Bib</th><th>Follower</th></tr></thead><tbody class="text-dark">${rows}</tbody></table></div>`;
}

// The card of a round's alternates below its heats: a row per place, "ALT1" between the leader
// and the follower, an empty side as empty cells, and no table header (event 474's).
function siteAlternatesCard(alternates) {
  if (!alternates.length) return '';
  const cells = (person) => (person ? `<td class="wall-bib">${person.bib ? `#${escapeHtml(person.bib)}` : ''}</td><td>${escapeHtml(person.name)}</td>` : '<td class="wall-bib"></td><td></td>');
  const rows = alternates.map((entry) => `<tr class="bg-light">${cells(entry.leader)}<td class="wall-num"><span class="badge badge-secondary">ALT${entry.number}</span></td>${cells(entry.follower)}</tr>`).join('');
  return `<div class="card mb-4"><div class="card-header"><h3 class="h6 mb-0">Alternates</h3></div><div class="card-body p-2 p-sm-3"><div class="table-responsive"><table class="table table-sm wall-list mb-0"><tbody class="text-dark">${rows}</tbody></table></div></div></div>`;
}

// A round's heat lists (wall/<round>.html): the round's name, a link to its results once they
// are out, a card per heat, headed "Heat 1 of 3" unless the round has only one, and the card
// of its alternates.
function siteHeatList(event, rounds, round, body, alternates = []) {
  const back = '<div class="d-md-none text-right my-2"><a href="#wallnav" class="small">All competitions <i class="far fa-arrow-down"></i></a></div>';
  if (body.err?.id === 87) {
    const note = `${back}\n<div class="alert alert-warning my-3">This marshalling list is not published yet. <a href="/enUS/events/${event.id}/wall" class="alert-link">Back to the overview</a></div>`;
    return [404, siteWall(event, rounds, { active: round.id, content: note })];
  }
  if (body.err?.id) return siteServerError();
  const heats = Object.values(body.result.heats || {}).sort((a, b) => a.heat - b.heat);
  const results = round.results_published ? `<a class="btn btn-sm btn-outline-success my-1" href="/enUS/events/${event.id}/results/${round.id}.html"><i class="far fa-list-ol"></i> Results of this round</a>` : '';
  const cards = heats.map((heat) => {
    const header = heats.length > 1 ? `<div class="card-header"><h3 class="h6 mb-0">Heat ${heat.heat} <small class="text-muted fw-normal">of ${heats.length}</small></h3></div>` : '';
    return `<div class="card mb-4">${header}<div class="card-body p-2 p-sm-3">${siteHeatTable(heat)}</div></div>`;
  }).join('');
  const content = `${back}\n<div class="d-flex flex-wrap align-items-center justify-content-between mt-2 mb-3"><h2 class="h5 mb-0">${escapeHtml(round.name)}</h2>${results}</div>${cards}${siteAlternatesCard(alternates)}`;
  return [200, siteWall(event, rounds, { active: round.id, content })];
}

// The results pages' round list: links to the results of each round that has them.
function siteResultsNav(eventId, rounds) {
  const groups = siteCompetitions(rounds.filter((round) => round.results_published)).map(([, items]) => `<div class="btn-group-vertical d-block mb-1">${items
    .map((round) => `<a href="/enUS/events/${eventId}/results/${round.id}.html" class="btn btn-outline-secondary ">${escapeHtml(round.name)}</a>`).join('')}</div>`).join('');
  return `<section class="border border-info bg-white bg-dark-black rounded my-2 p-2">${groups}</section>`;
}

function siteResultsFrame(event, rounds, content, scripts = '') {
  const title = event.name.trim();
  return sitePage(`${title} results`, `<div class="container bg-light">
    <div class="card"><div class="card-body"><h1 class="h4 text-left">${escapeHtml(title)} results</h1></div></div>
<div class="row">
        <div class="col-12 col-md-3 d-print-none">
            ${siteResultsNav(event.id, rounds)}
        </div>
        <div class="col-12 col-md-9 col-print-md-12">
            <div id="anzeige" class="py-4 scroll-x">
                ${content}
            </div>
        </div>
    </div>
</div>`, scripts);
}

// The results index (results/) exists once some results are out.
function siteResultsIndex(event, rounds) {
  if (!rounds.some((round) => round.results_published)) return siteNotFound();
  return [200, siteResultsFrame(event, rounds, '<p class="text-left"> please choose your competition</p>')];
}

const SITE_BIB_HEADER = `<th class="d-none d-md-table-cell text-center">
        <picture style="height: 1rem;">
            <source type="image/svg+xml" srcset="https://scoring.dance/skins/grey/images/icon/bibnumber_ffffff.svg?v=2" style="height: 1rem;">
            <img src="https://scoring.dance/skins/grey/images/icon/bibnumber_ffffff.png" ALT="Bib Number" style="height: 1rem;" />
        </picture></th>`;
const SITE_PLACEMENT_HEADER = `<th class="text-right"><picture style="height: 1rem;">
        <source type="image/svg+xml" srcset="https://scoring.dance/skins/grey/images/icon/placement_ffffff.svg" style="height: 1rem;">
        <img src="https://scoring.dance/skins/grey/images/icon/placement_ffffff.png" ALT="Placement" style="height: 1rem;" />
    </picture></th>`;
const SITE_MARKS = { YES: '<span style="color: #080;">Yes</span>', NO: '<span style="color: #800;">No</span>' };

function siteOrdinal(number) {
  const tens = number % 100;
  return `${number}${tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[number % 10] || 'th'}`;
}

// One list of a round's results. Columns: bib, name, partner, a column per judge (initials,
// with the full name as its title and the chief judge's marked), then Σ (the callback points)
// or, in a final, the placement ("1st"; "0th" where no judge placed anyone, as event 450's).
// A pairs contest's rows give both bibs in one cell, "12/13" (event 476's).
function siteResultTable(list, isFinal, pairs = false) {
  const judges = list.judges || [];
  const judgeHeaders = judges.map((judge) => `<th class="text-center" TITLE="${escapeHtml(judge.name.long)}${judge.cj ? ' (Chiefjudge)' : ''}" data-tooltipenabled="true">${judge.cj ? '<i class="far fa-crown" style="opacity:0.75;"></i>' : ''}${escapeHtml(judge.name.short)}</th>`).join('');
  const totalHeader = isFinal ? SITE_PLACEMENT_HEADER : '<th class="text-right">&#931;</th><th></th>';
  const rows = list.rows.map((row, index) => {
    const marks = judges.map((judge, judgeIndex) => {
      const title = ` TITLE="${escapeHtml(judge.name.long)}${judge.cj ? ' (Chiefjudge)' : ''}" data-tooltipenabled="true"`;
      if (isFinal) return `<td class="text-center"${title}>${escapeHtml(row.places?.[judgeIndex] ?? '')}</td>`;
      const raw = row.raws?.[judgeIndex];
      if (raw !== null && raw !== undefined) return `<td class="text-center"${title}><span style="font-size: 0.8rem;"><i class="fa-regular fa-gavel"></i>${raw}</span></td>`;
      const mark = row.prelimscores?.[judgeIndex];
      return `<td class="text-center"${title}>${mark ? SITE_MARKS[mark] || String(mark).replace(/^A(\d+)$/, 'Alt$1') : ''}</td>`;
    }).join('');
    const total = isFinal ? `<td class="text-right"><b>${siteOrdinal(row.total)}</b></td>` : `<td class="text-right pr-0"><b>${row.total}</b></td><td class="pl-0"></td>`;
    const state = isFinal ? '' : row.state || '';
    const kind = /^cb$/i.test(state) ? 'callback' : /^alt/i.test(state) ? 'alternate' : '';
    return `<tr class="${row.scratched ? 'is_scratched' : ''} ${kind} " data-state="${escapeHtml(state)}" data-rownum="${index + 1}"><td class="text-center d-none d-md-table-cell">${escapeHtml(pairs ? `${row.dancer.bib}/${row.partner.bib}` : row.dancer.bib)}</td><td class="">${escapeHtml(row.dancer.fullname)}</td><td class="">${escapeHtml(row.partner?.fullname || '')}</td>${marks}${total}<td class="text-center"></td></tr>`;
  }).join('');
  return `<table class="table w-100 mb-4 border-no-print"><thead class="thead-dark"><tr>${SITE_BIB_HEADER}<th></th><th></th>${judgeHeaders}${totalHeader}<th class="text-center;"><i class="fal fa-info"></i></th></tr></thead><tbody>${rows}</tbody></table>`;
}

// A round's results (results/<round>.html). A final's table names each partner without a bib;
// the structured data for search engines (JSON-LD) has both partners' bibs, where they have one.
function siteResults(event, rounds, round, body) {
  if (body.err?.id === 42 || body.err?.id === 88) {
    return [200, sitePage(`${event.name.trim()} results`, `<div class="container bg-light"><div class="row"><div class="col-12 py-4">
            <p class="text-center">Sorry, the results aren't published yet. Please wait until the awards are finished.</p>
        </div></div></div>`)];
  }
  if (body.err?.id) return siteServerError();
  const result = body.result;
  const tables = result.lists.map((list) => siteResultTable(list, result.is_final, PAIRS_ROUNDS.includes(round.id))).join('');
  const placings = result.is_final ? [{
    '@context': 'http://schema.org',
    '@type': 'Event',
    name: event.name.trim(),
    eventType: 'DanceCompetition',
    category: round.name,
    result: result.lists.flatMap((list) => list.rows).map((row) => ({
      dancer: { leader: { bib: row.dancer.bib, fullname: row.dancer.fullname }, follower: { bib: row.partner?.bib ?? null, fullname: row.partner?.fullname || '' } },
      placement: row.total,
    })),
  }] : [];
  const breadcrumbs = { '@context': 'http://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, item: { '@id': 'https://scoring.dance/enUS/', name: 'Home' } }] };
  const scripts = [...placings, breadcrumbs].map((data) => `<script type="application/ld+json">${scriptJson(data)}</script>`).join('');
  return [200, siteResultsFrame(event, rounds, `<h2 class="h5 text-left">${escapeHtml(round.name)}</h2>${tables}`, `${scripts}\n`)];
}

// Answers /site/<path>: [status, html], or null to drop the connection.
function sitePageFor(path, params, state) {
  if (path === 'enUS/' || path === 'enUS') return siteEventList(false);
  if (path === 'enUS/recent') return siteEventList(true);
  const match = path.match(/^enUS\/events\/(\d+)\/(wall|results)(?:\/(.*))?$/);
  const event = match && eventsList().find((item) => String(item.id) === match[1]);
  if (!event || !SITE_ROUND_LISTS[event.id]) return siteNotFound();
  const [, , section, rest = ''] = match;
  const rounds = SITE_ROUND_LISTS[event.id](state).filter((round) => round.wall !== false);
  const roundOf = (file) => rounds.find((round) => `${round.id}.html` === file);
  const apiParams = (extra) => new URLSearchParams({ event: String(event.id), ...extra });
  if (section === 'wall') {
    if (state.wallClosed) return null;
    if (rest === 'schedule' && params.get('act') === 'getdatajson') return null;
    if (!rest && params.has('q')) {
      const bib = params.get('q').trim();
      const info = scoringDance('participant.info', apiParams({ bib }), state);
      if (info.err?.id && info.err.id !== 95) return siteServerError();
      const content = info.err?.id ? '' : siteCompetitorCard(event.id, bib, info.result, rounds);
      return [200, siteWall(event, rounds, { query: bib, content: SITE_CHOOSE, below: content })];
    }
    if (!rest) {
      if (scoringDance('rounds.list', apiParams({}), state).err?.id) return siteServerError();
      return [200, siteWall(event, rounds, { content: SITE_CHOOSE })];
    }
    const round = roundOf(rest);
    if (!round) return siteHeatList(event, rounds, { id: rest.replace(/\.html$/, ''), name: '' }, notPublic());
    let list = scoringDance('round.marshlist', apiParams({ round: String(round.id) }), state);
    // The website lists a pairs contest's followers without their bib (event 476's 7669).
    if (PAIRS_ROUNDS.includes(round.id) && list.result) {
      list = ok({ heats: Object.fromEntries(Object.entries(list.result.heats).map(([key, heat]) => [key, { ...heat, follower: heat.follower.map((person) => ({ ...person, bib: null })) }])) });
    }
    return siteHeatList(event, rounds, round, list, alternatesOf(String(round.id), state));
  }
  if (!rest) return siteResultsIndex(event, rounds);
  const round = roundOf(rest);
  if (!round) return siteServerError();
  return siteResults(event, rounds, round, scoringDance('round.result', apiParams({ round: String(round.id) }), state));
}

// ---- RapidAPI's gateway in front of the API (see rapidApiKey, quotaUsedUp, errorsWithStatus) ----

const RAPIDAPI_HOST = 'scoring-dance.p.rapidapi.com';
const RATE_LIMIT = 500;
const ERROR_STATUSES = { 95: 404, 42: 403, 87: 410 };

// The gateway answers for itself with { message } and no `err`, as the real one does.
function gateway(headers, state) {
  if (state.quotaUsedUp) return [429, { message: 'You have exceeded the MONTHLY quota for Requests on your current plan, BASIC.' }];
  if (!state.rapidApiKey) return null;
  if (!headers['x-rapidapi-key']) return [401, { message: 'Invalid API key. Go to https://docs.rapidapi.com/docs/keys for more info.' }];
  if (headers['x-rapidapi-key'] !== state.rapidApiKey || headers['x-rapidapi-host'] !== RAPIDAPI_HOST) return [403, { message: 'You are not subscribed to this API.' }];
  return null;
}

function apiResponse(method, params, headers, state) {
  const refused = gateway(headers, state);
  if (refused) return [...refused, {}];
  const body = scoringDance(method, params, state);
  const status = state.errorsWithStatus ? ERROR_STATUSES[body.err?.id] || 200 : 200;
  if (!state.rapidApiKey) return [status, body, {}];
  state.requestsMade = (state.requestsMade || 0) + 1;
  return [status, body, { 'X-RateLimit-Requests-Limit': String(RATE_LIMIT), 'X-RateLimit-Requests-Remaining': String(RATE_LIMIT - state.requestsMade) }];
}

// ---- SwingPoints: one GraphQL endpoint ----

const TOKEN = 'mock-access-token';
const FOLLOWED = [
  { fullName: 'Alan Turing', wsdcId: 1001, roles: ['LEADER'], highestDivision: { totalPoints: 12, division: { name: 'Novice' } } },
  { fullName: 'Emilie du Chatelet', wsdcId: 1002, roles: ['FOLLOWER'], highestDivision: { totalPoints: 1, division: { name: 'Novice' } } },
  { fullName: 'Someone Elsewhere', wsdcId: 1003, roles: ['LEADER', 'FOLLOWER'], highestDivision: null },
];

const PROFILE_DANCER = { fullName: 'Grace Hopper', wsdcId: 2002, roles: ['FOLLOWER'], highestDivision: { totalPoints: 3, division: { name: 'Novice' } } };

function swingPoints({ query, variables }, authorization, state) {
  if (query.includes('authenticate')) {
    const { user, password } = variables.params;
    if (user.email !== SWINGPOINTS_LOGIN.email || password !== SWINGPOINTS_LOGIN.password) {
      return { errors: [{ message: 'Incorrect password' }], data: null };
    }
    return { data: { authenticate: { tokens: { accessToken: TOKEN } } } };
  }
  if (authorization !== `Bearer ${TOKEN}`) return { errors: [{ message: 'Not logged in' }], data: null };
  if (query.includes('profileDancer')) {
    return { data: { getUser: { profileDancer: state.swingPointsProfile ? PROFILE_DANCER : null } } };
  }
  if (query.includes('followedDancers')) {
    const followed = state.swingPointsProfile ? [...FOLLOWED, PROFILE_DANCER] : FOLLOWED;
    // Two pages, so the app has to follow the cursor.
    const page = variables.after === 'page-2' ? followed.slice(1) : followed.slice(0, 1);
    const hasNextPage = variables.after !== 'page-2';
    return { data: { getUser: { followedDancers: {
      pageInfo: { endCursor: hasNextPage ? 'page-2' : null, hasNextPage },
      edges: page.map((node) => ({ node })),
    } } } };
  }
  return { errors: [{ message: 'Unknown query' }], data: null };
}

// ---- WSDC dancers: the WSDC registry (wsdc/find.json) and scoring.dance's wsdc.dancer ----

// By WSDC number. Alan Turing is also followed on SwingPoints; Grace Hopper competes at the
// event under the same name; Ada's registry name has a middle name the event's list leaves out.
const WSDC_DANCERS = {
  1001: { first: 'Alan', last: 'Turing', role: 'Leader', division: 'Novice', points: 12, secondary: false },
  2002: { first: 'Grace', last: 'Hopper', role: 'Follower', division: 'Novice', points: 3, secondary: true },
  3003: { first: 'Ada King', last: 'Lovelace', role: 'Leader', division: null, points: null, secondary: false },
};

// The registry's answer, cut down to what it says about the dancer. It answers a number it
// doesn't know with a 503 and "upstream_unavailable", the same as when its upstream is down.
function wsdcRegistry(params, state) {
  const id = params.get('num');
  const dancer = WSDC_DANCERS[id];
  if (!dancer || state.wsdcDown) return [503, { error: 'upstream_unavailable' }];
  const other = dancer.role === 'Leader' ? 'Follower' : 'Leader';
  return [200, {
    dancer_first: dancer.first,
    dancer_last: dancer.last,
    dancer_wsdcid: Number(id),
    short_dominate_role: dancer.role,
    short_non_dominate_role: other,
    dominate_role_highest_level: dancer.division || 'N/A',
    dominate_role_highest_level_points: dancer.division ? dancer.points : 'N/A',
    non_dominate_role_highest_level: dancer.secondary ? 'Newcomer' : 'N/A',
    non_dominate_role_highest_level_points: dancer.secondary ? 0 : 'N/A',
  }];
}

function scoringDanceWsdc(id, dancer) {
  const none = { id: 0, name: 'N/A', abbr: 'N/A', points: 0 };
  const main = dancer.division ? { id: '2', name: dancer.division, abbr: dancer.division.slice(0, 3).toUpperCase(), points: String(dancer.points) } : none;
  const secondary = dancer.secondary ? { id: 1, name: 'Newcomer', abbr: 'NEW', points: 0 } : none;
  const lead = dancer.role === 'Leader';
  return {
    id: String(id),
    firstname: dancer.first,
    lastname: dancer.last,
    max_div: main,
    max_div_l: lead ? main : secondary,
    max_div_f: lead ? secondary : main,
    role_primary: lead ? 'L' : 'F',
  };
}

// ---- The server ----

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function send(response, status, body, type = 'application/json', headers = {}) {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers });
  response.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString();
  return text ? JSON.parse(text) : {};
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    const mock = url.pathname.match(/^\/mock\/([\w-]+)\/(.*)$/);
    if (mock) {
      const [, id, rest] = mock;
      const api = rest.match(/^api\/([\w.]+)\.json$/);
      if (api) {
        const [status, body, headers] = apiResponse(api[1], url.searchParams, request.headers, stateOf(id));
        return send(response, status, body, 'application/json', headers);
      }
      const site = rest.match(/^site\/(.*)$/);
      if (site) {
        const page = sitePageFor(site[1], url.searchParams, stateOf(id));
        if (!page) return request.socket.destroy();
        return send(response, page[0], page[1], 'text/html; charset=utf-8');
      }
      if (rest === 'graphql' && request.method === 'POST') {
        return send(response, 200, swingPoints(await readBody(request), request.headers.authorization, stateOf(id)));
      }
      if (rest === 'wsdc/find.json') {
        const [status, body] = wsdcRegistry(url.searchParams, stateOf(id));
        return send(response, status, body);
      }
      if (rest === 'state' && request.method === 'POST') {
        return send(response, 200, Object.assign(stateOf(id), await readBody(request)));
      }
      return send(response, 404, 'Not found', 'text/plain');
    }
    // The app's own files.
    const path = normalize(join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT) || !TYPES[extname(path)]) return send(response, 404, 'Not found', 'text/plain');
    return send(response, 200, await readFile(path), TYPES[extname(path)]);
  } catch (error) {
    return send(response, error.code === 'ENOENT' ? 404 : 500, String(error.message), 'text/plain');
  }
});

server.listen(PORT, () => console.log(`Mock server on http://localhost:${PORT}`));
