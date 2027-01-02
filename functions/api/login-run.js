/* Used only by the "fast lane" on Scottie's Mac mini that texts login codes. Same private key as the Trip Watch job. NOTHING SECRET IS HERE.
   GET                                       -> {codes: [{id, phone, kind, text}]}  waiting right now, at most 20 seconds old
   POST {results: {"<id>": "sent"|"failed"|"email"}}                                what happened to each one
   POST {people: [{house, first, phone, kind, email}]}                              who may log in. Replaces the whole list.
   Draft only for now, and at most MAX_PEOPLE people, until Scottie opens it to everyone. */
import { allowed } from "./trip-watch-run.js";
import { db, waiting, mark, people, MINUTES } from "../lib/login-db.js";
import { HOST, digits, words } from "./login.js";
const MAX_PEOPLE = 10;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const run = (fn) => async ({ request, env }) => {
  if (new URL(request.url).hostname !== HOST) return json({ error: "not_found" }, 404);
  if (!(await allowed(request, env.TEST_PRINT))) return json({ error: "no" }, 403);
  const D = db(env); if (!D) return json({ error: "not_configured" }, 503);
  try { await D.setup(); return await fn(D, request); } catch (e) { console.log("login-run", String(e).slice(0, 120)); return json({ error: "unavailable" }, 502); }
};
export const onRequestGet = run(async (D) => json({ codes: (await waiting(D, Date.now())).map((c) => ({ id: c.id, phone: c.phone, kind: c.kind, text: words(c.code, MINUTES) })) }));
export const onRequestPost = run(async (D, q) => {
  const d = await q.json();
  if (d && Array.isArray(d.people)) {
    const s = (x, n) => String(x || "").trim().slice(0, n), list = d.people.map((p) => ({ house: s(p.house, 60), first: s(p.first, 40), phone: digits(p.phone), kind: /iphone/i.test(p.kind) ? "iPhone" : "Android", email: s(p.email, 120).toLowerCase() }));
    const bad = list.findIndex((p) => !p.house || p.phone.length !== 10 || (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)));
    if (!list.length || list.length > MAX_PEOPLE) return json({ error: "count", max: MAX_PEOPLE }, 400);
    if (bad >= 0) return json({ error: "row", row: bad + 1 }, 400);
    return json({ saved: await people(D, list) });
  }
  let n = 0; for (const [id, what] of Object.entries((d && d.results) || {}).slice(0, 20)) if (/^[0-9a-f]{32}$/.test(id)) n += await mark(D, id, what);
  return json({ marked: n });
});
