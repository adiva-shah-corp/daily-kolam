// GET /api/stats?day=YYYY-MM-DD&player=<id> — today's comparison for a player who already finished
// (used when they come back to the page later in the day).
import { json, isPlayerId, isDay, compare } from "../../lib/api.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url), day = url.searchParams.get("day"), player = url.searchParams.get("player");
  if (!isPlayerId(player) || !isDay(day)) return json({ error: "Add a day and a player id." }, 400);
  const mine = await env.DB.prepare("SELECT taps, secs, par FROM results WHERE player = ? AND day = ?").bind(player, day).first();
  if (!mine) return json({ error: "No result saved for that day yet." }, 404);
  return json({ mine: { taps: mine.taps, secs: mine.secs }, par: mine.par, ...(await compare(env.DB, day, player, mine.taps, mine.secs)) });
}
