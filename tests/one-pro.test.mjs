import test from "node:test"; import assert from "node:assert";
import { isPro } from "../functions/api/tokyo-map.js"; import { endOnePro } from "../functions/api/wayfinder.js";
const P = "pln_wayfinder-one-trip-2w60d8j", mem = (md, id = P) => ({ id: "mem_x", metaData: md || {}, planConnections: [{ planId: id, active: true, status: "ACTIVE" }] });
test("the $100 Wayfinder comes with Pro until its end date", () => {
  assert.equal(!!isPro(mem()), true);
  assert.equal(!!isPro(mem({ wfOneEnds: "2999-01-01" })), true);
  assert.equal(!!isPro(mem({ wfOneEnds: "2020-01-01" })), false);
  assert.equal(!!isPro(mem({}, "pln_other")), false);
});
test("using the second route writes the end date once, and keeps the member's other data", async () => {
  const calls = [], f = globalThis.fetch; globalThis.fetch = async (u, o) => { calls.push(JSON.parse(o.body)); return { ok: true, status: 200 }; };
  await endOnePro({ MEMBERSTACK_SECRET_KEY: "x" }, { id: "mem_x", member: mem({ a: 1 }) });
  await endOnePro({ MEMBERSTACK_SECRET_KEY: "x" }, { id: "mem_x", member: mem({ wfOneEnds: "2027-01-09" }) });
  globalThis.fetch = f;
  assert.equal(calls.length, 1); assert.equal(calls[0].metaData.a, 1); assert.match(calls[0].metaData.wfOneEnds, /^\d{4}-\d{2}-\d{2}$/);
});
