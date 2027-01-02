/* Log in with a cell number and a 6-digit code (Jan 1, 2027, Scottie). STEP 1: a proof with ONE made-up member, on the draft only.
   What it proves: after our own code checks out, this server can open a real Memberstack login with no password ever shown or typed.
   POST {step:"send", phone}          -> {ok, id, text}   text = the pretend text message. Real members will get it from the Mac mini instead.
   POST {step:"check", id, code}      -> {ok, token, member}
   It refuses every host but the draft, every number but the made-up one, and any key that isn't a test-mode key.
   BEFORE REAL MEMBERS: remove "text" from the answer, add the private phone list and the Mac job, and keep the count of wrong tries in a
   store that can't lag (KV can take up to a minute to agree with itself, so it isn't strict enough to stop fast guessing). */
const HOST = "v2-test.hrt-app.pages.dev", APP = "app_cmuewst8t00cf0suub1ci3rah", FREE = "pln_free-member-09dc08yw";
const FAKE = { phone: "8085550100", email: "login-test-member@example.com", first: "Leilani", last: "Test" }; /* example.com never delivers mail; 555-01xx is never a real phone */
const ADMIN = "https://admin.memberstack.com", CLIENT = "https://client.memberstack.com";
const MINUTES = 10, TRIES = 5, PER_DAY = 40;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const digits = (x) => String(x || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
export function newCode() { let n; do { n = crypto.getRandomValues(new Uint32Array(1))[0]; } while (n >= 4294000000); return String(n % 1e6).padStart(6, "0"); }

/* What to do with one guess. Pure, so the rules can be tested. */
export function judge(rec, hash, now) {
  if (!rec || now > rec.exp) return "expired";
  if (rec.tries >= TRIES) return "locked";
  return rec.hash === hash ? "ok" : "wrong";
}

/* The made-up member. Made once, with a long random password that only this server holds. */
async function member(env) {
  const saved = JSON.parse((await env.ASK_SCOTTIE.get("lg:fake")) || "null"); if (saved) return saved;
  const password = hex(24) + "Aa1!", r = await fetch(ADMIN + "/members", { method: "POST", headers: { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email: FAKE.email, password, plans: [{ planId: FREE }], customFields: { "first-name": FAKE.first, "last-name": FAKE.last }, metaData: { loginTest: true } }) });
  const d = await r.json().catch(() => ({})); if (!r.ok || !d.data || !d.data.id) { console.log("login test: member not made", r.status, String(d.code || "")); throw new Error("make_" + r.status); }
  const m = { id: d.data.id, email: FAKE.email, password }; await env.ASK_SCOTTIE.put("lg:fake", JSON.stringify(m)); return m;
}
async function open(m) {
  const r = await fetch(CLIENT + "/auth/login", { method: "POST", headers: { "content-type": "application/json", "x-app-id": APP, origin: "https://" + HOST, referer: "https://" + HOST + "/" }, body: JSON.stringify({ email: m.email, password: m.password }) });
  const d = await r.json().catch(() => ({})), t = d.data && d.data.tokens && d.data.tokens.accessToken;
  if (!t) { console.log("login test: no session", r.status, String((d.error && d.error.code) || d.code || "")); throw new Error("open_" + r.status); }
  return { token: t, member: d.data.member };
}
export async function onRequestPost({ request, env }) {
  if (new URL(request.url).hostname !== HOST) return json({ error: "not_found" }, 404);
  if (request.headers.get("origin") !== "https://" + HOST) return json({ error: "no" }, 403);
  if (!env.ASK_SCOTTIE || !/^sk_sb_/.test(env.MEMBERSTACK_SECRET_KEY || "")) return json({ error: "not_configured" }, 503);
  const d = await request.json().catch(() => ({})), now = Date.now();
  if (d.step === "send") {
    const p = digits(d.phone); if (p.length !== 10) return json({ error: "phone" }, 400);
    const day = "lg:n:" + new Date().toISOString().slice(0, 10), n = Number((await env.ASK_SCOTTIE.get(day)) || 0);
    if (n >= PER_DAY) return json({ error: "slow_down" }, 429);
    await env.ASK_SCOTTIE.put(day, String(n + 1), { expirationTtl: 172800 });
    const id = hex(16); if (p !== FAKE.phone) return json({ ok: true, id }); /* same answer either way, so nobody can learn who is a member */
    const code = newCode(); await env.ASK_SCOTTIE.put("lg:c:" + id, JSON.stringify({ hash: await sha(id + code), tries: 0, exp: now + MINUTES * 6e4 }), { expirationTtl: MINUTES * 60 });
    return json({ ok: true, id, text: code + " is your Hawaii Reward Travel login code. It works for " + MINUTES + " minutes. Never share it. Scottie will never ask for it." });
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
