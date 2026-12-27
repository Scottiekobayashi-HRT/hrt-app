/* The thinking behind "My trip" on Scottie's Tokyo Picks: what a saved trip looks like, how places get
   sorted into days, and the rough clock. No screen code here, so it can be tested on its own
   (node assets/tokyo-trip.test.mjs from hrt-app/hrt-app).
   A trip: { v:1, from:{n,ll}|null, date:"2027-04-03"|"", t0:570 (minutes, 9:30 AM), days:[[pid,...],...], later:[pid,...] }
   pid is the Place ID from Scottie's sheet ("TKY-005"), so a trip survives when the list is updated. */
(function (root) {
  "use strict";
  var MAX = 80, MAX_DAYS = 14, FULL = 600; /* a full day: 10 hours of stops and getting around */
  var STAY = { coffee: 40, tea: 45, sweets: 25, bakery: 20, bites: 20, noodles: 45, sushi: 60, meat: 75, izakaya: 90, japanese: 75, western: 60, bars: 75, music: 75, shops: 40, classes: 120, baths: 90, beauty: 90, fun: 90, hotels: 60, landmarks: 45, shrines: 40, museums: 90, parks: 45, streets: 45, areas: 90 };
  var EARLY = { bakery: 1, coffee: 1, shrines: 1, parks: 1 }, LATE = { izakaya: 1, bars: 1, music: 1 };
  function rank(k) { return LATE[k] ? 2 : EARLY[k] ? 0 : 1; }
  function stay(k) { return STAY[k] || 45; }
  function empty() { return { v: 1, from: null, date: "", t0: 570, days: [[]], later: [] }; }
  /* Whatever was stored becomes a trip we can trust. Anything odd is dropped, never shown. */
  function clean(x) {
    var t = empty(), seen = {}; if (!x || typeof x !== "object") return t;
    var ids = function (a) { return (Array.isArray(a) ? a : []).filter(function (i) { return typeof i === "string" && /^TKY-\d{1,5}$/.test(i) && !seen[i] && Object.keys(seen).length < MAX && (seen[i] = 1); }); };
    if (x.from && typeof x.from.n === "string" && Array.isArray(x.from.ll) && x.from.ll.length === 2 && x.from.ll.every(function (n) { return typeof n === "number" && isFinite(n); })) t.from = { n: x.from.n.slice(0, 60), ll: x.from.ll.slice() };
    if (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x.date || "")) t.date = x.date;
    if (typeof x.t0 === "number" && x.t0 >= 300 && x.t0 <= 1200) t.t0 = Math.round(x.t0);
    if (Array.isArray(x.days) && x.days.length) t.days = x.days.slice(0, MAX_DAYS).map(ids);
    t.later = ids(x.later);
    return t;
  }
  function all(t) { return [].concat.apply([], t.days).concat(t.later); }
  function has(t, id) { return all(t).indexOf(id) > -1; }
  function remove(t, id) { var f = function (i) { return i !== id; }; t.days = t.days.map(function (d) { return d.filter(f); }); t.later = t.later.filter(f); return t; }
  function add(t, id) { if (!has(t, id) && all(t).length < MAX) t.later.push(id); return t; }
  /* to: day number from 0, or -1 for "save for later". */
  function move(t, id, to) { if (!has(t, id)) return t; remove(t, id); (to < 0 || !t.days[to] ? t.later : t.days[to]).push(id); return t; }
  function nudge(t, id, by) { t.days.forEach(function (d) { var i = d.indexOf(id), j = i + by; if (i > -1 && j > -1 && j < d.length) { d[i] = d[j]; d[j] = id; by = 0; } }); return t; }
  function setDays(t, n) {
    n = Math.max(1, Math.min(MAX_DAYS, n));
    while (t.days.length < n) t.days.push([]);
    while (t.days.length > n) t.later = t.days.pop().concat(t.later);
    return t;
  }

  function km(a, b) { var r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function r5(n) { return Math.max(5, Math.round(n / 5) * 5); }
  /* Same rough math as the place card. */
  function leg(a, b, car) {
    var d = km(a, b), w = r5(d * 1.3 / 4.6 * 60);
    if (car) return { min: r5(15 + d * 1.4 / 35 * 60), how: "driving" };
    return w <= 25 ? { min: w, how: "walking" } : { min: r5(12 + d * 1.3 / 30 * 60), how: "transit" };
  }
  function car(a, b) { return !!((a && a.mode) || (b && b.mode)); }

  /* Shortest path that still makes sense on a clock: coffee and shrines early, bars last. */
  function order(items, from) {
    var cost = function (a) {
      var c = 0, i, j; if (from && a.length) c += km(from, a[0].ll);
      for (i = 0; i < a.length; i++) { if (i) c += km(a[i - 1].ll, a[i].ll); for (j = i + 1; j < a.length; j++) { var x = rank(a[i].kind) - rank(a[j].kind); if (x > 0) c += rank(a[i].kind) === 2 ? 60 : 1.2; } }
      return c;
    };
    var left = items.slice(), out = [], at = from || null;
    while (left.length) { left.sort(function (x, y) { return at ? km(at, x.ll) - km(at, y.ll) : 0; }); out.push(left.shift()); at = out[out.length - 1].ll; }
    out = out.sort(function (x, y) { return (rank(x.kind) === 2) - (rank(y.kind) === 2); });
    var best = cost(out), better = true, guard = 0;
    while (better && guard++ < 60) {
      better = false;
      for (var i = 0; i < out.length; i++) for (var j = 0; j < out.length; j++) {
        if (i === j) continue;
        var a = out.slice(); a.splice(j, 0, a.splice(i, 1)[0]); var b = out.slice(); if (i < j) b = b.slice(0, i).concat(b.slice(i, j + 1).reverse(), b.slice(j + 1));
        [a, b].forEach(function (c) { var n = cost(c); if (n < best - 1e-6) { best = n; out = c; better = true; } });
      }
    }
    return out;
  }
  /* Places close together land on the same day. What doesn't fit comes back in "left". */
  function plan(items, n, from) {
    var k = Math.min(n, items.length), left = [], i;
    var load = function (g) { return g.reduce(function (s, p) { return s + stay(p.kind) + (p.mode ? 90 : 20); }, 0); };
    if (!k) return { days: Array.apply(null, Array(n)).map(function () { return []; }), left: [] };
    var mean = function (g) { return [g.reduce(function (s, p) { return s + p.ll[0]; }, 0) / g.length, g.reduce(function (s, p) { return s + p.ll[1]; }, 0) / g.length]; };
    var mid = mean(items), seeds = [items.slice().sort(function (a, b) { return km(mid, b.ll) - km(mid, a.ll); })[0].ll];
    var near = function (p) { return Math.min.apply(null, seeds.map(function (s) { return km(s, p.ll); })); };
    while (seeds.length < k) seeds.push(items.slice().sort(function (a, b) { return near(b) - near(a); })[0].ll);
    var groups, share = Math.min(FULL, load(items) / k * 1.25 + 60);
    for (i = 0; i < 12; i++) {
      groups = seeds.map(function () { return []; }); left = [];
      var gap = function (p) { var d = seeds.map(function (s) { return km(s, p.ll); }).sort(function (a, b) { return a - b; }); return d.length > 1 ? d[1] - d[0] : 0; };
      items.slice().sort(function (a, b) { return gap(b) - gap(a); }).forEach(function (p) {
        var o = seeds.map(function (s, x) { return x; }).sort(function (a, b) { return km(seeds[a], p.ll) - km(seeds[b], p.ll); });
        var fit = function (cap) { return o.filter(function (x) { return !groups[x].length || load(groups[x].concat(p)) <= cap; })[0]; };
        var g = fit(share); if (g === undefined) g = fit(FULL);
        if (g === undefined) left.push(p); else groups[g].push(p);
      });
      seeds = groups.map(function (g, x) { return g.length ? mean(g) : seeds[x]; });
    }
    /* Keeping days even can strand a place far from its neighbors. If it's clearly closer to another day with room, move it. */
    for (var turn = 0; turn < 3; turn++) groups.forEach(function (g, x) { g.slice().forEach(function (p) {
      if (g.length < 2) return; var h = -1, d = km(mean(g.filter(function (q) { return q !== p; })), p.ll) - 1.5;
      groups.forEach(function (o, y) { if (y !== x && o.length && load(o.concat(p)) <= FULL) { var e = km(mean(o), p.ll); if (e < d) { d = e; h = y; } } });
      if (h > -1) { g.splice(g.indexOf(p), 1); groups[h].push(p); }
    }); });
    var days = groups.filter(function (g) { return g.length; }).sort(function (a, b) { return b.length - a.length; }).map(function (g) { return order(g, from).map(function (p) { return p.pid; }); });
    while (days.length < n) days.push([]);
    return { days: days, left: left.map(function (p) { return p.pid; }) };
  }
  /* The rough clock for one day. Bars and izakaya wait until 5 PM. */
  function clock(stops, from, t0) {
    var t = t0, at = from ? { ll: from } : null, out = stops.map(function (p) {
      var l = at ? leg(at.ll, p.ll, car(at, p)) : null; if (l) t += l.min;
      t = Math.ceil(t / 5) * 5; if (rank(p.kind) === 2 && t < 1020) t = 1020;
      var r = { p: p, at: t, leg: l, stay: stay(p.kind) }; t += r.stay; at = p; return r;
    });
    return { stops: out, end: t };
  }
  function hm(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), x = m % 60; return (h % 12 || 12) + ":" + (x < 10 ? "0" : "") + x + (h < 12 ? " AM" : " PM"); }
  root.HRT_TOKYO_TRIP = { MAX: MAX, MAX_DAYS: MAX_DAYS, empty: empty, clean: clean, all: all, has: has, add: add, remove: remove, move: move, nudge: nudge, setDays: setDays, plan: plan, order: order, clock: clock, leg: leg, hm: hm };
})(typeof window !== "undefined" ? window : globalThis);
