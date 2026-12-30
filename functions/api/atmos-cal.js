/* Dashboard Points Calendar data (Dec 30, 2026).
   GET /api/atmos-cal?f=index | ?f=HNL-SEA with the member's Memberstack token (Authorization: Bearer ...).
   The browser only ever talks to the dashboard. This server asks the calendar project
   (hrt-calendar-pro) for the file, passing the token in a header, server to server. The calendar's
   lock checks the token with Memberstack and answers from the member's level only:
   full (330 days) or free (30 days, economy). No cookies are involved, so Safari and phones work.
   Nothing secret is in this file. Optional setting: CAL_DATA_ORIGIN (default the calendar project). */
const DEFAULT_ORIGIN = "https://hrt-calendar-pro.pages.dev";
const FILE = /^(index|[A-Z]{3}-[A-Z]{3})$/;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex" } });

export async function onRequestGet({ request, env }) {
  const f = new URL(request.url).searchParams.get("f") || "index";
  if (!FILE.test(f)) return json({ error: "bad_file" }, 400);
  const token = (((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1] || "").trim();
  if (!token || token.length > 4096) return json({ error: "signed_out" }, 401);
  const origin = (env.CAL_DATA_ORIGIN || DEFAULT_ORIGIN).replace(/\/+$/, "");
  let r;
  try {
    r = await fetch(origin + "/cal_data/" + f + ".json", { headers: { "X-HRT-Member-Token": token, accept: "application/json" } });
  } catch (e) {
    return json({ error: "unavailable" }, 502);
  }
  if (r.status === 403) return json({ error: "membership_required" }, 403);
  if (!r.ok) return json({ error: r.status === 404 ? "not_found" : "unavailable" }, r.status === 404 ? 404 : 502);
  const ct = r.headers.get("content-type") || "";
  if (!/json/i.test(ct)) return json({ error: "unavailable" }, 502);
  return new Response(r.body, { status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-hrt-level": r.headers.get("x-hrt-level") || "" } });
}
