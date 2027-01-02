/* Which card did they mean? (Jan 1, 2027, Scottie)
   SECRECY RULE: never show members a list of card names, or they may apply for one without Scottie's link.
   They type the name in their own words. Only AFTER they tap Save do we say a name back, and never more than 2, and only when their own
   words already point to those cards. A bank's name alone ("Chase") never gets a card name back. Used by My Stuff and /welcome. */
(function () {
  var SKIP = /^(a|an|the|my|our|his|her|old|new|first|card|cards|credit|from|for|of|visa|signature|infinite|mastercard|mc|world|elite|airlines?|rewards?|rapid|skymiles|honors|bonvoy|personal|one|i|think|and|with)$/;
  var BANK = { chase: 1, amex: 1, capone: 1, boa: 1, barclays: 1, citi: 1 };
  var EXTRA = { "chase-sapphire-preferred": "csp", "chase-sapphire-reserve": "csr", "chase-freedom-unlimited": "cfu", "chase-freedom-flex": "cff", "atmos-ascent": "alaska", "atmos-summit": "alaska", "atmos-business": "alaska" };
  var CODE = { csp: "sapphire preferred", csr: "sapphire reserve", cfu: "freedom unlimited", cff: "freedom flex", cip: "ink preferred", ciu: "ink unlimited", cic: "ink cash", biz: "business", plat: "platinum", bofa: "boa", sw: "southwest", swa: "southwest", vx: "venture x", hawn: "hawaiian" };
  function words(s) {
    s = " " + String(s || "").toLowerCase().replace(/[\u00ae\u2122'\u2019\u02bb]/g, "") + " ";
    s = s.replace(/american express/g, " amex ").replace(/bank of america/g, " boa ").replace(/capital ?(one|1)\b|\bcap ?(one|1)\b/g, " capone ").replace(/venture ?one\b/g, " ventureone ").replace(/\bventurex\b/g, " venture x ");
    return s.split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return CODE[w] || w; }).join(" ").split(" ").filter(function (w, i, a) { return w && !SKIP.test(w) && a.indexOf(w) === i; });
  }
  function near(a, b) { /* small typing mistakes: "saphire", "prefered" */
    var max = a.length >= 7 ? 2 : a.length >= 5 ? 1 : 0, i, j, p, c; if (!max || Math.abs(a.length - b.length) > max || a[0] !== b[0]) return false;
    for (p = [], j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { for (c = [i], j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length] <= max;
  }
  /* -> {is: "exact"|"one"|"two"|"more"|"bank"|"new", cards: []} */
  function guess(text, cards) {
    var raw = String(text || "").trim().toLowerCase(), i, sets, all = {};
    for (i = 0; i < cards.length; i++) if (cards[i].name.toLowerCase() === raw) return { is: "exact", cards: [cards[i]] };
    sets = cards.map(function (c) { var b = words(c.issuer), n = words(c.name).filter(function (w) { return b.indexOf(w) < 0 && !BANK[w]; }); var o = { c: c, bank: b.concat(words(c.name).filter(function (w) { return BANK[w]; })), name: n, more: (EXTRA[c.id] || "").split(" ").filter(Boolean) }; o.bank.concat(n, o.more).forEach(function (w) { all[w] = 1; }); return o; });
    var mine = words(text); if (!mine.length) return { is: raw ? "bank" : "new", cards: [] };
    var odd = false;
    mine = mine.map(function (w) { if (all[w]) return w; var f = Object.keys(all).filter(function (v) { return near(w, v); }); if (f.length === 1) return f[0]; odd = true; return w; });
    if (mine.every(function (w) { return BANK[w]; })) return { is: "bank", cards: [] };
    if (odd) return { is: "new", cards: [] }; /* a word we don't know, like "Amazon" or "Costco": it's a card that isn't on our list */
    var hit = sets.filter(function (o) { return mine.every(function (w) { return o.bank.indexOf(w) > -1 || o.name.indexOf(w) > -1 || o.more.indexOf(w) > -1; }); });
    if (mine.indexOf("business") < 0) { var p = hit.filter(function (o) { return o.name.indexOf("business") < 0; }); if (p.length) hit = p; }
    if (!hit.length) return { is: "new", cards: [] };
    var full = hit.filter(function (o) { return o.name.length && o.name.every(function (w) { return mine.indexOf(w) > -1; }); });
    if (full.length === 1) hit = full;
    return hit.length > 2 ? { is: "more", cards: [] } : { is: hit.length === 1 ? "one" : "two", cards: hit.map(function (o) { return o.c; }) };
  }
  var api = { guess: guess, ask: function (g, typed) { /* the words on screen */
    if (g.is === "one") return "Did you mean this card?";
    if (g.is === "two") return "Which card is it?";
    if (g.is === "bank" || g.is === "more") return "We need a little more. What other words are on the front of your \u201c" + typed + "\u201d card? Add them to the name above, and tap Save card again.";
    return "We don\u2019t know that card yet, but you can still add it. Which bank is it from, and what\u2019s the annual fee?"; } };
  if (typeof window !== "undefined") window.HRT_CARD_NAME = api; if (typeof module !== "undefined") module.exports = api;
})();
