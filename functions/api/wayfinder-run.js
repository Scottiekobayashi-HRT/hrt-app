/* Used only by the small job on Scottie's Mac mini that emails Wayfinder results (Jan 1, 2027, Scottie: every result is emailed, never texted).
   GET  the emails that are ready to go out, already written.   POST {ids: [...]}  takes the ones it sent off the list.
   It proves itself with the same private key as the Trip Watch job. NOTHING SECRET IS IN THIS FILE. */
import { allowed } from "./trip-watch-run.js";
import { waiting } from "../lib/queue.js";
import { getReq, plansOf } from "./wayfinder.js";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const KEY = /^wfm:[\w-]{3,60}:\d{13}$/, LINK = "https://tools.hawaiirewardtravel.com/#page=wayfinder";
const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const day = (d) => { const t = new Date(d + "T12:00:00Z"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }); };
const clean = (x) => String(x || "").replace(/[\r\n]+/g, " ").trim();

/* One email. blocks: {h: heading} {p: line} {b: bold line} {rows: [[label, value]]} {ol: [steps]} */
function paint(blocks) {
  const text = [], html = [], P = "margin:0 0 12px;font-size:16px;line-height:1.5;color:#1b2430";
  for (const b of blocks) {
    if (b.h) { text.push("", b.h.toUpperCase()); html.push('<h2 style="margin:22px 0 8px;font-size:18px;color:#1b2430">' + esc(b.h) + "</h2>"); }
    if (b.p) { text.push(b.p); html.push('<p style="' + P + '">' + esc(b.p) + "</p>"); }
    if (b.b) { text.push("", b.b); html.push('<p style="' + P + ';font-weight:bold">' + esc(b.b) + "</p>"); }
    if (b.rows) { b.rows.forEach((r) => text.push(r[0] + ": " + r[1])); html.push('<table style="border-collapse:collapse;margin:0 0 12px">' + b.rows.map((r) => '<tr><td style="padding:4px 14px 4px 0;font-size:15px;color:#4a5563;vertical-align:top">' + esc(r[0]) + '</td><td style="padding:4px 0;font-size:15px;color:#1b2430">' + esc(r[1]) + "</td></tr>").join("") + "</table>"); }
    if (b.ol) { b.ol.forEach((x, i) => text.push((i + 1) + ". " + x)); html.push('<ol style="margin:0 0 12px;padding-left:22px;font-size:16px;line-height:1.5;color:#1b2430">' + b.ol.map((x) => '<li style="margin:0 0 6px">' + esc(x) + "</li>").join("") + "</ol>"); }
    if (b.link) { text.push("", b.link + ": " + LINK); html.push('<p style="margin:18px 0"><a href="' + LINK + '" style="background:#1b2430;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 20px;border-radius:10px;display:inline-block">' + esc(b.link) + "</a></p>"); }
  }
  return { text: text.join("\n").trim() + "\n", html: '<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif">' + html.join("") + "</div>" };
}
export function write(req, kind, pick) {
  const t = req.trip || {}, where = t.from + " to " + t.to + (t.date ? ", " + day(t.date) : ""), hi = { p: "Aloha" + (req.firstName ? " " + clean(req.firstName) : "") + "," };
  const bye = { p: "Seats and prices change fast, so check them one more time on the airline's site before you transfer any points." }, sign = { p: "Mahalo, Scottie" };
  if (kind === "options") {
    const s = req.shortlist; if (!s) return null; const o = s.options || [];
    const list = o.flatMap((x, i) => [{ b: (i + 1) + ". " + x.tag + ": " + x.airline }, { rows: [["Points", x.points], ["Taxes and fees", x.taxes], ["Stops", x.stops + ((x.via || []).length ? " (" + x.via.map((v) => v.city).join(", ") + ")" : "")], ["Total time", x.duration], ["Times", x.depart + " to " + x.arrive], ["Uses", x.uses]].filter((r) => r[1]).map((r) => [r[0], clean(r[1])]) }, ...(x.note ? [{ p: x.note }] : [])]);
    return { subject: clean("Your Wayfinder results: " + where), ...paint(o.length ? [hi, { p: s.intro }, ...list, ...(s.gaveUp ? [{ p: s.gaveUp }] : []), ...(s.nearMiss ? [{ p: s.nearMiss }] : []), { p: "Pick the one you like, and I'll email you the steps to book it." }, { link: "Pick my flight" }, bye, sign] : [hi, { p: s.noOptions || "I didn't find a flight your points can book on that date. Another date or a nearby airport may work." }, { link: "Try another date" }, sign]) };
  }
  const p = plansOf(req)[pick]; if (!p) return null;
  return { subject: clean("Your steps to book: " + where), ...paint([hi, { h: p.title }, { rows: (p.glance || []).map((r) => [r.label, r.value]) }, { p: p.flightIntro },
    ...((p.legs || []).length ? [{ ol: p.legs.map((l) => l.flight + ", " + l.from + " " + l.depart + " to " + l.to + " " + l.arrive + (l.layoverAfter ? " (" + l.layoverAfter + ")" : "")) }] : []),
    ...(p.flightNote ? [{ p: p.flightNote }] : []), ...(p.tradeoffs ? [{ b: "Routing trade-offs" }, { p: p.tradeoffs }] : []),
    { h: "Your points math" }, { rows: (p.math || []).map((r) => [r.label, r.value]) }, { h: "How to book it" }, { p: "Start here: " + p.start }, { ol: p.steps || [] }, { h: "Scottie's Take" }, { p: p.take }, { link: "Open it on my dashboard" }, bye, sign]) };
}
/* How long the wait really is (Jan 1, 2027, Scottie): minutes from "search" to "emailed," for members only, never HRT's own test searches.
   After the first 5, Scottie gets one email with the numbers so "soon" on the page can become "usually within ...". */
const FIRST = 5;
async function took(env, key) {
  const d = JSON.parse(await env.ASK_SCOTTIE.get(key)); if (!d || d.kind !== "options") return null;
  const req = await getReq(env, d.id); if (!req || req.staff) return null;
  const at = Date.parse(req.createdAt), r = (ms) => Math.max(0, Math.round(ms / 6e4));
  return isNaN(at) ? null : { search: r(d.at - at), total: r(Date.now() - at) };
}
export function report(list) {
  const t = list.map((x) => x.total), s = t.slice().sort((a, b) => a - b), m = (n) => n + (n === 1 ? " minute" : " minutes");
  return "The first " + list.length + " Wayfinder searches by members are done. Time from search to email: " + t.map(m).join(", ") + ". Middle: " + m(s[Math.floor(s.length / 2)]) + ". Longest: " + m(s[s.length - 1]) +
    ".\n\nPaste this into the Dashboard project so the page can say how long it usually takes, in place of \"soon.\"";
}
const run = (fn) => async ({ request, env }) => {
  if (!env.ASK_SCOTTIE) return json({ error: "not_configured" }, 503);
  if (!(await allowed(request))) return json({ error: "no" }, 403);
  try { return json(await fn(request, env)); } catch (e) { return json({ error: "unavailable" }, 502); }
};
export const onRequestGet = run(async (q, env) => {
  const keys = await waiting(env, "wfm:", 20), mails = [], drop = [];
  for (const k of keys) {
    let d = null; try { d = JSON.parse(await env.ASK_SCOTTIE.get(k.name)); } catch (e) { d = null; }
    const req = d && (await getReq(env, d.id)), to = req && (req.mail || req.email), m = to && req.status !== "closed" && write(req, d.kind, d.pick);
    if (m) mails.push({ id: k.name, to, ...m }); else drop.push(k.name);
  }
  return { mails, drop };
});
export const onRequestPost = run(async (q, env) => {
  const d = await q.json(), ids = (Array.isArray(d && d.ids) ? d.ids : []).filter((x) => typeof x === "string" && KEY.test(x)).slice(0, 40);
  const sent = new Set(Array.isArray(d.sent) ? d.sent : []), times = []; let fresh = 0;
  for (const id of ids) {
    if (sent.has(id)) { const x = await took(env, id).catch(() => null); if (x) { times.push(x); fresh++; } }
    await env.ASK_SCOTTIE.delete(id);
  }
  if (!fresh) return { cleared: ids.length };
  let all = []; try { all = JSON.parse(await env.ASK_SCOTTIE.get("wf:times")) || []; } catch (e) { all = []; }
  const before = all.length; all = all.concat(times).slice(-200);
  await env.ASK_SCOTTIE.put("wf:times", JSON.stringify(all));
  return { cleared: ids.length, report: before < FIRST && all.length >= FIRST ? report(all.slice(0, FIRST)) : "" };
});
