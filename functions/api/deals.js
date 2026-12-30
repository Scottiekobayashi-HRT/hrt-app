/* Global Award Deals (Scottie, Dec 28, 2026): Ohana Members see some, Pro Members see all of them.
   GET, with the member's Memberstack token when there is one. The Pro-only deals leave the server only after the
   login checks out as Pro (same rule as Tokyo Picks). Everyone else gets the open deals and a count of what's left.
   To update: replace DEALS. RULES for each deal: the price is checked the same day on the airline's own site, or by a
   live search if that site needs a login; "checked" is that day; "last" is the last travel date listed. A deal hides
   itself after "last", or 14 days after "checked". Never name a search tool, and never name a credit card.
   Who sees a deal (Scottie, Dec 29): nothing extra = everyone, right away. ohana: "2027-01-08" = early access: Pro sees
   it now, Ohana from that date (Hawaii time). pro: true = Pro only, Ohana never sees it. Claude proposes the split for
   each new batch; Scottie approves it.
   Weekly Drops (My Pro Tools) shows this same list as airplane windows, so there is only one list to keep up.
   seats = the open seats we saw, and on which date, on the "checked" day. Never write a number nobody saw.
   alt = what to try with another bank's points: [flight, where to look, where to transfer].
   Nothing secret is in this file. */
import { isPro } from "./tokyo-map.js";
const MS_API = "https://admin.memberstack.com";
export const DEALS = [
  { id: "sfo-ua-0615", pro: true, kind: "U.S. Mainland", dest: "SFO", img: "banner-palms.jpg", route: "Honolulu to San Francisco", air: "United", cabin: "Economy, nonstop",
    price: "15,000 Avianca LifeMiles + about $17", banks: ["amex", "capone"], need: "15,000 Amex or Capital One points",
    why: "Summer dates! United's own price for this same flight is 25,000.",
    dates: "June 2027: 1, 2, 3, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 17, 21, 23, 24, 27, 28, and 30. July 2027: 1, 7, 8, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 25, 27, and 28.", flight: "June 15, United 1646, leaves 3:50 PM, lands 11:59 PM. United 1346 is the overnight one, and it leaves at 9:10 PM. Both had 9 or more seats",
    steps: ["Look on lifemiles.com first. Log in (creating an account is free), find your date, and make sure the United seats are still there.", "Is the cash okay? It should be about $17 for each person.", "Transfer 15,000 Amex or Capital One points for each person to Avianca LifeMiles. You can't transfer them back, so don't skip step 1.", "Book right away on lifemiles.com."],
    know: "You book on lifemiles.com, not on united.com. Changing or canceling costs extra, so be sure about your dates.", alt: { chase: [["United", "united.com", "United"], ["United", "aircanada.com", "Air Canada Aeroplan"]], capone: [["United", "aircanada.com", "Air Canada Aeroplan"]], amex: [["United", "aircanada.com", "Air Canada Aeroplan"]] }, seats: "9 or more seats on June 15", checked: "2026-12-30", last: "2027-07-28" },
  { id: "lax-dl-0209", kind: "U.S. Mainland", dest: "LAX", img: "sunset.jpg", route: "Honolulu to Los Angeles", air: "Delta", cabin: "Economy, nonstop",
    price: "14,500 Delta miles + about $6", banks: ["amex"], need: "15,000 Amex points",
    why: "The same low price every Tuesday to Friday in February. If you have Atmos points, check those first. The same day was 12,500.",
    dates: "February 2027: every Tuesday, Wednesday, Thursday, and Friday", flight: "February 9, Delta 422, leaves 8:00 AM, lands 3:29 PM",
    steps: ["Look on delta.com first. Find your date and make sure the seats are still there.", "Is the cash okay? It should be about $6 for each person.", "Transfer 15,000 Amex points for each person to Delta. You can't transfer them back, so don't skip step 1.", "Book right away on delta.com."],
    know: "This is Delta's Main Basic fare. You can't pick your seats, and changes cost extra. If your family needs to sit together, get Main Classic for 20,000.", alt: { chase: [["Southwest", "southwest.com", "Southwest"], ["Hawaiian", "ba.com", "British Airways"], ["United", "united.com", "United"]], capone: [["Hawaiian", "ba.com", "British Airways"]], amex: [["Hawaiian", "ba.com", "British Airways"]] }, seats: "Seats for 2 people on February 9", checked: "2026-12-28", last: "2027-02-26" },
  { id: "ewr-ua-0304", kind: "U.S. Mainland", dest: "EWR", img: "nyc.jpg", route: "Honolulu to New York (Newark)", air: "United", cabin: "Economy, nonstop",
    price: "25,000 United miles + about $6", banks: ["chase"], need: "25,000 Chase points",
    why: "The Atmos nonstop that same day is 30,000.",
    dates: "March 2027: 1, 3, 4, 5, 6, 7, 8, 10, 15, 17, and 22", flight: "March 4, United 362, leaves 4:35 PM, lands 7:04 AM the next day",
    steps: ["Look on united.com first. Find your date and make sure the seats are still there.", "Is the cash okay? It should be about $6 for each person.", "Transfer 25,000 Chase points for each person to United. You can't transfer them back, so don't skip step 1.", "Book right away on united.com."],
    know: "It's an overnight flight, and Newark is in New Jersey, right across the river from New York City.", alt: { chase: [["Hawaiian", "ba.com", "British Airways"]], capone: [["Hawaiian", "ba.com", "British Airways"], ["Delta", "virginatlantic.com", "Virgin Atlantic"]], amex: [["Delta", "delta.com", "Delta"], ["Hawaiian", "ba.com", "British Airways"]] }, seats: "9 or more seats on March 4", checked: "2026-12-28", last: "2027-03-22" },
  { id: "nrt-nh-0329", pro: true, kind: "Japan, business class", dest: "NRT", img: "fuji.jpg", route: "Honolulu to Tokyo in business class", air: "ANA", cabin: "Business, nonstop",
    price: "55,000 Air Canada points + about $60", banks: ["chase", "amex", "capone"], need: "55,000 Chase, Amex, or Capital One points",
    why: "United's own price for this same flight was 110,000 miles.",
    dates: "March 29, 2027 only. 1 seat was open.", flight: "March 29, ANA 183, leaves 11:35 AM, lands 3:15 PM the next day at Narita",
    steps: ["Look on aircanada.com first. Log in (creating an account is free), choose to book with points, and make sure the ANA seat is still there.", "Is the cash okay? It should be about $60.", "Transfer 55,000 points to Air Canada Aeroplan. You can't transfer them back, so don't skip step 1.", "Book right away on aircanada.com."],
    know: "Only 1 seat was open, so this one is for a solo traveler. Business class seats like this can be gone in hours.", seats: "1 seat on March 29", checked: "2026-12-28", last: "2027-03-29" },
  { id: "kix-jl-0517", pro: true, kind: "Japan", dest: "KIX", img: "osaka.jpg", route: "Honolulu to Osaka", air: "Japan Airlines", cabin: "Economy, nonstop",
    price: "20,000 JAL miles + about $267", banks: ["capone"], need: "27,000 Capital One miles",
    why: "The Atmos nonstop that same day is 30,000. This one costs more cash, but it saves your Atmos points.",
    dates: "May 2027: 10, 11, 13, 16, 17, 20, 23, and 24", flight: "May 17, Japan Airlines 799, leaves 11:35 AM, lands 3:40 PM the next day",
    steps: ["Look on jal.com first. Find your date and make sure the seats are still there.", "Is the cash okay? It should be about $267 for each person.", "Transfer 27,000 Capital One miles for each person to JAL. You can't transfer them back, so don't skip step 1.", "Book right away on jal.com."],
    know: "Create your free JAL account now. New ones usually have to wait about a week before booking, and you can only book for yourself and your family. Every 1,000 Capital One miles become 750 JAL miles.", alt: { chase: [["Japan Airlines", "ba.com", "British Airways"], ["ANA, with 1 stop in Tokyo", "united.com", "United"]], capone: [["Japan Airlines", "ba.com", "British Airways"]], amex: [["Japan Airlines", "ba.com", "British Airways"]] }, seats: "9 or more seats on May 17", checked: "2026-12-28", last: "2027-05-24" }
];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex" } });

export function current(list, day) {
  const stale = (d) => new Date(Date.parse(d.checked + "T12:00:00Z") + 14 * 864e5).toISOString().slice(0, 10);
  return list.filter((d) => day <= d.last && day <= stale(d));
}
export function view(list, pro, day) {
  /* a date that is missing its zeros or misspelled keeps the deal held, never shown early */
  const early = (d) => !d.pro && d.ohana != null && !(/^\d{4}-\d\d-\d\d$/.test(d.ohana) && day >= d.ohana);
  const open = list.filter((d) => !d.pro && !early(d)), held = list.filter((d) => d.pro || early(d)).map((d) => (d.pro ? d : { ...d, early: true }));
  return pro ? { pro: true, deals: held.concat(open), more: 0 } : { pro: false, deals: open, more: held.length };
}
async function memberIsPro(request, env) {
  const token = ((request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i) || [])[1];
  if (!token || !env.MEMBERSTACK_SECRET_KEY) return false;
  const headers = { "x-api-key": env.MEMBERSTACK_SECRET_KEY, "content-type": "application/json" };
  const v = await fetch(MS_API + "/members/verify-token", { method: "POST", headers, body: JSON.stringify({ token: token.trim() }) });
  const who = v.status === 200 ? (await v.json()).data : null;
  if (!who || !who.id || (who.type && who.type !== "member")) return false;
  const r = await fetch(MS_API + "/members/" + encodeURIComponent(who.id), { headers });
  const m = r.status === 200 ? (await r.json()).data : null;
  return !!m && isPro(m);
}
export async function onRequestGet({ request, env }) {
  let pro = false;
  try { pro = await memberIsPro(request, env); } catch (e) { pro = false; } /* any doubt means not Pro */
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" });
  return json(view(current(DEALS, day), pro, day));
}
