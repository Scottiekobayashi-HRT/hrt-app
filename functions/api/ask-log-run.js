/* Used only by Ops' daily job on Scottie's Mac mini, never by a browser. Same private key as the Trip Watch job. NOTHING SECRET IS HERE.
   GET ?day=2027-01-01 (a Hawaii date; yesterday if left out) -> {day, questions: [{at, where, q, a, passed}], next}
   If next isn't null, ask again with &cursor=<next>. Read only. */
import { allowed } from "./trip-watch-run.js";
import { day, readDay } from "../lib/ask-log.js";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
export async function onRequestGet({ request, env }) {
  if (!env.ASK_SCOTTIE) return json({ error: "not_configured" }, 503);
  if (!(await allowed(request, env.TEST_PRINT))) return json({ error: "no" }, 403);
  const q = new URL(request.url).searchParams, d = q.get("day") || day(Date.now() - 864e5);
  if (!/^\d{4}-\d\d-\d\d$/.test(d)) return json({ error: "day" }, 400);
  try { return json(await readDay(env, d, q.get("cursor"))); } catch (e) { return json({ error: "unavailable" }, 502); }
}
