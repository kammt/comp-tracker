<h1><img src="icon.svg" alt="" width="40" height="40" align="top"> CompTracker</h1>

A mobile-friendly web app for keeping track of how your friends are doing at West Coast Swing competitions hosted on [scoring.dance](https://scoring.dance).

Instead of searching for each person on the event wall one by one, you build a watch list of bib numbers once and see everyone's progress on a single page.

## Features
- **Everyone on one page:** pick an event on scoring.dance and follow any number of people, added by bib number or by name.
- **Several events at once:** add another event from the calendar button and its people join the same watch list, with one refresh for all. Enter just a bib: if it's taken at more than one of your events, you pick the person.
- **Progress at a glance:** see each person's competitions, role, partner, rounds made, heat numbers and results.
- **Heat lists and results:** browse every round of the event, with heat lists and every judge's scores once results are published.
- **Sort your way:** by when people were added, by name, by latest changes, or in your own order.
- **Favourites:** keep a list of the dancers you like to watch and add the ones competing at the event in one go. The Favourites tab asks where the list comes from, one or the other:
  - **SwingPoints:** the dancers you follow on [SwingPoints](https://apps.apple.com/app/swingpoints/id1214670404). If your account has your own WSDC number set as its profile, you can add yourself the same way, and your card always stays at the top of the watch list. SwingPoints has no public API, so this may stop working if its app changes.
  - **My own list:** tap + to add dancers by name, or by WSDC number, which looks their name up in the [WSDC registry](https://worldsdc.com/registry/) (or, if that fails and you use the API, on scoring.dance; its website's registry pages can't be read by other sites). Set yourself the same way under **You**, to add yourself at events and keep your card at the top of the watch list. Swipe a dancer left to remove them.

  To switch, log out of SwingPoints or empty your list.
- **Change highlighting:** people whose results changed are marked after a refresh.
- **Refresh on demand:** results only update when you ask, so the app never polls scoring.dance in the background.
- **Website or API:** by default CompTracker reads scoring.dance's public website, which is free and needs no key, but its name search only finds people once their start lists are out, it shows no round start times, and it uses about 5–10 times the data of the API (web pages are much bigger than the API's answers; around 2 MB on a day of following a few people, against 0.25 MB). With your own key for the [scoring.dance API](https://rapidapi.com/goo1/api/scoring-dance) on RapidAPI (there's a free plan), you get both.
- **Data used today:** Settings shows an estimate of the data the app has used since midnight. It starts again from zero every midnight.
- **Works like an app:** add it to your home screen. The last fetched results stay visible offline.
- **Private by design:** everything is stored in your browser, with no account and no server. Your SwingPoints login is encrypted on your device and sent only to SwingPoints, a WSDC number you add is sent only to the WSDC registry (and, if that fails, to the scoring.dance API you use), and your API key is sent only to the API.

## How to use
1. Pick your event under *Happening now*. CompTracker lists the scoring.dance events that are running right now.
2. For any other event, open it on scoring.dance and copy the number from the URL instead. For example, in `scoring.dance/enUS/events/393/wall` the event ID is `393`. Enter it in CompTracker and confirm the event name.
3. Add people by their bib number, or switch to *By name*, load the competitor list and search for them.
4. Pull down or tap ↻ whenever you want the latest results.
5. Tap any round to see its heat lists or results, or browse every round under *All rounds*.
6. Going to two events the same weekend? Tap the calendar button, then *Add another event*.
7. Have an API key? Open the *Settings* tab, pick *scoring.dance API*, paste your key and tap *Test connection*. *Advanced* holds a custom API address, or a proxy for the website.

## Running locally
CompTracker is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static web server, for example:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests
The tests run the app in Chromium with [Playwright](https://playwright.dev) against a mock server (`tests/mock-server.mjs`) that serves the app and crafted scoring.dance and SwingPoints responses, so they never touch the real services. They run on every push in GitHub Actions. To run them locally (Node 20 or newer):

```sh
npm install
npx playwright install chromium
npm test
```

## Caution
- This entire project is vibe-coded. Use at your own risk.
- All the traffic generated to scoring.dance is your responsibility.

## License
MIT, see [LICENSE](LICENSE).
