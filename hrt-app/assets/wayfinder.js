/* ---------------------------------------------------------------------------
   Wayfinder (Wayfinder): the member's screen and the research desk.
   Spec: claude/Wayfinder-Spec-Dec17.md (HRT - PRO DASHBOARD project).

   Member screen: mounts into <div id="wf-app"> on /v2/#page=wayfinder.
     Members with the Wayfinder plan start a search (trip, wallet,
     3 tap questions), then watch it move: searching > options > picked > plan.
     Anyone else (design preview, test addresses) sees a working sample.
   Research desk: mounts into <div id="wf-desk"> on /v2/wayfinder-desk.html.
     Members with metaData.wfAdmin = true paste search results, build the
     shortlist and game plan with Claude, check them, and send them.
   Server: functions/api/wayfinder.js. Balances are saved with HRT_WALLET_STORE.
--------------------------------------------------------------------------- */
(function () {
  "use strict";
  var API = "/api/wayfinder";
  var POLL_MS = 60000;

  var CABINS = [["economy", "Economy"], ["premium", "Premium economy"], ["business", "Business or First"]];
  var PRIORITIES = [["points", "Fewest points"], ["fastest", "Fastest"], ["stops", "Fewest stops"], ["simple", "Simplest booking"]];
  /* Short names everywhere a member looks (Scottie, Dec 18 and 21): Chase, not Chase Ultimate Rewards. */
  var PROGRAMS = [["chase", "Chase"], ["capone", "Capital One"], ["amex", "Amex"], ["atmos", "Atmos"], ["delta", "Delta"], ["united", "United"],
    ["american", "American"], ["virgin", "Virgin Atlantic"], ["jal", "JAL"]];
  var SHORT = [[/ultimate rewards|\bchase\b/i, "Chase"], [/capital one/i, "Capital One"], [/membership rewards|american express|\bamex\b/i, "Amex"], [/\batmos\b/i, "Atmos"],
    [/southwest|rapid rewards/i, "Southwest"], [/mileageplus/i, "United"], [/skymiles/i, "Delta"], [/aadvantage/i, "American"], [/virgin atlantic/i, "Virgin Atlantic"],
    [/jal mileage|japan airlines/i, "JAL"], [/\bbilt\b/i, "Bilt"], [/\bciti\b/i, "Citi"], [/aeroplan/i, "Aeroplan"], [/jetblue|trueblue/i, "JetBlue"]];
  function shortProg(n) { var hit = SHORT.filter(function (x) { return x[0].test(n); })[0]; return hit ? hit[1] : n; }
  function cities() { return window.HRT_CITIES || { code: function (t) { var m = String(t || "").match(/([A-Za-z]{3})\)?\s*$/); return m ? m[1].toUpperCase() : ""; }, name: function (c) { return c; } }; } /* assets/citypick.js */

  var MULT = "This transfer amount covers one traveler. If you are traveling with others, multiply the points needed by the total number of travelers in your party before transferring.";
  var SAFETY = "Go to the website where you'll book, and make sure it shows your exact flight with an open seat for every traveler. Once you transfer points to an airline, you can't transfer them back.";
  var PARTY = "This tool finds flights with at least one open award seat. Airlines release limited award seats on any one flight, especially in business and first, so finding several seats together is sometimes a challenge. If others are coming, check how many seats are open on the airline's site before you transfer any points, and be ready to split up across flights.";

  /* ------------------------------ helpers ------------------------------ */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(n) { return Number(n).toLocaleString("en-US"); }
  function hiToday() { return new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" }); }
  function addDays(day, n) { var d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function fmtDay(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day || "")) return day || "";
    return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }
  function fmtStamp(iso) {
    try { return new Date(iso).toLocaleDateString("en-US", { timeZone: "Pacific/Honolulu", month: "short", day: "numeric", year: "numeric" }); } catch (e) { return ""; }
  }
  function cabinName(c) { for (var i = 0; i < CABINS.length; i++) if (CABINS[i][0] === c) return CABINS[i][1]; return c; }
  function airportCode(s) { return cities().code(s); }
  function airportName(code) { return cities().name(code); }
  function md(day) { return /^\d{4}-\d{2}-\d{2}$/.test(day || "") ? new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" }) : ""; }
  function fmtWhen(iso) { try { return new Date(iso).toLocaleString("en-US", { timeZone: "Pacific/Honolulu", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).replace(/,(?= \d+:)/, " at"); } catch (e) { return ""; } }
  function ms() { return window.$memberstackDom; }
  function token() { try { var m = ms(); return (m && m.getMemberCookie && m.getMemberCookie()) || ""; } catch (e) { return ""; } }
  function call(method, body, query) {
    return fetch(API + (query || ""), {
      method: method, cache: "no-store",
      headers: { "content-type": "application/json", authorization: "Bearer " + token() },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.json().catch(function () { return { error: "bad_answer" }; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function loadScript(src) {
    return new Promise(function (ok) {
      if (document.querySelector('script[src="' + src + '"]')) return ok();
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s);
    });
  }
  function waitForMs(tries) {
    return new Promise(function (ok) {
      (function check(n) { if (ms() || n <= 0) return ok(ms()); setTimeout(function () { check(n - 1); }, 250); })(tries);
    });
  }
  function pointsUrl(t) {
    var cls = t.cabin === "business" ? "business" : t.cabin === "first" ? "first" : "economy";
    return "https://www.point.me/flight/search?departureIata=" + t.from + "&arrivalIata=" + t.to + "&departureDate=" + t.date + "&classOfService=" + cls + "&legType=oneWay&passengers=1";
  }
  function ny(c) { return c === "NYC" ? "JFK,EWR,LGA" : c; }
  /* Only for connecting cities and layovers, which this page lists without opening any flight. */
  function googleUrl(t) {
    var c = { premium: "premium economy ", business: "business class ", first: "first class " }[t.cabin] || "";
    return "https://www.google.com/travel/flights?hl=en&curr=USD&q=" + encodeURIComponent("one way " + c + "flights from " + ny(t.from) + " to " + ny(t.to) + " on " + t.date);
  }
  function seatsUrl(t) {
    return "https://seats.aero/search?min_seats=1&applicable_cabin=any&max_fees=40000&disable_live_filtering=false&date=" + t.date + "&origins=" + ny(t.from) + "&destinations=" + ny(t.to) + "&show_individual=true";
  }
  var ERRORS = {
    airport: "Pick a city from the list, or type a 3-letter airport code.",
    same_airport: "The two airports are the same. Please pick a different destination.",
    date: "Please pick a date between today and one year from now.",
    too_many_open: "You already have 3 searches in progress. Once one of them has its options, you can start another.",
    mail: "Please type the email where you want your results.",
    daily_limit: "You've reached today's search limit. Please try again tomorrow.",
    no_plan: "Wayfinder isn't on your account yet.",
    steps_limit: "You already chose an option for this search. To book a different one, search again.",
    no_doover: "This search can't be given back anymore.",
    doover_planned: "You already picked a flight from this search, so it can't be given back.",
    signed_out: "Please log in again, then try once more."
  };
  function errText(j) {
    if (j && j.error === "no_searches" && S.usage && S.usage.oneTime) return "You've used both of your routes. To keep going, choose a Wayfinder plan.";
    if (j && j.error === "no_searches") return "You've used all your routes for now. " + (j.nextCredits ? "Your next 6 will be added " + md(j.nextCredits) + "." : "");
    if (j && j.error === "doover_used") return "You've already used this month's do-over. " + (j.nextCredits ? "You get another one " + fmtDay(j.nextCredits) + "." : "");
    return ERRORS[j && j.error] || "Something went wrong on our end. Please try again in a minute, or message Scottie."; }

  /* ------------------------------ fair warning (Dec 21, Scottie) ------------------------------
     Before a search is used, compare the member's points with what a trip like this usually starts at, one way.
     These are rough LOW starting points, on purpose: the warning should only show when a good result is unlikely.
     Adjust the numbers here. Order: economy, premium, business, first. No match = no warning. */
  var ZONE = {};
  [["hi", "HNL OGG KOA LIH ITO"], ["us", "NYC LAX LGB SNA BUR ONT SAN SFO OAK SJC SMF FAT SEA PDX BOI GEG ANC LAS RNO PHX TUS SLC DEN DFW DAL AUS SAT IAH HOU MSP ORD MDW DTW ATL BNA CLT RDU MCO TPA MIA FLL JFK EWR LGA BOS IAD DCA BWI PHL STL MCI MSY YVR YYC YYZ"],
   ["asia", "HND NRT TYO KIX ITM NGO FUK CTS OKA ICN GMP TPE HKG PVG PEK SIN BKK MNL SGN HAN DPS KUL"], ["pac", "SYD MEL BNE AKL PPT NAN"], ["eu", "LHR LGW LON CDG ORY PAR FRA MUC AMS FCO MXP MAD BCN LIS DUB ZRH GVA VIE CPH ARN ATH IST"]]
    .forEach(function (z) { z[1].split(" ").forEach(function (c) { ZONE[c] = z[0]; }); });
  var STARTS = { "hi-us": [10000, 20000, 25000, 30000], "asia-hi": [20000, 30000, 45000, 70000], "hi-pac": [25000, 35000, 50000, 80000], "eu-hi": [30000, 45000, 60000, 85000],
    "us-us": [6000, 12000, 15000, 25000], "asia-us": [25000, 35000, 50000, 75000], "pac-us": [30000, 40000, 60000, 90000], "eu-us": [20000, 30000, 45000, 70000] };
  function startsAt(from, to, cabin) {
    var a = ZONE[from], b = ZONE[to]; if (!a || !b) return 0;
    var row = STARTS[[a, b].sort().join("-")], i = ["economy", "premium", "business", "first"].indexOf(cabin);
    return row && i >= 0 ? row[i] : 0;
  }
  /* Generous on purpose: every bank's points together, plus the member's biggest airline balance. */
  function usablePoints(rows) {
    var bank = 0, air = 0;
    rows.forEach(function (r) { var b = r.balance || 0; if (/^(chase|capone|amex|bilt|citi)$/.test(r.key)) bank += b; else air = Math.max(air, b); });
    return bank + air;
  }
  function lowPoints(trip, rows) {
    var need = startsAt(trip.from, trip.to, trip.cabin), have = usablePoints(rows);
    if (!need || have >= need) return null;
    var eco = startsAt(trip.from, trip.to, "economy");
    return { need: need, have: have, economy: trip.cabin !== "economy" && eco <= have };
  }

  /* ------------------------------ sample data (Dec 17 test) ------------------------------ */
  var SAMPLE_EDIT = false;
  var SAMPLE_WALLET = [{ key: "chase", program: "Chase", balance: 76000, asOf: "2026-12-17" },
    { key: "capone", program: "Capital One", balance: 40000, asOf: "2026-12-17" },
    { key: "atmos", program: "Atmos", balance: 108000, asOf: "2026-12-17" },
    { key: "o-sample", program: "Southwest", balance: 5000, asOf: "2026-12-17", other: true }];
  var SAMPLE_SHORTLIST = {
    intro: "I found 4 ways to get you from Honolulu to Denver on Wed, Apr 21, 2027.",
    options: [
      { tag: "Fewest points", airline: "Southwest", points: "16,000 Southwest points", taxes: "$6", stops: "1 stop", duration: "8h 40m", depart: "8:55 PM", arrive: "9:35 AM next day", overnight: true, via: [{ city: "Los Angeles (LAX)", layover: "50 min" }], uses: "11,000 Chase points (transferred to Southwest) + 5,000 of your Southwest points", payWith: "Transfer 11,000 Chase points to Southwest and add them to the 5,000 you already have." },
      { tag: "Nonstop", airline: "United", points: "25,000 United miles", taxes: "$6", stops: "Nonstop", duration: "6h 47m", depart: "7:40 PM", arrive: "6:27 AM next day", overnight: true, uses: "25,000 Chase points (transferred to United)", payWith: "Transfer 25,000 Chase points to United.", note: "Only 9,000 more points than Option 1, and the fastest way there." },
      { tag: "No transfer needed", airline: "American", points: "25,000 Atmos points", taxes: "about $6", stops: "1 stop", duration: "8h 58m", depart: "7:00 AM", arrive: "7:58 PM same day", overnight: false, via: [{ city: "Phoenix (PHX)", layover: "53 min" }], uses: "25,000 Atmos points (no transfer needed)", payWith: "Booked straight from your Atmos balance, so you don't have to transfer any points." },
      { tag: "Save your Chase points", airline: "United", points: "25,000 Aeroplan points", taxes: "about $44", stops: "Nonstop", duration: "6h 47m", depart: "7:40 PM", arrive: "6:27 AM next day", overnight: true, uses: "25,000 Capital One miles (transferred to Air Canada Aeroplan)", payWith: "Transfer 25,000 Capital One miles to Air Canada Aeroplan.", note: "Same nonstop as Option 2. More in fees, but it leaves your Chase points alone." }
    ]
  };
  var SAMPLE_PLAN = {
    title: "Southwest, HNL to DEN: how to book it",
    glance: [["Airline", "Southwest"], ["Route", "Honolulu (HNL) to Denver (DEN), 1 stop"], ["Date", "Wed, April 21, 2027"], ["Departs", "8:55 PM"],
      ["Arrives", "9:35 AM Thu, April 22"], ["Total time", "8h 40m"], ["Cabin", "Economy"], ["Points", "16,000 Southwest points per person"],
      ["Taxes and fees", "$6 per person"], ["Paid with", "Your 5,000 Southwest points plus 11,000 Chase points"]].map(function (r) { return { label: r[0], value: r[1] }; }),
    flightIntro: "This is an overnight flight with one quick stop in Los Angeles.",
    legs: [
      { flight: "Southwest 1672", from: "Honolulu (HNL)", depart: "8:55 PM, Wed Apr 21", to: "Los Angeles (LAX)", arrive: "5:25 AM, Thu Apr 22", duration: "5h 30m", layoverAfter: "50 minute layover at LAX" },
      { flight: "Southwest 2413", from: "Los Angeles (LAX)", depart: "6:15 AM", to: "Denver (DEN)", arrive: "9:35 AM", duration: "2h 20m" }
    ],
    flightNote: "Both flights are on one Southwest booking, so if your first flight runs late, Southwest rebooks you. Fifty minutes is tight, so sit near the front on the first flight. LAX is right on the way to Denver.",
    portal: "The same flight costs about 20,200 Chase points through the Chase Travel portal. Transferring points to Southwest costs 16,000, so you save about 4,200 points.",
    math: [["Flight cost", "16,000 Southwest points per person"], ["Already in your Southwest account", "5,000"], ["Still needed", "11,000 per person"],
      ["Chase to Southwest rate", "1 to 1"], ["Chase points to transfer", "11,000 per person"], ["Chase now", "76,000"],
      ["Chase after the transfer", "65,000 (based on 1 traveler)"], ["Southwest after booking", "0 (based on 1 traveler)"]].map(function (r) { return { label: r[0], value: r[1] }; }),
    start: "Before you transfer any points, check that the flight is still there on Southwest.com.",
    steps: ["Log in to Southwest.com with your Southwest account (it has to be in your name).",
      "Search HNL to DEN, one way, April 21, 2027, and turn on Points pricing.",
      "Find the 8:55 PM departure and make sure it still shows 16,000 points. Southwest points prices move, so if it changed, recheck the math before you transfer.",
      "In a new tab, log in to Chase, go to Transfer to Travel Partners, and choose Southwest.",
      "Transfer 11,000 Chase points per traveler. If you're traveling with others, multiply by the number of travelers before you transfer. Transfers to Southwest usually arrive within minutes.",
      "Go back to Southwest.com and refresh until your balance shows 16,000.",
      "Book the flight and pay the $6 in fees with your card.",
      "Save the confirmation number and check that your name matches your ID."],
    take: "This is a solid, simple approach. Your Southwest points were too few to book anything on their own, so this puts them to work, and one Chase transfer covers the rest. You fly overnight and land with the whole day ahead of you in Denver. Southwest's points prices move with cash fares, so if it drops before you book, you keep the difference. Heads up: Southwest now charges for checked bags unless you have a Southwest card or status, so check that when you book.",
    needsDetails: false
  };

  /* Preview only: a search with results nobody would want, so the do-over offer can be seen. */
  function sampleLousy(t) {
    return { intro: "Sample result: here's what your points can book from " + airportName(t.from) + " to " + airportName(t.to) + " on " + fmtDay(t.date) + ".", options: [
      { tag: "Fewest points", airline: "Sample airline", points: "48,000 points", taxes: "$86", stops: "2 stops", duration: "29h 25m", depart: "10:40 PM", arrive: "11:05 PM, two days later", overnight: true, via: [{ city: "Los Angeles (LAX)" }, { city: "Seoul (ICN)" }], uses: "48,000 Chase points (transferred to the airline)", payWith: "", note: "Saves 2,000 points, but takes about 10 hours longer." },
      { tag: "Shorter trip", airline: "Sample airline", points: "50,000 points", taxes: "$112", stops: "1 stop", duration: "19h 10m", depart: "6:05 AM", arrive: "8:15 PM next day", overnight: false, via: [{ city: "Los Angeles (LAX)", layover: "2h" }], uses: "50,000 Chase points (transferred to the airline)", payWith: "" }] };
  }

  /* ------------------------------ renderers (shared by member screen and desk) ------------------------------ */
  /* Everything someone needs to choose between options without opening the booking steps. */
  function optFacts(o) {
    var rows = [["Total time", esc(o.duration) + ", " + esc(String(o.stops || "").toLowerCase())]];
    if ((o.via || []).length) rows.push([o.via.length > 1 ? "Connections" : "Connection", o.via.map(function (v) { return esc(v.city) + (v.layover ? ", " + esc(v.layover) + " layover" : ""); }).join(o.via.some(function (v) { return v.layover; }) ? "<br>" : ", then ")]);
    rows.push(["Flight", "Leaves " + esc(o.depart) + ", lands " + esc(o.arrive) + (o.overnight ? ' <span class="wf-tag">Overnight</span>' : "")]);
    rows.push(["Uses", esc(o.uses || o.payWith)]);
    return '<dl class="wf-opt-f">' + rows.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("") + "</dl>";
  }
  function optionLine(o, i, chosen, r) {
    var side = "", below = "", mine = false, off = false;
    if (r) { /* the member's own result: they choose under the list, and the steps open in the chosen box */
      var has = !!(r.plans || {})[i], on = has && S.steps[r.id + ":" + i];
      if ((r.waiting || []).indexOf(i) > -1) { mine = true; side = '<span class="wf-opt-wait">Getting your booking steps. I&#39;ll email them to you.</span>'; }
      else if (has) { mine = true; side = '<button type="button" class="wf-soft" data-act="steps" data-id="' + esc(r.id) + '" data-v="' + i + '" aria-expanded="' + !!on + '">' + (on ? "Hide the steps" : "See how to book it") + "</button>"; }
      else if (picked(r)) off = true;
      else if (S.sure[r.id] === i) mine = true;
      if (on) below = '<div class="wf-opt-steps">' + pdfBtn(r.id, i) + planHTML(r.plans[i], fmtStamp(r.updatedAt), r.trip) + pdfBtn(r.id, i) + "</div>";
    }
    return '<div class="wf-opt' + (chosen || mine ? " wf-opt-on" : off ? " wf-opt-off" : "") + '"><div class="wf-opt-row"><div class="wf-opt-l"><div class="wf-opt-h"><span class="wf-opt-n">Option ' + (i + 1) + '</span><b>' + esc(o.tag) + ': ' + esc(o.airline) + ', ' + esc(o.points) + ' + ' + esc(o.taxes) + "</b></div>" +
      optFacts(o) + (o.note ? '<div class="wf-opt-note">' + esc(o.note) + "</div>" : "") + "</div>" + side + "</div>" + below + "</div>";
  }
  function picked(r) { return !!((r.waiting || []).length || Object.keys(r.plans || {}).length); }
  /* Under the last option: choose one. A second tap confirms, because the choice can't be changed. */
  function chooseHTML(r) {
    var o = (r.shortlist || {}).options || [], sure = S.sure[r.id];
    if (!o.length || r.status !== "options" || picked(r)) return "";
    var b = function (act, v, label, cls) { return '<button type="button" class="' + cls + '" data-act="' + act + '" data-id="' + esc(r.id) + '" data-v="' + v + '">' + label + "</button>"; };
    if (sure != null) return '<div class="wf-choose"><h4>Go with Option ' + (sure + 1) + "?</h4><p>You get booking steps for one option per search, so this choice is final.</p>" +
      '<div class="wf-chips">' + b("steps", sure, "Yes, show me how to book it", "wf-soft") + b("sure", "", "Go back", "wf-chip") + "</div></div>";
    if (o.length === 1) return '<div class="wf-choose"><h4>Want to book this option?</h4><div class="wf-chips">' + b("steps", 0, "Show me how to book it", "wf-soft") + "</div></div>";
    return '<div class="wf-choose"><h4>Which option do you want to book?</h4><p>Choose an option, and I\'ll show you how to book it, step by step.</p><div class="wf-chips">' +
      o.map(function (x, i) { return b("sure", i, "Option " + (i + 1), "wf-soft"); }).join("") + "</div></div>";
  }
  function shortlistHTML(s, stamp, chosen, r) {
    var h = '<p class="wf-lead">' + esc(s.intro) + "</p>", n = (s.options || []).length;
    if (s.noOptions && !n) return h + '<p>' + esc(s.noOptions) + "</p>";
    (s.options || []).forEach(function (o, i) { h += optionLine(o, i, chosen === i, r); });
    if (s.gaveUp) h += '<p class="wf-small"><b>Skipping red-eyes:</b> ' + esc(s.gaveUp) + "</p>";
    if (s.nearMiss) h += '<p class="wf-small"><b>Almost:</b> ' + esc(s.nearMiss) + "</p>";
    if (stamp) h += '<p class="wf-fine">Searched ' + esc(stamp) + ". Seats change fast, so check again before you transfer any points.</p>";
    return h;
  }
  function rowsTable(rows) {
    return '<table class="wf-tbl"><tbody>' + (rows || []).map(function (r) { return "<tr><th>" + esc(r.label) + "</th><td>" + esc(r.value) + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  /* The closing notes, shared by the page and the PDF. A portal booking has no transfer and needs no award seat. */
  function planNotes(p, stamp) {
    if (p.viaPortal) return { math: "These points cover one traveler. If you are traveling with others, multiply the points needed by the total number of travelers in your party.",
      safety: "Check the names, dates, flights, and the portal's change and cancellation rules before you pay.",
      avail: "The points price can change until you book, so look at it one more time before you pay." };
    return { math: MULT, safety: SAFETY, avail: "At least one award seat was open when we searched" + (stamp ? " on " + stamp : "") + ", but seats change fast." };
  }
  function pdfBtn(id, i) { return '<div class="wf-chips"><button type="button" class="wf-soft" data-act="pdf" data-id="' + esc(id) + '" data-v="' + i + '">Download PDF</button></div>'; }
  /* A real PDF file, black on white with no filled boxes, so it's easy on ink. The library loads only when it's needed. */
  function pdf(id, n, btn) {
    var r = S.requests.filter(function (x) { return x.id === id; })[0], p = r && (r.plans || {})[n]; if (!p) return;
    btn.disabled = true; btn.textContent = "Making your PDF...";
    var back = function () { btn.disabled = false; btn.textContent = "Download PDF"; };
    loadScript("/assets/vendor/jspdf-4.2.1.min.js").then(function () {
      if (!window.jspdf) throw new Error("no pdf library");
      makePDF(p, fmtStamp(r.updatedAt), r.trip).save(("Wayfinder " + r.trip.from + " to " + r.trip.to + " " + (r.trip.date || "") + ".pdf").replace(/\s+/g, "-")); back();
    }).catch(function () { if (!window.jspdf) { var bad = document.querySelector('script[src*="vendor/jspdf"]'); if (bad) bad.remove(); } back(); alertInline(id, "The PDF couldn't be made just now. Please try again."); });
  }
  function makePDF(p, stamp, trip) {
    var d = new window.jspdf.jsPDF({ unit: "pt", format: "letter" }), L = 54, W = 504, B = 736, y = 54, nt = planNotes(p, stamp);
    var t = function (x) { return String(x == null ? "" : x).replace(/[\u2018\u2019\u02bb]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u0101/g, "a").replace(/\u014d/g, "o").replace(/[^\x20-\xff]/g, ""); };
    var font = function (bold, size, gray) { d.setFont("helvetica", bold ? "bold" : "normal"); d.setFontSize(size); d.setTextColor(gray ? 80 : 0); };
    var room = function (h) { if (y + h > B) { d.addPage(); y = 54; } };
    var text = function (x, o) { /* o: bold, size, gray, in (indent), gap */
      o = o || {}; var sz = o.size || 11, lh = sz * 1.38, ind = o.in || 0;
      font(o.bold, sz, o.gray); var lines = d.splitTextToSize(t(x), W - ind - (o.pad || 0));
      lines.forEach(function (ln) { room(lh); font(o.bold, sz, o.gray); d.text(ln, L + ind, y); y += lh; });
      y += o.gap == null ? 5 : o.gap;
    };
    var head = function (x) { y += 9; room(58); text(x, { bold: true, size: 13, gap: 3 }); };
    var rows = function (list) {
      (list || []).forEach(function (r) {
        font(true, 11); var v = d.splitTextToSize(t(r.value), W - 190); font(false, 11); var k = d.splitTextToSize(t(r.label), 178), n = Math.max(v.length, k.length) * 15;
        room(n + 6); font(false, 11, true); d.text(k, L, y); font(true, 11); d.text(v, L + 190, y); y += n - 6;
        d.setDrawColor(205); d.setLineWidth(0.5); d.line(L, y, L + W, y); y += 14;
      });
    };
    text("Hawaii Reward Travel | Scottie's Wayfinder" + (stamp ? " | Searched " + stamp : ""), { size: 9.5, gray: true, gap: 16 });
    text(p.title, { bold: true, size: 18, gap: 8 });
    rows(p.glance);
    head("The flight"); text(p.flightIntro);
    (p.legs || []).forEach(function (l) {
      room(62); text(l.flight + " (" + l.duration + " in the air)", { bold: true, in: 12, gap: 0 }); text("Leaves " + l.from + ", " + l.depart, { in: 12, gap: 0 }); text("Lands " + l.to + ", " + l.arrive, { in: 12, gap: 5 });
      if (l.layoverAfter) text(l.layoverAfter, { in: 12, gray: true });
    });
    if (p.flightNote) text(p.flightNote);
    if (p.tradeoffs) { head("Routing trade-offs"); text(p.tradeoffs); }
    if (p.portal && !p.viaPortal) { head("Why not the bank's travel portal?"); text(p.portal); }
    head("Your points math"); rows(p.math); text(nt.math, { size: 10, gray: true });
    head("Start here"); text(p.start);
    head("Booking checklist");
    (p.steps || []).forEach(function (x, i) {
      font(false, 11); var n = d.splitTextToSize(t(x), W - 44).length * 15.2; room(n);
      d.setDrawColor(90); d.setLineWidth(0.8); d.rect(L, y - 9, 10, 10); font(false, 11); d.text((i + 1) + ".", L + 18, y); text(x, { in: 38, gap: 6 });
    });
    head(p.viaPortal ? "Before you pay" : "Before you transfer any points"); text(nt.safety); text(nt.avail);
    /* Scottie's Take: a thin outline, no fill */
    font(false, 11); var tk = d.splitTextToSize(t(p.take), W - 28), h = tk.length * 15.2 + 44; y += 8; room(h);
    d.setDrawColor(120); d.setLineWidth(0.8); d.roundedRect(L, y - 8, W, h, 6, 6); y += 14; font(true, 12); d.text("Scottie's Take", L + 14, y); y += 19; font(false, 11); tk.forEach(function (ln) { d.text(ln, L + 14, y); y += 15.2; });
    var ct = cityTips(trip);
    if (ct) { y += 12; head("Random Redemption Tips for " + ct.city); ct.tips.forEach(function (x) { text("- " + x[0] + " " + x[1], { size: 10, gap: 4 }); }); }
    for (var i = 1, n = d.getNumberOfPages(); i <= n; i++) { d.setPage(i); font(false, 9, true); d.text("Page " + i + " of " + n, L + W, 762, { align: "right" }); d.text("Prepared with AI. Prices and seats can change.", L, 762); }
    return d;
  }
  /* Dec 27 (Scottie): "Random Redemption Tips" for a city, under the booking steps on the results page. Closed until tapped; the PDF
     prints them in full. No prices here: fares change, and every number in the route guide is still a placeholder. One entry per city. */
  var CITY_TIPS = [{ city: "Tokyo", codes: ["HND", "NRT", "TYO"], tips: [
    ["Look at the cash too, not only the points.", "The same JAL seat usually costs a lot less cash with Atmos points than with British Airways points."],
    ["Atmos:", "one particular Atmos card comes with a Global Companion Award, which takes 25,000 points off a second ticket on the same booking."],
    ["Delta:", "look on airfrance.com first. The same nonstop can cost a lot fewer points there than on delta.com. Make sure it says Delta, because airfrance.com also sells JAL flights, and those add a lot more cash."],
    ["Capital One to JAL:", "1,000 Capital One miles become 750 JAL miles. Open your JAL account early, because new ones have to wait about a week before booking."],
    ["Citi points:", "they can also transfer to Air France (Flying Blue) for Delta, and to Virgin Atlantic for the ANA wild card."],
    ["Lie-flat business seats:", "JAL, ANA, Hawaiian, and Delta all have them. 3 or more on one flight is rare, so families often split up."],
    ["Hardest dates:", "spring break, cherry blossom season, Golden Week, and New Year. Seats open about a year ahead, so look early."],
    ["Wild card, ANA with Virgin Atlantic points:", "you book it by phone. It doesn't always work, but when it does, it's business class for a great price. Seats are rare. You won't see them on Virgin Atlantic's website, so look on united.com, then call."],
    ["Before you call Virgin Atlantic (800-862-8621):", "create a free account with them, and have your flight number and date ready. Have the agent find your seat first, and ask if they can hold it. Then transfer your points. Points from Chase usually show up right away. ANA adds a fuel charge. United doesn't add it, but usually wants more points."]
  ] }];
  function cityTips(trip) {
    return trip ? CITY_TIPS.filter(function (c) { return c.codes.indexOf(trip.to) > -1 || c.codes.indexOf(trip.from) > -1; })[0] || null : null;
  }
  function tipsHTML(trip) {
    var c = cityTips(trip); if (!c) return "";
    return '<details class="wf-more wf-tips"><summary>Random Redemption Tips for ' + esc(c.city) + "</summary><ul>" +
      c.tips.map(function (t) { return "<li><b>" + esc(t[0]) + "</b> " + esc(t[1]) + "</li>"; }).join("") + "</ul></details>";
  }
  function planHTML(p, stamp, trip) {
    var h = '<h3 class="wf-h3">' + esc(p.title) + "</h3>" + rowsTable(p.glance);
    h += '<h4 class="wf-h4">The flight</h4><p>' + esc(p.flightIntro) + "</p>";
    if ((p.legs || []).length) {
      h += '<div class="wf-legs">' + p.legs.map(function (l) {
        return '<div class="wf-leg"><b>' + esc(l.flight) + '</b><span>' + esc(l.from) + ", " + esc(l.depart) + "</span><span>to " + esc(l.to) + ", " + esc(l.arrive) + '</span><span class="wf-small">' + esc(l.duration) + " in the air</span></div>" +
          (l.layoverAfter ? '<div class="wf-lay">' + esc(l.layoverAfter) + "</div>" : "");
      }).join("") + "</div>";
    }
    if (p.flightNote) h += "<p>" + esc(p.flightNote) + "</p>";
    if (p.tradeoffs) h += '<div class="wf-box wf-warn"><b>Routing trade-offs</b><p>' + esc(p.tradeoffs) + "</p></div>";
    if (p.portal && !p.viaPortal) h += '<h4 class="wf-h4">Why not the bank\'s travel portal?</h4><p>' + esc(p.portal) + "</p>";
    h += '<h4 class="wf-h4">Your points math</h4>' + rowsTable(p.math) + '<p class="wf-small"><i>' + esc(planNotes(p, stamp).math) + "</i></p>";
    h += '<div class="wf-box"><b>Start here:</b> ' + esc(p.start) + "</div>";
    h += '<h4 class="wf-h4">Booking checklist</h4><ol class="wf-steps">' + (p.steps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
    h += '<div class="wf-box wf-before"><b>' + (p.viaPortal ? "Before you pay" : "Before you transfer any points") + "</b><p>" + esc(planNotes(p, stamp).safety) + "</p><p>" + esc(planNotes(p, stamp).avail) + "</p></div>";
    h += '<div class="wf-take"><b>Scottie\'s Take</b><p>' + esc(p.take) + "</p></div>" + tipsHTML(trip);
    return h;
  }

  /* ------------------------------ member screen ------------------------------ */
  var S = {
    mode: "loading", first: "", admin: false, requests: [], wallet: null, walletErr: "",
    intake: { from: "Honolulu (HNL)", to: "", date: "", cabin: "economy", overnight: null }, errs: {}, open: {}, steps: {}, sure: {}, formOpen: false,
    party: false, editBal: false, balRows: [], addKey: "", addName: "", busy: false, msg: "", saved: "", note: "", showPast: false
  };
  var root = null, pollTimer = null, started = false;
  /* Dec 21: a trip typed into Home's "Got a trip in mind?" card fills this form */
  try { var pf = JSON.parse(sessionStorage.getItem("hrtWfPrefill") || "null");
    if (pf) { sessionStorage.removeItem("hrtWfPrefill");
      if (pf.from) S.intake.from = String(pf.from).slice(0, 80); if (pf.to) S.intake.to = String(pf.to).slice(0, 80);
      if (/^\d{4}-\d{2}-\d{2}$/.test(pf.date || "")) S.intake.date = pf.date; S.intake.cabin = pf.cabin === "business" ? "business" : "economy"; S.formOpen = true; } } catch (e) {}

  /* Dec 30: start from the member's home airport (My Stuff), unless they already picked a city */
  function fromHome(h) {
    if (!h || S.intake.from !== "Honolulu (HNL)" || S.intake.to) return;
    var c = h === "Hilo" ? "ITO" : cities().code(h); if (c) S.intake.from = cities().name(c);
  }

  function walletRows() {
    if (S.mode !== "live" && window.HRT_SAMPLE_W && !SAMPLE_EDIT) return toRows(window.HRT_SAMPLE_W);
    return S.mode === "live" ? (S.wallet || []) : SAMPLE_WALLET;
  }

  function chips(name, list, cur) {
    return '<div class="wf-chips">' + list.map(function (c) {
      return '<button type="button" class="wf-chip' + (cur === c[0] ? " on" : "") + '" data-act="set" data-k="' + name + '" data-v="' + esc(c[0]) + '">' + esc(c[1]) + "</button>";
    }).join("") + "</div>";
  }

  function bubble(inner, cls) {
    return '<div class="wf-bub ' + (cls || "") + '"><img class="wf-av" src="/v2/img/scottie-cutout.png?v=c2" alt=""><div class="wf-bub-in">' + inner + "</div></div>";
  }

  function intakeHTML() {
    var I = S.intake, today = hiToday(), w = walletRows();
    var h = '<div class="wf-intake" id="wf-intake">';
    if (S.okMsg) h += '<p class="wf-ok">' + esc(S.okMsg) + "</p>";
    if (S.usage && S.usage.searchesLeft < 1 && S.usage.oneTime) h += '<div class="wf-box"><b>You&#39;ve used both of your routes.</b> To keep going, choose a Wayfinder plan.' + ((S.usage.open || []).length ? " You can still add dates to " + S.usage.open.map(function (o) { return esc(o.from + " to " + o.to + " (" + (S.usage.datesPerSearch - o.dates) + " left)"); }).join(", ") + "." : "") + "</div>";
    else if (S.usage && S.usage.searchesLeft < 1) h += '<div class="wf-box"><b>You&#39;ve used all your routes for now.</b> Your next ' + esc(String(S.usage.perMonth)) + " will be added " + esc(md(S.usage.nextCredits)) + "." + ((S.usage.open || []).length ? " You can still add dates to " + S.usage.open.map(function (o) { return esc(o.from + " to " + o.to + " (" + (S.usage.datesPerSearch - o.dates) + " left)"); }).join(", ") + "." : "") + "</div>";
    h += bubble("<p>Tell me about your trip, and my team will find the exact flights your points can book, then walk you through booking them, step by step.</p><p>I'll email your results when they're ready. That could be 5 minutes, or it could be an hour.</p>");
    var fe = function (k) { return '<span class="wf-ferr" data-err="' + k + '" role="alert">' + esc(S.errs[k] || "") + "</span>"; }, bad = function (k) { return S.errs[k] ? ' aria-invalid="true"' : ""; };
    h += '<div class="wf-card"><h4 class="wf-num"><span>Step 1</span>Your trip</h4><div class="wf-grid">' +
      '<label>From<input data-city data-in="from" value="' + esc(I.from) + '" placeholder="City or airport code"' + bad("from") + ">" + fe("from") + "</label>" +
      '<label>To<input data-city data-in="to" value="' + esc(I.to) + '" placeholder="City or airport code" id="wf-to"' + bad("to") + ">" + fe("to") + "</label>" +
      '<label>Date (one way)<input type="date" data-in="date" value="' + esc(I.date) + '" min="' + today + '" max="' + addDays(today, 365) + '" id="wf-date"' + bad("date") + ">" + fe("date") + "</label>" +
      '<label>Travelers<span class="wf-fixed">1 (default)</span><a href="#" data-act="party" class="wf-link">Traveling with others?</a></label></div>' +
      (S.party ? '<p class="wf-small wf-party">' + esc(PARTY) + "</p>" : "") +
      '<div class="wf-q">Cabin</div>' + chips("cabin", CABINS, I.cabin) + "</div>";

    h += '<div class="wf-card"><h4 class="wf-num"><span>Step 2</span>Overnight flights okay?</h4>' + chips("overnight", [["yes", "Yes"], ["no", "No, skip red-eyes"]], I.overnight) + fe("overnight") + "</div>";

    h += '<div class="wf-card"><h4 class="wf-num"><span>Step 3</span>Where should I email your results?</h4><div class="wf-grid"><label>Email<input type="email" data-in="mail" autocomplete="email" maxlength="120" value="' + esc(I.mail != null ? I.mail : S.mail || "") + '" placeholder="you@example.com" id="wf-mail"' + bad("mail") + ">" + fe("mail") + "</label></div></div>";

    h += '<div class="wf-card"><h4 class="wf-num"><span>Step 4</span>Your points and miles</h4>' +
      '<p class="wf-small"><b>Why we ask:</b> Wayfinder only shows flights your points can actually book. Old balances can show you flights you can&#39;t afford, or hide ones you can. Please confirm or update them before every search.</p>';
    var upd = function (r) { return r.asOf ? ' <span class="wf-small">updated ' + esc(fmtStamp(r.asOf + "T12:00:00Z")) + "</span>" : ""; };
    if (S.mode === "live" && S.wallet === null && !S.walletErr) h += '<p class="wf-small">Loading your balances...</p>';
    else if (S.walletErr) h += '<p class="wf-small wf-err">' + esc(S.walletErr) + "</p>";
    else if (!w.length && !S.editBal) h += '<p class="wf-small">No balances saved yet. Tap "Let me update them" below to add yours.</p>';
    if (!S.editBal) {
      if (w.length) h += '<table class="wf-tbl wf-bal"><tbody>' + w.map(function (r) { return "<tr><th>" + esc(r.program) + "</th><td>" + (r.balance == null ? "Not provided" : num(r.balance)) + upd(r) + "</td></tr>"; }).join("") + "</tbody></table>";
      h += '<div class="wf-q">Are these balances current?</div>';
      /* Dec 19 (Scottie): updating is the default (orange) choice; searching as-is is the secondary one */
      h += '<div class="wf-chips"><button type="button" class="wf-soft" data-act="editbal">Let me update them</button><button type="button" class="wf-chip" data-act="search"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "Sending..." : "Yes, they&#39;re current. Search now") + '</button></div>';
    } else { /* Dec 21: the same list, and each number turns into a box right where it is */
      h += '<table class="wf-tbl wf-bal"><tbody>' + S.balRows.map(function (r, i) {
        return "<tr><th>" + esc(r.program) + '</th><td><input inputmode="numeric" data-bal="' + i + '" aria-label="' + esc(r.program) + ' balance" value="' + (r.value == null ? "" : esc(num(r.value))) + '" placeholder="Balance">' + upd(r) + "</td></tr>";
      }).join("") + "</tbody></table>";
      var unused = PROGRAMS.filter(function (p) { return !S.balRows.some(function (r) { return r.key === p[0]; }); });
      h += '<div class="wf-addrow"><select data-in="addKey" class="wf-add" aria-label="Add another program"><option value="">+ Add another program</option>' + unused.map(function (p) { return '<option value="' + p[0] + '">' + esc(p[1]) + "</option>"; }).join("") +
        '<option value="other"' + (S.addKey === "other" ? " selected" : "") + '>Something else (Southwest, Bilt, Citi...)</option></select>' +
        (S.addKey === "other" ? '<input data-in="addName" value="' + esc(S.addName) + '" placeholder="Program name" maxlength="40"><button type="button" class="wf-chip" data-act="addrow">Add</button>' : "") + "</div>";
      h += '<div class="wf-chips"><button type="button" class="wf-soft" data-act="savebal"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "Saving..." : "Save and search") + '</button><button type="button" class="wf-chip" data-act="canceledit">Cancel</button></div>';
    }
    h += '<p class="wf-err" id="wf-msg" role="alert"' + (S.msg ? "" : " hidden") + ">" + esc(S.msg) + "</p>";
    if (S.warn) h += '<div class="wf-box wf-warn" id="wf-warn" role="alert"><b>Fair warning before you use a route.</b><p style="margin: 6px 0 0">' + esc(cabinName(S.warn.cabin)) + " on this route usually starts around " + num(S.warn.need) + " points one way, and you have about " + num(S.warn.have) + " that could work. You may only see long trips with extra stops, or nothing at all.</p>" +
      '<div class="wf-chips" style="margin-top: 10px">' + (S.warn.economy ? '<button type="button" class="wf-soft" data-act="tryeco">Try economy</button>' : "") + '<button type="button" class="wf-chip" data-act="changetrip">Change my trip</button><button type="button" class="wf-chip" data-act="anyway">Search anyway</button></div></div>';
    h += "</div></div>";
    return h;
  }

  /* "Jan 8 to Jun 7". The 12 month plan adds the years, because both dates would otherwise look the same. */
  function planDates(u) {
    var yr = (Date.parse(u.planEnd) - Date.parse(u.planStart)) / 864e5 > 300, f = function (d) { return md(d) + (yr ? ", " + d.slice(0, 4) : ""); };
    return f(u.planStart) + " to " + f(u.planEnd);
  }
  /* Dec 19: the member's plan and what's left, at the top of the page */
  function usageHTML() {
    var u = S.usage; if (!u) return "";
    var ct = u.current;
    var tile = function (big, small) { return '<div class="wf-u-tile"><b>' + big + "</b><span>" + small + "</span></div>"; };
    return '<div class="wf-usage"><div class="wf-u-row">' +
      '<div class="wf-u-tile"><em>Your plan</em><b>' + esc(u.planName) + "</b>" + (u.oneTime ? "<span>Bought " + esc(md(u.planStart)) + "</span>" : u.planStart ? "<span>" + esc(planDates(u)) + "</span>" : "") + "</div>" +
      (u.oneTime ? tile(esc(String(u.searchesLeft)), "of 2 routes left") :
      tile(esc(String(u.searchesLeft)), (Number(u.searchesLeft) === 1 ? "route" : "routes") + " left until " + esc(md(addDays(u.nextCredits, -1))) + (u.stops ? "" : ", at which point another " + esc(String(u.perMonth)) + " routes will be added") +
        (u.saved ? "<br>(" + esc(String(u.saved)) + " of these " + esc(String(u.searchesLeft)) + (u.saved === 1 ? " was" : " were") + " carried over from last month)" : ""))) +
      tile(ct ? esc(String(ct.dates)) + " of " + esc(String(u.datesPerSearch)) : "0 of " + esc(String(u.datesPerSearch)), ct ? "dates used on " + esc(airportName(ct.from)) + " to " + esc(airportName(ct.to)) : "dates used (no route started)") +
      "</div>" +
      '<p class="wf-small">A route is one departure city and one arrival city. You can search up to ' + esc(String(u.datesPerSearch)) + " dates for each route. Getting the booking steps doesn't use a route. " + (u.oneTime ? "" : "Your month starts on the day you signed up. ") +
      (u.oneTime ? "" : "Up to " + esc(String(u.cap)) + " unused routes carry over to the next month, even when your plan renews.") +
      (S.mode === "sample" ? " <i>Preview: sample numbers.</i>" : "") + "</p></div>";
  }

  function statusPill(st) {
    var map = { searching: ["Searching", "wf-pill-wait"], options: ["Pick one", "wf-pill-go"], picked: ["Getting your steps", "wf-pill-wait"], plan: ["Ready", "wf-pill-done"], closed: ["Done", "wf-pill-off"] };
    var m = map[st] || [st, ""];
    return '<span class="wf-pill ' + m[1] + '">' + m[0] + "</span>";
  }

  /* What a tap on a past search shows. (Was a "Pick one" status pill, which read like a mystery button.) */
  function rowLabel(r, isOpen) {
    var n = ((r.shortlist || {}).options || []).length;
    var t = r.status === "searching" ? "Still searching" : isOpen ? "Hide" : r.partial ? "See results" : n ? "See " + n + (n === 1 ? " option" : " options") : r.status === "closed" ? "Canceled" : "See results";
    return '<span class="wf-see">' + t + "</span>";
  }
  function requestHTML(r, latest) {
    var t = r.trip, isOpen = latest || !!S.open[r.id];
    var title = "<b>" + esc(t.from) + " to " + esc(t.to) + "</b><span>" + (t.date ? esc(fmtDay(t.date)) + ", " : "") + esc(cabinName(t.cabin)) + '</span><span class="wf-when">Searched ' + esc(fmtWhen(r.createdAt)) + "</span>";
    var h = '<div class="wf-req' + (latest ? "" : " wf-rec") + '" id="wf-r-' + esc(r.id) + '">';
    if (latest) h += '<div class="wf-req-h">' + title + (r.status === "searching" ? statusPill(r.status) : "") + "</div>";
    else h += '<button type="button" class="wf-req-h wf-rec-b" data-act="toggle" data-id="' + esc(r.id) + '" aria-expanded="' + isOpen + '"><svg class="wf-arr" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>' + title + rowLabel(r, isOpen) + "</button>";
    if (!isOpen) return h + "</div>";
    if (r.partial) return h + '<p class="wf-small">Loading this search...</p></div>';
    if (r.status === "searching") {
      h += bubble("<p>Got it! My team is searching every way your points can get you from " + esc(airportName(t.from)) + " to " + esc(airportName(t.to)) + ".</p><p><b>I&#39;ll email your results" + (r.mail ? " to " + esc(r.mail) : "") + " when they&#39;re ready.</b> That could be 5 minutes, or it could be an hour. You don&#39;t have to keep this page open. They&#39;ll be saved here too.</p>" +
        '<p class="wf-small"><a href="#" class="wf-link" data-act="close" data-id="' + esc(r.id) + '">Cancel this search</a></p>');
    } else if (r.shortlist) {
      var none = !(r.shortlist.options || []).length, made = Object.keys(r.plans || {}).length;
      h += bubble(shortlistHTML(r.shortlist, fmtStamp(r.createdAt), null, r) + chooseHTML(r) + ((none || made) && r.status !== "closed" ? moreButtons(r) : "") + doOverHTML(r));
    }
    else h += '<p class="wf-small">This search was canceled before the results came in.</p>';
    return h + "</div>";
  }
  /* Opens or closes one line in the list. Older searches load the first time they're opened. */
  function toggle(id) {
    S.open[id] = !S.open[id]; renderTop();
    var r = S.requests.filter(function (x) { return x.id === id; })[0];
    if (r && r.partial && S.open[id]) call("GET", null, "?id=" + encodeURIComponent(id)).then(function (j) { if (j.ok && j.request) { replace(j.request); renderTop(); } else { S.open[id] = false; renderTop(); alertInline(id, errText(j)); } });
  }
  function doOverHTML(r) {
    if (!S.usage || !S.usage.doOver || r.status !== "options" || (r.waiting || []).length || Object.keys(r.plans || {}).length) return "";
    return '<div class="wf-box" style="margin-top: 14px"><b>Not loving these options?</b> Me neither. Try another search on us. You get one do-over each month, for those times when the good seats just aren&#39;t out there.<div class="wf-chips" style="margin-top: 8px"><button type="button" class="wf-chip" data-act="doover" data-id="' + esc(r.id) + '">Use my do-over</button></div></div>';
  }
  function doOver(id) {
    var r = S.requests.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var finish = function (closed) {
      S.requests.forEach(function (x) { if (closed.indexOf(x.id) > -1) x.status = "closed"; });
      again(id, "date"); S.okMsg = "Done! That route is back in your account. Change the date, the cities, or the cabin, and try again."; render();
    };
    if (S.mode === "sample") { S.usage.doOver = false; S.usage.searchesLeft++; S.usage.current = null; S.usage.open = S.usage.open.filter(function (o) { return !(o.from === r.trip.from && o.to === r.trip.to); }); finish(S.requests.filter(function (x) { return x.status === "options" && x.trip.from === r.trip.from && x.trip.to === r.trip.to; }).map(function (x) { return x.id; })); return; }
    call("POST", { action: "doover", id: id }).then(function (j) { if (j.ok) { S.usage = j.usage || S.usage; finish(j.closed || [id]); } else alertInline(id, errText(j)); });
  }
  function moreButtons(r) {
    return (picked(r) && r.shortlist.options.length > 1 ? '<p class="wf-small">Changed your mind? Search again to get the booking steps for a different option.</p>' : "") + '<div class="wf-chips"><button type="button" class="wf-chip" data-act="again" data-k="date" data-id="' + esc(r.id) + '">Try a different date</button>' +
      '<button type="button" class="wf-chip" data-act="close" data-id="' + esc(r.id) + '">Nah, I\'m good</button>' +
      '<button type="button" class="wf-chip" data-act="ask" data-id="' + esc(r.id) + '">I have questions</button></div>';
  }

  function render() {
    if (!root || !document.body.contains(root)) return;
    var h = "";
    if (S.mode === "loading") { root.innerHTML = '<div class="wf"><p class="wf-small">Loading Wayfinder...</p></div>'; return; }
    if (S.mode === "error") { root.innerHTML = '<div class="wf">' + bubble("<p>" + esc(S.note) + '</p><p><a class="wf-link" href="sms:+18083545216">Message Scottie</a></p>') + "</div>"; return; }
    /* Two parts, so new results never disturb what someone is typing in the form. */
    var oldDate = document.getElementById("wf-date"), half = oldDate && root.contains(oldDate) && oldDate.validity && oldDate.validity.badInput;
    var form = S.formOpen || !S.requests.length;
    /* Dec 21 (Scottie): separate boxes, each with its own thin orange outline: plan, new search, latest results, past searches */
    root.innerHTML = '<div class="wf wf-page"><div class="wf-part" id="wf-top"></div><section class="wf-sect" id="wf-new"><div class="wf-sect-h"><h3 class="wf-sec">' + (!S.requests.length ? "Search a route" : S.formOpen ? "New search" : "Where to next?") + "</h3>" +
      (S.requests.length ? '<button type="button" class="' + (S.formOpen ? "wf-chip" : "wf-go") + '" data-act="newsearch" aria-expanded="' + !!S.formOpen + '">' + (S.formOpen ? "Close" : "+ New search") + "</button>" : "") + "</div>" + (form ? intakeHTML() : "") +
      '</section><div class="wf-part" id="wf-results"></div></div>';
    if (half) { var nd = document.getElementById("wf-date"); if (nd) nd.parentNode.replaceChild(oldDate, nd); } /* keeps a half-typed date */
    renderTop();
  }
  function renderTop() {
    var top = document.getElementById("wf-top"); if (!top) return;
    var h = usageHTML(), list = S.requests, max = S.showAll ? list.length : 11;
    if (S.admin) h += '<p class="wf-small"><a class="wf-link" href="/v2/wayfinder-desk.html" target="_blank" rel="noopener">Open the research desk &rsaquo;</a></p>';
    top.innerHTML = h; h = "";
    var res = document.getElementById("wf-results"); if (!res) return;
    if (list.length) {
      if (S.saved) h += '<p class="wf-ok">' + esc(S.saved) + "</p>";
      h += '<section class="wf-sect wf-latest"><h3 class="wf-sec">Your latest search results</h3>' + requestHTML(list[0], true) + '<p class="wf-fine">Results are prepared with AI.</p></section>';
      if (list.length > 1) h += '<section class="wf-sect"><h3 class="wf-sec">Past searches (' + (list.length - 1) + ')</h3><div class="wf-list">' + list.slice(1, max).map(function (r) { return requestHTML(r); }).join("") + "</div>" +
        (list.length > max ? '<div class="wf-chips"><button type="button" class="wf-chip" data-act="showall">Show all ' + (list.length - 1) + "</button></div>" : "") + "</section>";
    }
    res.innerHTML = h;
  }

  /* Read inputs into state without re-rendering (keeps the cursor where it is). */
  function onInput(e) {
    var el = e.target;
    if (el.hasAttribute("data-in")) {
      var k = el.getAttribute("data-in");
      if (k === "addKey") { S.addKey = el.value; if (S.addKey && S.addKey !== "other") addRow(); else render(); return; }
      if (k === "addName") { S.addName = el.value; return; }
      S.intake[k] = el.value; clearErr(k);
    } else if (el.hasAttribute("data-bal")) {
      var v = String(el.value).replace(/[^\d]/g, "");
      S.balRows[Number(el.getAttribute("data-bal"))].value = v === "" ? null : parseInt(v, 10);
    }
  }

  /* Checks the form. Nothing is cleared or redrawn: each problem shows in red at its own field. */
  function clearErr(k) {
    if (!S.errs[k]) return; delete S.errs[k]; paintErrs();
    if (!Object.keys(S.errs).length) say("");
  }
  function say(t) { S.msg = t; var m = document.getElementById("wf-msg"); if (m) { m.textContent = t; m.hidden = !t; } }
  function paintErrs() {
    root.querySelectorAll("[data-err]").forEach(function (e) { e.textContent = S.errs[e.getAttribute("data-err")] || ""; });
    root.querySelectorAll("[data-in]").forEach(function (e) { if (S.errs[e.getAttribute("data-in")]) e.setAttribute("aria-invalid", "true"); else e.removeAttribute("aria-invalid"); });
    var ov = root.querySelector('[data-k="overnight"]'); if (ov) ov.parentNode.classList.toggle("wf-bad", !!S.errs.overnight);
  }
  function tripOk() {
    var I = S.intake, E = {}, d = document.getElementById("wf-date");
    root.querySelectorAll("[data-in]").forEach(function (e) { var k = e.getAttribute("data-in"); if (/^(from|to|date|mail)$/.test(k)) I[k] = e.value; }); /* autofill and dictation too */
    var from = airportCode(I.from), to = airportCode(I.to);
    if (!from) E.from = String(I.from).trim() ? ERRORS.airport : "Where are you flying from?";
    if (!to) E.to = String(I.to).trim() ? ERRORS.airport : "Where do you want to go?";
    if (from && from === to) E.to = "That's the same city you're leaving from.";
    if (d && d.validity && d.validity.badInput) E.date = "Finish the date: month, day, and year."; else if (!I.date) E.date = "Pick a date."; else if (I.date < hiToday() || I.date > addDays(hiToday(), 366)) E.date = ERRORS.date;
    if (!I.overnight) E.overnight = "Please pick yes or no.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(I.mail != null ? I.mail : S.mail || "").trim())) E.mail = ERRORS.mail;
    S.errs = E; paintErrs();
    var first = ["from", "to", "date", "overnight", "mail"].filter(function (k) { return E[k]; })[0];
    say(first ? "Almost there. Fix what's in red above, and everything else stays as you left it." : "");
    if (first) { var el = root.querySelector('[data-err="' + first + '"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    return !first;
  }

  function submit() {
    if (!tripOk()) return;
    /* Dec 19 (Scottie): never search without the member's balances. Searching costs money and the results depend on them. */
    if (S.mode === "live" && !(S.wallet || []).some(function (r) { return r.balance != null && r.balance > 0; })) {
      S.msg = "Add at least one point or mile balance first. Tap \"Let me update them.\" Wayfinder only searches what your points can book."; render(); return;
    }
    var I = S.intake;
    var body = { action: "create", trip: { from: airportCode(I.from), to: airportCode(I.to), date: I.date, cabin: I.cabin }, prefs: { overnight: I.overnight === "yes" }, mail: String(I.mail != null ? I.mail : S.mail || "").trim() };
    S.msg = ""; S.okMsg = "";
    var low = S.warnOk ? null : lowPoints(body.trip, walletRows()); S.warnOk = false; S.warn = null;
    if (low) { low.cabin = body.trip.cabin; S.warn = low; render(); setTimeout(function () { var el = document.getElementById("wf-warn"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 50); return; }
    if (S.mode === "sample") {
      var u = S.usage, op = u.open.filter(function (o) { return o.from === body.trip.from && o.to === body.trip.to; })[0];
      if (op) { op.dates++; } else if (u.searchesLeft < 1) { S.msg = errText({ error: "no_searches", nextCredits: u.nextCredits }); render(); return; } else { u.searchesLeft--; op = { from: body.trip.from, to: body.trip.to, dates: 1 }; u.open.push(op); }
      u.saved = Math.min(u.saved, u.searchesLeft); u.current = { from: op.from, to: op.to, dates: op.dates }; if (op.dates >= u.datesPerSearch) u.open = u.open.filter(function (o) { return o !== op; });
      var now = new Date().toISOString();
      S.requests.unshift({ id: "sample" + Date.now(), status: "searching", mail: body.mail, trip: body.trip, prefs: body.prefs, createdAt: now, updatedAt: now, sampleNew: true });
      var fresh = S.requests[0]; setTimeout(function () { if (fresh.status === "searching") { fresh.status = "options"; fresh.shortlist = sampleLousy(fresh.trip); renderTop(); } }, 2500);
      resetIntake(); render(); scrollTo(S.requests[0].id); return;
    }
    S.busy = true; render();
    call("POST", body).then(function (j) {
      S.busy = false;
      if (j.ok && j.request) { S.requests.unshift(j.request); if (j.usage) S.usage = j.usage; resetIntake(); render(); scrollTo(j.request.id); startPoll(); }
      else { S.msg = errText(j); render(); }
    }).catch(function () { S.busy = false; S.msg = errText(null); render(); });
  }
  function resetIntake() { S.intake.date = ""; S.formOpen = false; S.editBal = false; S.party = false; S.errs = {}; } /* keeps the cities and answers, so trying another date is one tap */
  function scrollTo(id) { setTimeout(function () { var el = document.getElementById("wf-r-" + id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50); }

  function openEditor() {
    S.balRows = walletRows().map(function (r) { return { key: r.key, program: r.program, value: r.balance, asOf: r.asOf, other: !!r.other }; });
    S.editBal = true; S.addKey = ""; S.addName = ""; S.saved = ""; render();
  }
  function addRow() {
    if (!S.addKey) return;
    if (S.addKey === "other") {
      var name = String(S.addName || "").trim().slice(0, 40); if (!name) return;
      S.balRows.push({ key: "new-other", program: shortProg(name), value: null, other: true });
    } else {
      var p = PROGRAMS.filter(function (x) { return x[0] === S.addKey; })[0]; if (!p) return;
      S.balRows.push({ key: p[0], program: p[1], value: null });
    }
    S.addKey = ""; S.addName = ""; render();
    var ins = root.querySelectorAll("[data-bal]"); if (ins.length) ins[ins.length - 1].focus();
  }

  function saveBalances() {
    if (!tripOk()) return;
    var changed = [], today = hiToday();
    var before = {}; walletRows().forEach(function (r) { before[r.key] = r.balance; });
    S.balRows.forEach(function (r) { if (r.value != null && before[r.key] !== r.value) changed.push(r.program + " " + num(r.value)); });
    var done = function () {
      S.editBal = false;
      S.saved = changed.length ? "Got it, your profile is updated: " + joinList(changed) + "." : "No changes, your balances are the same.";
      submit();
    };
    if (S.mode === "sample") {
      SAMPLE_EDIT = true; SAMPLE_WALLET = S.balRows.map(function (r) { return { key: r.key === "new-other" ? "o-" + Math.random().toString(36).slice(2, 8) : r.key, program: r.program, balance: r.value, asOf: today, other: r.other }; });
      done(); return;
    }
    var store = window.HRT_WALLET_STORE;
    if (!store) { S.msg = "Your balances couldn't be saved right now. Please try again."; render(); return; }
    S.busy = true; render();
    store.update(function (w) {
      S.balRows.forEach(function (r) {
        if (r.value == null && r.key === "new-other") return;
        var hit = null;
        w.points.forEach(function (p) { if ((r.other && p.program === "other" && p.id === r.key) || (!r.other && p.program === r.key)) hit = p; });
        if (hit) { if (hit.balance !== r.value) { hit.balance = r.value; hit.asOf = today; } }
        else if (r.key === "new-other") w.points.push({ program: "other", id: "o-" + Math.random().toString(36).slice(2, 10), name: r.program, balance: r.value, asOf: today });
        else w.points.push({ program: r.key, balance: r.value, asOf: today });
      });
    }).then(function (w) {
      S.busy = false; S.wallet = toRows(w); done();
    }).catch(function () { S.busy = false; S.msg = "Your balances couldn't be saved right now. Please try again, or update them in My points & miles."; render(); });
  }
  function joinList(a) { return a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]; }
  function toRows(w) {
    return ((w && w.points) || []).map(function (p) {
      var lbl = p.program === "other" ? shortProg(p.name || "Other program") : ((PROGRAMS.filter(function (x) { return x[0] === p.program; })[0] || [0, p.program])[1]);
      return { key: p.program === "other" ? p.id : p.program, program: lbl, balance: p.balance, asOf: p.asOf || "", other: p.program === "other" };
    });
  }

  /* "See how to book it" on one option. Steps already made just open or close. New ones are written once, when tapped. */
  function steps(id, n) {
    var r = S.requests.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var k = id + ":" + n;
    if ((r.plans || {})[n]) { S.steps[k] = !S.steps[k]; renderTop(); return; }
    delete S.sure[id]; S.steps[k] = true; /* opens by itself when it's ready */
    if (S.mode === "sample") {
      r.waiting = (r.waiting || []).concat(n); renderTop();
      setTimeout(function () { r.waiting = r.waiting.filter(function (x) { return x !== n; }); r.plans = r.plans || {}; r.plans[n] = Object.assign({}, SAMPLE_PLAN, { title: "Sample steps: Southwest, HNL to DEN" }); renderTop(); }, 1500);
      return;
    }
    call("POST", { action: "pick", id: id, option: n }).then(function (j) {
      if (j.ok) { replace(j.request); renderTop(); startPoll(); } else alertInline(id, errText(j));
    });
  }
  function closeReq(id) {
    var r = S.requests.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    if (S.mode === "sample") { r.status = "closed"; render(); return; }
    call("POST", { action: "close", id: id }).then(function (j) { if (j.ok) { replace(j.request); render(); } else alertInline(id, errText(j)); });
  }
  function again(id, kind) {
    var r = S.requests.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    S.intake = { from: airportName(r.trip.from), to: kind === "airport" ? "" : airportName(r.trip.to), date: kind === "date" ? "" : r.trip.date, cabin: r.trip.cabin === "first" ? "business" : r.trip.cabin,
      overnight: r.prefs ? (r.prefs.overnight ? "yes" : "no") : null };
    S.errs = {}; S.formOpen = true; S.saved = "";
    S.msg = kind === "airport" ? "Change either airport. Nearby options from Honolulu include Maui (OGG), Kona (KOA), and Kauai (LIH)." : "";
    render();
    setTimeout(function () { var el = document.getElementById(kind === "date" ? "wf-date" : "wf-to"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.focus(); } }, 50);
  }
  function alertInline(id, text) {
    var el = document.getElementById("wf-r-" + id); if (!el) return;
    var p = el.querySelector(".wf-inline-err"); if (!p) { p = document.createElement("p"); p.className = "wf-inline-err wf-err"; el.appendChild(p); }
    p.textContent = text;
  }
  function replace(req) { for (var i = 0; i < S.requests.length; i++) if (S.requests[i].id === req.id) S.requests[i] = req; }

  /* While anything is waiting on the desk, check for news once a minute. */
  function startPoll() {
    if (pollTimer || S.mode !== "live") return;
    pollTimer = setInterval(function () {
      if (document.hidden) return;
      if (!root || !document.body.contains(root)) { clearInterval(pollTimer); pollTimer = null; return; }
      if (!S.requests.some(function (r) { return r.status === "searching" || r.status === "picked"; })) { clearInterval(pollTimer); pollTimer = null; return; }
      call("GET").then(function (j) {
        if (!j.ok) return;
        var before = JSON.stringify(S.requests.map(function (r) { return [r.status, r.waiting, Object.keys(r.plans || {})]; }));
        var full = {}; S.requests.forEach(function (r) { if (!r.partial) full[r.id] = r; });
        S.requests = (j.requests || []).map(function (r) { return r.partial && full[r.id] ? full[r.id] : r; }); if (j.usage) S.usage = j.usage;
        if (JSON.stringify(S.requests.map(function (r) { return [r.status, r.waiting, Object.keys(r.plans || {})]; })) !== before) renderTop();
      });
    }, POLL_MS);
  }
  function isTyping() { var a = document.activeElement; return a && root && root.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }

  function onClick(e) {
    var b = e.target.closest("[data-act]"); if (!b || !root.contains(b)) return;
    e.preventDefault();
    var act = b.getAttribute("data-act"), k = b.getAttribute("data-k"), v = b.getAttribute("data-v"), id = b.getAttribute("data-id");
    if (act === "toggle") toggle(id);
    else if (act === "showall") { S.showAll = true; renderTop(); }
    else if (act === "set") { /* in place, so nothing half-typed is lost */
      S.intake[k] = v; b.parentNode.querySelectorAll(".wf-chip").forEach(function (c) { c.classList.toggle("on", c === b); }); clearErr(k);
      S.warn = null; var ww = document.getElementById("wf-warn"); if (ww) ww.remove(); }
    else if (act === "party") { S.party = !S.party; render(); }
    else if (act === "search") submit();
    else if (act === "editbal") openEditor();
    else if (act === "canceledit") { S.editBal = false; render(); }
    else if (act === "addrow") addRow();
    else if (act === "savebal") saveBalances();
    else if (act === "steps") steps(id, Number(v));
    else if (act === "pdf") pdf(id, v, b);
    else if (act === "sure") { if (v === "") delete S.sure[id]; else S.sure[id] = Number(v); renderTop(); }
    else if (act === "close") closeReq(id);
    else if (act === "doover") doOver(id);
    else if (act === "anyway") { S.warnOk = true; submit(); }
    else if (act === "tryeco") { S.intake.cabin = "economy"; S.warn = null; submit(); }
    else if (act === "changetrip") { S.warn = null; render(); var tf = document.getElementById("wf-to"); if (tf) { tf.scrollIntoView({ behavior: "smooth", block: "center" }); tf.focus(); } }
    else if (act === "again") again(id, k);
    else if (act === "ask") { location.hash = "#page=chat"; }
    else if (act === "newsearch") { S.formOpen = !S.formOpen; S.saved = ""; S.okMsg = ""; S.msg = ""; S.errs = {}; S.warn = null; S.editBal = false; render();
      var nb = document.getElementById("wf-new"); if (S.formOpen && nb) nb.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }

  function boot() {
    if (started) { render(); return; }
    started = true;
    waitForMs(40).then(function (m) {
      if (!m) return sample();
      return m.getCurrentMember().then(function (r) {
        if (!r || !r.data || window.HRT_WHO) return sample(); /* the draft's made-up Newbie and Existing member never run a real search */
        return call("GET").then(function (j) {
          if (j.error === "not_configured" || (!j.ok && j._status >= 500)) { S.mode = "error"; S.note = "Wayfinder couldn't connect just now. Please try again in a minute."; render(); return; }
          if (!j.ok || j.level !== "wf") return sample();
          S.mode = "live"; S.first = j.firstName || ""; S.admin = !!j.admin; S.requests = j.requests || []; S.usage = j.usage || null; S.mail = j.mail || "";
          render(); startPoll();
          loadScript("/assets/wallet-store.js").then(function () {
            var store = window.HRT_WALLET_STORE;
            if (!store) { S.walletErr = "Your saved balances couldn't load. You can still search, or add them with \"Let me update them.\""; S.wallet = []; render(); return; }
            store.load().then(function (w) { S.wallet = toRows(w); fromHome(w && w.profile && w.profile.home); if (!isTyping()) render(); })
              .catch(function () { S.walletErr = "Your saved balances couldn't load. You can still search, or add them with \"Let me update them.\""; S.wallet = []; render(); });
          });
        });
      });
    }).catch(sample);
  }
  function sample() {
    /* Dec 19 (Scottie): this page is for people who already have Wayfinder, so the preview shows what a subscriber
       sees (their counter, then a new search), not a sales sample. The sample result lives on the sales page. */
    S.mode = "sample"; S.first = "";
    if (window.HRT_WHO && !window.HRT_SAMPLE_W && !SAMPLE_EDIT) { /* Jan 1: same made-up points as My Stuff, even when this page opens first */
      var sv = null; try { sv = JSON.parse(sessionStorage.getItem("hrtSampleW") || "null"); } catch (x) { sv = null; }
      var ago = addDays(hiToday(), -12);
      window.HRT_SAMPLE_W = sv && sv.cards ? sv : { points: window.HRT_WHO === "new" ? [] : [{ program: "chase", balance: 68500, asOf: ago }, { program: "amex", balance: 41200, asOf: ago }, { program: "atmos", balance: 27800, asOf: addDays(hiToday(), -5) }] };
    }
    var T = hiToday(), D = function (n) { return addDays(T, n); }, at = function (n, hm) { return D(n) + "T" + hm + ":00-10:00"; };
    var rec = function (n, hm, to, trip, cabin, st, list, plan) { return { id: "rec" + n + hm.replace(":", ""), status: st, trip: { from: "HNL", to: to, date: D(trip), cabin: cabin }, prefs: { overnight: true }, createdAt: at(n, hm), updatedAt: at(n, hm), shortlist: list, plans: plan ? { 0: plan } : {}, waiting: [] }; };
    S.requests = [rec(-2, "19:42", "NRT", 81, "economy", "options"), rec(-2, "19:35", "NRT", 80, "economy", "options"), rec(-3, "08:10", "NRT", 79, "economy", "options"),
      rec(-25, "20:15", "DEN", 121, "economy", "closed", SAMPLE_SHORTLIST, SAMPLE_PLAN), rec(-31, "12:05", "LAS", 60, "economy", "closed")];
    S.requests.forEach(function (r) { if (!r.shortlist) r.shortlist = sampleLousy(r.trip); });
    var nx = D(18), day = nx.slice(8, 10), back = function (n) { var d = new Date(nx + "T12:00:00Z"); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 8) + (Number(day) > 28 ? "28" : day); }; /* sample: 18 days to go in this member's month */
    S.usage = { planName: "6 months", planStart: back(-2), planEnd: addDays(back(4), -1), perMonth: 6, searchesLeft: 9, saved: 4, cap: 6, datesPerSearch: 5, nextCredits: nx, current: { from: "HNL", to: "NRT", dates: 3 }, open: [{ from: "HNL", to: "NRT", dates: 3 }], doOver: true };
    if (window.HRT_WHO === "new") { S.requests = []; S.usage.planStart = back(-1); S.usage.saved = 0; S.usage.searchesLeft = 6; S.usage.current = null; S.usage.open = []; }
    render();
  }

  function mountMember(el) {
    root = el; el.setAttribute("data-mounted", "1");
    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    el.addEventListener("change", onInput);
    boot();
  }

  /* ------------------------------ research desk ------------------------------ */
  var D = { list: [], msg: "", busy: {}, paste: {} };
  var droot = null;

  function deskCall(method, body, q) { return call(method, body, q); }
  function deskLoad() {
    return deskCall("GET", null, "?desk=1").then(function (j) {
      if (j.error === "not_desk") { D.msg = "This login isn't set up for the research desk. In Memberstack, add metaData wfAdmin = true to this member."; D.list = []; }
      else if (!j.ok) D.msg = j.error === "signed_out" ? "Please log in to the dashboard first, then reload this page." : "Couldn't load searches (" + (j.error || "error") + ").";
      else { D.msg = ""; D.list = j.requests || []; }
      deskRender();
    });
  }
  function wallText(r) { return (r.wallet || []).map(function (p) { return p.program + ": " + (p.balance == null ? "not provided" : num(p.balance)); }).join(", ") || "No balances"; }
  function prefText(r) {
    var pr = (PRIORITIES.filter(function (x) { return x[0] === r.prefs.priority; })[0] || [0, r.prefs.priority])[1];
    return (pr ? pr + ". " : "") + "Overnight " + (r.prefs.overnight ? "okay" : "NOT okay") + ".";
  }
  function deskReq(r) {
    var t = r.trip, busy = D.busy[r.id], p = D.paste[r.id] || {}, dr = r.draft || {};
    var h = '<div class="wf-req" id="wf-d-' + esc(r.id) + '"><div class="wf-req-h"><b>' + esc(t.from) + " to " + esc(t.to) + "</b><span>" + esc(fmtDay(t.date)) + ", " + esc(cabinName(t.cabin)) + "</span>" + statusPill(r.status) + "</div>";
    h += '<p class="wf-small"><b>' + esc(r.firstName || "Member") + "</b> (" + esc(r.email || r.memberId) + "), started " + esc(fmtStamp(r.createdAt)) + ". " + esc(prefText(r)) + "<br>" + esc(wallText(r)) + "</p>";
    if (r.status === "searching" || r.status === "options") {
      h += '<div class="wf-card"><div class="wf-card-h">Step 1: run the searches (one at a time, unhurried)</div><p class="wf-small">Open each link, wait for the page to load, scroll to the very bottom (the Careers footer) so every result loads, then select all, copy, and paste below.</p>' +
        '<p><a class="wf-link" target="_blank" rel="noopener" href="' + esc(pointsUrl(t)) + '">Open the point.me search &rsaquo;</a> &nbsp; <a class="wf-link" target="_blank" rel="noopener" href="' + esc(seatsUrl(t)) + '">Open the seats.aero search &rsaquo;</a> &nbsp; <a class="wf-link" target="_blank" rel="noopener" href="' + esc(googleUrl(t)) + '">Open Google Flights &rsaquo;</a></p>' +
        '<label class="wf-lbl">point.me results' + (r.rawSizes && r.rawSizes.pointme ? ' <span class="wf-small">(saved: ' + num(r.rawSizes.pointme) + " characters)</span>" : "") + '<textarea rows="4" data-paste="pointme" data-id="' + esc(r.id) + '" placeholder="Paste the whole point.me results page">' + esc(p.pointme || "") + "</textarea></label>" +
        '<label class="wf-lbl">seats.aero results' + (r.rawSizes && r.rawSizes.seats ? ' <span class="wf-small">(saved: ' + num(r.rawSizes.seats) + " characters)</span>" : "") + '<textarea rows="4" data-paste="seats" data-id="' + esc(r.id) + '" placeholder="Paste the whole seats.aero results page">' + esc(p.seats || "") + "</textarea></label>" +
        '<label class="wf-lbl">Google Flights results (connecting cities only)' + (r.rawSizes && r.rawSizes.google ? ' <span class="wf-small">(saved: ' + num(r.rawSizes.google) + " characters)</span>" : "") + '<textarea rows="4" data-paste="google" data-id="' + esc(r.id) + '" placeholder="Click View more flights once, then paste the whole page. No need to open any flight.">' + esc(p.google || "") + "</textarea></label>" +
        '<button type="button" class="wf-go" data-dact="build_shortlist" data-id="' + esc(r.id) + '"' + (busy ? " disabled" : "") + ">" + (busy === "build_shortlist" ? "Building the shortlist (about a minute)..." : (dr.shortlist ? "Rebuild the shortlist" : "Build the shortlist")) + "</button></div>";
      if (dr.shortlist) {
        h += '<div class="wf-card"><div class="wf-card-h">Step 2: check the draft, then send it</div><div class="wf-preview">' + shortlistHTML(dr.shortlist, fmtStamp(r.updatedAt)) + "</div>" +
          '<div class="wf-box wf-notes"><b>Desk notes (member never sees these)</b><p>' + esc(dr.shortlist.researcherNotes || "None") + "</p></div>" +
          '<button type="button" class="wf-go" data-dact="send_shortlist" data-id="' + esc(r.id) + '"' + (busy ? " disabled" : "") + ">" + (r.status === "options" ? "Send this version instead" : "Send to member") + "</button></div>";
      }
      if (r.status === "options") h += '<p class="wf-small">Sent. Waiting for the member to pick an option.</p>';
    }
    if (r.status === "picked" || (r.status === "plan" && dr.plan)) {
      var o = (r.shortlist && r.shortlist.options[r.pick]) || {};
      h += '<div class="wf-card"><div class="wf-card-h">Member picked option ' + (r.pick + 1) + "</div>" + optionLine(o, r.pick, true) +
        '<p class="wf-small">Open the point.me search, find this exact flight, and click its expand arrow once. Copy the flight details (flight numbers, connecting city, layover) and paste them here.</p>' +
        '<p><a class="wf-link" target="_blank" rel="noopener" href="' + esc(pointsUrl(t)) + '">Open the point.me search &rsaquo;</a></p>' +
        '<label class="wf-lbl">Flight details for this option' + (r.rawSizes && r.rawSizes.details ? ' <span class="wf-small">(saved)</span>' : "") + '<textarea rows="4" data-paste="details" data-id="' + esc(r.id) + '" placeholder="e.g. 8:55 PM Honolulu (HNL) Southwest WN1672 5h 30m 5:25 AM Los Angeles (LAX) 50m layover...">' + esc(p.details || "") + "</textarea></label>" +
        '<button type="button" class="wf-go" data-dact="build_plan" data-id="' + esc(r.id) + '"' + (busy ? " disabled" : "") + ">" + (busy === "build_plan" ? "Building the booking steps (about a minute)..." : (dr.plan ? "Rebuild the booking steps" : "Build the booking steps")) + "</button></div>";
      if (dr.plan) {
        h += '<div class="wf-card"><div class="wf-card-h">Check the booking steps, then send it</div>' +
          (dr.plan.needsDetails ? '<div class="wf-box wf-warn"><b>No connecting city in this plan.</b> The flight details weren\'t in the data, so the plan leaves the connecting city out. You can send it as is, or paste the flight details above and rebuild.</div>' : "") +
          '<div class="wf-preview">' + planHTML(dr.plan, fmtStamp(r.updatedAt), r.trip) + "</div>" +
          '<div class="wf-box wf-notes"><b>Desk notes (member never sees these)</b><p>' + esc(dr.plan.researcherNotes || "None") + "</p></div>" +
          '<button type="button" class="wf-go" data-dact="send_plan" data-id="' + esc(r.id) + '"' + (busy ? " disabled" : "") + ">" + (r.status === "plan" ? "Send this version instead" : "Send to member") + "</button></div>";
      }
    }
    if (D.err && D.err[r.id]) h += '<p class="wf-err">' + esc(D.err[r.id]) + "</p>";
    return h + "</div>";
  }
  function deskRender() {
    if (!droot) return;
    var groups = [["searching", "Needs a search"], ["picked", "Needs booking steps"], ["options", "Waiting on the member"], ["plan", "Booking steps sent"], ["closed", "Closed"]];
    var h = '<div class="wf">';
    if (D.msg) h += '<p class="wf-err">' + esc(D.msg) + "</p>";
    h += '<div class="wf-box"><b>Pacing rule.</b> One search per member request. Let each page load fully, scroll, copy, and stop. Never fire several dates back to back. Click into flight details only for the option the member picked.</div>';
    h += '<p><button type="button" class="wf-chip" data-dact="reload">Refresh the list</button></p>';
    groups.forEach(function (g) {
      var list = D.list.filter(function (r) { return r.status === g[0]; });
      if (!list.length) return;
      if (g[0] === "closed") h += '<details class="wf-more"><summary>' + g[1] + " (" + list.length + ")</summary>" + list.map(deskReq).join("") + "</details>";
      else h += '<h3 class="wf-sec">' + g[1] + " (" + list.length + ")</h3>" + list.map(deskReq).join("");
    });
    if (!D.list.length && !D.msg) h += "<p>No searches yet.</p>";
    droot.innerHTML = h + "</div>";
  }
  function deskClick(e) {
    var b = e.target.closest("[data-dact]"); if (!b) return;
    e.preventDefault();
    var act = b.getAttribute("data-dact"), id = b.getAttribute("data-id");
    if (act === "reload") { deskLoad(); return; }
    var body = Object.assign({ action: act, id: id }, D.paste[id] || {});
    D.busy[id] = act; D.err = D.err || {}; D.err[id] = ""; deskRender();
    deskCall("POST", body).then(function (j) {
      D.busy[id] = null;
      if (j.ok && j.request) {
        for (var i = 0; i < D.list.length; i++) if (D.list[i].id === id) { var sizes = D.list[i].rawSizes || {}; D.list[i] = j.request; D.list[i].rawSizes = sizes; }
        D.paste[id] = {};
        deskLoad();
      } else { D.err[id] = "Didn't work: " + (j.error || "error") + (j.detail ? " (" + j.detail + ")" : ""); deskRender(); }
    }).catch(function () { D.busy[id] = null; D.err[id] = "Network problem. Try again."; deskRender(); });
  }
  function deskInput(e) {
    var el = e.target; if (!el.hasAttribute("data-paste")) return;
    var id = el.getAttribute("data-id"); D.paste[id] = D.paste[id] || {}; D.paste[id][el.getAttribute("data-paste")] = el.value;
  }
  function mountDesk(el) {
    droot = el; el.setAttribute("data-mounted", "1");
    el.addEventListener("click", deskClick);
    el.addEventListener("input", deskInput);
    el.innerHTML = '<div class="wf"><p class="wf-small">Loading the research desk...</p></div>';
    waitForMs(40).then(function (m) {
      if (!m) { D.msg = "Memberstack didn't load. Reload the page."; deskRender(); return; }
      deskLoad();
    });
  }

  /* ------------------------------ mounting ------------------------------ */
  function scan() {
    var a = document.getElementById("wf-app"); if (a && !a.getAttribute("data-mounted")) mountMember(a);
    var d = document.getElementById("wf-desk"); if (d && !d.getAttribute("data-mounted")) mountDesk(d);
  }
  if (typeof MutationObserver !== "undefined") new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
  window.HRT_WAYFINDER = { _sample: { shortlist: SAMPLE_SHORTLIST, plan: SAMPLE_PLAN }, _render: { shortlistHTML: shortlistHTML, planHTML: planHTML, makePDF: makePDF } };
})();
