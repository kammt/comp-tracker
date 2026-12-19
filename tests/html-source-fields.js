// The fields of the scoring.dance API's answers that HtmlSource (html-source.js) can fill, for
// comparing the two: tests/html-source.spec.js and tests/real-site.spec.js.

// The API's answers without what the pages don't show: a judge's `ignored`, the points a
// callback is worth, judge comments, participant IDs.
export function resultFields(result) {
  return {
    event: result.event,
    is_final: result.is_final,
    round: result.round,
    name: result.name,
    lists: result.lists.map((list) => ({
      judges: list.judges ? list.judges.map(({ name, cj }) => ({ name, cj })) : null,
      // The API sums callback points in floating point (event 467's 43.099999999999994); the
      // page shows them rounded.
      rows: list.rows.map(({ points, judgecomments, ...row }) => ({ ...row, total: Math.round(row.total * 100) / 100 })),
    })),
  };
}

export function heatListFields(list) {
  const people = (items) => items.map(({ pid, ...person }) => person);
  return {
    id: list.id,
    name: list.name,
    num_heats: list.num_heats,
    heats: Object.fromEntries(Object.entries(list.heats).map(([key, heat]) => [key, { heat: heat.heat, leader: people(heat.leader), follower: people(heat.follower) }])),
  };
}

export function participantFields(info, { heats = true } = {}) {
  return {
    bib: info.bib,
    name: info.name,
    competitions: info.competitions.map((competition) => ({
      name: competition.name,
      role: competition.role,
      partner_name: competition.partner_name,
      rounds: competition.rounds.map(({ id, type, is_canceled, is_in, heats: roundHeats }) => ({ id, type, is_canceled, is_in, heats: heats ? roundHeats : [] })),
    })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

// Without the cut, and without the start times the event hides.
export function roundFields(round) {
  return {
    id: round.id,
    name: round.name,
    start: round.start && !round.start.hidden ? round.start : null,
    // The website source doesn't read the heat list of a round whose results are out (the app
    // only needs to know it has heats or results), so it doesn't know how many it had.
    heats: round.results_published ? null : round.heats,
    results_published: round.results_published,
    status: round.status,
  };
}

export function eventFields({ id, name, country, start, end }) {
  return { id, name, country, start: { unix: start.unix }, end: { unix: end.unix } };
}
