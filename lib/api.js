// Helpers shared by the API routes in functions/api/.

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const isPlayerId = s => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);
export const isDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

// A player's local date can be one day either side of the server's UTC date (time zones run UTC-12 to UTC+14).
export function dayIsCurrent(day, now = Date.now()) {
  const t = Date.parse(day + "T00:00:00Z");
  if (Number.isNaN(t)) return false;
  return Math.abs(t - Math.floor(now / 86400000) * 86400000) <= 86400000;
}

// How everyone else did today, compared with one result. Counts are done in the database to keep CPU low.
export async function compare(db, day, player, taps, secs) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS others,
       COALESCE(SUM(CASE WHEN taps > ?1 OR (taps = ?1 AND secs > ?2) THEN 1 ELSE 0 END), 0) AS beaten,
       COALESCE(SUM(CASE WHEN taps - par <= 0 THEN 1 ELSE 0 END), 0) AS b0,
       COALESCE(SUM(CASE WHEN taps - par BETWEEN 1 AND 5 THEN 1 ELSE 0 END), 0) AS b1,
       COALESCE(SUM(CASE WHEN taps - par BETWEEN 6 AND 15 THEN 1 ELSE 0 END), 0) AS b2,
       COALESCE(SUM(CASE WHEN taps - par >= 16 THEN 1 ELSE 0 END), 0) AS b3
     FROM results WHERE day = ?3 AND player != ?4`
  ).bind(taps, secs, day, player).first();
  return { others: row.others, beaten: row.beaten, buckets: [row.b0, row.b1, row.b2, row.b3] };
}
