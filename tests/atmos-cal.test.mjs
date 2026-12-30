// node tests/atmos-cal.test.mjs  (Dec 30, 2026: dashboard Points Calendar data proxy)
import { onRequestGet } from "../functions/api/atmos-cal.js";
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { if (c) { pass++; console.log("  PASS  " + n); } else { fail++; console.log("  FAIL  " + n + " " + x); } };
let last = null;
global.fetch = async (url, init) => {
  last = { url: String(url), headers: init && init.headers };
  const t = init.headers["X-HRT-Member-Token"];
  if (t === "pro") return new Response('{"level":"full"}', { status: 200, headers: { "content-type": "application/json", "x-hrt-level": "full" } });
  if (t === "free") return new Response('{"level":"free"}', { status: 200, headers: { "content-type": "application/json", "x-hrt-level": "free" } });
  if (t === "html") return new Response("<html>", { status: 200, headers: { "content-type": "text/html" } });
  if (t === "down") throw new Error("down");
  return new Response("This calendar is for members", { status: 403, headers: { "content-type": "text/plain" } });
};
const call = (q, tok, env = {}) => onRequestGet({ request: new Request("https://tools.example.com/api/atmos-cal" + q, { headers: tok ? { authorization: "Bearer " + tok } : {} }), env });

let r = await call("?f=HNL-SEA", "pro");
ok("pro member gets data", r.status === 200 && (await r.json()).level === "full");
ok("asks the calendar project, token in a header not the address", last.url === "https://hrt-calendar-pro.pages.dev/cal_data/HNL-SEA.json" && !/mst|pro/.test(last.url.split("/cal_data/")[1].replace("HNL-SEA.json", "")));
ok("not cached", (r.headers.get("cache-control") || "").includes("no-store"));
r = await call("", "free");
ok("no f means the index", last.url.endsWith("/cal_data/index.json") && r.status === 200);
ok("level passed along", r.headers.get("x-hrt-level") === "free");
r = await call("?f=HNL-SEA");
ok("signed out -> 401", r.status === 401);
r = await call("?f=HNL-SEA", "nobody");
ok("not a member -> 403", r.status === 403 && (await r.json()).error === "membership_required");
r = await call("?f=../calendar", "pro");
ok("odd file names refused", r.status === 400);
r = await call("?f=hnl-sea", "pro");
ok("only exact route names", r.status === 400);
r = await call("?f=HNL-SEA", "html");
ok("a page instead of data -> 502", r.status === 502);
r = await call("?f=HNL-SEA", "down");
ok("calendar project unreachable -> 502", r.status === 502);
r = await call("?f=HNL-SEA", "pro", { CAL_DATA_ORIGIN: "https://cal.test/" });
ok("CAL_DATA_ORIGIN setting works", last.url === "https://cal.test/cal_data/HNL-SEA.json");
console.log(`\n  ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
