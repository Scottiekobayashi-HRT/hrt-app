/* Login codes, kept in a small Cloudflare database (D1, binding LOGIN_DB). Jan 1, 2027.
   Why a database and not the KV store or a Google Sheet: it is exact right away. KV can lag up to a minute, which would delay codes and let
   someone guess faster than the count of wrong tries. A sheet would leave codes and phone numbers where people can open them.
   people = who may log in (phone -> household). houses = one Memberstack login per household. codes = one row per code asked for. */
export const MINUTES = 10, TRIES = 5, LATE = 20e3;
const HOUR = 36e5, DAY = 864e5, PER_HOUR = 5, PER_IP = 20, PER_DAY = 200;
const SQL = ["CREATE TABLE IF NOT EXISTS people (phone TEXT PRIMARY KEY, house TEXT NOT NULL, first TEXT, kind TEXT)",
  "CREATE TABLE IF NOT EXISTS houses (house TEXT PRIMARY KEY, email TEXT, member TEXT, login TEXT, password TEXT, realmail INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS codes (id TEXT PRIMARY KEY, phone TEXT NOT NULL, ip TEXT, code TEXT, hash TEXT, at INTEGER NOT NULL, tries INTEGER DEFAULT 0, status TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS codes_phone ON codes (phone, at)", "CREATE INDEX IF NOT EXISTS codes_ip ON codes (ip, at)", "CREATE INDEX IF NOT EXISTS codes_status ON codes (status, at)"];
let ready = null;
export function db(env) { const d = env.LOGIN_DB; if (!d) return null; return { one: (q, ...a) => d.prepare(q).bind(...a).first(), all: async (q, ...a) => (await d.prepare(q).bind(...a).all()).results, run: async (q, ...a) => (await d.prepare(q).bind(...a).run()).meta.changes, setup: () => (ready = ready || d.batch(SQL.map((x) => d.prepare(x))).catch((e) => { ready = null; throw e; })) }; }

/* Ask for a code. Every number gets a row, known or not, so limits and answers look the same to a stranger. */
export async function ask(D, { id, phone, ip, code, hash }, now) {
  await D.run("DELETE FROM codes WHERE at < ?", now - DAY);
  const last = await D.one("SELECT COUNT(*) n, MAX(at) t FROM codes WHERE phone = ? AND at > ?", phone, now - HOUR);
  if (last.n >= PER_HOUR || (last.t && now - last.t < 6e4)) return last.n >= PER_HOUR ? "hour" : "minute";
  if ((await D.one("SELECT COUNT(*) n FROM codes WHERE ip = ? AND at > ?", ip, now - HOUR)).n >= PER_IP) return "hour";
  const who = await D.one("SELECT house FROM people WHERE phone = ?", phone);
  if (who && (await D.one("SELECT COUNT(*) n FROM codes WHERE status != 'none' AND at > ?", now - DAY)).n >= PER_DAY) return "hour";
  await D.run("INSERT INTO codes (id, phone, ip, code, hash, at, status) VALUES (?, ?, ?, ?, ?, ?, ?)", id, phone, ip, who ? code : "", hash, now, who ? "new" : "none");
  return "ok";
}
/* One guess. The try is counted in the same step that checks the limit, so many guesses at once can't slip past it. */
export async function guess(D, id, hash, now) {
  const r = await D.one("UPDATE codes SET tries = tries + 1 WHERE id = ? AND at > ? AND tries < ? AND status NOT IN ('used') RETURNING phone, hash, status, tries", id, now - MINUTES * 6e4, TRIES);
  if (!r) { const x = await D.one("SELECT tries FROM codes WHERE id = ?", id); return { v: x && x.tries >= TRIES ? "locked" : "wrong" }; }
  if (r.status === "none") return { v: r.tries >= TRIES ? "locked" : "wrong" };
  if (r.hash !== hash) return { v: r.tries >= TRIES ? "locked" : "wrong", phone: r.phone, emailed: r.status === "email" };
  return (await D.run("UPDATE codes SET status = 'used', code = '' WHERE id = ? AND status != 'used'", id)) ? { v: "ok", phone: r.phone } : { v: "wrong" };
}
/* No text within 20 seconds: take the code back from the Mac, once, so it can be emailed. True only for the caller that took it. */
export async function late(D, id, now) { return !!(await D.run("UPDATE codes SET status = 'email', code = '' WHERE id = ? AND status IN ('new', 'mac-email', 'failed') AND (at <= ? OR status != 'new')", id, now - LATE)); }
export const houseOf = (D, phone) => D.one("SELECT p.first, h.* FROM people p JOIN houses h ON h.house = p.house WHERE p.phone = ?", phone);
/* For the Mac: codes waiting right now. Older ones are left alone, because an old code is no use to anyone. */
export const waiting = (D, now) => D.all("SELECT c.id, c.phone, c.code, c.at, p.kind FROM codes c JOIN people p ON p.phone = c.phone WHERE c.status = 'new' AND c.at > ? ORDER BY c.at LIMIT 10", now - LATE);
export async function mark(D, id, what) { const s = { sent: "sent", failed: "failed", email: "mac-email" }[what]; return s ? D.run("UPDATE codes SET status = ?, code = '' WHERE id = ? AND status = 'new'", s, id) : 0; }
/* The list of who may log in. It replaces the old list. A household keeps its login when its numbers change. */
export async function people(D, list) {
  await D.run("DELETE FROM people");
  for (const p of list) { await D.run("INSERT OR REPLACE INTO people (phone, house, first, kind) VALUES (?, ?, ?, ?)", p.phone, p.house, p.first, p.kind);
    await D.run("INSERT INTO houses (house, email) VALUES (?, ?) ON CONFLICT (house) DO UPDATE SET email = CASE WHEN excluded.email != '' THEN excluded.email ELSE email END", p.house, p.email); }
  return list.length;
}
