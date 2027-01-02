/* ---------------------------------------------------------------------------
   Wayfinder (internal name: Wayfinder): the server side.
   Lives at /api/wayfinder on the hrt-app Cloudflare Pages project.
   Spec: claude/Wayfinder-Spec-Dec17.md in the HRT - PRO DASHBOARD project.

   NOTHING SECRET IS IN THIS FILE. The repo is public. It uses the same
   Cloudflare settings as Ask Scottie (functions/api/ask-scottie.js):
     ANTHROPIC_API_KEY       secret   Claude API key
     MEMBERSTACK_SECRET_KEY  secret   Memberstack secret key
     ASK_SCOTTIE             KV binding (Wayfinder keys all start with "wf:")
     WAYFINDER_MODEL         variable optional, defaults to claude-opus-5-5

   How a search moves (status):
     searching  member sent the trip; waiting for the research desk
     options    desk sent the shortlist; member picks one
     picked     member picked; waiting for the desk to build the game plan
     plan       game plan sent (deep dive with booking steps)
     closed     member said "Nah, I'm good" or canceled

   Who can do what:
     Members with Wayfinder (plan pln_find-your-exact-flights-8t10or0,
     or metaData.wfComp = true): start searches, see their own, pick an option.
     Research desk (metaData.wfAdmin = true in Memberstack): sees every open
     search, pastes search results, builds and sends shortlists and game plans.
--------------------------------------------------------------------------- */

import { raise } from "../lib/queue.js";
const WF_PLANS = ["pln_find-your-exact-flights-8t10or0"];
/* Launch (Dec 23): the $100 one-time Wayfinder. 2 routes in total (one way, up to 5 dates each), no monthly credits,
   no do-over. It includes Pro and the calendar until 7 days after both routes are used (endOnePro). */
const WF_ONE_PLAN = "pln_wayfinder-one-trip-2w60d8j";
const ONE_TIME_SEARCHES = 2;
const MS_API = "https://admin.memberstack.com";
const BONUS_FEED = "https://raw.githubusercontent.com/Scottiekobayashi-HRT/hrt-bonuses/main/bonuses.json";
const MAX_OPEN = 3;          /* open searches per member at once */
const MAX_PER_DAY = 25;      /* new searches per member per day (draft; set with pricing) */
const MAX_STEPS = 1;         /* booking steps for one option per result (Scottie, Dec 21). Another option takes a new search.
                                Each set of steps costs a page visit and an AI call. Raise this to allow more. */
const MAX_PASTE = 400000;    /* characters per pasted results page */
const CABINS = ["economy", "premium", "business", "first"];
const NYC = ["JFK", "LGA", "EWR"];
const MAIL_OK = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const PRIORITIES = ["points", "fastest", "stops", "simple"];

const PROGRAM_LABELS = {
  chase: "Chase Ultimate Rewards", capone: "Capital One Miles", amex: "Amex Membership Rewards",
  atmos: "Atmos Rewards (Alaska and Hawaiian)", delta: "Delta SkyMiles", united: "United MileagePlus",
  american: "American AAdvantage", virgin: "Virgin Atlantic Flying Club", jal: "JAL Mileage Bank"
};

/* ------------------------------ helpers ------------------------------ */

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function hawaiiDate(d) {
  return (d || new Date()).toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" });
}

function addDays(day, n) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* No em or en dashes in anything a member reads, in any string of an object. */
function noDashes(x) {
  if (typeof x === "string") return x.replace(/\s*[–—]\s*/g, ", ");
  if (Array.isArray(x)) return x.map(noDashes);
  if (x && typeof x === "object") { const o = {}; Object.keys(x).forEach((k) => { o[k] = noDashes(x[k]); }); return o; }
  return x;
}

function bearer(request) {
  const m = (request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : "";
}

function activePlans(member) {
  return (member.planConnections || [])
    .filter((p) => !/CANCEL|ENDED|EXPIRED|UNPAID/i.test(String(p.status || "")) && p.active !== false)
    .map((p) => p.planId);
}

/* Verify the member's Memberstack token, then load the member. */
async function loadMember(env, token) {
  if (!token) return { error: "signed_out" };
  const headers = { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" };
  const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token }) });
  if (v.status !== 200) return { error: "signed_out" };
  const vid = (await v.json()).data;
  if (!vid || !vid.id || (vid.type && vid.type !== "member")) return { error: "signed_out" };
  const r = await fetch(MS_API + "/members/" + encodeURIComponent(vid.id), { headers });
  if (r.status !== 200) return { error: "member_lookup" };
  const member = (await r.json()).data;
  if (!member) return { error: "signed_out" };
  const md = member.metaData || {};
  const cf = member.customFields || {};
  const plans = activePlans(member);
  return {
    member,
    id: member.id,
    firstName: String(cf["first-name"] || cf.firstName || "").trim().slice(0, 40),
    email: (member.auth && member.auth.email) || "",
    wf: plans.some((id) => WF_PLANS.includes(id)) || md.wfComp === true || plans.includes(WF_ONE_PLAN),
    wfPaid: plans.some((id) => WF_PLANS.includes(id)), wfComp: md.wfComp === true,
    wfOne: plans.includes(WF_ONE_PLAN) && !plans.some((id) => WF_PLANS.includes(id)) && md.wfComp !== true,
    admin: md.wfAdmin === true
  };
}

/* The $100 Wayfinder comes with Pro (Scottie, Jan 1, 2027). When the second route is used, write the day Pro ends, once. Never block a search over it. */
const ONE_PRO_DAYS = 7;
export async function endOnePro(env, m) {
  const md = m.member.metaData || {}; if (/^\d{4}-\d{2}-\d{2}$/.test(String(md.wfOneEnds || ""))) return;
  try {
    const r = await fetch(MS_API + "/members/" + encodeURIComponent(m.id), { method: "PATCH", headers: { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" },
      body: JSON.stringify({ metaData: Object.assign({}, md, { wfOneEnds: addDays(hawaiiDate(), ONE_PRO_DAYS) }) }) });
    if (!r.ok) console.log("wfOneEnds not saved", r.status);
  } catch (e) { console.log("wfOneEnds not saved"); }
}

/* The member's points and miles from their saved wallet (Member JSON "wallet"). */
function walletPoints(member) {
  const w = (member.json && member.json.wallet) || {};
  return (Array.isArray(w.points) ? w.points : []).map((p) => ({
    program: p.program === "other" ? (String(p.name || "Other program").slice(0, 40)) : (PROGRAM_LABELS[p.program] || p.program),
    balance: typeof p.balance === "number" ? p.balance : null,
    asOf: p.asOf || ""
  }));
}

async function loadBonuses() {
  try {
    const r = await fetch(BONUS_FEED, { cf: { cacheTtl: 1800 } });
    const d = await r.json();
    const today = hawaiiDate();
    return (d.bonuses || []).filter((x) => !x.expiresDate || x.expiresDate >= today);
  } catch (e) {
    return [];
  }
}

function newId() {
  return "wf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export async function getReq(env, id) {
  if (!/^wf[a-z0-9]{6,24}$/.test(String(id || ""))) return null;
  try { return JSON.parse((await env.ASK_SCOTTIE.get("wf:req:" + id)) || "null"); } catch (e) { return null; }
}
async function putReq(env, req) {
  req.updatedAt = new Date().toISOString();
  await env.ASK_SCOTTIE.put("wf:req:" + req.id, JSON.stringify(req));
}
async function getRaw(env, id) {
  try { return JSON.parse((await env.ASK_SCOTTIE.get("wf:raw:" + id)) || "{}") || {}; } catch (e) { return {}; }
}
/* Flight details are pasted for one option at a time, so they're cleared before the next one. */
async function clearDetails(env, id) {
  const raw = await getRaw(env, id);
  if (raw.details) { delete raw.details; await env.ASK_SCOTTIE.put("wf:raw:" + id, JSON.stringify(raw)); }
}
async function myIds(env, memberId) {
  try { return JSON.parse((await env.ASK_SCOTTIE.get("wf:mine:" + memberId)) || "[]") || []; } catch (e) { return []; }
}

/* Booking steps by option number, and the options still being written (first one is on the desk now).
   Searches from before Dec 21 had one "plan" for the one "pick". */
export function plansOf(req) { return req.plans || (req.plan && typeof req.pick === "number" ? { [req.pick]: req.plan } : {}); }
function waitingOf(req) { return req.queue || (req.status === "picked" && typeof req.pick === "number" ? [req.pick] : []); }

/* What a member is allowed to see of a search: no raw pastes, no drafts, no desk notes. */
function forMember(req) {
  return {
    id: req.id, status: req.status, createdAt: req.createdAt, updatedAt: req.updatedAt,
    trip: req.trip, prefs: req.prefs, wallet: req.wallet, mail: req.mail || req.email || "",
    shortlist: req.shortlist ? stripNotes(req.shortlist) : null,
    plans: Object.fromEntries(Object.entries(plansOf(req)).map(([i, p]) => [i, stripNotes(p)])),
    waiting: waitingOf(req)
  };
}
/* The member's counter. Dec 21: limits ARE enforced when a search starts (HRT admins are exempt).
   Dec 27 (Scottie): sold as "routes". One route = one departure city and one arrival city, one direction,
   up to DATES_PER_SEARCH dates; a 6th date starts a new one. (In this file a "flight search" is a route.)
   Every plan gets SEARCHES_PER_MONTH. A member's month starts on the day they signed up (Hawaii time).
   Up to SAVE_CAP unused routes carry over to the next month on every plan, and into the next term when a
   plan renews or changes with no gap (see planSince).
   Do-over: once per member month, a flight search with results the member doesn't like can be given back.
   It isn't advertised; the offer shows under the results. Counts come from a small list per member
   ("wf:led:<memberId>": one row per search), so a full year is counted from one read. */
const SEARCHES_PER_MONTH = 6;
const DATES_PER_SEARCH = 5;
const SAVE_CAP = 6;
const TERM_MONTHS = { "prc_wayfinder-6-months-6n209k3": 6, "prc_wayfinder-12-months-ki309b8": 12 };
/* Day of the month a member's trip credits renew: from the Wayfinder plan's billing date, else
   metaData.wfStart (YYYY-MM-DD, for complimentary members), else the day they joined. */
function creditDay(m) {
  const c = (m.member.planConnections || []).find((p) => WF_PLANS.includes(p.planId) && !/CANCEL|ENDED|EXPIRED|UNPAID/i.test(String(p.status || "")));
  const sec = c && c.payment && Number(c.payment.nextBillingDate || c.payment.cancelAtDate);
  const start = String((m.member.metaData || {}).wfStart || "");
  const day = sec ? hawaiiDate(new Date(sec * 1000)) : /^\d{4}-\d{2}-\d{2}$/.test(start) ? start
    : m.member.createdAt ? hawaiiDate(new Date(m.member.createdAt)) : "";
  return Number(day.slice(8, 10)) || 1;
}
/* The member's current month: { start, next }. Day 31 falls back to the last day of a shorter month. */
export function creditMonth(today, day) {
  const at = (y, mo) => { const d = new Date(Date.UTC(y, mo, 1)); const Y = d.getUTCFullYear(), M = d.getUTCMonth();
    return new Date(Date.UTC(Y, M, Math.min(day, new Date(Date.UTC(Y, M + 1, 0)).getUTCDate()))).toISOString().slice(0, 10); };
  const y = Number(today.slice(0, 4)), mo = Number(today.slice(5, 7)) - 1;
  const here = at(y, mo);
  return today >= here ? { start: here, next: at(y, mo + 1) } : { start: at(y, mo - 1), next: here };
}
/* Groups ledger rows into flight searches: same direction, same month, up to 5 dates.
   Every date searched counts, repeats included. A given-back search (doOver) is closed: a new one starts. */
export function flightSearches(rows, day) {
  const out = [];
  for (const r of rows) {
    const month = creditMonth(hawaiiDate(new Date(r.at)), day).start;
    let cur = out.filter((x) => x.from === r.from && x.to === r.to && x.month === month && !x.doOver === !r.doOver && (r.doOver ? x.doOver === r.doOver : x.dates < DATES_PER_SEARCH)).pop();
    if (!cur) { cur = { from: r.from, to: r.to, month, dates: 0, ids: [], doOver: r.doOver || "" }; out.push(cur); }
    cur.dates++; cur.ids.push(r.id); cur.last = r.at;
  }
  return out;
}
/* One row per search: { id, from, to, at, doOver? }. Built once from old searches if it isn't there yet. */
async function ledger(env, m) {
  const key = "wf:led:" + m.id, saved = await env.ASK_SCOTTIE.get(key);
  if (saved) return JSON.parse(saved);
  const reqs = (await Promise.all((await myIds(env, m.id)).map((id) => getReq(env, id)))).filter(Boolean);
  return reqs.map((r) => ({ id: r.id, from: r.trip.from, to: r.trip.to, at: r.createdAt, date: r.trip.date, cabin: r.trip.cabin })).sort((a, b) => a.at.localeCompare(b.at));
}
async function saveLedger(env, m, rows) { await env.ASK_SCOTTIE.put("wf:led:" + m.id, JSON.stringify(rows.slice(-800))); }
/* Routes left today, walking month by month from the day the member's unbroken plan began. cap 0 = no cap. */
export function searchesLeft(start, today, day, used, cap) {
  let cm = creditMonth(start, day), saved = 0, left = 0;
  const now = creditMonth(today, day).start;
  for (let i = 0; i < 60; i++) {
    left = Math.max(0, saved + SEARCHES_PER_MONTH - (used[cm.start] || 0));
    if (cm.start >= now) break;
    saved = cap ? Math.min(cap, left) : left;
    cm = creditMonth(cm.next, day);
  }
  return { left, saved: Math.min(saved, left) };
}
function monthsBefore(date, n) {
  const y = Number(date.slice(0, 4)), mo = Number(date.slice(5, 7)) - 1 - n, d = Number(date.slice(8, 10));
  const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, mo, Math.min(d, last))).toISOString().slice(0, 10);
}
/* One-time buyers: 2 routes in total, counted from the day they bought it. */
function oneTimeUsage(m, rows, today) {
  const c = (m.member.planConnections || []).find((p) => p.planId === WF_ONE_PLAN);
  const bought = c && c.createdAt ? new Date(c.createdAt).toISOString() : "";
  const mine = bought ? rows.filter((r) => String(r.at) >= bought) : rows;
  const list = flightSearches(mine, 1).filter((x) => !x.doOver);
  /* a search stays open for more dates (up to 5) whatever month it is */
  const merged = [];
  list.forEach((x) => { const o = merged.find((y) => y.from === x.from && y.to === x.to && y.dates < DATES_PER_SEARCH);
    if (o && o.dates + x.dates <= DATES_PER_SEARCH) { o.dates += x.dates; o.last = x.last; } else merged.push(Object.assign({}, x)); });
  const open = merged.filter((x) => x.dates < DATES_PER_SEARCH);
  const cur = open.slice().sort((a, b) => String(a.last).localeCompare(String(b.last))).pop();
  const start = bought ? hawaiiDate(new Date(bought)) : today;
  return {
    plan: "Scottie's Wayfinder, one time", planName: "One time", planStart: start, planEnd: "", stops: false, oneTime: true,
    perMonth: 0, searchesLeft: Math.max(0, ONE_TIME_SEARCHES - merged.length), saved: 0, cap: 0, datesPerSearch: DATES_PER_SEARCH,
    nextCredits: null, current: cur ? { from: cur.from, to: cur.to, dates: cur.dates } : null,
    open: open.map((x) => ({ from: x.from, to: x.to, dates: x.dates })), doOver: false
  };
}
/* The day this member's unbroken Wayfinder plan began, so unused routes carry into a renewed (or changed) plan.
   Memberstack only tells us when the current term ends, so the start is kept in "wf:since:<memberId>":
   { start, end, con }. It holds while the same plan connection keeps renewing, or a new plan starts within
   7 days of the last one ending. After a real gap, counting starts over. */
export function sinceFrom(rec, con, termStart, end) {
  const kept = rec && rec.start && rec.start <= termStart && ((con && rec.con === con) || (rec.end && termStart <= addDays(rec.end, 7)));
  return { start: kept ? rec.start : termStart, end, con: con || "" };
}
async function planSince(env, m) {
  if (!m.wfPaid) return;
  const c = (m.member.planConnections || []).find((p) => WF_PLANS.includes(p.planId) && !/CANCEL|ENDED|EXPIRED|UNPAID/i.test(String(p.status || "")));
  const pay = (c && c.payment) || {}, sec = Number(pay.nextBillingDate || pay.cancelAtDate);
  if (!sec) return;
  const end = hawaiiDate(new Date(sec * 1000)), key = "wf:since:" + m.id;
  let rec = null;
  try { rec = JSON.parse((await env.ASK_SCOTTIE.get(key)) || "null"); } catch (e) {}
  const now = sinceFrom(rec, c.id, monthsBefore(end, TERM_MONTHS[pay.priceId] || 1), end);
  m.wfSince = now.start;
  if (!rec || rec.start !== now.start || rec.end !== now.end || rec.con !== now.con) {
    try { await env.ASK_SCOTTIE.put(key, JSON.stringify(now)); } catch (e) {}
  }
}
export function usageFor(m, rows, today) {
  today = today || hawaiiDate();
  if (m.wfOne) return oneTimeUsage(m, rows, today);
  const day = creditDay(m), cm = creditMonth(today, day);
  const list = flightSearches(rows, day), used = {};
  list.filter((x) => !x.doOver).forEach((x) => { used[x.month] = (used[x.month] || 0) + 1; });
  const c = (m.member.planConnections || []).find((p) => WF_PLANS.includes(p.planId) && !/CANCEL|ENDED|EXPIRED|UNPAID/i.test(String(p.status || "")));
  const pay = (c && c.payment) || {}, term = TERM_MONTHS[pay.priceId] || 0, end = Number(pay.nextBillingDate || pay.cancelAtDate);
  const wfStart = String((m.member.metaData || {}).wfStart || "");
  /* The plan line shows this term. Routes are counted from the day the unbroken plan began (at most 3 years back,
     which is plenty with a cap of 6). Complimentary members count from wfStart, else the first search we saw. */
  const start = term && end ? monthsBefore(hawaiiDate(new Date(end * 1000)), term)
    : /^\d{4}-\d{2}-\d{2}$/.test(wfStart) ? wfStart : rows[0] ? hawaiiDate(new Date(rows[0].at)) : today;
  /* the dates on the plan line: the whole term, or this month on the monthly plan */
  const planStart = term && end ? start : cm.start, planEnd = addDays(term && end ? hawaiiDate(new Date(end * 1000)) : cm.next, -1);
  const stops = Number(pay.cancelAtDate) && hawaiiDate(new Date(pay.cancelAtDate * 1000)) <= cm.next; /* canceled: no more searches are coming */
  const cap = SAVE_CAP, back = monthsBefore(today, 36);
  let from = m.wfSince || start; if (from > today) from = today; if (from < back) from = back;
  const bal = searchesLeft(from, today, day, used, cap);
  const cur = list.filter((x) => x.month === cm.start && !x.doOver && x.dates < DATES_PER_SEARCH).sort((a, b) => String(a.last).localeCompare(String(b.last))).pop();
  return {
    plan: (m.wfComp && !m.wfPaid ? "Scottie's Wayfinder (complimentary)" : "Scottie's Wayfinder") + (term ? ", " + term + " months" : m.wfPaid ? ", monthly" : ""), planName: term ? term + " months" : m.wfPaid ? "Monthly" : "Complimentary", planStart, planEnd, stops: !!stops,
    perMonth: SEARCHES_PER_MONTH, searchesLeft: bal.left, saved: bal.saved, cap, datesPerSearch: DATES_PER_SEARCH,
    nextCredits: cm.next, current: cur ? { from: cur.from, to: cur.to, dates: cur.dates } : null,
    open: list.filter((x) => x.month === cm.start && !x.doOver && x.dates < DATES_PER_SEARCH).map((x) => ({ from: x.from, to: x.to, dates: x.dates })),
    doOver: !rows.some((r) => r.doOver && r.doOver >= cm.start)
  };
}
function stripNotes(o) { const c = Object.assign({}, o); delete c.researcherNotes; return c; }

/* ------------------------------ Claude ------------------------------ */

async function callClaude(env, system, user, tool) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: env.WAYFINDER_MODEL || "claude-opus-5-5",
      max_tokens: 8000,
      system,
      messages: [{ role: "user", content: user }],
      tools: [tool],
      tool_choice: { type: "tool", name: tool.name }
    })
  });
  if (!res.ok) throw new Error("claude " + res.status + " " + (await res.text()).slice(0, 300));
  const out = await res.json();
  const use = (out.content || []).find((c) => c.type === "tool_use");
  if (!use) throw new Error("claude gave no " + tool.name);
  return noDashes(use.input);
}

/* Shrink a pasted results page: drop blank lines and repeated spaces. */
function tidy(s) {
  return String(s || "").slice(0, MAX_PASTE).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}

const CABIN_TEXT = { economy: "Economy", premium: "Premium economy", business: "Business or First (either one is fine; say which one each option is)", first: "First" };
const PRIORITY_TEXT = { points: "Fewest points", fastest: "Fastest trip", stops: "Fewest stops", simple: "Simplest booking (all online, no phone calls)" };

function describeTrip(req) {
  const w = req.wallet.length
    ? req.wallet.map((p) => "- " + p.program + ": " + (p.balance == null ? "not provided" : p.balance.toLocaleString("en-US")) + (p.asOf ? " (updated " + p.asOf + ")" : "")).join("\n")
    : "- No balances provided";
  return [
    "Trip: " + req.trip.from + " to " + req.trip.to + ", one way, " + req.trip.date + ", " + CABIN_TEXT[req.trip.cabin] + ", 1 traveler.",
    PRIORITY_TEXT[req.prefs.priority] ? "What matters most: " + PRIORITY_TEXT[req.prefs.priority] + "." : "What matters most: not asked. Show a real mix: the fewest points, the fastest, and the fewest stops, best overall value first.",
    "Overnight flights: " + (req.prefs.overnight ? "okay" : "NO, skip red-eyes, and say what that gives up") + ".",
    "Member's points and miles (only these count; any program not listed is not available):",
    w
  ].join("\n");
}

const RULES = `You are the research engine behind Hawaii Reward Travel's Wayfinder tool ("Wayfinder: Let Scottie Find Your Flights"). Scottie Kobayashi is the founder. Members are Hawaii based (kama'aina), mostly 40 to 70, many new to points and miles. You speak as Scottie's AI, warm and local, short and clear. You are an AI, never pretend to be Scottie himself.

ELIGIBILITY (an option only appears if every check passes):
1. Name the loyalty program that books the flight.
2. The member can reach that program with balances they listed: directly (they hold that airline's miles), by a transfer from a bank program they hold, or by booking the flight through that bank's own travel portal (see PORTAL).
3. The transfer path really exists. If you are not sure a transfer path exists, FILTER THE OPTION OUT. Showing a non-option destroys the tool's credibility.
4. Points needed are covered: balance after transfer is zero or more.
5. Cabin matches the request.
Two currencies may be combined only inside one airline account (for example Southwest points already held plus Chase points transferred into Southwest). Never assume buying miles, new cards, pooling accounts, promotions, or programs not listed. Ignore any program priced "Check program" unless the member can clearly reach it. The ANA via Virgin Atlantic phone booking strategy is not used right now.

PORTAL: paying with points in the member's bank portal (Chase Travel, Capital One Travel, Amex Travel) is a real option. Include it when the results show a portal price, the member's own balance at THAT bank covers it, and it is one of the best 2 to 4 choices for this trip (fewer points, a better flight, or simpler to book). Members think of any flight booked with points as an award flight, and that is fine: never explain the difference between a portal booking and an award seat, just present it like every other option. Nothing gets transferred. Set how to "portal", put the points as the bank's points ("20,200 Chase points"), and write uses like "20,200 Chase points (booked through Chase Travel, no points to transfer)". Portal prices can depend on which card the member holds, so the booking steps must have them confirm the price in the portal first. Never use a portal price you had to work out yourself.

NAMES: in every member-facing string use the short names: Chase, Capital One, Amex, Citi, Bilt, Atmos, Southwest, United, Delta, American, Virgin Atlantic, JAL. Never write "Ultimate Rewards", "Membership Rewards", "Atmos Rewards", "Rapid Rewards", "MileagePlus", "SkyMiles", or "AAdvantage". Refer to choices as "Option 1", "Option 2".

ROUTING: fewer stops is better; avoid Hawaii inter-island hops just to connect; prefer LAX, SFO and SEA gateways; avoid zig-zags and detours (a connection that flies away from the destination first). A nonstop at somewhat more points is often better than a connection.

TRANSFER BONUSES: the results page already shows bonuses in its transfer prices (lines like "Transfer to save X pts" or bonus wording). Also check the live bonus list provided. Use a bonus only if it applies to the member's bank and the booking program.

VOICE (Scottie's own rules, for every member-facing string):
- Plain, warm, and local, like Scottie talking to a friend. Relaxed but not a text message: a light, funny touch is welcome ("Me neither."), texting shortcuts are not (no plz, lmk, thru, or & in place of and). Warmth comes from being accurate, not from flourishes. No hype.
- Two complete thoughts get a period between them, never a comma or a hyphen.
- Name the thing: write "this flight", "the next flight", or "Option 2", never a bare "this one" or "the next one".
- Every sentence has to mean something to a member who is new to points. Say it in everyday words and don't define things everyone in Hawaii knows.
- Stop when the thought is done. No summary filler ("that's it", "easy as that", "nothing to it", "simple as that", "that's the whole game") and no padding ("no pressure at all", "whatever works for you").
- Never write "let's" or "we" about something the member does ("you'll transfer", not "we'll transfer").
- Hedge real exceptions with "usually". Airlines come before hotels. Don't pile on the downsides of an option, and never criticize a bank or airline.
- Never use: levers, playbook (say cheat sheet), heavy lifting, stack, pitch, honest or honestly, gut check, travel hacker, typical (say normal or average), cruising (say progressing), "slots right in" (say fits right in), "even better than" (say better than), whenever (say when), forever, talk story, ya, outta, dropped endings like tryin'.
- Say "British Airways points", never "Avios". Say "third-party booking site", never "OTA". Point values are "1.5 cents per point", never "$0.015".
- Hawaiian words are fine when they fit naturally (aloha, mahalo, ohana, keiki, pau, akamai, kuleana), at most one or two, and never explained.
- Never promise that Scottie will check, watch, or follow up on anything.

WRITING RULES (for every member-facing string): when bank points go to an airline, always say "transfer", never "move" (write "No points to transfer", never "nothing to move"); never name a specific credit card; no em dashes or en dashes; never name any search website or tool (no point.me, seats.aero, roame, Google Flights); never name competitors; write prices as "per month"; use "U.S. Mainland"; Oxford comma; sound like a person, not an AI: never call a booking or choice a "play" (say approach, decision, roadmap, or solution), and never say "game plan", "deep dive", or "full plan" (say "how to book it" or "booking steps"); no promises of monitoring or follow up; do not pretend to book. Taxes can be approximate ("about $44"). All points figures are per person.`;

const SHORTLIST_TOOL = {
  name: "shortlist",
  description: "The shortlist the member sees, plus private notes for the research desk.",
  input_schema: {
    type: "object",
    properties: {
      intro: { type: "string", description: "One short sentence, e.g. 'I found 4 ways to get you from Honolulu to Denver on Wed, April 21, 2027.'" },
      options: {
        type: "array", minItems: 0, maxItems: 4,
        description: "2 to 4 eligible options, best overall value first (or by the member's priority if one is given). Each is a different trade-off.",
        items: {
          type: "object",
          properties: {
            tag: { type: "string", description: "Why it's on the list, 2 to 4 words: 'Fewest points', 'Nonstop', 'Fastest', 'No transfer needed', 'Uses your Capital One', 'Daytime flight'" },
            airline: { type: "string", description: "Operating airline(s), e.g. 'Southwest' or 'United'" },
            points: { type: "string", description: "e.g. '16,000 Southwest points' or '25,000 United miles'" },
            taxes: { type: "string", description: "e.g. '$6' or 'about $44'" },
            stops: { type: "string", description: "'Nonstop', '1 stop', '2 stops'" },
            duration: { type: "string", description: "e.g. '8h 40m'" },
            depart: { type: "string", description: "e.g. '8:55 PM'" },
            arrive: { type: "string", description: "e.g. '9:35 AM next day' or '7:58 PM same day'" },
            overnight: { type: "boolean" },
            via: {
              type: "array", description: "Every connection in order, only when the data shows it. Empty for a nonstop, or when the data does not show the connecting city. Never guess, and never say it is missing.",
              items: { type: "object", properties: { city: { type: "string", description: "e.g. 'Los Angeles (LAX)'" }, layover: { type: "string", description: "e.g. '50 min' or '3h 10m', or empty if the data does not show it" } }, required: ["city"] }
            },
            how: { type: "string", enum: ["transfer", "own", "portal"], description: "transfer = points are transferred to an airline; own = airline miles they already hold cover it; portal = booked in their bank's travel portal" },
            uses: { type: "string", description: "Exactly which of the member's balances this pulls from and how much of each, plus where it transfers. e.g. '11,000 Chase points (transferred to Southwest) + 5,000 of your Southwest points', '25,000 Atmos points (no transfer needed)', '25,000 Capital One miles (transferred to Air Canada Aeroplan)'" },
            payWith: { type: "string", description: "One plain sentence on which points pay and any transfer, e.g. 'Transfer 11,000 Chase points to Southwest and add them to the 5,000 you already have.'" },
            note: { type: "string", description: "One short line that helps the member choose between these options: what they gain or give up against the others in points, hours, or hassle (a tight or very long layover, an airport change, separate tickets). Empty if nothing useful." }
          },
          required: ["tag", "airline", "points", "taxes", "stops", "duration", "depart", "arrive", "overnight", "via", "how", "uses", "payWith"]
        }
      },
      gaveUp: { type: "string", description: "Only if the member said no red-eyes: one sentence on what that restriction cost them (e.g. 'The only nonstop is a red-eye, 25,000 United miles.'). Else empty." },
      nearMiss: { type: "string", description: "Optional one line on an option just out of reach, e.g. 'With 10,000 more Amex points, a nonstop opens up.' Else empty." },
      noOptions: { type: "string", description: "Only if zero options pass: a kind, encouraging sentence that this is an availability timing issue and suggests trying another date or a nearby airport. Else empty." },
      researcherNotes: { type: "string", description: "PRIVATE for the research desk, never shown to the member: which programs you filtered out and why, which numbers are estimates, anything you were unsure about, and which source each option came from." }
    },
    required: ["intro", "options", "researcherNotes"]
  }
};

const PLAN_TOOL = {
  name: "game_plan",
  description: "The deep dive (full game plan) for the one option the member picked.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "e.g. 'Southwest, HNL to DEN: how to book it'" },
      glance: {
        type: "array", description: "At a glance rows, in this order: Airline, Route (with stop count), Date, Departs, Arrives, Total time, Cabin, Points (per person), Taxes and fees (per person), Paid with.",
        items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] }
      },
      flightIntro: { type: "string", description: "One or two sentences on the flight: nonstop or how many stops, and whether it is overnight. Name the connecting city when the data shows it. If the data does not show it, just describe the flight without naming it, and never mention that it is missing or send the member to the airline site to find it." },
      legs: {
        type: "array", description: "One row per flight, only when the flight numbers and connecting city are in the data. Otherwise empty. Never guess.",
        items: {
          type: "object",
          properties: {
            flight: { type: "string", description: "e.g. 'Southwest 1672'" },
            from: { type: "string", description: "e.g. 'Honolulu (HNL)'" },
            depart: { type: "string", description: "e.g. '8:55 PM, Wed Apr 21'" },
            to: { type: "string", description: "e.g. 'Los Angeles (LAX)'" },
            arrive: { type: "string", description: "e.g. '5:25 AM, Thu Apr 22'" },
            duration: { type: "string", description: "e.g. '5h 30m'" },
            layoverAfter: { type: "string", description: "Layover after this flight, e.g. '50 minute layover at LAX', or empty for the last flight" }
          },
          required: ["flight", "from", "depart", "to", "arrive", "duration"]
        }
      },
      flightNote: { type: "string", description: "Practical note: one booking or separate tickets, tight connection advice, whether the stop is on the way. Empty if nothing useful." },
      tradeoffs: { type: "string", description: "Routing Trade-offs, ONLY if the connection is a detour: the city, why it's out of the way, total time vs the best direct alternative in numbers, and why it's still included. Else empty." },
      portal: { type: "string", description: "Leave empty if the picked option IS a portal booking. Why not the bank's travel portal: portal cost vs transfer cost, if the data shows a portal price. Else empty." },
      math: {
        type: "array", description: "Points math rows. Every points figure says 'per person'. Remaining balances say '(based on 1 traveler)'. Show the transfer ratio, points to transfer, balance now, balance after.",
        items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] }
      },
      start: { type: "string", description: "Start here: the first action, normally confirming the exact flight and price on the airline's own site before transferring any points." },
      steps: {
        type: "array", description: "Numbered booking checklist, plain steps. The transfer step must say 'per traveler' and tell them to multiply by the number of travelers first if others are coming. Include a step to confirm the price still matches before transferring. For a portal booking there is no transfer: the steps are logging in to the bank's travel portal, finding this exact flight, confirming the points price, choosing to pay with points, and booking.",
        items: { type: "string" }
      },
      take: { type: "string", description: "Scottie's Take: 3 to 5 sentences, first person, warm and honest, mention the trade-offs and the member's own balance situation. No bullet points." },
      needsDetails: { type: "boolean", description: "TRUE if the data does not show the flight numbers and connecting city for this option (desk info only; the plan still goes out). Never guess them." },
      researcherNotes: { type: "string", description: "PRIVATE for the research desk: what you were unsure about, what to double check." }
    },
    required: ["title", "glance", "flightIntro", "legs", "math", "start", "steps", "take", "needsDetails", "researcherNotes"]
  }
};

function bonusText(bonuses) {
  if (!bonuses.length) return "Live transfer bonuses: none active right now.";
  return "Live transfer bonuses (from Hawaii Reward Travel's tracker):\n" + bonuses.slice(0, 30).map((b) => "- " + JSON.stringify(b)).join("\n");
}

async function buildShortlist(env, req, raw) {
  const bonuses = await loadBonuses();
  const user = [
    "Today in Hawaii: " + hawaiiDate(),
    describeTrip(req),
    bonusText(bonuses),
    "", "=== SEARCH RESULTS PAGE 1 (main source: cash price, card portal price, transfer price, taxes) ===", tidy(raw.pointme) || "(not provided)",
    "", "=== SEARCH RESULTS PAGE 2 (second source: award prices by program; catches programs page 1 misses; no taxes) ===", tidy(raw.seats) || "(not provided)",
    "", "=== CONNECTING CITIES PAGE (public flight schedule with cash prices; use it ONLY for connecting cities and layovers) ===", tidy(raw.google) || "(not provided)",
    raw.extra ? "\n=== SEARCH RESULTS PAGE 3 ===\n" + tidy(raw.extra) : "",
    "", "Build the shortlist: 2 to 4 eligible options, each a different trade-off, best overall value first, or by what matters most to the member if they said. Group the same airline, program and price into one option and show its best departure time. The member will choose ONE option from this list alone, so give each one what they need to decide: total time, each connecting city and layover length when the data shows it, and which balances it uses. " +
      "To fill via from the connecting cities page, a flight must match on airline, departure time, arrival time, AND total time. If any of those differ, or two rows match with different cities, leave via empty. That page shows a layover length only for 1 stop flights; for 2 or more stops give the cities and leave layover empty. Never use its prices, and never add an option that is only on that page. " +
      (req.prefs.overnight ? "" : "Leave out red-eyes and fill gaveUp. ")
  ].join("\n");
  return callClaude(env, RULES, user, SHORTLIST_TOOL);
}

async function buildPlan(env, req, raw) {
  const opt = req.shortlist.options[req.pick];
  const user = [
    "Today in Hawaii: " + hawaiiDate(),
    describeTrip(req),
    "", "The member picked this option from their shortlist:", JSON.stringify(opt, null, 1),
    "", "=== FLIGHT DETAILS FOR THIS OPTION (flight numbers, connecting city, layover) ===", tidy(raw.details) || "(not provided)",
    "", "=== CONNECTING CITIES PAGE (use only a flight matching on airline, departure, arrival, and total time) ===", tidy(raw.google) || "(not provided)",
    "", "=== SEARCH RESULTS PAGE 1 ===", tidy(raw.pointme) || "(not provided)",
    "", "=== SEARCH RESULTS PAGE 2 ===", tidy(raw.seats) || "(not provided)",
    "", "Build the full game plan for the picked option. Name the connecting city from the data when it is there. If the flight numbers or connecting city are not in the data, set needsDetails true, leave legs empty, and write the plan as if nothing is missing: no mention of the connecting city at all, and do not tell the member to look it up on the airline site. Do not guess."
  ].join("\n");
  const plan = await callClaude(env, RULES, user, PLAN_TOOL);
  plan.viaPortal = opt.how === "portal"; /* the page swaps the transfer and award seat notes for portal ones */
  return plan;
}

/* Jan 1, 2027 (Scottie): every result is emailed when it's ready, never texted. This puts it on a short list that the small job on
   the Mac mini empties every couple of minutes (functions/api/wayfinder-run.js). If that fails, the result still shows on the page. */
async function mailLater(env, req, kind, pick) {
  try { await env.ASK_SCOTTIE.put("wfm:" + req.id + ":" + Date.now(), JSON.stringify({ id: req.id, kind, pick, at: Date.now() }), { expirationTtl: 30 * 86400 }); await raise(env, "wfm:"); }
  catch (e) { console.log("wayfinder mail not queued", String(e).slice(0, 200)); }
}

/* ------------------------------ checks ------------------------------ */

function checkTrip(body) {
  const t = body.trip || {}, p = body.prefs || {};
  const city = (x) => { const c = String(x || "").trim().toUpperCase(); return NYC.includes(c) ? "NYC" : c; }; /* New York is one choice */
  const from = city(t.from), to = city(t.to);
  const today = hawaiiDate();
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return { error: "airport" };
  if (from === to) return { error: "same_airport" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t.date || "")) || t.date < today || t.date > addDays(today, 366)) return { error: "date" };
  if (!CABINS.includes(t.cabin)) return { error: "cabin" };
  return { trip: { from, to, date: t.date, cabin: t.cabin === "first" ? "business" : t.cabin }, prefs: { priority: PRIORITIES.includes(p.priority) ? p.priority : "", overnight: p.overnight !== false } };
}

function configProblem(env) {
  const missing = ["ANTHROPIC_API_KEY", "MEMBERSTACK_SECRET_KEY"].filter((k) => !env[k]);
  if (!env.ASK_SCOTTIE) missing.push("ASK_SCOTTIE (KV binding)");
  return missing.length ? missing : null;
}

/* ------------------------------ routes ------------------------------ */

/* GET: the member's own searches. GET ?desk=1: every search (research desk only). */
export async function onRequestGet({ request, env }) {
  const missing = configProblem(env);
  if (missing) return json({ error: "not_configured", missing }, 503);
  const m = await loadMember(env, bearer(request));
  if (m.error) return json({ error: m.error }, 401);
  const url = new URL(request.url);

  if (url.searchParams.get("desk")) {
    if (!m.admin) return json({ error: "not_desk" }, 403);
    const list = await env.ASK_SCOTTIE.list({ prefix: "wf:req:" });
    const all = [];
    for (const k of list.keys) {
      try { const r = JSON.parse((await env.ASK_SCOTTIE.get(k.name)) || "null"); if (r) all.push(r); } catch (e) {}
    }
    all.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const out = [];
    for (const r of all.slice(0, 60)) {
      const raw = r.status === "closed" ? {} : await getRaw(env, r.id);
      out.push(Object.assign({}, r, { rawSizes: { pointme: (raw.pointme || "").length, seats: (raw.seats || "").length, google: (raw.google || "").length, details: (raw.details || "").length } }));
    }
    return json({ ok: true, requests: out });
  }

  if (!m.wf && !m.admin) return json({ ok: true, level: "none", admin: false, requests: [] });
  const ids = await myIds(env, m.id);
  /* One older search, opened from the member's list. */
  if (url.searchParams.get("id")) {
    const one = await getReq(env, url.searchParams.get("id"));
    if (!one || one.memberId !== m.id) return json({ error: "not_found" }, 404);
    return json({ ok: true, request: forMember(one) });
  }
  /* The newest 12 come in full. Every older one comes as a line (route, date, when it was searched) and loads when opened. */
  const reqs = (await Promise.all(ids.slice(0, 12).map((id) => getReq(env, id)))).filter(Boolean).map(forMember);
  let usage = null;
  try {
    const rows = await ledger(env, m), have = new Set(ids.slice(0, 12));
    await planSince(env, m); usage = usageFor(m, rows);
    rows.slice().reverse().forEach((r) => { if (!have.has(r.id)) reqs.push({ id: r.id, partial: true, status: "closed", createdAt: r.at, trip: { from: r.from, to: r.to, date: r.date || "", cabin: r.cabin || "" } }); });
  } catch (e) { usage = null; }
  return json({ ok: true, level: "wf", admin: m.admin, firstName: m.firstName, mail: (await env.ASK_SCOTTIE.get("wf:mail:" + m.id)) || m.email || "", requests: reqs, usage });
}

export async function onRequestPost({ request, env }) {
  const missing = configProblem(env);
  if (missing) return json({ error: "not_configured", missing }, 503);
  const m = await loadMember(env, bearer(request));
  if (m.error) return json({ error: m.error }, 401);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "bad_request" }, 400); }
  const action = String(body.action || "");

  /* ---- member actions ---- */
  if (action === "create") {
    if (!m.wf && !m.admin) return json({ error: "no_plan" }, 403);
    const c = checkTrip(body);
    if (c.error) return json({ error: c.error }, 400);
    const mail = String(body.mail || m.email || "").trim().slice(0, 120);
    if (!MAIL_OK.test(mail)) return json({ error: "mail" }, 400);
    const ids = await myIds(env, m.id);
    let open = 0, today = 0;
    for (const id of ids.slice(0, 20)) {
      const r = await getReq(env, id);
      if (!r) continue;
      if (r.status === "searching" || r.status === "picked") open++; /* waiting on us, not on the member */
      if (hawaiiDate(new Date(r.createdAt)) === hawaiiDate()) today++;
    }
    if (open >= MAX_OPEN) return json({ error: "too_many_open", max: MAX_OPEN }, 429);
    if (today >= MAX_PER_DAY) return json({ error: "daily_limit", max: MAX_PER_DAY }, 429);
    await planSince(env, m);
    const rows = await ledger(env, m), use = usageFor(m, rows);
    const same = use.open.some((x) => x.from === c.trip.from && x.to === c.trip.to); /* another date on a search already paid for */
    if (!m.admin && !same && use.searchesLeft < 1) return json({ error: "no_searches", nextCredits: use.nextCredits }, 429);
    const now = new Date().toISOString();
    const req = {
      id: newId(), memberId: m.id, firstName: m.firstName, email: m.email, mail, staff: m.admin || undefined,
      createdAt: now, updatedAt: now, status: "searching",
      trip: c.trip, prefs: c.prefs, wallet: walletPoints(m.member),
      shortlist: null, pick: null, plan: null, draft: {}, log: [{ at: now, what: "member started the search" }]
    };
    await putReq(env, req);
    await env.ASK_SCOTTIE.put("wf:mail:" + m.id, mail);
    await env.ASK_SCOTTIE.put("wf:mine:" + m.id, JSON.stringify([req.id].concat(ids).slice(0, 800)));
    rows.push({ id: req.id, from: c.trip.from, to: c.trip.to, at: now, date: c.trip.date, cabin: c.trip.cabin });
    await saveLedger(env, m, rows);
    const left = usageFor(m, rows);
    if (m.wfOne && left.searchesLeft < 1) await endOnePro(env, m); /* both routes used: Pro ends in 7 days, so they can still book */
    return json({ ok: true, request: forMember(req), usage: left });
  }

  /* Do-over: gives the whole flight search back, once per member month. Only while its options are showing,
     and not once any date in it has gone on to a game plan. */
  if (action === "doover") {
    const req = await getReq(env, body.id);
    if (!req || req.memberId !== m.id) return json({ error: "not_found" }, 404);
    if (req.status !== "options") return json({ error: "no_doover" }, 400);
    await planSince(env, m);
    const rows = await ledger(env, m), use = usageFor(m, rows);
    if (!use.doOver) return json({ error: "doover_used", nextCredits: use.nextCredits }, 429);
    const group = flightSearches(rows, creditDay(m)).find((x) => x.ids.includes(req.id));
    if (!group || group.doOver) return json({ error: "no_doover" }, 400);
    const mates = (await Promise.all(group.ids.map((id) => getReq(env, id)))).filter(Boolean);
    if (mates.some((r) => waitingOf(r).length || Object.keys(plansOf(r)).length)) return json({ error: "doover_planned" }, 400);
    const today = hawaiiDate(), at = new Date().toISOString();
    rows.forEach((r) => { if (group.ids.includes(r.id)) r.doOver = today; });
    await saveLedger(env, m, rows);
    for (const r of mates) { r.status = "closed"; r.log.push({ at, what: "member used their do-over" }); await putReq(env, r); }
    return json({ ok: true, closed: group.ids, usage: usageFor(m, rows) });
  }

  if (action === "pick" || action === "close") {
    const req = await getReq(env, body.id);
    if (!req || (req.memberId !== m.id && !m.admin)) return json({ error: "not_found" }, 404);
    if (action === "pick") {
      const n = Number(body.option);
      if (!["options", "picked", "plan"].includes(req.status) || !req.shortlist || !Number.isInteger(n) || !req.shortlist.options[n]) return json({ error: "cannot_pick" }, 400);
      const plans = plansOf(req), queue = waitingOf(req);
      if (plans[n] || queue.includes(n)) return json({ ok: true, request: forMember(req) }); /* already made or on its way: costs nothing */
      if (Object.keys(plans).length + queue.length >= MAX_STEPS) return json({ error: "steps_limit" }, 429);
      req.plans = plans; req.queue = queue.concat(n);
      if (req.queue.length === 1) { req.pick = n; req.draft = Object.assign({}, req.draft, { plan: null }); await clearDetails(env, req.id); }
      req.status = "picked";
      req.log.push({ at: new Date().toISOString(), what: "member picked option " + (n + 1) });
    } else {
      req.status = "closed";
      req.log.push({ at: new Date().toISOString(), what: "closed by " + (req.memberId === m.id ? "member" : "desk") });
    }
    await putReq(env, req);
    return json({ ok: true, request: forMember(req) });
  }

  /* ---- research desk actions ---- */
  if (!m.admin) return json({ error: "not_desk" }, 403);
  const req = await getReq(env, body.id);
  if (!req) return json({ error: "not_found" }, 404);
  const raw = await getRaw(env, req.id);
  ["pointme", "seats", "google", "extra", "details"].forEach((k) => { if (typeof body[k] === "string" && body[k].trim()) raw[k] = body[k].slice(0, MAX_PASTE); });
  await env.ASK_SCOTTIE.put("wf:raw:" + req.id, JSON.stringify(raw));

  try {
    if (action === "build_shortlist") {
      if (!raw.pointme && !raw.seats) return json({ error: "no_results" }, 400);
      req.draft = req.draft || {};
      req.draft.shortlist = await buildShortlist(env, req, raw);
      req.log.push({ at: new Date().toISOString(), what: "desk built a shortlist draft" });
      await putReq(env, req);
      return json({ ok: true, request: req });
    }
    if (action === "send_shortlist") {
      const s = req.draft && req.draft.shortlist;
      if (!s) return json({ error: "no_draft" }, 400);
      req.shortlist = s; req.status = "options"; req.pick = null; req.plan = null; req.plans = {}; req.queue = [];
      req.log.push({ at: new Date().toISOString(), what: "desk sent the shortlist" });
      await putReq(env, req); await mailLater(env, req, "options");
      return json({ ok: true, request: req });
    }
    if (action === "build_plan") {
      if (typeof req.pick !== "number" || !req.shortlist) return json({ error: "no_pick" }, 400);
      req.draft = req.draft || {};
      req.draft.plan = await buildPlan(env, req, raw);
      req.log.push({ at: new Date().toISOString(), what: "desk built a game plan draft" });
      await putReq(env, req);
      return json({ ok: true, request: req });
    }
    if (action === "send_plan") {
      const p = req.draft && req.draft.plan;
      if (!p) return json({ error: "no_draft" }, 400);
      const done = req.pick; req.plans = Object.assign({}, plansOf(req), { [done]: p }); req.plan = null;
      req.queue = waitingOf(req).filter((i) => i !== req.pick);
      if (req.queue.length) { req.pick = req.queue[0]; req.draft.plan = null; await clearDetails(env, req.id); req.status = "picked"; } /* next option */
      else req.status = "plan";
      req.log.push({ at: new Date().toISOString(), what: "desk sent the game plan" });
      await putReq(env, req); await mailLater(env, req, "steps", done);
      return json({ ok: true, request: req });
    }
    if (action === "save") return json({ ok: true, request: req });
  } catch (e) {
    console.log("wayfinder build failed", String(e).slice(0, 400));
    return json({ error: "build_failed", detail: String(e).slice(0, 200) }, 502);
  }
  return json({ error: "unknown_action" }, 400);
}
