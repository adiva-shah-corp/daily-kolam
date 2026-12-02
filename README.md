# Daily Kolam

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
| `functions/api/` | Server routes: `result` (save a finish and compare), `stats` (compare again later), `subscribe` (email list) |
| `lib/api.js` | Helpers for those routes |
| `schema.sql` | Database tables |
| `scripts/` | Rebuild puzzles and images |

Puzzles are pre-built because Cloudflare's free plan allows about 10 ms of CPU per request and building a 7 × 7 kolam takes longer. The server checks every submitted result against the day's puzzle, so made-up scores are refused.

## Deploy on Cloudflare (one time)

1. **Create the site.** In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git**, pick this repository and use:
   - Production branch: `main`
   - Framework preset: None
   - Build command: *(leave empty)*
   - Build output directory: `public`

   Deploy. The game is now live at `https://<project-name>.pages.dev`, but results and sign-ups won't save until steps 2 and 3.
2. **Create the database.** Go to **Storage & Databases → D1 → Create database**, name it `daily-kolam`, open its **Console** tab, paste the contents of `schema.sql` and run it.
3. **Connect the database to the site.** Open the Pages project → **Settings → Bindings → Add → D1 database**. Variable name `DB`, database `daily-kolam`. Save, then **Deployments → Retry deployment** on the latest one.
4. **Turn on analytics.** In the Pages project open **Metrics** and enable **Web Analytics**. No code needed.

After that, every push to `main` goes live automatically.

## Before a public launch

- Add a contact email to `public/privacy.html` (the `Contact` section).
- If the site isn't at `daily-kolam.pages.dev`, or once you add your own domain, update the `og:image` address in `public/index.html`.
- To send emails to the list, export the `subscribers` table from D1 into an email tool (Buttondown, Beehiiv or Kit), which handles unsubscribe links.

## Working on it locally

```bash
npm install
npm run puzzles -- 2028-01-01 2028-12-31   # add another year of puzzles (takes about a minute)
npm run icons                               # redraw icons and the preview picture (needs Playwright)
```

To run the site with its server routes locally, add a `wrangler.toml` with a D1 binding named `DB` (don't commit it: Cloudflare would then ignore the dashboard bindings), run `npx wrangler d1 execute daily-kolam --local --file=schema.sql`, then `npx wrangler pages dev`.
