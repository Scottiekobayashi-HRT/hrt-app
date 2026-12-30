import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { onRequestGet, onRequestPut, cleanTrips } from "../functions/api/pro-tools.js";
const env = () => { const kv = {}; return { kv, MEMBERSTACK_SECRET_KEY: "test-key", ASK_SCOTTIE: { get: async (k) => kv[k] || null, put: async (k, v) => { kv[k] = v; } }, ASSETS: { fetch: async () => new Response(readFileSync(process.env.ENC || "/dev/null")) } }; };
const as = (m) => async (u) => new Response(JSON.stringify({ data: /verify/.test(u) ? { id: "mem_1", type: "member" } : m }), { status: 200 });
const req = (o = {}, q = "") => new Request("https://x/api/pro-tools" + q, { headers: { authorization: "Bearer t" }, ...o });
const FREE = { planConnections: [{ planId: "pln_free-member-09dc08yw", active: true }] }, PRO = { auth: { email: "a@b.com" }, planConnections: [{ planId: "pln_pro-1300olb", active: true, status: "ACTIVE" }] };
test("nobody but Pro gets anything", async () => { const old = fetch; try {
  assert.equal((await onRequestGet({ request: new Request("https://x/api/pro-tools"), env: env() })).status, 401);
  globalThis.fetch = as(FREE); const e = env(); assert.equal((await onRequestGet({ request: req(), env: e })).status, 403); assert.equal((await onRequestPut({ request: req({ method: "PUT", body: "{}" }), env: e })).status, 403); assert.deepEqual(e.kv, {});
  globalThis.fetch = async () => new Response("{}", { status: 401 }); assert.equal((await onRequestGet({ request: req(), env: env() })).status, 401);
} finally { globalThis.fetch = old; } });
test("the public value shows no secret", async () => { const r = await (await onRequestGet({ request: new Request("https://x/api/pro-tools?pub=1"), env: env() })).json(); assert.deepEqual(Object.keys(r), ["pub"]); assert.equal(Buffer.from(r.pub, "base64url").length, 32); });
test("trips save, and junk doesn't", async () => { const old = fetch; try { globalThis.fetch = as(PRO); const e = env();
  const trip = { id: 1, dir: "out", tos: ["HND"], when: 5, cab: 0, seats: 4, tier: 0, non: true, air: "any", home: true, len: 1, kind: "keep", name: "Japan <b>", evil: 1 };
  assert.equal((await onRequestPut({ request: req({ method: "PUT", body: JSON.stringify({ list: [trip, { tos: ["bad!"] }], id: 2, m1: "a@b.com", m2: "nope" }) }), env: e })).status, 200);
  const k = JSON.parse(e.kv["tw:mem_1"]); assert.equal(k.list.length, 1); assert.equal(k.list[0].evil, undefined); assert.equal(k.list[0].name, "Japan b"); assert.equal(k.m2, "");
  assert.equal(cleanTrips({ list: Array(20).fill(trip) }).list.length, 10); assert.equal((await onRequestPut({ request: req({ method: "PUT", body: "x".repeat(20001) }), env: e })).status, 413);
} finally { globalThis.fetch = old; } });
