/* Log in with a cell number and a 6-digit code (Jan 1, 2027, Scottie). On the draft only, until he opens it.
   POST {step:"send", phone}      -> {ok, id}          the code waits in the database, and the Mac mini texts it (login-run.js)
   POST {step:"late", id}         -> {ok}              the page calls this after 20 seconds. If no text went out, the code is emailed instead.
   POST {step:"check", id, code}  -> {ok, token, member}
   The answers are the same for a number that isn't on the list, so nobody can learn who is a member.
   The made-up member, (808) 555-0100, still works without the database. Its code shows on the page. */
import { db, ask, guess, late, houseOf } from "../lib/login-db.js";
export const HOST = "v2-test.hrt-app.pages.dev", APP = "app_cmuewst8t00cf0suub1ci3rah", FREE = "pln_free-member-09dc08yw";
const FAKE = { phone: "8085550100", email: "login-test-member@example.com", first: "Leilani", last: "Test" }; /* example.com never delivers mail; 555-01xx is never a real phone */
const ADMIN = "https://admin.memberstack.com", CLIENT = "https://client.memberstack.com";
const MINUTES = 10, TRIES = 5, PER_DAY = 40;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const digits = (x) => String(x || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
export function newCode() { let n; do { n = crypto.getRandomValues(new Uint32Array(1))[0]; } while (n >= 4294000000); return String(n % 1e6).padStart(6, "0"); }

export const words = (code, min) => code + " is your Hawaii Reward Travel login code. It works for " + min + " minutes. Never share it. Scottie will never ask for it.";

/* What to do with one guess. Pure, so the rules can be tested. */
export function judge(rec, hash, now) {
  if (!rec || now > rec.exp) return "expired";
  if (rec.tries >= TRIES) return "locked";
  return rec.hash === hash ? "ok" : "wrong";
}

/* The made-up member. Made once, with a long random password that only this server holds. */
async function make(env, email, first, last, mark) {
  const password = hex(24) + "Aa1!", r = await fetch(ADMIN + "/members", { method: "POST", headers: { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password, plans: [{ planId: FREE }], customFields: { "first-name": first, "last-name": last }, metaData: mark }) });
  const d = await r.json().catch(() => ({})); if (!r.ok || !d.data || !d.data.id) { console.log("login test: member not made", r.status, String(d.code || "")); throw new Error("make_" + r.status); }
  return { id: d.data.id, email, password };
}
async function member(env) {
  const saved = JSON.parse((await env.ASK_SCOTTIE.get("lg:fake")) || "null"); if (saved) return saved;
  const m = await make(env, FAKE.email, FAKE.first, FAKE.last, { loginTest: true }); await env.ASK_SCOTTIE.put("lg:fake", JSON.stringify(m)); return m;
}
/* One Memberstack login per household, made the first time anyone in it logs in. If their email already has a login of its own, the
   household gets a stand-in address (example.com never delivers mail). Never use @hawaiirewardtravel.com: the dashboard treats it as staff. */
async function house(env, D, h) {
  if (h.member) return { email: h.login, password: h.password };
  let m = null, real = 1; if (h.email) m = await make(env, h.email, h.first, "", { codeLogin: true }).catch(() => null);
  if (!m) { real = 0; m = await make(env, "house-" + hex(8) + "@example.com", h.first, "", { codeLogin: true }); }
  const mine = await D.run("UPDATE houses SET member = ?, login = ?, password = ?, realmail = ? WHERE house = ? AND member IS NULL", m.id, m.email, m.password, real, h.house);
  if (!mine) { const x = await D.one("SELECT login, password FROM houses WHERE house = ?", h.house); return { email: x.login, password: x.password }; } /* both spouses at once: the first one wins */
  return m;
}
const client = (path, body) => fetch(CLIENT + path, { method: "POST", headers: { "content-type": "application/json", "x-app-id": APP, origin: "https://" + HOST, referer: "https://" + HOST + "/" }, body: JSON.stringify(body) });
async function session(r) {
  const d = await r.json().catch(() => ({})), t = d.data && d.data.tokens && d.data.tokens.accessToken;
  if (!t) { console.log("login: no session", r.status, String((d.error && d.error.code) || d.code || "")); throw new Error("open_" + r.status); }
  return { token: t, member: d.data.member };
}
const open = async (m) => session(await client("/auth/login", { email: m.email, password: m.password }));
async function realOne(env, d, ip, now) {
  const D = db(env); if (!D) return json({ error: d.step === "send" ? (digits(d.phone).length === 10 ? "not_ready" : "phone") : "wrong" }, 400);
  await D.setup();
  if (d.step === "send") {
    const phone = digits(d.phone); if (phone.length !== 10) return json({ error: "phone" }, 400);
    const id = hex(16), code = newCode(), r = await ask(D, { id, phone, ip: (await sha("ip" + ip)).slice(0, 24), code, hash: await sha(id + code) }, now);
    return r === "ok" ? json({ ok: true, id }) : json({ error: r === "minute" ? "minute" : "slow_down" }, 429);
  }
  if (!/^[0-9a-f]{32}$/.test(d.id || "")) return json({ error: "wrong" }, 400);
  if (d.step === "late") {
    if (await late(D, d.id, now)) { const c = await D.one("SELECT phone FROM codes WHERE id = ?", d.id), h = c && await houseOf(D, c.phone);
      if (h && h.realmail) { const r = await client("/auth/passwordless/login/send", { email: h.login }).catch(() => null); if (!r || !r.ok) console.log("login: email code not sent", r && r.status); } }
    return json({ ok: true }); /* same answer every time */
  }
  if (d.step === "check") {
    if (!/^\d{6}$/.test(d.code || "")) return json({ error: "wrong" }, 400);
    const g = await guess(D, d.id, await sha(d.id + d.code), now);
    try {
      if (g.v === "ok") return json({ ok: true, ...(await open(await house(env, D, await houseOf(D, g.phone)))) });
      if (g.emailed) { const h = await houseOf(D, g.phone); if (h && h.realmail) { const s = await session(await client("/auth/passwordless/login", { email: h.login, passwordlessToken: d.code })).catch(() => null); if (s) { await D.run("UPDATE codes SET status = 'used' WHERE id = ?", d.id); return json({ ok: true, ...s }); } } }
    } catch (e) { return json({ error: "login", why: String(e.message).slice(0, 20) }, 502); }
    return json({ error: g.v }, 400);
  }
  return json({ error: "no" }, 400);
}
export async function onRequestPost({ request, env }) {
  if (new URL(request.url).hostname !== HOST) return json({ error: "not_found" }, 404);
  if (request.headers.get("origin") !== "https://" + HOST) return json({ error: "no" }, 403);
  if (!env.ASK_SCOTTIE || !/^sk_sb_/.test(env.MEMBERSTACK_SECRET_KEY || "")) return json({ error: "not_configured" }, 503);
  const d = await request.json().catch(() => ({})), now = Date.now();
  const real = d.step === "send" ? digits(d.phone) !== FAKE.phone : !(await env.ASK_SCOTTIE.get("lg:c:" + String(d.id).slice(0, 40)));
  if (real) return realOne(env, d, request.headers.get("cf-connecting-ip") || "", now);
  if (d.step === "send") {
    const p = digits(d.phone);
    const day = "lg:n:" + new Date().toISOString().slice(0, 10), n = Number((await env.ASK_SCOTTIE.get(day)) || 0);
    if (n >= PER_DAY) return json({ error: "slow_down" }, 429);
    await env.ASK_SCOTTIE.put(day, String(n + 1), { expirationTtl: 172800 });
    const id = hex(16);
    const code = newCode(); await env.ASK_SCOTTIE.put("lg:c:" + id, JSON.stringify({ hash: await sha(id + code), tries: 0, exp: now + MINUTES * 6e4 }), { expirationTtl: MINUTES * 60 });
    return json({ ok: true, id, text: words(code, MINUTES) });
  }
  if (d.step === "check") {
    if (!/^[0-9a-f]{32}$/.test(d.id || "") || !/^\d{6}$/.test(d.code || "")) return json({ error: "wrong" }, 400);
    const key = "lg:c:" + d.id, rec = JSON.parse((await env.ASK_SCOTTIE.get(key)) || "null"), v = judge(rec, await sha(d.id + d.code), now);
    if (v === "wrong") { rec.tries++; await env.ASK_SCOTTIE.put(key, JSON.stringify(rec), { expirationTtl: MINUTES * 60 }); }
    if (v !== "ok") return json({ error: v === "wrong" && rec.tries >= TRIES ? "locked" : v === "expired" ? "wrong" : v }, 400);
    await env.ASK_SCOTTIE.delete(key); /* one use */
    try { return json({ ok: true, ...(await open(await member(env))) }); } catch (e) { return json({ error: "login", why: String(e.message).slice(0, 20) }, 502); }
  }
  return json({ error: "no" }, 400);
}
