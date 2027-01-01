/* HRT redemption guide by route + live bonus list (Dec 23, 2026, Scottie: open to every member, free and paid).
   <div data-hrtroute></div>  the "from / to" guide. <div data-hrtbonus data-tier="free|pro"></div>  today's transfer bonuses.
   The guide text comes from Scottie's Route Playbook Library (checked 12/8/26) and claude/Ask-Scottie-Playbook-DRAFT-Oct20.md. Points are one way, per person, lowest level.
   Never name a specific credit card here. Say "many flights with" for partner airlines.
   e / b = economy / business points (0 = the price changes with demand). via = which bank points transfer, and how many
   program points one bank point makes. own = the program's own balance in My Wallet. */
(function () {
  "use strict";
  var AC = { chase: 1, amex: 1, capone: 1, bilt: 1 }, ALL = { chase: 1, amex: 1, capone: 1, citi: 1, bilt: 1 };
  var CK = "2026-12"; /* library checked Dec 8, 2026; Air Canada, JAL and ANA charts Oct 2026 */
  /* one way to book: p = whose points, own = that balance in My Wallet, via = banks, t = what it does, x = watch for */
  function W(p, own, via, t, x) { return { p: p, own: own, via: via, t: t, x: x, cal: own === "atmos" }; }
  function atmos(t, x) { return W("Atmos", "atmos", { bilt: 1 }, t, x); }
  function ac(t, x) { return W("Air Canada", "aeroplan", AC, t, x); }
  function ba(t, x) { return W("British Airways", "avios", AC, t, x); }
  function vs(t, x) { return W("Virgin Atlantic", "virgin", ALL, t, x); }
  function af(t) { return W("Air France/KLM", "flyingblue", ALL, 0, 0, t); }
  function ua(t) { return W("United", "united", { chase: 1, bilt: 1 }, t || "United's price changes with demand. Look for the lowest price on united.com."); }
  function dl(t) { return W("Delta", "delta", { amex: 1 }, t || "Delta's price changes with demand. Check a few dates on delta.com before you transfer.", "Amex charges a small fee when you transfer to Delta."); }
  function aa(t) { return W("American", "american", { citi: 1 }, t || "Books American's flights. The price changes by date."); }
  function sw() { return W("Southwest", "southwest", { chase: 1, bilt: 1 }, "The points price follows the cash fare, so a sale fare is also a points sale."); }
  var UA1 = "Books many flights with United at a fixed price, when a saver seat is open. Connections are included.";
  var JALown = W("JAL", "jal", { capone: 0.75, bilt: 1, citi: 1 }, "Books Japan Airlines directly on JAL's website. It's often one of the lowest prices.", "JAL adds a fuel surcharge. A new JAL account has to wait 7 days before booking, so open yours early. You can only book for yourself and registered family.");
  var ANAown = W("ANA", "", { amex: 1 }, "Books ANA directly. The lowest price is in low season.", "ANA adds fuel surcharges, and Amex points take about 2 days to arrive. The seat can disappear while you wait. You can only book for yourself and registered family.");
  var VSANA = vs("Books many flights with ANA, nonstop to Tokyo. It's often the best price for business class.", "You can't book this one online. Find the seat on united.com, then call Virgin Atlantic. ANA adds fuel surcharges.");
  var VSDL = vs("Books many flights with Delta. The price can be very different from Delta's own, so check both.");
  var WC = atmos("Flies Hawaiian and Alaska. The price changes a lot by date, so be flexible if you can.");
  var BAWC = ba("Books many nonstops with Alaska or American.");
  var ACJP = "Books many flights with ANA and United on Air Canada's website. There are no fuel surcharges on ANA.";
  var CASH = "Cash fares here can be low, so check the cash price first. Points are the better deal when fares are high.";
  var LONG = "A fixed price can save you a lot of points on a trip this long, so compare a few ways to book it.";
  var JP2 = "There's no nonstop from Honolulu. Fly to Tokyo or Osaka, then take a short flight. Those short flights usually cost few points.";
  var EU = "It's a long trip with at least one stop. Compare one ticket all the way with two tickets: Hawaii to the West Coast, then the West Coast to Europe.";
  function jp2() { return [JALown, atmos("Books many flights with Japan Airlines, with the connection in Japan. No fuel surcharges."), ba("Books many flights with Japan Airlines. You may need a second, short flight from Tokyo or Osaka."), ac(ACJP)]; }
  var SPLIT = "If you book two separate tickets, leave plenty of time between flights. A missed connection is on you.";
  /* city: n = nonstops from Honolulu ("" = none), h = the short version, o = ways to book (best first), x = good to know.
     Dec 23, 2026: Scottie's Route Playbook Library (33 routes, checked 12/8/26) plus our own. Anything it marked "verify" has no number here. */
  var G = {
    "Tokyo": { n: "Japan Airlines, ANA, Hawaiian, Delta, and ZIPAIR", h: "Hawaii to Tokyo is one of the best uses of points, and you have lots of ways to book it.", o: [VSANA, atmos("Books many flights with Japan Airlines, plus Hawaiian's own flights to Haneda. No fuel surcharges. Hawaiian's price changes by date."), JALown, ba("Books many flights with Japan Airlines, nonstop."), ac(ACJP), ANAown, ua("Books many flights with ANA. Easy to book online, but it usually takes more points."), dl()], x: "Airlines release only a few award seats on each flight. Spring break, cherry blossom season, Golden Week, and New Year's are the hardest. Business class for 3 or more on one flight is rare, so families often split up." },
    "Osaka": { n: "Japan Airlines and Hawaiian", h: "You have several good ways to book Osaka nonstop.", o: [JALown, atmos("Books many flights with Japan Airlines, plus Hawaiian's own flights. No fuel surcharges. Hawaiian's price changes by date."), ba("Books many flights with Japan Airlines, nonstop."), ac("Books many flights with ANA, connecting in Tokyo. There are no fuel surcharges on ANA.")], x: "There are fewer seats each day than to Tokyo. Flying into Tokyo and taking the train is a good backup." },
    "Nagoya": { n: "Japan Airlines", h: "Japan Airlines is the only nonstop, so book early.", o: [JALown, atmos("Books many flights with Japan Airlines. No fuel surcharges."), ba("Books many flights with Japan Airlines, nonstop."), ac("Books many flights with ANA, connecting in Tokyo.")], x: "With about one flight a day, award seats are scarce." },
    "Fukuoka": { n: "", h: JP2, o: jp2(), x: "The bullet train from Osaka takes about 2.5 hours and makes a good backup. " + SPLIT },
    "Okinawa": { n: "", h: JP2, o: jp2(), x: "Okinawa is popular with travelers in Japan, so holiday weeks fill up fast. " + SPLIT },
    "Sapporo": { n: "", h: JP2, o: jp2(), x: SPLIT },
    "Seoul": { n: "Korean Air and Air Premia", h: "Korean Air is the main nonstop you can book with points. Hawaiian ended its Seoul nonstop in 2025.", o: [af("Books many flights with Korean Air. The price changes with demand."), dl("Books many flights with Korean Air. The price changes with demand."), vs("Books many flights with Korean Air. Check the price before you transfer."), ac("Books many flights with ANA, connecting in Tokyo."), atmos("Books many flights with Japan Airlines, connecting in Tokyo.")], x: "Asiana left the Star Alliance on December 16, 2026, so United and Air Canada points no longer book it." },
    "Manila": { n: "Philippine Airlines", h: "Philippine Airlines flies nonstop, and Atmos points can book it.", o: [atmos("Books many flights with Philippine Airlines, nonstop. Business class has often had 5 or more seats open, so it can work for families."), W("Qatar Airways", "", { capone: 1, amex: 1, citi: 1, bilt: 1 }, "Books many flights with Philippine Airlines. Check the price before you transfer.", "Fuel surcharges apply."), ac("Books many flights with ANA, connecting in Tokyo.")], x: "After you book with Atmos, your trip may say \"Coach A.\" That's business class. Pick your seat on Philippine Airlines' website." },
    "Taipei": { n: "", h: "There's no nonstop from Honolulu, so plan on connecting in Tokyo or Seoul.", o: [atmos("Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."), ac("Books many flights with ANA and EVA, connecting in Tokyo."), ua("Books flights through Tokyo or San Francisco. The price changes with demand.")], x: "Two airlines can mean two tickets. Price the whole trip before you transfer. " + SPLIT },
    "Bangkok": { n: "", h: "You'll connect in Tokyo or Seoul. Business class can be a very good use of points on a trip this long.", o: [atmos("Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."), ac("Books many flights with ANA and other partner airlines, connecting in Tokyo.")] },
    "Singapore": { n: "", h: "You'll connect in Tokyo. Business class can be a very good use of points on a trip this long.", o: [atmos("Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."), ac("Books many flights with ANA and Singapore Airlines, connecting in Tokyo.")] },
    "Bali": { n: "", h: "You'll connect in Tokyo, and sometimes once more.", o: [atmos("Books many flights with Japan Airlines, connecting in Tokyo. No fuel surcharges."), ac("Books many flights with ANA and Singapore Airlines, connecting in Tokyo and Singapore.")] },
    "Sydney": { n: "Hawaiian and Qantas", h: "Two airlines fly nonstop, and Atmos points can book both.", o: [atmos("Books Hawaiian's flights and many flights with Qantas. Business class costs a lot more, and the price changes by date."), W("Qantas", "qantas", { amex: 1, capone: 1, citi: 1 }, "Books Qantas directly. Business class takes a lot more points.", "Qantas adds carrier charges, so the cash part is higher."), ac("Books many flights with Air New Zealand, connecting in Auckland.")], x: "Business class award seats are scarce. Australian school holidays fill flights fast." },
    "Brisbane": { n: "", h: "There's no nonstop from Honolulu right now. Most trips connect in Sydney.", o: [atmos("Books many flights with Qantas or Fiji Airways."), W("Qantas", "qantas", { amex: 1, capone: 1, citi: 1 }, "Books Qantas directly.", "Qantas adds carrier charges, so the cash part is higher.")] },
    "Melbourne": { n: "", h: "There's no nonstop from Honolulu right now. Most trips connect in Sydney.", o: [atmos("Books many flights with Qantas or Fiji Airways."), W("Qantas", "qantas", { amex: 1, capone: 1, citi: 1 }, "Books Qantas directly.", "Qantas adds carrier charges, so the cash part is higher.")] },
    "Auckland": { n: "Air New Zealand", h: "Air New Zealand is the main way to go. Hawaiian ended its Auckland flights in 2026, but there's a second way through Fiji.", o: [ac("Books many flights with Air New Zealand, nonstop."), ua("Books many flights with Air New Zealand. The price changes with demand."), atmos("Books many flights with Fiji Airways, connecting in Fiji.")], x: "Air New Zealand opens very few business class seats. Check well ahead." },
    "Fiji": { n: "Fiji Airways", h: "Fiji is one of the best uses of Atmos points from Hawaii.", o: [atmos("Books many flights with Fiji Airways.")], x: "Fiji Airways doesn't fly every day, so be flexible with your dates." },
    "Tahiti": { n: "Hawaiian", h: "Hawaiian flies nonstop. There aren't many other ways to get there.", o: [atmos("Books Hawaiian's flights. The price changes by date, so the cheap days matter.")], x: "There are only 1 or 2 flights a week. Book as soon as seats open." },
    "Los Angeles area": { n: "Hawaiian, Alaska, United, American, Delta, and Southwest", h: CASH, o: [WC, BAWC, ac(UA1), sw(), ua(), aa(), dl()], x: "First class on most of these planes isn't lie-flat. If that matters to you, look for one of the bigger planes." },
    "San Francisco Bay Area": { n: "Hawaiian, Alaska, United, and Southwest", h: CASH, o: [WC, ac(UA1), ua("United has the most flights to San Francisco. The price changes with demand."), sw(), BAWC] },
    "Las Vegas": { n: "Hawaiian and Southwest", h: CASH, o: [WC, sw(), ac(UA1), ua("You'd connect on the West Coast. The price changes with demand.")] },
    "Seattle": { n: "Alaska, Hawaiian, and Delta", h: CASH, o: [WC, BAWC, ac(UA1), dl()] },
    "San Diego": { n: "Alaska, Hawaiian, and Southwest", h: CASH, o: [WC, BAWC, sw()] },
    "Portland": { n: "Alaska and Hawaiian", h: CASH, o: [WC, BAWC] },
    "Phoenix": { n: "American, Hawaiian, and Southwest", h: CASH, o: [WC, sw(), aa(), ba("Books many flights with American. The price goes by distance.")] },
    "Sacramento": { n: "Alaska, Hawaiian, and Southwest", h: CASH, o: [WC, BAWC, sw()] },
    "Denver": { n: "United", h: LONG, o: [ac(UA1), ua(), atmos("Books Alaska and Hawaiian, connecting on the West Coast.")] },
    "Dallas": { n: "American", h: LONG, o: [aa("Books American's nonstop. The price changes by date."), atmos("Books many flights with American. The price changes by date."), ba("Books many flights with American. The price goes by distance, so it's higher than the West Coast."), ac(UA1)], x: "Some of American's flights have lie-flat seats." },
    "Houston": { n: "United", h: LONG, o: [ac(UA1), ua()] },
    "Chicago": { n: "United", h: LONG, o: [ac(UA1), ua(), atmos("Books Alaska, Hawaiian, and many flights with American, usually with a stop.")] },
    "Salt Lake City": { n: null, h: LONG, o: [dl(), VSDL, ac(UA1)] },
    "New York (All)": { n: "Hawaiian and Delta to JFK, and United to Newark", h: "This is where the way you book really matters. The same trip can cost twice as many points.", o: [ac(UA1), atmos("Books Hawaiian's nonstop to JFK. The price changes a lot by date."), ua("Books United's nonstop to Newark. The price changes with demand."), VSDL, dl()], x: "It's an 11-hour flight, so a lie-flat seat is worth a look. Hawaiian and United have them on their bigger planes." },
    "Boston": { n: "Delta", h: "Delta's nonstop came back on December 19, 2026.", o: [dl(), VSDL, ac(UA1), atmos("Books Alaska and Hawaiian, connecting on the West Coast.")], x: "Delta doesn't fly this nonstop every day in the winter." },
    "Atlanta": { n: "Delta", h: LONG, o: [dl(), VSDL, af("Books many flights with Delta. The price changes with demand."), ac(UA1)] },
    "Washington, D.C.": { n: null, h: LONG, o: [ac(UA1), ua(), atmos("Books Alaska, Hawaiian, and many flights with American, with a stop.")] },
    "Orlando": { n: "", h: "There's no nonstop from Honolulu. You'll connect on the West Coast or in a city like Dallas, Houston, Denver, or Atlanta.", o: [ac(UA1), ua(), aa("Books American's flights through Dallas or Phoenix."), dl("Books Delta's flights through Atlanta. The price changes with demand."), sw(), atmos("Books Alaska, Hawaiian, and many flights with American.")], x: "Going to Disney with the family? Look for flights with 4 or more award seats, and start early." },
    "Miami": { n: "", h: "There's no nonstop from Honolulu, so plan on at least one stop.", o: [ac(UA1), aa("Books American's flights through Dallas or the West Coast."), atmos("Books Alaska, Hawaiian, and many flights with American."), dl()] },
    "Vancouver": { n: "Air Canada and WestJet", h: "Air Canada flies nonstop, and three of the big banks transfer to it.", o: [ac("Books Air Canada's own nonstop. Check the price for your dates."), atmos("Books Alaska and Hawaiian, connecting in Seattle."), ba("Books many flights with Alaska, connecting in Seattle.")] },
    "London": { n: "", h: EU, o: [atmos("One ticket all the way from Honolulu on American, British Airways, and other partner airlines."), vs("Books Virgin Atlantic's flights from Los Angeles, San Francisco, or Seattle."), af("Books Air France and KLM. The price changes with demand, and monthly sales can cut it a lot."), ua(), ba("Books British Airways' own flights.", "British Airways adds big surcharges in business class.")], x: SPLIT },
    "Dublin": { n: "", h: EU, o: [atmos("One ticket all the way from Honolulu on American and other partner airlines."), af("Books Air France and KLM. The price changes with demand, and monthly sales can cut it a lot."), ua()], x: SPLIT },
    "Paris": { n: "", h: EU, o: [af("Books Air France directly, often for the fewest points. The price changes with demand, and monthly sales can cut it a lot."), ac("Books many flights with United, Lufthansa, and other partner airlines. It often costs less as two separate tickets."), atmos("Books partner airlines like American and British Airways. The price goes by the route."), ua("Books United's flights through San Francisco, Denver, or Newark.")], x: SPLIT },
    "Rome": { n: "", h: EU, o: [af("Books Air France and KLM. The price changes with demand, and monthly sales can cut it a lot."), ac("Books many flights with United, Lufthansa, and other partner airlines. It often costs less as two separate tickets."), atmos("Books partner airlines like American and British Airways. The price goes by the route."), ua()], x: SPLIT },
    "Neighbor islands": { n: "Hawaiian, Southwest, and Mokulele (it depends on the island)", h: "Don't transfer bank points for a neighbor island flight unless the fare is unusually high. Cash fares are often low.", o: [atmos("Flies Hawaiian. The price changes by date. Good for Atmos points you already have."), sw()] },
    "Somewhere else": { n: null, h: "I don't have a written guide for this city yet, but these steps work for any trip.", o: [] }
  };
  /* the city list: Hawaii first, then A to Z */
  var C = [["Honolulu", "hi"], ["Maui", "hi"], ["Kona", "hi"], ["Kauai", "hi"], ["Hilo", "hi"]].concat(Object.keys(G).filter(function (c) { return !/^(Neighbor islands|Somewhere else)$/.test(c); }).sort().map(function (c) { return [c, c]; }), [["Somewhere else", "Somewhere else"]]);
  var REG = {}; C.forEach(function (c) { REG[c[0]] = c[1]; });
  var BANK = { chase: "Chase", amex: "Amex", capone: "Capital One", citi: "Citi", bilt: "Bilt" };
  var st = { from: "Honolulu", to: "", w: null, asked: 0, tb: null, tbAsked: 0 };

  /* Start from the member's home airport (My Stuff), until they pick a city themselves */
  function fromHome(h) { if (h && REG[h] && !st.to && st.home !== h) { st.home = h; st.from = h; } }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function n(x) { return Math.round(x).toLocaleString("en-US"); }
  function vals() { var c = window.__hrtComponent; return (c && c._lk) || {}; }
  function regionOf(a, b) { var x = REG[a], y = REG[b]; if (!x || !y) return ""; if (x === "hi" && y === "hi") return a === b ? "" : "Neighbor islands"; if (x === "hi") return y; if (y === "hi") return x; return "far"; }
  function balances() { var o = {}; ((st.w && st.w.points) || []).forEach(function (p) { if (p.balance > 0 && p.program !== "other") o[p.program] = p.balance; }); return o; }
  function reach(o, bal) { /* program points this member could have, using everything that can go there */
    var t = o.own && bal[o.own] ? bal[o.own] : 0, from = t ? [o.p] : [];
    Object.keys(o.via).forEach(function (k) { if (bal[k]) { t += Math.floor(bal[k] / 1000) * 1000 * o.via[k]; from.push(BANK[k]); } });
    return { t: t, from: from };
  }
  function and(a) { return a.length < 2 ? a.join("") : a.length === 2 ? a[0] + " and " + a[1] : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]; }
  /* Scottie doesn't recommend Bilt, so it only shows for members who already hold Bilt points */
  var SITE = { "Atmos": "alaskaair.com", "Air Canada": "aircanada.com", "British Airways": "britishairways.com", "Virgin Atlantic": "virginatlantic.com", "Air France/KLM": "airfrance.us", "United": "united.com", "Delta": "delta.com", "American": "aa.com", "Southwest": "southwest.com", "JAL": "jal.co.jp", "ANA": "ana.co.jp", "Qantas": "qantas.com", "Qatar Airways": "qatarairways.com" };
  function bankNames(o, bal) { return Object.keys(o.via).filter(function (k) { return k !== "bilt" || bal.bilt; }).map(function (k) { return BANK[k]; }); }
  function fit(o, bal, any) {
    var r = reach(o, bal), banks = and(bankNames(o, bal));
    if (!any) return "";
    if (!r.t) return '<p class="rg-no">' + (banks ? "None of the points in your wallet transfer here. If you had " + esc(banks) + " points, you could also book it this way." : "You don't have Atmos points in your wallet yet. They come from flying Hawaiian or Alaska, and from Atmos cards.") + "</p>";
    var s = "Your " + esc(and(r.from)) + (r.from.length === 1 && r.from[0] === o.p ? " points: " : " points could make up to ") + "<b>" + n(r.t) + "</b>" + (r.from.length === 1 && r.from[0] === o.p ? "." : " " + esc(o.p) + " points.");
    return '<p class="rg-yes">' + s + "</p>";
  }
  function guide() {
    if (!st.to) return "";
    var key = regionOf(st.from, st.to), v = vals();
    if (!key) return '<p class="rg-p">Pick two different cities.</p>';
    if (key === "far") return '<p class="rg-p">This guide covers trips that start or end in Hawaii. Pick a Hawaii city on one side.</p>';
    var g = G[key], bal = balances(), any = Object.keys(bal).length > 0;
    var opts = g.o.map(function (o, i) { var r = reach(o, bal); return { o: o, s: any && r.t ? 1 : 0, i: i }; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    var h = '<h3 class="rg-h">' + esc(st.from) + " to " + esc(st.to) + '</h3>' + (g.n ? '<p class="rg-via"><b>' + (key === "Neighbor islands" ? "Who flies it: " : "Nonstop from Honolulu: ") + "</b>" + esc(g.n) + "</p>" : "") + '<p class="rg-p">' + esc(g.h) + "</p>";
    h += '<div class="rg-o"><b class="rg-t">Start here: your bank\'s travel portal</b><p class="rg-p">Look up the cash price in Chase, Capital One, or Amex travel first. It\'s the simplest way to book with points, and a paid ticket usually still earns airline points and status. If the fare is low, you may not need to transfer anything.</p></div>';
    if (!any) h += '<p class="rg-add">Add your points balances to see which of these you can book today. <button type="button" data-rg="points">Add my balances</button></p>';
    var card = function (x, i) {
      var o = x.o, bk = bankNames(o, bal);
      return '<div class="rg-o' + (x.s ? " on" : "") + '"><b class="rg-t">' + (i + 1) + ". " + esc(o.p) + ' points</b><p class="rg-p">' + esc(o.t) + "</p>" +
        '<p class="rg-via">' + (bk.length ? "<b>Transfers from:</b> " + esc(and(bk)) : "<b>Where they come from:</b> flying Hawaiian or Alaska, and Atmos cards") + "</p>" + '<p class="rg-via"><b>See the price:</b> <a href="https://www.' + SITE[o.p] + '" target="_blank" rel="noopener">' + SITE[o.p] + "</a></p>" + fit(o, bal, any) + (o.x ? '<p class="rg-x"><b>Watch for:</b> ' + esc(o.x) + "</p>" : "") +
        (o.cal ? '<button type="button" class="rg-l" data-rg="cal">' + (v.calHas ? "Open my Atmos Points Calendar" : "See the Atmos Points Calendar") + " &rsaquo;</button>" : "") + "</div>";
    };
    h += opts.slice(0, 4).map(card).join("");
    if (opts.length > 4) h += '<details class="rg-more"><summary>' + (opts.length - 4) + (opts.length === 5 ? " more way" : " more ways") + " to book it</summary>" + opts.slice(4).map(function (x, i) { return card(x, i + 4); }).join("") + "</details>";
    if (g.x) h += '<div class="rg-o"><b class="rg-t">Good to know</b><p class="rg-p">' + esc(g.x) + "</p></div>";
    h += '<div class="rg-o"><b class="rg-t">How many points will it take?</b><p class="rg-p">It depends on when you fly. The same seat can cost a lot more on one day than the next. To find the approximate or exact price, go to the websites named above, search your dates, and choose to pay with points or miles. If you can move your trip by a few days, check those dates too.</p></div>';
    h += '<div class="rg-o"><b class="rg-t">Before you transfer</b><ol class="rg-ol"><li>Find an open seat first. Transfers can\'t be undone.</li><li>Look early. Many airlines open award seats about 330 to 360 days before the flight.</li><li>Open the airline account in your own name. It has to match your bank account.</li><li>Price each direction on its own. The best way there and the best way back are often different.</li><li>Check for a transfer bonus. It can cut the points you need.</li></ol></div>';
    h += '<div class="rg-o rg-wf"><b class="rg-t">Want the actual flights?</b><p class="rg-p">This guide shows you the ways to book. Scottie\'s Wayfinder tool finds the open flights on your dates, compares them, and shows you how to book. Often saves 10 to 20 hours of research, and you book with more confidence.</p><button type="button" class="rg-b" data-rg="wf">' + (v.wfHas ? "Search a route" : "See how Wayfinder works") + "</button></div>";
    return h + '<p class="rg-f">Airlines change their routes, partners, and prices. Last checked in December 2026. Always check the airline before you transfer.</p>';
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
    var today = new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Honolulu" }), pro = true, mine = held(), any = Object.keys(mine).length > 0;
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
    ".rg-more>summary{cursor:pointer;font-weight:700;color:#a8440f;padding:6px 2px;font-size:16px}.rg-more .rg-o{margin-top:12px}html[data-theme=dark] .rg-more>summary{color:#f2a057}html[data-theme=dark] .rg-o,html[data-theme=dark] .rg-bo{background:#1d2937;border-color:#33445a}html[data-theme=dark] .rg-h,html[data-theme=dark] .rg-t,html[data-theme=dark] .rg-lb{color:#f3f6f9}html[data-theme=dark] .rg-p,html[data-theme=dark] .rg-via,html[data-theme=dark] .rg-x,html[data-theme=dark] .rg-ol,html[data-theme=dark] .rg-f{color:#cdd6e0}html[data-theme=dark] .rg-pr{color:#8fd0de}html[data-theme=dark] .rg-lb select{background:#1d2937;color:#f3f6f9;border-color:#33445a}html[data-theme=dark] .rg-add{background:#2a2420;color:#f3e3d6}html[data-theme=dark] .rg-l,html[data-theme=dark] .rg-add button{color:#f2a057}";
  function each(q, f) { Array.prototype.forEach.call(document.querySelectorAll(q), f); }
  function all() { each("[data-hrtroute]", paintRoute); each("[data-hrtbonus]", paintBonus); }
  function need() { /* load the wallet and bonuses once, only when a guide is on the page */
    var v = vals();
    fromHome(window.HRT_HOME_CITY);
    if (st.asked !== 1 && v.pvReal && window.HRT_WALLET_STORE && window.$memberstackDom) { st.asked = 1; window.HRT_WALLET_STORE.load().then(function (w) { st.w = w; fromHome(w && w.profile && w.profile.home); all(); }, function () {}); }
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
  window.HRT_ROUTES = { cities: C, guides: G, regionOf: regionOf, checked: CK, _st: st, _paint: all };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
