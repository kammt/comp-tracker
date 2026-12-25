// HtmlSource: reads scoring.dance's public web pages (the enUS ones), as anyone's browser does,
// and turns them into the shapes the scoring.dance API documents (see data-source.js). The site
// sends its pages with `Access-Control-Allow-Origin: *`, so the app can read them directly. Only
// the competition schedule comes without, so start times need a `proxy` (see schedule()).
//
// Which pages answer what:
//   events()         /enUS/ (current and upcoming events) and /enUS/recent (past ones)
//   rounds()         /events/<id>/wall (the round list), /results/ (what is published, and
//                    rounds that had no heat list), the /wall/<round>.html of each round not
//                    published yet (heats) and /wall/schedule?act=getdatajson (times)
//   participant()    /events/<id>/wall?q=<bib> (the competitor card), and the results of rounds
//                    that had no heat list (see addResultsOnlyRounds)
//   roundResult()    /events/<id>/results/<round>.html
//   heatList()       /events/<id>/wall/<round>.html
//   alternates()     /events/<id>/wall/<round>.html (its Alternates card; ApiSource asks here too)
//
// Once an event is over, scoring.dance closes its wall: every /wall address redirects to the
// results (event 467 did within a week). So pages are recognised by what they contain, which
// also works through a proxy that follows the redirect without saying so.
//
// The site sits behind Cloudflare, which keeps wall pages for up to 2 minutes and results pages
// for up to 10, so what this source reads can lag that much. Each page carries a Last-Modified
// date, so the browser asks with it (see request) and a page it already has costs no download.
//
// Data use: a page is 9–12 KB where the API's answer is 1–3 KB, so this source keeps what can't
// change (published results, rounds' heat counts) and skips what it doesn't need (the heat lists
// of rounds whose results are out).

// Long enough for a slow phone connection at a crowded venue, short enough that a request the
// network swallowed doesn't leave the app "Refreshing…" for good.
const SITE_TIMEOUT_MS = 15000;
// One refresh asks for the same page more than once (the round list, then the heat list of each
// watched round); within this long they share one request.
const SITE_PAGE_MEMO_MS = 5000;
// The event lists change a few times a day.
const SITE_EVENTS_MEMO_MS = 60000;
// The event lists give each event's time zone, but not always (event 215 has none) and not
// always a real one ("CET", "PST"). scoring.dance is run from Germany, and the API's times for
// event 215 are Berlin's.
const SITE_DEFAULT_TIME_ZONE = 'Europe/Berlin';
const SITE_ROUND_STAGES = ['prelim', 'quarter', 'semi', 'final'];

class HtmlSource extends DataSource {
  constructor({ proxy = '', siteUrl = window.COMPTRACKER_SITE_URL || 'https://scoring.dance/', timeoutMs = SITE_TIMEOUT_MS, fetch = window.fetch.bind(window) } = {}) {
    super();
    this.proxy = String(proxy || '').trim();
    this.siteUrl = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
    this.timeoutMs = timeoutMs;
    this.fetchPage = fetch;
    // path → { expires, promise } (see load)
    this.pages = new Map();
    // What is known for good about each round ("<event>/<round>"), so a refresh only asks for
    // pages that can still change: whether its results are out, how many heats it has, and,
    // once its results are out, its heat lists and results themselves.
    this.roundInfos = new Map();
    this.publishedLists = new Map();
    this.results = new Map();
    // event id → time zone, from the event lists.
    this.timeZones = new Map();
    this.scheduleUnreadable = false;
    // Events whose wall has closed (see wallPage).
    this.closedEvents = new Set();
  }

  // The pages have no search and never show a start time the event hides (nor, without a proxy,
  // any; see schedule()). Partner bibs in finals come from the structured data (JSON-LD) the
  // results pages carry for search engines. The site's WSDC registry pages answer anything but
  // a browser with a challenge page, so WSDC numbers can't be looked up here.
  get capabilities() {
    return { search: false, partnerBibs: true, startTimes: false, wsdc: false };
  }

  // ---- events.list ----

  async events() {
    const [current, recent] = await Promise.all([this.eventList('enUS/'), this.eventList('enUS/recent')]);
    const events = new Map();
    [...current, ...recent].forEach((event) => {
      // The API lists cancelled events too (event 47 was "cancelled_corona"), but they never
      // have anything to follow.
      if (/cancel/i.test(event.event_status || '') || events.has(String(event.id))) return;
      const timeZone = siteTimeZone(event.timezone);
      events.set(String(event.id), {
        id: String(event.id),
        name: event.name,
        country: event.country || '',
        start: { unix: siteZonedTime(event.dt_event_from, timeZone).unix },
        end: { unix: siteZonedTime(event.dt_event_to, timeZone).unix },
      });
    });
    return [...events.values()].sort((a, b) => Number(b.id) - Number(a.id));
  }

  // The events a list page shows, as the objects its script hands to processEvents(). The
  // first "processEvents(" on the page is the method itself, so look for one with an array.
  async eventList(path) {
    const page = await this.load(path, SITE_EVENTS_MEMO_MS);
    if (!page.ok) throw siteStatusError(page);
    const pattern = /processEvents\(\s*\[/g;
    let match;
    while ((match = pattern.exec(page.text))) {
      const start = match.index + match[0].length - 1;
      const end = siteJsonEnd(page.text, start);
      if (end < 0) continue;
      try {
        const events = JSON.parse(page.text.slice(start, end));
        events.forEach((event) => this.timeZones.set(String(event.id), siteTimeZone(event.timezone)));
        return events;
      } catch {
        // Not the list after all; keep looking.
      }
    }
    throw dataSourceError('network', 'scoring.dance sent a page that could not be read.');
  }

  // An event's time zone. Current events are on the start page; past ones need the other list.
  async eventTimeZone(eventId) {
    for (const path of ['enUS/', 'enUS/recent']) {
      if (this.timeZones.has(String(eventId))) break;
      await this.eventList(path).catch(() => null);
    }
    return this.timeZones.get(String(eventId)) || SITE_DEFAULT_TIME_ZONE;
  }

  // ---- rounds.list ----

  async rounds(eventId) {
    const wall = await this.wallPage(eventId, 'wall');
    const doc = siteDocument(wall);
    const kind = sitePageKind(doc);
    if (kind === 'missing') throw siteMissingEvent(wall, eventId);
    // A closed wall (see the top) leads to the results, which list the rounds that have any.
    // Heat lists and times are gone by then.
    if (kind === 'results') {
      return siteRoundLinks(doc, eventId, 'results').map((round) => ({ id: round.id, name: round.name, start: null, heats: null, results_published: true, status: 'finished' }));
    }
    // An upcoming event's wall lists no rounds until its first heat lists are out (event 476),
    // though the API lists them all from the start.
    const wallRounds = siteRoundLinks(doc, eventId, 'wall');
    // A round the results index lists needs no heat list page: the app only wants to know that
    // it has heats or results. The wall doesn't say which rounds have results, so the index is
    // read first, and only the other rounds' pages after it.
    const scheduleRequest = this.schedule(eventId);
    const index = siteHasResults(doc) ? await this.resultsIndex(eventId) : [];
    const published = new Set(index.map((round) => round.id));
    const rounds = siteMergeRounds(wallRounds, index);
    const infos = await Promise.all(rounds.map((round) => (published.has(round.id) ? this.publishedRoundInfo(eventId, round.id) : this.roundInfo(eventId, round.id))));
    const schedule = await scheduleRequest;
    const starts = schedule?.some((entry) => entry.time) ? siteScheduleStarts(schedule, await this.eventTimeZone(eventId)) : [];
    const entries = siteScheduleEntries(rounds, schedule || []);
    return rounds.map((round, index) => {
      const info = infos[index];
      const key = `${eventId}/${round.id}`;
      // Once out, results stay out, even if this refresh couldn't read the results index.
      if (published.has(round.id)) info.published = true;
      if (info.published && this.roundInfos.has(key)) this.roundInfos.get(key).published = true;
      // The schedule's status 99 is what the API calls "finished"; the pages don't name the others.
      const entry = entries.get(round.id);
      const status = entry === undefined ? undefined : String(schedule[entry].status);
      return {
        id: round.id,
        name: round.name,
        start: (entry !== undefined && starts[entry]) || null,
        heats: info.heats,
        results_published: info.published,
        status: status === '99' || (status === undefined && info.published) ? 'finished' : '---',
      };
    });
  }

  // How many heats a round has and whether its results are out, from its heat list page. That
  // can't change any more once the results are out, nor (as good as) once its heats are known,
  // so the page is only asked for again before then.
  async roundInfo(eventId, roundId) {
    const key = `${eventId}/${roundId}`;
    const known = this.roundInfos.get(key);
    if (known && (known.published || known.heats > 0)) return { ...known };
    let list;
    try {
      list = await this.heatPage(eventId, roundId);
    } catch {
      // The round list is still worth having without this round's heats.
      return { heats: known?.heats ?? null, published: Boolean(known?.published) };
    }
    const info = { heats: list.heats ? list.num_heats : null, published: list.published || Boolean(known?.published) };
    this.roundInfos.set(key, info);
    if (info.published && list.heats) this.publishedLists.set(key, list.result);
    return { ...info };
  }

  // A round whose results are out, without reading its heat list: its heats as far as known.
  publishedRoundInfo(eventId, roundId) {
    const key = `${eventId}/${roundId}`;
    const info = { heats: this.roundInfos.get(key)?.heats ?? null, published: true };
    this.roundInfos.set(key, info);
    return { ...info };
  }

  // The rounds the results index lists, as [{ id, name }]. The index only exists once some are
  // out.
  async resultsIndex(eventId) {
    try {
      const page = await this.load(siteEventPath(eventId, 'results/'));
      return page.ok ? siteRoundLinks(siteDocument(page), eventId, 'results') : [];
    } catch {
      return [];
    }
  }

  // The competition schedule: [{ dayname, name, status, time }] in running order, where only a
  // day's first round has its `dayname` and a round whose start is hidden has no `time`. The
  // schedule page reads it with a POST, but a GET with the same parameter gives the same, and a
  // GET is what a proxy passes on.
  //
  // Unlike the pages, this answer comes without Access-Control-Allow-Origin (for GET and POST
  // alike, as of December 2026), so a browser only gets it through a proxy. Asked for directly
  // and failed, it isn't asked for again: the wall, read just before, came through, so the
  // network is fine.
  async schedule(eventId) {
    if (this.scheduleUnreadable) return null;
    try {
      const page = await this.load(siteEventPath(eventId, 'wall/schedule?act=getdatajson'));
      const entries = page.ok ? JSON.parse(page.text) : null;
      return Array.isArray(entries) ? entries : null;
    } catch (error) {
      if (!this.proxy && error.kind === 'network') this.scheduleUnreadable = true;
      return null;
    }
  }

  // ---- participant.info ----

  async participant(eventId, bib) {
    const page = await this.wallPage(eventId, `wall?q=${encodeURIComponent(bib)}`);
    const doc = siteDocument(page);
    const kind = sitePageKind(doc);
    if (kind === 'missing') throw siteMissingEvent(page, eventId);
    if (kind === 'results') return this.participantFromResults(eventId, bib, doc);
    const card = [...doc.querySelectorAll('.card')].find((item) => /competitor information/i.test(siteText(item.querySelector('.card-header'))));
    if (!card) throw dataSourceError('notFound', `No one has bib ${bib} at this event.`);
    const body = card.querySelector('.card-body') || card;
    const nameHeader = [...body.querySelectorAll('th')].find((header) => /^name:?$/i.test(siteText(header)));
    const competitions = [];
    // Competitions whose row has a round in grey, without a link (see addResultsOnlyRounds).
    const unlinked = new Set();
    let competition = null;
    // A competition is its name in a <div class="mt-4">, then loose "Role: …" and "Partner: …"
    // lines, then a row with a column per round. A round the dancer is in is green with their
    // heats as badges ("heat1"); one they are out of is red. The API only lists the former.
    body.childNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('mt-4')) {
        competition = { name: siteText(node), role: '', partner_name: null, rounds: [] };
        competitions.push(competition);
        return;
      }
      if (!competition) return;
      if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('row')) {
        [...node.children].forEach((column) => {
          const link = column.querySelector('a[href*="/wall/"]');
          const id = (link?.getAttribute('href').match(/\/wall\/(\d+)\.html/) || [])[1];
          if (!link && column.querySelector('.text-muted')) unlinked.add(competition);
          if (!id || !column.querySelector('.text-success')) return;
          const heats = [...column.querySelectorAll('.badge')].map((badge) => (siteText(badge).match(/heat\s*(\d+)/i) || [])[1]).filter(Boolean).map(Number);
          competition.rounds.push({ id: Number(id), type: siteText(link), is_canceled: false, is_in: true, heats });
        });
        return;
      }
      const text = siteText(node);
      const role = text.match(/^Role:\s*(.+)$/i);
      const partner = text.match(/^Partner:\s*(.+)$/i);
      if (role) competition.role = siteRole(role[1]);
      if (partner) competition.partner_name = partner[1];
    });
    if (unlinked.size && siteHasResults(doc)) await this.addResultsOnlyRounds(eventId, bib, [...unlinked], siteRoundLinks(doc, eventId, 'wall'));
    const shownBib = (siteText(card.querySelector('.card-header')).match(/#\s*(\d+)/) || [])[1] || bib;
    return { bib: siteNumber(shownBib), name: nameHeader ? siteText(nameHeader.nextElementSibling) : '', competitions };
  }

  // A round can have results without ever having had a heat list on the wall (event 476's
  // Chocolate contest Semis final). A competitor card shows such a round in grey, without a link,
  // as it shows the rounds still to come, even to those who danced it. So for a competition with
  // a grey round, its rounds that only the results index lists are looked up in their results
  // (each read once; they don't change). Heats are unknown for them, as for a closed event.
  async addResultsOnlyRounds(eventId, bib, competitions, wallRounds) {
    const onWall = new Set(wallRounds.map((round) => round.id));
    const index = (await this.resultsIndex(eventId)).filter((round) => !onWall.has(round.id));
    await Promise.all(competitions.map(async (competition) => {
      const key = siteNameKey(competition.name);
      const rounds = index.filter((round) => siteNameKey(siteRoundParts(round.name).competition) === key);
      const found = await Promise.all(rounds.map((round) => this.roundResult(eventId, round.id).then((result) => siteFindInResult(result, bib), () => null)));
      const danced = rounds.filter((round, position) => found[position]);
      if (!danced.length) return;
      danced.forEach((round) => competition.rounds.push({ id: Number(round.id), type: siteRoundParts(round.name).type, is_canceled: false, is_in: true, heats: [] }));
      // In the API's order, by ID.
      competition.rounds.sort((a, b) => a.id - b.id);
    }));
  }

  // A closed event has no competitor cards, so who danced what comes from the results: each
  // competition's first round, then its later rounds for the competitions the bib is in (one
  // request per round, but results don't change any more, so each is read once). Heats are
  // unknown by then.
  async participantFromResults(eventId, bib, doc) {
    const competitions = new Map();
    siteRoundLinks(doc, eventId, 'results').forEach((round) => {
      const { competition, type } = siteRoundParts(round.name);
      if (!competitions.has(competition)) competitions.set(competition, []);
      competitions.get(competition).push({ ...round, type });
    });
    let failed = 0;
    const find = async (round) => {
      try {
        return siteFindInResult(await this.roundResult(eventId, round.id), bib);
      } catch (error) {
        if (error.kind !== 'notPublished' && error.kind !== 'notFound') failed += 1;
        return null;
      }
    };
    let name = '';
    const found = await Promise.all([...competitions].map(async ([competitionName, rounds]) => {
      const first = await find(rounds[0]);
      if (!first) return null;
      const later = await Promise.all(rounds.slice(1).map(find));
      const entries = [first, ...later];
      name ||= first.name;
      return {
        name: competitionName,
        role: first.role,
        partner_name: first.partnerName,
        rounds: rounds.filter((round, index) => entries[index]).map((round) => ({ id: Number(round.id), type: round.type, is_canceled: false, is_in: true, heats: [] })),
      };
    }));
    const entered = found.filter(Boolean);
    if (!entered.length) {
      if (failed) throw dataSourceError('network', 'Could not read the results from scoring.dance.');
      throw dataSourceError('notFound', `No one has bib ${bib} at this event.`);
    }
    return { bib: siteNumber(bib), name, competitions: entered };
  }

  // ---- round.result ----

  // Results don't change once they are out, so each round's are read once.
  roundResult(eventId, roundId) {
    const key = `${eventId}/${roundId}`;
    if (!this.results.has(key)) {
      const promise = this.readResult(eventId, roundId);
      this.results.set(key, promise);
      promise.catch(() => { if (this.results.get(key) === promise) this.results.delete(key); });
    }
    return this.results.get(key);
  }

  async readResult(eventId, roundId) {
    const page = await this.load(siteEventPath(eventId, `results/${roundId}.html`));
    // Results an event holds back come with HTTP 200 and this note (event 476 before its
    // awards); a round that doesn't exist gives HTTP 500 and "could not be displayed".
    if (/results aren.t published yet/i.test(page.text)) throw dataSourceError('notPublished', 'scoring.dance hasn\'t published these results yet.');
    if (page.status >= 500 || (!page.ok && page.status !== 404)) throw siteStatusError(page);
    const doc = siteDocument(page);
    const tables = [...doc.querySelectorAll('#anzeige table')].filter((table) => table.querySelector('thead'));
    if (!tables.length) {
      if (page.status === 404 || sitePageKind(doc) === 'missing') throw dataSourceError('notFound', 'scoring.dance has no such round.');
      throw dataSourceError('notPublished', 'scoring.dance hasn\'t published these results yet.');
    }
    const name = siteText(doc.querySelector('#anzeige h2'));
    const lists = tables.map(siteResultTable);
    const isFinal = lists.some((list) => list.isFinal);
    const event = siteStructuredData(doc).find((item) => item['@type'] === 'Event');
    if (isFinal) await this.addPartnerBibs(eventId, roundId, lists, event);
    const { type } = siteRoundParts(name);
    return {
      ...(event?.name ? { event: { id: String(eventId), name: event.name } } : {}),
      is_final: isFinal,
      round: { type: SITE_ROUND_STAGES.includes(type) ? type : isFinal ? 'final' : 'prelim' },
      name,
      lists: lists.map(({ judges, rows }) => ({ judges, rows })),
    };
  }

  // A final's table names each partner but gives no bib. The page's structured data does
  // (follower bibs of a Jack&Jill final; couples' followers have none, as in the API). Without
  // it, the round's heat list gives the bibs by name.
  async addPartnerBibs(eventId, roundId, lists, event) {
    const rows = lists.flatMap((list) => list.rows).filter((row) => row.partner);
    if (!rows.length) return;
    const placings = Array.isArray(event?.result) ? event.result : null;
    if (placings) {
      const followers = new Map(placings.map((placing) => [String(placing.dancer?.leader?.bib ?? ''), placing.dancer?.follower]));
      rows.forEach((row) => {
        const follower = followers.get(String(row.dancer.bib));
        if (follower?.bib && siteNameKey(follower.fullname) === siteNameKey(row.partner.fullname)) row.partner.bib = String(follower.bib);
      });
      return;
    }
    const list = await this.heatList(eventId, roundId).catch(() => null);
    const people = Object.values(list?.heats || {}).flatMap((heat) => [...heat.leader, ...heat.follower]).filter((person) => person.bib);
    rows.forEach((row) => {
      const matches = people.filter((person) => siteNameKey(person.name) === siteNameKey(row.partner.fullname));
      if (matches.length === 1) row.partner.bib = matches[0].bib;
    });
  }

  // ---- round.marshlist ----

  async heatList(eventId, roundId) {
    const known = this.publishedLists.get(`${eventId}/${roundId}`);
    if (known) return known;
    const list = await this.heatPage(eventId, roundId);
    if (!list.heats) throw dataSourceError('notListed', 'The heat lists of this round aren\'t public yet.');
    if (list.published) this.publishedLists.set(`${eventId}/${roundId}`, list.result);
    return list.result;
  }

  // A round's heat list page, read: { heats (null if there are none to show), num_heats,
  // published, result (the API's shape) }.
  async heatPage(eventId, roundId) {
    const page = await this.wallPage(eventId, `wall/${roundId}.html`);
    const doc = siteDocument(page);
    const kind = sitePageKind(doc);
    // A list that isn't public (event 476's, before the event) and a round that doesn't exist
    // both come with HTTP 404 and "This marshalling list is not published yet." on the wall.
    if (kind === 'missing') {
      if (page.status >= 500 || (!page.ok && page.status !== 404)) throw siteStatusError(page);
      throw dataSourceError('notFound', 'scoring.dance has no such round.');
    }
    if (page.status >= 500) throw siteStatusError(page);
    const published = Boolean(doc.querySelector(`#anzeige a[href*="/results/${roundId}.html"]`));
    // A closed wall (see the top) shows results instead of heat lists.
    const heats = kind === 'wall' ? siteHeats(doc) : {};
    const count = Object.keys(heats).length;
    return {
      heats: count ? heats : null,
      num_heats: count,
      alternates: kind === 'wall' ? siteAlternates(doc) : [],
      published: published || kind === 'results',
      result: { id: siteNumber(roundId), name: siteText(doc.querySelector('#anzeige h2')), num_heats: count, heats },
    };
  }

  // ---- Alternates (no API call; see DataSource) ----

  // Read every time: an alternate can be called up, or the list change, until the round starts.
  async alternates(eventId, roundId) {
    return (await this.heatPage(eventId, roundId)).alternates;
  }

  // ---- participant.search ----

  async search() {
    throw this.unimplemented('search');
  }

  // ---- Requests ----

  // A page of the event's wall, or what stands in for it once the wall has closed: the results
  // index. A proxy follows the redirect there, but a browser asking directly can't, because the
  // redirect itself comes without Access-Control-Allow-Origin (event 467's), so the request just
  // fails. If the results index is there instead, the wall has closed, and isn't asked for again.
  async wallPage(eventId, rest) {
    const results = siteEventPath(eventId, 'results/');
    if (this.closedEvents.has(String(eventId))) return this.load(results);
    let page;
    try {
      page = await this.load(siteEventPath(eventId, rest));
    } catch (error) {
      if (this.proxy || error.kind !== 'network') throw error;
      page = await this.load(results).catch(() => null);
      if (!page || sitePageKind(siteDocument(page)) !== 'results') throw error;
    }
    if (sitePageKind(siteDocument(page)) === 'results') this.closedEvents.add(String(eventId));
    return page;
  }

  // A page as { status, ok, text }. Within `memoMs` of an answer (and while one is on its
  // way) the same path gets the same answer; a failure is forgotten at once.
  load(path, memoMs = SITE_PAGE_MEMO_MS) {
    const now = Date.now();
    this.pages.forEach((entry, key) => { if (entry.expires <= now) this.pages.delete(key); });
    const known = this.pages.get(path);
    if (known) return known.promise;
    const entry = { expires: Infinity, promise: this.request(path) };
    this.pages.set(path, entry);
    entry.promise.then(
      () => { entry.expires = Date.now() + memoMs; },
      () => { if (this.pages.get(path) === entry) this.pages.delete(path); },
    );
    return entry.promise;
  }

  async request(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      // `no-cache`: the browser asks every time, with the Last-Modified date of the copy it has,
      // and the site sends nothing again if the page hasn't changed. Not the default mode: the
      // pages allow serving a stale copy for years (stale-while-revalidate).
      const response = await this.fetchPage(this.pageUrl(path), { cache: 'no-cache', signal: controller.signal });
      const text = await response.text();
      return { status: response.status, ok: response.ok, text };
    } catch {
      throw dataSourceError('network', controller.signal.aborted ? 'scoring.dance took too long to answer.' : 'Could not reach scoring.dance. Check your connection.');
    } finally {
      clearTimeout(timer);
    }
  }

  // The address to ask for a page at: the page's own, or the proxy's with the page's address in
  // it, either in place of "{url}" or appended (as https://api.allorigins.win/raw?url= wants).
  pageUrl(path) {
    const url = new URL(path, this.siteUrl).href;
    if (!this.proxy) return url;
    const encoded = encodeURIComponent(url);
    return this.proxy.includes('{url}') ? this.proxy.split('{url}').join(encoded) : `${this.proxy}${encoded}`;
  }
}

// ---- Reading pages ----
// (Named site… because app.js shares this global scope.)

function siteEventPath(eventId, rest) {
  return `enUS/events/${encodeURIComponent(eventId)}/${rest}`;
}

function siteDocument(page) {
  page.doc ||= new DOMParser().parseFromString(page.text, 'text/html');
  return page.doc;
}

function siteText(node) {
  return String(node?.textContent || '').replace(/\s+/g, ' ').trim();
}

function siteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && String(value).trim() !== '' ? number : value;
}

// What an event page turned out to be: its wall (with the round list, #wallnav), its results
// (where a closed wall leads), or neither ("404 not found" for an event that doesn't exist).
function sitePageKind(doc) {
  if (doc.querySelector('#wallnav')) return 'wall';
  if (doc.querySelector('a[href*="/results/"][href$=".html"]')) return 'results';
  return 'missing';
}

function siteMissingEvent(page, eventId) {
  if (page.status >= 500 || (!page.ok && page.status !== 404)) return siteStatusError(page);
  return dataSourceError('notFound', `scoring.dance has no event ${eventId}.`);
}

function siteStatusError(page) {
  return dataSourceError('network', `scoring.dance returned error code ${page.status}.`, { status: page.status });
}

// The event's rounds a page links to, in the page's order: [{ id, name }]. The wall's links go
// to heat lists, the results pages' to results.
function siteRoundLinks(doc, eventId, kind) {
  const pattern = new RegExp(`/events/${eventId}/${kind}/(\\d+)\\.html`);
  const rounds = new Map();
  doc.querySelectorAll(`a[href*="/${kind}/"]`).forEach((link) => {
    const id = (link.getAttribute('href').match(pattern) || [])[1];
    if (id && !rounds.has(id)) rounds.set(id, { id, name: siteText(link) });
  });
  return [...rounds.values()];
}

// Whether an event's wall page links to its results, which it does once some are out.
function siteHasResults(doc) {
  return [...doc.querySelectorAll('#wallnav a[href]')].some((link) => /\/results\/?$/.test(link.getAttribute('href')));
}

// The wall's rounds with those that only the results index lists (a round can have results
// without a heat list, event 476's Chocolate contest Semis final), each put before the first wall
// round with a higher ID: the API lists rounds by ID, and so does the wall, as far as seen.
function siteMergeRounds(wallRounds, index) {
  const merged = [...wallRounds];
  const known = new Set(wallRounds.map((round) => round.id));
  index.filter((round) => !known.has(round.id)).forEach((round) => {
    const position = merged.findIndex((other) => Number(other.id) > Number(round.id));
    merged.splice(position < 0 ? merged.length : position, 0, round);
  });
  return merged;
}

// "Novice Jack&Jill semi" → { competition: 'Novice Jack&Jill', type: 'semi' }
function siteRoundParts(name) {
  const match = String(name || '').trim().match(/^(.*\S)\s+(\S+)$/);
  return match ? { competition: match[1], type: match[2].toLowerCase() } : { competition: String(name || '').trim(), type: '' };
}

function siteRole(text) {
  if (/lead/i.test(text)) return 'L';
  if (/follow/i.test(text)) return 'F';
  return '';
}

// Names as the pages and the structured data might spell them differently: without accents,
// case or punctuation.
function siteNameKey(name) {
  return String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/ł/g, 'l').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Where the JSON array or object starting at `start` ends, strings and nesting considered.
function siteJsonEnd(text, start) {
  let depth = 0;
  let inString = false;
  for (let index = start; index < text.length; index += 1) {
    const character = text[index];
    if (inString) {
      if (character === '\\') index += 1;
      else if (character === '"') inString = false;
    } else if (character === '"') inString = true;
    else if (character === '[' || character === '{') depth += 1;
    else if ((character === ']' || character === '}') && --depth === 0) return index + 1;
  }
  return -1;
}

function siteStructuredData(doc) {
  return [...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) => {
    try {
      const data = JSON.parse(script.textContent);
      return Array.isArray(data) ? data : [data];
    } catch {
      return [];
    }
  });
}

// ---- Heat lists ----

// The heats of a heat list page, as the API gives them: { "1": { heat: 1, leader: [person],
// follower: [person] } }. Each heat is a card headed "Heat 1 of 3"; a round with one heat has
// no heading. Couples are a row each (a follower without a bib of their own), a Switch prelim
// is one column of dancers (event 474's), which the API lists as leaders. The extra card of a
// semi's or final's alternates is no heat (see siteAlternates); the API leaves them out.
function siteHeats(doc) {
  const heats = {};
  doc.querySelectorAll('#anzeige .card').forEach((card) => {
    const table = card.querySelector('table.wall-list');
    if (!table) return;
    const header = siteText(card.querySelector('.card-header'));
    const number = header ? Number((header.match(/^heat\s*(\d+)/i) || [])[1]) : Object.keys(heats).length + 1;
    if (!number) return;
    const columns = [...table.querySelectorAll('thead th')].map(siteText);
    const nameColumns = { leader: columns.findIndex((text) => /^(leader|dancer)$/i.test(text)), follower: columns.findIndex((text) => /^follower$/i.test(text)) };
    const heat = heats[number] || { leader: [], follower: [], heat: number };
    table.querySelectorAll('tbody tr').forEach((row) => {
      const cells = [...row.children];
      Object.entries(nameColumns).forEach(([role, index]) => {
        if (index < 0 || !cells[index]) return;
        const person = sitePerson(cells[index], index > 0 && /bib/i.test(columns[index - 1]) ? cells[index - 1] : null, row);
        if (person) heat[role].push(person);
      });
    });
    heats[number] = heat;
  });
  return heats;
}

// The Alternates card that a semi's or final's heat list ends with: a row per place, "ALT1" in
// the middle column between the leader (bib, name) and the follower (bib, name), either of which
// can be empty (event 474's Novice semi had a third follower alternate but no third leader).
// A couple competition's alternates are couples, their followers without a bib (event 476's
// Chocolate contest semi), as in its heats. [{ number, leader, follower }], people as in heats.
function siteAlternates(doc) {
  const card = [...doc.querySelectorAll('#anzeige .card')].find((item) => /^alternates$/i.test(siteText(item.querySelector('.card-header'))));
  if (!card) return [];
  return [...card.querySelectorAll('table.wall-list tbody tr')].map((row) => {
    const cells = [...row.children];
    const middle = cells.findIndex((cell) => cell.classList.contains('wall-num'));
    const number = Number((siteText(cells[middle]).match(/alt\s*(\d+)/i) || [])[1]);
    if (middle < 2 || !number) return null;
    return {
      number,
      leader: sitePerson(cells[middle - 1], cells[middle - 2], row),
      follower: cells[middle + 2] ? sitePerson(cells[middle + 2], cells[middle + 1], row) : null,
    };
  }).filter(Boolean);
}

// A name cell (and the bib cell before it) as { bib, name, scratched, hoh }. Someone dancing
// twice in a prelim has "(1/2)" after their name. Empty cells are where one role has fewer
// dancers than the other.
function sitePerson(nameCell, bibCell, row) {
  const cell = nameCell.cloneNode(true);
  const hoh = [...cell.querySelectorAll('small')].map(siteText).find((text) => /^\(\d+\s*\/\s*\d+\)$/.test(text)) || '';
  cell.querySelectorAll('small').forEach((small) => small.remove());
  const name = siteText(cell);
  if (!name) return null;
  const bib = siteText(bibCell).replace(/^#/, '');
  const scratched = Boolean(nameCell.querySelector('del, s, .scratched')) || /scratch/i.test(row.className);
  return { bib: bib || null, name, scratched, hoh };
}

// ---- Results ----

// One results table as the API's list: { isFinal, judges: [{ name: { long, short }, cj }] or
// null, rows }. Columns: bib, name, partner (empty for a Jack&Jill prelim), a column per judge
// (headed with their initials, their full name as the title, the chief judge's with "(Chiefjudge)"),
// then the total: Σ of the callback points or, in a final, the placement.
function siteResultTable(table) {
  const headers = [...table.querySelectorAll('thead th')];
  const judgeIndexes = headers.map((header, index) => (header.hasAttribute('title') ? index : -1)).filter((index) => index >= 0);
  const bibIndex = Math.max(0, headers.findIndex((header) => header.querySelector('img[alt*="bib" i], source[srcset*="bibnumber"]')));
  const nameIndex = bibIndex + 1;
  const partnerIndex = nameIndex + 1;
  const placementIndex = headers.findIndex((header) => header.querySelector('img[alt="Placement" i], source[srcset*="placement"]'));
  const sumIndex = headers.findIndex((header) => siteText(header) === 'Σ');
  const isFinal = placementIndex >= 0;
  const totalIndex = isFinal ? placementIndex : sumIndex >= 0 ? sumIndex : (judgeIndexes.at(-1) ?? partnerIndex) + 1;
  // The results of a list without judges are blank (event 474's History prelim followers, event
  // 450's Strictly Battle final); the API gives such a list no judges.
  const judges = judgeIndexes.length ? judgeIndexes.map((index) => {
    const title = headers[index].getAttribute('title').trim();
    const cj = /\(\s*chief\s*judge\s*\)/i.test(title) || Boolean(headers[index].querySelector('.fa-crown'));
    return { name: { long: title.replace(/\s*\(\s*chief\s*judge\s*\)\s*$/i, ''), short: siteText(headers[index]) }, cj };
  }) : null;
  const rows = [...table.querySelectorAll('tbody tr')].map((row) => {
    // A scratched dancer's judge columns are one cell saying "scratched" (event 467's Newcomer
    // prelim), so cells are counted by the columns they span.
    const cells = [];
    [...row.children].forEach((cell) => {
      const span = Math.max(1, Number(cell.getAttribute('colspan')) || 1);
      for (let index = 0; index < span; index += 1) cells.push(span > 1 ? null : cell);
    });
    const nameCell = cells[nameIndex];
    // A Jack&Jill danced with one partner throughout (event 467's Avalanche prelim) gives both
    // bibs in one cell, "738/737", and the API gives each dancer theirs. A follower whose leader
    // scratched is a row of their own, "/606" and no leader (as in the API).
    const bibs = siteText(cells[bibIndex]).match(/^(\d*)\s*\/\s*(\d*)$/);
    if (!siteText(nameCell) && !bibs) return null;
    const result = { dancer: siteResultPerson(cells[bibIndex], nameCell) };
    if (siteText(cells[partnerIndex])) result.partner = siteResultPerson(null, cells[partnerIndex]);
    if (bibs) {
      result.dancer.bib = bibs[1] || null;
      if (result.partner) result.partner.bib = bibs[2] || null;
    }
    if (judges) {
      const marks = judgeIndexes.map((index) => cells[index]);
      if (isFinal) {
        result.places = marks.map((cell) => siteText(cell) || null);
      } else {
        result.prelimscores = marks.map((cell) => (cell && !cell.querySelector('.fa-gavel') ? siteCallback(siteText(cell)) : null));
        // The chief judge only scores to break a tie at the cut, shown as a gavel and the score.
        result.raws = marks.map((cell) => (cell?.querySelector('.fa-gavel') ? siteFiniteOrNull(siteText(cell)) : null));
      }
    }
    // "34.5" in a prelim, "1st" in a final, "0th" in a final no judge placed.
    result.total = siteFiniteOrNull(siteText(cells[totalIndex])) ?? 0;
    if (!isFinal) result.state = row.dataset.state || '';
    result.scratched = row.classList.contains('is_scratched');
    return result;
  }).filter(Boolean);
  return { isFinal, judges, rows };
}

function siteResultPerson(bibCell, nameCell) {
  const wsdc = nameCell?.querySelector('[data-wsdc]')?.dataset.wsdc;
  return { bib: bibCell ? siteText(bibCell) || null : null, fullname: siteText(nameCell), ...(wsdc ? { wsdc: { id: wsdc } } : {}) };
}

// A judge's mark in a prelim as the API spells it: "Yes" → YES, "No" → NO, "Alt1" → A1.
function siteCallback(text) {
  if (!text) return null;
  if (/^yes$/i.test(text)) return 'YES';
  if (/^no$/i.test(text)) return 'NO';
  const alternate = text.match(/^alt\s*(\d+)$/i);
  return alternate ? `A${alternate[1]}` : text.toUpperCase();
}

function siteFiniteOrNull(text) {
  const number = parseFloat(String(text || '').replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

// Where `bib` is in a round's results: { name, role, partnerName } or null. A prelim with two
// lists has the leaders first; otherwise the row's dancer leads and its partner follows. A
// couple's partner (no bib of their own) is the competition's partner, as the API has it.
function siteFindInResult(result, bib) {
  const wanted = String(bib).trim();
  const twoLists = !result.is_final && result.lists.length === 2;
  for (const [index, list] of result.lists.entries()) {
    for (const row of list.rows) {
      if (String(row.dancer.bib) === wanted) {
        return { name: row.dancer.fullname, role: twoLists ? (index === 0 ? 'L' : 'F') : 'L', partnerName: row.partner && !row.partner.bib ? row.partner.fullname : null };
      }
      if (row.partner?.bib && String(row.partner.bib) === wanted) return { name: row.partner.fullname, role: 'F', partnerName: null };
    }
  }
  return null;
}

// ---- Times ----

function siteTimeZone(zone) {
  if (!zone) return SITE_DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return zone;
  } catch {
    return SITE_DEFAULT_TIME_ZONE;
  }
}

const siteZoneFormats = new Map();

// How far `timeZone` is ahead of UTC at `instant` (ms since the epoch), in ms.
function siteZoneOffset(instant, timeZone) {
  if (!siteZoneFormats.has(timeZone)) {
    siteZoneFormats.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  }
  const parts = Object.fromEntries(siteZoneFormats.get(timeZone).formatToParts(new Date(instant)).map((part) => [part.type, Number(part.value)]));
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
  return wall - Math.floor(instant / 1000) * 1000;
}

// A local time ("2026-12-10 00:00:00", or the ms of that wall clock time read as UTC) in
// `timeZone` as the API gives times: { unix, str } with the offset in `str`. The offset is
// looked up twice, so a time near a daylight saving change gets the offset it has itself.
function siteZonedTime(local, timeZone) {
  let wall = local;
  if (typeof local === 'string') {
    const match = local.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!match) return { unix: null, str: '' };
    wall = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] || 0));
  }
  let offset = siteZoneOffset(wall, timeZone);
  offset = siteZoneOffset(wall - offset, timeZone);
  const minutes = Math.round(offset / 60000);
  const sign = minutes < 0 ? '-' : '+';
  const pad = (value) => String(Math.abs(value)).padStart(2, '0');
  const str = `${new Date(wall).toISOString().slice(0, 19)}${sign}${pad(Math.trunc(minutes / 60))}:${pad(minutes % 60)}`;
  return { unix: Math.round((wall - offset) / 1000), str };
}

// Which schedule entry is which round, by name. Two rounds can share a name (event 476 has two
// "Chocolate contest Semis semi"), and the schedule doesn't give round IDs, so the rounds of a
// name, in ID order (as they were made), take its entries in turn.
function siteScheduleEntries(rounds, schedule) {
  const entries = new Map();
  const byName = new Map();
  schedule.forEach((entry, index) => {
    const key = siteNameKey(entry.name);
    byName.set(key, [...(byName.get(key) || []), index]);
  });
  const ids = [...rounds].sort((a, b) => Number(a.id) - Number(b.id));
  const taken = new Map();
  ids.forEach((round) => {
    const key = siteNameKey(round.name);
    const turn = taken.get(key) || 0;
    taken.set(key, turn + 1);
    const index = byName.get(key)?.[turn];
    if (index !== undefined) entries.set(round.id, index);
  });
  return entries;
}

// The schedule's times as the API's round starts, entry by entry (null for one without a time).
// A day's first round carries its date ("Friday, 12/11/2026", month first), the others none; a
// time earlier than the one before it is after midnight.
function siteScheduleStarts(schedule, timeZone) {
  const starts = schedule.map(() => null);
  let day = null;
  let previous = -1;
  let nextDay = 0;
  schedule.forEach((entry, index) => {
    const date = String(entry.dayname || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (date) {
      day = { year: Number(date[3]), month: Number(date[1]), date: Number(date[2]) };
      previous = -1;
      nextDay = 0;
    }
    const time = String(entry.time || '').trim().match(/^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i);
    if (!day || !time) return;
    const minutes = ((Number(time[1]) % 12) + (/p/i.test(time[3]) ? 12 : 0)) * 60 + Number(time[2]);
    if (minutes < previous) nextDay = 1;
    previous = minutes;
    const wall = Date.UTC(day.year, day.month - 1, day.date + nextDay, 0, minutes);
    const { unix, str } = siteZonedTime(wall, timeZone);
    starts[index] = { unix, iso8601: str, hidden: false };
  });
  return starts;
}
