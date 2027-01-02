/* Scottie's Tokyo Picks: hands the full list to Pro Members only.
   GET with the member's Memberstack token. Pro = the same rule the dashboard and Ask Scottie use.
   The list is hrt-app/data/tokyo-places.enc, locked with AES-256 (first 12 bytes are the IV, gzip JSON inside).
   NOTHING SECRET IS IN THIS FILE. Cloudflare settings on the hrt-app project:
     MEMBERSTACK_SECRET_KEY  secret  already there for Ask Scottie
     TOKYO_MAP_KEY           secret  opens the list
   Anything missing or wrong means no list, and the page shows the teaser. */
const MS_API = "https://admin.memberstack.com";
const PRO_PLANS = [
  "pln_pro-1300olb",
  "pln_atmos-calendar-irdd08f8",
  "pln_all-access-xsc20cqf",
  "pln_atmos-points-calendar-na00yjo",
  "pln_find-your-exact-flights-8t10or0"
];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex" } });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" });

export function isPro(member) {
  const md = member.metaData || {};
  const live = (member.planConnections || []).filter((p) => p.active !== false && !/CANCEL|ENDED|EXPIRED|UNPAID/i.test(String(p.status || ""))).map((p) => p.planId);
  const trial = /^\d{4}-\d{2}-\d{2}$/.test(String(md.proTrialEnd || "")) && today() <= md.proTrialEnd;
  /* The $100 one-time Wayfinder brings Pro along until 7 days after both routes are used (wayfinder.js sets wfOneEnds). */
  const one = live.includes("pln_wayfinder-one-trip-2w60d8j") && !(/^\d{4}-\d{2}-\d{2}$/.test(String(md.wfOneEnds || "")) && today() > md.wfOneEnds);
  return one || live.some((id) => PRO_PLANS.includes(id)) || md.proComp === true || md.atmosComp === true || md.wfComp === true || trial;
}

async function unlock(bytes, key) {
  const raw = Uint8Array.from(atob(key.trim().replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const zip = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(bytes, 0, 12) }, k, new Uint8Array(bytes, 12));
  return new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}

export async function onRequestGet({ request, env }) {
  if (!env.MEMBERSTACK_SECRET_KEY || !env.TOKYO_MAP_KEY) return json({ error: "not_configured" }, 503);
  /* ?check=1 answers only "does the key open the list?" It never sends a place. */
  if (new URL(request.url).searchParams.get("check") === "1") {
    try { const c = await env.ASSETS.fetch(new URL("/data/tokyo-places.enc", request.url)); await unlock(await c.arrayBuffer(), env.TOKYO_MAP_KEY); return json({ ready: true }); } catch (e) { return json({ ready: false }); }
  }
  const token = ((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1];
  if (!token) return json({ error: "signed_out" }, 401);
  try {
    const headers = { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" };
    const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token: token.trim() }) });
    const who = v.status === 200 ? (await v.json()).data : null;
    if (!who || !who.id || (who.type && who.type !== "member")) return json({ error: "signed_out" }, 401);
    const r = await fetch(MS_API + "/members/" + encodeURIComponent(who.id), { headers });
    const member = r.status === 200 ? (await r.json()).data : null;
    if (!member) return json({ error: "member_lookup" }, 502);
    if (!isPro(member)) return json({ error: "not_pro" }, 403);
    const f = await env.ASSETS.fetch(new URL("/data/tokyo-places.enc", request.url));
    if (!f.ok) return json({ error: "list_missing" }, 502);
    /* Already JSON, so hand it over as is (photos make it big, and re-reading it costs time). */
    return new Response('{"places":' + (await unlock(await f.arrayBuffer(), env.TOKYO_MAP_KEY)) + "}", { headers: json({}).headers });
  } catch (e) { return json({ error: "unavailable" }, 502); }
}
