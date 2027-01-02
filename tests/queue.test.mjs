import test from "node:test"; import assert from "node:assert"; import { raise, waiting } from "../functions/lib/queue.js";
const kv = () => { const m = new Map(); let lists = 0; return { m, n: () => lists, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); }, list: async ({ prefix }) => { lists++; return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }; } }; };
const T = Date.UTC(2027, 0, 1, 5, 30), MIN = 6e4;
test("quiet day barely lists", async () => { const s = kv(), env = { ASK_SCOTTIE: s }; for (let i = 0; i < 720; i++) await waiting(env, "x:", 20, T + i * 2 * MIN); assert.equal(s.n(), 24); });
test("flag finds work, then clears", async () => { const s = kv(), env = { ASK_SCOTTIE: s }; s.m.set("x:1", "a"); await raise(env, "x:", T); assert.equal((await waiting(env, "x:", 20, T + MIN)).length, 1); s.m.delete("x:1");
  await waiting(env, "x:", 20, T + 2 * MIN); assert.ok(s.m.has("flag:x:")); await waiting(env, "x:", 20, T + 12 * MIN); assert.ok(!s.m.has("flag:x:")); });
test("a missed flag is caught within the hour", async () => { const s = kv(), env = { ASK_SCOTTIE: s }; s.m.set("x:1", "a"); assert.equal((await waiting(env, "x:", 20, T)).length, 0); assert.equal((await waiting(env, "x:", 20, Date.UTC(2027, 0, 1, 6, 1))).length, 1); });
