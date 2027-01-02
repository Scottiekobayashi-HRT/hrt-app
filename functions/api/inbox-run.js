/* Used only by the small job on Scottie's Mac mini that sends him an iMessage for each new dashboard message (Dec 30, 2026).
   GET  the messages waiting to be sent to him.   POST {ids: [...]}  takes the ones it sent off the list.
   It proves itself with the same private key as the Trip Watch job. NOTHING SECRET IS IN THIS FILE. */
import { allowed } from "./trip-watch-run.js";
import { waiting } from "../lib/queue.js";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const KEY = /^ibq:[\w-]{3,80}:\d{13}-[0-9a-f]{8}$/;
const run = (fn) => async ({ request, env }) => {
  if (!env.ASK_SCOTTIE) return json({ error: "not_configured" }, 503);
  if (!(await allowed(request))) return json({ error: "no" }, 403);
  try { return json(await fn(request, env)); } catch (e) { return json({ error: "unavailable" }, 502); }
};
export const onRequestGet = run(async (q, env) => {
  const keys = await waiting(env, "ibq:", 25), out = [];
  for (const k of keys) { let m = null; try { m = JSON.parse(await env.ASK_SCOTTIE.get(k.name)); } catch (e) { m = null; } if (m) out.push({ id: k.name, ...m }); }
  return { messages: out.sort((a, b) => a.at - b.at) };
});
export const onRequestPost = run(async (q, env) => {
  const d = await q.json(), ids = (Array.isArray(d && d.ids) ? d.ids : []).filter((x) => typeof x === "string" && KEY.test(x)).slice(0, 25);
  for (const id of ids) await env.ASK_SCOTTIE.delete(id);
  return { cleared: ids.length };
});
