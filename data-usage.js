// ---- Data used today ----
// Counts what the app's requests cost in mobile data, per calendar day on this device (shown in
// Settings). Every request the app makes goes through fetch(), so this wraps it, before the other
// scripts run.
//
// Browsers don't tell a page what a request to another site took: scoring.dance, SwingPoints
// and the WSDC registry send no Timing-Allow-Origin (so Resource Timing says 0), and they
// compress their answers without a Content-Length. So each answer is estimated: its body
// compressed with gzip, which comes within a few percent of the brotli or zstd the servers use,
// plus a fixed amount for the headers both ways and whatever the request itself sends.
// A page that hasn't changed since the last time (same Last-Modified) cost only the headers:
// the browser asked with the date of its copy, and the site answered "not modified".
//
// Not counted: an update of the app, which its service worker downloads out of the page's sight
// (see sw.js).

const DATA_USAGE_KEY = 'comptracker-data-usage';
// address → Last-Modified of the copy the browser has, for the addresses asked for last.
const DATA_USAGE_SEEN_KEY = 'comptracker-data-usage-seen';
const DATA_USAGE_SEEN_LIMIT = 300;
// Request and response headers of one request over HTTP/2, roughly.
const DATA_USAGE_HEADER_BYTES = 600;

const dataUsageListeners = new Set();
let dataUsageSeen = null;
// Who is counting requests right now (see trackRequests).
const requestTrackers = new Set();

// Counts the requests started from now until the returned function is called, and how many of
// them have been answered (or failed): `onChange({ started, done })` runs after each change.
// The watch list's refresh uses it for its progress bar.
function trackRequests(onChange) {
  const tracker = { started: 0, done: 0, onChange };
  requestTrackers.add(tracker);
  return () => requestTrackers.delete(tracker);
}

// The day on this device's clock, so the count starts again at the local midnight.
function dataUsageDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Bytes used today. A count saved on an earlier day is yesterday's, so today's is 0.
function dataUsedToday() {
  try {
    const stored = JSON.parse(localStorage.getItem(DATA_USAGE_KEY));
    return stored?.day === dataUsageDay() && Number.isFinite(stored.bytes) ? stored.bytes : 0;
  } catch (error) {
    return 0;
  }
}

// Calls `listener` with today's bytes each time they change, here or in another tab.
function onDataUsage(listener) {
  dataUsageListeners.add(listener);
}

function addDataUsage(bytes) {
  if (!(bytes > 0)) return;
  // Read again each time: another tab of the app may have added to it since.
  const total = dataUsedToday() + Math.round(bytes);
  try {
    localStorage.setItem(DATA_USAGE_KEY, JSON.stringify({ day: dataUsageDay(), bytes: total }));
  } catch (error) {
    // Storage full or blocked: the count goes on for this page only, as far as it shows.
  }
  dataUsageListeners.forEach((listener) => listener(total));
}

window.addEventListener('storage', (event) => {
  if (event.key === DATA_USAGE_KEY) dataUsageListeners.forEach((listener) => listener(dataUsedToday()));
});

function dataUsageSeenPages() {
  if (dataUsageSeen) return dataUsageSeen;
  try {
    dataUsageSeen = new Map(Object.entries(JSON.parse(localStorage.getItem(DATA_USAGE_SEEN_KEY)) || {}));
  } catch (error) {
    dataUsageSeen = new Map();
  }
  return dataUsageSeen;
}

// Whether the browser had this very copy already, and notes it for next time.
function dataUsageUnchanged(url, lastModified) {
  const seen = dataUsageSeenPages();
  const unchanged = seen.get(url) === lastModified;
  // Newest last, so the oldest are the ones that go.
  seen.delete(url);
  seen.set(url, lastModified);
  while (seen.size > DATA_USAGE_SEEN_LIMIT) seen.delete(seen.keys().next().value);
  try {
    localStorage.setItem(DATA_USAGE_SEEN_KEY, JSON.stringify(Object.fromEntries(seen)));
  } catch (error) {
    // Only costs the estimate some accuracy.
  }
  return unchanged;
}

async function dataUsageGzipSize(buffer) {
  if (typeof CompressionStream !== 'function' || !buffer.byteLength) return buffer.byteLength;
  const compressed = await new Response(new Blob([buffer]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  // An answer that doesn't compress went as it is.
  return Math.min(compressed.byteLength, buffer.byteLength);
}

function dataUsageRequestBytes(init) {
  const body = init?.body;
  if (typeof body === 'string') return new TextEncoder().encode(body).byteLength;
  return body?.byteLength ?? body?.size ?? 0;
}

async function dataUsageResponseBytes(response) {
  // An opaque answer can't be read; it has headers at least.
  if (response.type === 'opaque') return 0;
  const { headers } = response;
  const lastModified = headers.get('last-modified');
  if (lastModified && !/no-store/i.test(headers.get('cache-control') || '') && dataUsageUnchanged(response.url, lastModified)) return 0;
  const length = Number(headers.get('content-length'));
  if (headers.has('content-length') && Number.isFinite(length)) return length;
  return dataUsageGzipSize(await response.clone().arrayBuffer());
}

// Everything else the page loads: the fonts, and the app's own files when they come over the
// network. These do tell their size (Google's fonts send Timing-Allow-Origin), and a copy from
// the browser's cache counts as 0. Once the offline copy serves the app's files (see sw.js),
// they cost nothing either, but their entries would still say what the files weigh.
if (typeof PerformanceObserver === 'function') {
  const counted = (entry) => !['fetch', 'xmlhttprequest', 'beacon'].includes(entry.initiatorType)
    && !(navigator.serviceWorker?.controller && new URL(entry.name).origin === window.location.origin);
  const observe = (type) => {
    try {
      new PerformanceObserver((list) => {
        addDataUsage(list.getEntries().filter(counted).reduce((sum, entry) => sum + (entry.transferSize || 0), 0));
      }).observe({ type, buffered: true });
    } catch (error) {
      // A browser that doesn't report this type of entry.
    }
  };
  observe('navigation');
  observe('resource');
}

if (typeof window.fetch === 'function') {
  const fetchUncounted = window.fetch;
  window.fetch = function fetch(input, init) {
    const answer = fetchUncounted.call(window, input, init);
    const trackers = [...requestTrackers];
    trackers.forEach((tracker) => {
      tracker.started += 1;
      tracker.onChange(tracker);
    });
    const settle = () => trackers.forEach((tracker) => {
      tracker.done += 1;
      if (requestTrackers.has(tracker)) tracker.onChange(tracker);
    });
    answer.then(settle, settle);
    const sent = DATA_USAGE_HEADER_BYTES + dataUsageRequestBytes(init);
    answer.then(
      (response) => dataUsageResponseBytes(response)
        // An answer cut off (a timeout, say) still cost its headers and the request.
        .catch(() => 0)
        .then((received) => addDataUsage(sent + received)),
      // No answer at all: most likely there was no connection to send anything on.
      () => {},
    );
    return answer;
  };
}
