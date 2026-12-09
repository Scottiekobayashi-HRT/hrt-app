/* ---------------------------------------------------------------------------
   atmos-status.js - HRT Atmos Choose to Earn Calculator (free tool)
   (formerly "Status Planner"; renamed Oct 13 2026, route key stays "status")

   Atmos Rewards lets members pick ONE way to earn flight points per calendar
   year: distance, price, or segments. Selections opened 1 Oct 2026 for flights
   from 1 Jan 2027, and the choice can only be changed once a year. Members who
   joined before 2027 and do nothing stay on distance; members who join from
   1 Jan 2027 start on price paid.

   Huakaʻi by Hawaiian (added Dec 9 2026, from Scottie's blog post
   atmos-rewards-choose-how-you-earn-hawaii): from 1 Jan 2027 Huakaʻi members get
   a 50% bonus on points and status points for Neighbor Island flights under all
   three choices (so a segment pays 750, not 500). Free for Hawaii residents.
   The calculator asks about it when the traveller flies inter-island.

   For Hawaii residents that default is usually wrong. An HNL-OGG hop is about
   100 miles each way, so a round trip earns 200 points by distance and 1,000
   by segment.

   DESIGN NOTE: built for someone who has never heard of status points. Pick a
   traveller type, move two sliders, read one big answer. No jargon on the
   default view; miles, fares and segments live behind "Adjust the details".

   Program rules used (verified Oct 2026):
     Source: alaskaair.com/content/earn-points/choose-how-you-earn, read 7 Oct 2026.
     tiers    Silver 20,000 / Gold 40,000 / Platinum 80,000 / Titanium 135,000
     distance 1 status point per mile flown
     price    5 status points per dollar of fare, excluding taxes and fees
     segment  500 status points per segment
     bonus    Silver 25%, Gold 50%, Platinum 100%, Titanium 150%. These add
              REDEEMABLE points on flights under all three earn choices. They do
              NOT add status points (NerdWallet, Frequent Miler; checked Nov 23 2026),
              so this tool never counts them toward a tier.
     award    all three earn STATUS points on award travel: distance by miles,
              segments at the full 500, price at 1 per 20 points redeemed
     zero     Saver and Basic Economy fares earn nothing on any choice
     cards    Ascent 1 per $3, Summit 1 per $2 plus a 10,000 anniversary bonus.
              Card earning is NOT affected by the earning choice.

   Exposes window.HRT_ATMOS; app.js calls .show() from onShow.status.
--------------------------------------------------------------------------- */
(function () {
  "use strict";

  var TIERS = [
    { key: "silver",   name: "Silver",   pts: 20000,  bonus: 0.25 },
    { key: "gold",     name: "Gold",     pts: 40000,  bonus: 0.50 },
    { key: "platinum", name: "Platinum", pts: 80000,  bonus: 1.00 },
    { key: "titanium", name: "Titanium", pts: 135000, bonus: 1.50 }
  ];
  var CARD_CAP = 10000; /* above this, monthly card spend stops being advice */
  var PER_MILE = 1, PER_DOLLAR = 5, PER_SEGMENT = 500;
  var HUAKAI = 1.5; /* Neighbor Island flights for Huakaʻi members, from 1 Jan 2027 */
  var CARDS = {
    none:   { label: "None",   per: 0, anniversary: 0 },
    ascent: { label: "Ascent", per: 3, anniversary: 0 },
    summit: { label: "Summit", per: 2, anniversary: 10000 }
  };

  /* A leg type: typical one-way miles, typical round-trip fare, segments per
     round trip. Editable under "Adjust the details". */
  var LEGS = {
    island: { label: "Inter-island",  miles: 110,  fare: 160, segs: 2 },
    west:   { label: "West Coast",    miles: 2550, fare: 420, segs: 2 },
    far:    { label: "Japan or Australia", miles: 3850, fare: 700, segs: 2 }
  };

  /* Traveller presets. share = how the year's round trips split across legs. */
  var PRESETS = [
    { key: "island", name: "Island hopper",  blurb: "Mostly OGG, KOA, LIH, ITO",
      trips: 14, mix: { island: 1 } },
    { key: "mainland", name: "Mainland a few times", blurb: "LAX, SFO, SEA, LAS",
      trips: 4, mix: { west: 1 } },
    { key: "far", name: "Japan or Australia", blurb: "HND, KIX, SYD",
      trips: 3, mix: { far: 1 } },
    { key: "mix", name: "A bit of everything", blurb: "Islands plus the mainland",
      trips: 10, mix: { island: 0.6, west: 0.3, far: 0.1 } }
  ];

  var ICONS = {
    island: '<path d="M12 21c-4 0-7-1.5-7-1.5M12 21V11M12 11c-3 0-5 1-6 2.5M12 11c3 0 5 1 6 2.5M12 11c-1-2-3-3-5-3M12 11c1-2 3-3 5-3"/>',
    mainland: '<path d="M2 20h20M4 16l5-7 4 3 7-8"/><circle cx="20" cy="4" r="1.6"/>',
    far: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
    mix: '<path d="M4 7h6l4 10h6M4 17h6M18 4l3 3-3 3M18 14l3 3-3 3"/>'
  };


  /* Copy for the three choices. Wording checked against Alaska's own
     "Choose how you earn" page, 7 Oct 2026. Do not soften these: the award
     travel and fine print lines are the parts people get wrong. */
  var OPTIONS = {
    distance: {
      name: "By distance traveled",
      rate: "1 mile flown = 1 point",
      bestFor: "The classic way to earn. Best when most of your flying is long haul.",
      award: "Award flights earn status points by distance too.",
      watch: "From 1 January 2027 this drops cabin bonuses and the 500 point minimum on flights under 500 miles."
    },
    price: {
      name: "By price paid",
      rate: "$1 spent = 5 points",
      bestFor: "Best when you mix trip lengths and cabins, or buy premium seats.",
      award: "Earn 1 status point for every 20 points you redeem on award travel.",
      watch: "Fare and carrier surcharges count. Taxes and fees do not."
    },
    segment: {
      name: "By segments flown",
      rate: "500 points per segment",
      bestFor: "Great for short hop travelers. Alaska names Neighbor Island travel.",
      award: "Award flights earn the full 500 status points per segment.",
      watch: "Every flight pays the same, whether it is 20 minutes or 9 hours."
    }
  };

  var PALETTE = { fly: "#d4722f", card: "#0b7fc0" };

  var state = {
    preset: "island",
    trips: 14,
    card: "ascent",
    spend: 1500,
    current: "none",
    huakai: "yes",
    advanced: false,
    legs: JSON.parse(JSON.stringify(LEGS))
  };

  /* ---------- helpers ---------- */
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function svg(path, size) {
    var s = '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" ' +
            'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
    var w = document.createElement("span"); w.className = "ap-ic"; w.innerHTML = s; return w;
  }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  function presetFor(k) { for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].key === k) return PRESETS[i]; return PRESETS[0]; }
  function bonusFor(k) { for (var i = 0; i < TIERS.length; i++) if (TIERS[i].key === k) return TIERS[i].bonus; return 0; }
  function tierFor(p) { var r = null; for (var i = 0; i < TIERS.length; i++) if (p >= TIERS[i].pts) r = TIERS[i]; return r; }
  function nextTier(p) { for (var i = 0; i < TIERS.length; i++) if (p < TIERS[i].pts) return TIERS[i]; return null; }

  /* ---------- the maths ---------- */
  function compute(huakaiOverride) {
    var p = presetFor(state.preset);
    var hk = huakaiOverride !== undefined ? huakaiOverride : state.huakai === "yes";
    var b = 1 + bonusFor(state.current);
    var total = Math.max(0, +state.trips || 0);
    var miles = 0, dollars = 0, segments = 0;
    Object.keys(p.mix).forEach(function (k) {
      var n = total * p.mix[k];
      var L = state.legs[k];
      var x = (k === "island" && hk) ? HUAKAI : 1;
      miles    += n * (Math.max(0, +L.miles || 0) * 2) * x;
      dollars  += n * Math.max(0, +L.fare || 0) * x;
      segments += n * Math.max(0, +L.segs || 0) * x;
    });
    var c = CARDS[state.card] || CARDS.none;
    var cardPts = (c.per ? (Math.max(0, +state.spend || 0) * 12) / c.per : 0) + c.anniversary;

    var methods = [
      /* status points: the elite bonus is left out on purpose (it adds redeemable points only; fixed Nov 23 2026) */
      { key: "distance", name: "Distance", verb: "by distance", rule: "1 point per mile",      fly: miles * PER_MILE },
      { key: "price",    name: "Price",    verb: "by price",    rule: "5 points per dollar",   fly: dollars * PER_DOLLAR },
      { key: "segment",  name: "Segments", verb: "by segments",  rule: "500 points per flight", fly: segments * PER_SEGMENT }
    ];
    methods.forEach(function (m) { m.total = m.fly + cardPts; });
    var sorted = methods.slice().sort(function (a, z) { return z.total - a.total; });
    return { methods: methods, sorted: sorted, best: sorted[0], runnerUp: sorted[1],
             cardPts: cardPts, bonus: b - 1, miles: miles, dollars: dollars, segments: segments };
  }

  /* ======================= the screens =======================
     Redesigned Oct 13 2026 (Scottie: "must not overwhelm"). One question at
     a time, then one clear answer. The teaching, tier paths, fine tuning,
     questions and fine print are folded away. */
  var Q = window.HRT_QUIZ;
  state.ans = {}; state.step = 0; state.done = false;

  var TRIP_OPTS = [
    { value: 3, label: "A few", sub: "2 to 4 round trips a year" },
    { value: 8, label: "Several", sub: "6 to 10 round trips" },
    { value: 14, label: "A lot", sub: "12 to 16 round trips" },
    { value: 24, label: "All the time", sub: "20 or more round trips" }
  ];
  var SPEND_OPTS = [
    { value: 500, label: "About $500 a month" }, { value: 1500, label: "About $1,500 a month" },
    { value: 3000, label: "About $3,000 a month" }, { value: 6000, label: "$5,000 or more a month" }
  ];
  var CARD_OPTS = [
    { value: "none", label: "No Atmos card" },
    { value: "ascent", label: "Atmos Ascent", sub: "1 status point per $3 spent" },
    { value: "summit", label: "Atmos Summit", sub: "1 per $2, plus 10,000 on your card anniversary" }
  ];

  function fliesIsland() { return !!presetFor(state.preset).mix.island; }
  function steps() { var s = ["preset"]; if (fliesIsland()) s.push("huakai"); s.push("trips", "card"); if (state.card !== "none") s.push("spend"); return s; }
  var HUAKAI_OPTS = [
    { value: "yes", label: "Yes, I'm in Huakaʻi", sub: "50% more on inter-island flights from Jan 1 2027" },
    { value: "no", label: "Not yet", sub: "It's free for Hawaii residents" }
  ];
  function go(i) {
    if (i >= steps().length) state.done = true; else { state.step = Math.max(0, i); state.done = false; }
    paint();
    if (state.done) try { host.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {}
  }
  function pick(key, v) {
    state[key] = v; state.ans[key] = true;
    if (key === "preset") { state.trips = presetFor(v).trips; }
    if (key === "card" && v === "none") state.spend = 0;
    setTimeout(function () { go(state.step + 1); }, 140);
  }

  function questionScreen() {
    var list = steps(), i = Math.min(state.step, list.length - 1), key = list[i], q;
    if (key === "preset") q = { title: "How do you mostly fly?", hint: "Pick the closest. You can fine tune it later.",
      options: PRESETS.map(function (p) { return { value: p.key, label: p.name, sub: p.blurb, icon: ICONS[p.key] }; }) };
    if (key === "huakai") q = { title: "Are you signed up for Huakaʻi by Hawaiian?", hint: "Hawaiian's free program for Hawaii residents. From Jan 1 2027 it adds 50% to the points and status points you earn on inter-island flights, whichever way you choose.", options: HUAKAI_OPTS };
    if (key === "trips") q = { title: "How many round trips a year?", hint: "Paid flights on Alaska or Hawaiian. Count there and back as one.", options: TRIP_OPTS };
    if (key === "card") q = { title: "Do you have an Atmos credit card?", hint: "Card spending earns status points too, whichever way you choose.", options: CARD_OPTS };
    if (key === "spend") q = { title: "How much do you put on it?", hint: "Roughly, per month.", options: SPEND_OPTS };
    var cur = state.ans[key] ? (key === "preset" ? state.preset : key === "huakai" ? state.huakai : key === "trips" ? state.trips : key === "card" ? state.card : state.spend) : null;
    return Q.question({ n: i + 1, total: list.length, title: q.title, hint: q.hint, options: q.options, current: cur,
      onPick: function (v) { pick(key, v); }, onBack: i > 0 ? function () { go(i - 1); } : null });
  }

  function hero(r) {
    var h = el("div", "qz-hero");
    h.appendChild(el("span", "qz-pill", "Your answer"));
    h.appendChild(el("h2", "qz-big ap-hbig", "Earn " + r.best.verb));
    h.appendChild(el("p", "qz-sub", "About " + fmt(r.best.total) + " status points a year"));
    var dflt = r.methods[0];
    h.appendChild(el("p", "qz-line", r.best.key === "distance"
      ? "Good news: if you joined before 2027, distance is what you already have, so there is nothing to change."
      : "If you joined before 2027 and do nothing, you stay on distance, which would cost you about " + fmt(r.best.total - dflt.total) + " status points a year."));
    var reached = tierFor(r.best.total), nxt = nextTier(r.best.total);
    var why = [OPTIONS[r.best.key].rate + ". " + OPTIONS[r.best.key].bestFor];
    why.push(reached ? "That is enough for Atmos " + reached.name + (nxt ? ", and " + fmt(nxt.pts - r.best.total) + " short of " + nxt.name + "." : ", the top tier.")
                     : "That is " + fmt(TIERS[0].pts - r.best.total) + " short of Silver, the first elite tier at 20,000.");
    if (r.cardPts > 0) why.push(fmt(r.cardPts) + " of those come from your card, the same whichever way you choose.");
    if (fliesIsland()) {
      if (state.huakai === "yes") why.push("Includes your Huakaʻi bonus: 50% more on inter-island flights.");
      else { var withHk = compute(true).best; why.push("Join Huakaʻi by Hawaiian (free for Hawaii residents) and this grows to about " + fmt(withHk.total) + " a year " + withHk.verb + "."); }
    }
    h.appendChild(Q.whyList(why));
    var how = el("p", "ap-hhow", "To choose: sign in to Atmos Rewards and open Choose how you earn. It applies to flights from Jan 1 2027, and you can change it once a year.");
    h.appendChild(how);
    var G = window.HRT_ATMOS_GUIDE;
    if (G) h.appendChild(G.extLink("Open Choose how you earn on Atmos Rewards", G.links.choose, "on-dark"));
    return h;
  }

  var MICON = {
    distance: '<path d="M4 18h16M4 18l3-3M4 18l3 3M20 18l-3-3M20 18l-3 3"/><circle cx="12" cy="8" r="3"/>',
    price: '<path d="M12 3v18M16.5 7.5c0-1.9-2-3-4.5-3s-4.5 1.2-4.5 3.2 2 2.8 4.5 3.3 4.5 1.4 4.5 3.4-2 3.1-4.5 3.1-4.5-1.1-4.5-3"/>',
    segment: '<path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" stroke="none"/>'
  };
  var MCOL = { distance: "#5c7fa3", price: "#0b7fc0", segment: "#d4722f" };
  function rankCard(r) {
    var c = el("div", "qz-card");
    c.appendChild(el("h3", "qz-h3", "The three choices, for you"));
    var list = el("div", "qz-rank");
    var max = r.best.total || 1;
    r.sorted.forEach(function (m, i) {
      var row = el("div", "qz-r" + (i === 0 ? " win" : ""));
      var d = Q.icon(MICON[m.key], 17); d.className = "qz-dot"; d.style.background = MCOL[m.key];
      row.appendChild(d);
      var mid = el("div");
      mid.appendChild(el("div", "qz-rn", OPTIONS[m.key].name + (i === 0 ? "  ✓" : "")));
      var tr = el("div", "qz-rt"); var f = el("i"); f.style.width = m.total / max * 100 + "%"; f.style.background = MCOL[m.key];
      tr.appendChild(f); mid.appendChild(tr);
      row.appendChild(mid);
      row.appendChild(el("span", "qz-rv", fmt(m.total)));
      list.appendChild(row);
    });
    c.appendChild(list);
    c.appendChild(el("p", "qz-small", "Status points a year, flights plus card. Saver and Basic Economy fares earn nothing on any choice."));
    return c;
  }

  function tuneBody() {
    var p = presetFor(state.preset);
    var det = el("div", "ap-det ap-tune");
    det.appendChild(el("p", "ap-note", "We used typical numbers for your trips. Change them if yours are different."));
    var tr = el("label", "ap-f");
    tr.appendChild(el("span", "ap-fl", "Round trips a year"));
    var ti = document.createElement("input"); ti.type = "number"; ti.min = 0; ti.value = state.trips; ti.className = "ap-in";
    ti.addEventListener("change", function () { state.trips = Math.max(0, +ti.value || 0); paint(); });
    tr.appendChild(ti); det.appendChild(tr);
    Object.keys(p.mix).forEach(function (k) {
      var L = state.legs[k];
      var r = el("div", "ap-detrow");
      r.appendChild(el("b", null, L.label));
      var g = el("div", "ap-detg");
      [["Miles each way", "miles"], ["Fare per round trip", "fare"], ["Flights per round trip", "segs"]].forEach(function (f) {
        var lab = el("label", "ap-f");
        lab.appendChild(el("span", "ap-fl", f[0]));
        var inp = document.createElement("input");
        inp.type = "number"; inp.min = 0; inp.value = L[f[1]]; inp.className = "ap-in";
        inp.addEventListener("change", function () { L[f[1]] = inp.value; paint(); });
        lab.appendChild(inp);
        g.appendChild(lab);
      });
      r.appendChild(g);
      det.appendChild(r);
    });
    var st = el("label", "ap-f");
    st.appendChild(el("span", "ap-fl", "Status you already hold"));
    var sel = document.createElement("select"); sel.className = "ap-in";
    var o0 = document.createElement("option"); o0.value = "none"; o0.textContent = "None yet"; sel.appendChild(o0);
    TIERS.forEach(function (t) {
      var o = document.createElement("option"); o.value = t.key;
      o.textContent = t.name + " (+" + Math.round(t.bonus * 100) + "% bonus points on flights)";
      if (t.key === state.current) o.selected = true; sel.appendChild(o);
    });
    sel.addEventListener("change", function () { state.current = sel.value; paint(); });
    st.appendChild(sel);
    det.appendChild(st);
    return det;
  }

  function answerChips() {
    var cardLab = { none: "None", ascent: "Ascent", summit: "Summit" };
    var at = function (k) { return steps().indexOf(k); };
    var list = [{ label: "Flying", value: presetFor(state.preset).name, onEdit: function () { go(at("preset")); } }];
    if (fliesIsland()) list.push({ label: "Huakaʻi", value: state.huakai === "yes" ? "Yes" : "Not yet", onEdit: function () { go(at("huakai")); } });
    list.push({ label: "Trips", value: fmt(state.trips) + " a year", onEdit: function () { go(at("trips")); } });
    list.push({ label: "Card", value: cardLab[state.card], onEdit: function () { go(at("card")); } });
    if (state.card !== "none") list.push({ label: "Spend", value: "$" + fmt(state.spend) + "/mo", onEdit: function () { go(at("spend")); } });
    return Q.answers(list, function () { state.ans = {}; go(0); });
  }

  /* The teaching graphic: why a flat 500 changes everything on short hops. */
  function explainCard() {
    var wrap = el("div", "ap-card ap-explain");
    wrap.appendChild(el("h3", "ap-q", "Why the choice matters"));
    wrap.appendChild(el("p", "ap-note", "Segments pay the same 500 points whether you fly 20 minutes or 9 hours. That is what makes short island hops so valuable."));
    var ex = [
      { name: "HNL to OGG", sub: "about 100 miles", miles: 100, fare: 80 },
      { name: "HNL to Tokyo", sub: "about 3,850 miles", miles: 3850, fare: 350 }
    ];
    var g = el("div", "ap-ex");
    ex.forEach(function (f) {
      var vals = [
        { k: "Distance", v: f.miles * PER_MILE },
        { k: "Price",    v: f.fare * PER_DOLLAR },
        { k: "Segments", v: PER_SEGMENT }
      ];
      var top = Math.max.apply(null, vals.map(function (v) { return v.v; }));
      var cc = el("div", "ap-exc");
      var h = el("div", "ap-exh");
      h.appendChild(svg('<path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" stroke="none"/>', 16));
      var ht = el("div");
      ht.appendChild(el("b", null, f.name));
      ht.appendChild(el("span", "ap-exs", f.sub + ", one way"));
      h.appendChild(ht);
      cc.appendChild(h);
      vals.forEach(function (v) {
        var r = el("div", "ap-exr");
        r.appendChild(el("span", "ap-exk", v.k));
        var t = el("div", "ap-extr");
        var b = el("i"); b.style.width = (v.v / top * 100) + "%";
        if (v.k === "Segments") b.className = "hi";
        t.appendChild(b);
        r.appendChild(t);
        r.appendChild(el("span", "ap-exv", fmt(v.v)));
        cc.appendChild(r);
      });
      g.appendChild(cc);
    });
    wrap.appendChild(g);
    wrap.appendChild(el("p", "ap-note", "Points shown are for one flight, before any status bonus. A short hop earns 5 times more on segments than on distance."));
    return wrap;
  }

  /* How to reach each tier, worked out from THIS person's numbers rather than
     a generic article. Collapsed by default so the page stays calm. */
  function pathwaysCard(r) {
    var wrap = el("div", "ap-card");
    wrap.appendChild(el("h3", "ap-q", "How to reach each tier"));
    wrap.appendChild(el("p", "ap-note", "Worked out from what you entered, using your best earning option (" + r.best.name.toLowerCase() + "). Open a tier to see what closes the gap."));

    var trips = Math.max(0, +state.trips || 0);
    var perTrip = trips > 0 ? r.best.fly / trips : 0;

    TIERS.forEach(function (t) {
      var hit = r.best.total >= t.pts;
      var gap = Math.max(0, t.pts - r.best.total);

      var row = el("details", "ap-path" + (hit ? " done" : ""));
      var sum = el("summary", "ap-paths");
      var left = el("span", "ap-pathn");
      left.appendChild(el("b", null, t.name));
      left.appendChild(el("span", "ap-pathp", fmt(t.pts) + " status points"));
      sum.appendChild(left);
      sum.appendChild(el("span", "ap-pathtag" + (hit ? " ok" : ""),
        hit ? "Reached" : fmt(gap) + " to go"));
      row.appendChild(sum);

      var body = el("div", "ap-pathb");
      if (hit) {
        var spare = r.best.total - t.pts;
        body.appendChild(el("p", null, "Your plan already gets you to " + t.name + " with " + fmt(r.best.total) + " points, " +
          (spare > 0 ? fmt(spare) + " more than the " + fmt(t.pts) + " needed." : "which is exactly the number needed, with nothing to spare.")));
      } else {
        var ways = el("ul", "ap-ways");
        var reachable = false, hardSoFar = false;
        if (perTrip > 0) {
          var more = Math.ceil(gap / perTrip);
          if (more > 40) {
            hardSoFar = true;
            ways.appendChild(el("li", null, "Flying alone will not get you here. It would take about " + more + " more round trips a year on top of the " + trips + " you already fly."));
          } else {
            reachable = true;
            ways.appendChild(el("li", null, "Fly " + more + " more round " + (more === 1 ? "trip" : "trips") + " like the ones you described, " + (trips + more) + " a year in total."));
          }
        }
        var tooBig = [];
        Object.keys(CARDS).forEach(function (k) {
          var c = CARDS[k];
          if (!c.per) return;
          var held = state.card === k;
          var need = Math.ceil(((gap - (held ? 0 : c.anniversary)) * c.per) / 12 / 50) * 50;
          if (need <= 0) return;
          var earns = "It earns 1 point per $" + c.per + (c.anniversary ? ", plus " + fmt(c.anniversary) + " on your card anniversary" : "") + ".";
          if (need > CARD_CAP) {
            tooBig.push({ label: c.label, need: need });
          } else if (held) {
            reachable = true;
            ways.appendChild(el("li", "ap-cardway", "Put about $" + fmt(need) + " a month on your Atmos " + c.label +
              " card, on top of what you already spend. " + earns));
          } else {
            reachable = true;
            ways.appendChild(el("li", "ap-cardway", "Get the Atmos " + c.label + " card and put about $" + fmt(need) +
              " a month on it. " + earns));
          }
        });
        /* One honest line beats repeating "not realistic" once per card. */
        if (tooBig.length && !ways.querySelector("li.ap-cardway")) {
          tooBig.sort(function (a, b) { return a.need - b.need; });
          var cheapest = tooBig[0];
          var li = el("li", null, "Card spend alone will not get you here" + (hardSoFar ? " either" : "") +
            ". Even the Atmos " + cheapest.label + " card would need about $" + fmt(cheapest.need) + " a month.");
          ways.appendChild(li);
          hardSoFar = true;
        }
        body.appendChild(ways);
        body.appendChild(el("p", "ap-note", reachable
          ? "Any mix of these works too. The gap is " + fmt(gap) + " points."
          : "The gap is " + fmt(gap) + " points. From where you are now this tier usually means a real change in how you travel, such as regular long haul trips, rather than more of the same flying."));
      }
      row.appendChild(body);
      wrap.appendChild(row);
    });
    return wrap;
  }

  var FAQ = [
    ["What is a status point?",
     "It is the score that decides your elite tier. It is separate from the points you spend on award flights, and the two are earned at different rates."],
    ["Where do I actually make the choice?",
     "In your Atmos Rewards account, under Choose how you earn. Selections opened on 1 October 2026 and apply to flights on or after 1 January 2027."],
    ["Can I change my mind later?",
     "Once per calendar year, for future travel. That is why it is worth getting right the first time."],
    ["What happens if I do nothing?",
     "If you joined before 2027, you keep earning by distance traveled. New members who join from Jan 1 2027 start on price paid. For a lot of Hawaii residents who fly short hops, distance is the worst of the three."],
    ["Do award flights earn status points?",
     "Yes, on all three choices, and only status points. By distance you earn on the miles flown. By segments you earn the full 500 per segment. By price you earn 1 status point for every 20 points you redeem."],
    ["Does credit card spend really count?",
     "Yes, and it is the one part your earning choice does not change. The Ascent and business cards earn 1 status point per $3 spent, and the Summit card earns 1 per $2 plus a 10,000 point bonus on your card anniversary."],
    ["What is Huakaʻi by Hawaiian, and does it change my choice?",
     "Huakaʻi is Hawaiian's free program for Hawaii residents. From Jan 1 2027 it adds 50% to the points and status points you earn on Neighbor Island flights, under all three choices, so an inter-island segment pays 750 instead of 500. Because it boosts all three the same way, it rarely changes which choice wins, but it makes inter-island flying worth a lot more."],
    ["Does having status help me earn faster?",
     "Yes. Silver adds 25%, Gold 50%, Platinum 100% and Titanium 150%, and those bonuses apply across all three earning choices."],
    ["Is there anything that earns nothing?",
     "Saver and Basic Economy fares earn no points and no status points, whichever option you pick. That one catches people out."]
  ];

  function faqCard() {
    var wrap = el("div", "ap-card");
    wrap.appendChild(el("h3", "ap-q", "Common questions"));
    FAQ.forEach(function (qa) {
      var d = el("details", "ap-faq");
      var sm = el("summary", null, qa[0]);
      d.appendChild(sm);
      d.appendChild(el("p", null, qa[1]));
      wrap.appendChild(d);
    });
    return wrap;
  }

  function footerCard(r) {
    var wrap = el("div", "ap-card");
    var ul = el("ul", "ap-list");
    if (r.cardPts > 0) ul.appendChild(el("li", null, "Your card adds " + fmt(r.cardPts) + " points, and that part is the same whichever option you pick."));
    if (r.bonus > 0) ul.appendChild(el("li", null, "Your current status adds " + Math.round(r.bonus * 100) + "% bonus points you can spend on flights. Those do not count toward status, so they are not in the numbers above."));
    ul.appendChild(el("li", null, "You can change your choice once per calendar year. Members who joined before 2027 and do nothing stay on distance. New members from Jan 1 2027 start on price."));
    wrap.appendChild(ul);
    var fine = el("ul", "ap-list");
    fine.appendChild(el("li", null, "Saver and Basic Economy fares earn no points and no status points on any of the three choices."));
    fine.appendChild(el("li", null, "Award flights earn status points only, not points you can spend."));
    fine.appendChild(el("li", null, "From 1 January 2027 the distance option no longer includes class of service bonuses or the 500 point minimum on flights under 500 miles."));
    fine.appendChild(el("li", null, "Earning by price excludes taxes and fees. It includes carrier imposed surcharges and eligible paid seats on Alaska and Hawaiian."));
    fine.appendChild(el("li", null, "Booking a partner directly, other than American Airlines, earns at partner rates rather than 5 points per dollar."));
    wrap.appendChild(fine);
    wrap.appendChild(el("p", "ap-note", "Estimates for planning only, based on Atmos Rewards rates published as of October 2026. Confirm the current rules in your Atmos Rewards account before you make your choice."));
    return wrap;
  }

  /* ---------- render ---------- */
  var host = null;
  function paint() {
    if (!host) return;
    host.innerHTML = "";
    var wrap = el("div", "qz-wrap");
    if (!state.done) {
      wrap.appendChild(questionScreen());
      wrap.appendChild(el("p", "ap-reassure", "Under a minute. Nothing is saved or shared."));
    } else {
      var r = compute();
      wrap.appendChild(answerChips());
      wrap.appendChild(hero(r));
      wrap.appendChild(rankCard(r));
      wrap.appendChild(Q.next([
        ["communities", "Atmos Community Calculator", "See which Community gives you the most each year"],
        ["atmos", "Scottie’s Atmos Points Calendar", "Find award seats to use your points (HRT PRO)"],
        ["wallet", "My Wallet", "Track your Atmos card's perks and renewal date"]
      ]));
      wrap.appendChild(Q.more("ap-tiers", "How to reach each tier", "Silver, Gold, Platinum, Titanium", function () { return pathwaysCard(compute()); }));
      wrap.appendChild(Q.more("ap-tune", "Fine tune", "Miles, fares and status you already hold", tuneBody));
      wrap.appendChild(Q.more("ap-faq", "Common questions", null, faqCard));
      wrap.appendChild(Q.more("ap-fine", "Fine print", null, function () { return footerCard(compute()); }));
    }
    host.appendChild(wrap);
    if (window.HRT_ATMOS_GUIDE) window.HRT_ATMOS_GUIDE.mark("earn", state.done ? compute().best.key : null);
  }
  function redraw() { paint(); }

  function styles() {
    if (document.getElementById("ap-css")) return;
    var s = document.createElement("style"); s.id = "ap-css";
    s.textContent = [
      ".ap-grid{display:grid;grid-template-columns:minmax(280px,360px) 1fr;gap:16px;align-items:start}",
      "@media (max-width:920px){.ap-grid{grid-template-columns:1fr}}",
      ".ap-card{border:1px solid var(--line);border-radius:var(--radius,16px);background:var(--surface);box-shadow:var(--shadow);padding:16px;margin-bottom:14px}",
      ".ap-q{margin:0 0 11px;font-size:15px;color:var(--text)}",
      ".ap-note{margin:0 0 10px;font-size:11.5px;color:var(--muted);line-height:1.5}",
      ".ap-ic{display:inline-flex;color:var(--coral)}",
      /* presets */
      ".ap-presets{display:grid;grid-template-columns:1fr 1fr;gap:9px}",
      ".ap-p{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;font:inherit;cursor:pointer;padding:12px 11px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface-2,#f7f9fb);color:var(--text)}",
      ".ap-p b{font-size:13px;line-height:1.25}",
      ".ap-p span{font-size:10.5px;color:var(--muted);font-weight:600;line-height:1.3}",
      ".ap-p:hover{border-color:var(--coral)}",
      ".ap-p.on{border-color:var(--coral);background:color-mix(in srgb,var(--coral) 10%,var(--surface));box-shadow:0 0 0 1px var(--coral) inset}",
      /* sliders */
      ".ap-sl{margin-bottom:14px}",
      ".ap-slh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}",
      ".ap-sll{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}",
      ".ap-slv{font-size:15px;font-weight:800;color:var(--text);font-variant-numeric:tabular-nums}",
      ".ap-range{width:100%;accent-color:var(--coral);height:22px}",
      ".ap-cardsel{margin-bottom:14px}",
      ".ap-seg3{display:flex;gap:6px;margin-top:5px}",
      ".ap-segb{flex:1;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;padding:8px 6px;border-radius:9px;border:1.5px solid var(--line);background:var(--surface);color:var(--text)}",
      ".ap-segb.on{border-color:var(--coral);background:color-mix(in srgb,var(--coral) 12%,var(--surface))}",
      ".ap-adv{font:inherit;font-size:12px;font-weight:700;color:var(--muted);background:none;border:0;padding:4px 0;cursor:pointer;text-decoration:underline}",
      ".ap-adv:hover{color:var(--coral)}",
      ".ap-det{margin-top:10px;padding-top:11px;border-top:1px solid var(--line)}",
      ".ap-detrow{margin-bottom:11px}",
      ".ap-detrow>b{display:block;font-size:12.5px;margin-bottom:5px;color:var(--text)}",
      ".ap-detg{display:grid;grid-template-columns:1fr 1fr;gap:7px}",
      ".ap-f{display:flex;flex-direction:column;gap:3px}",
      ".ap-fl{font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.03em}",
      ".ap-in{font:inherit;font-size:13px;font-weight:700;color:var(--text);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:6px 8px;width:100%;box-sizing:border-box}",
      /* the answer */
      ".ap-answer{background:linear-gradient(130deg,#141b24 0%,#1f2a38 70%,#22304a 100%);border-color:rgba(242,184,75,.45)}",
      ".ap-answer .ap-pill{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#1a1204;background:linear-gradient(135deg,#f5c75a,#d97040);border-radius:999px;padding:4px 10px}",
      ".ap-answer .ap-big{margin:10px 0 4px;color:#fff;font-size:30px;line-height:1.1}",
      "@media (max-width:560px){.ap-answer .ap-big{font-size:24px}}",
      ".ap-answer .ap-bigsub{margin:0;color:#dce6f1;font-size:14px}",
      ".ap-answer .ap-cost{margin:11px 0 0;color:#f5c75a;font-size:13.5px;font-weight:700}",
      ".ap-answer .ap-tierline{margin:12px 0 0;color:#c7d4e2;font-size:12.5px}",
      ".ap-ladder{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:16px}",
      ".ap-badge{text-align:center;padding:9px 4px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05)}",
      ".ap-badge b{display:block;font-size:11.5px;color:#9fb2c7;margin-top:3px}",
      ".ap-badge span{display:block;font-size:10px;color:#7c8ea3;font-variant-numeric:tabular-nums}",
      ".ap-bdot{display:block;width:17px;height:17px;line-height:17px;border-radius:50%;margin:0 auto;background:rgba(255,255,255,.1);color:transparent;font-size:10px;font-style:normal;font-weight:800}",
      ".ap-badge.hit{border-color:rgba(242,184,75,.55);background:rgba(242,184,75,.12)}",
      ".ap-badge.hit .ap-bdot{background:linear-gradient(135deg,#f5c75a,#d97040);color:#1a1204}",
      ".ap-badge.hit b{color:#fff}",
      ".ap-badge.hit span{color:#f5c75a}",
      /* compare */
      ".ap-legend{display:flex;gap:14px;margin:-2px 0 11px}",
      ".ap-lg{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:var(--muted)}",
      ".ap-sw{width:10px;height:10px;border-radius:3px;display:inline-block}",
      ".ap-bars{display:flex;flex-direction:column;gap:9px}",
      ".ap-bar{display:grid;grid-template-columns:104px 1fr 70px;gap:10px;align-items:center}",
      ".ap-barl{font-size:12.5px;font-weight:700;color:var(--text)}",
      ".ap-bar.best .ap-barl:after{content:'Best';display:inline-block;margin-left:6px;font-size:9px;font-weight:800;text-transform:uppercase;color:#1a1204;background:linear-gradient(135deg,#f5c75a,#d97040);border-radius:999px;padding:1px 6px}",
      ".ap-track{display:flex;gap:2px;height:20px}",
      ".ap-seg{display:block;height:100%;border-radius:0 4px 4px 0;min-width:2px}",
      ".ap-seg:first-child{border-radius:4px 0 0 4px}",
      ".ap-seg.fly{background:" + PALETTE.fly + "}",
      ".ap-seg.card{background:" + PALETTE.card + "}",
      ".ap-barv{text-align:right;font-weight:800;font-size:14px;color:var(--text);font-variant-numeric:tabular-nums}",
      /* explainer */
      ".ap-ex{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:4px 0 10px}",
      "@media (max-width:620px){.ap-ex{grid-template-columns:1fr}.ap-bar{grid-template-columns:70px 1fr 62px}}",
      ".ap-exc{border:1px solid var(--line);border-radius:12px;padding:11px;background:var(--surface-2,#f7f9fb)}",
      ".ap-exh{display:flex;gap:8px;align-items:flex-start;margin-bottom:9px}",
      ".ap-exh b{display:block;font-size:12.5px;color:var(--text)}",
      ".ap-exs{display:block;font-size:10.5px;color:var(--muted);font-weight:600}",
      ".ap-exr{display:grid;grid-template-columns:58px 1fr 42px;gap:7px;align-items:center;margin-bottom:5px}",
      ".ap-exk{font-size:10.5px;font-weight:700;color:var(--muted)}",
      ".ap-extr{height:12px;background:var(--line);border-radius:4px;overflow:hidden}",
      ".ap-extr i{display:block;height:100%;border-radius:4px;background:var(--muted);opacity:.55}",
      ".ap-extr i.hi{background:" + PALETTE.fly + ";opacity:1}",
      ".ap-exv{font-size:11px;font-weight:800;color:var(--text);text-align:right;font-variant-numeric:tabular-nums}",
      /* tier pathways */
      ".ap-path{border:1px solid var(--line);border-radius:12px;margin-bottom:7px;background:var(--surface-2,#f7f9fb);overflow:hidden}",
      ".ap-path[open]{border-color:var(--coral)}",
      ".ap-path.done{background:color-mix(in srgb,#3fce7f 7%,var(--surface))}",
      ".ap-paths{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;cursor:pointer;list-style:none}",
      ".ap-paths::-webkit-details-marker{display:none}",
      ".ap-pathn b{font-size:13.5px;color:var(--text)}",
      ".ap-pathp{display:block;font-size:10.5px;color:var(--muted);font-weight:600;font-variant-numeric:tabular-nums}",
      ".ap-pathtag{font-size:11px;font-weight:800;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px 10px;white-space:nowrap;font-variant-numeric:tabular-nums}",
      ".ap-pathtag.ok{color:#1c6b40;background:color-mix(in srgb,#3fce7f 16%,var(--surface));border-color:color-mix(in srgb,#3fce7f 38%,var(--line))}",
      /* in dark mode the mixed background goes dark, so the dark green text has to go light */
      ":root[data-theme=\"dark\"] .ap-pathtag.ok{color:#7fe3ab}",
      ".ap-pathb{padding:0 13px 12px;font-size:12.5px;color:var(--text);line-height:1.55}",
      ".ap-ways{margin:0 0 7px;padding-left:17px}",
      ".ap-ways li{margin-bottom:6px}",
      /* faq */
      ".ap-faq{border-bottom:1px solid var(--line);padding:9px 0}",
      ".ap-faq:last-child{border-bottom:0;padding-bottom:0}",
      ".ap-faq summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--text);list-style:none}",
      ".ap-faq summary::-webkit-details-marker{display:none}",
      ".ap-faq summary:before{content:'+';display:inline-block;width:15px;font-weight:800;color:var(--coral)}",
      ".ap-faq[open] summary:before{content:'\\2212'}",
      ".ap-faq p{margin:7px 0 2px 15px;font-size:12.5px;color:var(--muted);line-height:1.6}",
      ".ap-list{margin:0 0 10px;padding-left:17px;font-size:12.5px;color:var(--text);line-height:1.55}",
      ".ap-list li{margin-bottom:6px}",
      /* the three choices: the point of the whole tool */
      ".ap-opts{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:16px 0 0}",
      "@media (max-width:760px){.ap-opts{grid-template-columns:1fr}.ap-answer .ap-opt.win{order:-1}.ap-answer .ap-ribbon.off{display:none}}",
      ".ap-answer .ap-opt{display:flex;flex-direction:column;padding:12px 12px 13px;border-radius:13px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05)}",
      ".ap-answer .ap-opt.win{border-color:rgba(242,184,75,.65);background:rgba(242,184,75,.1);box-shadow:0 0 0 1px rgba(242,184,75,.3) inset}",
      ".ap-answer .ap-ribbon{display:block;min-height:15px;font-size:9.5px;font-weight:800;letter-spacing:.55px;text-transform:uppercase;color:#f5c75a}",
      ".ap-answer .ap-ribbon.off{visibility:hidden}",
      ".ap-answer .ap-optn{margin:3px 0 1px;font-size:13.5px;font-weight:800;color:#fff;line-height:1.2}",
      ".ap-answer .ap-optr{font-size:11px;font-weight:700;color:#9fb2c7}",
      ".ap-answer .ap-optv{margin-top:9px;font-size:25px;font-weight:800;color:#fff;line-height:1;font-variant-numeric:tabular-nums}",
      ".ap-answer .ap-opt.win .ap-optv{color:#f5c75a}",
      ".ap-answer .ap-optu{font-size:10.5px;font-weight:700;color:#9fb2c7;margin-top:3px}",
      ".ap-answer .ap-opt .ap-track{height:7px;margin:10px 0 0;border-radius:4px;overflow:hidden;background:rgba(255,255,255,.08)}",
      ".ap-answer .ap-optb{margin:10px 0 0;font-size:11.5px;line-height:1.5;color:#dce6f1}",
      ".ap-answer .ap-opta{margin:6px 0 0;font-size:11px;line-height:1.5;color:#9fb2c7}",
      ".ap-answer .ap-legend{margin:12px 0 0}",
      ".ap-answer .ap-lg{color:#9fb2c7}",
      ".qz-mb .ap-card{border:0;box-shadow:none;padding:0;margin:0;background:none}",
      ".qz-mb .ap-q{display:none}",
      ".qz-hero .ap-hbig{margin-top:14px}",
      ".qz-hero .ap-hhow{margin:14px 0 0;font-size:12.5px;color:#9fb2c7;line-height:1.5}",
      ".ap-reassure{text-align:center;font-size:12.5px;color:var(--muted);margin:4px 0 0}",
      ".ap-tune{border-top:0;margin-top:0;padding-top:0}",
      ".ap-tune>.ap-f{margin-bottom:12px}",
      ".ap-in{font-size:16px}",
      /* collapsed detail sections */
      ".ap-sec{border:1px solid var(--line);border-radius:var(--radius,16px);background:var(--surface);box-shadow:var(--shadow);margin-bottom:10px}",
      ".ap-secs{cursor:pointer;list-style:none;padding:14px 16px;font-size:13.5px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:9px}",
      ".ap-secs::-webkit-details-marker{display:none}",
      ".ap-secs:before{content:\'\';width:8px;height:8px;border-right:2px solid var(--coral);border-bottom:2px solid var(--coral);transform:rotate(-45deg);margin-left:2px;transition:transform .15s}",
      ".ap-sec[open] .ap-secs:before{transform:rotate(45deg)}",
      ".ap-secb{padding:0 16px 14px}",
      ".ap-secb .ap-card{border:0;box-shadow:none;padding:0;margin:0;background:none}",
      ".ap-secb .ap-q{display:none}",
    ].join("");
    document.head.appendChild(s);
  }

  window.HRT_ATMOS = {
    _test: { compute: compute, tierFor: tierFor, state: state, PRESETS: PRESETS },
    show: function () {
      if (window.HRT_QUIZ) window.HRT_QUIZ.css();
      styles();
      host = document.getElementById("as-host");
      if (host && !host.getAttribute("data-ready")) { host.setAttribute("data-ready", "1"); paint(); }
      if (window.HRT_ATMOS_GUIDE) window.HRT_ATMOS_GUIDE.mount("earn");
    }
  };
})();
