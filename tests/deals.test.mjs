import test from "node:test"; import assert from "node:assert/strict";
import { DEALS, current, view, onRequestGet } from "../functions/api/deals.js";
test("Ohana never receives a Pro deal", () => { const v = view(DEALS, false); assert.ok(v.deals.length > 0); assert.ok(v.deals.every((d) => !d.pro)); assert.equal(v.more, DEALS.filter((d) => d.pro).length); });
test("Pro gets all", () => assert.equal(view(DEALS, true).deals.length, DEALS.length));
test("old deals hide", () => { assert.equal(current(DEALS, "2027-01-11").length, DEALS.length); assert.equal(current(DEALS, "2027-01-30").length, 0); });
test("no login, bad login, or broken check means not Pro", async () => {
  const old = globalThis.fetch; const req = (h) => new Request("https://x/api/deals", { headers: h || {} });
  try {
    assert.equal((await (await onRequestGet({ request: req(), env: { MEMBERSTACK_SECRET_KEY: "k" } })).json()).pro, false);
    globalThis.fetch = async () => { throw new Error("down"); };
    assert.equal((await (await onRequestGet({ request: req({ authorization: "Bearer t" }), env: { MEMBERSTACK_SECRET_KEY: "k" } })).json()).pro, false);
    const as = (m) => async (u) => new Response(JSON.stringify({ data: /verify/.test(u) ? { id: "m", type: "member" } : m }), { status: 200 });
    const ask = async (m) => { globalThis.fetch = as(m); return (await onRequestGet({ request: req({ authorization: "Bearer t" }), env: { MEMBERSTACK_SECRET_KEY: "k" } })).text(); };
    const free = await ask({ planConnections: [{ planId: "pln_free-member-09dc08yw", active: true }] }); assert.ok(!/Osaka|55,000/.test(free));
    const pro = await ask({ planConnections: [{ planId: "pln_pro-1300olb", active: true, status: "ACTIVE" }] }); assert.ok(/Osaka/.test(pro) && /55,000/.test(pro));
  } finally { globalThis.fetch = old; }
});
test("early access: Pro now, Ohana on the date", () => {
  const L = [{ id: "a" }, { id: "b", ohana: "2027-01-08" }, { id: "c", pro: true }, { id: "d", ohana: "1/8/27" }];
  const ids = (v) => v.deals.map((d) => d.id).sort().join("");
  assert.equal(ids(view(L, false, "2027-01-07")), "a"); assert.equal(view(L, false, "2027-01-07").more, 3);
  assert.equal(ids(view(L, false, "2027-01-08")), "ab"); assert.equal(ids(view(L, false)), "a");
  assert.equal(ids(view(L, true, "2027-01-07")), "abcd");
  assert.equal(view(L, true, "2027-01-07").deals.find((d) => d.id === "b").early, true);
  assert.equal(view(L, true, "2027-01-08").deals.find((d) => d.id === "b").early, undefined);
});
