// Where CompTracker reads scoring.dance's data from. Two sources implement one interface:
//
// - HtmlSource (html-source.js) reads the public web pages, as anyone's browser does. The default.
// - ApiSource (below) calls the scoring.dance JSON API: the paid one on RapidAPI with the user's
//   key, or any other address that serves the same API (Settings → Advanced).
//
// Every method resolves to the shape the scoring.dance API documents for the call it names
// (https://rapidapi.com/goo1/api/scoring-dance), i.e. the API response's `result`. The app's
// own logic is written against those shapes, so it doesn't care which source it talks to.
// A source fills in what it can and says what it can't in `capabilities`: HtmlSource can't
// search by name (the site's search takes bibs only), has no round start times, as the
// schedule's data is the one address on scoring.dance that other sites can't read, and can't
// look up a WSDC number: the site's WSDC registry pages (wsdc/registry/<number>.html) sit behind
// a Cloudflare browser check that neither a page's fetch nor a proxy passes.
//
// Failures are Errors with a `kind` the app can act on (and a message it can show):
//   'notFound'      no such event, round or bib (API error 95 / HTTP 404)
//   'notPublished'  results are listed but the event still withholds them (API error 42, or 43
//                   for one round's / 403)
//   'notListed'     the round's heat lists are not public (yet) (API error 87 / 410)
//   'auth'          the API key is missing or not accepted
//   'quota'         the API plan's request limit is used up
//   'unsupported'   this source can't do this at all (see `capabilities`)
//   'network'       anything else: offline, timeout, server error, unreadable response
class DataSource {
  // What this source can do. The app adapts its UI and logic to the flags that are false.
  get capabilities() {
    return {
      search: true, // participant.search: find people by name, even before start lists are out
      partnerBibs: true, // round.result rows give the partner's bib, not just their name
      startTimes: true, // rounds.list gives every round's start, even ones the site hides
      wsdc: true, // wsdc.dancer: a dancer's name by WSDC number
    };
  }

  // events.list: public events, newest first. [{ id, name, country, start: { unix }, end: { unix } }]
  async events() { throw this.unimplemented('events'); }

  // rounds.list: every round of the event.
  // [{ id, name, heats, results_published, status, start: { unix, iso8601, hidden } | null }]
  async rounds(eventId) { throw this.unimplemented('rounds'); }

  // participant.info by bib: { name, competitions: [{ name, role: 'L'|'F', partner_name,
  //   rounds: [{ id, type, is_in, is_canceled, heats: [number] }] }] }
  async participant(eventId, bib) { throw this.unimplemented('participant'); }

  // round.result: { is_final, lists: [{ judges: [{ name: { short, long }, cj }], rows: [{
  //   dancer: { bib, fullname }, partner: { bib, fullname } | null, state, total,
  //   places, prelimscores, raws }] }] }
  async roundResult(eventId, roundId) { throw this.unimplemented('roundResult'); }

  // round.marshlist: { heats: { [n]: { heat, leader: [person], follower: [person] } } }
  // where person = { bib, name, scratched, hoh }
  async heatList(eventId, roundId) { throw this.unimplemented('heatList'); }

  // participant.search: { results: [{ bib, name }], count }. `q` '%' matches everyone.
  async search(eventId, q, limit) { throw this.unimplemented('search'); }

  // The alternates of a round: who dances if someone recalled to it can't, in order. [{ number,
  // leader: person | null, follower: person | null }], people as in heatList. The API has no
  // call for them: round.marshlist and marshalling.list name only the dancers recalled, and
  // rounds.list (`cut.alt`) only how many alternates there are. Round results say who they are,
  // but only once published, often long after the round they stand in for (event 476 held back
  // its Chocolate contest's results while its semi's alternates were on the wall). Only the
  // round's heat list page on the website names them, from the moment its heats are out, so
  // every source reads them there.
  async alternates(eventId, roundId) { throw this.unimplemented('alternates'); }

  // wsdc.dancer: the WSDC registry's record of a dancer. { id, firstname, lastname, role_primary:
  //   'L'|'F', max_div: div, max_div_l: div, max_div_f: div } where div = { id, name, points },
  //   id 0 and name "N/A" when they have no points.
  async wsdcDancer(id) { throw this.unimplemented('wsdcDancer'); }

  unimplemented(method) {
    return dataSourceError('unsupported', `This data source can't do ${method}.`);
  }
}

function dataSourceError(kind, message, extra = {}) {
  return Object.assign(new Error(message), { kind }, extra);
}

// ---- ApiSource: the scoring.dance JSON API ----

const RAPIDAPI_HOST = 'scoring-dance.p.rapidapi.com';
// Long enough for a slow phone connection at a crowded venue, short enough that a request the
// network swallowed doesn't leave the app "Refreshing…" for good.
const API_TIMEOUT_MS = 15000;
// As HtmlSource does with its pages: one refresh can ask the same thing twice (the round list's
// check of whether results are withheld reads a round's results, which the refresh then reads
// again), and opening an event looks it up in the event list Home just loaded. Within this long
// they share one answer.
const API_MEMO_MS = 5000;
const API_EVENTS_MEMO_MS = 60000;

// scoring.dance's own errors, as `err.id`. They can come with HTTP 200; RapidAPI documents them
// with an HTTP status as well (see API_ERROR_STATUSES).
// 43 is "Round results not published yet" (event 476's Chocolate contest rounds, December 2026).
const API_ERROR_KINDS = { 95: 'notFound', 42: 'notPublished', 43: 'notPublished', 87: 'notListed' };
const API_ERROR_STATUSES = { 404: 'notFound', 403: 'notPublished', 410: 'notListed' };

// Calls /<method>.json under `baseUrl` with the documented query parameters. Without a
// `baseUrl` it is the paid API on RapidAPI (or, in the tests, window.COMPTRACKER_API_URL standing
// in for it), which answers nothing without a key. Any other address that serves the same API
// is used as is.
class ApiSource extends DataSource {
  constructor({ baseUrl, key } = {}) {
    super();
    this.custom = Boolean(baseUrl);
    const url = baseUrl || window.COMPTRACKER_API_URL || `https://${RAPIDAPI_HOST}/`;
    this.baseUrl = url.endsWith('/') ? url : `${url}/`;
    this.key = String(key || '').trim();
    // The plan's request allowance as of the last answer, for Settings to show; null until an
    // answer said so.
    this.rateLimit = null;
    // URL → { expires, promise } (see get)
    this.answers = new Map();
    // round id → the promise of its results, kept for good (see roundResult).
    this.results = new Map();
  }

  events() {
    return this.get('events.list', { limit: 1000 }, API_EVENTS_MEMO_MS);
  }

  rounds(eventId) {
    return this.get('rounds.list', { event: eventId });
  }

  participant(eventId, bib) {
    return this.get('participant.info', { event: eventId, bib });
  }

  // Round IDs are unique across scoring.dance, so the API doesn't need the event. Results don't
  // change once they are out, so each round's are asked for once (as HtmlSource does); a failure
  // (not published yet, say) is asked for again next time.
  roundResult(eventId, roundId) {
    const key = String(roundId);
    if (!this.results.has(key)) {
      const promise = this.get('round.result', { round: roundId });
      this.results.set(key, promise);
      promise.catch(() => { if (this.results.get(key) === promise) this.results.delete(key); });
    }
    return this.results.get(key).then((result) => structuredClone(result));
  }

  heatList(eventId, roundId) {
    return this.get('round.marshlist', { round: roundId });
  }

  search(eventId, q, limit) {
    return this.get('participant.search', { event: eventId, q, limit });
  }

  // Error 10 is the API's "dancer not found".
  wsdcDancer(id) {
    return this.get('wsdc.dancer', { id }, API_EVENTS_MEMO_MS).catch((error) => {
      if (error.code === 10) error.kind = 'notFound';
      throw error;
    });
  }

  // The API doesn't name a round's alternates (see DataSource), so they come from the website,
  // whose pages any origin can read. Its own HtmlSource keeps that apart from the API's data.
  alternates(eventId, roundId) {
    this.website ||= new HtmlSource();
    return this.website.alternates(eventId, roundId);
  }

  // A call's `result`. Within `memoMs` of an answer (and while one is on its way) the same call
  // gets the same answer, each caller its own copy; a failure is forgotten at once.
  get(method, params, memoMs = API_MEMO_MS) {
    const url = `${this.baseUrl}${method}.json?${new URLSearchParams(params)}`;
    const now = Date.now();
    this.answers.forEach((entry, key) => { if (entry.expires <= now) this.answers.delete(key); });
    let entry = this.answers.get(url);
    if (!entry) {
      entry = { expires: Infinity, promise: this.request(url) };
      this.answers.set(url, entry);
      const known = entry;
      entry.promise.then(
        () => { known.expires = Date.now() + memoMs; },
        () => { if (this.answers.get(url) === known) this.answers.delete(url); },
      );
    }
    return entry.promise.then((result) => structuredClone(result));
  }

  async request(url) {
    // RapidAPI turns every request without a key away, so don't spend one finding that out.
    if (!this.custom && !this.key) throw dataSourceError('auth', 'Add your API key in Settings.');
    // Only RapidAPI wants these. Any extra header makes the browser ask a custom endpoint first
    // (a CORS preflight), which not every server that offers the API answers.
    const headers = this.key ? { 'X-RapidAPI-Key': this.key, 'X-RapidAPI-Host': RAPIDAPI_HOST } : {};
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    let response;
    let body;
    try {
      // `no-cache`: the browser asks every time, but for an answer it still has (results carry a
      // Last-Modified date) the server can say "not modified" and send nothing again.
      response = await fetch(url, { cache: 'no-cache', headers, signal: controller.signal });
      this.noteRateLimit(response.headers);
      // An error page from a proxy or gateway is no JSON; its status still says what happened.
      // A timeout while the body arrives is still a timeout, though.
      body = await response.json().catch((error) => {
        if (controller.signal.aborted) throw error;
        return undefined;
      });
    } catch (error) {
      throw dataSourceError('network', controller.signal.aborted ? 'scoring.dance took too long to answer.' : 'Could not reach scoring.dance. Check your connection.');
    } finally {
      clearTimeout(timer);
    }
    const { status } = response;
    const err = body?.err;
    if (err?.id) {
      const kind = API_ERROR_KINDS[err.id] || (!response.ok && API_ERROR_STATUSES[status]) || 'network';
      throw dataSourceError(kind, err.msg || `scoring.dance returned error ${err.id}.`, { code: err.id, status });
    }
    if (!response.ok) {
      // The RapidAPI gateway answers for itself with { message } and no `err`: a key it doesn't
      // know or that isn't subscribed gets 401 or 403 ("You are not subscribed to this API."),
      // a plan that is used up 429.
      const detail = typeof body?.message === 'string' ? body.message : '';
      if (status === 401 || status === 403) throw dataSourceError('auth', 'scoring.dance API key not accepted. Check it in Settings.', { status, detail });
      if (status === 429) throw dataSourceError('quota', 'Your scoring.dance API plan\'s request limit is used up.', { status, detail });
      if (status === 404) throw dataSourceError('network', 'No scoring.dance API found at this address.', { status, detail });
      throw dataSourceError('network', `scoring.dance returned error code ${status}.`, { status, detail });
    }
    if (!body || typeof body !== 'object') throw dataSourceError('network', 'scoring.dance sent an answer that could not be read.', { status });
    return body.result;
  }

  // RapidAPI reports the plan's allowance on every answer (as far as CORS lets the page read
  // it); the names differ between its gateways, so both spellings are read.
  noteRateLimit(headers) {
    const read = (...names) => {
      const value = names.map((name) => headers.get(name)).find((item) => item !== null && item !== '');
      return value === undefined || !Number.isFinite(Number(value)) ? null : Number(value);
    };
    const remaining = read('x-ratelimit-requests-remaining', 'x-ratelimit-remaining');
    const limit = read('x-ratelimit-requests-limit', 'x-ratelimit-limit');
    if (remaining !== null || limit !== null) this.rateLimit = { remaining, limit };
  }
}
