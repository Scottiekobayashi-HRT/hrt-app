/* Used only by the morning Trip Watch job on Scottie's Mac (Dec 30, 2026), never by a browser.
   GET  the saved trips of members who are Pro right now.
   POST {id, done: {"<trip id>": "January 5"}}: marks trips finished (the one email went out, or the dates have passed).
   The job proves itself with a long random key that stays on the Mac. Only the key's SHA-256 fingerprint is here, and a
   fingerprint can't be turned back into the key. An empty fingerprint would switch this off. */
import { isPro } from "./tokyo-map.js";
const MS_API = "https://admin.memberstack.com";
export const FINGERPRINT = "5a1921ae157dceeea8c4384b75c744e04df5af8b5cfaaaf5c1c108c548836c8a";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
export async function allowed(request, print = FINGERPRINT) {
  const key = ((request.headers.get("authorization") || "").match(/^Bearer\s+([A-Za-z0-9_-]{40,})$/) || [])[1];
  if (!key || !/^[0-9a-f]{64}$/.test(print)) return false;
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)));
  let diff = 0; h.forEach((b, i) => { diff |= b ^ parseInt(print.slice(i * 2, i * 2 + 2), 16); });
  return diff === 0;
}
export async function list(env) {
  const out = []; let cursor;
  do {
    const page = await env.ASK_SCOTTIE.list({ prefix: "tw:", cursor });
    for (const k of page.keys) {
      let t = null; try { t = JSON.parse((await env.ASK_SCOTTIE.get(k.name)) || "null"); } catch (e) { t = null; }
      if (!t || !(t.list || []).some((w) => !w.done && !w.off)) continue;
      const id = k.name.slice(3), r = await fetch(MS_API + "/members/" + encodeURIComponent(id), { headers: { "x-api-key": env.MEMBERSTACK_SECRET_KEY } });
      const m = r.status === 200 ? (await r.json()).data : null;
      if (!m || !isPro(m)) continue; /* Pro ended: the trips stay saved, but nothing is sent */
      const cf = m.customFields || {}, login = (m.auth && m.auth.email) || "";
      out.push({ id, admin: !!(m.metaData && m.metaData.wfAdmin === true), first: String(cf["first-name"] || cf.firstName || "").trim().slice(0, 40), m1: t.m1 || login, m2: t.m2 || "", list: t.list });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}
export async function finish(env, d) {
  if (!d || typeof d.id !== "string" || !/^[\w-]{3,80}$/.test(d.id) || !d.done) return 0;
  const t = JSON.parse((await env.ASK_SCOTTIE.get("tw:" + d.id)) || "null"); if (!t) return 0;
  let n = 0; (t.list || []).forEach((w) => { const x = d.done[w.id]; if (!w.done && typeof x === "string" && /^[A-Z][a-z]+ \d{1,2}$/.test(x)) { w.done = x; delete w.just; n++; } });
  if (n) await env.ASK_SCOTTIE.put("tw:" + d.id, JSON.stringify(t));
  return n;
}
const run = (fn) => async ({ request, env }) => {
  if (!env.MEMBERSTACK_SECRET_KEY || !env.ASK_SCOTTIE) return json({ error: "not_configured" }, 503);
  if (!(await allowed(request))) return json({ error: "no" }, 403);
  try { return json(await fn(request, env)); } catch (e) { return json({ error: "unavailable" }, 502); }
};
export const onRequestGet = run(async (q, env) => ({ members: await list(env) }));
export const onRequestPost = run(async (q, env) => ({ finished: await finish(env, await q.json()) }));
