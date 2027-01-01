/* ---------------------------------------------------------------------------
   wallet-store.js - the ONLY code allowed to save a member's wallet.

   Where it lives: Memberstack Member JSON, under the key "wallet".
   The danger: updateMemberJSON REPLACES the member's entire JSON object.
   Write a partial object and everything else is gone for good.

   So every save goes through update(), which:
     1. waits for any save already in flight (one at a time, never two)
     2. reads the member's CURRENT JSON fresh from Memberstack
     3. hands a copy of the wallet to your change function
     4. checks the result is a valid wallet
     5. puts it back alongside every other key that was already there
     6. writes the whole thing
   If step 2 fails, nothing is written. A failed read must never look like an
   empty wallet, or the next save would wipe the real one.

   Wallet shape (v1):
     { v:1,
       cards:  [ { id, cardId, opened:"2024-03-15" or "2024-03" or "" (unknown), nickname,
                   holder (whose card, e.g. "Janice"), status (see STATUSES),
                   note (next step, free text),
                   plan (this member's renewal / downgrade / cancel plan, up to 600
                   characters; shown in place of the catalog tip), addedBy:"hrt" when our team added it,
                   withHrt:true when the card was opened with HRT's help,
                   custom: { name, issuer, fee }
                   when cardId is "custom" (a card not in our catalog),
                   used: { perkId: { periodKey: true or amount used } },
                   bonus: { spend, months, spent, reward } (optional welcome bonus),
                   pnotes: { perkId: "member's own note" } (Credits page, up to 300 characters),
                   marks:  { perkId: true } (the free checkbox on the Credits page; the
                   member decides what it means). perkId "other" is the card's
                   Other perks & benefits box.
                   ...future fields kept } ],
       profile: spend rate and travel goals, step: the member's own card status, ops.now: the card they are on,
       points: [ { program, balance, asOf } ] }
         program: one of POINT_PROGRAMS ("chase", "atmos", ...) once each, or "other"
         with its own id ("o-...") and name (up to 40 characters). balance: whole
         number or null. asOf: "YYYY-MM-DD", the day the member last typed it.

   Memberstack's docs say never gate access on Member JSON. Nothing here does.
   Exposes window.HRT_WALLET_STORE.
--------------------------------------------------------------------------- */
(function (root) {
  "use strict";
  /* Loaded twice (wallet pages and the Tokyo map both ask for it)? Keep the first, so there is only one line for saves. */
  if (root.HRT_WALLET_STORE && root.HRT_WALLET_STORE.updateKey) return;

  var VERSION = 1;
  var MAX_BYTES = 900000; /* Memberstack allows 1MB per member; stop well short */
  /* Card status, set by the member or by HRT. Labels live in wallet.js. */
  var STATUSES = ["keep", "keep-for-now", "min-spend", "min-spend-almost", "downgrade", "cancel", "next", "closed"];
  /* Where a member is with their current card. Labels live in wallet2.js (My Coaching). */
  var NOW_STAGES = ["apply", "review", "approved", "spend", "close", "bonus", "denied", "done", "ready", "pause"];
  var PERK_ID_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;
  var OPENED_RE = /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/;
  /* Points and miles programs (Nov 11, Eddie review). Labels live in wallet.js. */
  var POINT_PROGRAMS = ["chase", "capone", "amex", "atmos", "delta", "united", "american", "virgin", "jal", "southwest", "jetblue", "qantas", "bilt", "citi", "aeroplan", "avios", "flyingblue"];
  var DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  var OTHER_ID_RE = /^o-[a-z0-9]{4,20}$/;
  var queue = Promise.resolve();

  function fail(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function empty() { return { v: VERSION, cards: [], points: [] }; }
  function ms() { return root.$memberstackDom; }

  /* Memberstack answers { data: {...} }. data:null is a member with no JSON yet,
     which is fine. Anything else unexpected is treated as a failed read. */
  function unwrap(res) {
    if (!res || typeof res !== "object" || !("data" in res)) throw fail("READ_FAILED", "Unexpected answer from Memberstack");
    var d = res.data;
    if (d == null) return {};
    if (typeof d !== "object" || Array.isArray(d)) throw fail("READ_FAILED", "Member JSON is not an object");
    return d;
  }

  function readAll() {
    var m = ms();
    if (!m || typeof m.getMemberJSON !== "function") return Promise.reject(fail("NO_MEMBERSTACK"));
    return Promise.resolve()
      .then(function () { return m.getMemberJSON(); })
      .then(unwrap, function (e) { throw fail("READ_FAILED", e && e.message); });
  }

  function validate(w) {
    if (!w || typeof w !== "object") throw fail("INVALID", "wallet missing");
    if (w.v !== VERSION) throw fail("INVALID", "wallet version");
    if (!Array.isArray(w.cards) || !Array.isArray(w.points)) throw fail("INVALID", "cards and points must be lists");
    var ids = {};
    w.cards.forEach(function (c, i) {
      if (!c || typeof c !== "object") throw fail("INVALID", "card " + i);
      if (typeof c.id !== "string" || !c.id) throw fail("INVALID", "card " + i + " id");
      if (ids[c.id]) throw fail("INVALID", "card id repeated: " + c.id);
      ids[c.id] = 1;
      if (typeof c.cardId !== "string" || !c.cardId) throw fail("INVALID", "card " + i + " cardId");
      /* opened may be "" when the member (or HRT) does not know it yet */
      if (typeof c.opened !== "string" || (c.opened !== "" && !OPENED_RE.test(c.opened))) throw fail("INVALID", "card " + i + " opened date");
      if (c.holder != null && (typeof c.holder !== "string" || c.holder.length > 30)) throw fail("INVALID", "card " + i + " holder");
      if (c.status != null && STATUSES.indexOf(c.status) < 0) throw fail("INVALID", "card " + i + " status");
      if (c.note != null && (typeof c.note !== "string" || c.note.length > 500)) throw fail("INVALID", "card " + i + " note");
      if (c.plan != null && (typeof c.plan !== "string" || c.plan.length > 600)) throw fail("INVALID", "card " + i + " plan");
      if (c.addedBy != null && c.addedBy !== "hrt") throw fail("INVALID", "card " + i + " addedBy");
      if (c.withHrt != null && typeof c.withHrt !== "boolean") throw fail("INVALID", "card " + i + " withHrt");
      if (c.eligible != null && (typeof c.eligible !== "string" || !OPENED_RE.test(c.eligible))) throw fail("INVALID", "card " + i + " eligible date");
      if (c.cardId === "custom" || c.custom != null) {
        var cu = c.custom;
        if (!cu || typeof cu !== "object" || Array.isArray(cu)) throw fail("INVALID", "card " + i + " custom card");
        if (typeof cu.name !== "string" || !cu.name.trim() || cu.name.length > 60) throw fail("INVALID", "card " + i + " custom name");
        if (cu.issuer != null && (typeof cu.issuer !== "string" || cu.issuer.length > 40)) throw fail("INVALID", "card " + i + " custom issuer");
        if (cu.fee != null && !(typeof cu.fee === "number" && cu.fee >= 0 && cu.fee <= 10000)) throw fail("INVALID", "card " + i + " custom fee");
      }
      if (c.nickname != null && (typeof c.nickname !== "string" || c.nickname.length > 40)) throw fail("INVALID", "card " + i + " nickname");
      if (c.feeDate != null && (typeof c.feeDate !== "string" || !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(c.feeDate))) throw fail("INVALID", "card " + i + " feeDate");
      if (c.bonus != null) {
        var bn = c.bonus;
        if (typeof bn !== "object" || Array.isArray(bn)) throw fail("INVALID", "card " + i + " bonus");
        if (!(typeof bn.spend === "number" && bn.spend > 0 && bn.spend <= 1000000)) throw fail("INVALID", "card " + i + " bonus spend");
        if (!(typeof bn.months === "number" && bn.months % 1 === 0 && bn.months >= 1 && bn.months <= 24)) throw fail("INVALID", "card " + i + " bonus months");
        if (bn.spent != null && !(typeof bn.spent === "number" && bn.spent >= 0 && bn.spent <= 10000000)) throw fail("INVALID", "card " + i + " bonus spent");
        if (bn.reward != null && (typeof bn.reward !== "string" || bn.reward.length > 40)) throw fail("INVALID", "card " + i + " bonus reward");
      }
      if (c.pnotes != null) {
        if (typeof c.pnotes !== "object" || Array.isArray(c.pnotes)) throw fail("INVALID", "card " + i + " pnotes");
        Object.keys(c.pnotes).forEach(function (pid) {
          if (!PERK_ID_RE.test(pid) || typeof c.pnotes[pid] !== "string" || c.pnotes[pid].length > 300) throw fail("INVALID", "card " + i + " pnotes." + pid);
        });
      }
      if (c.marks != null) {
        if (typeof c.marks !== "object" || Array.isArray(c.marks)) throw fail("INVALID", "card " + i + " marks");
        Object.keys(c.marks).forEach(function (pid) {
          if (!PERK_ID_RE.test(pid) || c.marks[pid] !== true) throw fail("INVALID", "card " + i + " marks." + pid);
        });
      }
      if (c.used != null) {
        if (typeof c.used !== "object" || Array.isArray(c.used)) throw fail("INVALID", "card " + i + " used");
        Object.keys(c.used).forEach(function (pid) {
          var u = c.used[pid];
          if (!u || typeof u !== "object" || Array.isArray(u)) throw fail("INVALID", "card " + i + " used." + pid);
          Object.keys(u).forEach(function (k) {
            if (!/^A?\d{4}(-(0[1-9]|1[0-2]|Q[1-4]|H[12]))?$/.test(k) || !(u[k] === true || (typeof u[k] === "number" && u[k] >= 0 && isFinite(u[k])))) throw fail("INVALID", "card " + i + " used." + pid + "." + k);
          });
        });
      }
    });
    var progs = {};
    w.points.forEach(function (p, i) {
      if (!p || typeof p !== "object" || Array.isArray(p)) throw fail("INVALID", "points " + i);
      if (p.balance != null && !(typeof p.balance === "number" && Math.floor(p.balance) === p.balance && p.balance >= 0 && p.balance < 1e10)) throw fail("INVALID", "points " + i + " balance");
      if (p.asOf != null && !(typeof p.asOf === "string" && DAY_RE.test(p.asOf))) throw fail("INVALID", "points " + i + " asOf");
      if (p.program === "other") {
        if (typeof p.id !== "string" || !OTHER_ID_RE.test(p.id) || progs[p.id]) throw fail("INVALID", "points " + i + " id");
        if (p.name != null && (typeof p.name !== "string" || p.name.length > 40)) throw fail("INVALID", "points " + i + " name");
        progs[p.id] = 1;
      } else {
        if (POINT_PROGRAMS.indexOf(p.program) < 0 || progs[p.program]) throw fail("INVALID", "points " + i + " program");
        progs[p.program] = 1;
      }
    });
    /* ops: the dashboard wallet tile, filled from the Master Client Sheet by HRT (Nov 13).
       { action: { type, date, text }, nextCard: { date, bonusPts }, feeDate, cardCount } */
    if (w.ops != null) {
      var o = w.ops, isDay = function (x) { return x == null || x === "" || (typeof x === "string" && DAY_RE.test(x)); };
      if (typeof o !== "object" || Array.isArray(o)) throw fail("INVALID", "ops");
      if (o.action != null) {
        if (["by", "on", "due_today", "all_set"].indexOf(o.action.type) < 0) throw fail("INVALID", "ops action type");
        if (!isDay(o.action.date)) throw fail("INVALID", "ops action date");
        if (o.action.text != null && (typeof o.action.text !== "string" || o.action.text.length > 80)) throw fail("INVALID", "ops action text");
      }
      if (o.nextCard != null) {
        if (!isDay(o.nextCard.date)) throw fail("INVALID", "ops next card date");
        if (o.nextCard.applyUrl != null && !(typeof o.nextCard.applyUrl === "string" && o.nextCard.applyUrl.length <= 500 && /^https:\/\/[^\s"<>]+$/.test(o.nextCard.applyUrl))) throw fail("INVALID", "ops apply link");
        if (o.nextCard.bonusPts != null && !(typeof o.nextCard.bonusPts === "number" && o.nextCard.bonusPts >= 0 && o.nextCard.bonusPts < 1e7)) throw fail("INVALID", "ops next card bonus");
        /* Dec 18: Scottie's short "what we're waiting for" note, shown on Home under the next card */
        if (o.nextCard.why != null && !(typeof o.nextCard.why === "string" && o.nextCard.why.length <= 400)) throw fail("INVALID", "ops next card why");
      }
      if (!isDay(o.feeDate)) throw fail("INVALID", "ops fee date");
      if (o.feeCard != null && (typeof o.feeCard !== "string" || o.feeCard.length > 40)) throw fail("INVALID", "ops fee card");
      /* Nov 16 (Eddie): what to do with that card, and Scottie's application link for the next card */
      if (o.feeAction != null && o.feeAction !== "downgrade" && o.feeAction !== "cancel") throw fail("INVALID", "ops fee action");
      if (o.cardCount != null && !(typeof o.cardCount === "number" && o.cardCount >= 0 && o.cardCount < 100)) throw fail("INVALID", "ops card count");
      /* Dec 29 (Scottie): the card this member is working on right now, filled by HRT once the link is sent.
         { stage, card, named (true only when Scottie sent a named link), bank, applyUrl, sent, applied, approved, spend, months, deadline, points, fee (first year), program (which balance the bonus lands in), until, asOf } */
      if (o.now != null) {
        var nw = o.now;
        if (typeof nw !== "object" || Array.isArray(nw)) throw fail("INVALID", "ops now");
        if (NOW_STAGES.indexOf(nw.stage) < 0) throw fail("INVALID", "ops now stage");
        if (nw.card != null && (typeof nw.card !== "string" || nw.card.length > 60)) throw fail("INVALID", "ops now card");
        if (nw.program != null && POINT_PROGRAMS.indexOf(nw.program) < 0) throw fail("INVALID", "ops now program");
        if (nw.named != null && typeof nw.named !== "boolean") throw fail("INVALID", "ops now named");
        if (nw.bank != null && (typeof nw.bank !== "string" || nw.bank.length > 20)) throw fail("INVALID", "ops now bank");
        if (nw.applyUrl != null && !(typeof nw.applyUrl === "string" && nw.applyUrl.length <= 500 && /^https:\/\/[^\s"<>]+$/.test(nw.applyUrl))) throw fail("INVALID", "ops now link");
        ["sent", "applied", "approved", "deadline", "until", "asOf"].forEach(function (k) { if (!isDay(nw[k])) throw fail("INVALID", "ops now " + k); });
        [["spend", 1e6], ["months", 24], ["points", 1e7], ["fee", 5000]].forEach(function (k) { var x = nw[k[0]]; if (x != null && !(typeof x === "number" && x >= 0 && x <= k[1])) throw fail("INVALID", "ops now " + k[0]); });
      }
    }
    /* Dec 29 (Scottie): spend rate and travel goals, kept by the member in My Stuff.
       { spend, whose, big: [], where, home, when, people, asOf, checked } */
    if (w.profile != null) {
      var pf = w.profile, day = function (x) { return x == null || x === "" || (typeof x === "string" && DAY_RE.test(x)); };
      if (typeof pf !== "object" || Array.isArray(pf)) throw fail("INVALID", "profile");
      ["spend", "whose", "when"].forEach(function (k) { if (pf[k] != null && (typeof pf[k] !== "string" || pf[k].length > 20)) throw fail("INVALID", "profile " + k); });
      if (pf.big != null && !(Array.isArray(pf.big) && pf.big.length <= 6 && pf.big.every(function (x) { return typeof x === "string" && x.length <= 20; }))) throw fail("INVALID", "profile big");
      [["bigAmt", 30], ["bigWhen", 40]].forEach(function (k) { if (pf[k[0]] != null && (typeof pf[k[0]] !== "string" || pf[k[0]].length > k[1])) throw fail("INVALID", "profile " + k[0]); });
      if (pf.where != null && (typeof pf.where !== "string" || pf.where.length > 500)) throw fail("INVALID", "profile where");
      if (pf.home != null && (typeof pf.home !== "string" || pf.home.length > 60)) throw fail("INVALID", "profile home");
      if (pf.people != null && !(typeof pf.people === "number" && pf.people >= 1 && pf.people <= 20)) throw fail("INVALID", "profile people");
      if (!day(pf.spendAsOf) || !day(pf.goalsAsOf) || !day(pf.checked)) throw fail("INVALID", "profile date");
    }
    /* Dec 29: the member's own answer to "where are you with this card?" { key, stage, on, until, say } */
    if (w.step != null) {
      /* prev = the answer before this one, so "Go back" works. Up to 12 deep. */
      for (var sp = w.step, dp = 0; sp != null; sp = sp.prev, dp++) {
        if (dp > 12) throw fail("INVALID", "step history");
        if (typeof sp !== "object" || Array.isArray(sp)) throw fail("INVALID", "step");
        if (typeof sp.key !== "string" || sp.key.length > 120) throw fail("INVALID", "step key");
        if (NOW_STAGES.indexOf(sp.stage) < 0) throw fail("INVALID", "step stage");
        if (!(typeof sp.on === "string" && DAY_RE.test(sp.on))) throw fail("INVALID", "step date");
        if (sp.until != null && !(typeof sp.until === "string" && DAY_RE.test(sp.until))) throw fail("INVALID", "step until");
        ["plan", "why"].forEach(function (k) { if (sp[k] != null && !(typeof sp[k] === "string" && /^[a-z0-9]{1,16}$/.test(sp[k]))) throw fail("INVALID", "step " + k); });
        if (sp.base != null && !(typeof sp.base === "number" && sp.base >= 0 && sp.base <= 1e9)) throw fail("INVALID", "step base");
        if (sp.added != null && typeof sp.added !== "boolean") throw fail("INVALID", "step added");
        if (sp.say != null && (typeof sp.say !== "string" || sp.say.length > 200)) throw fail("INVALID", "step say");
      }
    }
    return w;
  }

  /* Turn whatever is stored into a wallet we can work with. */
  function normalize(stored) {
    if (stored == null) return empty();
    if (typeof stored !== "object" || Array.isArray(stored)) throw fail("CORRUPT", "stored wallet is not an object");
    if (typeof stored.v === "number" && stored.v > VERSION) throw fail("NEWER_VERSION", "wallet saved by a newer version of the dashboard");
    var w = clone(stored);
    if (w.v == null) w.v = VERSION;
    if (!Array.isArray(w.cards)) w.cards = [];
    if (!Array.isArray(w.points)) w.points = [];
    return validate(w);
  }

  function byteSize(o) {
    var s = JSON.stringify(o);
    return typeof TextEncoder !== "undefined" ? new TextEncoder().encode(s).length : s.length * 3;
  }

  function load() {
    return readAll().then(function (all) { return normalize(all.wallet); });
  }

  /* change(draft) edits the draft in place, or returns a replacement wallet. */
  function update(change) {
    var run = queue.then(function () {
      return readAll().then(function (all) {
        var draft = normalize(all.wallet);
        var out = change(draft);
        var next = validate(out === undefined ? draft : out);
        var merged = {};
        Object.keys(all).forEach(function (k) { merged[k] = all[k]; });
        merged.wallet = next;
        if (byteSize(merged) > MAX_BYTES) throw fail("TOO_BIG", "wallet would exceed the member storage limit");
        return Promise.resolve(ms().updateMemberJSON({ json: merged }))
          .then(function () { return clone(next); }, function (e) { throw fail("WRITE_FAILED", e && e.message); });
      });
    });
    queue = run.then(function () {}, function () {}); /* one failure never blocks later saves */
    return run;
  }

  /* Other things a member saves, each under its own key, next to the wallet and never inside it.
     Same line as the wallet: one save at a time, fresh read first, every other key put back as it was.
     Keys must be listed here, so a typo can't write over something else. */
  var EXTRA = { tokyo: 1 }; /* tokyo = "My trip" on Scottie's Tokyo Picks (assets/tokyo-trip.js) */
  function loadKey(key) {
    if (EXTRA[key] !== 1) return Promise.reject(fail("BAD_KEY"));
    return readAll().then(function (all) { return all[key] == null ? null : clone(all[key]); });
  }
  function updateKey(key, change) {
    if (EXTRA[key] !== 1) return Promise.reject(fail("BAD_KEY"));
    var run = queue.then(function () {
      return readAll().then(function (all) {
        var next = change(all[key] == null ? null : clone(all[key]));
        if (!next || typeof next !== "object" || Array.isArray(next)) throw fail("INVALID", key);
        var merged = {};
        Object.keys(all).forEach(function (k) { merged[k] = all[k]; });
        merged[key] = clone(next);
        if (byteSize(merged) > MAX_BYTES) throw fail("TOO_BIG", "over the member storage limit");
        return Promise.resolve(ms().updateMemberJSON({ json: merged }))
          .then(function () { return clone(next); }, function (e) { throw fail("WRITE_FAILED", e && e.message); });
      });
    });
    queue = run.then(function () {}, function () {});
    return run;
  }

  function newId() {
    return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  root.HRT_WALLET_STORE = {
    load: load,
    update: update,
    loadKey: loadKey,
    updateKey: updateKey,
    newId: newId,
    STATUSES: STATUSES,
    POINT_PROGRAMS: POINT_PROGRAMS,
    _test: { validate: validate, normalize: normalize, unwrap: unwrap, MAX_BYTES: MAX_BYTES }
  };
})(typeof window !== "undefined" ? window : globalThis);
