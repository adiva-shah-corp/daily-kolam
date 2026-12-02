# Daily Kolam

Live at **https://dailykolam.com**.

A daily puzzle from South India's kolam tradition: turn the tiles until every piece joins into one unbroken, symmetric line.

## What's here

| Path | What it is |
|---|---|
| `public/index.html` | The game page |
| `public/kolam.js` | Puzzle generator and rules, shared by the page and the server |
| `public/puzzles/` | One pre-built puzzle per day (`YYYY-MM-DD.json`), currently to 31 Dec 2027 |
| `public/sw.js`, `manifest.webmanifest`, `icons/` | Add-to-home-screen and offline play |
| `public/og.png` | The picture shown when the link is shared |
| `public/privacy.html` | Privacy page |
| `src/worker.js` | The server: sends `/api/` requests to the routes, everything else to `public/` |
| `src/routes/` | `result` (save a finish and compare), `stats` (compare again later), `subscribe` (email list) |
| `src/lib.js` | Helpers for those routes |
| `wrangler.jsonc` | Cloudflare settings, including the database connection |
| `schema.sql` | Database tables |
| `scripts/` | Rebuild puzzles and images |

Puzzles are pre-built because Cloudflare's free plan allows about 10 ms of CPU per request and building a 7 × 7 kolam takes longer. The server checks every submitted result against the day's puzzle, so made-up scores are refused.

## Deploy on Cloudflare (one time)

The site runs as a Cloudflare **Worker** with static assets, connected to this repository, so every push to `main` deploys automatically.

1. **Create the database.** Storage & Databases → D1 → **Create**, name it `daily-kolam`. In its **Console** tab, run the contents of `schema.sql`.
2. **Connect it.** Copy the database's **Database ID** into `wrangler.jsonc` (`database_id`) and push. Cloudflare reads the connection from that file, so no dashboard form is needed.
3. **Create the Worker** (already done for this project): Workers & Pages → Create → **Import a repository**, pick this repository. Cloudflare runs `npx wrangler deploy`, which reads `wrangler.jsonc`.
4. **Turn on analytics:** in the Worker's **Metrics** or **Settings**, enable Web Analytics.

## Before a public launch

- Add a contact email to `public/privacy.html` (the `Contact` section).
- If the address ever changes from dailykolam.com, update `og:url`, `og:image` and `canonical` in `public/index.html`.
- To send emails to the list, export the `subscribers` table from D1 into an email tool (Buttondown, Beehiiv or Kit), which handles unsubscribe links.

## Working on it locally

```bash
npm install
npm run puzzles -- 2028-01-01 2028-12-31   # add another year of puzzles (takes about a minute)
npm run icons                               # redraw icons and the preview picture (needs Playwright)
```

To run the site with its server routes locally: `npx wrangler d1 execute daily-kolam --local --file=schema.sql`, then `npx wrangler dev`.
