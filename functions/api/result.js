// POST /api/result — record a finished daily kolam and return how it compares with today's other players.
// The submitted tile turns are checked against the real puzzle, so made-up scores are refused.
import { isSolved } from "../../public/kolam.js";
import { json, isPlayerId, isDay, isInt, dayIsCurrent, compare } from "../../lib/api.js";

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Send the result as JSON." }, 400); }
  const { player, day, rots, taps, secs, hints } = body || {};
  if (!isPlayerId(player) || !isDay(day) || !Array.isArray(rots) || rots.length > 100 ||
      !rots.every(r => isInt(r, 0, 3)) || !isInt(taps, 1, 100000) || !isInt(secs, 0, 86400 * 2) || !isInt(hints, 0, 10000))
    return json({ error: "That result is missing something or has a value out of range." }, 400);
  if (!dayIsCurrent(day)) return json({ error: "Results can only be sent for today's kolam." }, 422);

  const res = await env.ASSETS.fetch(new URL(`/puzzles/${day}.json`, request.url));
  if (!res.ok) return json({ error: "There's no kolam for that day." }, 404);
  const puzzle = await res.json();
  if (!isSolved({ R: puzzle.N, C: puzzle.N, tiles: puzzle.tiles }, rots))
    return json({ error: "Those tile turns don't solve today's kolam." }, 422);

  // First finish of the day counts; later ones are ignored.
  await env.DB.prepare(
    "INSERT OR IGNORE INTO results (player, day, taps, secs, hints, par, created) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(player, day, taps, secs, hints, puzzle.par, Date.now()).run();
  const mine = await env.DB.prepare("SELECT taps, secs FROM results WHERE player = ? AND day = ?").bind(player, day).first();
  return json({ mine, par: puzzle.par, ...(await compare(env.DB, day, player, mine.taps, mine.secs)) });
}
