// POST /api/subscribe — add someone to the email list, with the wording they agreed to.
import { json, isPlayerId } from "../../lib/api.js";

export const CONSENT = "Email me about festival kolams and new features. I can unsubscribe at any time.";

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Send the sign-up as JSON." }, 400); }
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "That email address doesn't look right." }, 400);
  if (body.consent !== true) return json({ error: "Tick the box to agree to the emails." }, 400);
  const player = isPlayerId(body.player) ? body.player : null;
  await env.DB.prepare("INSERT OR IGNORE INTO subscribers (email, player, created, consent) VALUES (?, ?, ?, ?)")
    .bind(email, player, Date.now(), CONSENT).run();
  return json({ ok: true });
}
