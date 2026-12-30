/* My Pro Tools: Trip Watch, Weekly Drops, and Cash Calendar (Dec 30, 2026). For Pro Members only.
   GET  with the member's Memberstack token: the tools, plus the trips this member saved.
   PUT  with the token: saves the member's trips (10 at most). Kept in the ASK_SCOTTIE store as "tw:<member id>".
   GET ?seats=1 with the token: this morning's seats, passed along from the Points Calendar. The calendar checks the same
        login again and gives a shorter page to anyone without the full calendar.
   GET ?pub=1: the public lock used to pack a new file. It can only lock, never open, so it is safe to show.
   The tools and their seat data are in hrt-app/data/pro-tools.enc (draft) and pro-tools-live.enc (live). Pack BOTH each time. This repo is public, so that file is locked.
   Only this server can open it: the private half is worked out from MEMBERSTACK_SECRET_KEY and never leaves here.
   If that key is ever changed, pack the file again with the new ?pub=1 value.
   File: 32 bytes one-time public key, 12 bytes IV, then AES-GCM over gzip JSON. NOTHING SECRET IS IN THIS FILE. */
import { isPro } from "./tokyo-map.js";
const MS_API = "https://admin.memberstack.com", MAX_TRIPS = 10, CALENDAR = "https://hrt-calendar-pro.pages.dev/calendar";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex" } });
const te = new TextEncoder();
const hkdf = async (raw, info) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: te.encode(info) }, await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveBits"]), 256));

async function privateKey(env) {
  const seed = await hkdf(te.encode(env.MEMBERSTACK_SECRET_KEY), "hrt-pro-tools-x25519-v1");
  const head = [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x6e, 4, 0x22, 4, 0x20];
  return crypto.subtle.importKey("pkcs8", new Uint8Array([...head, ...seed]), { name: "X25519" }, true, ["deriveBits"]);
}
export async function openFile(bytes, env) {
  const b = new Uint8Array(bytes), pub = await crypto.subtle.importKey("raw", b.slice(0, 32), { name: "X25519" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "X25519", public: pub }, await privateKey(env), 256));
  const k = await crypto.subtle.importKey("raw", await hkdf(shared, "hrt-pro-tools-file-v1"), "AES-GCM", false, ["decrypt"]);
  const zip = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(32, 44) }, k, b.slice(44));
  return new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
async function proMember(request, env) {
  const token = ((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1];
  if (!token) return { err: json({ error: "signed_out" }, 401) };
  const headers = { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" };
  const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token: token.trim() }) });
  const who = v.status === 200 ? (await v.json()).data : null;
  if (!who || !who.id || (who.type && who.type !== "member")) return { err: json({ error: "signed_out" }, 401) };
  const r = await fetch(MS_API + "/members/" + encodeURIComponent(who.id), { headers });
  const m = r.status === 200 ? (await r.json()).data : null;
  if (!m) return { err: json({ error: "member_lookup" }, 502) };
  if (!isPro(m)) return { err: json({ error: "not_pro" }, 403) };
  return { id: who.id, token: token.trim(), email: (m.auth && m.auth.email) || "" };
}
/* Keep only what a trip is made of, so nothing odd is ever stored. */
export function cleanTrips(d) {
  const str = (x, n) => String(x == null ? "" : x).replace(/[\u0000-\u001f<>]/g, "").slice(0, n), num = (x, a, b, z) => (Number.isFinite(+x) ? Math.min(b, Math.max(a, Math.round(+x))) : z);
  const day = (x) => (/^20\d\d-\d\d-\d\d$/.test(x || "") ? x : undefined), mail = (x) => (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x || "") ? str(x, 120) : "");
  const list = (Array.isArray(d && d.list) ? d.list : []).slice(0, MAX_TRIPS * 3).map((w) => {
    const tos = (Array.isArray(w && w.tos) ? w.tos : []).filter((t) => /^[A-Z]{3}$/.test(t)).slice(0, 3);
    if (!tos.length) return null;
    const o = { id: num(w.id, 1, 1e6, 1), dir: w.dir === "in" ? "in" : "out", tos, when: num(w.when, -1, 99, -1), cab: num(w.cab, 0, 1, 0), seats: num(w.seats, 1, 9, 1), tier: w.tier === 2 ? 1 : num(w.tier, 0, 3, 0), non: !!w.non, air: str(w.air || "any", 24), home: !!w.home, len: num(w.len, 0, 3, 1), kind: w.kind === "once" ? "once" : "keep", name: str(w.name, 40) };
    if (o.when === 99) { o.r1 = day(w.r1); o.r2 = day(w.r2); if (!o.r1 || !o.r2) return null; }
    if (w.fx !== undefined) o.fx = num(w.fx, 0, 7, 3); /* days before or after */
    if (o.home && day(w.h1) && day(w.h2)) { o.h1 = day(w.h1); o.h2 = day(w.h2); } /* the days they can fly back */
    if (o.tier === 3) o.max = num(w.max, 1000, 1e6, 25000);
    if (w.off) o.off = true; if (w.done) o.done = str(w.done, 20); if (w.just) o.just = true;
    return o;
  }).filter(Boolean);
  let on = 0; const kept = list.filter((w) => w.done || ++on <= MAX_TRIPS);
  return { list: kept, id: num(d && d.id, 1, 1e6, 1), m1: mail(d && d.m1), m2: mail(d && d.m2) };
}
export async function onRequestGet({ request, env }) {
  if (!env.MEMBERSTACK_SECRET_KEY) return json({ error: "not_configured" }, 503);
  try {
    if (new URL(request.url).searchParams.get("pub") === "1") return json({ pub: (await crypto.subtle.exportKey("jwk", await privateKey(env))).x });
    const m = await proMember(request, env); if (m.err) return m.err;
    if (new URL(request.url).searchParams.get("seats") === "1") {
      const c = await fetch(CALENDAR + "?mst=" + encodeURIComponent(m.token), { headers: { "sec-fetch-dest": "iframe" } });
      if (!c.ok || !c.body) return json({ error: "calendar_" + c.status }, 502);
      return new Response(c.body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex" } });
    }
    let tools = null; /* the live site and the draft each have their own lock: use the file this server can open */
    for (const n of ["pro-tools-live.enc", "pro-tools.enc"]) {
      try { const f = await env.ASSETS.fetch(new URL("/data/" + n, request.url)); if (f.ok) { tools = await openFile(await f.arrayBuffer(), env); break; } } catch (e) { /* not this server's file */ }
    }
    if (!tools) return json({ error: "file_missing" }, 502);
    let trips = null; try { trips = JSON.parse((await env.ASK_SCOTTIE.get("tw:" + m.id)) || "null"); } catch (e) { trips = null; }
    return new Response('{"tools":' + tools + ',"trips":' + JSON.stringify(trips) + ',"email":' + JSON.stringify(m.email) + "}", { headers: json({}).headers });
  } catch (e) { return json({ error: "unavailable" }, 502); }
}
export async function onRequestPut({ request, env }) {
  if (!env.MEMBERSTACK_SECRET_KEY || !env.ASK_SCOTTIE) return json({ error: "not_configured" }, 503);
  try {
    const m = await proMember(request, env); if (m.err) return m.err;
    const raw = await request.text(); if (raw.length > 20000) return json({ error: "too_big" }, 413);
    let d; try { d = JSON.parse(raw); } catch (e) { return json({ error: "bad_json" }, 400); }
    const t = cleanTrips(d); await env.ASK_SCOTTIE.put("tw:" + m.id, JSON.stringify(t)); return json({ saved: t.list.length });
  } catch (e) { return json({ error: "unavailable" }, 502); }
}
