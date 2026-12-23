/* HRT Pro, first 6 months free with no credit card (Scottie, Dec 22, 2026).
   POST with the member's Memberstack token. Saves metaData.proTrialStart and proTrialEnd once per member;
   the dashboard, Ask Scottie, and Wayfinder treat them as Pro through proTrialEnd.
   In the last 30 days the dashboard asks for a card (a paid Pro price with a 30-day trial).
   Open on the live site since launch (Dec 23). PRO_TRIALS_LIVE = "no" in Cloudflare pauses it.
   Needs MEMBERSTACK_SECRET_KEY (same secret as the other functions). */
const MS_API = "https://admin.memberstack.com";
const TRIAL_MONTHS = 6;
const PRO_PLANS = ["pln_pro-1300olb", "pln_atmos-calendar-irdd08f8", "pln_all-access-xsc20cqf"];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export function addMonths(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

export async function onRequestPost({ request, env }) {
  const key = env.MEMBERSTACK_SECRET_KEY;
  if (!key) return json({ error: "not_configured" }, 503);
  /* Launch (Dec 23): open on the live site. To pause new free months, set PRO_TRIALS_LIVE = "no" in Cloudflare. */
  if (!/^sk_sb_/.test(key) && env.PRO_TRIALS_LIVE === "no") return json({ error: "not_open" }, 403);
  const token = ((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1];
  if (!token) return json({ error: "signed_out" }, 401);
  const headers = { "x-api-key": key, "content-type": "application/json" };
  const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token: token.trim() }) });
  const vid = v.status === 200 ? (await v.json()).data : null;
  if (!vid || !vid.id || (vid.type && vid.type !== "member")) return json({ error: "signed_out" }, 401);
  const url = MS_API + "/members/" + encodeURIComponent(vid.id);
  const r = await fetch(url, { headers });
  const member = r.status === 200 ? (await r.json()).data : null;
  if (!member) return json({ error: "member_lookup" }, 502);
  const md = member.metaData || {};
  if (md.proTrialStart || md.proTrialEnd) return json({ error: "used", end: md.proTrialEnd || "" }, 409);
  /* Any Pro plan, past or present, means the free months were already used. */
  if (md.proComp === true || (member.planConnections || []).some((p) => PRO_PLANS.includes(p.planId))) return json({ error: "has_pro" }, 409);
  const start = new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" });
  const end = addMonths(start, TRIAL_MONTHS);
  const u = await fetch(url, { method: "PATCH", headers, body: JSON.stringify({ metaData: { ...md, proTrialStart: start, proTrialEnd: end } }) });
  if (u.status !== 200) return json({ error: "save_failed" }, 502);
  return json({ ok: true, start, end });
}
