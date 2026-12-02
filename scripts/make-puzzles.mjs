// Pre-builds daily puzzles as small JSON files in public/puzzles/, so phones load them instantly
// and the server can check results without regenerating (Cloudflare's free tier allows ~10 ms of CPU per request).
//
// Usage: node scripts/make-puzzles.mjs 2026-12-01 2027-12-31
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { puzzleForDay } from "../public/kolam.js";

const [from = "2026-12-01", to = "2027-12-31"] = process.argv.slice(2);
const dir = new URL("../public/puzzles/", import.meta.url);
mkdirSync(dir, { recursive: true });

const pad = n => String(n).padStart(2, "0");
let d = new Date(from + "T00:00:00Z"), made = 0, skipped = 0;
const end = new Date(to + "T00:00:00Z");
while (d <= end) {
  const day = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const file = new URL(`${day}.json`, dir);
  if (existsSync(file)) skipped++;
  else { writeFileSync(file, JSON.stringify(puzzleForDay(day))); made++; }
  d.setUTCDate(d.getUTCDate() + 1);
}
console.log(`made ${made} puzzles, kept ${skipped} existing, ${from} to ${to}`);
