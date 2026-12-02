// Daily Kolam on Cloudflare Workers. Requests to /api/ run the routes below;
// everything else (the game page, puzzles, icons) is served from public/ as static files.
import { onRequestPost as postResult } from "./routes/result.js";
import { onRequestGet as getStats } from "./routes/stats.js";
import { onRequestPost as postSubscribe } from "./routes/subscribe.js";
import { json } from "./lib.js";

const ROUTES = {
  "/api/result": { POST: postResult },
  "/api/stats": { GET: getStats },
  "/api/subscribe": { POST: postSubscribe },
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = ROUTES[url.pathname];
    if (route) {
      const handler = route[request.method];
      if (!handler) return json({ error: `Use ${Object.keys(route).join(" or ")} for this address.` }, 405);
      try { return await handler({ request, env }); }
      catch (e) { return json({ error: "Something went wrong on our side. Try again in a moment." }, 500); }
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "There's nothing at this address." }, 404);
    return env.ASSETS.fetch(request);
  },
};
