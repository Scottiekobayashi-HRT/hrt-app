/* HRT redemption guide by route + live bonus list (Dec 23, 2026, Scottie: open to every member, free and paid).
   <div data-hrtroute></div>  the "from / to" guide. <div data-hrtbonus data-tier="free|pro"></div>  today's transfer bonuses.
   The guide text comes from the redemption playbook (project doc claude/Ask-Scottie-Playbook-DRAFT-Oct20.md, researched Oct 2026).
   Only prices the playbook did not mark "verify" are shown. Points are one way, per person, lowest level.
   Never name a specific credit card here. Say "many flights with" for partner airlines.
   e / b = economy / business points (0 = the price changes with demand). via = which bank points transfer, and how many
   program points one bank point makes. own = the program's own balance in My Wallet. */
(function () {
  "use strict";
  var AC = { chase: 1, amex: 1, capone: 1, bilt: 1 }, FB = { chase: 1, amex: 1, capone: 1, citi: 1, bilt: 1 }, TK = { capone: 1, citi: 1, bilt: 1 };
  var CK = "2026-10"; /* when these prices were last checked */
  function aero(e, b, txt, x) { return { p: "Aeroplan", own: "aeroplan", via: AC, e: e, b: b, t: txt, x: x }; }
  function atmos(e, b, txt, x) { return { p: "Atmos", own: "atmos", via: { bilt: 1 }, e: e, b: b, t: txt, x: x, cal: 1 }; }
  var SW = { p: "Southwest", own: "southwest", via: { chase: 1, bilt: 1 }, e: 0, b: 0, t: "The points price follows the cash fare, so a sale fare is also a points sale. Search on southwest.com with points turned on.", x: "Southwest flies nonstop from Hawaii only to certain cities. Check your island first." };
  var DL = { p: "Delta", own: "delta", via: { amex: 1 }, e: 0, b: 0, t: "Delta's price changes with demand. Search a few dates on delta.com before you transfer.", x: "Amex charges a small fee when you transfer to Delta." };
  var UA = { p: "United", own: "united", via: { chase: 1, bilt: 1 }, e: 0, b: 0, t: "United's price changes with demand. Look for the lowest price on united.com, and compare it with Aeroplan for the same flight." };
  var TURK = { p: "Turkish", own: "", via: TK, e: 25000, b: 40000, t: "Books many flights with United, at one price for any U.S. Mainland city.", x: "You usually have to call to book, and it takes patience." };

  var R = {
    japan: { h: "Hawaii to Japan is one of the best uses of points. You have four good choices, and the right one depends on which points you hold.", o: [
      aero(32500, 55000, "Books many flights with ANA and United on Air Canada's website. There are no fuel surcharges on ANA."),
      { p: "JAL", own: "jal", via: { capone: 0.75, bilt: 1, citi: 1 }, e: 20000, b: 43000, t: "Books Japan Airlines directly on JAL's website. It's often the fewest points.", x: "JAL adds a fuel surcharge, about $234 each way when last checked. A new JAL account has to wait 7 days before booking, so open yours early. You can only book for yourself and registered family." },
      atmos(30000, 60000, "Books many flights with Japan Airlines, plus Hawaiian's own flights. No fuel surcharges. Hawaiian's price changes by date, so the cheap days matter."),
      { p: "ANA", own: "", via: { amex: 1 }, e: 17500, b: 40000, t: "Books ANA directly. The lowest price is in low season.", x: "ANA adds fuel surcharges, and Amex points take about 2 days to arrive. The seat can disappear while you wait. You can only book for yourself and registered family." }] },
    west: { h: "Cash fares to the West Coast are often low, so check the cash price first. Points are the better deal when fares are high.", o: [
      atmos(12500, 0, "Flies Hawaiian and Alaska. The lowest days start around 12,500 points, but many days run 14,000 to 23,000."),
      aero(12500, 0, "Books many flights with United at a fixed price, when a saver seat is open."), SW, UA] },
    west2: { h: "Cash fares here can be low, so check the cash price first. Points are the better deal when fares are high.", o: [
      atmos(12500, 0, "Flies Hawaiian and Alaska. The lowest days start around 12,500 points, but many days run 14,000 to 23,000."), SW, UA,
      aero(22500, 0, "Books many flights with United at a fixed price, when a saver seat is open.")] },
    mid: { h: "You'll usually connect on the West Coast. A fixed price can save you a lot of points on a route this long.", o: [
      aero(22500, 0, "Books many flights with United at a fixed price, connections included. That's hard to beat on a long trip."), UA, DL,
      atmos(0, 0, "Books Alaska, Hawaiian, and many flights with American. The price changes by date and route."), TURK] },
    east: { h: "This is where a fixed price really pays off. The same trip can cost twice as many points, depending on how you book it.", o: [
      aero(22500, 0, "Books many flights with United at a fixed price, connections included. That's hard to beat for a trip this long."),
      atmos(20000, 0, "Books Alaska, Hawaiian, and many flights with American. The lowest price is 20,000 points, but real prices to New York have run about 26,500 to 41,000."),
      TURK, DL, UA] },
    inter: { h: "Don't transfer bank points for a neighbor island flight unless the fare is unusually high. Cash fares are often low.", o: [
      atmos(4500, 0, "Flies Hawaiian. The lowest days start at 4,500 points, but many run 6,500 to 13,750. Good for Atmos points you already have."),
      { p: "Southwest", own: "southwest", via: { chase: 1, bilt: 1 }, e: 0, b: 0, t: "Starting January 1, 2027, the points price follows the fare. A cheap fare is also a cheap points price." }] },
    korea: { h: "Korean Air flies nonstop from Honolulu. Hawaiian ended its Seoul nonstop in 2025, so most other choices connect in Japan.", o: [
      aero(32500, 55000, "Books many flights with ANA, connecting in Tokyo.", "Asiana left the Star Alliance on December 16, 2026, so Aeroplan points no longer book Asiana."),
      atmos(0, 0, "Books Hawaiian or many flights with Japan Airlines, connecting in Japan. The price depends on the flights and the date."),
      { p: "Flying Blue", own: "flyingblue", via: FB, e: 0, b: 0, t: "Books many flights with Korean Air. The price changes with demand." }, DL] },
    taiwan: { h: "Plan on connecting in Tokyo. Price the two legs separately too, because that can cost fewer points.", o: [
      atmos(37500, 75000, "Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."),
      aero(50000, 85000, "Books many flights with ANA and EVA, connecting in Tokyo.")] },
    sea: { h: "You'll connect in Tokyo or Seoul. Business class can be a very good use of points on a trip this long.", o: [
      atmos(37500, 75000, "Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."),
      aero(50000, 85000, "Books many flights with ANA and other Star Alliance airlines, connecting in Tokyo.")] },
    sea2: { h: "You'll connect in Tokyo, and sometimes once more. Business class can be a very good use of points on a trip this long.", o: [
      atmos(42500, 85000, "Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."),
      aero(50000, 85000, "Books many flights with ANA and Singapore Airlines, connecting in Tokyo.", "A stop past Singapore, like Bali, costs more.")] },
    aus: { h: "Hawaiian flies nonstop from Honolulu to Sydney, and Atmos points can also book many flights with Qantas and Fiji Airways.", o: [
      atmos(37500, 75000, "Books many flights with Qantas or Fiji Airways at this price, and you can add a free stop in Fiji. Hawaiian's own price changes by date."),
      { p: "Qantas", own: "qantas", via: { amex: 1, capone: 1, citi: 1 }, e: 36200, b: 98400, t: "Books Qantas directly.", x: "Qantas adds carrier charges, so the cash part is higher. Prices are for Sydney." }] },
    nz: { h: "Air New Zealand is the main way to go. Hawaiian ended its Auckland flights in 2026, but there's a second way through Fiji.", o: [
      aero(32500, 55000, "Books many flights with Air New Zealand.", "Business class seats are rare. Check well ahead."),
      atmos(30000, 60000, "Books many flights with Fiji Airways, connecting in Fiji.")] },
    fiji: { h: "Fiji is one of the best uses of Atmos points from Hawaii.", o: [atmos(25000, 50000, "Books Fiji Airways, a partner airline.", "Fiji Airways doesn't fly every day, so be flexible with your dates.")] },
    tahiti: { h: "Hawaiian flies nonstop from Honolulu. There aren't many other ways to get there.", o: [atmos(0, 0, "Books Hawaiian's flights. The price changes by date, so the cheap days matter.")] },
    europe: { h: "It's a long trip with at least one stop. Compare one ticket all the way with two tickets: Hawaii to the West Coast, then the West Coast to Europe.", o: [
      atmos(42500, 85000, "One ticket all the way from Honolulu on American, British Airways, and other partner airlines. Prices are for London and Dublin."),
      { p: "Flying Blue", own: "flyingblue", via: FB, e: 0, b: 0, t: "Air France and KLM's program. The price changes with demand, and monthly sales can cut it a lot. Good for the second ticket, from the West Coast to Europe." },
      aero(55000, 0, "Books many flights with United, Lufthansa, and other Star Alliance airlines. This price is for two separate tickets, which often costs less than one.", "With two tickets, leave plenty of time between flights.")] },
    other: { h: "I don't have a written guide for this city yet, but these four steps work for any trip.", o: [] }
  };
  /* city -> region. The names match the shared city list (citypick.js) and the ones members already know. */
  var C = [["Honolulu", "hi"], ["Maui", "hi"], ["Kona", "hi"], ["Kauai", "hi"], ["Hilo", "hi"],
    ["Atlanta", "east"], ["Auckland", "nz"], ["Bali", "sea2"], ["Bangkok", "sea"], ["Boston", "east"], ["Brisbane", "aus"], ["Chicago", "mid"], ["Dallas", "mid"], ["Denver", "mid"], ["Dublin", "europe"], ["Fiji", "fiji"], ["Fukuoka", "japan"],
    ["Houston", "mid"], ["Las Vegas", "west2"], ["London", "europe"], ["Los Angeles area", "west"], ["Manila", "sea"], ["Melbourne", "aus"], ["Miami", "east"], ["Nagoya", "japan"], ["New York (All)", "east"], ["Okinawa", "japan"], ["Orlando", "east"], ["Osaka", "japan"],
    ["Paris", "europe"], ["Phoenix", "west2"], ["Portland", "west"], ["Rome", "europe"], ["Sacramento", "west"], ["Salt Lake City", "mid"], ["San Diego", "west"], ["San Francisco Bay Area", "west"], ["Sapporo", "japan"], ["Seattle", "west"], ["Seoul", "korea"],
    ["Singapore", "sea2"], ["Sydney", "aus"], ["Tahiti", "tahiti"], ["Taipei", "taiwan"], ["Tokyo", "japan"], ["Washington, D.C.", "east"], ["Somewhere else", "other"]];
  var REG = {}; C.forEach(function (c) { REG[c[0]] = c[1]; });
  var BANK = { chase: "Chase", amex: "Amex", capone: "Capital One", citi: "Citi", bilt: "Bilt" };
  var st = { from: "Honolulu", to: "", w: null, asked: 0, tb: null, tbAsked: 0 };

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function n(x) { return Math.round(x).toLocaleString("en-US"); }
  function vals() { var c = window.__hrtComponent; return (c && c._lk) || {}; }
  function regionOf(a, b) { var x = REG[a], y = REG[b]; if (!x || !y) return ""; if (x === "hi" && y === "hi") return a === b ? "" : "inter"; if (x === "hi") return y; if (y === "hi") return x; return "far"; }
  function balances() { var o = {}; ((st.w && st.w.points) || []).forEach(function (p) { if (p.balance > 0 && p.program !== "other") o[p.program] = p.balance; }); return o; }
  function reach(o, bal) { /* program points this member could have, using everything that can go there */
    var t = o.own && bal[o.own] ? bal[o.own] : 0, from = t ? [o.p] : [];
    Object.keys(o.via).forEach(function (k) { if (bal[k]) { t += Math.floor(bal[k] / 1000) * 1000 * o.via[k]; from.push(BANK[k]); } });
    return { t: t, from: from };
  }
  function and(a) { return a.length < 2 ? a.join("") : a.length === 2 ? a[0] + " and " + a[1] : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]; }
  function fit(o, bal, any) {
    var r = reach(o, bal), banks = and(Object.keys(o.via).map(function (k) { return BANK[k]; }));
    if (!any) return "";
    if (!r.t) return '<p class="rg-no">None of the points in your wallet transfer here. It takes ' + esc(banks) + " points.</p>";
    var s = "Your " + esc(and(r.from)) + (r.from.length === 1 && r.from[0] === o.p ? " points: " : " points could make up to ") + "<b>" + n(r.t) + "</b>" + (r.from.length === 1 && r.from[0] === o.p ? "." : " " + esc(o.p) + " points.");
    if (o.b && r.t >= o.b) s += " That could cover business class one way" + (r.t >= o.e * 2 ? ", or economy for " + Math.floor(r.t / o.e) : "") + ".";
    else if (o.e && r.t >= o.e) s += " That could cover economy one way" + (r.t >= o.e * 2 ? " for " + Math.floor(r.t / o.e) : "") + ".";
    else if (o.e) s += " You'd need about " + n(o.e - r.t) + " more for economy one way.";
    else s += " Check today's price to see if that's enough.";
    return '<p class="rg-yes">' + s + "</p>";
  }
  function guide() {
    if (!st.to) return "";
    var key = regionOf(st.from, st.to), v = vals();
    if (!key) return '<p class="rg-p">Pick two different cities.</p>';
    if (key === "far") return '<p class="rg-p">This guide covers trips that start or end in Hawaii. Pick a Hawaii city on one side.</p>';
    var g = R[key], bal = balances(), any = Object.keys(bal).length > 0;
    var opts = g.o.map(function (o, i) { var r = reach(o, bal); return { o: o, s: any ? (o.e && r.t >= o.e ? 2 : r.t ? 1 : 0) : 0, i: i }; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    var h = '<h3 class="rg-h">' + esc(st.from) + " to " + esc(st.to) + '</h3><p class="rg-p">' + esc(g.h) + "</p>";
    h += '<div class="rg-o"><b class="rg-t">Start here: your bank\'s travel portal</b><p class="rg-p">Look up the cash price in Chase, Capital One, or Amex travel first. It\'s the simplest way to book with points, and a paid ticket usually still earns airline points and status. If the fare is low, you may not need to transfer anything.</p></div>';
    if (!any) h += '<p class="rg-add">Add your points balances to see which of these you can book today. <button type="button" data-rg="points">Add my balances</button></p>';
    opts.forEach(function (x, i) {
      var o = x.o, pr = o.e || o.b ? "From about " + [o.e ? n(o.e) + " in economy" : "", o.b ? n(o.b) + " in business" : ""].filter(Boolean).join(", ") + ", one way" : "The price changes with demand";
      h += '<div class="rg-o' + (x.s ? " on" : "") + '"><b class="rg-t">' + (i + 1) + ". " + esc(o.p) + ' points</b><span class="rg-pr">' + pr + '</span><p class="rg-p">' + esc(o.t) + "</p>" +
        '<p class="rg-via"><b>Transfers from:</b> ' + esc(and(Object.keys(o.via).map(function (k) { return BANK[k]; }))) + "</p>" + fit(o, bal, any) + (o.x ? '<p class="rg-x"><b>Watch for:</b> ' + esc(o.x) + "</p>" : "") +
        (o.cal ? '<button type="button" class="rg-l" data-rg="cal">' + (v.calHas ? "Open my Atmos Points Calendar" : "See the Atmos Points Calendar") + " &rsaquo;</button>" : "") + "</div>";
    });
    h += '<div class="rg-o"><b class="rg-t">Before you transfer</b><ol class="rg-ol"><li>Find an open seat first. Transfers can\'t be undone.</li><li>Open the airline account in your own name. It has to match your bank account.</li><li>Price each direction on its own. The best way there and the best way back are often different.</li><li>Check for a transfer bonus. It can cut the points you need.</li></ol></div>';
    h += '<div class="rg-o rg-wf"><b class="rg-t">Want the actual flights?</b><p class="rg-p">This guide shows you the ways to book. Scottie\'s Wayfinder tool finds the open flights on your dates, compares them, and shows you how to book. It can save you 10 to 20 hours of research.</p><button type="button" class="rg-b" data-rg="wf">' + (v.wfHas ? "Start a search" : "See how Wayfinder works") + "</button></div>";
    return h + '<p class="rg-f">Prices are the lowest level, one way, for one person, plus taxes and fees. Last checked in October 2026. They change, and not every flight has open seats, so check before you transfer.</p>';
  }
  function sel(k, val) {
    var o = function (c) { return '<option' + (c[0] === val ? " selected" : "") + ">" + esc(c[0]) + "</option>"; };
    return '<label class="rg-lb">' + (k === "from" ? "From" : "To") + '<select data-rgs="' + k + '">' + (k === "to" ? '<option value="">Pick a city</option>' : "") + C.slice(0, 5).map(o).join("") + "<option disabled>──────────</option>" + C.slice(5).map(o).join("") + "</select></label>";
  }
  function paintRoute(el) { el.innerHTML = '<div class="rg-g">' + sel("from", st.from) + sel("to", st.to) + '</div><div class="rg-out" aria-live="polite">' + guide() + "</div>"; }

  /* ---------- today's transfer bonuses ---------- */
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var PK = { chase: "chase", amex: "amex", "capital-one": "capone", citi: "citi", bilt: "bilt" };
  function held() {
    var o = {}, b = balances(); Object.keys(BANK).forEach(function (k) { if (b[k]) o[k] = 1; });
    ((st.w && st.w.cards) || []).forEach(function (e) { if (e.status === "closed" || e.status === "next") return; var id = e.cardId || "";
      if (/^chase-(sapphire|freedom|ink)/.test(id)) o.chase = 1; if (/^amex-(gold|platinum|green|business-gold|business-platinum)$/.test(id)) o.amex = 1; if (/^capone-/.test(id)) o.capone = 1; if (/^bilt/.test(id)) o.bilt = 1; if (/^citi-strata/.test(id)) o.citi = 1; });
    return o;
  }
  function paintBonus(el) {
    if (!st.tb) { el.innerHTML = '<p class="rg-p">' + (st.tb === false ? "Live bonuses aren't loading right now. Check back shortly." : "Loading today's bonuses...") + "</p>"; return; }
    var today = new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" }), pro = el.getAttribute("data-tier") === "pro", mine = held(), any = Object.keys(mine).length > 0;
    var live = st.tb.filter(function (b) { return b && b.bank && b.partner && +b.bonusPct > 0 && (!b.expiresDate || b.expiresDate >= today); });
    var show = pro ? live : live.filter(function (b) { return mine[PK[b.bank]]; }), more = live.length - show.length;
    var h = show.map(function (b) { var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(b.expiresDate || ""); return '<div class="rg-bo"><span class="rg-pct">+' + esc(b.bonusPct) + '%</span><span><b class="rg-t">' + esc(b.bankName === "American Express" ? "Amex" : b.bankName || b.bank) + " to " + esc(b.partner) + '</b><span class="rg-pr">' + (d ? "Ends " + MON[+d[2] - 1] + " " + +d[3] : "No end date listed") + "</span></span></div>"; }).join("");
    if (!pro && !any) h = '<p class="rg-add">Add your cards or points, and you\'ll see today\'s bonuses for the points you have. <button type="button" data-rg="points">Add my balances</button></p>';
    else if (!show.length) h = '<p class="rg-p">No bonuses today for the points you have.</p>';
    if (!pro && more > 0) h += '<div class="rg-o rg-wf"><b class="rg-t">' + (any ? more + (more === 1 ? " more bonus is" : " more bonuses are") : live.length + (live.length === 1 ? " bonus is" : " bonuses are")) + ' live today</b><p class="rg-p">Pro members see every one, from every bank.</p><button type="button" class="rg-b" data-rg="pro">See what Pro includes</button></div>';
    el.innerHTML = h;
  }

  var CSS = ".rg-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(max-width:560px){.rg-g{grid-template-columns:1fr}}.rg-lb{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:700;color:#1b2430}.rg-lb select{font:inherit;font-size:16px;font-weight:400;padding:10px 12px;border:1px solid #cfc9c1;border-radius:10px;background:#fff;color:#1b2430;min-width:0}" +
    ".rg-out{display:flex;flex-direction:column;gap:12px;margin-top:12px}.rg-out:empty{display:none}.rg-h{margin:0;font:800 22px/1.25 Montserrat,sans-serif;color:#1b2430}.rg-p,.rg-via,.rg-x,.rg-yes,.rg-no,.rg-add,.rg-f{margin:0;font-size:16px;line-height:1.5;color:#3a4452}.rg-o{background:#fff;border:1px solid #e4e0da;border-radius:16px;padding:14px 18px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}.rg-o.on{border-color:#7dbb8f}" +
    ".rg-t{font:800 17px/1.3 Montserrat,sans-serif;color:#1b2430}.rg-pr{display:block;font-size:15px;font-weight:700;color:#0f5c6e}.rg-via,.rg-x{font-size:15px}.rg-yes{background:#e7f4ea;color:#17522a;border-radius:10px;padding:8px 12px;font-size:15.5px}.rg-no{background:#f1f2f4;border-radius:10px;padding:8px 12px;font-size:15px}.rg-add{background:#fdf6ef;border:1px solid #e8915a;border-radius:12px;padding:10px 14px}" +
    ".rg-ol{margin:0;padding-left:20px;font-size:16px;line-height:1.5;color:#3a4452}.rg-f{font-size:13.5px;color:#5a6675}.rg-l,.rg-add button{font:inherit;font-weight:700;color:#a8440f;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}.rg-b{font:inherit;font-size:16px;font-weight:700;color:#a8440f;background:#fdeadd;border:1px solid #f0b48c;border-radius:99px;padding:9px 18px;cursor:pointer}.rg-wf{background:#fdf6ef;border-color:#e8915a}" +
    ".rg-bo{display:flex;gap:14px;align-items:center;background:#fff;border:1px solid #e4e0da;border-radius:14px;padding:12px 16px}.rg-pct{flex:none;background:#fff6dc;color:#7a5300;border:1px solid #ecd08a;font:800 17px/1 Montserrat,sans-serif;padding:7px 10px;border-radius:8px}[data-hrtbonus]{display:flex;flex-direction:column;gap:10px}" +
    "html[data-theme=dark] .rg-o,html[data-theme=dark] .rg-bo{background:#1d2937;border-color:#33445a}html[data-theme=dark] .rg-h,html[data-theme=dark] .rg-t,html[data-theme=dark] .rg-lb{color:#f3f6f9}html[data-theme=dark] .rg-p,html[data-theme=dark] .rg-via,html[data-theme=dark] .rg-x,html[data-theme=dark] .rg-ol,html[data-theme=dark] .rg-f{color:#cdd6e0}html[data-theme=dark] .rg-pr{color:#8fd0de}html[data-theme=dark] .rg-lb select{background:#1d2937;color:#f3f6f9;border-color:#33445a}html[data-theme=dark] .rg-add{background:#2a2420;color:#f3e3d6}html[data-theme=dark] .rg-l,html[data-theme=dark] .rg-add button{color:#f2a057}";
  function each(q, f) { Array.prototype.forEach.call(document.querySelectorAll(q), f); }
  function all() { each("[data-hrtroute]", paintRoute); each("[data-hrtbonus]", paintBonus); }
  function need() { /* load the wallet and bonuses once, only when a guide is on the page */
    var v = vals();
    if (st.asked !== 1 && v.pvReal && window.HRT_WALLET_STORE && window.$memberstackDom) { st.asked = 1; window.HRT_WALLET_STORE.load().then(function (w) { st.w = w; all(); }, function () {}); }
    if (!v.pvReal && /[&#]pts=/.test(location.hash) && !st.w) { var P = []; decodeURIComponent((location.hash.match(/[&#]pts=([^&]*)/) || [])[1] || "").split(",").forEach(function (x) { var a = x.split(":"); if (a[1]) P.push({ program: a[0], balance: +a[1] }); }); st.w = { points: P }; } /* preview: &pts=chase:60000,atmos:20000 */
    if (!st.tbAsked && document.querySelector("[data-hrtbonus]")) { st.tbAsked = 1; var u = "Scottiekobayashi-HRT/hrt-bonuses"; var get = function (x) { return fetch(x, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
      get("https://raw.githubusercontent.com/" + u + "/main/bonuses.json").catch(function () { return get("https://cdn.jsdelivr.net/gh/" + u + "@main/bonuses.json"); }).then(function (d) { st.tb = (d && d.bonuses) || []; all(); }, function () { st.tb = false; all(); }); }
  }
  function check() {
    var hit = false;
    each("[data-hrtroute]", function (el) { if (!el.firstChild) { hit = true; paintRoute(el); } });
    each("[data-hrtbonus]", function (el) { var k = el.getAttribute("data-tier"); if (!el.firstChild || el.__t !== k) { el.__t = k; hit = true; paintBonus(el); } });
    if (hit || (st.asked !== 1 && document.querySelector("[data-hrtroute],[data-hrtbonus]"))) need();
  }
  function boot() {
    var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    document.addEventListener("change", function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute("data-rgs"); if (!k) return; st[k] = e.target.value; need(); each("[data-hrtroute]", paintRoute); var f = document.querySelector('[data-rgs="' + k + '"]'); if (f) f.focus(); });
    document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-rg]"); if (!b) return; var a = b.getAttribute("data-rg"), v = vals(), f = { cal: v.goP_calendar, wf: v.goP_wayfinder, pro: v.goP_pro, points: v.goP_points }[a]; if (f) f(); });
    new MutationObserver(check).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tier"] });
    setInterval(check, 1500); check();
  }
  window.HRT_ROUTES = { cities: C, regions: R, regionOf: regionOf, checked: CK, _st: st, _paint: all };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
