/* What members ask the AI, and what it said, so Ops can fix weak answers (Ops, Dec 30; built Jan 1, 2027).
   No name, member id, or email is saved. Long numbers and email addresses inside the words are blanked out.
   A member can still type something personal, so this stays in the private store and deletes itself after 30 days.
   "aql:<Hawaii day>:<time>-<random>" -> {at, where: "chat"|"message box", q, a, passed} */
const DAYS = 30;
export const day = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" });
export const scrub = (x, n) => String(x == null ? "" : x).replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]").replace(/\+?\(?\d(?:[\s().-]{0,2}\d){6,}/g, "[number]").trim().slice(0, n);
export async function logAsk(env, { where, q, a, passed }, now = Date.now()) {
  try {
    const rnd = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await env.ASK_SCOTTIE.put("aql:" + day(now) + ":" + now + "-" + rnd, JSON.stringify({ at: now, where, q: scrub(q, 1500), a: scrub(a, 3000), passed: !!passed }), { expirationTtl: DAYS * 86400 });
  } catch (e) { console.log("ask log not saved"); } /* a member's answer never waits on this */
}
/* One Hawaii day, oldest first, 40 at a time. */
export async function readDay(env, d, cursor) {
  const p = await env.ASK_SCOTTIE.list({ prefix: "aql:" + d + ":", limit: 40, cursor: cursor || undefined });
  const all = await Promise.all(p.keys.map(async (k) => { try { return JSON.parse(await env.ASK_SCOTTIE.get(k.name)); } catch (e) { return null; } }));
  return { day: d, questions: all.filter(Boolean), next: p.list_complete ? null : p.cursor };
}
