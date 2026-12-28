/* The thinking behind "My trip" on Scottie's Tokyo Picks: one list of stops, in order. No days, no times (Scottie, Dec 26: keep it simple).
   Test: node assets/tokyo-trip.test.mjs from hrt-app/hrt-app.
   A trip: { v:1, link:false (just a list; true connects the stops into a route, Scottie Dec 28), me:true (start from GPS), from:{n,ll}|null (a station or their hotel), stops:[pid,...] }
   The person's live location is never stored, only the choice to use it.
   pid is the Place ID from Scottie's sheet ("TKY-005"), so a trip survives when the list is updated. */
(function (root) {
  "use strict";
  var MAX = 80;
  /* Whatever was stored becomes a trip we can trust. Anything odd is dropped, never shown. */
  function clean(x) {
    var t = { v: 1, link: false, me: false, from: null, stops: [] }, seen = {}; if (!x || typeof x !== "object") return t;
    t.link = x.link === true; t.me = x.me === true;
    if (x.from && typeof x.from.n === "string" && Array.isArray(x.from.ll) && x.from.ll.length === 2 && x.from.ll.every(function (n) { return typeof n === "number" && isFinite(n); })) t.from = { n: x.from.n.slice(0, 60), ll: x.from.ll.slice() };
    /* The first preview kept days; their stops simply join the list. */
    var a = Array.isArray(x.stops) ? x.stops : [].concat.apply([], (Array.isArray(x.days) ? x.days : []).concat(Array.isArray(x.later) ? x.later : []));
    t.stops = a.filter(function (i) { return typeof i === "string" && /^TKY-\d{1,5}$/.test(i) && !seen[i] && (seen[i] = 1); }).slice(0, MAX);
    return t;
  }
  function has(t, id) { return t.stops.indexOf(id) > -1; }
  function add(t, id) { if (!has(t, id) && t.stops.length < MAX) t.stops.push(id); return t; }
  function remove(t, id) { t.stops = t.stops.filter(function (i) { return i !== id; }); return t; }
  function nudge(t, id, by) { var d = t.stops, i = d.indexOf(id), j = i + by; if (i > -1 && j > -1 && j < d.length) { d[i] = d[j]; d[j] = id; } return t; }
  /* A new order for the list. Anything another device added in the meantime stays, at the end. */
  function arrange(t, ids) { var was = t.stops; t.stops = ids.filter(function (i) { return was.indexOf(i) > -1; }); was.forEach(function (i) { add(t, i); }); return t; }
  function km(a, b) { var r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function length(a, from) { var c = from && a.length ? km(from, a[0].ll) : 0; for (var i = 1; i < a.length; i++) c += km(a[i - 1].ll, a[i].ll); return c; }
  /* Shortest path: go to the closest next place, then untangle. */
  function shortest(items, from) {
    var left = items.slice(), out = [], at = from || (items[0] && items[0].ll), i, j;
    while (left.length) { left.sort(function (x, y) { return km(at, x.ll) - km(at, y.ll); }); out.push(left.shift()); at = out[out.length - 1].ll; }
    var best = length(out, from), better = true, guard = 0;
    while (better && guard++ < 40) {
      better = false;
      for (i = 0; i < out.length; i++) for (j = 0; j < out.length; j++) {
        if (i === j) continue;
        var a = out.slice(); a.splice(j, 0, a.splice(i, 1)[0]); var n = length(a, from);
        if (i < j) { var b = out.slice(0, i).concat(out.slice(i, j + 1).reverse(), out.slice(j + 1)), m = length(b, from); if (m < n) { a = b; n = m; } }
        if (n < best - 1e-6) { best = n; out = a; better = true; }
      }
    }
    return out;
  }
  root.HRT_TOKYO_TRIP = { MAX: MAX, clean: clean, has: has, add: add, remove: remove, nudge: nudge, arrange: arrange, shortest: shortest, length: length };
})(typeof window !== "undefined" ? window : globalThis);
