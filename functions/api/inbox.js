/* Messages between a member and Scottie, inside the dashboard (Dec 30, 2026).
   Every call needs the member's Memberstack login token.
   GET                 the member's own messages. Staff (metaData.wfAdmin = true) also get the list of everyone who wrote.
   GET  ?with=<id>     staff only: one member's messages.
   GET  ?photo=<key>   a photo, for the member who sent it or for staff.
   POST {kind, text, about, photo}   the member writes to Scottie. kind: "message" (they typed it) or "status" (they tapped a button).
   POST {to, text} or {to, done: true}   staff only: answer a member, or take them off the "needs an answer" list.
   With ask: true, Ask Scottie AI tries to answer first (from: "a"). What it can't answer goes to Scottie, and so does everything else.
   What goes to Scottie also waits in "ibq:<member>:<time>-<random>" until the job on his Mac sends it to him as an iMessage (inbox-run.js).
   The email is only there so the Mac can look up the phone number on its own list. No phone number is ever kept here.
   Kept in the ASK_SCOTTIE store: "ib:<member>:<time>-<random>" for messages, "ibp:<member>:<random>" for photos.
   Photos delete themselves after 90 days, because a bank's letter has private details on it. NOTHING SECRET IS IN THIS FILE. */
import { raise } from "../lib/queue.js";
import { onRequestPost as askScottie } from "./ask-scottie.js";
const MS_API = "https://admin.memberstack.com", PHOTO_DAYS = 90, MAX_TEXT = 1500, MAX_PHOTO = 1500000, PER_DAY = 40;
const head = { "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...head, "content-type": "application/json; charset=utf-8" } });
const ID = /^[\w-]{3,80}$/;
export const clean = (x, n) => String(x == null ? "" : x).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, n);

async function who(request, env) {
  const token = ((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1];
  if (!token) return { err: json({ error: "signed_out" }, 401) };
  const headers = { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" };
  const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token: token.trim() }) });
  const t = v.status === 200 ? (await v.json()).data : null;
  if (!t || !t.id || !ID.test(t.id) || (t.type && t.type !== "member")) return { err: json({ error: "signed_out" }, 401) };
  const r = await fetch(MS_API + "/members/" + encodeURIComponent(t.id), { headers });
  const m = r.status === 200 ? (await r.json()).data : null;
  if (!m) return { err: json({ error: "member_lookup" }, 502) };
  const cf = m.customFields || {}, n = [cf["first-name"] || cf.firstName, cf["last-name"] || cf.lastName].filter(Boolean).join(" ");
  return { token: token.trim(), id: t.id, email: clean(m.auth && m.auth.email, 120).toLowerCase(), name: clean(n || (m.auth && m.auth.email) || "Member", 60), staff: !!(m.metaData && m.metaData.wfAdmin === true) };
}
async function keys(env, prefix) {
  const out = []; let cursor;
  do { const p = await env.ASK_SCOTTIE.list({ prefix, cursor }); out.push(...p.keys); cursor = p.list_complete ? null : p.cursor; } while (cursor);
  return out;
}
/* Newest 60 messages, oldest first. */
async function thread(env, id, staff) {
  const ks = (await keys(env, "ib:" + id + ":")).slice(-60);
  const all = await Promise.all(ks.map(async (k) => { try { return JSON.parse(await env.ASK_SCOTTIE.get(k.name)); } catch (e) { return null; } }));
  return all.filter((m) => m && (staff || m.kind !== "done"));
}
/* One line for each member who wrote, the ones waiting for an answer first. */
export function people(ks) {
  const by = {};
  ks.forEach((k) => {
    const p = k.name.split(":"), at = +(p[2] || "").split("-")[0], d = k.metadata || {}, o = by[p[1]] = by[p[1]] || { id: p[1], name: "", at: 0, last: "", wait: false };
    if (d.n) o.name = d.n;
    if (at < o.at) return;
    o.at = at; if (d.k !== "done") { o.last = d.t || ""; o.mine = d.f === "s"; }
    if (d.f === "s" || d.f === "a") o.wait = false; else if (d.k === "message") o.wait = true;
  });
  return Object.values(by).sort((a, b) => (b.wait - a.wait) || (b.at - a.at)).slice(0, 200);
}
async function save(env, id, m, name) {
  const rnd = [...crypto.getRandomValues(new Uint8Array(5))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const meta = { f: m.from, k: m.kind, t: (m.text || (m.photo ? "Sent a photo" : "")).slice(0, 120) }; if (name) meta.n = name;
  await env.ASK_SCOTTIE.put("ib:" + id + ":" + m.at + "-" + rnd, JSON.stringify(m), { metadata: meta });
}
const rand = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function queue(env, m, msg, tried) {
  await env.ASK_SCOTTIE.put("ibq:" + m.id + ":" + msg.at + "-" + rand(4), JSON.stringify({ name: m.name, email: m.email, at: msg.at, text: msg.text.slice(0, 700), about: msg.about || "", photo: !!msg.photo, tried: clean(tried, 400) }), { expirationTtl: 30 * 86400 });
  await raise(env, "ibq:");
}
/* Ask Scottie AI's answer. When it hands off, answer is "" and tried is what it said. Both are "" when it can't be reached. */
async function aiAnswer(request, env, m, now) {
  try {
    const old = (await thread(env, m.id, false)).filter((x) => x.kind === "message" && x.text && x.at < now.at).slice(-5);
    const messages = [...old, now].map((x) => ({ role: x.from === "m" ? "user" : "assistant", content: (x.about ? x.about + ". " : "") + x.text }));
    if (!messages.length || messages[messages.length - 1].role !== "user") return { answer: "", tried: "" };
    const r = await askScottie({ env, request: new Request(new URL("/api/ask-scottie", request.url), { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + m.token }, body: JSON.stringify({ messages, inbox: true }) }) });
    const d = r.status === 200 ? await r.json() : null;
    const said = clean(d && d.reply, 3000); return d && d.handoff ? { answer: "", tried: said } : { answer: said, tried: "" };
  } catch (e) { return { answer: "", tried: "" }; }
}
/* Only a real JPEG gets in. The page turns every picture into one before it sends it. */
export function jpeg(s) {
  const b = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(String(s || "")); if (!b || b[1].length > MAX_PHOTO * 1.34) return null;
  let raw; try { raw = atob(b[1]); } catch (e) { return null; }
  if (raw.length > MAX_PHOTO || raw.charCodeAt(0) !== 0xff || raw.charCodeAt(1) !== 0xd8 || raw.charCodeAt(2) !== 0xff) return null;
  const u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); return u;
}
const ready = (env) => env.MEMBERSTACK_SECRET_KEY && env.ASK_SCOTTIE;

export async function onRequestGet({ request, env }) {
  if (!ready(env)) return json({ error: "not_configured" }, 503);
  try {
    const m = await who(request, env); if (m.err) return m.err;
    const q = new URL(request.url).searchParams, ph = q.get("photo"), w = q.get("with");
    if (ph) {
      const p = /^([\w-]{3,80}):([0-9a-f]{20})$/.exec(ph); if (!p || (p[1] !== m.id && !m.staff)) return json({ error: "not_found" }, 404);
      const b = await env.ASK_SCOTTIE.get("ibp:" + ph, "arrayBuffer"); if (!b) return json({ error: "not_found" }, 404);
      return new Response(b, { headers: { ...head, "content-type": "image/jpeg" } });
    }
    if (w) { if (!m.staff || !ID.test(w)) return json({ error: "not_staff" }, 403); return json({ messages: await thread(env, w, true) }); }
    if (m.staff) return json({ staff: true, people: people(await keys(env, "ib:")), messages: [] });
    return json({ messages: await thread(env, m.id, false) });
  } catch (e) { return json({ error: "unavailable" }, 502); }
}
export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: "not_configured" }, 503);
  try {
    const m = await who(request, env); if (m.err) return m.err;
    const raw = await request.text(); if (raw.length > MAX_PHOTO * 1.4 + 9000) return json({ error: "too_big" }, 413);
    let d; try { d = JSON.parse(raw); } catch (e) { return json({ error: "bad_json" }, 400); }
    const text = clean(d && d.text, MAX_TEXT), at = Date.now();
    if (d && d.to) {
      if (!m.staff || !ID.test(d.to)) return json({ error: "not_staff" }, 403);
      if (!text && d.done !== true) return json({ error: "empty" }, 400);
      await save(env, d.to, { at, from: "s", kind: d.done === true ? "done" : "message", text }, ""); return json({ sent: true, at });
    }
    const pic = d && d.photo ? jpeg(d.photo) : null; if (d && d.photo && !pic) return json({ error: "bad_photo" }, 400);
    if (!text && !pic) return json({ error: "empty" }, 400);
    const day = "ibn:" + m.id + ":" + new Date(at).toISOString().slice(0, 10), n = +(await env.ASK_SCOTTIE.get(day)) || 0;
    if (n >= PER_DAY) return json({ error: "too_many" }, 429);
    await env.ASK_SCOTTIE.put(day, String(n + 1), { expirationTtl: 172800 });
    const msg = { at, from: "m", kind: d.kind === "status" ? "status" : "message", text, about: clean(d.about, 120) };
    if (pic) {
      const id = m.id + ":" + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.ASK_SCOTTIE.put("ibp:" + id, pic, { expirationTtl: PHOTO_DAYS * 86400 }); msg.photo = id;
    }
    await save(env, m.id, msg, m.name);
    let answer = "", tried = "";
    if (d.ask === true && msg.kind === "message" && !pic) {
      /* the store can take a moment to list a new message, so hand the AI this one directly */
      ({ answer, tried } = await aiAnswer(request, env, m, msg));
      if (answer) await save(env, m.id, { at: Math.max(Date.now(), at + 1), from: "a", kind: "message", text: answer }, "");
    }
    if (!answer && (msg.kind === "message" || d.push === true)) await queue(env, m, msg, tried);
    return json({ sent: true, at, photo: msg.photo, answer });
  } catch (e) { return json({ error: "unavailable" }, 502); }
}
