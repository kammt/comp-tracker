// A stand-in for scoring.dance and SwingPoints that also serves the app itself, so the
// tests run the real app against crafted API responses on one origin. The tests point the
// app at it by setting window.COMPTRACKER_API_URL and COMPTRACKER_SWINGPOINTS_URL.
//
//   node tests/mock-server.mjs            → http://localhost:4173 (PORT to change it)
//
// Every test gets its own copy of the mock data under /mock/<test id>/ (api/, graphql and
// state), so tests run in parallel. A test changes what its APIs return with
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
  // The SwingPoints account has a dancer profile set: Grace Hopper, who also follows herself.
  swingPointsProfile: false,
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

function roundsList(state) {
  const start = (time) => ({ iso8601: `2026-11-24T${time}:00+01:00`, hidden: false });
  // Like the real API at times, a final comes before its prelim; the app puts them in order.
  return [
    { id: FINAL, name: 'Novice Jack&Jill final', heats: state.resultsReleased ? 1 : 0, results_published: state.jackJillFinalScored, start: start('18:00') },
    { id: PRELIM, name: 'Novice Jack&Jill prelim', heats: 3, results_published: state.resultsReleased, start: start('10:00') },
    { id: STRICTLY_PRELIM, name: 'Strictly Novice prelim', heats: 2, results_published: state.resultsReleased, start: start('12:00') },
    { id: STRICTLY_FINAL, name: 'Strictly Novice final', heats: state.resultsReleased ? 1 : 0, results_published: state.strictlyFinalScored || state.strictlyFinalUnjudged, start: start('19:00') },
    { id: ROUTINES_FINAL, name: 'Routines final', heats: 1, results_published: false, start: start('20:00') },
    ...(state.advancedAdded ? [{ id: ADVANCED_PRELIM, name: 'Strictly Advanced prelim', heats: 1, results_published: false, start: start('21:00') }] : []),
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
    if (state.resultsReleased && (bib === '1' || bib === '2')) rounds.push({ id: FINAL, type: 'final', is_in: true, heats: [1] });
    const partner = bib === '1' && state.jackJillPartnerNamed ? PEOPLE[4].name : '';
    competitions.push({ name: 'Novice Jack&Jill', role: person.role, partner_name: partner, rounds });
  }
  // Followers' own info leaves out the couple competitions they dance under someone else's bib.
  // A leader dancing twice is listed once, with all their heats, and with the first partner.
  const strictly = strictlyCouples(state).filter((couple) => String(couple.leader) === bib);
  if (strictly.length) {
    const rounds = [{ id: STRICTLY_PRELIM, type: 'prelim', is_in: true, heats: strictly.map((couple) => couple.heat).sort() }];
    if (state.resultsReleased && strictly.some((couple) => couple.final)) rounds.push({ id: STRICTLY_FINAL, type: 'final', is_in: true, heats: [1] });
    competitions.push(coupleCompetition('Strictly Novice', strictly[0], rounds));
  }
  const advanced = state.advancedAdded && ADVANCED.find((couple) => String(couple.leader) === bib);
  if (advanced) competitions.push(coupleCompetition('Strictly Advanced', advanced, [{ id: ADVANCED_PRELIM, type: 'prelim', is_in: true, heats: [advanced.heat] }]));
  const routine = ROUTINES.find((couple) => String(couple.leader) === bib);
  if (routine) competitions.push(coupleCompetition('Routines', routine, [{ id: ROUTINES_FINAL, type: 'final', is_in: true, heats: [routine.heat] }]));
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

function marshList(roundId, state) {
  switch (roundId) {
    case String(WINTER_PRELIM): {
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
    case String(STRICTLY_PRELIM): return ok({ heats: coupleHeats(strictlyCouples(state)) });
    case String(STRICTLY_FINAL): {
      if (state.strictlyFinalBroken) return apiError(500, 'Internal error');
      const finalists = strictlyCouples(state).filter((couple) => couple.final).map((couple) => ({ ...couple, heat: 1 }));
      return state.resultsReleased ? ok({ heats: coupleHeats(state.charlesTwiceInPrelim ? finalists : [...finalists, SECOND_COUPLE]) }) : notPublic();
    }
    case String(ADVANCED_PRELIM): return state.advancedAdded ? ok({ heats: coupleHeats(ADVANCED) }) : notPublic();
    case String(ROUTINES_FINAL):
      if (state.routinesBroken) return apiError(500, 'Internal error');
      return state.routinesListed ? ok({ heats: coupleHeats(ROUTINES) }) : notPublic();
    default: return notPublic();
  }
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
      ? [row(grace, 2, ['YES', 'YES'], 'cb'), row(SECOND_COUPLE, 2, ['YES', 'YES'], 'cb'), row(rozsa, 1, ['A1', 'NO'], 'alt1'), row(hedy, 1, ['NO', 'A1'], 'alt1'), row(mary, 0, ['NO', 'NO'], '')]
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
      return ok(event === String(EVENT_ID) ? roundsList(state) : event === String(WINTER_ID) ? winterRoundsList(state) : []);
    }
    case 'participant.info':
      return params.get('event') === String(WINTER_ID) ? winterInfo(params.get('bib'), state) : participantInfo(params.get('bib'), state);
    case 'participant.search':
      return ok({ results: params.get('event') === String(WINTER_ID) ? winterSearch(params.get('q') || '') : search(params.get('q') || '', state) });
    case 'round.marshlist': return marshList(params.get('round'), state);
    case 'round.result': return roundResult(params.get('round'), state);
    default: return apiError(1, `Unknown method ${method}`);
  }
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

// ---- The server ----

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function send(response, status, body, type = 'application/json') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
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
      if (api) return send(response, 200, scoringDance(api[1], url.searchParams, stateOf(id)));
      if (rest === 'graphql' && request.method === 'POST') {
        return send(response, 200, swingPoints(await readBody(request), request.headers.authorization, stateOf(id)));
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
