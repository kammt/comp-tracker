// data-usage.js on its own: how it estimates what each request cost, and the day it counts for.
// The page's fetch is a stub that answers with whatever `window.answer(url, init)` returns, so
// a test controls the headers a real server would send (Playwright's own answers always carry a
// Content-Length, which scoring.dance's don't).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const HEADERS = 600;

test.beforeEach(async ({ page }) => {
  // Any page of some origin will do: about:blank has no localStorage.
  await page.route('https://app.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('https://app.test/');
  await page.evaluate(() => {
    window.answer = () => new Response('');
    window.fetch = async (url, init) => Object.defineProperty(window.answer(url, init), 'url', { value: url });
  });
  await page.addScriptTag({ path: `${ROOT}data-usage.js` });
  // Loading the page itself counts too (from Resource Timing); then each test starts from zero.
  await page.waitForFunction(() => dataUsedToday() > 0);
  await page.evaluate(() => localStorage.removeItem('comptracker-data-usage'));
});

// Makes a request and returns how many bytes it added to today's count.
function counted(page, url, init) {
  return page.evaluate(async ({ url, init }) => {
    const before = dataUsedToday();
    const added = new Promise((resolve) => onDataUsage(resolve));
    await (await fetch(url, init)).text();
    return (await added) - before;
  }, { url, init });
}

test('counts a compressed answer at about its compressed size', async ({ page }) => {
  await page.evaluate(() => {
    const body = JSON.stringify(Array.from({ length: 2000 }, (_, i) => ({ bib: i, name: 'Dancer', division: 'Novice' })));
    window.answer = () => new Response(body);
    window.bodySize = body.length;
  });
  const bytes = await counted(page, 'https://scoring.dance/api/x.json');
  const bodySize = await page.evaluate(() => window.bodySize);
  expect(bytes).toBeGreaterThan(HEADERS);
  expect(bytes).toBeLessThan(HEADERS + bodySize / 5);
});

test('takes the Content-Length when the server gives one, and adds what the request sends', async ({ page }) => {
  await page.evaluate(() => { window.answer = () => new Response('x'.repeat(50), { headers: { 'Content-Length': '12345' } }); });
  expect(await counted(page, 'https://swingpoints.test/graphql', { method: 'POST', body: 'é'.repeat(100) })).toBe(HEADERS + 12345 + 200);
});

test('counts only the headers for a page that has not changed since the last time', async ({ page }) => {
  await page.evaluate(() => {
    window.modified = 'Fri, 01 Jan 2027 10:00:00 GMT';
    window.answer = () => new Response('x'.repeat(1000), { headers: { 'Content-Length': '1000', 'Last-Modified': window.modified } });
  });
  const url = 'https://scoring.dance/enUS/events/393/results/';
  expect(await counted(page, url)).toBe(HEADERS + 1000);
  expect(await counted(page, url)).toBe(HEADERS);
  // Still known after a reload.
  await page.evaluate(() => { dataUsageSeen = null; });
  expect(await counted(page, url)).toBe(HEADERS);
  await page.evaluate(() => { window.modified = 'Fri, 01 Jan 2027 10:05:00 GMT'; });
  expect(await counted(page, url)).toBe(HEADERS + 1000);
  // An answer the browser may not keep came again in full.
  await page.evaluate(() => {
    window.answer = () => new Response('x'.repeat(1000), { headers: { 'Content-Length': '1000', 'Last-Modified': window.modified, 'Cache-Control': 'no-store' } });
  });
  expect(await counted(page, url)).toBe(HEADERS + 1000);
});

test('starts from zero on a new day', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('comptracker-data-usage', JSON.stringify({ day: '2000-01-01', bytes: 5e6 })));
  expect(await page.evaluate(() => dataUsedToday())).toBe(0);
  await counted(page, 'https://scoring.dance/api/x.json');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('comptracker-data-usage')))).toEqual({ day: await page.evaluate(() => dataUsageDay()), bytes: HEADERS });
});
