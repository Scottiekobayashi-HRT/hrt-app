/* HRT side wall (Dec 21, 2026, Scottie): tiles in the right sidebar that travel from low to high.
   Every other tile is a deal; the tiles in between tell people something useful or show a tool.
   - Up / down buttons bring back tiles that went by, or bring in the next one.
   - Pause, and 1x / 2x / 3x speed (remembered per browser, same idea as the old deal wall).
   - Hovering or tabbing into a tile holds it still. Drag with a mouse to reposition.
   - The page still scrolls normally over the wall (it never traps the wheel or a finger).
   Deals come from the page (component value sw_deals), so they match the rest of the dashboard.
   Bonuses come from the live hrt-bonuses feed. Edit the words in TIPS, FAQS, and promos() below.
   Dec 22: calmer tiles (no giant numbers). Teal = how to redeem and transfer bonus, olive = earn, brown = tiles with
   Scottie's photo only, dark red = other coaching tiles, eggplant = tools, slate = FAQs. FAQs open their own window too. Five tips and four FAQs show each day, so members never see the whole list in one place (Scottie). */
(function () {
  "use strict";
  var PX = [22, 44, 66];                 /* pixels per second at 1x, 2x, 3x */
  var GAP = 30, KEY = "hrt_sw_speed";
  var TB = ["https://raw.githubusercontent.com/Scottiekobayashi-HRT/hrt-bonuses/main/bonuses.json", "https://cdn.jsdelivr.net/gh/Scottiekobayashi-HRT/hrt-bonuses@main/bonuses.json"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var ASK_WF = "Hey Scottie, I want to fly from Honolulu to Orlando on May 11. I have 60,000 Capital One miles and 40,000 Atmos points.";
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
      .then(function (d) { bonus = pickBonus(d && d.bonuses); window.HRT_TB = (d && d.bonuses) || []; try { window.dispatchEvent(new Event("hrt-tb")); } catch (e) {} done(); }).catch(function () {});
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
    ["Find the open seat first. Then transfer your points.", "", "Transfers only go one way. Once your points reach the airline, your bank can't take them back. Find a real open seat on the airline's website, transfer your points, and book it right away, because seats can disappear.", "Not sure how to find an open seat?", "Scottie's Wayfinder tool finds your flights and shows you how to book them, step by step.", "wayfinder"],
    ["Look for a transfer bonus before you transfer your points.", "10,000 points can become 12,000 or more.", "Banks run transfer bonuses from time to time. With a 20% bonus, 10,000 points become 12,000. Every bonus has an end date, and you still want to find your seat before you transfer.", "Is there a bonus on your points right now?", "See the transfer bonuses running today and when each one ends.", "bonuses"],
    ["Be flexible by a day or two.", "The same flight can cost thousands fewer points.", "Award prices can change from one day to the next, even on the same route. Before you book, check a few days on each side of your date.", "Checking one day at a time gets old fast.", "Scottie's Atmos Points Calendar shows the points price for each day, so the cheaper days stand out.", "calendar"],
    ["Many airlines open award seats about 11 months ahead.", "Start looking early.", "Seats to popular destinations can go quickly once they open. If you already know your dates, start looking about 11 months before you fly.", "Want to see that far ahead?", "Scottie's Atmos Points Calendar goes out 330 days for Pro Members.", "calendar"],
    ["Flying with family? You may need to split up.", "Airlines often release a limited number of award seats per flight.", "Business class is usually even tighter. Families often book two people on one flight and two on another, or put some of the group in a different cabin.", "Do you have enough points for everyone?", "Coaching helps you plan which card to open and when, so your points add up in time for the trip.", "coach"],
    ["Your Atmos points can also book many Japan Airlines flights.", "", "Japan Airlines is an Atmos partner. Search on the Atmos website with points turned on, and look for flights operated by Japan Airlines.", "Is Atmos the best way to pay for that seat?", "Scottie's Wayfinder tool compares your points side by side and shows you your best options.", "wayfinder"],
    ["You can book many ANA flights to Tokyo on United's website.", "Use your Chase points.", "United and ANA are partners, and Chase points transfer to United. Search on United's website with miles turned on, look for flights operated by ANA, and find your seat before you transfer.", "Which date has an open seat?", "Give Scottie's Wayfinder tool your date, and it finds the flights your points can book.", "wayfinder"],
    ["Aeroplan, Air Canada's program, can book many United flights.", "Chase, Amex, and Capital One points all transfer there.", "The same United flight can cost a different number of points at Aeroplan than at United. Check both before you transfer anything.", "Two programs, one flight. Which costs less?", "Scottie's Wayfinder tool compares them for you and shows you how to book the one you choose.", "wayfinder"],
    ["British Airways points can book many Alaska and Hawaiian flights.", AVIOS, AVIOS + " Compare the price with Atmos for the same flight. Sometimes one is much lower than the other.", "What does that flight cost with Atmos points?", "Scottie's Atmos Points Calendar shows you, day by day.", "calendar"],
    ["You can book many Qantas flights on the British Airways website.", AVIOS, "Qantas and British Airways are partners. " + AVIOS + " Search on the British Airways website, and find your seat before you transfer.", "Dreaming about Australia?", "Scottie's Wayfinder tool finds the flights your points can book and shows you how to book them.", "wayfinder"],
    ["Capital One miles can transfer to Japan Airlines.", "1,000 miles become 750.", "Plan for the math. 40,000 Capital One miles become 30,000 Japan Airlines miles. Check the price on the Japan Airlines website first, so you know how many to transfer.", "Is that the best use of your miles?", "Scottie's Wayfinder tool checks what your miles can book and compares your options.", "wayfinder"],
    ["Fly Southwest? Did you know Chase points transfer to Southwest?", "", "They transfer 1 to 1, so 10,000 Chase points become 10,000 Southwest points. Southwest's points prices usually follow the cash price. When the fare goes on sale, you need fewer points.", "Running low on Chase points?", "It may be time for your next card. Coaching helps you choose which card and when to apply.", "coach"],
    ["Did you know you can book many Delta flights on the Virgin Atlantic website?", "", "Delta and Virgin Atlantic are partners, and both Chase and Amex points transfer to Virgin Atlantic. The price can be very different from Delta's own, so check both.", "Which one costs less for your trip?", "Scottie's Wayfinder tool compares them for you and shows you how to book.", "wayfinder"],
    ["Fewest points? Shortest trip? Fewest stops? No red-eyes?", "How to choose your award flight.", "Decide which one matters most before you compare. A flight that saves 2,000 points but takes 10 hours longer may not be worth it to you.", "Want to see your options side by side?", "Scottie's Wayfinder tool shows your best few flights with the points, total time, and stops for each.", "wayfinder"]
  ];
  /* FAQs (Dec 22, Scottie's picks). Each opens its own window: a short answer, then why coaching or a tool helps.
     n = his number on the review list. from / to = only shown between these dates (Hawaii).
     Based on the FAQ pages on hawaiirewardtravel.com. Those pages still say "free program", so the windows don't link to them yet. */
  var FAQS = [
    { n: 1, t: "Great credit, and they still said no?", a: "Your score is only part of it. Banks also look at how many cards you've opened lately, how much credit you already have, and patterns they never publish. The letter they send usually gives a short reason, not the whole story.", h: "Timing can make the difference.", p: "Scottie keeps track of each bank's rules and spaces out your applications to give you a better shot at a yes.", go: "coach" },
    { n: 2, t: "Will a new card hurt your credit score?", a: "Usually a little, and not for long. From what I read, each application dings you about 5 points, and most scores bounce back in about 3 months. In the long run, paying your cards on time and having more available credit can push your score up. Everyone's credit is different.", h: "Worried about getting it wrong?", p: "Scottie spaces out your applications and tells you when to wait, like before a mortgage or a car loan.", go: "coach" },
    { n: 3, t: "Do you qualify for a business card?", s: "The answer might surprise you, and your upside is huge.", a: "You don't need an LLC, a business bank account, or a tax ID. Selling on Facebook Marketplace, making lei, tutoring, teaching ukulele, or renting out a room can all count. Chase's own website says you can apply for most business cards if you're trying to earn a profit.", h: "Here's the upside.", p: "Business cards often come with big welcome bonuses, and most don't count toward the 5/24 rule. Scottie tells you if a business card fits your plan, and when to apply.", go: "coach" },
    { n: 4, t: "Can you have too much credit?", a: "Yes. Banks compare your total credit limits with your income. A comfortable range is usually 50% to 125% of the income on your application. Go much higher, and a bank may say no even if your score is great.", h: "Do you know your numbers?", p: "Scottie gives you guidance on the numbers that matter: how much of your credit you're using, and when to pay your cards. (Hint: it's before the statement closing date, not just the due date.) He can also walk you through freezing your credit.", go: "coach" },
    { n: 5, t: "5 cards in 24 months. Why does that number matter?", a: "It's called the 5/24 rule. Open 5 or more personal cards in 24 months, with any bank, and certain banks will almost always turn you down. Most business cards don't count toward the 5.", h: "What's your count today?", p: "Scottie keeps track of it for you and puts your cards in the right order, so you don't burn a spot by applying for the wrong card.", go: "coach" },
    { n: 7, t: "They turned you down. Is that the end of it?", a: "Usually not. The bank sends a letter with the reason, often within 7 to 10 days. Don't apply again right away. A second application puts another mark on your credit report, and the answer will probably be the same.", h: "What you do next matters.", p: "Scottie goes over the reason with you and plans the next step. That could mean waiting, fixing something first, or choosing a different card.", go: "coach" },
    { n: 10, t: "Are cash back cards costing you a vacation?", a: "They could be. On the same spending, a welcome bonus usually earns far more than 2% cash back, and points are often worth more when you use them for flights. Cash back still makes sense if you rarely travel and like to keep things simple.", h: "What could your spending turn into?", p: "Scottie looks at what you already spend and shows you which card could turn it into your next trip.", go: "coach" },
    { n: 11, t: "Do I have to overspend to earn points?", a: "No. The idea is to use the right card for what you already buy, like groceries, gas, insurance, and bills. If a bonus would push you to overspend, it's the wrong card.", h: "Which card fits what you spend?", p: "Scottie matches each card to your normal monthly spending, so you're not stretching to earn the bonus.", go: "coach" },
    { n: 12, t: "Pay next month's bills today. Earn your bonus sooner.", a: "Cutting it close on your minimum spend? Pay early for things you were going to buy in the next month or two anyway. It's the same money, just sooner, on the right card. Never buy things you don't need just to land a bonus.", h: "Not sure you'll make it in time?", p: "Scottie sends you alerts, so the deadline doesn't sneak up on you.", go: "coach" },
    { n: 13, t: "Will earning 3x at restaurants get me on an airplane quicker?", a: "Not nearly as quickly as a welcome bonus. With 3x, you earn 3 points for every dollar. A welcome bonus often works out to 10x to 25x.", h: "The trick is having a welcome bonus in progress.", p: "Scottie plans your next card before you finish this one, so there's little or no gap between bonuses.", go: "coach" },
    { n: 15, t: "Buying points: smart or a waste of money?", a: "Only if you're topping up for a flight you're ready to book. If you're buying points because an airline or bank is \"offering a deal,\" the value just isn't there. Airlines often charge about 3.5 cents per point, plus tax, so 10,000 points can cost you about $375, and some programs add a fee on top. It rarely, if ever, makes financial sense.", h: "There's a cheaper way to get points.", p: "Scottie coaches you on earning them with welcome bonuses, on spending you already do.", go: "coach" },
    { n: 16, t: "Two people. Twice the points?", a: "Just about. You each have your own credit, so you can each earn your own welcome bonuses. Take turns, put the household's spending on one card at a time, and you can earn roughly twice the points without spending more, in less than twice the time. Your chances of approval are usually better too, because each of you can wait longer between applications.", h: "Two people take more planning.", p: "Scottie plans the timing for both of you, so you always know whose turn it is.", go: "coach" },
    { n: 17, t: "Got points? Now what?", a: "When it comes to redeeming, you have three main choices. Book in your bank's travel portal, transfer to an airline or hotel, or use points to erase a travel charge. The same 75,000 points can be worth $750 using one method, and as high as $1,500 or more using another.", h: "Don't feel like doing the homework?", p: "Scottie's Wayfinder tool finds the flights your points can book, compares them, and shows you how to decide and how to book.", go: "wayfinder" },
    { n: 18, t: "Which airlines can your points reach?", a: "More than your bank's list shows. Airlines have partners, so points you transfer to one airline can often book flights on another. That's how Chase points can book many flights on Alaska, Hawaiian, and ANA.", h: "Which way costs the fewest points?", p: "Scottie's Wayfinder tool compares them for you and shows you your best few flights.", go: "wayfinder" },
    { n: 19, t: "Chase points vs. Atmos points. And the winner is...", a: "Chase points, for most travelers. Here's why: you can use them to buy a seat on a Hawaiian or Alaska flight in Chase's travel portal, and you'll usually still earn Atmos points and status points on that flight. Add your Atmos number when you book, and skip Saver fares, because those don't earn. You can do the same with Capital One and Amex points, so don't limit yourself to Atmos points.", h: "Which cards fit your travel goals?", p: "Scottie helps you plan which points to build and which cards to apply for, based on where you want to go.", go: "coach" },
    { n: 20, t: "Saving up Atmos points? Read this first.", a: "Atmos points work well on Hawaiian and Alaska, and on many American Airlines flights too, now that they're all in the oneworld alliance. But they're much more restrictive than points from Chase, Capital One, or Amex. Those can go to many airlines, and they can still put you on a Hawaiian flight.", h: "Ready to use some of those Atmos points?", p: "Scottie's Atmos Points Calendar shows you the days that cost the fewest points.", go: "calendar" },
    { n: 21, t: "Are branded airline and hotel cards flexible?", a: "Not very. The points you earn usually stay with that one airline or hotel. Transferable points, like Chase, Amex, and Capital One, can go to many airlines and hotels, so you have more ways to use them. But don't ignore the perks on a branded card, like free checked bags, room upgrades, and status. If you're loyal to one airline or hotel, those can be worth a lot.", h: "So which is better for you?", p: "It depends on how you like to travel. Scottie goes over your travel goals with you and helps you choose.", go: "coach" },
    { n: 22, t: "Are your points sitting in the wrong account?", a: "They might be. Some Chase cards earn points that can't transfer to airlines on their own. Combine them with the points on the right Chase card, and they can. It's free.", h: "Are your cards working together?", p: "Scottie looks at all your cards as one plan, so your points end up where they're worth the most.", go: "coach" },
    { n: 23, t: "Can you share points with your spouse?", a: "It depends on the program. Chase lets you share with someone in your household. Capital One lets you share with anyone who has a Capital One miles card. Amex doesn't let you combine points with your spouse. With Atmos, sharing is free if one of you has a certain Atmos card. Without it, expect to pay $10 for every 1,000 points, and there may be a processing fee.", h: "It helps to know this before you apply.", p: "Scottie plans cards for the two of you, so your points add up in the right place for the trip.", go: "coach" },
    { n: 24, t: "Are you wasting your Capital One miles?", a: "You might be, if you turn them into cash. Miles are usually worth more when you use them for travel, and they can be worth even more when you transfer them to an airline.", h: "What could your miles book?", p: "Give Scottie's Wayfinder tool your trip and your balance, and it shows you your best options.", go: "wayfinder" },
    { n: 25, t: "Canceling a credit card? There's a right way to do it.", a: "Don't cancel just yet. Downgrading to a card with no annual fee usually protects your points and your credit history. It's also worth calling the bank first, because sometimes they'll give you a retention offer to stay.", h: "Keep, downgrade, or cancel?", p: "The right answer depends on your points, your other cards, and what you want to apply for next. Scottie will give you his recommendation before the fee is due.", go: "coach" },
    { n: 26, t: "Why would anyone pay a big annual fee?", a: "Well, because the welcome bonus and perks are usually worth way more than the fee the first year you have the card. The trick is to place a value only on the perks you'd really use. After 1 year, you can cancel or downgrade the card.", h: "Is your card worth its fee?", p: "Scottie looks at how you travel and spend, and tells you which fees are worth paying.", go: "coach" },
    { n: 29, t: "Adding someone to your card? Know this first.", a: "Scottie's general recommendation: never add an authorized user to your card. It can help build that person's credit, but it usually adds a card to their 5/24 count, and that can hurt their chances of landing welcome bonuses later. They also don't earn a welcome bonus for being added.", h: "There may be a better way.", p: "When your spouse opens a card of their own, your household can earn a second welcome bonus. Scottie plans it for both of you.", go: "coach" },
    { n: 30, t: "Delayed flight? Lost bags? Canceled trip? Dented rental car? Which card should you use for travel?", a: "Use a card with strong travel protections. The right one can help pay for meals and a hotel when your flight is delayed long enough, bags that never show up, a trip you had to cancel for a covered reason, and damage to a rental car. You usually have to pay for the trip with that card. Save your receipts, and check your card's benefits guide for the limits.", h: "Do you have a card that does this?", p: "Scottie helps you choose a card that earns points and protects your trip.", go: "coach" },
    { n: 31, from: "2027-01-01", to: "2027-12-31", t: "Southwest's Companion Pass has changed. Are you ready?", a: "Since January 1, 2027, welcome bonuses from Southwest cards no longer count toward the Companion Pass. The pass now comes with Southwest's top status, which is much harder to reach.", h: "So what should you do instead?", p: "There are other ways to fly two people on points. Scottie helps you choose which points to build now.", go: "coach" },
    { n: 32, t: "Is your credit frozen? It should be.", a: "A credit freeze is free, and it helps stop someone from opening an account in your name. You set it up with Experian, Equifax, and TransUnion. A credit lock does much the same thing, but some bureaus charge for it. Either way, remember to lift it before you apply for a card.", h: "Planning to apply soon?", p: "Scottie tells you when it's time for your next card, so you know when to lift the freeze.", go: "coach" }
  ];
  /* Opens the same way, from the olive "which card should you use" tile */
  var BOOKING = { t: "Which card should you use when booking a flight? A hotel? A car? And why?", a: "Use a card with strong travel protections, like one particular Chase card. Depending on the card, that can cover a long delay, a lost bag, or damage to a rental car. Scottie would take that over a few extra points on a card that doesn't protect you.", h: "Is the right card in your wallet?", p: "Scottie looks at the cards you have and tells you which one to use for travel, and what's missing.", go: "coach" };
  var COACHING = ["Which card to get next, and when to apply", "When to keep, downgrade, or cancel a card to avoid unnecessary annual fees", "How to earn each welcome bonus on your normal spending", "Which points to build for the trips you want"];
  function dayNo() { return Math.floor((Date.now() - 10 * 3600e3) / 864e5); } /* changes at midnight in Hawaii */
  function todays(list, k, out) { var n = list.length, st = (dayNo() * k) % n; for (var i = 0; i < k; i++) out.push((st + i) % n); return out; }

  function faqToday() { var t = hiToday(); return FAQS.filter(function (f) { return (!f.from || t >= f.from) && (!f.to || t <= f.to); }); }
  function promos() {
    var v = vals(), hasCal = !!v.calHas, hasWf = !!v.wfHas, free = !!v.isFreeOnly;
    var face = '<img src="/v2/img/scottie-cutout.png" alt="" draggable="false">';
    var tips = todays(TIPS, 5, []).map(function (i) { return { cls: "sw-teal", go: "tip:" + i, k: "How to redeem, tip #" + (i + 1), t: TIPS[i][0], s: i === 1 ? bonusLine() || TIPS[1][1] : i === 13 ? "" : TIPS[i][1], c: i === 13 ? TIPS[13][1].replace(".", "") : "Read the tip" }; });
    var live = faqToday(), faqs = todays(live, 4, []).map(function (i) { var f = live[i]; return { cls: "sw-slate", go: "faq:" + f.n, k: "FAQ", t: f.t, s: f.s, c: "Read the answer" }; });
    var earn = [
      { cls: "sw-olive", go: "strengths", k: "Earn points thru spending", art: bubble("hw"), t: "Which card for which purchase will earn the most points?", c: "Show me" },
      { cls: "sw-olive", go: "faq:booking", k: "Earn points thru spending", t: BOOKING.t, c: "Show me" },
      { cls: "sw-olive", go: "strengths", k: "Earn points thru spending", t: "Heading overseas? Bring a credit card with no foreign transaction fee. Got one?", c: "Show me" }];
    var coach = [];
    if (free) coach.push({ cls: "sw-umber sw-face", go: "coach", k: "Coaching", art: face, t: "Is it time for your next card? Which one?", c: "See how free coaching works" });
    /* sample reminders: Pro preview only, until real member dates are connected */
    if (v.sdSample) coach.push({ cls: "sw-umber sw-face", go: "nextcard", k: "Your next card", art: face, t: "Scottie's pick for you is ready.", c: "See my next card" });
    coach.push({ cls: "sw-wine", go: "coach", k: "Good to know", t: "Applying at the wrong time can cost you a welcome bonus.", c: "See why" });
    if (free) coach.push({ cls: "sw-umber sw-face", go: "coach", k: "Free coaching", art: face, t: "Let Scottie be your coach.", s: "It's free for Ohana Members.", c: "Is it right for you?" });
    if (v.sdSample) coach.push({ cls: "sw-wine", go: "fee", k: "Your renewal fee, due Feb 10", t: "Keep, downgrade, or cancel?", s: "See what your card is still worth to you.", c: "Help me decide" });
    coach.push({ cls: "sw-wine", go: "coach", k: "Good to know", t: "Is your card still worth its annual fee?", s: "You can keep it, downgrade it, or cancel it.", c: "Help me decide" });
    var tools = [
      { cls: "sw-plum", go: "calendar", k: "Scottie's Atmos Points Calendar", art: calArt(), t: "See which days cost the fewest points.", s: "Open Atmos seats from Honolulu, updated every morning.", c: hasCal ? "Open my calendar" : "Open the calendar" },
      { cls: "sw-plum", go: "wayfinder", k: "Scottie's Wayfinder", art: bubble("wf"), t: hasWf ? "Where to next?" : "With Wayfinder, Scottie will find your flights and show you how to book them.", c: hasWf ? "Search a route" : "See how it works" },
      { cls: "sw-plum", go: "lounges", k: "Honolulu airport", t: "Got time before your flight? See which lounges you can use.", c: "Open the lounge map" },
      { cls: "sw-plum", go: "stay", k: "Staycation deals", t: "Staying home this time? See the latest kamaʻaina staycay promo rates.", c: "See the rates" }];
    var bon = [];
    if (bonus) {
      var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(bonus.expiresDate || ""), bank = bonus.bank === "amex" ? "Amex" : bonus.bank === "chase" ? "Chase" : "Capital One", to = String(bonus.partner).replace(/\s+(Flying Club|Red)$/i, "");
      bon.push({ cls: "sw-teal", go: "bonuses", k: "Transfer bonus",
        t: "Get a " + bonus.bonusPct + "% bump when you transfer your " + bank + (bank === "Capital One" ? " miles to " : " points to ") + to + (d ? " until " + MON[+d[2] - 1] + "\u00a0" + +d[3] : "") + ".", c: "See how it works" });
    }
    /* deal the groups out like cards, so the same color doesn't show up twice in a row */
    var G = [tools, tips, coach, bon.concat(earn), faqs], P = [], more = true;
    for (var r = 0; more; r++) { more = false; G.forEach(function (g) { if (g[r]) { P.push(g[r]); more = true; } }); }
    return P;
  }
  function bonusLine() { /* tip 2 uses the bonus that is running now */
    if (!bonus) return "";
    var to = String(bonus.partner).replace(/\s+(Flying Club|Red)$/i, ""), c1 = bonus.bank === "capital-one";
    return "Right now, 10,000 " + (c1 ? "Capital One miles" : (bonus.bank === "amex" ? "Amex" : "Chase") + " points") + " get you " + bonusOut(bonus) + " " + to + " points.";
  }
  function bonusOut(b) {
    var m = /^([\d.]+):([\d.]+)$/.exec(b.transferRatio || "1:1"), r = m ? m[2] / m[1] : 1;
    return Math.round(10000 * r * (1 + b.bonusPct / 100)).toLocaleString("en-US");
  }
  function deals() { return (vals().sw_deals || []).slice(); }

  function dealHTML(d, i) {
    var url = String(d.img).replace(/['"()\\<>]/g, "");
    return '<button type="button" class="sw-t sw-deal" data-go="' + (d.d && i != null ? "deal:" + i : "calendar") + '" style="background-image:linear-gradient(180deg,rgba(13,27,46,.02) 0%,rgba(13,27,46,.45) 45%,rgba(13,27,46,.96) 100%),url(\'' + esc(url) + '\')">' +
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
    ".sw-teal{background:linear-gradient(150deg,#0f414e,#1b5b6b)}.sw-wine{background:linear-gradient(150deg,#431c24,#5e2a33)}.sw-olive{background:linear-gradient(150deg,#293f30,#38543f)}.sw-umber{background:linear-gradient(150deg,#453b3a,#584b48)}.sw-plum{background:linear-gradient(150deg,#3a2740,#513757)}.sw-slate{background:linear-gradient(150deg,#36424f,#475564)}" +
    ".sw-art{display:block;margin:0}" +
    ".sw-face{min-height:158px;justify-content:flex-end;padding-right:112px}.sw-face .sw-art{position:absolute;right:-8px;bottom:0}.sw-face .sw-art img{display:block;height:104px;width:auto;pointer-events:none}" +
    ".swt{border:0;padding:0;border-radius:20px;width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 40px);color:#1b2430;background:#fff;box-shadow:0 24px 70px rgba(0,0,0,.45);font-family:Inter,system-ui,sans-serif}.swt::backdrop{background:rgba(10,18,30,.6)}" +
    ".swt-t{background:linear-gradient(150deg,#0f414e,#1b5b6b);color:#fff;padding:20px 60px 20px 24px;position:relative}.swt-t span{font-size:14px;font-weight:600;color:#e6d8ba}.swt-t h2{margin:5px 0 0;font:800 22px/1.28 Montserrat,sans-serif;color:#fff}" +
    ".swt-x{position:absolute;right:14px;top:14px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer}.swt-b{padding:20px 24px 24px;display:flex;flex-direction:column;gap:16px}.swt-b p{margin:0;font-size:17px;line-height:1.55}" +
    ".swt-p{background:#f6f4f1;border:1.5px solid #e8915a;border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}.swt-p b{font:800 18px/1.3 Montserrat,sans-serif}.swt-p p{font-size:16px}.swt-p ul{margin:4px 0 2px;padding-left:20px;font-size:15.5px;line-height:1.5}.swt-p .swt-c{font-size:15px;font-weight:700}.swt.faq .swt-t{background:linear-gradient(150deg,#36424f,#475564)}.swt.olive .swt-t{background:linear-gradient(150deg,#293f30,#38543f)}.swt-p button{margin-top:8px;font:800 16px Inter,sans-serif;padding:11px 20px;min-height:44px;border:1px solid #f3c6a5;border-radius:99px;background:#fdeadd;color:#a8440f;cursor:pointer}.swt-p button:hover{border-color:#d97040}" +
    "html[data-theme=dark] .swt{background:#16202d;color:#e8edf3}html[data-theme=dark] .swt-p{background:#101a27;border-color:#8a5530}html[data-theme=dark] .swt-p button{background:#3a2417;border-color:#6b3f22;color:#ffb98a}" +
".swd .swt-b{gap:12px}.swd-n{font-size:15px!important;color:#4a5563}.swd-l{list-style:none;margin:0;padding:0;max-height:min(52vh,460px);overflow:auto;display:flex;flex-direction:column;gap:6px}" +
    ".swd-m{font:800 14px Montserrat,sans-serif;color:#1b2430;margin:8px 0 2px}.swd-r{display:grid;grid-template-columns:1fr auto;grid-template-areas:'d p' 'i b';gap:2px 10px;align-items:center;border:1px solid #1f9d57;border-left-width:5px;background:#effaf3;border-radius:12px;padding:9px 12px}" +
    ".swd-r.low{border-color:#ff6b6b;box-shadow:0 0 0 1.5px #ff6b6b}.swd-d{grid-area:d;font-weight:700;font-size:15px}.swd-p{grid-area:p;font:800 17px Montserrat,sans-serif;color:#1f9d57;text-align:right}.swd-i{grid-area:i;font-size:13.5px;color:#4a5563}" +
    ".swd-b{grid-area:b;justify-self:end;font-size:14px;font-weight:700;color:#a8440f;text-decoration:none;padding:4px 12px;border-radius:99px;background:#fdeadd;border:1px solid #f3c6a5}.swd-b:hover{border-color:#d97040}" +
    ".swd-f button{font:800 16px Inter,sans-serif;padding:12px 20px;min-height:44px;border:0;border-radius:99px;background:linear-gradient(135deg,#f5c75a,#d97040);color:#1b2430;cursor:pointer;width:100%}" +
    "html[data-theme=dark] .swd-r{background:#12261b}html[data-theme=dark] .swd-m{color:#e8edf3}" +
        ".sw-cal{display:block;background:#fff;border-radius:12px;padding:8px}.sw-calh{display:flex;justify-content:space-between;align-items:center;color:#1b2430;font-size:12.5px;padding:0 2px 6px}.sw-calh i{font-style:normal;font-size:11px;color:#5d6874}" +
    ".sw-calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.sw-calg>span{display:flex;flex-direction:column;align-items:center;border-radius:6px;padding:3px 0;font-size:9.5px;font-weight:700;line-height:1.2;animation:swPop 9s ease-out infinite both}.sw-calg b{font-size:11px;color:#1b2430}" +
    ".sw-calg .g{background:#c6e9cd;color:#17652f}.sw-calg .y{background:#fbe6b0;color:#6f5300}.sw-calg .r{background:#f6cfcb;color:#9c1f14}" +
    "@keyframes swPop{0%{opacity:0;transform:scale(.5)}4%{opacity:1;transform:scale(1.12)}7%,94%{opacity:1;transform:none}100%{opacity:0;transform:none}}" +
    ".sw-chat{display:flex;flex-direction:column;gap:7px}.sw-me{display:block;background:#fff;color:#1b2430;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:14px;line-height:1.4;min-height:78px}.sw-caret{display:inline-block;width:2px;height:15px;background:#d97040;vertical-align:-2px;margin-left:1px;animation:swBl 1s steps(2) infinite}" +
    "@keyframes swBl{50%{opacity:0}}.sw-ans{align-self:flex-start;display:flex;gap:4px;background:rgba(255,255,255,.2);border-radius:12px 12px 12px 4px;padding:8px 10px;opacity:0;transition:opacity .3s}.sw-ans.on{opacity:1}.sw-ans i{width:6px;height:6px;border-radius:50%;background:#fff;animation:asxDot 1.2s infinite}.sw-ans i:nth-child(2){animation-delay:.15s}.sw-ans i:nth-child(3){animation-delay:.3s}" +
    ".sw-tall .sw-me{min-height:118px}" +
    /* Dec 23: on computers the wall fills the sidebar down to the bottom of the page (never shorter than 4 tiles). */
    "@media (min-width:861px){#sideWall{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}.sw{flex:1 1 auto}.sw-win{flex:1 1 auto;height:auto}}" +
    "@media (max-width:860px){.sw-win{height:560px}}" +
    "@media (prefers-reduced-motion:reduce){.sw-calg>span,.sw-caret,.sw-ans i{animation:none}}";

  /* One tip in its own window: no list, no next button (Scottie: never show all the tips in one place) */
  function openTip(i) {
    var t = TIPS[i]; if (!t) return;
    openWin("How to redeem, tip #" + (i + 1), { t: t[0], a: i === 1 && bonusLine() ? bonusLine() + " Bonuses come and go, and each one has an end date. Find your seat before you transfer." : t[2], h: t[3], p: t[4], go: t[5] }, "");
  }
  function openFaq(id) {
    if (id === "booking") return openWin("Earn points thru spending", BOOKING, "olive");
    var f = FAQS.filter(function (x) { return String(x.n) === String(id); })[0]; if (f) openWin("FAQ", f, "faq");
  }
  function openWin(label, f, cls) {
    var v = vals(), old = document.getElementById("swTip"), isPro = !v.isFreeOnly && !v.isGuest; if (old) old.remove();
    var own = (f.go === "wayfinder" && v.wfHas) ? "Search a route" : (f.go === "calendar" && v.calHas) ? "Open my calendar" : "";
    var lab = own || { wayfinder: "See how Wayfinder works", calendar: "See the calendar", coach: isPro ? "Go to Coaching" : "See how coaching works", bonuses: "See today's bonuses" }[f.go];
    var more = f.go !== "coach" ? "" : "<p><b>" + (isPro ? "Your coaching covers:" : "Coaching covers:") + "</b></p><ul>" + COACHING.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      (isPro ? "" : '<p class="swt-c">Ohana membership is free.</p><p>No credit card and no time limit. Just use his links when you apply for your cards.</p>');
    var d = document.createElement("dialog"); d.id = "swTip"; d.className = "swt " + cls; d.setAttribute("aria-labelledby", "swTipH");
    d.innerHTML = '<div class="swt-t"><span>' + esc(label) + '</span><h2 id="swTipH">' + esc(f.t) + '</h2><button type="button" class="swt-x" aria-label="Close">&times;</button></div><div class="swt-b"><p>' + esc(f.a) + '</p><div class="swt-p"><b>' + esc(f.h) + "</b><p>" + esc(f.p) + "</p>" + more + '<button type="button">' + lab + "</button></div></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest(".swt-x")) d.close();
      else if (e.target.closest(".swt-p button")) { d.close(); GO[f.go](); }
    });
    d.addEventListener("close", function () { d.remove(); });
    d.showModal();
  }

  /* Dec 30, 2026 (Scottie): a deal tile opens its real dates right here instead of an empty calendar.
     Pro members get every deal date (up to 330 days) from /api/atmos-cal; everyone else gets the next-30-day
     deal dates from the public feed, plus a short note about Pro. Each date links straight to Alaska. */
  var DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function memberToken() {
    try { var ms = window.$memberstackDom, t = ms && ms.getMemberCookie && ms.getMemberCookie(); if (t) return t; } catch (e) {}
    try { return localStorage.getItem("_ms-mid") || ""; } catch (e) { return ""; }
  }
  function niceDay(iso) { var p = iso.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]); return DOWS[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate(); }
  function kpts(m) { var k = m / 1000; return (Number.isInteger(k) ? k : k.toFixed(1)) + "k"; }
  function bookUrl(o, d, iso) { return "https://www.alaskaair.com/search/results?A=1&C=0&L=0&O=" + o + "&D=" + d + "&OD=" + iso + "&RT=false&ShoppingMethod=onlineaward&awardType=miles"; }
  function dateRows(list, o, d) {
    var last = "";
    return list.map(function (x) {
      var p = x.date.split("-"), mo = MON[+p[1] - 1] + " " + p[0], head = mo !== last ? '<li class="swd-m">' + esc(mo) + "</li>" : ""; last = mo;
      var s = x.seats, low = s != null && s <= 2, seat = s == null ? "" : (s >= 9 ? "9+ seats" : s + (s === 1 ? " seat" : " seats"));
      return head + '<li class="swd-r' + (low ? " low" : "") + '"><span class="swd-d">' + esc(niceDay(x.date)) + '</span><span class="swd-p">' + esc(kpts(x.miles)) + '</span><span class="swd-i">' + (x.nonstop === false ? "1 stop" : "Nonstop") + (seat ? " &middot; " + esc(seat) : "") + '</span><a class="swd-b" href="' + esc(bookUrl(o, d, x.date)) + '" target="_blank" rel="noopener">Book &rsaquo;</a></li>';
    }).join("");
  }
  function openDeal(dl) {
    var v = vals(), pro = !!v.calHas, o = dl.o || "HNL", d = dl.d, old = document.getElementById("swTip"); if (old) old.remove();
    var feedDates = (dl.dates || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var dg = document.createElement("dialog"); dg.id = "swTip"; dg.className = "swt swd"; dg.setAttribute("aria-labelledby", "swTipH");
    dg.innerHTML = '<div class="swt-t"><span>' + esc(dl.kick || "Deal") + '</span><h2 id="swTipH">' + esc(dl.title) + '</h2><button type="button" class="swt-x" aria-label="Close">&times;</button></div><div class="swt-b"><p class="swd-n" id="swdN">' + (pro ? "Loading every deal date..." : "") + '</p><ul class="swd-l" id="swdL"></ul><div id="swdF"></div></div>';
    document.body.appendChild(dg);
    var L = dg.querySelector("#swdL"), N = dg.querySelector("#swdN"), F = dg.querySelector("#swdF");
    var foot = function (count) {
      if (pro) F.innerHTML = '<div class="swd-f"><button type="button" data-cal="1">Open ' + esc(o) + " to " + esc(d) + " in my calendar &rsaquo;</button></div>";
      else F.innerHTML = '<div class="swt-p"><b>Pro shows every deal date</b><p>Up to 330 days ahead, plus business and First, with First Class upgrade dates. This list is the next 30 days.</p><button type="button" data-pro="1">See what Pro includes</button></div>';
    };
    var showFree = function () {
      N.textContent = feedDates.length ? feedDates.length + (feedDates.length === 1 ? " deal date" : " deal dates") + " in the next 30 days, economy." : "No deal dates in the next 30 days right now.";
      L.innerHTML = dateRows(feedDates, o, d); foot();
    };
    if (!pro) showFree();
    else {
      var t = memberToken();
      var getRoute = function (n) {
        return fetch("/api/atmos-cal?f=" + encodeURIComponent(o + "-" + d), { headers: { Authorization: "Bearer " + t } })
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .catch(function (e) { if (n < 2) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return getRoute(n + 1); }); throw e; });
      };
      getRoute(0)
        .then(function (j) {
          var c = j.cabins && j.cabins.economy, band = (c && c.band) || [], f = j.fields || ["date", "miles", "seats", "nonstop"], best = {};
          (c ? c.days : []).forEach(function (a) {
            var x = {}; f.forEach(function (n, i) { x[n] = a[i]; }); x.nonstop = !(x.nonstop === 0 || x.nonstop === false);
            if (!band.length || x.miles > band[0]) return;
            var b = best[x.date]; if (!b || x.miles < b.miles || (x.miles === b.miles && x.nonstop && !b.nonstop)) best[x.date] = x;
          });
          var list = Object.keys(best).sort().map(function (k) { return best[k]; });
          if (!list.length) { showFree(); return; }
          N.textContent = list.length + (list.length === 1 ? " deal date" : " deal dates") + ", economy, " + kpts(band[0]) + " points or less.";
          L.innerHTML = dateRows(list, o, d); foot();
        }).catch(function () { showFree(); });
    }
    dg.addEventListener("click", function (e) {
      if (e.target === dg || e.target.closest(".swt-x")) dg.close();
      else if (e.target.closest("[data-cal]")) {
        try { localStorage.setItem("hrtPtsCal", JSON.stringify({ dir: o === "HNL" ? "out" : "in", dest: o === "HNL" ? d : o, cab: "economy", stops: "best", upg: false })); } catch (x) {}
        dg.close(); GO.calendar();
      } else if (e.target.closest("[data-pro]")) { dg.close(); GO.pro(); }
    });
    dg.addEventListener("close", function () { dg.remove(); });
    dg.showModal();
  }
  window.HRT_openDeal = openDeal; /* the home page's deal tiles use this too */

  function open(go) {
    if (go.indexOf("deal:") === 0) { var dl = deals()[+go.slice(5)]; return dl ? openDeal(dl) : GO.calendar(); }
    if (go.indexOf("tip:") === 0) openTip(+go.slice(4));
    else if (go.indexOf("faq:") === 0) openFaq(go.slice(4));
    else GO[go]();
  }

  window.__sidewallText = { faqs: FAQS, booking: BOOKING, coaching: COACHING }; /* for the review page */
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
      for (var i = 0; i < n; i++) h += dealHTML(D[i % D.length], i % D.length) + promoHTML(P[i % P.length]);
      track.innerHTML = '<div class="sw-set">' + h + '</div><div class="sw-set" aria-hidden="true">' + h + "</div>";
      track.lastChild.querySelectorAll("button").forEach(function (b) { b.tabIndex = -1; });
      track.querySelectorAll('[data-type="wf"]').forEach(function (e) { e.closest(".sw-t").classList.add("sw-tall"); });
      measure(); place();
    }
    function measure() {
      H = track.firstChild ? track.firstChild.offsetHeight : 0;
      /* Always room for 4 whole tiles: the tallest run of 4 in the loop, plus the soft edges. Phones keep a shorter wall. */
      if (!H) return;
      if (window.innerWidth <= 860) { win.style.height = ""; win.style.minHeight = ""; win.style.maxHeight = ""; return; }
      var c = track.firstChild.children, n = c.length, best = 0;
      for (var i = 0; i < n; i++) { var j = i + 3, end = c[j % n].offsetTop + c[j % n].offsetHeight + (j >= n ? H : 0); best = Math.max(best, end - c[i].offsetTop); }
      win.style.height = ""; win.style.minHeight = best + 40 + "px"; win.style.maxHeight = H + "px"; /* fills the sidebar; at most one full loop so it never shows a gap */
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
    window.__sidewall = { openTip: openTip, openFaq: openFaq, get y() { return y; }, get H() { return H; }, pickBonus: pickBonus };
  }
  boot();
})();
