/* HRT side wall (Dec 21, 2026, Scottie): tiles in the right sidebar that travel from low to high.
   Every other tile is a deal; the tiles in between tell people something useful or show a tool.
   - Up / down buttons bring back tiles that went by, or bring in the next one.
   - Pause, and 1x / 2x / 3x speed (remembered per browser, same idea as the old deal wall).
   - Hovering or tabbing into a tile holds it still. Drag with a mouse to reposition.
   - The page still scrolls normally over the wall (it never traps the wheel or a finger).
   Deals come from the page (component value sw_deals), so they match the rest of the dashboard.
   Bonuses come from the live hrt-bonuses feed. Edit the words in TIPS, FAQS, and promos() below.
   Dec 22: calmer tiles (no giant numbers). Teal = how to redeem, blue = transfer bonus, olive = earn, brown = coaching,
   eggplant = tools, slate = FAQs. Five tips and four FAQs show each day, so members never see the whole list in one place (Scottie). */
(function () {
  "use strict";
  var PX = [22, 44, 66];                 /* pixels per second at 1x, 2x, 3x */
  var GAP = 30, KEY = "hrt_sw_speed";
  var TB = ["https://raw.githubusercontent.com/Scottiekobayashi-HRT/hrt-bonuses/main/bonuses.json", "https://cdn.jsdelivr.net/gh/Scottiekobayashi-HRT/hrt-bonuses@main/bonuses.json"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var ASK_WF = "Hey Scottie, I want to fly from Honolulu to Paris on May 12 in business. I have 180,000 Chase points and 110,000 Atmos points.";
  var ASK_HW = "Hey Scottie, I'm at the hardware store. Which card gets me the most points?";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function vals() { var c = window.__hrtComponent; return (c && c._lk) || {}; }
  function hiToday() { return new Date(Date.now() - 10 * 3600e3).toISOString().slice(0, 10); }
  function call(name) { var f = vals()[name]; if (typeof f === "function") f({ preventDefault: function () {} }); }
  function scrollToEl(sel) {
    var n = 0;
    (function go() {
      var el = document.querySelector(sel);
      if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      if (n++ < 40) setTimeout(go, 100);
    })();
  }
  function top0() { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); } }

  /* Where each tile goes */
  var GO = {
    calendar: function () { try { sessionStorage.removeItem("hrtCalWhy"); } catch (e) {} call("goP_calendar"); top0(); },
    wayfinder: function () { call("goP_wayfinder"); top0(); },
    coach: function () { call("goCoach"); top0(); },
    bonuses: function () { call("n2h_deals"); scrollToEl('[aria-label="Live transfer bonuses"]'); },
    strengths: function () { call("n2h_build"); scrollToEl('[aria-label="Card strengths"]'); },
    pro: function () { call("goPro"); top0(); },
    nextcard: function () { call("sb_build_0"); top0(); },
    fee: function () { call("sb_cards_2"); top0(); },
    stay: function () { call("goP_stay"); top0(); },
    lounges: function () { call("goP_lounges"); top0(); },
    redeem: function () { call("n2h_redeem"); scrollToEl('[aria-label="Quick start guide"]'); }
  };

  var bonus = null; /* the bonus on the tile: Chase to Virgin Atlantic while it's running, else the biggest Chase / Capital One / Amex one */
  function pickBonus(list) {
    var t = hiToday(), MAJ = { chase: 1, amex: 1, "capital-one": 1 };
    var live = (list || []).filter(function (b) { return b && MAJ[b.bank] && b.partner && +b.bonusPct > 0 && (!b.expiresDate || b.expiresDate >= t); });
    live.sort(function (a, b) { return b.bonusPct - a.bonusPct; });
    return live.filter(function (b) { return b.bank === "chase" && /virgin/i.test(b.partner); })[0] || live[0] || null;
  }
  function loadBonus(done) {
    var get = function (u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
    get(TB[0] + "?t=" + Date.now()).catch(function () { return get(TB[1]); })
      .then(function (d) { bonus = pickBonus(d && d.bonuses); done(); }).catch(function () {});
  }

  /* A little calendar that fills itself in. Prices are a sample of Honolulu to Seattle. */
  var CAL = [20, 17.5, 15, 15, 15, 17.5, 20, 20, 17.5, 15, 15, 15, 17.5, 25, 20, 17.5, 15, 15, 15, 20, 25];
  function calArt() {
    return '<span class="sw-cal" aria-hidden="true"><span class="sw-calh"><b>HNL &rarr; SEA</b><i>Sample</i></span><span class="sw-calg">' + CAL.map(function (p, i) {
      return '<span class="' + (p <= 15 ? "g" : p <= 20 ? "y" : "r") + '" style="animation-delay:' + (i * 0.11).toFixed(2) + 's"><b>' + (i + 7) + "</b>" + p + "k</span>";
    }).join("") + "</span></span>";
  }
  function bubble(kind) { return '<span class="sw-chat" aria-hidden="true"><span class="sw-me"><span data-type="' + kind + '"></span><i class="sw-caret"></i></span><span class="sw-ans"><i></i><i></i><i></i></span></span>'; }

  var AVIOS = "Chase, Amex, and Capital One points all transfer to British Airways.";
  /* Tips. Each opens its own small window: the tip, a little more help, then the tool or service that helps with it.
     [title, small line on the tile, the explanation, pain, fix, where the button goes] */
  var TIPS = [
    ["Find the open seat first. Then transfer your points.", "", "Transfers only go one way. Once your points reach the airline, your bank can't take them back. Find a real open seat on the airline's website, transfer your points, and book it right away, because seats can disappear.", "Not sure how to find an open seat?", "Scottie's Wayfinder finds your flights and shows you how to book them, step by step.", "wayfinder"],
    ["Look for a transfer bonus before you transfer your points.", "10,000 points can become 12,000 or more.", "Banks run transfer bonuses from time to time. With a 20% bonus, 10,000 points become 12,000. Every bonus has an end date, and you still want to find your seat before you transfer.", "Is there a bonus on your points right now?", "See the transfer bonuses running today and when each one ends.", "bonuses"],
    ["Be flexible by a day or two.", "The same flight can cost thousands fewer points.", "Award prices can change from one day to the next, even on the same route. Before you book, check a few days on each side of your date.", "Checking one day at a time gets old fast.", "Scottie's Atmos Points Calendar shows the points price for each day, so the cheaper days stand out.", "calendar"],
    ["Many airlines open award seats about 11 months ahead.", "Start looking early.", "Seats on popular trips can go quickly once they open. If you already know your dates, start looking about 11 months before you fly.", "Want to see that far ahead?", "Scottie's Atmos Points Calendar goes out 330 days for subscribers.", "calendar"],
    ["Flying with family? You may need to split up.", "Airlines often release a limited number of award seats per flight.", "Business class is usually even tighter. Families often book two people on one flight and two on another, or put some of the group in a different cabin.", "Do you have enough points for everyone?", "Coaching helps you plan which card to open and when, so your points add up in time for the trip.", "coach"],
    ["Your Atmos points can also book many Japan Airlines flights.", "", "Japan Airlines is an Atmos partner. Search on the Atmos website with points turned on, and look for flights operated by Japan Airlines.", "Is Atmos the best way to pay for that seat?", "Scottie's Wayfinder compares your points side by side and shows you your best options.", "wayfinder"],
    ["You can book many ANA flights to Tokyo on United's website.", "Use your Chase points.", "United and ANA are partners, and Chase points transfer to United. Search on United's website with miles turned on, look for flights operated by ANA, and find your seat before you transfer.", "Which date has an open seat?", "Give Scottie's Wayfinder your date, and it finds the flights your points can book.", "wayfinder"],
    ["Aeroplan, Air Canada's program, can book many United flights.", "Chase, Amex, and Capital One points all transfer there.", "The same United flight can cost a different number of points at Aeroplan than at United. Check both before you transfer anything.", "Two programs, one flight. Which costs less?", "Scottie's Wayfinder compares them for you and shows you how to book the one you choose.", "wayfinder"],
    ["British Airways points can book many Alaska and Hawaiian flights.", AVIOS, AVIOS + " Compare the price with Atmos for the same flight. Sometimes one is much lower than the other.", "What does that flight cost with Atmos points?", "Scottie's Atmos Points Calendar shows you, day by day.", "calendar"],
    ["You can book many Qantas flights on the British Airways website.", AVIOS, "Qantas and British Airways are partners. " + AVIOS + " Search on the British Airways website, and find your seat before you transfer.", "Dreaming about Australia?", "Scottie's Wayfinder finds the flights your points can book and shows you how to book them.", "wayfinder"],
    ["Capital One miles can transfer to Japan Airlines.", "1,000 miles become 750.", "Plan for the math. 40,000 Capital One miles become 30,000 Japan Airlines miles. Check the price on the Japan Airlines website first, so you know how many to transfer.", "Is that the best use of your miles?", "Scottie's Wayfinder checks what your miles can book and compares your options.", "wayfinder"],
    ["Fly Southwest? Did you know Chase points transfer to Southwest?", "", "They transfer 1 to 1, so 10,000 Chase points become 10,000 Southwest points. Southwest's points prices usually follow the cash price. When the fare goes on sale, you need fewer points.", "Running low on Chase points?", "It may be time for your next card. Coaching helps you choose which card and when to apply.", "coach"],
    ["Did you know you can book many Delta flights on the Virgin Atlantic website?", "", "Delta and Virgin Atlantic are partners, and both Chase and Amex points transfer to Virgin Atlantic. The price can be very different from Delta's own, so check both.", "Which one costs less for your trip?", "Scottie's Wayfinder compares them for you and shows you how to book.", "wayfinder"],
    ["Fewest points? Shortest trip? Fewest stops? No red-eyes?", "How to choose your award flight.", "Decide which one matters most before you compare. A flight that saves 2,000 points but takes 10 hours longer may not be worth it to you.", "Want to see your options side by side?", "Scottie's Wayfinder shows your best few flights with the points, total time, and stops for each.", "wayfinder"]
  ];
  var FAQU = "https://www.hawaiirewardtravel.com/faq/";
  /* The first 12 picks from the FAQ bank on /v2/tiles.html, until Scottie narrows it down */
  var FAQS = [
    ["Is cash back costing you a vacation?", "cash-back-vs-travel-rewards"],
    ["Great credit, and they still said no?", "why-denied-good-credit"],
    ["Breaking up with a credit card? There's a right way.", "canceling-and-downgrading"],
    ["Flight delayed overnight? Your card might pay for the hotel.", "trip-insurance"],
    ["Will a new card hurt your credit score?", "hard-inquiries-and-credit-score"],
    ["What's yours is mine. Does that go for points?", "sharing-points-with-spouse"],
    ["Sell on eBay? Drive for Uber? You might qualify for a business card.", "business-card-but-no-business"],
    ["Some points are stuck with one airline. Are yours?", "branded-vs-transferable"],
    ["Do you have to spend more to earn more?", "extra-spending-to-hit-bonus"],
    ["Is your credit locked? It should be.", "credit-freezes"],
    ["3x at restaurants, or one welcome bonus? Guess which wins.", "welcome-bonuses-vs-categories"],
    ["Are your points sitting in the wrong account?", "combining-your-points"]
  ];
  function dayNo() { return Math.floor((Date.now() - 10 * 3600e3) / 864e5); } /* changes at midnight in Hawaii */
  function todays(list, k, out) { var n = list.length, st = (dayNo() * k) % n; for (var i = 0; i < k; i++) out.push((st + i) % n); return out; }

  function promos() {
    var v = vals(), hasCal = !!v.calHas, hasWf = !!v.wfHas, free = !!v.isFreeOnly;
    var face = '<img src="./img/scottie-cutout.png" alt="" draggable="false">';
    var tips = todays(TIPS, 5, []).map(function (i) { return { cls: "sw-teal", go: "tip:" + i, k: "How to redeem, tip #" + (i + 1), t: TIPS[i][0], s: TIPS[i][1], c: "Read the tip" }; });
    var faqs = todays(FAQS, 4, []).map(function (i) { return { cls: "sw-slate", go: "faq:" + FAQS[i][1], k: "Good question", t: FAQS[i][0], c: "Read the answer" }; });
    var earn = [
      { cls: "sw-olive", go: "strengths", k: "Earn points thru spending", art: bubble("hw"), t: "Which card for which purchase will earn the most points?", c: "Show me" },
      { cls: "sw-olive", go: "faq:trip-insurance", k: "Earn points thru spending", t: "Booking a flight? Use a card that protects your trip.", s: "Some cards cover delays and lost bags. Some don't.", c: "Show me" },
      { cls: "sw-olive", go: "strengths", k: "Earn points thru spending", t: "Going to Japan? Bring a card with no foreign transaction fee.", c: "Show me" }];
    var coach = [];
    if (free) coach.push({ cls: "sw-umber sw-face", go: "coach", k: "Coaching", art: face, t: "Is it time for your next card? Which one?", c: "Free coaching for 6 months" });
    /* sample reminders: Pro preview only, until real member dates are connected */
    if (v.sdSample) coach.push({ cls: "sw-umber sw-face", go: "nextcard", k: "Your next card", art: face, t: "Scottie's pick for you is ready.", c: "See my next card" });
    coach.push({ cls: "sw-umber", go: "coach", k: "Good to know", t: "Applying at the wrong time can cost you a welcome bonus.", c: "See why" });
    if (free) coach.push({ cls: "sw-umber sw-face", go: "pro", k: "Hawaii Reward Travel Pro", art: face, t: "Let Scottie be your coach.", s: "The first 6 months are free.", c: "Is it right for you?" });
    if (v.sdSample) coach.push({ cls: "sw-umber", go: "fee", k: "Your renewal fee, due Feb 10", t: "Keep, downgrade, or cancel?", s: "See what your card is still worth to you.", c: "Help me decide" });
    coach.push({ cls: "sw-umber", go: "coach", k: "Good to know", t: "Is your card still worth its annual fee?", s: "You can keep it, downgrade it, or cancel it.", c: "Help me decide" });
    var tools = [
      { cls: "sw-plum", go: "calendar", k: "Scottie's Atmos Points Calendar", art: calArt(), t: "See which days cost the fewest points.", s: "Open Atmos seats from Honolulu, updated every morning.", c: hasCal ? "Open my calendar" : "Open the calendar" },
      { cls: "sw-plum", go: "wayfinder", k: "Scottie's Wayfinder", art: bubble("wf"), t: hasWf ? "Where to next?" : "As a Pro member with Wayfinder, Scottie will find your flights and show you how to book them.", c: hasWf ? "Start a search" : "See how it works" },
      { cls: "sw-plum", go: "lounges", k: "Honolulu airport", t: "Got time before your flight? See which lounges you can use.", c: "Open the lounge map" },
      { cls: "sw-plum", go: "stay", k: "Staycation deals", t: "Staying home this time? See the latest kamaʻaina hotel rates.", c: "See the rates" }];
    var bon = [];
    if (bonus) {
      var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(bonus.expiresDate || ""), bank = bonus.bank === "amex" ? "Amex" : bonus.bank === "chase" ? "Chase" : "Capital One", to = String(bonus.partner).replace(/\s+(Flying Club|Red)$/i, "");
      var out = bonusOut(bonus), base = Math.round(1e6 / Math.max(10000, +out.replace(/,/g, ""))), one = to.split(" ")[0];
      bon.push({ cls: "sw-blue", go: "bonuses", k: "Transfer bonus",
        art: '<span class="sw-bars" aria-hidden="true"><span>10,000 ' + esc(bank) + '</span><i style="width:' + base + '%"></i><span>' + out + " " + esc(one) + '</span><i class="b"></i></span>',
        t: "Get a " + bonus.bonusPct + "% bump when you transfer your " + bank + (bank === "Capital One" ? " miles to " : " points to ") + to + (d ? " until " + MON[+d[2] - 1] + "\u00a0" + +d[3] : "") + ".", c: "See how it works" });
    }
    /* deal the groups out like cards, so the same color doesn't show up twice in a row */
    var G = [bon.concat(tools), tips, coach, earn, faqs], P = [], more = true;
    for (var r = 0; more; r++) { more = false; G.forEach(function (g) { if (g[r]) { P.push(g[r]); more = true; } }); }
    return P;
  }
  function bonusOut(b) {
    var m = /^([\d.]+):([\d.]+)$/.exec(b.transferRatio || "1:1"), r = m ? m[2] / m[1] : 1;
    return Math.round(10000 * r * (1 + b.bonusPct / 100)).toLocaleString("en-US");
  }
  function deals() { return (vals().sw_deals || []).slice(); }

  function dealHTML(d) {
    var url = String(d.img).replace(/['"()\\<>]/g, "");
    return '<button type="button" class="sw-t sw-deal" data-go="calendar" style="background-image:linear-gradient(180deg,rgba(13,27,46,.02) 0%,rgba(13,27,46,.45) 45%,rgba(13,27,46,.96) 100%),url(\'' + esc(url) + '\')">' +
      '<span class="sw-k">' + esc(d.kick) + '</span><b class="sw-h">' + esc(d.title) + '</b><span class="sw-f"><span>' + esc(d.sub) + '</span><span class="sw-c">' + esc(d.cta) + " &rsaquo;</span></span></button>";
  }
  function promoHTML(p) {
    return '<button type="button" class="sw-t sw-p ' + p.cls + '" data-go="' + p.go + '"><span class="sw-k">' + esc(p.k) + "</span>" + (p.art ? '<span class="sw-art">' + p.art + "</span>" : "") +
      '<b class="sw-h">' + esc(p.t) + "</b>" + (p.s ? '<span class="sw-s">' + esc(p.s) + "</span>" : "") + '<span class="sw-l">' + esc(p.c) + " &rsaquo;</span></button>";
  }

  var CSS = ".sw{display:flex;flex-direction:column;gap:10px;color:#fff}" +
    ".sw-bar{display:flex;align-items:center;justify-content:space-between;gap:10px}.sw-bar>span:first-child{font-size:13px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#f0b48f}" +
    ".sw-ctl{display:flex;gap:6px}.sw-bar button,.sw-more,.sw-t{font-family:inherit}" +
    ".sw-ctl button{min-width:38px;height:32px;border-radius:99px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font-size:13px;font-weight:700;cursor:pointer;padding:0 10px;display:inline-flex;align-items:center;justify-content:center}" +
    ".sw-more{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font-size:14px;font-weight:700;cursor:pointer}" +
    ".sw-ctl button:hover,.sw-more:hover{background:rgba(255,255,255,.18)}.sw button:focus-visible{outline:3px solid #f5c75a;outline-offset:2px}" +
    ".sw-win{position:relative;height:1080px;overflow:hidden;overflow:clip;border-radius:16px;touch-action:pan-y;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 22px,#000 calc(100% - 22px),transparent 100%);mask-image:linear-gradient(180deg,transparent 0,#000 22px,#000 calc(100% - 22px),transparent 100%);user-select:none;-webkit-user-select:none}" +
    ".sw-track{position:absolute;left:0;right:0;top:0;will-change:transform}" +
    ".sw-t:hover{border-color:#ffdf9a}.sw-t{position:relative;display:flex;flex-direction:column;gap:5px;width:100%;box-sizing:border-box;margin:0 0 " + GAP + "px;border:2px solid rgba(255,236,208,.9);border-radius:18px;padding:14px 16px;text-align:left;color:#fff;cursor:pointer;overflow:hidden}" +
    ".sw-t.sw-deal{border-color:#e8893a}.sw-t.sw-deal:hover{border-color:#ffb067}.sw-deal{height:200px;justify-content:flex-end;background:#2c3a4b center/cover no-repeat}" +
    ".sw-k{font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#f5c75a}" +
    ".sw-h{font-family:Montserrat,sans-serif;font-weight:800;font-size:18px;line-height:1.22}" +
    ".sw-f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 10px;font-size:13px;color:#e3eaf1}.sw-f>span:first-child{min-width:0}.sw-c{font-weight:700;color:#f5c75a;white-space:nowrap;margin-left:auto}" +
    ".sw-p{border:1px solid rgba(255,255,255,.16);border-radius:16px;gap:7px;padding:15px 16px 14px}.sw-p:hover{border-color:rgba(255,255,255,.5)}.sw-p .sw-k{font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:#d9c9a8}.sw-p .sw-h{font-weight:700;font-size:17px;line-height:1.32}" +
    ".sw-s{font-size:14px;line-height:1.42;color:#dbe3ea}.sw-l{align-self:flex-start;margin-top:3px;font-size:14px;font-weight:600;text-decoration:underline;text-decoration-color:rgba(255,255,255,.45);text-underline-offset:4px}" +
    ".sw-teal{background:linear-gradient(150deg,#0f414e,#1b5b6b)}.sw-blue{background:linear-gradient(150deg,#22324a,#2f435f)}.sw-olive{background:linear-gradient(150deg,#293f30,#38543f)}.sw-umber{background:linear-gradient(150deg,#453b3a,#584b48)}.sw-plum{background:linear-gradient(150deg,#3a2740,#513757)}.sw-slate{background:linear-gradient(150deg,#36424f,#475564)}" +
    ".sw-art{display:block;margin:0}.sw-bars{display:grid;grid-template-columns:auto 1fr;gap:5px 10px;align-items:center;font-size:13px;color:#dbe3ea}.sw-bars i{display:block;height:9px;border-radius:9px;background:rgba(255,255,255,.4)}.sw-bars i.b{width:100%;background:#d9c9a8}" +
    ".sw-face{min-height:158px;justify-content:flex-end;padding-right:112px}.sw-face .sw-art{position:absolute;right:-8px;bottom:0}.sw-face .sw-art img{display:block;height:104px;width:auto;pointer-events:none}" +
    ".swt{border:0;padding:0;border-radius:20px;width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 40px);color:#1b2430;background:#fff;box-shadow:0 24px 70px rgba(0,0,0,.45);font-family:Inter,system-ui,sans-serif}.swt::backdrop{background:rgba(10,18,30,.6)}" +
    ".swt-t{background:linear-gradient(150deg,#0f414e,#1b5b6b);color:#fff;padding:20px 60px 20px 24px;position:relative}.swt-t span{font-size:14px;font-weight:600;color:#e6d8ba}.swt-t h2{margin:5px 0 0;font:800 22px/1.28 Montserrat,sans-serif;color:#fff}" +
    ".swt-x{position:absolute;right:14px;top:14px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer}.swt-b{padding:20px 24px 24px;display:flex;flex-direction:column;gap:16px}.swt-b p{margin:0;font-size:17px;line-height:1.55}" +
    ".swt-p{background:#f6f4f1;border:1.5px solid #e8915a;border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}.swt-p b{font:800 18px/1.3 Montserrat,sans-serif}.swt-p p{font-size:16px}.swt-p button{margin-top:8px;font:800 16px Inter,sans-serif;padding:11px 20px;min-height:44px;border:1px solid #f3c6a5;border-radius:99px;background:#fdeadd;color:#a8440f;cursor:pointer}.swt-p button:hover{border-color:#d97040}" +
    "html[data-theme=dark] .swt{background:#16202d;color:#e8edf3}html[data-theme=dark] .swt-p{background:#101a27;border-color:#8a5530}html[data-theme=dark] .swt-p button{background:#3a2417;border-color:#6b3f22;color:#ffb98a}" +
    ".sw-cal{display:block;background:#fff;border-radius:12px;padding:8px}.sw-calh{display:flex;justify-content:space-between;align-items:center;color:#1b2430;font-size:12.5px;padding:0 2px 6px}.sw-calh i{font-style:normal;font-size:11px;color:#5d6874}" +
    ".sw-calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.sw-calg>span{display:flex;flex-direction:column;align-items:center;border-radius:6px;padding:3px 0;font-size:9.5px;font-weight:700;line-height:1.2;animation:swPop 9s ease-out infinite both}.sw-calg b{font-size:11px;color:#1b2430}" +
    ".sw-calg .g{background:#c6e9cd;color:#17652f}.sw-calg .y{background:#fbe6b0;color:#6f5300}.sw-calg .r{background:#f6cfcb;color:#9c1f14}" +
    "@keyframes swPop{0%{opacity:0;transform:scale(.5)}4%{opacity:1;transform:scale(1.12)}7%,94%{opacity:1;transform:none}100%{opacity:0;transform:none}}" +
    ".sw-chat{display:flex;flex-direction:column;gap:7px}.sw-me{display:block;background:#fff;color:#1b2430;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:14px;line-height:1.4;min-height:78px}.sw-caret{display:inline-block;width:2px;height:15px;background:#d97040;vertical-align:-2px;margin-left:1px;animation:swBl 1s steps(2) infinite}" +
    "@keyframes swBl{50%{opacity:0}}.sw-ans{align-self:flex-start;display:flex;gap:4px;background:rgba(255,255,255,.2);border-radius:12px 12px 12px 4px;padding:8px 10px;opacity:0;transition:opacity .3s}.sw-ans.on{opacity:1}.sw-ans i{width:6px;height:6px;border-radius:50%;background:#fff;animation:asxDot 1.2s infinite}.sw-ans i:nth-child(2){animation-delay:.15s}.sw-ans i:nth-child(3){animation-delay:.3s}" +
    ".sw-tall .sw-me{min-height:118px}" +
    "@media (max-width:860px){.sw-win{height:560px}}" +
    "@media (prefers-reduced-motion:reduce){.sw-calg>span,.sw-caret,.sw-ans i{animation:none}}";

  /* One tip in its own window: no list, no next button (Scottie: never show all the tips in one place) */
  function openTip(i) {
    var t = TIPS[i], v = vals(), old = document.getElementById("swTip"); if (!t) return; if (old) old.remove();
    var own = (t[5] === "wayfinder" && v.wfHas) ? "Start a search" : (t[5] === "calendar" && v.calHas) ? "Open my calendar" : "";
    var lab = own || { wayfinder: "See how Wayfinder works", calendar: "See the calendar", coach: "See how coaching works", bonuses: "See today's bonuses" }[t[5]];
    var d = document.createElement("dialog"); d.id = "swTip"; d.className = "swt"; d.setAttribute("aria-labelledby", "swTipH");
    d.innerHTML = '<div class="swt-t"><span>How to redeem, tip #' + (i + 1) + '</span><h2 id="swTipH">' + esc(t[0]) + '</h2><button type="button" class="swt-x" aria-label="Close">&times;</button></div><div class="swt-b"><p>' + esc(t[2]) + '</p><div class="swt-p"><b>' + esc(t[3]) + "</b><p>" + esc(t[4]) + '</p><button type="button">' + lab + "</button></div></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest(".swt-x")) d.close();
      else if (e.target.closest(".swt-p button")) { d.close(); GO[t[5]](); }
    });
    d.addEventListener("close", function () { d.remove(); });
    d.showModal();
  }
  function open(go) {
    if (go.indexOf("tip:") === 0) openTip(+go.slice(4));
    else if (go.indexOf("faq:") === 0) window.open(FAQU + go.slice(4), "_blank", "noopener");
    else GO[go]();
  }

  function boot() {
    var host = document.getElementById("sideWall");
    if (!host) { setTimeout(boot, 200); return; }
    if (host.getAttribute("data-on")) return;
    host.setAttribute("data-on", "1");
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var sp = 0; try { sp = Math.min(2, Math.max(0, parseInt(localStorage.getItem(KEY), 10) || 0)); } catch (e) {}
    var chev = function (d) { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    host.innerHTML = '<section class="sw" aria-label="Deals and ideas"><div class="sw-bar"><span>Today for you</span><span class="sw-ctl"><button type="button" data-c="play"></button><button type="button" data-c="speed"></button></span></div>' +
      '<button type="button" class="sw-more" data-c="up">' + chev("M6 15l6-6 6 6") + 'See what went by</button><div class="sw-win"><div class="sw-track"></div></div>' +
      '<button type="button" class="sw-more" data-c="down">' + chev("M6 9l6 6 6-6") + "See what's next</button></section>";
    var q = function (s) { return host.querySelector(s); };
    var win = q(".sw-win"), track = q(".sw-track"), bPlay = q('[data-c="play"]'), bSpeed = q('[data-c="speed"]');
    var y = 0, H = 0, stopped = reduce, hover = false, focus = false, holdTill = 0, tween = null, drag = null, sig = "", last = 0;

    function paintCtl() {
      bPlay.innerHTML = stopped ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>' : '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';
      bPlay.setAttribute("aria-label", stopped ? "Play" : "Pause");
      bSpeed.textContent = (sp + 1) + "x"; bSpeed.setAttribute("aria-label", "Speed " + (sp + 1) + "x. Tap to change.");
    }
    function build() {
      var D = deals(), P = promos(), n = Math.max(D.length, P.length), h = "";
      if (!D.length) return;
      var s = JSON.stringify([D.map(function (d) { return [d.kick, d.title, d.sub, d.img]; }), P]);
      if (s === sig) return;
      sig = s;
      for (var i = 0; i < n; i++) h += dealHTML(D[i % D.length]) + promoHTML(P[i % P.length]);
      track.innerHTML = '<div class="sw-set">' + h + '</div><div class="sw-set" aria-hidden="true">' + h + "</div>";
      track.lastChild.querySelectorAll("button").forEach(function (b) { b.tabIndex = -1; });
      track.querySelectorAll('[data-type="wf"]').forEach(function (e) { e.closest(".sw-t").classList.add("sw-tall"); });
      measure(); place();
    }
    function measure() {
      H = track.firstChild ? track.firstChild.offsetHeight : 0;
      /* Always room for 4 whole tiles: the tallest run of 4 in the loop, plus the soft edges. Phones keep a shorter wall. */
      if (!H) return;
      if (window.innerWidth <= 860) { win.style.height = ""; return; }
      var c = track.firstChild.children, n = c.length, best = 0;
      for (var i = 0; i < n; i++) { var j = i + 3, end = c[j % n].offsetTop + c[j % n].offsetHeight + (j >= n ? H : 0); best = Math.max(best, end - c[i].offsetTop); }
      win.style.height = best + 40 + "px";
    }
    function place() { if (H > 0) { y = ((y % H) + H) % H; track.style.transform = "translate3d(0," + (-y).toFixed(2) + "px,0)"; } }
    function step(dir) { /* line the wall up on the next tile, up or down */
      if (!H) return;
      var from = tween ? tween.to : y, tops = [].map.call(track.firstChild.children, function (c) { return c.offsetTop - 18; }), base = Math.floor(from / H) * H, r = from - base, to = null, i;
      tops = tops.map(function (t) { return t - H; }).concat(tops, tops.map(function (t) { return t + H; })); /* the loop before and after, so it never sticks at the seam */
      if (dir > 0) { for (i = 0; i < tops.length; i++) if (tops[i] > r + 4) { to = tops[i]; break; } }
      else { for (i = tops.length - 1; i >= 0; i--) if (tops[i] < r - 4) { to = tops[i]; break; } }
      to += base;
      if (reduce) { y = to; tween = null; place(); } else tween = { from: tween ? tween.cur : y, to: to, t: 0, cur: y };
      holdTill = performance.now() + 6000;
    }
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (tween) {
        tween.t = Math.min(1, tween.t + dt / 0.45);
        var e = 1 - Math.pow(1 - tween.t, 3); tween.cur = tween.from + (tween.to - tween.from) * e; y = tween.cur;
        var done = tween.t >= 1; if (done) tween = null; place();
      } else if (!stopped && !hover && !focus && !drag && now > holdTill && H > 0) { y += PX[sp] * dt; place(); }
      requestAnimationFrame(frame);
    }
    host.addEventListener("click", function (e) {
      var c = e.target.closest("[data-c]"), t = e.target.closest("[data-go]");
      if (c) {
        c = c.getAttribute("data-c");
        if (c === "play") { stopped = !stopped; holdTill = 0; paintCtl(); }
        else if (c === "speed") { sp = (sp + 1) % 3; stopped = false; holdTill = 0; try { localStorage.setItem(KEY, String(sp)); } catch (x) {} paintCtl(); }
        else step(c === "down" ? 1 : -1);
      } else if (t && !(drag && drag.moved) && !justDragged) open(t.getAttribute("data-go"));
    });
    var justDragged = false;
    win.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    win.addEventListener("pointerleave", function () { hover = false; });
    win.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button) { holdTill = performance.now() + 6000; return; } tween = null; drag = { py: e.clientY, y: y, moved: false }; });
    window.addEventListener("pointermove", function (e) { if (!drag) return; var d = e.clientY - drag.py; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) { y = drag.y - d; place(); } });
    window.addEventListener("pointerup", function () { if (!drag) return; justDragged = drag.moved; drag = null; setTimeout(function () { justDragged = false; }, 0); });
    window.addEventListener("pointercancel", function () { drag = null; });
    win.addEventListener("dragstart", function (e) { e.preventDefault(); });
    track.addEventListener("focusin", function (e) { /* keyboard: hold still and bring the tile into view */
      if (!e.target.matches(":focus-visible")) return;
      focus = true; tween = null; win.scrollTop = 0; y = e.target.offsetTop - 26; place(); });
    track.addEventListener("focusout", function () { focus = false; });
    window.addEventListener("resize", function () { measure(); place(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); place(); });

    /* typing: writes the question, shows the "Scottie is typing" dots, then starts over */
    var TX = { wf: ASK_WF, hw: ASK_HW }, tn = 0, longest = Math.max(ASK_WF.length, ASK_HW.length);
    setInterval(function () {
      if (document.hidden) return;
      tn = reduce ? 9999 : tn + 1; if (tn > longest + 80 && !reduce) tn = 0;
      track.querySelectorAll("[data-type]").forEach(function (el) {
        var s = TX[el.getAttribute("data-type")], out = s.slice(0, tn);
        if (el.textContent !== out) el.textContent = out;
        el.closest(".sw-chat").querySelector(".sw-ans").classList.toggle("on", tn > s.length + 8);
      });
    }, 45);

    paintCtl(); build(); loadBonus(build);
    setInterval(build, 1200); /* picks up the deals feed and a change of member level */
    requestAnimationFrame(frame);
    window.__sidewall = { openTip: openTip, get y() { return y; }, get H() { return H; }, pickBonus: pickBonus };
  }
  boot();
})();
