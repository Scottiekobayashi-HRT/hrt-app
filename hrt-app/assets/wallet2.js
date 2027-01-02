/* ---------------------------------------------------------------------------
   wallet2.js - the v2 dashboard's REAL My Wallet (Dec 17, 2026).

   The v2 wallet pages (My Cards, My points & miles, My renewal fee alerts,
   My credits/perks) were a design mockup with sample cards. This file draws
   the same design from the signed-in member's own wallet and saves changes.

   Who sees it: every signed-in member on v2 (Dec 17). metaData.wallet2 = false
   sends one member back to the classic wallet.

   Data:  window.HRT_WALLET_CATALOG (data/wallet-catalog.js)
          window.HRT_WALLET_STORE   (assets/wallet-store.js), the ONLY way a
          wallet is saved. It re-reads the member's JSON before every save and
          keeps every other key, so nothing else in the member's data is lost.
   Extra card fields this file adds (the store keeps unknown fields):
          decision   "keep" | "downgrade" | "cancel"  (member's choice on the fee alerts page)
          switchedTo name of the card it was downgraded or switched into
          changedOn  "YYYY-MM" when it was closed or switched
   Extra wallet field: creditNote (member's own note on the credits page)

   Secrecy rule (Nov 13): cards with status "next" (planned, not opened) are
   never shown.

   Mount: v2 renders <div id="hrtW2" data-page="home|build|redeem|cards|points|alerts|credits"
   data-first="Name">. This file watches for it and draws into it.
--------------------------------------------------------------------------- */
(function () {
  "use strict";

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MON = MONTHS.map(function (m) { return m.slice(0, 3); });
  var PROGRAMS = [
    { id: "chase", short: "Chase", label: "Chase Ultimate Rewards", sub: "Transfers to airline and hotel partners, like United, Southwest, Virgin, British Airways, and more" },
    { id: "capone", short: "Capital One", label: "Capital One miles", sub: "Transfers to airline and hotel partners, like JAL, Air France, and more" },
    { id: "amex", short: "Amex", label: "Amex Membership Rewards", sub: "Transfers to airline and hotel partners, like Delta, ANA, Qantas, and more" },
    { id: "atmos", short: "Atmos", label: "Atmos Rewards points", sub: "Redeem for Hawaiian, Alaska, and partner flights on alaskaair.com" },
    { id: "delta", short: "Delta", label: "Delta SkyMiles", sub: "Redeem on delta.com" },
    { id: "united", short: "United", label: "United MileagePlus", sub: "Redeem on united.com" },
    { id: "american", short: "American", label: "American AAdvantage", sub: "Redeem on aa.com" },
    { id: "virgin", short: "Virgin Atlantic", label: "Virgin Atlantic Flying Club", sub: "Redeem on virginatlantic.com" },
    { id: "jal", short: "JAL", label: "JAL Mileage Bank", sub: "Redeem on jal.co.jp" },
    { id: "southwest", short: "Southwest", label: "Southwest Rapid Rewards", sub: "Redeem on southwest.com" },
    { id: "jetblue", short: "JetBlue", label: "JetBlue TrueBlue", sub: "Redeem on jetblue.com" },
    { id: "qantas", short: "Qantas", label: "Qantas Frequent Flyer", sub: "Redeem on qantas.com" },
    { id: "bilt", short: "Bilt", label: "Bilt Rewards", sub: "Transfers to airline and hotel partners" },
    { id: "citi", short: "Citi", label: "Citi ThankYou Points", sub: "Transfers to airline and hotel partners" },
    { id: "aeroplan", short: "Air Canada", label: "Air Canada Aeroplan", sub: "Redeem on aircanada.com" },
    { id: "avios", short: "British Airways", label: "British Airways Avios", sub: "Redeem on britishairways.com" },
    { id: "flyingblue", short: "Air France-KLM", label: "Air France-KLM Flying Blue", sub: "Redeem on airfrance.us" }
  ];
  var ALWAYS = ["chase", "capone", "amex", "atmos"];
  var REC = { "keep": "Keep", "keep-for-now": "Keep for now", "downgrade": "Downgrade", "cancel": "Cancel" };

  /* ---------- styles copied from the v2 design (Dec 18: Scottie picked the liquid glass look for the wallet pages) ---------- */
  var ST = {
    sec: "background: linear-gradient(135deg, rgba(255,255,255,0.55), rgba(255,255,255,0.25)), radial-gradient(circle at 15% 20%, #9fd3e6 0%, transparent 45%), radial-gradient(circle at 85% 80%, #b9c8f0 0%, transparent 50%), radial-gradient(circle at 60% 30%, #f5d9b8 0%, transparent 40%), #e8eef6; border: 1px solid rgba(255,255,255,0.7); overflow: hidden; border-radius: 20px; padding: 22px 24px; display: flex; flex-direction: column; gap: 12px; min-width: 0",
    secW: "background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 20px; padding: 22px 24px; display: flex; flex-direction: column; gap: 12px; min-width: 0",
    h1: "margin: 0; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 32px; line-height: 1.1; color: #ffffff",
    h2: "margin: 0; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 24px; color: #1b2430",
    p: "font-size: 16px; color: #4a5563; margin: 0",
    gold: "background: linear-gradient(135deg, #f5c75a, #d97040); color: #1b2430; text-decoration: none; font-weight: 700; font-size: 16px; padding: 11px 20px; border-radius: 99px; border: 0; cursor: pointer; font-family: inherit; display: inline-block; align-self: flex-start; box-shadow: 0 4px 12px rgba(217,112,64,0.28)",
    link: "font: inherit; font-weight: 600; font-size: 16px; color: #1b2430; background: transparent; border: 0; text-decoration: underline; cursor: pointer; padding: 0",
    box: "background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; border: 2px solid #d97040",
    lab: "display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: 14px; font-weight: 700",
    inp: "font: inherit; box-sizing: border-box; min-width: 0; max-width: 100%; font-size: 16px; font-weight: 400; padding: 9px 12px; border: 1px solid #cfc9c1; border-radius: 10px; background: #ffffff",
    grid2: "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px",
    tblWrap: "overflow-x: auto; border-radius: 14px; background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10)",
    th: "padding: 12px 16px; font-weight: 600",
    td: "padding: 12px 16px; border-top: 1px solid #eeebe6",
    pill: "font: inherit; font-size: 13.5px; font-weight: 600; padding: 5px 10px; border-radius: 99px; border: 1px solid #cfc9c1; background: #ffffff; color: #1b2430; cursor: pointer",
    pillOn: "font: inherit; font-size: 13.5px; font-weight: 700; padding: 5px 10px; border-radius: 99px; border: 1px solid #1b2430; background: #1b2430; color: #ffffff; cursor: pointer",
    tile: "padding: 14px 16px; border-radius: 14px; background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); display: flex; flex-direction: column; gap: 2px",
    row: "display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 12px; padding: 10px 14px",
    note: "font-size: 14px; color: #4a5563",
    warn: "font-size: 14px; color: #b4501f; font-weight: 600"
  };
  function banner(img, pos, a, b, sub) {
    return '<div style="--bnr: 1; position: relative; overflow: hidden; margin: -22px -24px 0; padding: 18px 24px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; color: #ffffff; background: linear-gradient(90deg, rgba(20,32,46,0.94) 0%, rgba(20,32,46,0.78) 50%, rgba(20,32,46,0.35) 100%), url(&quot;/v2/img/' + img + '&quot;) center ' + pos + ' / cover no-repeat, #14202e">' +
      '<div style="display: flex; flex-direction: column; gap: 6px; min-width: 0"><h1 style="' + ST.h1 + '">' + a + ' <span style="color: #f2a057">' + b + "</span></h1>" +
      '<span style="font-size: 16px; line-height: 1.4; color: #d6e0ea">' + sub + "</span></div></div>";
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + (Math.round(n * 100) % 100 ? n.toFixed(2) : String(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function daysIn(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
  function today() { var n = new Date(); return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }; }
  function iso(t) { return t.y + "-" + (t.m < 10 ? "0" : "") + t.m + "-" + (t.d < 10 ? "0" : "") + t.d; }
  function addDays(p, n) { var t = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function parseOpened(s) {
    var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(s || ""));
    return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : null } : null;
  }
  /* Same rule as the classic wallet: first renewal one year after opening. */
  function nextRenewal(opened, t) {
    var o = typeof opened === "string" ? parseOpened(opened) : opened;
    if (!o) return null;
    t = t || today();
    var y = Math.max(t.y, o.y + 1);
    if (o.d === null) {
      if (y === t.y && o.m < t.m) y++;
      return { y: y, m: o.m, d: null, exact: false, days: dayNum(y, o.m, 1) - dayNum(t.y, t.m, t.d) };
    }
    var cl = function (yy) { return Math.min(o.d, daysIn(yy, o.m)); };
    if (y === t.y && dayNum(y, o.m, cl(y)) < dayNum(t.y, t.m, t.d)) y++;
    return { y: y, m: o.m, d: cl(y), exact: true, days: dayNum(y, o.m, cl(y)) - dayNum(t.y, t.m, t.d) };
  }
  function nextFeeDate(e, t) {
    var m = /^(\d{2})-(\d{2})$/.exec(e && e.feeDate || "");
    if (!m) return null;
    t = t || today();
    var mo = +m[1], d = +m[2], y = t.y, dd = function (yy) { return Math.min(d, daysIn(yy, mo)); };
    if (dayNum(y, mo, dd(y)) < dayNum(t.y, t.m, t.d)) y++;
    return { y: y, m: mo, d: dd(y), exact: true, days: dayNum(y, mo, dd(y)) - dayNum(t.y, t.m, t.d) };
  }
  function monYr(r) { return r ? MON[r.m - 1] + " " + r.y : ""; }
  /* Jan 1, 2027 (Scottie): nobody knows the exact day a fee posts, so every annual fee date gets a tilde, even one the member typed in. */
  function monDay(r) { return r && r.d ? "~" + MON[r.m - 1] + " " + r.d : (r ? MONTHS[r.m - 1] : ""); }
  function openedText(s) { var o = parseOpened(s); return o ? MON[o.m - 1] + " " + o.y : ""; }

  function catalog() { return window.HRT_WALLET_CATALOG || { cards: [], benefits: [] }; }
  var _byId = null;
  function byId() {
    if (_byId) return _byId;
    _byId = {};
    (catalog().cards || []).forEach(function (c) { _byId[c.id] = c; });
    return _byId;
  }
  function cardFor(e) {
    if (e.cardId === "custom" && e.custom) return { id: "custom", custom: true, name: e.custom.name, issuer: e.custom.issuer || "", fee: +e.custom.fee || 0, feeBasis: "anniversary" };
    return byId()[e.cardId] || { id: e.cardId, name: e.cardId, issuer: "", fee: 0, feeBasis: "" };
  }
  /* Card nicknames for customer-facing lists (Dec 18: Scottie wants the two-word nickname, e.g. "Atmos Ascent").
     Cards not listed here use the rule below, which already gives the right nickname for them. */
  var NICK = {
    "Ink Business Preferred": "Ink Preferred", "Ink Business Unlimited": "Ink Unlimited", "Ink Business Cash": "Ink Cash", "Ink Business Premier Credit Card": "Ink Premier",
    "Southwest Rapid Rewards Plus Credit Card": "Southwest Plus", "Southwest Rapid Rewards Premier Credit Card": "Southwest Premier",
    "Southwest Rapid Rewards Priority Credit Card": "Southwest Priority", "Southwest Rapid Rewards Premier Business Credit Card": "Southwest Premier Business",
    "Southwest Rapid Rewards Performance Business Credit Card": "Southwest Performance Business",
    "Marriott Bonvoy Boundless Credit Card": "Marriott Boundless", "Marriott Bonvoy Bold Credit Card": "Marriott Bold",
    "Marriott Bonvoy Bevy American Express Card": "Marriott Bevy", "Marriott Bonvoy Brilliant American Express Card": "Marriott Brilliant",
    "Delta SkyMiles Blue American Express Card": "Delta Blue", "Delta SkyMiles Gold American Express Card": "Delta Gold",
    "Delta SkyMiles Platinum American Express Card": "Delta Platinum", "Delta SkyMiles Reserve American Express Card": "Delta Reserve",
    "Hilton Honors American Express Card": "Hilton Honors", "Hilton Honors American Express Surpass Card": "Hilton Surpass",
    "Hilton Honors American Express Aspire Card": "Hilton Aspire", "Atmos Rewards Visa Signature Business Card": "Atmos Business",
    "Hawaiian Airlines World Elite Mastercard": "Hawaiian Mastercard", "Hawaiian Airlines Business Mastercard": "Hawaiian Business",
    "Bank of America Customized Cash Rewards Credit Card": "BofA Customized Cash", "Bank of America Premium Rewards Credit Card": "BofA Premium Rewards",
    "Bank of America Travel Rewards Credit Card": "BofA Travel Rewards"
  };
  function shortName(name) {
    if (NICK[name]) return NICK[name];
    var n = String(name || "").replace(/^The /, ""), amex = /American Express/.test(n);
    n = n.replace(/ Card from American Express$/, "").replace(/^American Express /, "").replace(/ Card$/, "")
      .replace(/ Visa (Infinite|Signature)$/, "").replace(/^Atmos Rewards /, "Atmos ").replace(/^Capital One /, "").replace(/^Chase /, "").replace(/ Rewards$/, "");
    return amex ? "Amex " + n : n;
  }
  /* Exact name first, then a forgiving match ("Chase Ink Preferred card" finds "Ink Business Preferred"
     only when exactly one catalog card fits), so typed names don't turn into "Other card" by accident. */
  function norm(x) {
    return String(x || "").toLowerCase().replace(/[\u00ae\u2122]/g, "").replace(/\b(the|card|credit|from|visa|signature|infinite|business)\b/g, " ")
      .replace(/american express/g, "amex").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function matchCard(name) {
    var raw = String(name || "").trim().toLowerCase();
    if (!raw) return null;
    var cs = catalog().cards || [], i;
    for (i = 0; i < cs.length; i++) if (cs[i].name.toLowerCase() === raw) return cs[i];
    var n = norm(raw), hits = [];
    if (!n) return null;
    for (i = 0; i < cs.length; i++) {
      var cn = norm(cs[i].name), ci = norm((cs[i].issuer || "") + " " + cs[i].name);
      if (cn === n || ci === n) return cs[i];
      if (n.length >= 6 && (ci.indexOf(n) > -1 || n.indexOf(cn) > -1 && cn.length >= 6)) hits.push(cs[i]);
    }
    return hits.length === 1 ? hits[0] : null;
  }
  function hasFee(c) { return !!(c && c.fee > 0 && (c.feeBasis === "anniversary" || c.custom)); }

  /* ---------- state ---------- */
  var S = { wallet: null, loading: false, err: "", ui: {}, msg: "", view: "grid" };
  var root = null, page = "cards", first = "";

  function store() { return window.HRT_WALLET_STORE; }
  function owner(e) { return e.holder || first || "You"; }
  function visible(w) { return (w.cards || []).filter(function (e) { return e.status !== "next"; }); }
  function active(w) { return visible(w).filter(function (e) { return e.status !== "closed"; }); }
  function holders(w) {
    var seen = {}, out = [];
    [first].concat((w.cards || []).map(function (e) { return e.holder; })).forEach(function (h) {
      h = String(h || "").trim(); if (h && !seen[h]) { seen[h] = 1; out.push(h); }
    });
    return out;
  }

  function load() {
    var st = store();
    if (!st || !window.$memberstackDom) { setTimeout(load, 300); return; }
    S.loading = true; S.err = ""; paint();
    st.load().then(function (w) { S.loading = false; if (S.sample) S.realW = w; else S.wallet = w; paint(); redo(); }, function (e) {
      S.loading = false;
      S.err = e && e.code === "NEWER_VERSION" ? "Your wallet was saved by a newer version of the dashboard. Refresh the page." : "We couldn't load your wallet right now. Refresh the page, or message Scottie at 808-354-5216.";
      paint();
    });
  }
  function save(change, okMsg) {
    var keepOpen = page === "home" ? S.ui.open : null;
    if (S.sample) {
      /* Design preview: change the sample wallet in memory only. Nothing is saved anywhere. */
      try { change(S.wallet); keepSW(); } catch (x) {}
      S.ui = keepOpen ? { open: keepOpen } : {}; S.msg = "Saved for this test only."; paint();
      return Promise.resolve(S.wallet);
    }
    S.msg = "Saving...";
    paint();
    return store().update(change).then(function (w) {
      S.wallet = w; S.ui = keepOpen ? { open: keepOpen } : {}; S.msg = okMsg || "Saved. I can see the change too."; paint();
    }, function (e) {
      S.msg = e && e.code === "TOO_BIG" ? "That didn't save: your wallet is full. Message Scottie and we'll tidy it up." : "That didn't save. Check your connection and try again.";
      paint();
    });
  }

  /* ---------- pages ---------- */
  function cardForm(kind, e) {
    var w = S.wallet, c = e ? cardFor(e) : null, hs = holders(w);
    var title = kind === "add" ? "Add a card" : "Edit " + esc(c.name);
    var hopts = hs.map(function (h) { return '<option value="' + esc(h) + '">'; }).join("");
    var o = e ? parseOpened(e.opened) : null;
    var fd = e && /^(\d{2})-(\d{2})$/.exec(e.feeDate || "");
    return '<div style="' + ST.box + '"><b style="font-family: Montserrat, sans-serif; font-size: 18px">' + title + "</b>" + '<span style="font-size: 14.5px; line-height: 1.45; color: #1f5130; background: #e9f5ee; border-radius: 10px; padding: 9px 12px">&#128274; Just need the card&#39;s name, no numbers.</span>' +
      '<datalist id="w2hold">' + hopts + "</datalist>" +
      '<div class="hrt-g4" style="' + ST.grid2 + '">' +
      '<label style="' + ST.lab + '">Card<input data-f="card" autocomplete="off" value="' + esc(c ? c.name : "") + '" placeholder="Type the name on your card" maxlength="60" style="' + ST.inp + '"></label>' +
      '<label style="' + ST.lab + '">Owner<input data-f="holder" list="w2hold" value="' + esc(e ? (e.holder || first) : first) + '" placeholder="Whose card is it?" maxlength="30" style="' + ST.inp + '"></label>' +
      '<label style="' + ST.lab + '">Date opened<input data-f="opened" type="month" value="' + esc(o ? o.y + "-" + (o.m < 10 ? "0" : "") + o.m : "") + '" style="' + ST.inp + '"><span style="display: flex; gap: 8px; align-items: center; font-weight: 400; color: #3a4452"><input data-f="over24" type="checkbox"' + (e && e.over24 && !o ? " checked" : "") + ' style="width: 20px; height: 20px; margin: 0; flex: none">24+ months ago</span></label>' +
      '<label style="' + ST.lab + '">On what date does your annual fee usually post? <span style="font-weight: 400; color: #4a5563">(optional)</span><input data-f="feeDate" type="date" value="' + (fd ? "2027-" + fd[1] + "-" + fd[2] : "") + '" style="' + ST.inp + '"></label>' +
      "</div>" +
      (kind === "edit" ? '<label style="' + ST.lab + '">Downgraded or switched to<input data-f="switchTo" autocomplete="off" placeholder="Only if this card changed" maxlength="60" style="' + ST.inp + '"><span style="font-size: 13.5px; font-weight: 400; color: #4a5563">The new card moves to My Cards. The old one moves to Downgraded or switched, so I can still count it for bank rules.</span></label>' : "") +
      '<label style="' + ST.lab + '">Notes<textarea data-f="note" rows="2" maxlength="500" style="' + ST.inp + '; resize: vertical">' + esc(e && e.note || "") + "</textarea></label>" +
      '<div data-cn role="status" style="display: none"></div>' +
      '<div style="display: flex; gap: 14px; align-items: center"><button type="button" data-act="' + (kind === "add" ? "addSave" : "editSave") + '" style="' + ST.gold + '">' + (kind === "add" ? "Save card" : "Save changes") + '</button><button type="button" data-act="close" style="' + ST.link + '">Cancel</button></div></div>';
  }
  function rmBox(e) {
    var c = cardFor(e);
    return '<div style="' + ST.box + '"><b style="font-family: Montserrat, sans-serif; font-size: 18px">What happened to your ' + esc(c.name) + "?</b>" +
      '<div style="display: flex; flex-direction: column; gap: 10px; font-size: 15px; color: #3a4452">' +
      '<span><button type="button" data-act="rmClosed" style="' + ST.pill + '">I closed it</button> It moves to Closed cards. I still count it for bank rules like Chase 5/24.</span>' +
      '<span><button type="button" data-act="rmSwOpen" style="' + ST.pill + '">I downgraded or switched it</button> Tell me the new card. The new card goes in My Cards; this one moves to Downgraded or switched.</span>' +
      (S.ui.sw ? '<span style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center"><input data-f="swNew" autocomplete="off" placeholder="Type the new card&#39;s name" maxlength="60" style="' + ST.inp + '; flex: 1; min-width: 220px"><button type="button" data-act="rmSwSave" style="' + ST.gold + '">Save</button></span>' : "") +
      '<span><button type="button" data-act="rmDelete" style="' + ST.pill + '">It was never mine. Delete it.</button> For a card added by mistake. It&#39;s gone for good, with no history kept.</span></div>' +
      '<button type="button" data-act="close" style="' + ST.link + '">Cancel</button></div>';
  }

  function pageCards() {
    var w = S.wallet, list = active(w), t = today();
    var h = '<section style="' + ST.sec + '">' + banner("banner-london.jpg", "50%", "My", "Cards", "Add, edit, or remove your cards. I see every change, so your alerts stay right.");
    var tog = '<div role="group" aria-label="Show cards as" style="flex: none; display: flex; gap: 4px; background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 99px; padding: 3px">' +
      ["grid", "list"].map(function (v) { return '<button type="button" data-act="view" data-v="' + v + '" style="font: inherit; font-size: 14px; font-weight: 700; padding: 6px 12px; border-radius: 99px; border: 0; cursor: pointer; ' + (S.view === v ? "background: #1b2430; color: #ffffff" : "background: transparent; color: #1b2430") + '">' + (v === "grid" ? "Grid" : "List") + "</button>"; }).join("") + "</div>";
    h += '<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap"><button type="button" data-act="add" style="' + ST.gold + '">Add a card</button>' + tog + '</div>';
    if (S.ui.add) h += cardForm("add", null);
    var sel = S.ui.edit || S.ui.rm ? (w.cards || []).filter(function (e) { return e.id === (S.ui.edit || S.ui.rm); })[0] : null;
    if (sel && S.ui.edit) h += cardForm("edit", sel);
    if (sel && S.ui.rm) h += rmBox(sel);
    if (!list.length) {
      h += '<div style="' + ST.row + '"><span>No cards yet. Add the cards you have now. Just the names, not the numbers. It takes about 2 minutes.</span></div>';
    } else if (S.view === "grid") {
      h += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px">' + list.map(function (e) {
        var c = cardFor(e), r = nextRenewal(e.opened, t);
        var art = c.art ? '<img src="' + esc(c.art) + '" alt="" loading="lazy" style="width: 100%; aspect-ratio: 1.586; object-fit: contain; border-radius: 12px; background: #f6f4f1">' :
          '<div style="aspect-ratio: 1.586; border-radius: 12px; background: linear-gradient(135deg, #2c3a4b, #1b2430); color: #ffffff; display: flex; align-items: flex-end; padding: 14px 16px; box-sizing: border-box; font-weight: 700; font-size: 16px">' + esc(c.name) + "</div>";
        return '<div style="background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 16px; padding: 12px; display: flex; flex-direction: column; gap: 10px">' + art +
          '<div style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px"><b style="font-size: 17px; line-height: 1.25">' + esc(c.name) + '</b><span style="font-size: 14.5px; color: #4a5563">' + esc(owner(e)) + " &middot; " + money(c.fee || 0) + "/yr &middot; Renews " + (hasFee(c) && r ? monYr(r) : "None") + "</span></div>" +
          '<div style="padding: 0 4px 2px; font-size: 15px"><button type="button" data-act="edit" data-id="' + esc(e.id) + '" style="' + ST.link + '">Edit</button> &middot; <button type="button" data-act="rm" data-id="' + esc(e.id) + '" style="' + ST.link + '">Remove</button></div></div>';
      }).join("") + "</div>";
    } else {
      h += '<div style="' + ST.tblWrap + '"><table style="width: 100%; min-width: 560px; border-collapse: collapse; font-size: 17px"><thead><tr style="background: #1b2430; color: #ffffff; text-align: left"><th style="' + ST.th + '">Card</th><th style="' + ST.th + '">Owner</th><th style="' + ST.th + '">Fee/yr</th><th style="' + ST.th + '">Renews</th><th style="' + ST.th + '"></th></tr></thead><tbody>' +
        list.map(function (e) {
          var c = cardFor(e), r = nextRenewal(e.opened, t);
          var ren = !e.opened ? '<span style="' + ST.warn + '">Add the date opened</span>' : hasFee(c) && r ? monYr(r) : "None";
          return '<tr><td style="' + ST.td + '; font-weight: 600">' + esc(c.name) + (e.nickname ? ' <span style="font-weight: 400; color: #4a5563">(' + esc(e.nickname) + ")</span>" : "") + '</td><td style="' + ST.td + '">' + esc(owner(e)) + '</td><td style="' + ST.td + '">' + money(c.fee || 0) + '</td><td style="' + ST.td + '">' + ren + '</td><td style="' + ST.td + '"><span style="white-space: nowrap"><button type="button" data-act="edit" data-id="' + esc(e.id) + '" style="' + ST.link + '">Edit</button> &middot; <button type="button" data-act="rm" data-id="' + esc(e.id) + '" style="' + ST.link + '">Remove</button></span></td></tr>';
        }).join("") + "</tbody></table></div>";
    }
    h += msgLine() + "</section>";

    var closed = visible(w).filter(function (e) { return e.status === "closed"; });
    var sw = closed.filter(function (e) { return e.switchedTo; }), cl = closed.filter(function (e) { return !e.switchedTo; });
    h += '<section style="' + ST.secW + '"><h2 style="' + ST.h2 + '">Downgraded or switched</h2><p style="' + ST.p + '">Cards you changed into another card. The bank still counts the original card, so I do too.</p>' +
      (sw.length ? '<div style="' + ST.tblWrap + '"><table style="width: 100%; min-width: 560px; border-collapse: collapse; font-size: 16px"><thead><tr style="background: #1b2430; color: #ffffff; text-align: left"><th style="' + ST.th + '">Original card</th><th style="' + ST.th + '">Owner</th><th style="' + ST.th + '">Opened</th><th style="' + ST.th + '">Changed to</th><th style="' + ST.th + '">When</th></tr></thead><tbody>' +
        sw.map(function (e) { return '<tr><td style="' + ST.td + '; font-weight: 600">' + esc(cardFor(e).name) + '</td><td style="' + ST.td + '">' + esc(owner(e)) + '</td><td style="' + ST.td + '">' + esc(openedText(e.opened) || "Not set") + '</td><td style="' + ST.td + '">' + esc(e.switchedTo) + '</td><td style="' + ST.td + '">' + esc(openedText(e.changedOn) || "") + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : '<div style="' + ST.row + '">No downgraded or switched cards yet.</div>') + "</section>";
    h += '<section style="' + ST.secW + '"><h2 style="' + ST.h2 + '">Closed cards</h2><p style="' + ST.p + '">Cards you closed. They show here so I can count them for bank rules.</p>' +
      (cl.length ? '<div style="display: flex; flex-direction: column; gap: 8px">' + cl.map(function (e) {
        return '<div style="' + ST.row + '"><span><b>' + esc(cardFor(e).name) + '</b> <span style="color: #4a5563">&middot; ' + esc(owner(e)) + (e.opened ? " &middot; opened " + esc(openedText(e.opened)) : e.over24 ? " &middot; opened 24+ months ago" : "") + (e.changedOn ? " &middot; closed " + esc(openedText(e.changedOn)) : "") + "</span></span></div>";
      }).join("") + "</div>" : '<div style="' + ST.row + '">No closed cards yet.</div>') + "</section>";
    return h;
  }

  /* One box per card, soonest fee first (Scottie, Dec 30): the date, his pick, what to do, then the buttons. */
  /* Every card gets the same three choices, and it's just "Downgrade": not every downgrade ends at $0 (Scottie, Dec 30). */
  var PICKS = ["keep", "downgrade", "cancel"];
  function pickName(k) { return k.charAt(0).toUpperCase() + k.slice(1); }
  function amexStep(e) { return /^amex-(business-)?(gold|platinum)$/.test(e.cardId); }
  var AMEXNOTE = "Downgrading this card takes an extra step with Amex. Check with me before you call, and I&#39;ll walk you through it so you keep your points.";
  /* The message box under a card's buttons. The answer, or the thank-you, shows in the same place. */
  function askHere(e) {
    if (S.ui.ask !== e.id) return "";
    var k = "fee" + e.id, an = (S.askGot || {})[e.id];
    return '<div class="fa-ask">' + (an ? '<ol class="mc-th"><li class="me"><small>You</small><span>' + esc(an.q) + "</span></li><li><small>Ask Scottie AI</small><span>" + esc(an.a) + '</span></li></ol><div class="mc-btns" style="margin-top:10px"><button type="button" class="mc-b" data-act="askHuman" data-id="' + esc(e.id) + '">Send this to Scottie too</button></div>' : "") + msgBox("", k, "Type or talk. Like: is this card still worth it for us?") + "</div>";
  }
  function askSend(e, human) {
    var k = "fee" + e.id, c = cardFor(e), d = nextFeeDate(e, today()) || nextRenewal(e.opened, today()), an = (S.askGot || {})[e.id];
    var q = human ? an.q : String((NX.n || {})[k] || "").trim(), pic = human ? "" : (NX.pics || {})[k], about = "About my " + shortName(c.name) + ", " + money(c.fee) + " annual fee" + (d ? ", posts " + monDay(d) : "");
    NX.noteAt = k; if (!q && !pic) { NX.noteMsg = "Type your message first."; paint(); return; }
    if (NX.busy) return; NX.busy = 1; NX.noteMsg = pic || human ? "Sending..." : "One moment. Ask Scottie AI is checking for an answer..."; paint();
    (S.sample ? Promise.resolve({}) : api("", { kind: "message", text: q, about: about, photo: pic || undefined, ask: !pic && !human || undefined })).then(function (r) {
      NX.busy = 0; NX.n[k] = ""; if (NX.pics) delete NX.pics[k]; NX.got = 0; S.askGot = S.askGot || {};
      if (r && r.answer) { S.askGot[e.id] = { q: q, a: r.answer }; NX.noteMsg = ""; } else { delete S.askGot[e.id]; NX.noteMsg = THX; }
      paint();
    }, function () { NX.busy = 0; NX.noteMsg = 'That didn&#39;t send. <a href="' + sms("Hi Scottie. " + about + ": " + q) + '">Text it to Scottie instead</a>.'; paint(); });
  }
  /* Scottie, Jan 1, 9:50 PM: never ask a member what they want to do about a fee. That's his job. Either he has a recommendation (show it, the steps, and a
     "Done" button), or he's still working on it and they have nothing to do. Downgrade before the fee posts; cancel within 30 days after. */
  var DOING = { downgrade: "downgrading it", cancel: "canceling it", keep: "keeping it", "keep-for-now": "keeping it for now" }, DID = { downgrade: "I downgraded it", cancel: "I canceled it" };
  function feeDid(e, t) { var d = e.feeDone && parseOpened(e.feeDone); return !!(d && DID[e.status] && dayNum(t.y, t.m, t.d) - dayNum(d.y, d.m, d.d || 1) < 200); }
  function feeSay(e, f, t) {
    var st = e.status, r = f && f.d ? monDay(f) : f ? "in " + MONTHS[f.m - 1] : "";
    if (feeDid(e, t)) return { q: "All done. Mahalo!", sub: "You told me you took care of it. I&#39;ll update my notes.", did: 1 };
    if (/^keep/.test(st)) return { q: "I recommend " + DOING[st] + ".", sub: "Nothing to do. Just let the fee post." };
    if (st === "downgrade") return { q: "I recommend downgrading it.", sub: f && f.past ? "Your fee already posted. Call the bank by " + plus30(f) + ", and ask for the fee back too." : "Call the bank before the fee posts " + r + ". The steps are below.", act: 1 };
    if (st === "cancel") return { q: "I recommend canceling it.", sub: f && f.past ? "Your fee should be on your statement now. Call the bank by " + plus30(f) + " and ask for the fee back." : "Let the fee post first. I&#39;ll text you when it&#39;s time to call. Nothing to do until then.", act: 1, wait: !(f && f.past) };
    return { q: "I&#39;m working on my recommendation.", sub: "I&#39;ll text you before the fee posts. There&#39;s nothing for you to do yet." };
  }
  function feeSteps(e, c, f) {
    var bank = esc(c.issuer || "the bank"), ph = bankPhone(c), at = bank + (ph ? " at " + esc(ph) : ""), L = [];
    if (e.status === "downgrade") L = [(f.past ? "By " + plus30(f) : "Before " + monDay(f)) + ", call " + at + ".", "Ask to downgrade this card" + (e.plan ? " the way I described above" : " to the card I recommended") + ".", "Fee already posted? Call within 30 days and ask them to refund it."];
    else if (e.status === "cancel") L = ["Still have points on this card? Ask me before you cancel, so you don&#39;t lose them.", f.past ? "Check your statement. The fee posted " + monDay(f) + "." : "Let the fee post on your statement, " + monDay(f) + ".", (f.past ? "By " : "Between then and ") + plus30(f) + ", call " + at + ".", "Ask to cancel the card and refund the annual fee."];
    else return "";
    return '<ol style="margin: 0; padding-left: 20px; font-size: 15px; line-height: 1.5">' + L.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>";
  }
  var THX = "Mahalo! I&#39;ll take a look and text you back.";
  function pageAlerts() {
    var w = S.wallet, t = today(), first1 = first || "";
    var rows = active(w).map(function (e) { var c = cardFor(e); return { e: e, c: c, d: feeOf(e, t) }; }).filter(function (x) { return hasFee(x.c); });
    rows.sort(function (a, b) { return (a.d || { days: 1e9 }).days - (b.d || { days: 1e9 }).days; });
    var h = '<section style="' + ST.sec + '">' + banner("banner-greatwall.jpg", "55%", "My renewal", "fee alerts", "I look at every card before its fee posts, and I tell you what to do.");
    if (!rows.length) h += '<div style="' + ST.row + '">No annual fees to watch right now. Cards with a fee show up here once they&#39;re in My Cards with the date opened.</div>';
    rows.forEach(function (x) {
      var st = x.e.status, rec = REC[st], act = st === "downgrade" || st === "cancel", say = feeSay(x.e, x.d, t), soon = act && !say.did && !say.wait && x.d && x.d.days <= 30;
      var who = x.e.holder && x.e.holder !== first1 ? " &middot; " + esc(x.e.holder) : "";
      h += '<article class="fa' + (soon ? " hot" : act ? " act" : "") + '"><div class="fa-d"><small>' + (x.d && x.d.past ? "Fee posted" : "Fee posts") + "</small><b>" + (!x.d ? "Not set" : (x.d.exact ? "~" : "") + MON[x.d.m - 1] + (x.d.exact ? " " + x.d.d : "")) + "</b>" + (x.d && (x.d.y !== t.y || !x.d.exact) ? "<small>" + x.d.y + "</small>" : "") + '</div><div class="fa-b"><b class="fa-t">' + nick(x.e) + ": " + money(x.c.fee) + " annual fee</b>" + (who ? '<span class="fa-w">' + who.replace(" &middot; ", "") + "&#39;s card</span>" : "") +
        '<span class="fa-r' + (rec ? "" : " no") + '">' + (say.did ? "&#10003; " : "") + say.q + "</span><p class=\"fa-p\">" + say.sub + "</p>" + (x.e.plan && rec && !say.did ? '<p class="fa-p">' + esc(x.e.plan) + "</p>" : "") + (!x.d ? feeAsk(x.e) : say.act ? feeSteps(x.e, x.c, x.d) : "") +
        '<div class="fa-a"><div class="mc-btns">' + (say.act && !say.wait ? '<button type="button" class="mc-b on" data-act="feeDid" data-id="' + esc(x.e.id) + '">Done. ' + DID[st] + "</button>" : say.did ? '<button type="button" class="mc-b" data-act="feeUndo" data-id="' + esc(x.e.id) + '">Not done yet</button>' : "") +
        '<button type="button" class="mc-b' + (S.ui.ask === x.e.id ? " pick" : "") + '" data-act="askHere" data-id="' + esc(x.e.id) + '" aria-expanded="' + (S.ui.ask === x.e.id) + '">I have a question</button></div>' + (amexStep(x.e) && st === "downgrade" ? '<span class="fa-n">' + AMEXNOTE + "</span>" : "") + askHere(x.e) + "</div></div></article>";
    });
    return h + msgLine() + "</section>";
  }

  function pagePoints() {
    var w = S.wallet, pts = w.points || [], t = today();
    var byProg = {};
    pts.forEach(function (p) { byProg[p.program === "other" ? p.id : p.program] = p; });
    var show = PROGRAMS.filter(function (p) { return ALWAYS.indexOf(p.id) > -1 || byProg[p.id]; });
    var others = pts.filter(function (p) { return p.program === "other"; });
    var h = '<section style="' + ST.sec + '">' + banner("banner-rio.jpg", "50%", "My", "points &amp; miles", "Keep your balances current. I use them to plan your trips.");
    var tile = function (key, label, sub, p) {
      var bal = p && p.balance != null ? fmtNum(p.balance) : "Not set";
      var asOf = p && p.asOf ? parseOpened(p.asOf) : null;
      return '<div style="' + ST.tile + '"><span style="font-size: 15px; color: #4a5563">' + esc(label) + '</span><span style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 26px">' + bal + "</span>" +
        (asOf ? '<span style="font-size: 12.5px; color: #4a5563">Updated ' + MON[asOf.m - 1] + " " + asOf.d + ", " + asOf.y + "</span>" : '<span style="font-size: 12.5px; color: #b4501f; font-weight: 600">Add your balance</span>') +
        '<span style="font-size: 14px; color: #4a5563">' + esc(sub) + "</span></div>";
    };
    h += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px">' +
      show.map(function (p) { return tile(p.id, p.label, p.sub, byProg[p.id]); }).join("") +
      others.map(function (p) { return tile(p.id, p.name || "Other program", "Added by you", p); }).join("") + "</div>";
    /* update form */
    var rem = PROGRAMS.filter(function (p) { return show.indexOf(p) < 0; });
    h += '<div style="' + ST.box + '"><b style="font-family: Montserrat, sans-serif; font-size: 18px">Update my balances</b><span style="' + ST.note + '">Type your current balance for any program. Leave a box empty to keep what&#39;s there.</span>' +
      '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px">' +
      show.map(function (p) { return '<label style="' + ST.lab + '">' + esc(p.label) + '<input data-bal="' + p.id + '" inputmode="numeric" placeholder="' + (byProg[p.id] && byProg[p.id].balance != null ? fmtNum(byProg[p.id].balance) : "0") + '" style="' + ST.inp + '"></label>'; }).join("") +
      others.map(function (p) { return '<label style="' + ST.lab + '">' + esc(p.name || "Other program") + '<input data-bal="' + esc(p.id) + '" inputmode="numeric" placeholder="' + (p.balance != null ? fmtNum(p.balance) : "0") + '" style="' + ST.inp + '"></label>'; }).join("") +
      "</div>" +
      '<div style="' + ST.grid2 + '"><label style="' + ST.lab + '">Add another program<select data-f="newProg" style="' + ST.inp + '"><option value="">Choose one</option>' +
      rem.map(function (p) { return '<option value="' + p.id + '">' + esc(p.label) + "</option>"; }).join("") + '<option value="other">Something else (type the name)</option></select></label>' +
      '<label style="' + ST.lab + '">Name and balance<span style="display: flex; gap: 8px"><input data-f="newName" placeholder="Like Marriott Bonvoy" maxlength="40" style="' + ST.inp + '; flex: 1; min-width: 0"><input data-f="newBal" inputmode="numeric" placeholder="Balance" style="' + ST.inp + '; width: 120px"></span></label></div>' +
      '<div style="display: flex; gap: 14px; align-items: center"><button type="button" data-act="balSave" style="' + ST.gold + '">Update my balances</button></div></div>';
    h += msgLine() + "</section>";
    h += '<section style="' + ST.secW + '"><h2 style="' + ST.h2 + '">Where to find your balances</h2><ul style="margin: 0; padding-left: 20px; font-size: 16px; color: #3a4452; line-height: 1.6"><li>Bank points: log in to your Chase, Capital One, or Amex app. The balance is on the card&#39;s rewards page.</li><li>Airline and hotel programs: log in to that program&#39;s app or website.</li><li>Update after you earn a welcome bonus or book a trip. Definitely update before you use Wayfinder, so I&#39;m working with the right numbers.</li></ul></section>';
    return h;
  }

  /* Credits: when each one resets. Same period rules as the classic wallet. */
  var TRACKED_CAD = { monthly: 1, quarterly: 1, semiannual: 1, annual: 1 };
  var TRACKED_TYPE = { credit: 1, discount: 1, activation: 1, passes: 1, certificate: 1 };
  var PER = { monthly: "each month", quarterly: "each quarter", semiannual: "every 6 months", annual: "each year", every4years: "every 4 years", "per event": "each time" };
  function periodEnd(b, opened, t) {
    if (!(TRACKED_CAD[b.cadence] && TRACKED_TYPE[b.type])) return null;
    var y = t.y, m = t.m;
    if (b.resets === "anniversary" && b.cadence === "annual") {
      var nx = nextRenewal(opened, addDays(t, 1));
      if (!nx) return null;
      return { end: addDays({ y: nx.y, m: nx.m, d: nx.d || 1 }, -1), anniv: true };
    }
    if (b.resets !== "calendar" && b.resets !== "unclear") return null;
    if (b.cadence === "monthly") return { end: { y: y, m: m, d: daysIn(y, m) } };
    if (b.cadence === "quarterly") {
      var qm = Math.ceil(m / 3) * 3;
      if (b.type === "activation") {
        /* activate by the 14th of the quarter's last month; once that's past, show next quarter's deadline */
        if (dayNum(y, qm, 14) < dayNum(t.y, t.m, t.d)) { qm += 3; if (qm > 12) { qm -= 12; y++; } }
        return { end: { y: y, m: qm, d: 14 }, activate: true };
      }
      return { end: { y: y, m: qm, d: daysIn(y, qm) } };
    }
    if (b.cadence === "semiannual") { var hm = m <= 6 ? 6 : 12; return { end: { y: y, m: hm, d: daysIn(y, hm) } }; }
    return { end: { y: y, m: 12, d: 31 } };
  }
  function perkLabel(b) {
    if (b.unit === "usd" && b.amount > 0) return money(b.amount) + " " + b.label.replace(/ Credit$/, " credit");
    if (b.amount > 0 && b.unit === "points") return fmtNum(Math.round(b.amount)) + " " + b.label.toLowerCase();
    return b.label;
  }
  function pageCredits() {
    var w = S.wallet, t = today(), byCard = {};
    (catalog().benefits || []).forEach(function (b) { (byCard[b.card] = byCard[b.card] || []).push(b); });
    var timed = [], other = [], perks = [];
    active(w).forEach(function (e) {
      var c = byId()[e.cardId];
      if (!c) return;
      (byCard[e.cardId] || []).forEach(function (b) {
        var p = periodEnd(b, e.opened, t);
        if (p) timed.push({ e: e, c: c, b: b, p: p });
        else if (b.type === "bonus" && b.resets === "anniversary") { var r = nextRenewal(e.opened, t); if (r) timed.push({ e: e, c: c, b: b, p: { end: { y: r.y, m: r.m, d: r.d || 1 }, bonus: true, approx: !r.exact } }); }
        else other.push({ e: e, c: c, b: b });
      });
      if (c.otherPerks) perks.push({ e: e, c: c, list: c.otherPerks.split(/;\s*/).filter(Boolean) });
    });
    timed.sort(byWorth);
    var h = '<section style="' + ST.sec + '">' + banner("banner-palms.jpg", "60%", "My credits/perks", "to use or lose", "What your cards give you.");
    h += '<h2 style="' + ST.h2 + '">My credits and perks</h2><p style="' + ST.p + '">The most valuable ones are at the top. ' + OWN + '</p>';
    if (!timed.length) h += '<div style="' + ST.row + '">No credits yet. They show up here once your cards are in My Cards.</div>';
    var lastHead = "";
    timed.forEach(function (x) {
      h += '<div style="' + ST.row + '"><span style="display: flex; gap: 12px; align-items: center; min-width: 0">' + creditLogo(x.b) +
        "<span><b>" + esc(perkLabel(x.b)) + '</b> <span style="color: #4a5563">&middot; ' + esc(shortName(x.c.name)) + (x.e.holder && x.e.holder !== first ? " (" + esc(x.e.holder) + ")" : "") + perYr(x.b) + gotIt(x.e) + "</span>" +
        (x.b.note ? '<span style="display: block; font-size: 14px; color: #4a5563">' + esc(x.b.note) + "</span>" : "") +
        (x.b.enroll === "yes" ? '<span style="display: block; font-size: 13.5px; color: #b4501f; font-weight: 600">Enroll first in your card&#39;s app</span>' : "") + "</span></span>" +
        '<span style="' + ST.note + '">' + resets(x) + "</span></div>";
    });
    if (other.length) {
      h += '<b style="font-size: 16px; margin-top: 4px">Other credits and benefits</b>';
      other.forEach(function (x) {
        h += '<div style="' + ST.row + '"><span style="display: flex; gap: 12px; align-items: center; min-width: 0">' + creditLogo(x.b) + "<span><b>" + esc(x.b.label) + '</b> <span style="color: #4a5563">&middot; ' + esc(shortName(x.c.name)) + "</span>" +
          (x.b.note ? '<span style="display: block; font-size: 14px; color: #4a5563">' + esc(x.b.note) + "</span>" : "") + "</span></span>" +
          (PER[x.b.cadence] ? '<span style="' + ST.note + '">' + (x.b.amount > 0 && x.b.unit === "usd" ? money(x.b.amount) + " " : "") + PER[x.b.cadence] + "</span>" : "") + "</div>";
      });
    }
    h += '<label style="' + ST.lab + '; margin-top: 6px">My credit notes<span style="font-size: 13.5px; font-weight: 400; color: #4a5563">Keep track of credits you have used, rollover dates, or deadlines. Only you see this.</span><textarea data-f="creditNote" rows="3" maxlength="1000" placeholder="Example: I used $6 of the Uber Cash on Nov 4." style="' + ST.inp + '; resize: vertical">' + esc(w.creditNote || "") + "</textarea></label>" +
      '<div style="display: flex; gap: 14px; align-items: center"><button type="button" data-act="noteSave" style="' + ST.gold + '">Save my note</button></div>' + msgLine() + "</section>";
    if (perks.length) {
      h += '<section style="' + ST.secW + '"><h2 style="' + ST.h2 + '">Other perks</h2><p style="' + ST.p + '">Benefits that come with your cards, no deadline.</p>' +
        perks.map(function (x) {
          return '<details style="background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 12px; padding: 10px 14px"><summary style="cursor: pointer; font-weight: 700; font-size: 16px">' + esc(x.c.name) + (x.e.holder && x.e.holder !== first ? ' <span style="font-weight: 400; color: #4a5563">(' + esc(x.e.holder) + ")</span>" : "") + "</summary>" +
            '<ul style="margin: 8px 0 0; padding-left: 20px; font-size: 15px; color: #3a4452; line-height: 1.55">' + x.list.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></details>";
        }).join("") + "</section>";
    }
    return h;
  }
  /* My Wallet & Points overview: the four sections in one place, each opening its full page. */
  function goBtn(pg, label) { return '<button type="button" data-act="go" data-pg="' + pg + '" style="' + ST.gold + '">' + label + "</button>"; }
  function miniHead(a, b, sub) {
    return '<div style="display: flex; flex-direction: column; gap: 4px"><h2 style="' + ST.h2 + '">' + a + ' <span style="color: #b4501f">' + b + '</span></h2><span style="' + ST.p + '">' + sub + "</span></div>";
  }
  function pageOverview() {
    var w = S.wallet, t = today(), list = active(w);
    var h = '<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap"><h1 style="margin: 0; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 36px">My Wallet &amp; My Points</h1></div>';
    /* cards */
    h += '<section style="' + ST.secW + '">' + miniHead("My", "Cards", "Cards I preloaded for you, plus any you added yourself.");
    h += list.length ? '<div style="' + ST.tblWrap + '"><table style="width: 100%; min-width: 480px; border-collapse: collapse; font-size: 16px"><thead><tr style="background: #1b2430; color: #ffffff; text-align: left"><th style="' + ST.th + '">Card</th><th style="' + ST.th + '">Owner</th><th style="' + ST.th + '">Fee/yr</th><th style="' + ST.th + '">Renews</th></tr></thead><tbody>' +
      list.map(function (e) {
        var c = cardFor(e), r = nextRenewal(e.opened, t), act = hasFee(c) && r && r.days <= 60 && e.status !== "keep" && e.status !== "keep-for-now";
        return '<tr><td style="' + ST.td + '; font-weight: 600">' + esc(c.name) + '</td><td style="' + ST.td + '">' + esc(owner(e)) + '</td><td style="' + ST.td + '">' + money(c.fee || 0) + (act ? ' <span style="color: #b4501f; font-weight: 800">*</span>' : "") + '</td><td style="' + ST.td + '">' + (!e.opened ? '<span style="' + ST.warn + '">Add the date opened</span>' : hasFee(c) && r ? monYr(r) : "None") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : '<div style="' + ST.row + '">No cards yet. Add the cards you have now. Just the names, not the numbers. It takes about 2 minutes.</div>';
    h += goBtn("wallet", list.length ? "Manage my cards" : "Add my cards") + "</section>";
    /* points */
    var pts = w.points || [], byProg = {};
    pts.forEach(function (p) { byProg[p.program === "other" ? p.id : p.program] = p; });
    var show = PROGRAMS.filter(function (p) { return ALWAYS.indexOf(p.id) > -1 || byProg[p.id]; });
    h += '<section style="' + ST.secW + '">' + miniHead("My", "points &amp; miles", "Points and miles in your piggy bank to spend on trips. Keep them updated.") +
      '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px">' +
      show.map(function (p) { var b = byProg[p.id]; return '<div style="' + ST.tile + '"><span style="font-size: 15px; color: #4a5563">' + esc(p.label) + '</span><span style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 24px">' + (b && b.balance != null ? fmtNum(b.balance) : "Not set") + "</span></div>"; }).join("") +
      pts.filter(function (p) { return p.program === "other"; }).map(function (p) { return '<div style="' + ST.tile + '"><span style="font-size: 15px; color: #4a5563">' + esc(p.name || "Other") + '</span><span style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 24px">' + (p.balance != null ? fmtNum(p.balance) : "Not set") + "</span></div>"; }).join("") +
      "</div>" + goBtn("points", "Update my balances") + "</section>";
    /* renewal fee alerts: the next few */
    var fees = list.map(function (e) { var c = cardFor(e); return { e: e, c: c, d: feeOf(e, t) }; })
      .filter(function (x) { return hasFee(x.c) && x.d; }).sort(function (a, b) { return a.d.days - b.d.days; }).slice(0, 4);
    h += '<section style="' + ST.secW + '">' + miniHead("My renewal", "fee alerts", "I look at every card before its fee posts, and I tell you what to do.");
    h += fees.length ? '<div style="display: flex; flex-direction: column; gap: 8px">' + fees.map(function (x) {
      var rec = REC[x.e.status], acting = x.e.status === "downgrade" || x.e.status === "cancel";
      return '<div style="display: flex; gap: 14px; align-items: flex-start; background: rgba(255,255,255,0.6); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255,255,255,0.85); box-shadow: 0 8px 24px rgba(27,36,48,0.10); border-radius: 12px; padding: 12px 14px">' +
        '<span style="flex: none; width: 70px; text-align: center; font-size: 13px; font-weight: 700; color: ' + (acting ? "#b4501f" : "#4a5563") + '">' + (acting ? "Act by" : "Fee posts") + "<br>" + (x.d.exact ? "~" + MON[x.d.m - 1] + " " + x.d.d : MON[x.d.m - 1] + " " + x.d.y) + "</span>" +
        '<span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><b>' + esc(x.c.name) + ": " + money(x.c.fee) + " fee</b>" +
        '<span style="font-size: 15px; color: #b4501f; font-weight: 600">' + feeSay(x.e, x.d, t).q + "</span>" +
        (x.e.plan ? '<span style="font-size: 14.5px; color: #4a5563">' + esc(x.e.plan) + "</span>" : "") + "</span></div>";
    }).join("") + "</div>" : '<div style="' + ST.row + '">No annual fees coming up.</div>';
    h += goBtn("alerts", "Open my renewal fee alerts") + "</section>";
    /* credits: the next few to use */
    var byCard = {}, timed = [];
    (catalog().benefits || []).forEach(function (b) { (byCard[b.card] = byCard[b.card] || []).push(b); });
    list.forEach(function (e) {
      var c = byId()[e.cardId]; if (!c) return;
      (byCard[e.cardId] || []).forEach(function (b) { var p = periodEnd(b, e.opened, t); if (p && b.unit === "usd" && b.amount > 0) timed.push({ c: c, b: b, p: p }); });
    });
    timed.sort(byWorth);
    h += '<section style="' + ST.secW + '">' + miniHead("My credits/perks", "to use or lose", "What your cards give you.");
    h += timed.length ? '<div style="display: flex; flex-direction: column; gap: 8px">' + timed.slice(0, 5).map(function (x) {
      return '<div style="' + ST.row + '"><span style="display: flex; gap: 12px; align-items: center; min-width: 0">' + icon(x.c) + "<span><b>" + esc(perkLabel(x.b)) + '</b> <span style="color: #4a5563">&middot; ' + esc(shortName(x.c.name)) + "</span></span></span>" +
        '<span style="' + ST.note + '">' + resets(x) + "</span></div>";
    }).join("") + "</div>" : '<div style="' + ST.row + '">No credits to track yet.</div>';
    h += goBtn("credits", "Open my credits/perks") + "</section>";
    return h;
  }
  function icon(c) {
    return '<span aria-hidden="true" style="flex: none; width: 40px; height: 40px; border-radius: 10px; background: #1b2430; color: #f2a057; display: flex; align-items: center; justify-content: center; font-weight: 800; font-family: Montserrat, sans-serif; font-size: 13px">' + esc((c.code || c.issuer || "?").slice(0, 3).toUpperCase()) + "</span>";
  }
  function msgLine() { return S.msg ? '<span role="status" style="font-size: 15px; font-weight: 600; color: #1f5130">' + esc(S.msg) + "</span>" : ""; }

  /* ---------- Home: My Stuff, all of it on one page (Dec 18) ----------
     v2 Home renders <div id="hrtW2" data-page="home">. Three tiles side by side on a laptop (stacked on a phone):
     My Cards (tap a card for its panel: fee, Scottie's recommendation, exact steps, Keep/Downgrade/Cancel, Edit,
     It changed or I closed it), My Points & Miles (edit balances in place, add a program), My Credits & Perks
     (the next 5 to use). Below them, the full list of credits by month and every card's other perks.
     A "Heads up" strip at the top lists any annual fee posting in the next 30 days. */
  var H = {
    tile: "display: flex; flex-direction: column; gap: 10px; background: #f3f6fa; border: 1.5px solid #e8915a; border-radius: 22px; padding: 14px 12px 12px; min-width: 0",
    /* Dec 18: the next-card subject gets its own look (warm cream, navy border) so it reads apart from the spending charts */
    tileNext: "display: flex; flex-direction: column; gap: 10px; background: #fdf3e4; border: 1.5px solid #1b2430; border-radius: 22px; padding: 14px 12px 12px; min-width: 0",
    grp: "background: #ffffff; border-radius: 18px; padding: 2px 14px; box-shadow: 0 1px 0 rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.08)",
    sep: "border-bottom: 0.5px solid rgba(60,60,67,0.18); ",
    btn: "font: inherit; width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 12px 14px; border: 0; border-radius: 14px; background: #ffffff; color: #c2410c; font-size: 15.5px; font-weight: 700; cursor: pointer; box-shadow: 0 1px 0 rgba(0,0,0,0.04), 0 6px 18px rgba(0,0,0,0.07)",
    row: "font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 0; border: 0; background: transparent; color: #111111; cursor: pointer",
    chev: function (open) { return '<span aria-hidden="true" style="flex: none; color: #c4c4c7; font-size: 22px; font-weight: 600; line-height: 1; display: inline-block; transition: transform 0.2s; transform: rotate(' + (open ? 90 : 0) + 'deg)">&rsaquo;</span>'; },
    head: function (a, b) {
      return '<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 2px 6px 0"><h2 style="margin: 0; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 19px; color: #1b2430">' + a + "</h2>" +
        (b ? '<span style="font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #c2410c">' + b + "</span>" : "") + "</div>";
    }
  };
  function hMsg(at) { return S.msg && (S.msgAt || "cards") === at ? '<span role="status" style="font-size: 14.5px; font-weight: 600; color: #1f5130; padding: 0 6px">' + esc(S.msg) + "</span>" : ""; }
  /* The next fee. If I recommended canceling or downgrading and the fee already posted in the last 30 days, that's still the one to act on (past = true). */
  function feeOf(e, t) {
    var c = cardFor(e), f = hasFee(c) ? (nextFeeDate(e, t) || nextRenewal(e.opened, t)) : null, o = parseOpened(e.opened);
    if (!f || !f.d || !DID[e.status] || feeDid(e, t) || o && f.y - 1 <= o.y) return f;
    var d = dayNum(f.y - 1, f.m, f.d) - dayNum(t.y, t.m, t.d);
    return d < 0 && d >= -30 ? Object.assign({}, f, { y: f.y - 1, days: d, past: true }) : f;
  }
  function fullDate(r) { return r ? (r.d ? MON[r.m - 1] + " " + r.d + ", " + r.y : MONTHS[r.m - 1] + " " + r.y) : ""; }
  function plus30(r) { if (!r) return ""; if (r.d) { var x = addDays({ y: r.y, m: r.m, d: r.d }, 30); return "~" + MON[x.m - 1] + " " + x.d; } var m = r.m % 12 + 1; return "early " + MONTHS[m - 1]; }
  function minus30(r) { if (!r) return ""; if (r.d) { var x = addDays({ y: r.y, m: r.m, d: r.d }, -30); return "~" + MON[x.m - 1] + " " + x.d; } var m = (r.m + 10) % 12 + 1; return MONTHS[m - 1]; }
  function bankPhone(c) { return String(c.phone || "").replace(/\s*\((recon|reconsideration)[^)]*\)/i, "").trim(); }
  function chip(c) {
    return c.art ? '<img src="' + esc(c.art) + '" alt="" loading="lazy" style="flex: none; width: 40px; height: 26px; object-fit: cover; border-radius: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.25); background: #f6f4f1">' :
      '<span aria-hidden="true" style="flex: none; position: relative; width: 40px; height: 26px; border-radius: 5px; background: linear-gradient(135deg, #2c3a4b, #1b2430); box-shadow: 0 1px 3px rgba(0,0,0,0.25)"><span style="position: absolute; left: 6px; top: 9px; width: 8px; height: 6px; border-radius: 1.5px; background: rgba(255,230,160,0.9)"></span></span>';
  }
  function nick(e) { var c = cardFor(e); return esc(shortName(c.name)) + (e.holder && first && e.holder !== first ? ' <span style="color: #8e8e93; font-weight: 400">(' + esc(e.holder) + ")</span>" : ""); }

  /* The action panel under a card: what Scottie recommends before the fee, the exact steps, and the buttons. */
  function cardPanel(e, t) {
    var c = cardFor(e), f = feeOf(e, t), rec = REC[e.status], bank = c.issuer || "the bank", ph = bankPhone(c);
    var p = '<div style="display: flex; flex-direction: column; gap: 12px; padding: 4px 0 14px">';
    p += '<b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 17px; color: #1b2430; line-height: 1.25">' + esc(c.name) + "</b>";
    p += '<span style="font-size: 14px; color: #4a5563">' + (hasFee(c) ? money(c.fee) + " annual fee" : c.custom ? "Saved the way you typed it. I&#39;ll take a look" : "No annual fee") + (f ? " &middot; posts " + (f.d ? "~" : "") + fullDate(f) : "") + " &middot; " + esc(owner(e)) + (e.opened ? " &middot; opened " + esc(openedText(e.opened)) : e.over24 ? " &middot; opened 24+ months ago" : ' &middot; <span style="color: #b4501f; font-weight: 600">add the date opened</span>') + "</span>";
    if (hasFee(c) && f) {
      var soon = f.days <= 30;
      p += '<div style="background: ' + (soon ? "#fff4ec" : "#f6f8fb") + "; border: 1px solid " + (soon ? "#f2c3a3" : "#e3e9f0") + '; border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">';
      p += '<span style="font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #c2410c">' + (soon ? "Fee coming up in about " + f.days + (f.days === 1 ? " day" : " days") : "Before your fee posts") + "</span>";
      var say = feeSay(e, f, t), kp = /^keep/.test(e.status || "");
      p += '<b style="font-size: 16px; color: #1b2430">' + (say.did ? "&#10003; " : "") + say.q + '</b><span style="font-size: 14.5px; color: #3a4452">' + say.sub + "</span>";
      if (rec && (e.plan || kp && c.best)) p += '<span style="font-size: 14.5px; color: #3a4452">' + (e.plan ? esc(e.plan) : "Keep using it for what it does best: " + esc(c.best)) + "</span>";
      if (say.act) p += feeSteps(e, c, f);
      p += '<span style="display: flex; flex-wrap: wrap; gap: 6px">' + (say.act && !say.wait ? '<button type="button" data-act="feeDid" data-at="cards" data-id="' + esc(e.id) + '" style="' + ST.pillOn + '">Done. ' + DID[e.status] + "</button>" : say.did ? '<button type="button" data-act="feeUndo" data-at="cards" data-id="' + esc(e.id) + '" style="' + ST.pill + '">Not done yet</button>' : "") +
        '<button type="button" data-act="askHere" data-id="' + esc(e.id) + '" aria-expanded="' + (S.ui.ask === e.id) + '" style="' + (S.ui.ask === e.id ? ST.pillOn : ST.pill) + '">I have a question</button></span>' + (amexStep(e) && e.status === "downgrade" ? '<span style="font-size: 13.5px; color: #4a5563">' + AMEXNOTE + "</span>" : "") + askHere(e);
      p += "</div>";
    }
    p += '<span style="display: flex; flex-wrap: wrap; gap: 8px"><button type="button" data-act="edit" data-at="cards" data-id="' + esc(e.id) + '" style="' + ST.pill + '">Edit card</button><button type="button" data-act="rm" data-at="cards" data-id="' + esc(e.id) + '" style="' + ST.pill + '">It changed or I closed it</button></span>';
    if (hasFee(c) && !f && S.ui.edit !== e.id) p += feeAsk(e);
    if (S.ui.edit === e.id) p += oneCol(cardForm("edit", e));
    if (S.ui.rm === e.id) p += rmBox(e);
    return p + "</div>";
  }
  /* A card with a fee but no date (they opened it 24+ months ago, or didn't say): just ask, month and day (Scottie, Jan 1). */
  var FEEQ = "On what date does your annual fee usually post?";
  function feeAsk(e) {
    var o = function (a, l) { return '<option value="">' + l + "</option>" + a.map(function (x, i) { return '<option value="' + (i < 9 ? "0" : "") + (i + 1) + '">' + x + "</option>"; }).join(""); }, ds = []; for (var i = 1; i < 32; i++) ds.push(i);
    var se = ST.inp + "; width: auto; flex: 1 1 110px";
    return '<div data-feeq style="display: flex; flex-direction: column; gap: 8px; background: #fff7ef; border: 1px solid #efb898; border-radius: 12px; padding: 12px 14px"><b style="font-size: 15.5px">' + FEEQ + '</b><span style="display: flex; flex-wrap: wrap; gap: 8px"><select aria-label="Month" style="' + se + '">' + o(MONTHS, "Month") + '</select><select aria-label="Day" style="' + se + '">' + o(ds, "Day") + '</select><button type="button" data-act="feeSave" data-at="cards" data-id="' + esc(e.id) + '" style="' + ST.pill + '">Save</button></span><span style="font-size: 13.5px; color: #4a5563">Your best guess is fine. Last year&#39;s statement shows it.</span></div>';
  }
  function oneCol(html) { return html.split(ST.grid2).join("display: grid; grid-template-columns: 1fr; gap: 10px").replace(/class="hrt-g4" /g, ""); }

  function homeCards(t) {
    var list = active(S.wallet).map(function (e) { return { e: e, f: feeOf(e, t) }; })
      .sort(function (a, b) { if (!!a.f !== !!b.f) return a.f ? -1 : 1; return a.f && b.f ? a.f.days - b.f.days : 0; });
    var h = '<section aria-label="My Cards" style="' + H.tile + '">' + H.head("My Cards", "Next fee") + hMsg("cards");
    if (S.ui.add) h += oneCol(cardForm("add", null));
    h += '<div style="' + H.grp + '">';
    if (!list.length) h += '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">No cards yet. Tap Add a card. Just the names, not the numbers. It takes about 2 minutes.</div>';
    h += list.map(function (x, i) {
      var e = x.e, c = cardFor(e), open = S.ui.open === e.id, hot = x.f && x.f.days <= 60, last = i === list.length - 1;
      return '<div style="' + (last ? "" : H.sep) + '"><button type="button" data-act="hOpen" data-id="' + esc(e.id) + '" aria-expanded="' + open + '" style="' + H.row + '">' + chip(c) +
        '<span style="flex: 1; min-width: 0; font-size: 15.5px; font-weight: 500; line-height: 1.25; overflow-wrap: anywhere">' + nick(e) + (hasFee(c) && !x.f ? '<span style="display: block; font-size: 13.5px; font-weight: 600; color: #c2410c; margin-top: 2px">' + FEEQ + "</span>" : "") + "</span>" +
        '<span style="flex: none; font-size: 13.5px; ' + (hot ? "color: #c2410c; font-weight: 700" : "color: #8e8e93") + '">' + (x.f ? monDay(x.f) : hasFee(c) || c.custom ? "" : "No fee") + "</span>" + H.chev(open) + "</button>" +
        (open ? cardPanel(e, t) : "") + "</div>";
    }).join("");
    h += "</div>";
    h += '<button type="button" data-act="add" data-at="cards" style="' + H.btn + '">Add a card <span style="font-size: 20px; line-height: 1">+</span></button>';
    var closed = visible(S.wallet).filter(function (e) { return e.status === "closed"; });
    if (closed.length) {
      h += '<button type="button" data-act="hClosed" aria-expanded="' + !!S.ui.closed + '" style="font: inherit; background: transparent; border: 0; color: #4a5563; font-size: 14px; font-weight: 600; text-decoration: underline; cursor: pointer; align-self: center">' + (S.ui.closed ? "Hide" : "Show") + " closed and downgraded cards (" + closed.length + ")</button>";
      if (S.ui.closed) h += '<div style="' + H.grp + '">' + closed.map(function (e, i) {
        return '<div style="padding: 10px 0; font-size: 14.5px; ' + (i === closed.length - 1 ? "" : H.sep) + '"><b style="font-weight: 600">' + esc(shortName(cardFor(e).name)) + '</b> <span style="color: #8e8e93">' + esc(owner(e)) + (e.opened ? " &middot; opened " + esc(openedText(e.opened)) : e.over24 ? " &middot; opened 24+ months ago" : "") + (e.switchedTo ? " &middot; changed to " + esc(e.switchedTo) : e.changedOn ? " &middot; closed " + esc(openedText(e.changedOn)) : "") + "</span></div>";
      }).join("") + '<div style="padding: 8px 0 10px; font-size: 13px; color: #8e8e93">I still count these for bank rules like Chase 5/24.</div></div>';
    }
    return h + "</section>";
  }

  /* Which bank or program a card earns in, so Points shows the programs this member actually uses. */
  function progOfCard(id) {
    if (/^chase-(sapphire|freedom|ink)/.test(id)) return "chase";
    if (/^capone-/.test(id)) return "capone";
    if (/^amex-(gold|platinum|business-gold|business-platinum)$/.test(id)) return "amex";
    if (/^amex-delta/.test(id)) return "delta";
    if (/^chase-united/.test(id)) return "united";
    if (/^atmos-/.test(id)) return "atmos";
    return "";
  }
  function homePoints(t) {
    var pts = S.wallet.points || [], byProg = {}, held = {};
    pts.forEach(function (p) { byProg[p.program === "other" ? p.id : p.program] = p; });
    active(S.wallet).forEach(function (e) { var k = progOfCard(e.cardId); if (k) held[k] = 1; });
    /* Jan 1 (Scottie): what we know they have comes first, biggest balance on top. Chase, Capital One, Amex, and Atmos always show:
       "XX,000 (?)" = they have a card that earns it but no balance yet; a dash = no card for it that we know of. */
    var items = PROGRAMS.filter(function (p) { return byProg[p.id] || held[p.id] || ALWAYS.indexOf(p.id) > -1; })
      .map(function (p) { return { id: p.id, label: p.short || p.label, b: byProg[p.id], own: !!(byProg[p.id] || held[p.id]) }; })
      .concat(pts.filter(function (p) { return p.program === "other"; }).map(function (p) { return { id: p.id, label: p.name || "Other program", b: p, own: true }; }));
    var rank = function (x) { return x.b && x.b.balance != null ? x.b.balance + 1 : x.own ? 0 : -1; };
    items.forEach(function (x, n) { x.n = n; }); items.sort(function (a, b) { return rank(b) - rank(a) || a.n - b.n; });
    var h = '<section aria-label="My Points and Miles" style="' + H.tile + '">' + H.head("My Points &amp; Miles", "Balance") + hMsg("points");
    h += '<div style="' + H.grp + '">';
    h += items.map(function (x, i) {
      var has = x.b && x.b.balance != null, a = x.b && x.b.asOf ? parseOpened(x.b.asOf) : null, last = i === items.length - 1;
      var right = S.ui.bal ? '<input data-bal="' + esc(x.id) + '" inputmode="numeric" aria-label="' + esc(x.label) + ' balance" placeholder="' + (has ? fmtNum(x.b.balance) : "0") + '" style="' + ST.inp + '; width: 130px; text-align: right; padding: 7px 10px">' :
        '<span style="flex: none; font-size: 15px; ' + (has ? "color: #111111; font-weight: 600" : x.own ? "color: #c2410c; font-weight: 700" : "color: #6e6e73") + '">' + (has ? fmtNum(x.b.balance) : x.own ? '<span aria-hidden="true">XX,000 (?)</span><span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Balance needed</span>' : '<span aria-hidden="true">&mdash;</span><span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">None that we know of</span>') + "</span>";
      var inner = '<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 500">' + esc(x.label) + "</span>" +
        (a && !S.ui.bal ? '<span style="display: block; font-size: 12.5px; color: #8e8e93">Updated ' + MON[a.m - 1] + " " + (a.d || "") + "</span>" : "") + "</span>" + right;
      return S.ui.bal ? '<label style="display: flex; align-items: center; gap: 12px; padding: 8px 0; ' + (last ? "" : H.sep) + '">' + inner + "</label>" :
        '<div style="position: relative; display: flex; align-items: center; gap: 12px; padding: 11px 0; ' + (last ? "" : H.sep) + '">' + inner + "</div>";
    }).join("");
    h += "</div>";
    if (S.ui.bal) {
      h += '<span style="display: flex; gap: 10px; align-items: center; padding: 0 4px"><button type="button" data-act="balSave" data-at="points" style="' + ST.gold + '">Save balances</button><button type="button" data-act="close" style="' + ST.link + '">Cancel</button></span>' +
        '<span style="font-size: 13px; color: #4a5563; padding: 0 6px">Leave a box empty to keep what&#39;s there. Your balance is on your bank&#39;s or program&#39;s app.</span>';
    } else if (S.ui.prog) {
      var shown = {}; items.forEach(function (x) { shown[x.id] = 1; });
      h += '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px"><b style="font-size: 15.5px">Add a program</b>' +
        '<label style="' + ST.lab + '">Program<select data-f="newProg" style="' + ST.inp + '"><option value="">Choose one</option>' +
        PROGRAMS.filter(function (p) { return !shown[p.id]; }).map(function (p) { return '<option value="' + p.id + '">' + esc(p.label) + "</option>"; }).join("") + '<option value="other">Something else (type the name)</option></select></label>' +
        '<label style="' + ST.lab + '">Name, if it&#39;s something else<input data-f="newName" placeholder="Like Hilton Honors" maxlength="40" style="' + ST.inp + '"></label>' +
        '<label style="' + ST.lab + '">Balance<input data-f="newBal" inputmode="numeric" placeholder="0" style="' + ST.inp + '"></label>' +
        '<span style="display: flex; gap: 10px; align-items: center"><button type="button" data-act="balSave" data-at="points" style="' + ST.gold + '">Add program</button><button type="button" data-act="close" style="' + ST.link + '">Cancel</button></span></div>';
    } else {
      h += '<button type="button" data-act="hBal" data-at="points" style="' + H.btn + '">Update my balances <span style="font-size: 20px; line-height: 1">&rsaquo;</span></button>' +
        '<button type="button" data-act="hProg" data-at="points" style="' + H.btn + '">Add a program <span style="font-size: 20px; line-height: 1">+</span></button>';
    }
    return h + "</section>";
  }

  function homeFees(t) {
    var list = active(S.wallet).map(function (e) { return { e: e, f: feeOf(e, t), c: cardFor(e) }; }).filter(function (x) { return hasFee(x.c); })
      .sort(function (a, b) { return (a.f || { days: 1e9 }).days - (b.f || { days: 1e9 }).days; });
    var h = '<section aria-label="My Renewal Fees" style="' + H.tile + '">' + H.head("My Renewal Fees", "Fee posts") + '<div style="' + H.grp + '">';
    if (!list.length) h += '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">No annual fees coming up. Cards with a fee show up here once they&#39;re added.</div>';
    h += list.map(function (x, i) {
      var rec = REC[x.e.status], hot = x.f && x.f.days <= 60;
      return '<button type="button" data-act="go" data-pg="alerts" style="' + H.row + (i === list.length - 1 ? "" : "; " + H.sep) + '"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 500">' + nick(x.e) + ", " + money(x.c.fee) + '</span><span style="display: block; font-size: 13px; ' + (rec ? "color: #b4501f; font-weight: 600" : "color: #6e6e73") + '">' + (x.f || rec ? (rec ? '<span style="text-decoration: underline; text-underline-offset: 2px">' : "") + feeSay(x.e, x.f, t).q + (rec ? "</span>" : " Nothing to do yet.") : FEEQ) + '</span></span><span style="flex: none; font-size: 13.5px; ' + (hot ? "color: #c2410c; font-weight: 700" : "color: #6e6e73") + '">' + (x.f ? monDay(x.f) : "") + "</span>" + H.chev(false) + "</button>";
    }).join("");
    return h + '</div><button type="button" data-act="go" data-pg="alerts" style="' + H.btn + '">See all renewals and actions <span style="font-size: 20px; line-height: 1">&rsaquo;</span></button></section>';
  }

  /* About how much a credit is worth in a year, so the best ones go on top (Scottie, Dec 30). Only used to put them in order. */
  function creditWorth(b) {
    var n = b.perYear || 1, a = b.amount || 0, l = b.label || "", pt = /([\d,]+)[ -]point/i.exec(l);
    if (b.unit === "usd") return a * n;
    if (b.unit === "points") return a * 0.015 * n;
    if (b.unit === "certificates") return (pt ? parseInt(pt[1].replace(/,/g, ""), 10) * 0.012 : /night/i.test(l) ? 250 : 200) * Math.max(1, a) * n;
    return b.unit === "passes" ? 35 * Math.max(1, a) * n : 0;
  }
  function byWorth(a, b) { return creditWorth(b.b) - creditWorth(a.b) || a.c.name.localeCompare(b.c.name); }
  function perYr(b) { return b.unit === "usd" && b.perYear > 1 && b.amount > 0 ? " &middot; up to " + money(b.amount * b.perYear) + " per year" : ""; }
  function creditsAll(t) {
    var byCard = {}, timed = [], perks = [];
    (catalog().benefits || []).forEach(function (b) { (byCard[b.card] = byCard[b.card] || []).push(b); });
    active(S.wallet).forEach(function (e) {
      var c = byId()[e.cardId]; if (!c) return;
      var other = [];
      (byCard[e.cardId] || []).forEach(function (b) {
        var p = periodEnd(b, e.opened, t);
        if (p) timed.push({ e: e, c: c, b: b, p: p });
        else other.push(perkLabel(b) + (b.note ? ": " + b.note : ""));
      });
      if (c.otherPerks) other = other.concat(c.otherPerks.split(/;\s*/).filter(Boolean));
      if (other.length) perks.push({ e: e, c: c, list: other });
    });
    timed.sort(byWorth);
    return { timed: timed, perks: perks };
  }
  /* How often it resets, never a date. Members keep track of their own dates (Scottie, Dec 30). */
  function resets(x) {
    if (x.p.bonus) return "Posts on your card anniversary";
    if (x.p.activate) return "Activate it every quarter";
    if (x.p.anniv) return "Resets on your card anniversary";
    return { monthly: "Resets every month", quarterly: "Resets every quarter", semiannual: "Resets every 6 months" }[x.b.cadence] || "Resets every January";
  }
  function gotIt(e) { return e.opened ? " &middot; you got this card " + esc(openedText(e.opened)) : ""; }
  var OWN = "Some credits run out every month, and some once a year. Check your card&#39;s app, and keep track of your own dates.";
  /* The picture next to each credit: the brand's own app icon (assets/logos), or a plain HRT icon when no single brand fits (Scottie, Dec 31).
     First match on the credit's name wins. After that, an airline or hotel card's perks show that airline or hotel. */
  var LOGO = [[/uber/i, "uber"], [/lyft/i, "lyft"], [/doordash|dashpass/i, "doordash"], [/instacart/i, "instacart"], [/resy/i, "resy"], [/dunkin/i, "dunkin"], [/clear ?(\+|plus)/i, "clear"], [/jsx/i, "jsx"], [/avis/i, "avis"],
    [/adobe/i, "adobe"], [/chatgpt/i, "chatgpt"], [/\bdell\b/i, "dell"], [/equinox/i, "equinox"], [/google workspace/i, "google"], [/indeed/i, "indeed"], [/oura/i, "oura"], [/peloton/i, "peloton"], [/squarespace/i, "squarespace"], [/stubhub/i, "stubhub"], [/walmart/i, "walmart"], [/ziprecruiter/i, "ziprecruiter"], [/lululemon/i, "lululemon"], [/priority pass/i, "prioritypass"],
    [/global entry|precheck|airport security/i, "*id"], [/rideshare/i, "*car"], [/dining|exclusive tables/i, "*food"], [/entertainment/i, "*play"], [/wireless/i, "*phone"], [/gift card/i, "*gift"],
    [/hilton|waldorf|conrad/i, "hilton"], [/marriott|ritz|st\. regis/i, "marriott"], [/united/i, "united"], [/delta/i, "delta"], [/alaska/i, "alaska"], [/bilt/i, "bilt"], [/capital one/i, "capone"], [/chase travel|the edit|\$300 travel credit/i, "chase"],
    [/^airline|^flight credit/i, "*plane"], [/^hotel credit/i, "*bed"]];
  var LOGO_CARD = [[/southwest/, "southwest"], [/united/, "united"], [/delta/, "delta"], [/^atmos|hawaiian/, "alaska"], [/hilton/, "hilton"], [/marriott/, "marriott"], [/^bilt/, "bilt"], [/^capone/, "capone"], [/^chase/, "chase"]];
  var LOGO_ICON = {
    id: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.600 5.400-1.600 6 0M14.500 10h4M14.500 14h4"/>',
    car: '<path d="M4 16v-3.500l2-5A2 2 0 0 1 7.900 6h8.200A2 2 0 0 1 18 7.500l2 5V16zM4 12.500h16M6 16v2M18 16v2"/>',
    food: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 0-11z"/>',
    play: '<rect x="3" y="4" width="18" height="13" rx="2.500"/><path d="M10 8l5 2.500-5 2.500zM8 21h8"/>',
    phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18h2"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1.500"/><path d="M3 13h18M12 9v12M12 9c-5 0-5.500-5.500-2.500-5.500S12 9 12 9zM12 9c5 0 5.500-5.500 2.500-5.500S12 9 12 9z"/>',
    plane: '<path d="M2.500 19h19M3.500 13.500L8 15l9.500-6.500a1.800 1.800 0 0 1 2.500 2.500l-9 6-6.500-1.500z"/>',
    bed: '<path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="1.800"/>',
    star: '<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'
  };
  function logoFor(b) {
    var i;
    for (i = 0; i < LOGO.length; i++) if (LOGO[i][0].test(b.label)) return LOGO[i][1];
    for (i = 0; i < LOGO_CARD.length; i++) if (LOGO_CARD[i][0].test(b.card)) return LOGO_CARD[i][1];
    return "*star";
  }
  function creditLogo(b) {
    var k = logoFor(b), box = "flex: none; width: 40px; height: 40px; border-radius: 10px; box-sizing: border-box; ";
    if (k.charAt(0) === "*") return '<span aria-hidden="true" class="cr-logo" style="' + box + 'background: #1b2430; display: flex; align-items: center; justify-content: center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f2a057" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + LOGO_ICON[k.slice(1)] + "</svg></span>";
    return '<img class="cr-logo" src="/assets/logos/' + k + (k === "dell" ? ".svg" : ".webp") + '" alt="" loading="lazy" width="40" height="40" style="' + box + 'object-fit: cover; background-color: white; box-shadow: 0 0 0 1px rgba(27,36,48,0.12)' + (k === "dell" ? "; padding: 4px" : "") + '">';
  }
  function credRow(x, t, last, full) {
    return '<div style="display: flex; align-items: center; gap: 10px; padding: 9px 0; ' + (last ? "" : H.sep) + '">' + creditLogo(x.b) + '<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 500; color: #111111">' + esc(perkLabel(x.b)) + "</span>" +
      '<span style="display: block; font-size: 13px; color: #8e8e93">' + nick(x.e) + perYr(x.b) + gotIt(x.e) + (full && x.b.note ? " &middot; " + esc(x.b.note) : "") + "</span>" +
      (x.b.enroll === "yes" ? '<span style="display: block; font-size: 12.5px; color: #b4501f; font-weight: 600">Enroll first in your card&#39;s app</span>' : "") + "</span>" + '<span style="flex: none; width: 104px; text-align: right; font-size: 13px; line-height: 1.3; color: #6e6e73">' + resets(x) + "</span></div>";
  }
  function homeCredits(t, all) {
    var top = all.timed.filter(function (x) { return x.b.unit === "usd" && x.b.amount > 0 && !x.p.bonus; }).slice(0, 5);
    var h = '<section id="hrtW2Cred" aria-label="My Credits and Perks" style="' + H.tile + '; scroll-margin-top: 80px">' + H.head("My Credits &amp; Perks", "");
    h += '<span style="font-size: 13px; color: #4a5563; padding: 0 6px">The most valuable ones are at the top. ' + OWN + '</span><div style="' + H.grp + '">';
    h += top.length ? top.map(function (x, i) { return credRow(x, t, i === top.length - 1, false); }).join("") : '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">No credits to track yet. They show up once your cards are added.</div>';
    h += "</div>";
    if (all.timed.length || all.perks.length) h += '<button type="button" data-act="hAll" aria-expanded="' + !!S.allOpen + '" aria-controls="hrtW2All" style="' + H.btn + '">' + (S.allOpen ? "Hide all my credits and perks" : "See all my credits and perks") + ' <span style="font-size: 18px; line-height: 1">' + (S.allOpen ? "&uarr;" : "&darr;") + "</span></button>";
    return h + "</section>";
  }
  function homeAll(t, all) {
    if (!S.allOpen || (!all.timed.length && !all.perks.length)) return "";
    var h = '<section id="hrtW2All" aria-label="All my credits and perks" style="' + H.tile + '; scroll-margin-top: 80px">' + H.head("All My Credits &amp; Perks", "") +
      '<span style="font-size: 14px; color: #4a5563; padding: 0 6px">Every credit your cards give you, with the most valuable ones at the top. Then each card&#39;s other perks.</span>';
    h += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px">' + all.timed.map(function (x) { return '<div style="' + H.grp + '">' + credRow(x, t, true, true) + "</div>"; }).join("") + "</div>";
    if (all.perks.length) {
      h += '<b style="font-size: 13px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #6e6e73; padding: 10px 6px 0">Other perks, card by card</b>';
      h += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px; align-items: start">' + all.perks.map(function (x) {
        return '<div style="' + H.grp + '; padding: 12px 14px"><span style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px">' + chip(x.c) + '<b style="font-size: 15.5px">' + nick(x.e) + "</b></span>" +
          '<ul style="margin: 0; padding-left: 18px; font-size: 14px; color: #3a4452; line-height: 1.45">' + x.list.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></div>";
      }).join("") + "</div>";
    }
    h += '<button type="button" data-act="hAll" data-from="bottom" aria-expanded="true" aria-controls="hrtW2All" style="' + H.btn + '; max-width: 420px; align-self: center">Hide all my credits and perks <span style="font-size: 18px; line-height: 1">&uarr;</span></button>';
    return h + "</section>";
  }
  function pageHome() {
    var t = today(), all = creditsAll(t), h = '<div style="display: flex; flex-direction: column; gap: 16px">';
    if (S.sample) h += '<span style="font-size: 13px; color: #6e6e73; padding: 0 6px">Sample wallet for the preview. Members see their own cards, points and credits, and their changes save.</span>';
    /* Heads up: fees posting in the next 30 days (the on-dashboard side of the renewal reminder) */
    var soon = active(S.wallet).map(function (e) { return { e: e, f: feeOf(e, t) }; }).filter(function (x) { return x.f && x.f.days <= 30; }).sort(function (a, b) { return a.f.days - b.f.days; });
    if (soon.length) h += '<div role="note" style="display: flex; flex-direction: column; gap: 8px; background: #fff4ec; border: 1.5px solid #e8915a; border-radius: 18px; padding: 12px 14px">' +
      '<b style="font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #c2410c">Heads up: annual fees in the next 30 days</b>' +
      soon.map(function (x) {
        var c = cardFor(x.e), rec = REC[x.e.status];
        return '<button type="button" data-act="hOpen" data-id="' + esc(x.e.id) + '" style="font: inherit; text-align: left; display: flex; align-items: center; gap: 12px; padding: 4px 0; border: 0; background: transparent; cursor: pointer; color: #1b2430">' + chip(c) +
          '<span style="flex: 1; min-width: 0; font-size: 15px"><b>' + nick(x.e) + "</b>: " + money(c.fee) + " fee posts " + monDay(x.f) + ". " + feeSay(x.e, x.f, t).q + "</span>" +
          '<span style="flex: none; font-size: 14px; font-weight: 700; color: #c2410c">See what to do &rsaquo;</span></button>';
      }).join("") + "</div>";
    h += '<div class="ms-w"><div class="ms-g3">' + homeCards(t) + homePoints(t) + homeFees(t) + '</div><div class="ms-g2">' + homeCredits(t, all) + homeProfile() + "</div></div>";
    h += homeAll(t, all);
    return h + "</div>";
  }
  /* Sample wallet for the Design preview (not a real member). Kept in memory only. */
  /* Jan 1 (Scottie): two made-up people for the draft. HRT_WHO "new" = a newbie with nothing filled in; anything else = an existing
     member with a Chase, an Amex, and an Atmos card, and no Capital One yet. Edits stay in this browser tab (hrtSampleW). */
  function sampleWallet() {
    var t = today(), op = function (r, y) { return y + "-" + (r.m < 10 ? "0" : "") + r.m + "-" + (r.d < 10 ? "0" : "") + r.d; }, ago = function (n) { return iso(addDays(t, -n)); };
    if (window.HRT_WHO === "new") return { v: 1, cards: [], points: [] };
    return { v: 1, cards: [
      { id: "s1", cardId: "amex-gold", opened: op(addDays(t, -5), t.y - 2), withHrt: true, status: "cancel", plan: "You have other cards that earn points on food, so this one isn't worth $325 a year to you." },
      { id: "s2", cardId: "chase-sapphire-preferred", opened: (t.y - 2) + "-08-14", withHrt: true, status: "keep", plan: "Keep it. It's your best card for booking travel, and the hotel credit covers part of the fee." },
      { id: "s3", cardId: "atmos-ascent", opened: (t.y - 1) + "-05-20", withHrt: true }
    ], points: [
      { program: "chase", balance: 68500, asOf: ago(12) }, { program: "amex", balance: 41200, asOf: ago(12) }, { program: "atmos", balance: 27800, asOf: ago(5) }
    ], profile: { spend: "2-3", big: ["none"], where: "Tokyo with the kids, then Italy someday", when: "1y", people: 4, home: "Honolulu", spendAsOf: ago(40), goalsAsOf: ago(40), checked: ago(40) },
      ops: { nextCard: { date: iso(addDays(t, 45)), bonusPts: 75000, why: "Waiting a few months between applications keeps your approval odds high." } } };
  }
  var SW = null;
  function sharedW() { if (!SW) { try { SW = JSON.parse(sessionStorage.getItem("hrtSampleW") || "null"); } catch (e) { SW = null; } if (!SW || !SW.cards) SW = sampleWallet(); } window.HRT_SAMPLE_W = SW; return SW; }
  function keepSW() { try { sessionStorage.setItem("hrtSampleW", JSON.stringify(SW)); } catch (e) {} }

  /* ---------- Home: Build My Points, all of it on one page (Dec 18) ----------
     v2 Home renders <div id="hrtW2" data-page="build" data-tier="pro|free|guest"> when Build My Points is open.
     Tile 1, Which card should I get next?  Pro: Scottie's pick from wallet.ops.nextCard (Master Sheet): bonus,
             value, when to apply, the application link once the date arrives. Free and guests: what a next card
             is worth, and how to get Scottie's pick.
     Tile 2, Why have Scottie recommend your cards? (free and guests only; Pro already knows. Pro can still
             open the list from tile 1.)
     Tile 3, Which card should I use? Each card in the wallet, and the purchases it earns the most on.
             Sample cards when the wallet is empty. */
  var GROUPS = [["dining", "Restaurants"], ["grocery", "Groceries"], ["flights", "Flights"], ["hotels", "Hotels"], ["car-rental", "Rental cars"],
    ["travel", "Other travel"], ["gas", "Gas"], ["transit", "Rideshare & local transit"], ["streaming", "Streaming"], ["drugstores", "Drugstores"],
    ["entertainment", "Entertainment"], ["online", "Online shopping"], ["business", "Business"], ["everyday", "Everything else"]];
  var WHY = [["Velocity", "How long since your last application, and the spacing each bank wants between cards"],
    ["Rules", "Each bank&#39;s own approval rules, like Chase 5/24, Bank of America 3/12 and 2/60, and Capital One&#39;s velocity rules"],
    ["Eligibility", "Whether you&#39;re still eligible for that card&#39;s welcome bonus"],
    ["Spend rate", "The card&#39;s minimum required spend versus your household&#39;s normal spending"],
    ["Destinations", "Where you&#39;re traveling. Some points work better for some places than others."],
    ["Points mix", "Which point currencies you hold now"],
    ["Spouse", "Whether you&#39;re applying alongside a spouse or partner, and whose turn it is"],
    ["Loans", "Mortgages, auto loans, HELOCs and other plans that a new card could affect"],
    ["Big expenses", "Turning one-off purchases into huge welcome bonus points"]];
  function whyList() {
    return '<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px">' + WHY.map(function (x) {
      return '<li style="display: flex; gap: 10px; font-size: 14.5px; color: #3a4452; line-height: 1.4"><span aria-hidden="true" style="flex: none; color: #d97040; font-weight: 800">&#10003;</span><span><b style="color: #1b2430">' + x[0] + ".</b> " + x[1] + "</span></li>";
    }).join("") + "</ul>" + '<b style="display: block; margin-top: 12px; font-size: 15px; color: #1b2430">Without knowing all of this, picking your next card is like playing darts blindfolded.</b>';
  }
  function bigNum(n, label, sub) {
    return '<div style="display: flex; flex-direction: column; gap: 2px; padding: 12px 0 10px"><span style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 40px; line-height: 1; color: #1b2430">' + n + "</span>" +
      '<span style="font-size: 15px; font-weight: 700; color: #1b2430">' + label + '</span><span style="font-size: 14px; color: #4a5563">' + sub + "</span></div>";
  }
  function worth(p) { var r = function (x) { return "$" + fmtNum(Math.round(x / 100) * 100); }; return "Worth about " + r(p * 0.015) + " to " + r(p * 0.02) + " in flights and hotel stays."; }
  function sms(body) { return "sms:8083545216" + (/iPhone|iPad|Mac/.test(navigator.userAgent) ? "&" : "?") + "body=" + encodeURIComponent(body); }
  function buildNext(t, tier) {
    var h = '<section aria-label="Which card should I get next" style="' + H.tileNext + '">' + H.head("Which card should I get next?", "") + '<div style="' + H.grp + '; padding: 4px 16px 14px">';
    var gold = ST.gold + "; text-align: center; align-self: stretch";
    if (tier !== "guest") { /* Dec 23 (Scottie): next card timing is part of free coaching */
      var nc = S.wallet && S.wallet.ops && S.wallet.ops.nextCard;
      var cur = S.wallet ? nowOf(S.wallet, t) : null;
      if (cur && /^(apply|review|approved|spend|close|bonus|denied)$/.test(cur.stage)) { /* Dec 29: one card at a time */
        nc = null;
        h += '<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 0 6px"><b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 20px; line-height: 1.2">' + (cur.n.card ? "Finish up with your " + esc(cur.n.card) + " first" : "Finish up with your new card first") + '</b><span style="font-size: 14.5px; color: #3a4452">Your next card comes after that. My Coaching shows where you are and what to do now.</span><button type="button" data-act="coach" style="' + gold + '">See where I am &rsaquo;</button></div>';
      } else if (nc && (nc.bonusPts || nc.date)) {
        var p = nc.bonusPts || 0, d = nc.date ? parseOpened(nc.date) : null, days = d ? dayNum(d.y, d.m, d.d) - dayNum(t.y, t.m, t.d) : null;
        h += '<span style="display: block; padding-top: 10px; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #c2410c">Scottie&#39;s pick for you</span>';
        h += p ? bigNum(fmtNum(p), "welcome points expected", worth(p)) : "";
        var when = days === null ? "I&#39;ll tell you" : days > 0 ? "Around " + MONTHS[d.m - 1] : days === 0 ? "Today" : "Now. You&#39;re " + (-days >= 14 ? Math.round(-days / 7) + " weeks" : -days + (days === -1 ? " day" : " days")) + " past the date.";
        h += '<div style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-top: 0.5px solid rgba(60,60,67,0.18); font-size: 15px"><span style="color: #4a5563">When to apply</span><b style="text-align: right">' + when + "</b></div>";
        var waiting = days !== null && days > 0;
        if (!waiting && nc.applyUrl) h += '<a href="' + esc(nc.applyUrl) + '" target="_blank" rel="noopener sponsored" style="' + gold + '">Here&#39;s your application link &rsaquo;</a>';
        else if (!waiting) h += '<a href="' + sms("Hey Scottie, I'm ready for my next card. Send the link and instructions.") + '" style="' + gold + '">Hey Scottie, I&#39;m ready. Send link &amp; steps</a>';
        else h += '<span style="display: block; font-size: 14px; color: #4a5563; padding-bottom: 4px">No action needed yet. I&#39;ll text you the link and steps when it&#39;s time.</span>';
        S.waiting = waiting; S.waitWhy = nc.why || "";
      } else {
        h += bigNum("1 card at a time", "Your next card isn&#39;t set yet", "I look at your cards, your spend rate, your current point balances, and your travel goals. Keep them up to date in My Stuff.");
        h += '<a href="' + sms("Hey Scottie, which card should I get next?") + '" style="' + gold + '">Message Scottie about my next card</a>';
      }
      var disc = function (act, open, label, body, last) {
        return '<div style="' + (last ? "" : H.sep) + '"><button type="button" data-act="' + act + '" aria-expanded="' + !!open + '" style="' + H.row + '; padding: 13px 0"><span style="flex: 1; font-size: 15.5px; font-weight: 600; color: #1b2430">' + label + "</span>" +
          '<span aria-hidden="true" style="flex: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: #fdf1e6; transition: transform 0.2s; transform: rotate(' + (open ? 180 : 0) + 'deg)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c2410c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg></span></button>' +
          (open ? '<div style="padding: 0 0 14px">' + body + "</div>" : "") + "</div>";
      };
      var waitBody = '<div style="display: flex; flex-direction: column; gap: 10px">' + (S.waitWhy ? '<span style="font-size: 14.5px; color: #3a4452; line-height: 1.45">' + esc(S.waitWhy) + "</span>" :
          '<span style="font-size: 14.5px; color: #3a4452; line-height: 1.45">I&#39;m spacing your applications so the bank says yes and you stay eligible for the full welcome bonus.</span>') +
        '</div>';
      h += '</div><div style="' + H.grp + '">' + (nc && S.waiting ? disc("hWait", S.ui.wait, "What are we waiting for?", waitBody, false) : "") +
        disc("hWhy", S.ui.why, "What I look at when I recommend your card", whyList(), true) + "</div>";
      return h + "</section>";
    }
    h += bigNum("75,000", "welcome points, a typical next card", worth(75000));
    if (tier === "guest") h += '<span style="display: block; font-size: 14.5px; color: #3a4452; padding-bottom: 10px">The fastest way to build points is a welcome bonus. Join for free, add your cards (just the names), and see what you could earn next.</span><button type="button" data-act="go" data-pg="pro" style="' + gold + '; width: 100%">Join for free to get started</button>';
    return h + "</div></section>";
  }
  function buildWhy() {
    return '<section aria-label="Why have Scottie recommend your cards" style="' + H.tileNext + '">' + H.head("Why have Scottie recommend your cards?", "") +
      '<div style="' + H.grp + '; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px"><span style="font-size: 14.5px; font-weight: 700; color: #1b2430">Scottie&#39;s picks are based on:</span>' + whyList() +
      '<span style="font-size: 14.5px; color: #3a4452; border-top: 0.5px solid rgba(60,60,67,0.18); padding-top: 12px">That&#39;s why you should let me recommend your next card. Play your cards wrong and you can miss out on huge welcome bonuses.</span></div></section>';
  }
  /* Best card per purchase type, from the earning list. Rates that need a bank travel site or app ("via") don't count here. */
  /* Conservative value of one point, in cents, so a 7X hotel point doesn't "beat" a 4X bank point.
     Chase cash-back points count as full Ultimate Rewards points when the member also holds a Sapphire or Ink Preferred. */
  var CPP = { "Membership Rewards points": 1.5, "Ultimate Rewards points": 1.5, "Ultimate Rewards points (cash back)": 1, "Capital One miles": 1.5,
    "Atmos Rewards points": 1.3, "% cash back": 1, "Rapid Rewards points": 1.3, "United MileagePlus miles": 1.2, "Marriott Bonvoy points": 0.7,
    "SkyMiles": 1.1, "Hilton Honors points": 0.5, "Bilt Points": 1.5, "points": 1 };
  /* 0% foreign transaction fee, from the foreign_fee column of the HRT-My-Wallet-card-catalog sheet (Dec 18).
     The dashboard catalog file doesn't carry that column yet, so it lives here; a card's otherPerks text also counts. */
  var NOFX = ("chase-sapphire-preferred atmos-summit atmos-ascent amex-gold amex-platinum amex-business-gold amex-business-platinum capone-venture capone-venture-x " +
    "chase-sapphire-reserve chase-sapphire-reserve-business chase-ink-business-preferred chase-ink-business-premier chase-southwest-plus chase-southwest-premier " +
    "chase-southwest-priority chase-southwest-premier-business chase-southwest-performance-business chase-united-gateway chase-united-explorer chase-united-quest " +
    "chase-united-club chase-marriott-boundless chase-marriott-bold capone-ventureone capone-venture-x-business capone-quicksilver capone-savor amex-delta-blue " +
    "amex-delta-gold amex-delta-platinum amex-delta-reserve amex-hilton-honors amex-hilton-surpass amex-hilton-aspire amex-marriott-bevy amex-marriott-brilliant " +
    "atmos-business barclays-hawaiian barclays-hawaiian-business bilt-blue bilt-obsidian bilt-palladium boa-premium-rewards boa-travel-rewards").split(" ");
  function noFx(c) { return c.foreignFee != null ? +c.foreignFee === 0 : NOFX.indexOf(c.id) > -1 || /no foreign transaction fee/i.test(c.otherPerks || ""); }
  /* Rotating 5% categories (Freedom Flex): this quarter and, in its last month, next quarter. From the catalog's quarterly list. */
  function rotating(c, t) {
    var Q = (catalog().quarterly || []).filter(function (q) { return q.card === c.id; }), out = [];
    var qn = function (y, m) { return y + "-Q" + (Math.floor((m - 1) / 3) + 1); };
    var cur = qn(t.y, t.m), em = Math.floor((t.m - 1) / 3) * 3 + 3, end = { y: t.y, m: em, d: daysIn(t.y, em) };
    var nx = addDays(end, 1), next = qn(nx.y, nx.m), left = dayNum(end.y, end.m, end.d) - dayNum(t.y, t.m, t.d);
    var clean = function (x) { return String(x || "").replace(/\s*\([^)]*\)/g, ""); };
    Q.forEach(function (q) {
      if (q.quarter === cur) out.push({ rate: q.rate, cats: clean(q.categories), until: MON[end.m - 1] + " " + end.d, soon: left <= 31, now: true });
      if (q.quarter === next && left <= 31) out.push({ rate: q.rate, cats: clean(q.categories), from: MON[nx.m - 1] + " " + nx.d, now: false });
    });
    return out;
  }
  /* Travel protection (Dec 18, Scottie): when booking flights, hotels, rental cars or other travel, a card with strong
     trip protections comes first, even over bigger multipliers on cards without them. Sapphire leads; Atmos Summit
     (Visa Infinite: trip delay, lost and delayed bags, primary rental car) is close, but trip cancellation is only $2,500.
     3 = best, 2 = strong. Rental cars also need primary rental car coverage. */
  var PROTECT = { "chase-sapphire-preferred": 3, "chase-sapphire-reserve": 3, "chase-sapphire-reserve-business": 3, "capone-venture-x": 2,
    "atmos-summit": 2, "amex-platinum": 2, "chase-ink-business-preferred": 2, "boa-premium-rewards": 2 };
  var PRIMARY_CAR = { "chase-sapphire-preferred": 1, "chase-sapphire-reserve": 1, "chase-sapphire-reserve-business": 1, "capone-venture-x": 1, "atmos-summit": 1, "chase-ink-business-preferred": 1 };
  var TRAVEL = { flights: 1, hotels: 1, "car-rental": 1, travel: 1 };
  function protect(c, g) { var p = PROTECT[c.id] || 0; if (g === "car-rental" && !PRIMARY_CAR[c.id]) p = Math.min(p, 1); return p; }
  function bestUse(entries, t) {
    var E = catalog().earning || [], byCard = {};
    var urPair = entries.some(function (e) { return /^chase-(sapphire|ink-business-preferred)/.test(e.cardId); });
    var val = function (r) { var c = CPP[r.currency]; if (c == null) return 0; if (r.currency === "Ultimate Rewards points (cash back)" && urPair) c = 1.5; return r.rate * c; };
    var portal = /through (Chase|Capital One|Amex|Citi)|AmexTravel|travel portal/i;
    E.forEach(function (r) { if (!r.via && !portal.test(r.category) && r.rate && CPP[r.currency] != null) (byCard[r.card] = byCard[r.card] || []).push(r); });
    var seen = {}, cards = entries.map(function (e) { return { e: e, c: cardFor(e), wins: [] }; }).filter(function (x) {
      if (!x.c || !x.c.id) return false; var k = x.c.id + "|" + (x.e.holder || ""); if (seen[k]) return false; seen[k] = 1; return true; });
    var tag = function (r) { return (Math.round(r.rate * 10) / 10) + (r.currency === "% cash back" ? "%" : "X"); };
    var top = function (rs) { var b = null; rs.forEach(function (r) { if (!b || val(r) > val(b)) b = r; }); return b; };
    var rows = [];
    GROUPS.forEach(function (g) {
      var ranked = cards.map(function (x) {
        var mine = byCard[x.c.id] || [];
        var own = top(mine.filter(function (r) { return r.groups.indexOf(g[0]) > -1; })), base = top(mine.filter(function (r) { return r.groups.indexOf("everyday") > -1; }));
        if (!own && TRAVEL[g[0]]) own = top(mine.filter(function (r) { return r.groups.indexOf("travel") > -1; }));
        var r = own && (!base || val(own) > val(base)) ? own : base;
        var pr = TRAVEL[g[0]] ? protect(x.c, g[0]) : 0;
        return { x: x, r: r, v: r ? val(r) : 1, real: !!(own && r === own) || pr >= 2, pr: pr };
      }).filter(function (o) { return o.r; }).sort(function (a, b) { return (b.pr >= 2 ? b.pr : 0) - (a.pr >= 2 ? a.pr : 0) || b.v - a.v; });
      /* Only list a purchase type when the winner has a real bonus there, not just its everyday rate */
      if (!ranked.length || (g[0] !== "everyday" && (!ranked[0].real || ranked[0].r.rate <= 1))) return;
      var use = [ranked[0]];
      if (ranked[0].pr >= 2) {
        /* the runner-up with real protection too (Atmos Summit behind Sapphire) */
        if (ranked[1] && ranked[1].pr >= 2) use.push(ranked[1]);
      } else if (ranked[1] && ranked[1].r.rate > 1 && (ranked[1].real || g[0] === "everyday") && ranked[1].v >= ranked[0].v * 0.8) use.push(ranked[1]);
      /* Dec 19 (Scottie): a category may show on more than one card when it's a coin flip (within about 20% in value) */
      use.forEach(function (o, k) { if (k === 0 || o.r.rate > 1) o.x.wins.push(g[1] + " " + tag(o.r)); });
      rows.push({ label: g[1], travel: !!TRAVEL[g[0]], use: use.map(function (o) { return { x: o.x, tag: tag(o.r), pr: o.pr }; }) });
    });
    var rot = [], fx = [];
    cards.forEach(function (x) {
      x.rot = rotating(x.c, t); x.fx = noFx(x.c); x.pr = PROTECT[x.c.id] || 0;
      x.rot.forEach(function (q) { rot.push({ x: x, q: q }); });
      if (x.fx) fx.push(x);
    });
    return { cards: cards, rows: rows, rot: rot, fx: fx };
  }
  function pill(txt, kind) {
    var st = kind === "fx" ? "color: #0f5c6e; background: #e6f4f7; border: 1px solid #a9d6e0" :
      kind === "pr" ? "color: #ffffff; background: #1b2430; border: 1px solid #1b2430" :
      kind === "rot" ? "color: #1b2430; background: #ffffff; border: 1px dashed #d97040" :
      kind === "end" ? "color: #ffffff; background: #c2410c; border: 1px solid #c2410c" : "color: #1b2430; background: #fdf1e6; border: 1px solid #f2c3a3";
    return '<span style="font-size: 12.5px; font-weight: 700; ' + st + '; border-radius: ' + (kind === "rot" ? "10px" : "99px") + '; padding: 3px 8px; ' + (kind === "rot" ? "line-height: 1.35" : "white-space: nowrap") + '">' + txt + "</span>";
  }
  function rotPill(q) {
    return q.now ? pill(q.rate + "X rotating: " + esc(q.cats), "rot") + (q.soon ? pill("Ends " + q.until, "end") : pill("Until " + q.until, "rot")) :
      pill("From " + q.from + ": " + q.rate + "X " + esc(q.cats), "rot");
  }
  function useHead(sample, tier) {
    return '<span style="font-size: 13px; color: #4a5563; padding: 0 6px">' + (sample ? "Sample wallet. Add your cards under My Stuff and this shows your own." : tier === "pro" ? "Based on your cards." : "Based on the cards in My Stuff.") + "</span>";
  }
  var DEFN = '<div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #4a5563; padding: 0 6px; line-height: 1.45">' +
    '<span><b style="color: #1b2430">What &ldquo;3X&rdquo; means:</b> &ldquo;Gas 3X&rdquo; means every $1 you spend at a gas station earns 3 points.</span>' +
    '<span><b style="color: #1b2430">How we pick:</b> it&#39;s based on what the points are actually worth, not just the multiplier. So a 7X hotel point multiplier won&#39;t beat a 4X bank point. Bonus rates that need the bank&#39;s travel site, and short-term promos, aren&#39;t counted.</span>' +
    '<span>Rotating categories need you to activate them each quarter.</span>' +
    '<span><b style="color: #1b2430">Booking travel:</b> the card with the best travel coverage comes first (trip delay, cancellation, lost bags, primary rental car coverage), even when another card earns more. Sapphire leads. Atmos Summit is close, but its trip cancellation coverage is only $2,500.</span></div>';
  function buildUse(tier, t) {
    var list = S.wallet ? active(S.wallet) : [], sample = !list.length;
    if (sample) list = [{ id: "u1", cardId: "chase-sapphire-preferred" }, { id: "u2", cardId: "capone-venture-x" }, { id: "u3", cardId: "amex-gold" }, { id: "u4", cardId: "atmos-summit" }, { id: "u5", cardId: "chase-freedom-flex" }];
    var B = bestUse(list, t);
    var cards = B.cards.slice().sort(function (a, b) { return (b.wins.length + b.rot.length + b.pr) - (a.wins.length + a.rot.length + a.pr); });
    var row = function (l, r, last, cols) { return '<div style="display: grid; grid-template-columns: ' + cols + '; gap: 12px; align-items: start; padding: 12px 0; ' + (last ? "" : H.sep) + '"><span style="min-width: 0">' + l + '</span><span style="display: flex; flex-wrap: wrap; gap: 5px; min-width: 0">' + r + "</span></div>"; };
    var colHead = function (l, r, cols) { return '<div style="display: grid; grid-template-columns: ' + cols + '; gap: 12px; padding: 10px 0 6px; border-bottom: 0.5px solid rgba(60,60,67,0.18); font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #6e6e73"><span>' + l + "</span><span>" + r + "</span></div>"; };
    /* Chart 1: Card Strengths (card first). Card picture on top, name under it. */
    var C1 = "minmax(0, 0.7fr) minmax(0, 1.3fr)";
    var big = function (c) { return c.art ? '<img src="' + esc(c.art) + '" alt="" loading="lazy" style="display: block; width: 64px; height: 41px; object-fit: cover; border-radius: 6px; box-shadow: 0 1px 4px rgba(0,0,0,0.25); background: #f6f4f1">' :
      '<span aria-hidden="true" style="display: block; position: relative; width: 64px; height: 41px; border-radius: 6px; background: linear-gradient(135deg, #2c3a4b, #1b2430); box-shadow: 0 1px 4px rgba(0,0,0,0.25)"><span style="position: absolute; left: 9px; top: 14px; width: 12px; height: 9px; border-radius: 2px; background: rgba(255,230,160,0.9)"></span></span>'; };
    var h = '<section aria-label="Card strengths" style="' + H.tile + '">' + H.head("Card Strengths", "") + useHead(sample, tier);
    h += '<div style="' + H.grp + '">' + colHead("Card", "Best used for", C1) + cards.map(function (x, i) {
      var r = (x.pr >= 2 ? pill("Travel coverage", "fx") : "") + x.wins.map(function (w) { return pill(esc(w)); }).join("") + x.rot.map(rotPill).join("") + (x.fx ? pill("0% foreign fee", "fx") : "");
      return row('<span style="display: flex; flex-direction: column; gap: 6px">' + big(x.c) + '<span style="font-size: 14.5px; font-weight: 600; line-height: 1.25">' + nick(x.e) + "</span></span>",
        r || '<span style="font-size: 13px; color: #8e8e93">Backup card. Others earn more.</span>', i === cards.length - 1, C1);
    }).join("") + "</div>" + DEFN + "</section>";
    /* Chart 2: Spend Categories (purchase first) */
    var C2 = "minmax(0, 0.8fr) minmax(0, 1.2fr)";
    var lab = function (tx, sub) { return '<span style="display: block; font-size: 15px; font-weight: 600; color: #1b2430; line-height: 1.25">' + tx + "</span>" + (sub ? '<span style="display: block; font-size: 12.5px; color: #4a5563; margin-top: 2px">' + sub + "</span>" : ""); };
    var line = function (x, pills) { return '<span style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; width: 100%"><span style="font-size: 14.5px; font-weight: 600; line-height: 1.25">' + nick(x.e) + '</span><span style="display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; margin-left: auto">' + pills + "</span></span>"; };
    /* Dec 19 (Scottie): rental cars say "Primary insurance" (the card's coverage pays first) instead of "Travel coverage" */
    var use = function (u, car) { return u.map(function (o) { return line(o.x, pill(esc(o.tag)) + (o.pr >= 2 ? pill(car ? "Primary insurance" : "Travel coverage") : "")); }).join(""); };
    var lines = [];
    B.rows.forEach(function (r) { if (r.label !== "Everything else") lines.push([lab(r.label), use(r.use, r.label === "Rental cars")]); });
    lines.push([lab("Foreign transaction fee"), B.fx.length ? B.fx.map(function (x) { return line(x, pill("0%", "fx")); }).join("") :
      '<span style="font-size: 13px; color: #b4501f; font-weight: 600">None of your cards. Each one adds about 3% to purchases abroad.</span>']);
    B.rot.forEach(function (o) { lines.push([lab(o.q.now ? "Rotating 5X this quarter" : "Rotating 5X next quarter", esc(o.q.cats)),
      line(o.x, pill(o.q.rate + "X")) + (o.q.now ? (o.q.soon ? pill("Ends " + o.q.until, "end") : pill("Until " + o.q.until, "rot")) : pill("From " + o.q.from, "rot"))]); });
    var ev = B.rows.filter(function (r) { return r.label === "Everything else"; })[0];
    if (ev) lines.push([lab("Everything else"), use(ev.use)]);
    var h2 = '<section aria-label="Spend categories" style="' + H.tile + '">' + H.head("Spend Categories", "") + useHead(sample, tier);
    h2 += '<div style="' + H.grp + '">' + colHead("", "Best card to use", C2) + lines.map(function (l, i) { return row(l[0], l[1], i === lines.length - 1, C2); }).join("") + "</div>";
    h2 += '<span style="font-size: 12.5px; color: #6e6e73; padding: 0 6px; line-height: 1.45">For travel, the first card listed has the better travel coverage (trip delay, cancellation, lost bags, rental car coverage). Rotating categories need you to activate them each quarter.</span></section>';
    return h + h2;
  }
  function pageBuild() {
    var t = today(), tier = root.getAttribute("data-tier") || "guest";
    var h = '<div style="display: flex; flex-direction: column; gap: 16px">';
    if (S.sample) h += '<span style="font-size: 13px; color: #6e6e73; padding: 0 6px">Sample for the preview. Members see their own cards' + (tier === "pro" ? " and Scottie&#39;s pick for them" : "") + ".</span>";
    h += '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; align-items: start">' +
      buildNext(t, tier) + (tier !== "guest" ? "" : buildWhy()) + buildUse(tier, t) + "</div>";
    return h + "</div>";
  }

  /* ---------- Home: Redeem My Points, all of it on one page (Dec 18, second pass) ----------
     v2 Home renders <div id="hrtW2" data-page="redeem" data-tier data-cal data-wf> when Redeem My Points is open.
     Column 1, Quick Start Guide: Simple, Intermediate, Advanced (the two Pro tools), and what points are worth.
     Column 2, Atmos Deals & Open Seats (a calendar month shown right there, Atmos deals drop-down, "Choose to Earn"),
               and below it Find My Award Flights (Wayfinder).
     Column 3, Deals & Transfer Bonuses: Japan / U.S. Mainland / Global drop down to deal tiles; Live Transfer
               Bonuses (Chase, Capital One, Amex first) drop down to step-by-step transfer instructions.
     No "text Scottie" links here (Dec 18, Scottie: keep redeeming self-serve). */
  var TB_URL = "https://raw.githubusercontent.com/Scottiekobayashi-HRT/hrt-bonuses/main/bonuses.json", TB_BACKUP = "https://cdn.jsdelivr.net/gh/Scottiekobayashi-HRT/hrt-bonuses@main/bonuses.json";
  function loadTB() {
    if (S.tb || S.tbLoading) return;
    S.tbLoading = true;
    var get = function (u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
    get(TB_URL + "?t=" + Date.now()).catch(function () { return get(TB_BACKUP); })
      .then(function (d) { S.tb = (d && d.bonuses) || []; }, function () { S.tb = "err"; })
      .then(function () { S.tbLoading = false; if (page === "deals") paint(); });
  }
  var MAJOR = { chase: 1, "capital-one": 2, amex: 3 };
  var BANKP = { chase: "chase", amex: "amex", "capital-one": "capone", bilt: "bilt", citi: "citi" };
  var PROGRAM_SFX = /\s+(Asia Miles|Flying Club|Privilege Club|Maharaja Club|Mileage Bank|Mileage Club|MileagePlus|Miles&Smiles|ConnectMiles|SkyMiles|Aeroplan|AAdvantage|Avios|TrueBlue|Rewards|Loyalty Program|Loyalty|Program|Miles|Club|Plus)$/i;
  function partnerName(p) {
    p = String(p || "").trim();
    if (/^Air France-KLM/i.test(p)) return "Air France-KLM Flying Blue";
    if (/^Hilton/i.test(p)) return "Hilton";
    if (/^Marriott/i.test(p)) return "Marriott Bonvoy";
    var q = p, prev;
    do { prev = q; q = q.replace(PROGRAM_SFX, "").trim(); } while (q !== prev && q);
    return q || p;
  }
  function heldBanks() {
    var out = {};
    if (S.wallet) active(S.wallet).forEach(function (e) {
      var id = e.cardId || "";
      if (/^chase-(sapphire|freedom|ink)/.test(id)) out.chase = 1;
      if (/^amex-(gold|platinum|business-gold|business-platinum)$/.test(id)) out.amex = 1;
      if (/^capone-/.test(id)) out.capone = 1;
      if (/^bilt-/.test(id)) out.bilt = 1;
    });
    return out;
  }
  /* A drop-down row: label, small line under it, down arrow that flips. */
  function ddRow(key, label, sub, right, body, last, under) {
    var open = !!(S.dd && S.dd[key]);
    return '<div style="' + (last ? "" : H.sep) + '"><button type="button" data-act="dd" data-k="' + esc(key) + '" aria-expanded="' + open + '" style="' + H.row + '"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 600; color: #1b2430; line-height: 1.3">' + label + "</span>" +
      (sub ? '<span style="display: block; font-size: 13px; color: #6e6e73">' + sub + "</span>" : "") + "</span>" + (right || "") +
      '<span aria-hidden="true" style="flex: none; display: flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: #fdf1e6; transition: transform 0.2s; transform: rotate(' + (open ? 180 : 0) + 'deg)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#c2410c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg></span></button>' +
      (under || "") + (open ? '<div style="padding: 0 0 12px">' + body + "</div>" : "") + "</div>";
  }
  function linkRow(label, sub, h, last) {
    return '<button type="button" data-act="nav" data-h="' + h + '" style="' + H.row + (last ? "" : "; " + H.sep) + '"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 600; color: #1b2430">' + label + "</span>" +
      (sub ? '<span style="display: block; font-size: 13px; color: #6e6e73">' + sub + "</span>" : "") + "</span>" + H.chev(false) + "</button>";
  }
  /* Sample deals, the same ones on the Deals page, until the live deal feed is built. */
  var DEALS = {
    atmos: [["anchorage.jpg", "Anchorage", "HNL to ANC", "15,000 pts", "One way, economy, nonstop", "15 dates open"],
      ["osaka.jpg", "Osaka", "HNL to KIX", "30,000 pts", "One way, economy, nonstop", "15 dates open"],
      ["seattle.jpg", "West Coast in business", "HNL to the U.S. Mainland", "Business class", "One way, nonstop", "See which days have open business seats"]],
    japan: [["fuji.jpg", "Tokyo-Haneda", "HNL to HND", "30,000 pts", "One way, economy, nonstop", "22 dates open"],
      ["osaka.jpg", "Osaka", "HNL to KIX", "30,000 pts", "One way, economy, nonstop", "22 dates open"],
      ["fuji-blur.jpg", "Tokyo-Haneda in business", "HNL to HND", "60,000 pts", "One way, business, nonstop", "9 dates open"]],
    mainland: [["vegas.jpg", "Las Vegas", "HNL to LAS", "17,500 pts", "One way, economy, nonstop", "23 dates open"],
      ["seattle.jpg", "Seattle", "HNL to SEA", "15,000 pts", "One way, economy, 1-stop", "7 dates open"],
      ["nyc.jpg", "New York-JFK", "HNL to JFK", "25,000 pts", "One way, economy, 1-stop", "26 dates open"]],
    global: [["manila-blur.jpg", "Manila in business", "HNL to MNL", "70,000 pts", "One way, business, nonstop", "4 dates open"]]
  };
  function dealTiles(k) {
    return '<div style="display: flex; flex-direction: column; gap: 8px">' + DEALS[k].map(function (d) {
      return '<div style="display: flex; gap: 12px; align-items: center; background: #f6f8fb; border: 1px solid #e3e9f0; border-radius: 14px; padding: 8px"><img src="/v2/img/' + d[0] + '" alt="" loading="lazy" style="flex: none; width: 68px; height: 68px; object-fit: cover; border-radius: 10px; background: #dfe6ee">' +
        '<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px"><b style="font-size: 14.5px; color: #1b2430">' + d[1] + '</b><span style="font-size: 12.5px; color: #6e6e73">' + d[2] + " &middot; " + d[4] + "</span>" +
        '<span style="display: flex; align-items: center; gap: 8px; margin-top: 3px">' + pill(d[3]) + '<span style="font-size: 12.5px; color: #4a5563">' + d[5] + "</span></span>" +
        '<button type="button" data-act="go" data-pg="calendar" style="font: inherit; background: transparent; border: 0; padding: 0; margin-top: 3px; text-align: left; color: #c2410c; font-size: 13.5px; font-weight: 700; cursor: pointer">See open dates &rsaquo;</button></span></div>';
    }).join("") + '<span style="font-size: 12px; color: #8e8e93">Sample deals for now. Live deals are coming.</span></div>';
  }
  /* The next few weeks of Scottie's Atmos Points Calendar, Honolulu to Tokyo-Haneda in economy, from the calendar's
     free public feed (marketing_deals.json, rebuilt every morning, the same feed the "Try the calendar" page uses).
     Price colors follow the real calendar's tiers for this route: green up to 30,000, yellow up to 35,000, red above.
     Days the feed doesn't list as a deal show gray (a bad deal). Tap a day to search it on alaskaair.com.
     If the feed can't load, a labeled sample shows instead. */
  var CAL_FEED = "https://hrt-calendar-pro.pages.dev/marketing_deals.json";
  function loadCal() {
    if (S.cal || S.calLoading) return;
    S.calLoading = true;
    fetch(CAL_FEED, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { return (function (d) { var P = { HND: "fuji", NRT: "fuji", KIX: "osaka", LAS: "vegas", SEA: "seattle", ANC: "anchorage", JFK: "nyc", EWR: "nyc", MNL: "manila" }; Object.keys(d || {}).forEach(function (k) { if (Array.isArray(d[k])) d[k].forEach(function (r) { if (r && r.image) r.image = "https://tools.hawaiirewardtravel.com/v2/img/" + (P[r.dest] || "sunset") + ".jpg"; }); }); return d; })(JSON.parse(t)); })
      .then(function (d) {
        var r = ((d && d.economy) || []).filter(function (x) { return x.origin === "HNL" && x.dest === "HND"; })[0], days = {};
        ((r && r.dates) || []).forEach(function (x) { if (x && x.date && x.miles > 0) days[x.date] = x.miles; });
        S.cal = { live: true, days: days, win: (d && d.window_days) || 30 }; S.feed = d;
      }, function () { S.cal = { live: false, days: null, win: 30 }; })
      .then(function () { S.calLoading = false; if (page === "redeem" || page === "deals") paint(); });
  }
  function awardUrl(dt) {
    return "https://www.alaskaair.com/search/results?A=1&O=HNL&D=HND&OD=" + dt + "&OT=Anytime&RT=false&UPG=none&ShoppingMethod=onlineaward";
  }
  function calSample(t) {
    if (!S.cal) loadCal();
    var live = S.cal && S.cal.live, win = (S.cal && S.cal.win) || 30;
    var first = addDays(t, -new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay()), last = addDays(first, 34);
    var P = [28000, 25000, 33000, 0, 42000, 30000, 33000, 26000, 0, 0, 38000, 35000, 28000, 45000, 0, 30000, 25000, 33000, 0, 35000, 42000, 28000, 0, 30000, 33000, 45000, 25000, 0, 35000, 28000];
    var tier = function (m) { return !m ? "bad" : m <= 30000 ? "great" : m <= 35000 ? "decent" : "high"; };
    var COL = { great: ["#e3f4e8", "#9fd3ae", "#1f7a3a"], decent: ["#fff6d6", "#f0d77a", "#8a6a00"], high: ["#fde4e1", "#f0a59b", "#b42318"], bad: ["#eef0f3", "#dde1e6", "#8e8e93"] };
    var cells = "";
    for (var i = 0; i < 35; i++) {
      var d = addDays(first, i), ds = iso(d), off = dayNum(d.y, d.m, d.d) - dayNum(t.y, t.m, t.d);
      if (off < 0 || off >= win) { cells += '<span style="display: flex; flex-direction: column; align-items: center; padding: 3px 0; color: #c4c9cf"><b style="font-size: 11.5px; font-weight: 500">' + d.d + '</b><span style="font-size: 10.5px">&nbsp;</span></span>'; continue; }
      var m = live ? (S.cal.days[ds] || 0) : P[off % P.length], tr = tier(m), c = COL[tr];
      cells += '<a href="' + awardUrl(ds) + '" target="_blank" rel="noopener" title="' + MON[d.m - 1] + " " + d.d + (m ? ": " + fmtNum(m) + " points" : ": a bad deal") + '" style="display: flex; flex-direction: column; align-items: center; padding: 3px 0; border-radius: 7px; text-decoration: none; background: ' + c[0] + "; border: 1px solid " + c[1] + '"><b style="font-size: 11.5px; color: #1b2430">' + d.d + '</b><span style="font-size: 10.5px; font-weight: 700; color: ' + c[2] + '">' + (m ? Math.round(m / 1000) + "k" : "&ndash;") + "</span></a>";
    }
    var mn = MONTHS[first.m - 1] + (last.m !== first.m ? " to " + MONTHS[last.m - 1] : "");
    var key = function (k, label) { return '<span><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: ' + COL[k][0] + "; border: 1px solid " + COL[k][1] + '; vertical-align: -1px"></span> ' + label + "</span>"; };
    return '<div style="background: #ffffff; border: 1px solid #e3e9f0; border-radius: 14px; padding: 10px"><div style="margin-bottom: 6px"><b style="display: block; font-size: 14.5px; color: #1b2430">Honolulu to Tokyo (HND)</b>' +
      '<span style="font-size: 12.5px; color: #4a5563">' + mn + (live ? ' &middot; <b style="color: #1f7a3a">Live</b>' : " &middot; Sample") + "</span></div>" +
      '<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; text-align: center">' +
      ["S", "M", "T", "W", "T", "F", "S"].map(function (x) { return '<span style="font-size: 11px; font-weight: 700; color: #8e8e93">' + x + "</span>"; }).join("") + cells + "</div>" +
      '<div style="display: flex; gap: 6px 12px; flex-wrap: wrap; margin-top: 8px; font-size: 12px; color: #4a5563">' + key("great", "Great") + key("decent", "Decent") + key("high", "High") + key("bad", "Bad deal") + "</div>" +
      '<span style="display: block; margin-top: 4px; font-size: 12px; color: #6e6e73">Economy, one way</span></div>';
  }
  function redeemStart(tier) {
    var lvl = function (n, name, title, body, last) {
      return '<div style="display: flex; gap: 12px; padding: 12px 0; ' + (last ? "" : H.sep) + '"><span aria-hidden="true" style="flex: none; width: 30px; height: 30px; border-radius: 50%; background: ' + (n === 3 ? "#1b2430" : "#fdf1e6") + "; color: " + (n === 3 ? "#f5c75a" : "#c2410c") + '; display: flex; align-items: center; justify-content: center; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 14px">' + n + "</span>" +
        '<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #c2410c">' + name + '</span><b style="font-size: 15.5px; color: #1b2430; line-height: 1.3">' + title + '</b><span style="font-size: 14px; color: #3a4452; line-height: 1.45">' + body + "</span></span></div>";
    };
    var sub = function (t) { return '<b style="display: block; margin-top: 12px; font-size: 12px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #1b2430">' + t + "</b>"; };
    var q = function (t) { return '<li style="margin-top: 4px">' + t + "</li>"; };
    var h = '<section aria-label="Quick start guide" style="' + H.tileNext + '">' + H.head("Quick Start Guide", "") +
      '<span style="font-size: 13.5px; color: #4a5563; padding: 0 6px">Turn points into trips, from easy to expert.</span><div style="' + H.grp + '">' +
      lvl(1, "Simple", "Book on your bank&#39;s travel portal", "Log in to your Chase, Capital One, Amex or Alaska account and book your flight just like you would on any airline website. Simple. No transfers, no thinking. But it&#39;s not the most efficient way to use your hard-earned points.") +
      lvl(2, "Intermediate", "Transfer bank points to an airline partner", "Chase, Amex, Capital One and other bank points transfer to airlines like United, Delta, Southwest, JAL, ANA, Virgin Atlantic and lots more. Find your award seat first: transferred points can&#39;t come back." +
        '<button type="button" data-act="go" data-pg="transfers" style="display: block; font: inherit; background: transparent; border: 0; padding: 0; margin-top: 6px; text-align: left; color: #c2410c; font-size: 14px; font-weight: 700; cursor: pointer">See your airline partners &rsaquo;</button>') +
      lvl(3, "Advanced", "Fly one airline using another airline&#39;s points",
        sub("Did you know&hellip;") +
        '<ul style="margin: 2px 0 0; padding-left: 18px; color: #1b2430">' +
        q("You can book Delta flights on the Virgin Atlantic website?") +
        q("You can fly ANA to Tokyo by booking it on United&#39;s website, and fund your United account with Chase points?") +
        q("Your Atmos points can also book JAL and American Airlines?") +
        q("You can fly Qantas by booking it on the British Airways website, funded with Chase, Amex or Capital One points?") +
        q("You can transfer points to British Airways and book Hawaii to the West Coast on Alaska or American from the British Airways website?") +
        q("You can transfer your points to Air Canada, where you can book many United and ANA flights, including to Japan?") +
        q("You can transfer points to Air France and fly to Europe on Air France, KLM or Delta?") + "</ul>" +
        sub("Where the best deals hide") +
        '<span style="display: block; margin-top: 2px">Save hundreds of dollars, or thousands of points and miles, on every ticket. But how? You transfer your bank points to an airline partner, then book a flight on a different airline from that partner&#39;s website. Like transferring Chase points to Virgin Atlantic to book a Delta flight.</span>' +
        sub("The catch") +
        '<span style="display: block; margin-top: 2px">It works, but it&#39;s a lot of work, and it helps if you have experience. Discover which airlines fly your route, which programs can book them, how many points each one charges, and catch the open seats when they appear. Open seats are everything.</span>' +
        sub("The shortcut") +
        '<span style="display: block; margin-top: 2px">You can do it all yourself, but it&#39;s very time consuming. And if you&#39;re not experienced at it, it&#39;s hard to feel confident you&#39;re really getting a good deal. Two of my tools make it a whole lot easier and save you time and points. (Time is money. Points are also money.)</span>' +
        sub("The tools") +
        '<span style="display: block; margin-top: 2px; font-weight: 700; color: #1b2430">Scottie&#39;s Atmos Points Calendar and Scottie&#39;s Wayfinder tool. See them in the next two columns.</span>', true) +
      "</div>" +
      '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px"><b style="font-size: 14.5px; color: #1b2430">What are my points worth?</b>' +
      '<span style="font-size: 14px; color: #3a4452; line-height: 1.45">Some people aim to get 1 cent out of each point. Others aim for 1.5 cents. And some aren&#39;t satisfied unless they get at least 2 cents a point.</span>' +
      '<span style="font-size: 12.5px; color: #6e6e73">So 100,000 points can be worth $1,000, $1,500, or $2,000 and up, depending on how you use them.</span></div>';
    return h + "</section>";
  }
  function redeemCal(t, hasCal) {
    var h = '<section aria-label="Scottie&#39;s Atmos Points Calendar" style="' + H.tile + '">' + H.head("Scottie&#39;s Atmos Points Calendar", hasCal ? "You have this" : "Full calendar with Pro") +
      '<span style="font-size: 14px; color: #3a4452; padding: 0 6px; line-height: 1.45">Flying Hawaiian or Alaska with Atmos points? See every open award seat from Honolulu by date, and the days that cost the fewest points. No more checking Alaska&#39;s site day by day. The calendar checks every day, so when award seats open up, it catches them.</span>' +
      calSample(t) +
      '<div style="' + H.grp + '; padding: 12px 14px"><b style="font-size: 14.5px; color: #1b2430">How it works</b><ol style="margin: 6px 0 0; padding-left: 20px; font-size: 14px; color: #3a4452; line-height: 1.5"><li>Pick your route, like Honolulu to Tokyo.</li><li>Green is a great price, yellow is decent, red is high, and gray is a bad deal.</li><li>Click a date. It takes you to the Alaska website, where you book with your Atmos points.</li></ol></div>' +
      '<span style="font-size: 12.5px; color: #6e6e73; padding: 0 6px; line-height: 1.45">' + (S.cal && S.cal.live ? "Pro Members see every route, updated daily. <b style=\"color: #1b2430\">Hint: this calendar is live. Try it: click a date and see what happens.</b>" : "Sample weeks. Pro Members see every route, updated daily.") + "</span>" +
      '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px"><b style="font-size: 14.5px; color: #1b2430">What does it cost?</b><span style="font-size: 14px; color: #3a4452">Ohana Members see the next 30 days in economy. The full calendar, 330 days with business class, comes with Pro: <b style="color: #1b2430">$15 per month, $60 for 6 months, or $99 for 12 months.</b> Cancel anytime. Pro is also included with every Wayfinder plan.</span></div>' +
      (hasCal ? '<button type="button" data-act="go" data-pg="calendar" style="' + ST.gold + '; align-self: stretch; text-align: center">Open my full calendar</button>' :
        '<button type="button" data-act="go" data-pg="pro" style="' + ST.gold + '; align-self: stretch; text-align: center">Get the full calendar with Pro</button>');
    return h + "</section>";
  }
  function redeemWf(tier, hasWf) {
    var li = function (t) { return '<li style="margin-top: 3px">' + t + "</li>"; };
    var h = '<section aria-label="Wayfinder" style="' + H.tile + '">' + H.head("Wayfinder: Finds Your Award Flights", hasWf ? "You have this" : "Add-on") +
      '<span style="font-size: 14px; color: #3a4452; padding: 0 6px; line-height: 1.45">Give Scottie your departure city, arrival city and travel date. Wayfinder does the rest. It often saves 10 to 20 hours of research, and thousands of points and miles.</span>' +
      '<div style="' + H.grp + '; padding: 12px 14px"><b style="font-size: 14.5px; color: #1b2430">What you get</b><ul style="margin: 6px 0 0; padding-left: 20px; font-size: 14px; color: #3a4452; line-height: 1.5">' +
      li("Your exact flights, with open award seats") + li("Your best options, ranked") + li("Which of your points to use, and where to transfer them") + li("Step-by-step booking instructions") + "</ul></div>" +
      '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: #3a4452; line-height: 1.45"><b style="font-size: 14.5px; color: #1b2430">What it&#39;s worth</b>' +
      "<span>Paying 20,000 points too many on one ticket is like leaving $200 to $400 on the table. Points you don&#39;t overspend go toward your next trip.</span>" +
      "<span>Consider how many trips you take each year, and decide what that&#39;s worth to you in time saved and money saved.</span>" +
      "<span>Similar services out there typically charge $200 per person, per itinerary.</span></div>" +
      '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: #3a4452; line-height: 1.45"><b style="font-size: 14.5px; color: #1b2430">What does it cost?</b>' +
      '<span><b style="color: #1b2430">One-time use: $100.</b> You get 2 routes: 1 outbound, 1 return. A route is one departure city and one arrival city. You can search up to 5 dates for each route (like your date, plus 2 days before and 2 days after). If the research would take you 10 hours, $100 is like valuing your time at $10 an hour.</span>' +
      '<span><b style="color: #1b2430">Plans, up to 6 routes per month:</b> $150 per month, $600 for 6 months, or $1,000 for 12 months. Up to 6 unused routes carry over to the next month. The full Atmos Points Calendar is included.</span>' +
      '<span style="font-size: 12.5px; color: #6e6e73">Award seats change all the time. Wayfinder shows what was open when it searched, and you book it yourself. Make sure you have the points for your trip.</span></div>' +
      '<button type="button" data-act="go" data-pg="wayfinder" style="' + ST.gold + '; align-self: stretch; text-align: center">' + (hasWf ? "Find my flights" : "Get the Wayfinder tool") + "</button>";
    return h + "</section>";
  }
  function transferSteps(b) {
    var p = partnerName(b.partner), k = b.bank, st;
    if (k === "chase") st = ["Log in to chase.com or the Chase app.", "Open Chase Ultimate Rewards (tap your points balance).", "Choose Travel, then Transfer points to partners.", "Pick " + esc(p) + ".", "Link your " + esc(p) + " account with its member number. No account yet? Open a free one on the " + esc(p) + " website first. The names must match.", "Enter the points to transfer (in 1,000-point steps) and confirm."];
    else if (k === "amex") st = ["Log in to americanexpress.com or the Amex app.", "Open Membership Rewards.", "Choose Transfer points.", "Pick " + esc(p) + ".", "Link your " + esc(p) + " account with its member number. No account yet? Open a free one on the " + esc(p) + " website first. The names must match.", "Enter the points to transfer and confirm."];
    else if (k === "capital-one") st = ["Log in to capitalone.com or the Capital One app.", "Open your card, then View rewards.", "Choose Transfer miles.", "Pick " + esc(p) + ".", "Link your " + esc(p) + " account with its member number. No account yet? Open a free one on the " + esc(p) + " website first. The names must match.", "Enter the miles to transfer and confirm."];
    else st = ["Log in to your " + esc(b.bankName || b.bank) + " account or app.", "Open your rewards and choose Transfer points.", "Pick " + esc(p) + ".", "Link your " + esc(p) + " account with its member number. No account yet? Open a free one first. The names must match.", "Enter the points to transfer and confirm."];
    var ratio = b.transferRatio && b.bonusRatio ? '<span style="display: block; font-size: 13px; color: #4a5563; margin-bottom: 8px">With the bonus, ' + esc(b.transferRatio) + " becomes " + esc(b.bonusRatio) + " (bank points to " + esc(p) + " points)." + (b.notes ? " " + esc(b.notes) : "") + "</span>" : "";
    return '<div style="background: #f6f8fb; border: 1px solid #e3e9f0; border-radius: 12px; padding: 10px 12px">' + ratio +
      '<ol style="margin: 0; padding-left: 20px; font-size: 14px; color: #1b2430; line-height: 1.5">' + st.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" +
      '<span style="display: block; margin-top: 8px; font-size: 13.5px; font-weight: 700; color: #b4501f; line-height: 1.4">Before you transfer: know exactly which flight you&#39;ll book, and make sure the award seat is open. Transferring points can&#39;t be undone.</span></div>';
  }
  /* Photo deal tiles, styled like the right sidebar's deal tiles, from the calendar's free daily feed
     (economy from Honolulu: each route's lowest deal price and how many deal dates). Sample tiles if the feed can't load. */
  var DPIC = { HND: "fuji", NRT: "fuji", TYO: "fuji", KIX: "osaka", ITM: "osaka", LAS: "vegas", SEA: "seattle", ANC: "anchorage", JFK: "nyc", EWR: "nyc", LGA: "nyc", MNL: "manila" };
  var R_JP = /^(HND|NRT|TYO|KIX|ITM|NGO|FUK|CTS|OKA)$/, R_ISL = /^(OGG|KOA|LIH|ITO|MKK|LNY|JHM|HNM)$/,
    R_GLOB = /^(ICN|GMP|MNL|TPE|HKG|PVG|PEK|SIN|BKK|SYD|MEL|BNE|AKL|PPT|NAN|LHR|CDG|FRA|AMS|FCO|MAD|BCN|DUB|ZRH|MUC|YVR|YYC|YYZ|MEX|SJD|CUN)$/;
  function liveRoutes() {
    if (!S.feed) return null;
    var t0 = iso(today()), out = [];
    (S.feed.economy || []).forEach(function (r) {
      if (!r || r.origin !== "HNL" || !r.dest || R_ISL.test(r.dest)) return;
      var ds = (r.dates || []).filter(function (x) { return x && String(x.date) >= t0 && x.miles > 0; });
      if (ds.length) out.push({ dest: r.dest, city: r.city || r.dest, image: r.image, n: ds.length, miles: Math.min.apply(null, ds.map(function (x) { return x.miles; })) });
    });
    return out.sort(function (a, b) { return b.n - a.n || a.miles - b.miles; });
  }
  function photo(img, kick, title, sub) {
    var url = String(img).replace(/['"()\\]/g, "");
    return '<button type="button" data-act="go" data-pg="calendar" style="font: inherit; text-align: left; cursor: pointer; border: 0; position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; min-height: 190px; border-radius: 16px; overflow: hidden; color: #ffffff; padding: 14px 16px; background: linear-gradient(180deg, rgba(13,27,46,0.05) 0%, rgba(13,27,46,0.5) 42%, rgba(13,27,46,0.96) 100%), url(\'' + url + '\') center / cover no-repeat, #1b2430; box-shadow: 0 10px 24px rgba(13,27,46,0.18)">' +
      '<span style="font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #f5c75a">' + kick + '</span><b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 19px; line-height: 1.2">' + title + "</b>" +
      '<span style="font-size: 13.5px; opacity: 0.9">' + sub + '</span><span style="margin-top: 6px; font-size: 14px; font-weight: 700; color: #f5c75a">See dates &rsaquo;</span></button>';
  }
  function routeTile(r, kick) {
    var img = /^https:\/\//.test(r.image || "") ? r.image : "/v2/img/" + (DPIC[r.dest] || "sunset") + ".jpg";
    return photo(img, kick, esc(r.city) + " from " + fmtNum(r.miles) + " points", r.n + (r.n === 1 ? " deal date" : " deal dates") + ", economy, one way");
  }
  function sampleTiles(k, kick) { return DEALS[k].map(function (d) { return photo("/v2/img/" + d[0], kick, d[1] + (/pts/.test(d[3]) ? " from " + d[3].replace(" pts", " points") : ""), d[5]); }).join(""); }
  function tileStack(html, live) {
    return '<div style="display: flex; flex-direction: column; gap: 10px">' + html + '<span style="font-size: 12px; color: #6e6e73; padding: 0 4px">' +
      (live ? "Live from Scottie&#39;s Atmos Points Calendar, updated every morning." : "Sample deals while the live deals load.") + "</span></div>";
  }
  /* Dec 21 (Scottie): Atmos deals by membership level.
     Free: economy, 30 days out. Pro: everything, 330 days out (Dec 23: the calendar comes with Pro).
     Free and Pro see 2 deals they can open (one Japan, one rotating Mainland pick: Vegas, New York, West Coast first)
     and 2 locked deals that pitch Pro or the calendar. Locked tiles show no prices, only what the member is missing. */
  var R_PREF = [/^LAS$/, /^(JFK|EWR|LGA)$/, /^(LAX|SFO|SEA|SAN|PDX|SJC|OAK|SMF|BUR|LGB|ONT|SNA)$/];
  function dayOfYear() { var t = today(); return dayNum(t.y, t.m, t.d) - dayNum(t.y, 1, 1); }
  function mainPicks(L) {
    var main = L.filter(function (r) { return !R_JP.test(r.dest) && !R_GLOB.test(r.dest); }), out = [];
    R_PREF.forEach(function (re) { var r = main.filter(function (x) { return re.test(x.dest); })[0]; if (r) out.push(r); });
    main.forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); });
    var k = out.length ? dayOfYear() % Math.min(3, out.length) : 0; /* rotate daily among the first three */
    return out.slice(k).concat(out.slice(0, k));
  }
  var CITY_SAMPLE = [{ dest: "LAS", city: "Las Vegas" }, { dest: "JFK", city: "New York" }, { dest: "SEA", city: "Seattle" }];
  /* Dec 21 v2 (Scottie): locked tiles look like the open ones (a real-looking deal with a date), with "See how to book"
     leading to a paywall. Free: business class 31 to 60 days out (Pro unlocks it) and a great fare 6 to 11 months out
     (the calendar unlocks it). Pro: two 6 to 11 month deals (the calendar unlocks them).
     SAMPLE prices and dates until the dashboard is wired to the live calendar's full data. */
  function fmtDate(d) { return MON[d.m - 1] + " " + d.d; }
  function lockTile(dest, city, cabin, pts, off, why) {
    var img = "/v2/img/" + (DPIC[dest] || "sunset") + ".jpg", d = addDays(today(), off);
    var lock = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f5c75a" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="vertical-align: -1px"><rect x="4.5" y="10.5" width="15" height="10" rx="2"></rect><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg>';
    return '<button type="button" data-act="go" data-pg="calendar" data-why="' + why + '" style="font: inherit; text-align: left; cursor: pointer; border: 0; position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; min-height: 190px; border-radius: 16px; overflow: hidden; color: #ffffff; padding: 14px 16px; background: linear-gradient(180deg, rgba(13,27,46,0.05) 0%, rgba(13,27,46,0.5) 42%, rgba(13,27,46,0.96) 100%), url(\'' + img + '\') center / cover no-repeat, #1b2430; box-shadow: 0 10px 24px rgba(13,27,46,0.18)">' +
      '<span style="font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #f5c75a">' + lock + " " + "Pro Members" + " &middot; Sample</span>" +
      '<b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 19px; line-height: 1.2">' + esc(city) + (cabin === "business" ? " in business" : "") + " from " + fmtNum(pts) + " points</b>" +
      '<span style="font-size: 13.5px; opacity: 0.9">' + fmtDate(d) + ", " + (cabin === "business" ? "business" : "economy") + ", one way</span>" +
      '<span style="margin-top: 6px; font-size: 14px; font-weight: 700; color: #f5c75a">See how to book &rsaquo;</span></button>';
  }
  function dealsAtmos() {
    if (!S.cal) loadCal();
    var tier = root.getAttribute("data-tier") || "guest", hasCal = root.getAttribute("data-cal") === "1" || tier === "procal" || tier === "proplus";
    var isFree = tier === "free" || tier === "guest", L = liveRoutes(), body;
    var note = hasCal ? "Every open seat, 330 days out. Yours with Pro." : "Your Ohana membership: economy seats, 30 days out.";
    var kick = function (r) { return R_JP.test(r.dest) ? "Atmos deal &middot; Japan" : R_GLOB.test(r.dest) ? "Atmos deal &middot; Global" : "Atmos deal &middot; U.S. Mainland"; };
    if (hasCal) {
      if (L && L.length) {
        var pick = [], seen = {};
        [mainPicks(L)[0], L.filter(function (r) { return R_JP.test(r.dest); })[0], L.filter(function (r) { return R_GLOB.test(r.dest); })[0]]
          .concat(L).forEach(function (r) { if (r && !seen[r.dest] && pick.length < 4) { seen[r.dest] = 1; pick.push(r); } });
        body = tileStack(pick.map(function (r) { return routeTile(r, kick(r)); }).join(""), true);
      } else body = tileStack(sampleTiles("atmos", "Atmos deal"), false);
    } else {
      var jp = L && L.filter(function (r) { return R_JP.test(r.dest); })[0], mp = L ? mainPicks(L) : [];
      var open = (jp ? routeTile(jp, kick(jp)) : photo("/v2/img/fuji.jpg", "Atmos deal &middot; Japan", "Tokyo-Haneda from 30,000 points", "Economy, one way")) +
        (mp[0] ? routeTile(mp[0], kick(mp[0])) : photo("/v2/img/vegas.jpg", "Atmos deal &middot; U.S. Mainland", "Las Vegas from 17,500 points", "Economy, one way"));
      var other = mp[1] || CITY_SAMPLE[(dayOfYear() + 1) % 3], low = { LAS: 12500, JFK: 20000, EWR: 20000, LGA: 20000 }[other.dest] || 10000;
      var locked = isFree ? lockTile("HND", "Tokyo-Haneda", "business", 55000, 45, "pro") + lockTile(other.dest, other.city, "economy", low, 210, "cal")
        : lockTile("HND", "Tokyo-Haneda", "business", 50000, 200, "cal") + lockTile(other.dest, other.city, "economy", low, 240, "cal");
      body = tileStack(open + locked, !!(L && L.length));
    }
    return '<section aria-label="Atmos deals" style="' + H.tile + '">' + H.head("Atmos Deals", "") +
      '<span style="font-size: 13.5px; color: #4a5563; padding: 0 6px">Scottie&#39;s picks for open Hawaiian and Alaska award seats from Honolulu.</span>' +
      '<span style="font-size: 13px; font-weight: 700; color: #0f5c6e; padding: 0 6px">' + note + "</span>" + body + "</section>";
  }
  /* Global Award Deals = deals on all airlines, booked with points and miles. Not Atmos award seats.
     Dec 28 (Scottie): real deals from /api/deals. Ohana Members get the open ones and a count of what Pro has.
     The server sends the Pro deals only to a Pro login, so they are never in an Ohana Member's page. */
  function loadGD() {
    if (S.gd || S.gdLoading) return;
    S.gdLoading = true;
    var t = ""; try { var ms = window.$memberstackDom; t = (ms && ms.getMemberCookie && ms.getMemberCookie()) || ""; } catch (e) {}
    fetch("/api/deals", { headers: t ? { authorization: "Bearer " + t } : {}, cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { S.gd = d && d.deals ? d : { deals: [], more: 0, err: 1 }; }, function () { S.gd = { deals: [], more: 0, err: 1 }; })
      .then(function () { S.gdLoading = false; if (page === "deals") paint(); });
  }
  var BANKN = { chase: "Chase", amex: "Amex", capone: "Capital One" };
  function gdealCard(d, i, mine) {
    var key = "gd" + esc(d.id || i), open = !!(S.dd && S.dd[key]);
    var have = (d.banks || []).filter(function (b) { return mine[b]; }).map(function (b) { return BANKN[b]; });
    var pic = "/v2/img/" + d.img, f = ((S.feed && S.feed.economy) || []).filter(function (x) { return x.dest === d.dest && /^https:\/\/[^'"()\\]+$/.test(x.image || ""); })[0];
    if (d.dest === "LAX" && f) pic = f.image;
    var ck = parseOpened(d.checked);
    return '<div style="background: #ffffff; border: 1px solid ' + (d.pro || d.early ? "#d97040" : "#e3e9f0") + '; border-radius: 16px; overflow: hidden">' +
      '<div style="position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; min-height: 120px; padding: 12px 14px; color: #ffffff; background: linear-gradient(180deg, rgba(13,27,46,0.05) 0%, rgba(13,27,46,0.55) 50%, rgba(13,27,46,0.95) 100%), url(\'' + pic + '\') center / cover no-repeat, #1b2430">' +
      '<span style="font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #f5c75a">' + (d.pro ? "&#9733; Pro only &middot; " : d.early ? "&#9733; Pro early access &middot; " : "") + esc(d.kind) + '</span><b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 18px; line-height: 1.2">' + esc(d.route) + "</b></div>" +
      '<div style="padding: 10px 14px 12px; display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: #3a4452; line-height: 1.45">' +
      '<span><b style="color: #1b2430">' + esc(d.air) + "</b>, " + esc(d.cabin) + ', one way</span><b style="font-size: 15.5px; color: #1b2430">' + esc(d.price) + "</b><span>For each person: " + esc(d.need) + "</span>" +
      (have.length ? '<span style="font-size: 13px; color: #1f7a3a; font-weight: 700">Works with your ' + have.join(" and ") + " points</span>" : "") +
      "<span>" + esc(d.dates) + '</span><span style="color: #0f5c6e; font-weight: 600">' + esc(d.why) + "</span>" +
      '<button type="button" data-act="dd" data-k="' + key + '" aria-expanded="' + open + '" style="align-self: flex-start; font: inherit; font-size: 14px; font-weight: 700; color: #c2410c; background: transparent; border: 0; padding: 4px 0 0; cursor: pointer">' + (open ? "Hide the steps &lsaquo;" : "How to book &rsaquo;") + "</button>" +
      (open ? "<span><b>The flight I checked:</b> " + esc(d.flight) + '</span><ol style="margin: 4px 0 0; padding-left: 20px; color: #1b2430">' + d.steps.map(function (x) { return '<li style="margin-top: 4px">' + esc(x) + "</li>"; }).join("") + '</ol><span style="background: #fff6dc; border-radius: 10px; padding: 8px 10px; margin-top: 4px"><b>Know this first:</b> ' + esc(d.know) + "</span>" : "") +
      '<span style="font-size: 12.5px; color: #6e6e73">Checked ' + (ck ? MONTHS[ck.m - 1] + " " + ck.d : "this week") + ". Seats and prices change fast.</span></div></div>";
  }
  /* "Got a trip in mind?" Same card look. The four answers ride along to the Wayfinder page (sessionStorage). */
  function tripCard() {
    var q = S.wfq || {};
    var inp = "flex: 1; min-width: 0; font: inherit; font-size: 15px; padding: 8px 10px; border: 1px solid #cfd6df; border-radius: 10px; background: #ffffff; color: #1b2430";
    var lab = function (t) { return '<span style="font-size: 12.5px; font-weight: 700; color: #4a5563; margin-top: 4px">' + t + "</span>"; };
    var cab = q.cabin || "economy", chip = function (v, t) { var on = cab === v; return '<button type="button" data-act="wfCab" data-v="' + v + '" aria-pressed="' + on + '" style="font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; border-radius: 99px; padding: 6px 14px; ' + (on ? "background: #fdeadd; color: #a8440f; border: 1px solid #d97040" : "background: #ffffff; color: #1b2430; border: 1px solid #cfd6df") + '">' + t + "</button>"; };
    return '<div style="background: #ffffff; border: 1px solid #e3e9f0; border-radius: 16px; overflow: hidden">' +
      '<div style="position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; min-height: 120px; padding: 12px 14px; color: #ffffff; background: linear-gradient(180deg, rgba(13,27,46,0.05) 0%, rgba(13,27,46,0.55) 50%, rgba(13,27,46,0.95) 100%), url(\'/v2/img/sunset.jpg\') center / cover no-repeat, #1b2430">' +
      '<span aria-hidden="true" style="position: absolute; right: 18px; top: 4px; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 86px; line-height: 1; color: rgba(245,199,90,0.85); text-shadow: 0 4px 18px rgba(0,0,0,0.35)">?</span>' +
      '<span style="position: relative; font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #f5c75a">Your trip</span><b style="position: relative; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 18px; line-height: 1.2">Got a destination in mind?</b></div>' +
      '<div style="padding: 10px 14px 12px; display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: #3a4452">' +
      lab("Departure city") + '<span style="display: flex; gap: 6px"><input data-wfq="from" data-city autocomplete="off" value="' + esc(q.from || "Honolulu (HNL)") + '" placeholder="Departure city or airport" aria-label="Departure city" style="' + inp + '">' + "</span>" +
      lab("Destination city") + '<span style="display: flex; gap: 6px"><input data-wfq="to" data-city autocomplete="off" value="' + esc(q.to || "") + '" placeholder="Destination city, like Tokyo or Paris" aria-label="Destination city" style="' + inp + '">' + "</span>" +
      lab("Date") + '<input type="date" data-wfq="date" value="' + esc(q.date || "") + '" aria-label="Travel date" style="' + inp + '">' +
      lab("Class of service") + '<span style="display: flex; gap: 6px; flex-wrap: wrap">' + chip("economy", "Economy") + chip("business", "Business or First") + "</span>" +
      '<button type="button" data-act="wfGo" style="align-self: flex-start; font: inherit; font-size: 14px; font-weight: 700; color: #c2410c; background: transparent; border: 0; padding: 8px 0 0; cursor: pointer">Find my flights &rsaquo;</button>' +
      "</div></div>";
  }
  function dealsSeats() {
    if (!S.gd) loadGD();
    var mine = heldBanks(), g = S.gd, tier = root.getAttribute("data-tier") || "guest", asOhana = tier === "free" || tier === "guest", grey = '; padding: 14px; font-size: 14.5px; color: #6e6e73">';
    /* Scottie's "View as: Ohana" shows exactly what an Ohana Member gets. */
    var list = g ? g.deals.filter(function (d) { return !(asOhana && (d.pro || d.early)); }) : [], more = g ? g.more + (asOhana ? g.deals.length - list.length : 0) : 0;
    var cards = !g ? '<div style="' + H.grp + grey + "Loading this week&#39;s deals...</div>" : list.length ? list.map(function (d, i) { return gdealCard(d, i, mine); }).join("") : '<div style="' + H.grp + grey + (g.err ? "Deals are unavailable right now. Check back shortly." : "New deals are on the way.") + "</div>";
    if (more > 0) cards += '<div style="background: #1b2430; color: #ffffff; border-radius: 16px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px"><b style="font-family: Montserrat, sans-serif; font-size: 17px; line-height: 1.25">' + more + " more " + (more === 1 ? "deal" : "deals") + ' for Pro Members</b><span style="font-size: 14px; line-height: 1.45; color: #d6e0ea">Pro Members see more of the deals I find, business and economy.</span><button type="button" data-act="go" data-pg="pro" style="align-self: flex-start; font: inherit; font-size: 14px; font-weight: 700; color: #f5c75a; background: transparent; border: 0; padding: 4px 0 0; cursor: pointer">See what Pro includes &rsaquo;</button></div>';
    return '<section aria-label="Award seat deals" style="' + H.tile + '">' + H.head("Global Award Deals", "") +
      '<span style="font-size: 13.5px; color: #4a5563; padding: 0 6px">Great deals on all airlines, booked with your points and miles.</span>' +
      '<div style="display: flex; flex-direction: column; gap: 10px">' + cards + tripCard() + "</div></section>";
  }
  /* Dec 21 (Scottie): the bonus % is the hero, but orange pills mean "tap me". So it's a navy badge with big gold type, not a button look. */
  function hero(pct, small) {
    return '<span style="flex: none; display: inline-block; background: #fff6dc; color: #7a5300; border: 1px solid #ecd08a; font-family: Montserrat, sans-serif; font-weight: 800; font-size: ' + (small ? "13.5px" : "16px") + '; line-height: 1; padding: ' + (small ? "4px 7px" : "5px 9px") + '; border-radius: 7px">+' + esc(pct) + "%</span>";
  }
  function dealsBonuses(t) {
    var h = '<section aria-label="Live transfer bonuses" style="' + H.tile + '">' + H.head("Live Transfer Bonuses", "") + hMsg("deals");
    var today0 = iso(t), mine = heldBanks(), isPro = true, hidden = 0; /* Dec 24 (Scottie): every member sees every bonus */
    /* Dec 23 (Scottie): free members see today's bonuses for the points they have. Pro sees every bank. */
    if (S.wallet) (S.wallet.points || []).forEach(function (p) { if (p.balance > 0 && /^(chase|amex|capone|citi|bilt)$/.test(p.program)) mine[p.program] = 1; });
    if (!S.tb) { loadTB(); h += '<div style="' + H.grp + '; padding: 14px; font-size: 14.5px; color: #8e8e93">Loading the latest bonuses...</div>'; }
    else if (S.tb === "err") h += '<div style="' + H.grp + '; padding: 14px; font-size: 14.5px; color: #8e8e93">Live bonuses are unavailable right now. Check back shortly.</div>';
    else {
      var live = S.tb.filter(function (b) { return b && b.bank && b.partner && +b.bonusPct > 0 && (!b.expiresDate || b.expiresDate >= today0); })
        .sort(function (a, b) { return (MAJOR[a.bank] || 9) - (MAJOR[b.bank] || 9) || String(a.expiresDate || "9").localeCompare(String(b.expiresDate || "9")); });
      if (!isPro) { var all = live.length; live = live.filter(function (b) { return mine[b.bank === "capital-one" ? "capone" : b.bank]; }); hidden = all - live.length; }
      var major = live.filter(function (b) { return MAJOR[b.bank]; }), other = live.filter(function (b) { return !MAJOR[b.bank]; });
      var PROG = { chase: ["chase", "Chase"], "capital-one": ["capone", "Capital One"], amex: ["amex", "Amex"] };
      var bal = function (k) { var p = S.wallet && (S.wallet.points || []).filter(function (x) { return x.program === k; })[0]; return p && p.balance != null ? p.balance : null; };
      var row = function (b, i, n) {
        var d = b.expiresDate ? parseOpened(b.expiresDate) : null, left = d ? dayNum(d.y, d.m, d.d) - dayNum(t.y, t.m, t.d) : null;
        var key = "tb" + (b.id || i), open = !!(S.dd && S.dd[key]);
        var right = '<span style="flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px">' + hero(b.bonusPct) +
          '<span style="font-size: 12.5px; white-space: nowrap; ' + (left !== null && left <= 7 ? "color: #c2410c; font-weight: 700" : "color: #8e8e93") + '">' + (d ? "Ends " + MON[d.m - 1] + " " + d.d : "No end date") + "</span></span>";
        var arrow = '<button type="button" data-act="dd" data-k="' + esc(key) + '" aria-expanded="' + open + '" aria-label="' + (open ? "Hide" : "Show") + ' the transfer steps" style="flex: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; border: 0; cursor: pointer; background: #fdf1e6; transition: transform 0.2s; transform: rotate(' + (open ? 180 : 0) + 'deg)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#c2410c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button>';
        var pg = PROG[b.bank], low = "";
        if (pg) {
          var v = bal(pg[0]), editing = S.ui.tbEdit === pg[0] + i;
          low = editing ? '<div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center"><input data-bal="' + pg[0] + '" inputmode="numeric" aria-label="Your ' + pg[1] + ' points" placeholder="' + (v != null ? fmtNum(v) : "0") + '" style="' + ST.inp + '; width: 140px; padding: 7px 10px">' +
              '<button type="button" data-act="balSave" data-at="deals" style="' + ST.gold + '; padding: 7px 14px; font-size: 14px">Save</button><button type="button" data-act="close" style="' + ST.link + '">Cancel</button></div>' :
            '<span style="display: flex; flex-direction: column; align-items: flex-start; gap: 5px; font-size: 13.5px; color: #0f5c6e; font-weight: 600"><span>' + (v != null ? pg[1] + " balance: " + fmtNum(v) + " points" : "Add your " + pg[1] + " points") + "</span>" +
              '<button type="button" data-act="tbEdit" data-k="' + pg[0] + i + '" style="font: inherit; font-size: 12.5px; font-weight: 700; color: #c2410c; background: #fdf1e6; border: 1px solid #f2c3a3; border-radius: 99px; padding: 2px 10px; cursor: pointer">' + (v != null ? "Update" : "Add") + "</button></span>";
        }
        return '<div style="padding: 12px 0; ' + (i === n - 1 ? "" : H.sep) + '">' +
          '<div style="display: flex; align-items: flex-start; gap: 10px"><span style="flex: 1; min-width: 0; font-size: 15.5px; font-weight: 600; color: #1b2430; line-height: 1.3">' + esc(b.bankName || b.bank) + " to " + esc(partnerName(b.partner)) + "</span>" + right + "</div>" +
          '<div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: 8px"><span style="flex: 1; min-width: 0">' + low + "</span>" + arrow + "</div>" +
          (open ? '<div style="padding-top: 10px">' + transferSteps(b) + "</div>" : "") + "</div>";
      };
      var THICK = "border-bottom: 2px solid rgba(60,60,67,0.22); ";
      h += '<div style="' + H.grp + '">' + (major.length ? major.map(function (b, i) { return row(b, i, major.length); }).join("").split(H.sep).join(THICK) : '<div style="padding: 14px 0; font-size: 14.5px; color: #8e8e93">' + (isPro ? "No Chase, Capital One or Amex bonuses running right now." : Object.keys(mine).length ? "No bonuses today for the points you have." : "Add your cards or points under My Stuff, and today&#39;s bonuses for your points show here.") + "</div>") + "</div>";
      if (other.length) h += '<div style="' + H.grp + '">' + ddRow("tbOther", "Other banks (" + other.length + ")", "Citi, Bilt and smaller programs", "",
        '<div style="display: flex; flex-direction: column">' + other.map(function (b, i) {
          var d = b.expiresDate ? parseOpened(b.expiresDate) : null;
          return '<div style="display: flex; align-items: center; gap: 10px; padding: 8px 0; ' + (i === other.length - 1 ? "" : H.sep) + '"><span style="flex: 1; font-size: 14.5px; color: #1b2430">' + esc(b.bankName || b.bank) + " to " + esc(partnerName(b.partner)) + "</span>" + hero(b.bonusPct, true) + '<span style="font-size: 13px; color: #8e8e93">' + (d ? MON[d.m - 1] + " " + d.d : "") + "</span></div>";
        }).join("") + "</div>", true) + "</div>";
      if (hidden > 0) h += '<div style="' + H.grp + '; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px"><b style="font-size: 14.5px; color: #1b2430">' + hidden + (hidden === 1 ? " more bonus is" : " more bonuses are") + ' live today</b><span style="font-size: 14px; color: #3a4452">Pro Members see every one, from every bank.</span><button type="button" data-act="go" data-pg="pro" style="' + ST.gold + '; align-self: stretch; text-align: center">See what Pro includes</button></div>';
      h += '<span style="font-size: 12.5px; color: #6e6e73; padding: 0 6px; line-height: 1.45">A +30% bonus turns 10,000 bank points into 13,000 airline or hotel points. Tap a bonus for the steps. Some offers are targeted, so check your bank&#39;s site first.</span>';
    }
    return h + "</section>";
  }
  function pageRedeem() {
    var t = today(), tier = root.getAttribute("data-tier") || "guest", hasCal = root.getAttribute("data-cal") === "1", hasWf = root.getAttribute("data-wf") === "1";
    return '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; align-items: start">' +
      redeemStart(tier) + redeemCal(t, hasCal) + redeemWf(tier, hasWf) + "</div>";
  }
  /* Dec 21 (Scottie): the Wayfinder page's "Your points and miles" list, with a quiet Update and a confirm */
  /* Dec 21 v2 (Scottie): one compact row per program: name, the balance in a small box, the date it was updated,
     then Update balance / Confirm balance. Confirming re-stamps today's date, so Scottie knows the balances are
     current before any paid search runs. */
  function pageWfBal() {
    var w = S.wallet; if (!w) return '<span style="font-size: 14px; color: #6e6e73">Loading your balances...</span>';
    var rows = (w.points || []).filter(function (p) { return p.program !== "other" || p.name; });
    ALWAYS.forEach(function (k) { if (!rows.some(function (p) { return p.program === k; })) rows.push({ program: k, balance: null }); });
    var nm = function (p) { if (p.program === "other") return esc(p.name); var d = PROGRAMS.filter(function (x) { return x.id === p.program; })[0]; return d ? d.short : esc(p.program); };
    var key = function (p) { return p.program === "other" ? p.id : p.program; };
    var t0 = iso(today()), conf = S.ui.wfConf || {};
    var when = function (p) { var d = p.asOf ? parseOpened(p.asOf) : null; return d ? "Updated " + d.m + "/" + d.d + "/" + String(d.y).slice(2) : "Not updated yet"; };
    var box = "display: inline-flex; align-items: center; justify-content: flex-end; width: 120px; height: 36px; padding: 0 12px; box-sizing: border-box; background: #ffffff; border: 1px solid #cfd6df; border-radius: 10px; font-size: 15.5px; font-weight: 700; color: #1b2430";
    var sbtn = function (act, k, label, gold) { return '<button type="button" data-act="' + act + '" data-k="' + esc(k) + '" style="font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; height: 32px; padding: 0 12px; border-radius: 8px; white-space: nowrap; ' + (gold ? "background: #fdf1e6; color: #c2410c; border: 1px solid #f2c3a3" : "background: #ffffff; color: #1b2430; border: 1px solid #cfd6df") + '">' + label + "</button>"; };
    var h = '<div style="display: grid; grid-template-columns: max-content max-content max-content max-content; gap: 8px 12px; align-items: center">';
    rows.forEach(function (p) {
      var k = key(p), ed = S.ui.wfEdit === k, ok = conf[k] || (p.asOf === t0 && conf[k] !== false);
      h += '<span style="font-size: 15px; font-weight: 700; color: #1b2430; min-width: 90px">' + nm(p) + "</span>";
      h += ed ? '<input data-bal="' + esc(k) + '" inputmode="numeric" aria-label="' + nm(p) + ' balance" placeholder="' + (p.balance != null ? fmtNum(p.balance) : "0") + '" style="' + box + '; font-weight: 600; text-align: right">' :
        '<span style="' + box + '">' + (p.balance != null ? fmtNum(p.balance) : "0") + "</span>";
      h += '<span style="font-size: 12.5px; color: #6e6e73; white-space: nowrap">' + when(p) + "</span>";
      h += '<span style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center">' + (ed ? '<button type="button" data-act="balSave" data-at="wfbal" style="font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; height: 32px; padding: 0 14px; border-radius: 8px; border: 0; background: linear-gradient(135deg, #f5c75a, #d97040); color: #1b2430">Save</button>' + sbtn("wfEdit", "", "Cancel", false) :
        sbtn("wfEdit", k, "Update balance", true) + (ok ? '<span style="font-size: 13px; font-weight: 700; color: #1f7a3a; white-space: nowrap; padding: 0 4px">&#10003; Confirmed</span>' : sbtn("wfConf", k, "Confirm balance", false))) + "</span>";
    });
    /* always a line for adding another account */
    var have = {}; rows.forEach(function (p) { have[p.program] = 1; });
    var rem = PROGRAMS.filter(function (x) { return !have[x.id]; });
    if (rem.length) h += '<select data-f="newProg" aria-label="Add a currency" style="font: inherit; font-size: 14px; font-weight: 600; color: #1b2430; height: 36px; padding: 0 8px; border: 1px dashed #cfd6df; border-radius: 10px; background: #ffffff; max-width: 170px"><option value="">+ Add a currency</option>' +
      rem.map(function (x) { return '<option value="' + x.id + '">' + esc(x.short) + "</option>"; }).join("") + "</select>" +
      '<input data-f="newBal" inputmode="numeric" placeholder="Balance" aria-label="New currency balance" style="' + box + '; font-weight: 600; text-align: right">' +
      '<span></span><span>' + '<button type="button" data-act="balSave" data-at="wfbal" style="font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; height: 32px; padding: 0 12px; border-radius: 8px; white-space: nowrap; background: #fdf1e6; color: #c2410c; border: 1px solid #f2c3a3">Add currency</button></span>';
    h += "</div>";
    if (S.msg) h += '<span style="display: block; margin-top: 8px; font-size: 13.5px; color: #1f7a3a">' + esc(S.msg) + "</span>";
    return h;
  }
  function pageDeals() {
    var t = today();
    return '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 16px; align-items: start">' +
      dealsAtmos() + dealsSeats() + dealsBonuses(t) + "</div>";
  }


  /* ---------- paint ---------- */
  function paint() {
    if (root && page === "redeem" && document.body.contains(root)) { root.innerHTML = pageRedeem(); return; }
    if (root && page === "deals" && document.body.contains(root)) { root.innerHTML = pageDeals(); return; }
    if (root && page === "wfbal" && document.body.contains(root)) { root.innerHTML = pageWfBal(); return; }
    var mn = document.getElementById("hrtMyNext"); if (mn) paintNext(mn);
    paintHome(); var hm = document.getElementById("hrtW2Home"); if (hm && (S.wallet || S.err)) hm.setAttribute("data-done", "1");
    if (!root || !document.body.contains(root)) return;
    var h;
    if (S.err) h = '<section style="' + ST.secW + '"><b>' + esc(S.err) + "</b></section>";
    else if (!S.wallet) h = '<section style="' + ST.secW + '"><span style="' + ST.p + '">Loading your wallet...</span></section>';
    else if (page === "home") { root.innerHTML = pageHome(); return; }
    else if (page === "build") { root.innerHTML = pageBuild(); return; }
    else if (page === "redeem") { root.innerHTML = pageRedeem(); return; }
    else h = page === "overview" ? pageOverview() : page === "points" ? pagePoints() : page === "alerts" ? pageAlerts() : page === "credits" ? pageCredits() : pageCards();
    root.innerHTML = '<div style="display: flex; flex-direction: column; gap: 16px">' + h + "</div>";
  }

  /* ---------- actions ---------- */
  function val(f) { var el = root.querySelector('[data-f="' + f + '"]'); return el ? String(el.value || "").trim() : ""; }
  function monthOf(t) { return t.y + "-" + (t.m < 10 ? "0" : "") + t.m; }
  function readCard(existing) {
    var name = val("card"), cn = S.cn && S.cn.typed === name ? S.cn : null, c = cn ? byId()[cn.id] || null : matchCard(name), out = {};
    if (!name) return { err: "Type the card's name." };
    if (c) { out.cardId = c.id; out.custom = undefined; }
    else {
      var oc = existing && existing.cardId === "custom" && existing.custom || {};
      out.cardId = "custom"; out.custom = { name: name.slice(0, 60), fee: +oc.fee || 0 }; if (oc.issuer) out.custom.issuer = oc.issuer;
    }
    var op = val("opened");
    out.opened = /^\d{4}-\d{2}$/.test(op) ? (existing && existing.opened && existing.opened.indexOf(op) === 0 ? existing.opened : op) : "";
    var o24 = root.querySelector('[data-f="over24"]'); out.over24 = !out.opened && o24 && o24.checked ? true : undefined;
    var fd = /^\d{4}-(\d{2})-(\d{2})$/.exec(val("feeDate"));
    out.feeDate = fd ? fd[1] + "-" + fd[2] : undefined;
    out.holder = val("holder").slice(0, 30) || undefined;
    out.note = val("note").slice(0, 500) || undefined;
    return out;
  }
  /* Check the card's name before saving it (assets/card-name.js). */
  function cnAsk() {
    var name = val("card"), box = root.querySelector("[data-cn]"), G = window.HRT_CARD_NAME; if (!name || !box || !G) return false;
    if (S.cn && S.cn.typed === name && S.cn.done) return false;
    var was = S.ui.edit && cardFor((S.wallet.cards || []).filter(function (x) { return x.id === S.ui.edit; })[0] || {}); if (was && was.name === name) return false;
    var g = G.guess(name, catalog().cards || []); if (g.is === "exact") { S.cn = { typed: name, id: g.cards[0].id, done: 1 }; return false; }
    var btn = function (id, t) { return '<button type="button" data-act="cnPick" data-v="' + esc(id) + '" style="' + ST.pill + '; text-align: left">' + t + "</button>"; }, no = g.is === "one" ? "No, it&#39;s a different card" : g.is === "two" ? "Neither one" : "";
    if (g.is === "new") return false; /* not on our list: save it just the way they typed it, and Scottie reads it (Jan 1) */
    S.cn = { typed: name, id: "", done: 0 };
    box.innerHTML = '<b style="font-size: 16px">' + esc(G.ask(g, name)) + '</b><span style="display: flex; flex-direction: column; align-items: flex-start; gap: 8px">' +
      g.cards.map(function (c) { return btn(c.id, (g.is === "one" ? "Yes, " : "") + esc(c.name)); }).join("") + (no ? btn("no", no) : btn("skip", "I don&#39;t know. Let&#39;s just skip this one.")) + "</span>";
    box.style.cssText = "display: flex; flex-direction: column; gap: 10px; background: #fff7ef; border: 1px solid #efb898; border-radius: 12px; padding: 12px 14px";
    box.scrollIntoView({ behavior: "smooth", block: "nearest" }); return true;
  }
  function apply(e, f) {
    Object.keys(f).forEach(function (k) { if (k === "err") return; if (f[k] === undefined) delete e[k]; else e[k] = f[k]; });
  }
  function newCardFrom(name, from) {
    var g = window.HRT_CARD_NAME && window.HRT_CARD_NAME.guess(name, catalog().cards || []), c = g && (g.is === "one" || g.is === "exact") ? g.cards[0] : matchCard(name), e = { id: store().newId(), opened: from.opened || "" };
    if (from.holder) e.holder = from.holder;
    if (c) e.cardId = c.id; else { e.cardId = "custom"; e.custom = { name: name.slice(0, 60), fee: 0 }; }
    return e;
  }
  function onClick(ev) {
    var nb = ev.target.closest("[data-nx]"), nv = nb && nb.getAttribute("data-v") || "";
    if (nb && /^fee/.test(nv)) { /* the message box under a card */
      if (nb.getAttribute("data-nx") === "nopic") { delete NX.pics[nv]; paint(); return; }
      var ne = S.wallet.cards.filter(function (x) { return "fee" + x.id === nv; })[0]; if (ne) askSend(ne); return;
    }
    var b = ev.target.closest("[data-act]");
    if (!b || !root.contains(b)) return;
    var act = b.getAttribute("data-act"), id = b.getAttribute("data-id"), t = today();
    if (act !== "decide") S.msg = "";
    if (act !== "decide") S.msgAt = b.getAttribute("data-at") || S.msgAt;
    if (act === "hOpen") { S.ui = S.ui.open === id && !S.ui.edit && !S.ui.rm ? {} : { open: id }; S.msgAt = "cards"; paint(); return; }
    if (act === "hWhy") { S.ui = { why: !S.ui.why, wait: S.ui.wait }; paint(); return; }
    if (act === "hWait") { S.ui = { wait: !S.ui.wait, why: S.ui.why }; paint(); return; }
    if (act === "hClosed") { S.ui = { closed: !S.ui.closed }; paint(); return; }
    if (act === "hBal") { S.ui = { bal: true }; S.msgAt = "points"; paint(); return; }
    if (act === "hProg") { S.ui = { prog: true }; S.msgAt = "points"; paint(); return; }
    if (act === "hAll") {
      S.allOpen = !S.allOpen; var from = b.getAttribute("data-from"); paint();
      var tgt = document.getElementById(S.allOpen ? "hrtW2All" : "hrtW2Cred");
      if (tgt && (S.allOpen || from === "bottom")) tgt.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (profClick(act, b, t)) return;
    if (act === "coach") { if (window.HRT_MYNEXT_GO) window.HRT_MYNEXT_GO.coach(); return; }
    if (act === "add") { S.cn = null; S.ui = { add: true }; S.msgAt = "cards"; paint(); return; }
    if (act === "close") { S.ui = page === "home" && S.ui.open && (S.ui.edit || S.ui.rm) ? { open: S.ui.open } : {}; paint(); return; }
    if (act === "view") { S.view = b.getAttribute("data-v"); try { localStorage.setItem("hrtW2view", S.view); } catch (e) {} paint(); return; }
    if (act === "edit") { S.cn = null; S.ui = { edit: id, open: page === "home" ? id : undefined }; paint(); return; }
    if (act === "rm") { S.ui = { rm: id, open: page === "home" ? id : undefined }; paint(); return; }
    if (act === "rmSwOpen") { S.ui.sw = true; paint(); return; }
    if (act === "goCards") { location.hash = "page=wallet"; return; }
    if (act === "askHere") {
      var was = S.ui.ask === id; S.ui = page === "home" ? { open: id } : {}; if (!was) S.ui.ask = id; NX.noteMsg = ""; paint();
      var tb = root.querySelector('[data-box="fee' + id + '"] textarea'); if (tb) { tb.focus({ preventScroll: true }); tb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      return;
    }
    if (act === "askHuman") { askSend(S.wallet.cards.filter(function (x) { return x.id === id; })[0], 1); return; }
    if (act === "chat") { location.hash = "page=chat"; return; }
    if (act === "go") { var why = b.getAttribute("data-why"); try { if (why) sessionStorage.setItem("hrtCalWhy", why); else sessionStorage.removeItem("hrtCalWhy"); } catch (e3) {} location.hash = "page=" + b.getAttribute("data-pg"); return; }
    if (act === "nav") { location.hash = b.getAttribute("data-h"); return; }
    if (act === "tbEdit") { S.ui = { tbEdit: b.getAttribute("data-k") }; S.msgAt = "deals"; paint(); return; }
    if (act === "wfEdit") { S.ui.wfEdit = b.getAttribute("data-k") || ""; S.msg = ""; paint(); return; }
    if (act === "wfConf") { /* the balance stays; today's date is saved so Scottie knows it was checked */
      var ck = b.getAttribute("data-k"), conf0 = S.ui.wfConf || {}; conf0[ck] = true;
      save(function (w) { var hit = false; w.points.forEach(function (p) { if ((p.program === "other" ? p.id : p.program) === ck) { hit = true; p.asOf = iso(t); if (p.balance == null) p.balance = 0; } });
        if (!hit) w.points.push({ program: ck, balance: 0, asOf: iso(t) }); }, "Thanks. Balance confirmed.");
      S.ui.wfConf = conf0; paint(); return; }
    if (act === "wfCab") { S.wfq = S.wfq || {}; S.wfq.cabin = b.getAttribute("data-v"); paint(); return; }
    if (act === "wfGo") { /* Dec 21: carry the trip to the Wayfinder page, which fills its form with it */
      var q = S.wfq || {}; root.querySelectorAll("[data-wfq]").forEach(function (x) { q[x.getAttribute("data-wfq")] = x.value; });
      try { sessionStorage.setItem("hrtWfPrefill", JSON.stringify({ from: q.from || "", to: q.to || "", date: q.date || "", cabin: q.cabin || "economy" })); } catch (e2) {}
      location.hash = "page=wayfinder"; return; }
    if (act === "dd") { var dk = b.getAttribute("data-k"); S.dd = S.dd || {}; S.dd[dk] = !S.dd[dk]; paint(); return; }
    if (act === "addSave" || act === "editSave" || act === "rmSwSave") { if ([val("card"), val("note"), val("swNew"), val("switchTo")].some(function (x) { return /\d[\d \-]{11,}\d/.test(x || ""); })) { S.msg = "That looks like a card number. Please take it out and type only the card's name."; paint(); return; } }
    if (act === "feeSave") {
      var fs = b.closest("[data-feeq]").querySelectorAll("select"), md = fs[0].value + "-" + fs[1].value;
      if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(md)) { S.msg = "Pick a month and a day first."; paint(); return; }
      save(function (w) { var e = w.cards.filter(function (x) { return x.id === id; })[0]; if (e) e.feeDate = md; }, "Saved. Mahalo!"); return;
    }
    if (act === "cnPick") {
      var pv = b.getAttribute("data-v"), ty = val("card"), cb = root.querySelector("[data-cn]");
      if (pv === "skip") { S.cn = null; S.ui = page === "home" && S.ui.open ? { open: S.ui.open } : {}; S.msg = "Okay, we skipped that one. You can add it anytime."; paint(); return; }
      S.cn = { typed: ty, id: pv === "no" ? "" : pv, done: 1 };
      act = S.ui.edit ? "editSave" : "addSave";
    } else if ((act === "addSave" || act === "editSave") && cnAsk()) return;
    if (act === "addSave") {
      var f = readCard(null);
      if (f.err) { S.msg = f.err; paint(); return; }
      save(function (w) { var e = { id: store().newId() }; apply(e, f); if (!e.opened) e.opened = ""; w.cards.push(e); }, "Card added. I can see it too.");
      return;
    }
    if (act === "editSave") {
      var eid = S.ui.edit, f2 = readCard((S.wallet.cards || []).filter(function (x) { return x.id === eid; })[0]), sw = val("switchTo");
      if (f2.err) { S.msg = f2.err; paint(); return; }
      save(function (w) {
        var e = w.cards.filter(function (x) { return x.id === eid; })[0];
        if (!e) throw new Error("gone");
        apply(e, f2);
        if (sw) { e.status = "closed"; e.switchedTo = sw.slice(0, 60); e.changedOn = monthOf(t); w.cards.push(newCardFrom(sw, e)); }
      });
      return;
    }
    if (act === "rmClosed" || act === "rmDelete" || act === "rmSwSave") {
      var rid = S.ui.rm, nn = act === "rmSwSave" ? val("swNew") : "";
      if (act === "rmSwSave" && !nn) { S.msg = "Type the new card's name."; paint(); return; }
      if (act === "rmDelete" && !window.confirm("Delete this card for good? There's no undo.")) return;
      save(function (w) {
        var e = w.cards.filter(function (x) { return x.id === rid; })[0];
        if (!e) return;
        if (act === "rmDelete") { w.cards = w.cards.filter(function (x) { return x.id !== rid; }); return; }
        e.status = "closed"; e.changedOn = monthOf(t);
        if (nn) { e.switchedTo = nn.slice(0, 60); w.cards.push(newCardFrom(nn, e)); }
      });
      return;
    }
    if (act === "feeDid" || act === "feeUndo") {
      var de = S.wallet.cards.filter(function (x) { return x.id === id; })[0], yes = act === "feeDid", sm2 = S.sample, dt = de ? (DID[de.status] || "I took care of it").replace(/ it$/, "") + " my " + shortName(cardFor(de).name) + "." : "";
      save(function (w) { var e = w.cards.filter(function (x) { return x.id === id; })[0]; if (!e) return; if (yes) e.feeDone = iso(t); else delete e.feeDone; }, yes ? "Mahalo! I got your update." : "Okay. The steps are still here.")
        .then(function () { if (yes && dt && !sm2) api("", { kind: "status", text: dt, push: true }).catch(function () {}); });
      return;
    }
    if (act === "decide") {
      var v = b.getAttribute("data-v");
      var dc = S.wallet.cards.filter(function (x) { return x.id === id; })[0], on = dc && dc.decision !== v, sm = S.sample, fd = dc && (nextFeeDate(dc, today()) || nextRenewal(dc.opened, today()));
      var tx = dc && on ? "I plan to " + v + " my " + shortName(cardFor(dc).name) + "." + (fd ? " The annual fee posts " + monDay(fd) + "." : "") : "";
      save(function (w) { var e = w.cards.filter(function (x) { return x.id === id; })[0]; if (!e) return; if (e.decision === v) delete e.decision; else e.decision = v; }, "Got it. I can see it too.")
        .then(function () { if (tx && !sm) api("", { kind: "status", text: tx }).catch(function () {}); });
      return;
    }
    if (act === "noteSave") {
      var note = val("creditNote").slice(0, 1000);
      save(function (w) { if (note) w.creditNote = note; else delete w.creditNote; }, "Note saved.");
      return;
    }
    if (act === "balSave") {
      var upd = {}, iso0 = iso(t);
      Array.prototype.forEach.call(root.querySelectorAll("[data-bal]"), function (el) {
        var x = String(el.value || "").replace(/[^0-9]/g, "").slice(0, 10);
        if (x) upd[el.getAttribute("data-bal")] = parseInt(x, 10);
      });
      var np = val("newProg"), nb = String(val("newBal")).replace(/[^0-9]/g, "").slice(0, 10), nname = val("newName").slice(0, 40);
      if (!Object.keys(upd).length && !np) { S.msg = "Type at least one balance first."; paint(); return; }
      if (np === "other" && !nname) { S.msg = "Type the program's name."; paint(); return; }
      save(function (w) {
        var find = function (k) { return w.points.filter(function (p) { return (p.program === "other" ? p.id : p.program) === k; })[0]; };
        Object.keys(upd).forEach(function (k) {
          var p = find(k);
          if (!p) { p = { program: k }; w.points.push(p); }
          p.balance = upd[k]; p.asOf = iso0;
        });
        if (np && np !== "other" && !find(np)) w.points.push({ program: np, balance: nb ? parseInt(nb, 10) : null, asOf: iso0 });
        if (np === "other") w.points.push({ program: "other", id: "o-" + Date.now().toString(36), name: nname, balance: nb ? parseInt(nb, 10) : null, asOf: iso0 });
      }, "Balances updated. I can see them too.");
    }
  }
  function onPic(ev) {
    var k = ev.target.getAttribute && ev.target.getAttribute("data-pic"), f = k && ev.target.files && ev.target.files[0]; if (!f) return;
    NX.noteAt = k; shrink(f).then(function (d) { (NX.pics = NX.pics || {})[k] = d; NX.noteMsg = ""; paint(); }, function () { NX.noteMsg = "That picture didn&#39;t open. Try a different one."; paint(); });
  }
  function onInput(ev) {
    var nk = ev.target.getAttribute && ev.target.getAttribute("data-nt");
    if (nk && nk.indexOf("note:") === 0) { (NX.n = NX.n || {})[nk.slice(5)] = ev.target.value; return; }
    var pq = ev.target.getAttribute && ev.target.getAttribute("data-pf");
    if (pq) { S.pf = S.pf || {}; S.pf[pq] = ev.target.value; return; }
    var wq = ev.target.getAttribute && ev.target.getAttribute("data-wfq");
    if (wq) { S.wfq = S.wfq || {}; S.wfq[wq] = ev.target.value; return; }
    var ff = ev.target.getAttribute && ev.target.getAttribute("data-f");
    if (ff === "card") { S.cn = null; var bx = root.querySelector("[data-cn]"); if (bx) { bx.style.display = "none"; bx.innerHTML = ""; } }
    if (ff === "opened" && ev.target.value) { var ov = root.querySelector('[data-f="over24"]'); if (ov) ov.checked = false; }
    if (ff === "over24" && ev.target.checked) { var om = root.querySelector('[data-f="opened"]'); if (om) om.value = ""; }
  }


  /* ---------- Home: My Stuff card list (Dec 18) ----------
     v2 Home renders <div id="hrtW2Home"> inside the My Stuff drop-down. Apple-style rows: a small card
     picture, the short name, and the next annual fee date (orange-red when it is within 60 days).
     Cards with a fee come first, soonest fee first. Clicking anywhere opens My Cards (v2 handles that). */
  var homeEl = null;
  function paintHome() {
    var el = document.getElementById("hrtW2Home");
    if (!el) return;
    homeEl = el;
    var SEP = "border-bottom: 0.5px solid rgba(60,60,67,0.18); ";
    if (S.err) { el.innerHTML = '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">Could not load your cards. Tap to open My Cards.</div>'; return; }
    if (!S.wallet) { el.innerHTML = '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">Loading your cards...</div>'; return; }
    var t = today();
    var rows = active(S.wallet).map(function (e) {
      var c = cardFor(e), f = nextFeeDate(e, t) || (hasFee(c) ? nextRenewal(e.opened, t) : null);
      return { e: e, c: c, f: hasFee(c) || nextFeeDate(e, t) ? f : null };
    }).sort(function (a, b) {
      if (!!a.f !== !!b.f) return a.f ? -1 : 1;
      return a.f && b.f ? a.f.days - b.f.days : 0;
    });
    if (!rows.length) { el.innerHTML = '<div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 0; font-size: 16px; color: #111111"><span>No cards yet. Tap to add your cards. Just the names, not the numbers.</span><span style="color: #c4c4c7; font-size: 22px; font-weight: 600">&rsaquo;</span></div>'; paintHomeMore(t, SEP); return; }
    el.innerHTML = rows.map(function (x, i) {
      var c = x.c, hot = x.f && x.f.days <= 60;
      var pic = c.art ? '<img src="' + esc(c.art) + '" alt="" loading="lazy" style="flex: none; width: 40px; height: 26px; object-fit: cover; border-radius: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.25); background: #f6f4f1">' :
        '<span aria-hidden="true" style="flex: none; position: relative; width: 40px; height: 26px; border-radius: 5px; background: linear-gradient(135deg, #2c3a4b, #1b2430); box-shadow: 0 1px 3px rgba(0,0,0,0.25)"><span style="position: absolute; left: 6px; top: 9px; width: 8px; height: 6px; border-radius: 1.5px; background: rgba(255,230,160,0.9)"></span></span>';
      var who = x.e.holder && first && x.e.holder !== first ? ' <span style="color: #8e8e93; font-weight: 400">(' + esc(x.e.holder) + ")</span>" : "";
      return '<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; ' + (i === rows.length - 1 ? "" : SEP) + '">' + pic +
        '<span style="flex: 1; min-width: 0; font-size: 15.5px; font-weight: 500; color: #111111; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(shortName(c.name)) + who + "</span>" +
        '<span style="flex: none; font-size: 13px; color: ' + (hot ? "#c2410c; font-weight: 700" : "#8e8e93") + '">' + (x.f ? monDay(x.f) : hasFee(c) || c.custom ? "" : "No fee") + "</span>" +
        '<span style="color: #c4c4c7; font-size: 22px; font-weight: 600; line-height: 1">&rsaquo;</span></div>';
    }).join("");
    paintHomeMore(t, SEP);
  }
  /* Home: My points & miles (balances) and My credits & perks (the next 5 to use). Same data as the full pages. */
  function paintHomeMore(t, SEP) {
    var CH = '<span style="color: #c4c4c7; font-size: 22px; font-weight: 600; line-height: 1">&rsaquo;</span>';
    var row = function (left, label, sub, right, rightStyle, last) {
      return '<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; ' + (last ? "" : SEP) + '">' + left +
        '<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15.5px; font-weight: 500; color: #111111">' + label + "</span>" +
        (sub ? '<span style="display: block; font-size: 13px; color: #8e8e93">' + sub + "</span>" : "") + "</span>" +
        '<span style="flex: none; font-size: 13.5px; ' + rightStyle + '">' + right + "</span>" + CH + "</div>";
    };
    var pe = document.getElementById("hrtW2HomePts");
    if (pe) {
      var pts = S.wallet.points || [], byProg = {};
      pts.forEach(function (p) { byProg[p.program === "other" ? p.id : p.program] = p; });
      var items = PROGRAMS.filter(function (p) { return ALWAYS.indexOf(p.id) > -1 || byProg[p.id]; })
        .map(function (p) { return { label: p.label, b: byProg[p.id] }; })
        .concat(pts.filter(function (p) { return p.program === "other"; }).map(function (p) { return { label: p.name || "Other program", b: p }; }));
      items.sort(function (a, b) { var x = a.b && a.b.balance != null ? a.b.balance : -1, y = b.b && b.b.balance != null ? b.b.balance : -1; return y - x; });
      var dot = '<span aria-hidden="true" style="flex: none; width: 10px; height: 10px; border-radius: 50%; background: linear-gradient(135deg, #2d4a6e, #1b2430)"></span>';
      pe.innerHTML = items.length ? items.map(function (x, i) {
        var has = x.b && x.b.balance != null;
        return row(dot, esc(x.label), "", has ? fmtNum(x.b.balance) : "Add", has ? "color: #111111; font-weight: 600" : "color: #c2410c; font-weight: 700", i === items.length - 1);
      }).join("") : '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">No balances yet. Tap to add them.</div>';
    }
    var ce = document.getElementById("hrtW2HomeCr");
    if (ce) {
      var byCard = {}, timed = [];
      (catalog().benefits || []).forEach(function (b) { (byCard[b.card] = byCard[b.card] || []).push(b); });
      active(S.wallet).forEach(function (e) {
        var c = byId()[e.cardId]; if (!c) return;
        (byCard[e.cardId] || []).forEach(function (b) { var p = periodEnd(b, e.opened, t); if (p && b.unit === "usd" && b.amount > 0) timed.push({ e: e, c: c, b: b, p: p }); });
      });
      timed.sort(byWorth);
      var top = timed.slice(0, 5);
      ce.innerHTML = top.length ? top.map(function (x, i) {
        var who = x.e.holder && first && x.e.holder !== first ? " (" + esc(x.e.holder) + ")" : "";
        return row("", esc(perkLabel(x.b)), esc(shortName(x.c.name)) + who, resets(x), "color: #6e6e73", i === top.length - 1);
      }).join("") : '<div style="padding: 14px 0; font-size: 15px; color: #8e8e93">No credits to track yet. They show up once your cards are added.</div>';
    }
  }
  function checkHome() {
    var el = document.getElementById("hrtW2Home");
    if (!el) { homeEl = null; return; }
    if (el === homeEl && (el.getAttribute("data-done") || S.loading)) return;
    homeEl = el;
    if (!first && el.getAttribute("data-first")) first = el.getAttribute("data-first");
    if (!S.wallet && !S.loading && !S.err) { load(); return; }
    paintHome(); if (S.wallet || S.err) el.setAttribute("data-done", "1");
  }

  /* ---------- Spend rate and travel goals (Dec 29, Scottie) ----------
     Kept in wallet.profile. Shown and edited in My Stuff any time; My Coaching asks for them during onboarding.
     Spend rate is what Scottie looks at for every card, so it carries its own "updated" date. */
  var SPEND = [["u1", "Under $1,000"], ["1-1.5", "$1,000 to $1,500"], ["1.5-1.75", "$1,500 to $1,750"], ["1.75-2", "$1,750 to $2,000"], ["2-3", "$2,000 to $3,000"], ["3-4", "$3,000 to $4,000"], ["4-6", "$4,000 to $6,000"], ["6-10", "$6,000 to $10,000"], ["10+", "More than $10,000"]];
  /* Jan 1 (Scottie): the steps match what each card asks for in 3 months ($4,000, $5,000, $6,000, $8,000, and up). Older saved answers still read right. */
  var SPENDWAS = [["1-2", "$1,000 to $2,000"], ["2-4", "$2,000 to $4,000"]];
  var BIG = [["loan", "Applying for a loan (home, refi, auto, etc.)"], ["buy", "Big one-off purchase"], ["none", "Nothing I can see"]];
  function bigOf(p) { var a = []; ((p && p.big) || []).forEach(function (x) { x = x === "home" || x === "car" ? "loan" : x; if (a.indexOf(x) < 0) a.push(x); }); return a; }
  function bigTxt(p) { return bigOf(p).map(function (x) { var d = x === "buy" ? [p.bigAmt, p.bigWhen].filter(Boolean).map(esc).join(", ") : ""; return x === "loan" ? "Loan" : x === "buy" ? "Big purchase" + (d ? ": " + d : "") : lbl(BIG, x); }).join("; "); }
  var WHEN = [["6m", "Within 6 months"], ["1y", "Within a year"], ["2y", "1 to 2 years"], ["dream", "Just dreaming"]];
  /* Home airport (Dec 30, Scottie). Saved as the city name the route guide uses, or whatever they typed. */
  var HOMES = [["Honolulu", "Honolulu"], ["Maui", "Maui"], ["Kona", "Kona"], ["Kauai", "Kauai"], ["Hilo", "Hilo"]];
  function homeKnown(h) { return HOMES.some(function (x) { return x[0] === h; }); }
  function lbl(list, k) { if (list === SPEND && (k === "1-2" || k === "2-4")) list = SPENDWAS; for (var i = 0; i < list.length; i++) if (list[i][0] === k) return list[i][1]; return ""; }
  function prof(w) { return (w && w.profile) || {}; }
  function agoDays(s, t) { var d = parseOpened(s); return d && d.d ? dayNum(t.y, t.m, t.d) - dayNum(d.y, d.m, d.d) : null; }
  function upd(s) { var d = parseOpened(s); return d && d.d ? "Updated " + MON[d.m - 1] + " " + d.d + ", " + d.y : ""; }
  function homeProfile() {
    var p = prof(S.wallet), ed = S.ui.pf, h = '<section id="hrtW2Prof" aria-label="My Spend Rate and Travel Goals" style="' + H.tile + '; scroll-margin-top: 80px">' + H.head("My Spend Rate &amp; Travel Goals", "") + hMsg("prof");
    h += '<span style="font-size: 14px; color: #4a5563; padding: 0 6px">I look at your spend rate every time I recommend a card. Change these anytime.</span>';
    h += '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; align-items: start">';
    var box = "; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px";
    var q = function (x) { return '<b style="font-size: 15px; color: #1b2430">' + x + "</b>"; };
    var pills = function (k, list, multi) {
      return '<span role="group" style="display: flex; flex-wrap: wrap; gap: 7px">' + list.map(function (x) {
        var on = multi ? (S.pf[k] || []).indexOf(x[0]) > -1 : S.pf[k] === x[0];
        return '<button type="button" data-act="pfPick" data-at="prof" data-k="' + k + '" data-v="' + x[0] + '" aria-pressed="' + on + '" style="' + (on ? ST.pillOn : ST.pill) + '; font-size: 14.5px; padding: 8px 13px">' + x[1] + "</button>";
      }).join("") + "</span>";
    };
    var save2 = function (k) { return '<span style="display: flex; gap: 12px; align-items: center"><button type="button" data-act="pfSave" data-at="prof" data-k="' + k + '" style="' + ST.gold + '">Save</button><button type="button" data-act="close" style="' + ST.link + '">Cancel</button></span>'; };
    var line = function (a, b) { return '<div style="display: flex; justify-content: space-between; gap: 14px; font-size: 15px; padding: 3px 0"><span style="color: #4a5563">' + a + '</span><b style="text-align: right; min-width: 2.6em; overflow-wrap: anywhere">' + b + "</b></div>"; };
    var none = '<span style="color: #c2410c; white-space: nowrap">Add</span>';
    /* spend rate */
    h += '<div style="' + H.grp + box + '"><b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 16.5px">My spend rate</b>';
    if (ed === "spend") {
      h += q("How much do you normally charge on credit cards each month?") + '<span style="font-size: 13.5px; color: #4a5563; margin-top: -6px">Groceries, gas, insurance, bills, eating out, etc. If you share this login, include your whole household.</span>' + pills("spend", SPEND) +
        q("Any big one-off expenses coming up?") + pills("big", BIG, true) +
        ((S.pf.big || []).indexOf("buy") > -1 ? '<span style="display: flex; flex-wrap: wrap; gap: 10px"><label style="' + ST.lab + '; flex: 1 1 130px; font-size: 14px">About how much?<input data-pf="bigAmt" type="text" maxlength="30" placeholder="Like $6,000" value="' + esc(S.pf.bigAmt || "") + '" style="' + ST.inp + '; width: 100%; box-sizing: border-box"></label><label style="' + ST.lab + '; flex: 1 1 130px; font-size: 14px">When?<input data-pf="bigWhen" type="text" maxlength="40" placeholder="Like March" value="' + esc(S.pf.bigWhen || "") + '" style="' + ST.inp + '; width: 100%; box-sizing: border-box"></label></span><span style="font-size: 13.5px; color: #4a5563">I&#39;ll look for a card that turns it into points.</span>' : "") + save2("spend");
    } else {
      h += '<div><span style="display: block; font-family: Montserrat, sans-serif; font-weight: 800; font-size: ' + (p.spend ? 25 : 21) + 'px; line-height: 1.15">' + (lbl(SPEND, p.spend) || '<span style="color: #c2410c">Action: needs to be set</span>') + "</span>" +
        '<span style="display: block; font-size: 14px; line-height: 1.4; color: #4a5563; margin-top: 4px">' + (p.spend ? "on cards each month" : "Knowing your normal monthly credit card charges helps me pick the cards that will earn you the most points.") + "</span></div>" +
        line("Any big one-off expenses coming up?", bigTxt(p) || none) +
        (p.spendAsOf ? '<span style="font-size: 12.5px; color: #6e6e73">' + upd(p.spendAsOf) + "</span>" : "") +
        '<button type="button" data-act="pfEdit" data-at="prof" data-k="spend" style="' + H.btn + '">' + (p.spend ? "Change my spend rate" : "Add my spend rate") + ' <span style="font-size: 20px; line-height: 1">&rsaquo;</span></button>';
    }
    h += "</div>";
    /* travel goals */
    h += '<div style="' + H.grp + box + '"><b style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 16.5px">My travel goals</b>';
    if (ed === "goals") {
      h += '<label style="' + ST.lab + '; font-size: 15px">Where would you love to go?<textarea data-pf="where" rows="3" maxlength="500" placeholder="Type or talk. Like: Tokyo with the kids, then Italy someday" style="' + ST.inp + '; resize: vertical">' + esc(S.pf.where || "") + "</textarea></label>" +
        q("What&#39;s your home airport?") + pills("home", HOMES) + '<label style="' + ST.lab + '; font-size: 13.5px">Somewhere else?<input data-pf="home2" type="text" maxlength="60" placeholder="City or airport" value="' + esc(S.pf.home2 != null ? S.pf.home2 : S.pf.home && !homeKnown(S.pf.home) ? S.pf.home : "") + '" style="' + ST.inp + '"></label>' + q("When is your next trip?") + pills("when", WHEN) +
        '<label style="' + ST.lab + '; font-size: 15px">How many people are going?<input data-pf="people" type="number" inputmode="numeric" min="1" max="20" value="' + esc(S.pf.people || "") + '" style="' + ST.inp + '; width: 90px"></label>' + save2("goals");
    } else {
      h += (p.where ? "" : '<span style="font-family: Montserrat, sans-serif; font-weight: 800; font-size: 25px; line-height: 1.15; color: #c2410c">Not set yet</span>') +
        line("Home airport", p.home ? esc(p.home) : none) + line("Destination goals", p.where ? esc(p.where) : none) + line("When", lbl(WHEN, p.when) || none) + line("# of travelers", p.people ? String(p.people) : none) +
        (p.goalsAsOf ? '<span style="font-size: 12.5px; color: #6e6e73">' + upd(p.goalsAsOf) + "</span>" : "") +
        '<button type="button" data-act="pfEdit" data-at="prof" data-k="goals" style="' + H.btn + '">' + (p.where ? "Change my travel goals" : "Add my travel goals") + ' <span style="font-size: 20px; line-height: 1">&rsaquo;</span></button>';
    }
    return h + "</div></div></section>";
  }
  /* pfEdit, pfPick and pfSave: returns true when the click was one of these */
  function profClick(act, b, t) {
    if (act === "pfEdit") { S.pf = JSON.parse(JSON.stringify(prof(S.wallet))); S.pf.big = bigOf(S.pf); S.ui = { pf: b.getAttribute("data-k") }; paint(); return true; }
    if (act === "pfPick") {
      var k = b.getAttribute("data-k"), v = b.getAttribute("data-v"); S.pf = S.pf || {}; if (k === "home") S.pf.home2 = "";
      if (k === "big") {
        var a = (S.pf.big || []).slice(), i = a.indexOf(v);
        if (i > -1) a.splice(i, 1); else a = v === "none" ? ["none"] : a.filter(function (x) { return x !== "none"; }).concat(v);
        S.pf.big = a;
      } else S.pf[k] = S.pf[k] === v ? "" : v;
      paint(); return true;
    }
    if (act === "pfSave") {
      var d = S.pf || {}, spend = b.getAttribute("data-k") === "spend";
      if (spend && !d.spend) { S.msg = "Pick a monthly amount first."; paint(); return true; }
      if (!spend && !String(d.where || "").trim()) { S.msg = "Tell me at least one place first."; paint(); return true; }
      /* A big one-off purchase is something to act on: tell Scottie once, and again only if it changes. */
      var was = bigTxt(prof(S.wallet)), tx = "";
      if (spend && (d.big || []).indexOf("buy") > -1) { var am = String(d.bigAmt || "").trim(), wn = String(d.bigWhen || "").trim(); if (bigTxt({ big: d.big, bigAmt: am.slice(0, 30), bigWhen: wn.slice(0, 40) }) !== was) tx = "Action: I have a big one-off purchase coming up. How much: " + (am || "not sure yet") + ". When: " + (wn || "not sure yet") + ". Please find me a card that turns it into points."; }
      save(function (w) {
        var p = w.profile = w.profile || {}, put = function (k, v) { if (v == null || v === "" || (v.length === 0)) delete p[k]; else p[k] = v; };
        if (spend) { put("spend", d.spend); put("big", d.big); var buy = (d.big || []).indexOf("buy") > -1; put("bigAmt", buy ? String(d.bigAmt || "").trim().slice(0, 30) : ""); put("bigWhen", buy ? String(d.bigWhen || "").trim().slice(0, 40) : ""); p.spendAsOf = iso(t); }
        else { put("where", String(d.where).trim().slice(0, 500)); put("when", d.when); put("home", String(d.home2 || "").trim().slice(0, 60) || d.home); if (p.home) window.HRT_HOME_CITY = p.home; var n = parseInt(d.people, 10); put("people", n >= 1 ? Math.min(20, n) : null); p.goalsAsOf = iso(t); }
      }, tx ? "Saved. I'll look for a card for your big purchase." : "Saved. You can change this anytime.").then(function () {
        if (!tx || S.sample || /didn.t save/.test(S.msg)) return;
        api("", { kind: "status", text: tx, push: true }).catch(function () { S.msg = "Saved, but your big purchase didn't reach me. Please text me."; paint(); });
      });
      return true;
    }
    return false;
  }

  /* ---------- My Coaching (Dec 29, Scottie) ----------
     Dec 30, 2:51 PM (Scottie): top box = the card they're on now, with a flowchart whose three results are the buttons, and
     "I haven't applied yet" opening a short tree (when, or what's in the way; reasons come from Ops' list on Handbook 1.4).
     Then one box each, every one with its own header tag: My annual fees, My points and miles, My next trip, then My credits and perks,
     My next trip (three ways to get help, free first), How my coaching works. No separate My next card box.
     wallet.ops.now comes from HRT (see wallet-store.js). wallet.step is the member's own answer; it wins until HRT's
     record is newer. A card's name shows only here, and only after Scottie has sent the link (Dec 29, yes again Dec 30).
     Ops, Dec 29: until it's approved, name, bank and figures show only when now.named is true (Scottie sent a named link).
     The NEXT card never shows a name or a bank, only the month. */
  var BANKS = { chase: ["Chase", "888-270-2127"], "chase-biz": ["Chase", "800-453-9719"], amex: ["American Express", "800-567-1083"], capone: ["Capital One", "800-625-7866"], citi: ["Citi", "866-606-2787"],
    atmos: ["Bank of America", "800-732-9194"], "atmos-biz": ["Bank of America", "800-892-3219"], bilt: ["Bilt", "855-353-3168"] };
  /* The rush delivery line isn't always the application line (both from Scottie's own FAQ pages). */
  var RUSH = { chase: "800-432-3117", capone: "800-903-9177" };
  function callIn(b, rush) { var k = BANKS[b], no = k && (rush && RUSH[b] || k[1]); return k ? "call " + k[0] + ' at <a class="mc-tel" href="tel:+1' + no.replace(/\D/g, "") + '">' + no + "</a>" : "call the bank"; }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  var TRACK = ["Apply", "Under review", "Approved", "Minimum spend", "Bonus points", "Next card"];
  var ATSTEP = { apply: 0, review: 1, denied: 1, approved: 2, spend: 3, close: 3, bonus: 4, done: 5, ready: 5 };
  var NX = { w: null, stage: "", ask: false, tell: "", msg: "", tier: "", wf: "" };
  function addMonths(o, n) { var m = o.m - 1 + n, y = o.y + Math.floor(m / 12); m = m % 12 + 1; return { y: y, m: m, d: Math.min(o.d || 1, daysIn(y, m)) }; }
  function until(s, t) { var d = parseOpened(s); return d && d.d ? { d: d, n: dayNum(d.y, d.m, d.d) - dayNum(t.y, t.m, t.d), txt: MONTHS[d.m - 1] + " " + d.d } : null; }
  /* Save a new answer and remember the one before it, so they can go back. */
  function setStep(x, st) {
    var a = [], o = x.step; if (o && o.key === st.key) for (; o; o = o.prev) a.push(o);
    x.step = st; for (var i = 0, c = st; i < a.length && i < 11; i++) { c.prev = JSON.parse(JSON.stringify(a[i])); delete c.prev.prev; c = c.prev; }
  }
  /* Take back the last answer. If it had added a bonus to their balance, take that out too, unless they changed the balance since. */
  function undoStep(x, t) {
    var o = x.step, y = nowOf(x, t); if (!o) return;
    if (o.added && o.base != null && y.n.points) (x.points || []).forEach(function (q) { if (q.program === y.n.program && q.balance === o.base + y.n.points) { q.balance = o.base; q.asOf = iso(t); } });
    if (o.prev) x.step = o.prev; else delete x.step;
  }
  function nowOf(w, t) {
    var n = w.ops && w.ops.now, m = w.step, out = null;
    if (n) out = { n: n, stage: n.stage, key: "now|" + (n.card || "") + "|" + (n.sent || "") };
    else {
      var e = active(w).filter(function (x) { return x.status === "min-spend" || x.status === "min-spend-almost"; })[0];
      if (e) {
        var o = parseOpened(e.opened), bn = e.bonus || {};
        out = { key: "card|" + e.id, stage: e.status === "min-spend" ? "spend" : "close", n: { card: shortName(cardFor(e).name), spend: bn.spend, months: bn.months, reward: bn.reward, deadline: o && o.d && bn.months ? iso(addMonths(o, bn.months)) : "" } };
      } else {
        var nc = w.ops && w.ops.nextCard, u = nc && nc.date ? until(nc.date, t) : null;
        out = u ? { key: "next|" + nc.date, stage: u.n > 0 ? "sched" : "due", n: nc, u: u } : { key: "none", stage: "none", n: {} };
      }
    }
    if (m && m.key === out.key && !(n && n.asOf && n.asOf > m.on)) { out.stage = m.stage; out.mine = m; if (m.until) out.until = m.until; }
    else if (n && n.until) out.until = n.until;
    if (out.stage === "pause") { var pu = out.until ? until(out.until, t) : null; if (pu && pu.n <= 0) out.stage = "back"; else out.pu = pu; }
    return out;
  }
  /* What's filled in, for the onboarding checklist */
  function infoOf(w, t) {
    var cs = active(w), p = prof(w), noDate = cs.filter(function (e) { return !e.opened; }).length, bal = (w.points || []).filter(function (x) { return x.balance != null; });
    var pre = !p.checked && cs.some(function (e) { return e.addedBy === "hrt"; });
    var L = [
      { go: "cards", ok: cs.length > 0, a: cs.length ? "My cards" : "Add the cards I have", b: cs.length ? cs.length + (cs.length === 1 ? " card" : " cards") + " added" : "Just the names, not the numbers. Every card you have open, even the ones you don&#39;t use." },
      { go: "cards", ok: cs.length > 0 && !noDate, a: cs.length && !noDate ? "When I got each card" : "Add when I got each card", b: cs.length && !noDate ? "All dates are in" : cs.length ? noDate + (noDate === 1 ? " card needs a date" : " cards need a date") + ". A month and year is fine." : "Banks count these dates when they decide." },
      { go: "bal", ok: bal.length > 0, a: bal.length ? "My points and miles" : "Add my points and miles", b: bal.length ? bal.length + (bal.length === 1 ? " balance" : " balances") + " in" : "So I know what you can book now, and what you still need." },
      { go: "spend", ok: !!p.spend, a: p.spend ? "My spend rate" : "Add my spend rate", b: p.spend ? lbl(SPEND, p.spend) + " per month" : "This decides which welcome bonuses you can reach." },
      { go: "goals", ok: !!p.where, a: p.where ? "My travel goals" : "Add my travel goals", b: p.where ? esc(p.where.length > 60 ? p.where.slice(0, 57) + "..." : p.where) : "Where you want to go decides which points you need." },
      { go: "goals", ok: !!p.home, a: p.home ? "My home airport" : "Add my home airport", b: p.home ? esc(p.home) : "So you see flights from where you live." }
    ];
    var done = L.filter(function (x) { return x.ok; }).length;
    return { list: L, done: done, all: L.length, pre: pre, empty: done === 0 };
  }
  function infoBox(I, lead) {
    var pct = Math.round(I.done / I.all * 100);
    var h = '<div class="mc-box' + (lead ? " mc-lead" : "") + '"><span class="mc-tag">' + (lead ? "Start here" : I.done === I.all ? "Almost done" : "Finish my info") + '</span><b class="mc-t">' +
      (I.pre ? "I filled in what I already know. Check it, and add the rest." : lead ? "Tell me what you have, and I&#39;ll take it from there" : "The more I know, the better your next card") + "</b>" +
      '<p class="mc-p">' + (I.pre ? "Fix anything that&#39;s wrong. Your cards and dates change over time, and you see them first." : "That&#39;s our deal: you keep your info up to date, and I do the coaching.") + "</p>" +
      '<div class="mc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + I.all + '" aria-valuenow="' + I.done + '" aria-label="My info"><i style="width:' + pct + '%"></i></div><span class="mc-sm">' + I.done + " of " + I.all + " done</span>";
    h += I.list.map(function (x) { return '<button type="button" class="mc-ck' + (x.ok ? " ok" : "") + '" data-mn="' + x.go + '"><i aria-hidden="true">' + (x.ok ? "&#10003;" : "") + "</i><span><b>" + x.a + "</b><small>" + x.b + "</small></span><em>" + (x.ok ? "Change" : "Add") + " &rsaquo;</em></button>"; }).join("");
    if (I.pre) h += '<div class="mc-btns"><button type="button" class="mc-b" data-nx="checked">It all looks right</button></div>';
    else if (I.done < I.all) h += '<p class="mc-sm" style="margin-top:8px">Short on time? Add one thing today. I can still recommend cards without it, but I&#39;m guessing at the parts I can&#39;t see.</p>';
    return h + "</div>";
  }
  function canBack(X) { return !!(X.mine || NX.tree || NX.ask || NX.den); }
  function stageBox(X, w, t) {
    var n0 = X.n || {}, hide = /^(apply|review|denied)$/.test(X.stage) && n0.named !== true && X.key.indexOf("now|") === 0, n = hide ? { applyUrl: "" } : n0, card = n.card ? esc(n.card) : "your new card", bk = BANKS[n.bank], st = X.stage;
    var tag = "", title = "", body = "", list = [], facts = [], main = "", btns = [], next = "", foot = "", tone = "", flow = 0, link = "", box = "";
    var pts = n.points ? fmtNum(n.points) + " points" : n.reward ? esc(n.reward) : "your welcome bonus", dl = n.deadline ? until(n.deadline, t) : null;
    var B = function (k, l) { btns.push([k, l]); }, bank = callIn(n.bank);
    var spendFacts = function () { if (n.spend) facts.push(["Minimum required spend", money(n.spend)]); if (dl) facts.push(["By about", dl.txt]); else if (n.months) facts.push(["Within", n.months + " months"]); if (n.points || n.reward) facts.push(["To earn", pts]); };
    if (st === "apply") {
      tag = "Action needed now"; tone = "hot"; title = "Apply for " + (n.card ? "the " + card : "the card I sent you");
      body = n.applyUrl ? "I picked this card for you. Use my link, then come back and let me know if it was approved, under review, or denied." : "I texted you the link and the steps. Follow them, then come back and let me know if it was approved, under review, or denied.";
      spendFacts();
      main = n.applyUrl ? '<a class="h2-cta mc-main" href="' + esc(n.applyUrl) + '" target="_blank" rel="noopener sponsored">Open my application link &rsaquo;</a>' : '<a class="h2-cta mc-main" href="' + sms("Hi Scottie, can you send me my application link and steps again?") + '">Message Scottie to send it again</a>';
      foot = n.applyUrl ? "HRT earns a commission from the bank if you&#39;re approved through this link. There&#39;s no extra cost to you, and it&#39;s how the coaching stays free." : "";
      flow = 1;
    } else if (st === "review") {
      tag = "Waiting on the bank"; title = "Your application for " + (n.card ? "the " + card : "your new card") + " is under review";
      link = "review"; body = "This is common, and it isn&#39;t a denial. If the bank doesn&#39;t decide immediately after you submit your application, most will decide in 7 to 10 days. If it&#39;s been longer than 10 days, " + bank + " and ask for a decision. Don&#39;t wait for them to call you. If the bank needs additional information and doesn&#39;t hear from you, it will likely close your application 30 days after you applied. Once that happens, there&#39;s nothing that can be done to bring it back.";
      flow = 1;
    } else if (st === "approved") {
      tag = "You&#39;re approved!"; tone = "good"; title = (n.card ? "Your " + card : "Your new card") + " is on its way";
      link = "rush"; body = "It usually takes 7 to 10 days. Want it sooner? " + cap(callIn(n.bank, 1)) + " and ask for rush delivery. It&#39;s often free.";
      spendFacts();
      list = ["Set up your online account and turn on autopay for the full statement balance.", "When the card comes, activate it and use it for all your regular spending: groceries, gas, and bills.", "Your time to earn the bonus started the day you were approved, not the day the card arrives."];
      B("spend", "My card has arrived"); B("help", "I need help");
      next = "Switch your spending to this card, so you reach the minimum spend on time.";
    } else if (st === "spend" || st === "close") {
      var late = dl && dl.n < 0;
      tag = late ? "Check this today" : st === "close" ? "Almost there" : "Earning your bonus"; tone = late || (dl && dl.n <= 14) ? "hot" : "";
      title = late ? "Did you reach your minimum spend?" : n.spend && dl ? "Spend " + money(n.spend) + " by about " + dl.txt + " to earn " + pts : n.spend && n.months ? "Spend " + money(n.spend) + " in " + n.months + " months to earn " + pts : "Put your regular spending on " + (n.card ? "your " + card : "your new card");
      body = late ? "Your date was about " + dl.txt + ". If you made it, your bonus is coming. If you&#39;re not sure, check your bank&#39;s app and tell me." : (n.card ? "Use your " + card + " for everything you already buy" : "Use your new card for everything you already buy") + ". Your bank&#39;s app shows exactly how much you have left.";
      spendFacts(); if (dl && dl.n >= 0) facts.push(["Time left", dl.n <= 1 ? "Almost none" : dl.n < 21 ? "About " + dl.n + " days" : "About " + Math.round(dl.n / 7) + " weeks"]);
      if (!late) { link = "prepay"; } if (!late) list = ["Annual fees, cash advances, and balance transfers don&#39;t count.", "Refunds take away from your total, so go a little over."];
      B("bonus", "I hit my minimum spend"); B("close", "I&#39;m close"); B("track", "I&#39;m on track"); B("help", "I need help getting there");
      next = "As soon as you hit it, tap “I hit my minimum spend.” That tells me it&#39;s time to look at the next card, yours or your spouse&#39;s.";
    } else if (st === "bonus") {
      tag = "Nice work!"; tone = "good"; title = "You hit your minimum spend!";
      body = "I got your message, and I&#39;m looking at " + nextWho(w) + ". I&#39;ll text you when it&#39;s time.";
      list = [(pts === "your welcome bonus" ? "Your welcome bonus usually posts" : "Your " + pts + " usually post") + " after your next statement closes. Some banks take longer. You don&#39;t have to tell me when it does.", "Keep the card open, and keep paying the full balance.", "You can start using your other cards again. Build My Points shows the best one for each purchase."];
      B("askpause", "I want to pause"); B("help", "I have a question");
      next = "I&#39;ll text you when it&#39;s time for the next card. Every now and then, I&#39;ll remind you to update your points balances.";
    } else if (st === "done") {
      tag = "Bonus earned"; tone = "good"; title = "You earned your welcome bonus. What&#39;s next?";
      body = "First, update your points balance so you can see what you can book. Then tell me how you want to go on.";
      if (bump(w, X)) body = "Your points went up. Check your new balance below, then tell me how you want to go on.";
      else if (!(X.mine && (X.mine.added || X.mine.base != null))) main = '<button type="button" class="h2-cta mc-main" data-mn="bal">Update my points and miles &rsaquo;</button>';
      else body = "Tell me how you want to go on.";
      B("ready", "I&#39;m ready for my next card"); B("askpause", "I want to pause"); B("trip", "I want to use my points");
      next = "I&#39;ll look at your dates and tell you when it&#39;s time to apply again.";
    } else if (st === "denied") {
      tag = "Let&#39;s work on this"; tone = "hot"; title = "Denied isn&#39;t always the final answer"; 
      if (X.mine && X.mine.plan === "told") { tag = "I&#39;m on it"; tone = ""; }
      link = "denied"; flow = 1; body = "It happens to people with great credit too. Here&#39;s what to do, one step at a time.";
    } else if (st === "sched") {
      tag = "Nothing to do right now"; title = "Nothing to apply for yet. Your next card comes around " + MONTHS[X.u.d.m - 1] + ".";  if (n.bonusPts) facts.push(["Bonus we&#39;re aiming for", fmtNum(n.bonusPts) + " points"]);
      body = n.why ? esc(n.why) : "I&#39;m spacing out your applications, so the bank is more likely to say yes and you can still get the full welcome bonus.";
      list = ["Please don&#39;t apply for any other card before then.", "Tell me first if you&#39;re planning a home or car loan."];
      B("changed", "Something changed"); B("askpause", "I want to pause");
      next = "I&#39;ll text you the link and the steps when it&#39;s time. It&#39;ll show up here too.";
    } else if (st === "pause") {
      tag = "On pause"; title = X.pu ? "Your cards are on pause until " + X.pu.txt : "Your cards are on pause"; body = "Take the time you need. There&#39;s nothing to apply for."; list = ["Keep paying your full balances.", "Your annual fees and credits still count down, so check the list below."];
      B("ready", "I&#39;m ready sooner"); next = X.pu ? "On " + X.pu.txt + ", this page will ask if you&#39;re ready." : "Tell me when you&#39;re ready.";
    } else if (st === "ready") {
      tag = "You&#39;re ready"; tone = "good"; title = "I&#39;m checking your timing"; body = "I look at your cards, your spend rate, your current point balances, and your travel goals.";
      main = '<a class="h2-cta mc-main" href="' + sms("Hi Scottie, I'm ready for my next card.") + '">Message Scottie: I&#39;m ready</a>'; B("askpause", "I want to pause instead");
      next = "Your next card and the date to apply will show up here.";
    } else { /* due, back, none */
      tag = st === "due" ? "It&#39;s time" : st === "back" ? "Welcome back" : "Your next step"; tone = st === "due" ? "hot" : "";
      title = st === "due" ? "You can apply for your next card now" : st === "back" ? "Your pause is over. Ready for your next card?" : "Ready for your next card?";
      body = st === "due" ? "Tell me you&#39;re ready, and I&#39;ll send your link and the steps." : "Tell me you&#39;re ready, and I&#39;ll look at your timing and pick the card that fits you.";
      if (st === "due" && n.applyUrl) { body = "Your date is here. Use my link to apply."; main = '<a class="h2-cta mc-main" href="' + esc(n.applyUrl) + '" target="_blank" rel="noopener sponsored">Open my application link &rsaquo;</a>'; foot = "HRT earns a commission from the bank if you&#39;re approved through this link. There&#39;s no extra cost to you, and it&#39;s how the coaching stays free."; B("approved", "I was approved"); B("review", "It&#39;s under review"); B("denied", "I was denied"); }
      else B("ready", "I&#39;m ready for my next card");
      B("askpause", "I want to pause"); next = "We go one card at a time, and only when the timing is good for you.";
    }
    var at = ATSTEP[st], ul = list.length ? '<ul class="mc-ul">' + list.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : "";
    var h = '<div class="mc-now ' + tone + '"><div class="mc-top"><span class="mc-tag">' + tag + "</span>" + (canBack(X) ? '<button type="button" class="mc-back" data-nx="back">&lsaquo; Go back</button>' : "") + '</div><b class="mc-t">' + title + '</b><p class="mc-p">' + body + "</p>" + (link ? faq(link) : "");
    var tell = NX.tell ? '<div class="mc-tell" role="status"><span>Saved, but it didn&#39;t reach me.</span><a class="mc-b on" data-nx="told" href="' + sms(NX.tell) + '">Text me instead</a></div>' :
      NX.msg ? '<div class="mc-tell" role="status"><span>' + NX.msg + "</span></div>" : "";
    var more = '<button type="button" class="mc-more" data-nx="more" aria-expanded="' + !!NX.more + '">' + (NX.more ? "Hide" : flow ? "Show me what comes after that" : at != null ? "Show me the whole path" : "Show me the details") + ' <span aria-hidden="true">' + (NX.more ? "&#9650;" : "&#9660;") + "</span></button>";
    if (flow) {
      h += tell;
      h += flowHTML(X, st, n, w, t, main, foot);
      if (!NX.tree) {
        if (btns.length) h += '<div class="mc-ask"><div class="mc-btns">' + btns.map(function (x) { return '<button type="button" class="mc-b" data-nx="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>";
        if (st !== "denied") h += more; if (NX.more && ul) h += '<div style="margin-top:12px">' + ul + "</div>";
      }
      return h + "</div>";
    }
    h += main ? '<div class="mc-act">' + main + "</div>" : "";
    if (foot) h += '<p class="mc-foot">' + foot + "</p>";
    h += tell + box;
    if (NX.ask) h += '<div class="mc-ask"><b>No problem. When should I check back?</b>' + howLong() + "</div>";
    else h += '<div class="mc-ask"><b>' + (at != null && at < 5 ? "What&#39;s happening with this card?" : "What do you want to do?") + '</b><div class="mc-btns">' + btns.map(function (x) { return '<button type="button" class="mc-b" data-nx="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>";
    h += more;
    if (NX.more) {
      if (facts.length && at == null) h += '<div class="mc-facts" style="margin-top:12px">' + facts.map(function (f) { return "<div><small>" + f[0] + "</small><b>" + f[1] + "</b></div>"; }).join("") + "</div>";
      h += ul ? '<div style="margin-top:12px">' + ul + "</div>" : "";
      h += at != null ? flowHTML(X, st, n, w, t, "", "") : '<p class="mc-next"><b>What happens next:</b> ' + next + "</p>";
    }
    return h + "</div>";
  }
  /* The path as a flowchart. While they're applying or waiting, the bank's three answers are buttons. */
  function flowHTML(X, st, n, w, t, main, foot) {
    var ap = st === "apply", live = ap || st === "review" || st === "denied", at = ATSTEP[st], V = '<i class="fl-v" aria-hidden="true"></i>', bank = callIn(n.bank), recon = n.bank !== "capone";
    var N = function (a, b, step) { return '<div class="fl-n' + (at > step ? " ok" : at === step ? " on" : "") + '"' + (at === step ? ' aria-current="step"' : "") + "><b>" + (at > step ? "&#10003; " : "") + a + "</b>" + (b ? "<small>" + b + "</small>" : "") + "</div>"; };
    var P = function (a, b, on) { return '<div class="fl-n' + (on ? " on" : "") + '"><b>' + a + "</b>" + (b ? "<small>" + b + "</small>" : "") + "</div>"; };
    var R = function (k, a, b, on, no, act) { var c = "fl-r " + k + (on ? " on" : "") + (k === "approved" && at > 2 ? " ok" : "") + (no ? " off" : ""), x = "<b>" + (k === "approved" && at > 2 ? "&#10003; " : "") + a + "</b><small>" + b + "</small>"; return '<div class="fl-c">' + (live && (act || !on) ? '<button type="button" class="' + c + '" data-nx="' + (act || k) + '">' + x + "</button>" : '<div class="' + c + '"' + (on ? ' aria-current="step"' : "") + ">" + x + "</div>") + "</div>"; };
    var nc = w.ops && w.ops.nextCard, u = nc && nc.date ? until(nc.date, t) : null, dl = n.deadline ? until(n.deadline, t) : null;
    var spend = n.spend ? "Spend " + money(n.spend) + (dl ? " by about " + dl.txt : n.months ? " in " + n.months + " months" : "") : "Reach the minimum required spend";
    var good = N(spend, n.spend ? "Your minimum required spend" + (at === 3 && dl && dl.n > 1 ? ". About " + (dl.n < 21 ? dl.n + " days" : Math.round(dl.n / 7) + " weeks") + " left" : "") : "Scottie texts you the amount and the date", 3) + V +
      N("You&#39;ve earned " + (n.points ? fmtNum(n.points) + " points" : n.reward ? esc(n.reward) : "your welcome bonus"), at < 4 ? "That&#39;s your welcome bonus, once you finish your minimum spend" : "Your welcome bonus", 4) + V + N("Wait a little while", "Patience and proper timing help the bank say yes next time", 4.5) + V +
      N("Scottie picks your next card", u && u.n > 0 ? "Around " + MONTHS[u.d.m - 1] : "He will text you when the time is right", 5);
    var bad = P("Find the reason", "The bank has to tell you why") + V + (recon ? P(cap(bank), "Ask them to take a second look") + V : "") + P("Still denied? Send Scottie the reason") + V + P("Scottie will send you a Plan B");
    var h = '<div class="fl" role="group" aria-label="What happens with this card">';
    if (ap) {
      var back = X.mine && X.mine.plan && X.mine.until ? until(X.mine.until, t) : null, said = back && back.n >= 0 ? "Scottie checks back " + MON[back.d.m - 1] + " " + back.d.d : "Tell me what&#39;s up";
      h += '<div class="fl-n on fl-top"><b>Fill out and send your application</b>' + main + (foot ? "<small>" + foot + "</small>" : "") + "</div>" + V + '<p class="fl-cap">After you apply, the bank tells you right away if you were approved, denied, or under review. <b>Then tap what happened:</b></p><div class="fl-3 fl-4">' +
        R("approved", "Approved", "You got the card") + R("review", "Under review", "Usually 7 to 10 days") + R("denied", "Denied", "Might be fixable") +
        '<div class="fl-c"><button type="button" class="fl-r later' + (NX.tree ? " on" : "") + '" data-nx="' + (NX.tree ? "untree" : "tree") + '" data-v="when" aria-expanded="' + !!NX.tree + '"><b>I haven&#39;t applied yet</b><small>' + said + "</small></button></div></div>";
      if (NX.tree) h += tree(main, w, t);
      else if (NX.more) h += '<div class="fl-low fl-cols"><div class="fl-x"><b class="fl-h">If you&#39;re approved</b>' + V + good + '</div><div class="fl-x"><b class="fl-h">If it&#39;s under review</b>' + V + P("Wait 7 to 10 days") + V + P("No answer? " + cap(bank)) + V + P("Get the bank&#39;s decision", "Approved or denied") + '</div><div class="fl-x"><b class="fl-h">If you&#39;re denied</b>' + V + bad + '</div><div class="fl-x"><b class="fl-h">If you haven&#39;t applied yet</b>' + V + P("Tell Scottie what&#39;s in the way") + V + P("Scottie adjusts his reminders to fit your timetable") + V + P("Apply when you&#39;re ready") + "</div></div>";
    } else if (st === "review") {
      h += N("You applied", "", 0) + V + P("Under review", "You&#39;re here", 1) + V + P("Wait 7 to 10 days", "Don&#39;t apply for another card yet. If the bank calls or emails to ask for additional information, answer right away.") + V +
        P("No answer after 10 days? " + cap(bank), "Ask if they need additional information, and ask for a decision. If the phone system asks for your Social Security number, press 0 to reach a person faster.") + V +
        '<p class="fl-cap"><b>Tap the bank&#39;s decision when you get it:</b></p><div class="fl-3 fl-2">' + R("approved", "Approved", "You got the card") + R("denied", "Denied", "Might be fixable") + "</div>";
      if (NX.more) h += '<div class="fl-low fl-cols fl-2"><div class="fl-x">' + V + good + '</div><div class="fl-x">' + V + bad + "</div></div>";
    } else if (st === "denied") {
      var told = X.mine && X.mine.plan === "told", den = NX.den || told;
      h += P("Denied", "You&#39;re here", 1) + V + P("Don&#39;t apply again yet", "Another application right now can make it harder to get approved") + V +
        P("Find the reason", "It&#39;s on the bank&#39;s web page that comes up right after you apply, or it&#39;s in your email, or it&#39;s in a letter that comes 7 to 10 days later.") + V +
        (recon ? '<div class="fl-n"><b>' + cap(bank) + "</b><small>Ask for the reconsideration team. They can take a second look.</small>" + faq("recon") + "</div>" + V : "") +
        '<p class="fl-cap"><b>' + (recon ? "Then tap what the bank said:" : "Then tap one:") + '</b></p><div class="fl-3 fl-2">' + R("approved", recon ? "They changed it to approved" : "They approved it after all", "You got the card") + R("denied", "Still denied", "Send Scottie the reason", den, 0, "still2") + "</div>";
      if (den) h += '<i class="fl-el r half" aria-hidden="true"></i>' + V + (told ? P("&#10003; You sent Scottie the reason") : '<div class="fl-n fl-opt">' + msgBox("Send me the reason the bank gave you.", "why", "Type the reason, or add a photo of the letter") + "</div>") + V + P("Scottie will send you a Plan B", "One denial doesn&#39;t end your card plan", told);
    } else {
      h += N("You applied", "", 0) + V + '<p class="fl-cap">The bank&#39;s answer</p><div class="fl-3">' + R("approved", "Approved", "You got the card", at === 2, at < 2) + R("review", "Under review", "Usually 7 to 10 days", 0, 1) + R("denied", "Denied", "Might be fixable", 0, 1) + "</div>" + V + good;
    }
    return h + "</div>";
  }
  /* "I haven't applied yet" (Dec 30, Scottie): a flowchart. Pick what's going on, get an answer that helps, and end back at
     the application link. No link at the end when waiting is the right call, or when they went their own way.
     Every "check back" uses the same choices (TIMES). Message boxes are always open, never behind a button.
     STALL = pause reasons: [label, answer, the text we start for them, 1 = steer back to the link, FAQ]. "Something's in the way" is only an open box. */
  var TIMES = [["1w", "1 week"], ["1m", "1 month"], ["3m", "3 months"]]; /* plus an open box for any other timetable (Scottie, Dec 30) */
  function timeTo(t, k) { return k === "1w" ? addDays(t, 7) : addMonths(t, parseInt(k, 10)); }
  /* Tap to open the answer right here. The full FAQ page is one more tap. [page, title, short answer] */
  var FAQ = {
    score: ["hard-inquiries-and-credit-score", "How a new card affects your credit score", "A new application often drops your score by around 5 points, and it usually comes back in about 3 months. Over time, most members see their scores go up. If you&#39;re getting a home or car loan soon, wait until it closes before you apply for a card."],
    pay: ["paying-balances", "The best way to pay your cards", "Set autopay to pay the full statement balance by the due date. You&#39;ll pay no interest. If you can&#39;t pay it all right now, pay as much as you can, and hold off on new cards until you&#39;re back to paying in full."],
    over: ["will-this-be-overwhelming", "Will this be too much to manage?", "No. Your main job is to fill out the applications I send you. I keep track of the timing, the minimum spend, and the annual fees, and I text you when there&#39;s something to do."],
    prepay: ["prepay-tactics", "How to reach your minimum spend without spending extra", "Pay for things now that you would pay for soon anyway: utilities, insurance, or gift cards for stores you already shop at, like Foodland or Costco. Don&#39;t buy things you don&#39;t need just for the points."],
    denied: ["application-denied", "What a denial means", "A denial doesn&#39;t keep you from getting other cards, and it doesn&#39;t hurt your credit score any more than applying did. Banks often deny people because they opened a lot of cards lately, or because they already have a lot of credit with that bank."],
    recon: ["reconsideration-lines", "What to say when you call", "Call within a few days, and have the bank&#39;s reason, your income, and your employer ready. Say you applied, you were denied, and you&#39;d love for them to take another look. Be polite and honest. If they say you have too much credit with them, offer to move some of it from a card you already have."],
    review: ["application-under-review", "What &ldquo;under review&rdquo; means", "The bank&#39;s computer didn&#39;t decide right away, so your application is getting a closer look. It happens to a lot of people. If you call and they say you were denied, ask them to transfer you to the reconsideration team before you hang up."],
    rush: ["rush-delivery", "What to say when you call", "Say you were just approved, and ask if they can rush your card at no charge. If you have a trip coming up, tell them. On the same call, ask if you can get your card number now, so you can start using it on your phone before the card comes."]
  };
  function faq(k) { var f = FAQ[k]; return f ? '<details class="mc-faq"><summary><i aria-hidden="true">i</i>' + f[1] + "</summary><p>" + f[2] + '</p><a href="https://www.hawaiirewardtravel.com/faq/' + f[0] + '" target="_blank" rel="noopener">Read the full answer &rsaquo;</a></details>' : ""; }
  var STALL = {
    loan: ["I&#39;m applying for a loan", "Good call to wait. A new card can affect a home or car loan.", "I'm applying for a loan, so", 0, "score"],
    paying: ["I&#39;m paying down my cards first", "Smart. Points are never worth paying interest.", "I'm paying down my cards first, so", 0, "pay"],
    over: ["I&#39;m overwhelmed with cards", "", "I'm overwhelmed with cards, so", 1, "over"],
    redeem: ["I don&#39;t know how to use my points", "A lot of people feel that way. Let&#39;s get you a little more comfortable with redeeming your points before you decide on your next card.", "I don't know how to use my points yet, so", 1],
    another: ["I got a different card", "My coaching works only when we choose each card together. Please let me know how we should approach moving forward.", ""],
    any: ["I just need a break", "Take the time you need.", ""]
  };
  /* "I'm overwhelmed" (Scottie, Dec 30): the dashboard IS the answer. Shows their own next fee and his pick when we know them. */
  function calm(w, t) {
    var f = nextFee(w, t), rec = f && REC[f.e.status], c = active(w).length, li = function (a, b) { return "<li><b>" + a + "</b> " + b + "</li>"; };
    return '<b class="mc-q">You don&#39;t have to keep track of it all. That&#39;s what this dashboard is for.</b><ul class="mc-ul mc-calm">'
      + li("All your cards in one place.", "My Stuff shows " + (c > 1 ? "your " + c + " cards" : "your cards") + " and when you got each one.")
      + li("No surprises on annual fees.", "You&#39;ll clearly see when each annual fee is due, and you&#39;ll get an alert too. I&#39;ll tell you if I recommend keeping the card, downgrading it, or canceling it. This is what coaching is all about." + (f && cardFor(f.e) ? " <span class=\"mc-you\">Your next annual fee: " + nick(f.e) + ", " + money(cardFor(f.e).fee) + ", posts " + monDay(f.f) + "." + (rec ? " I recommend " + DOING[f.e.status] + "." : "") + "</span>" : ""))
      + li("One card at a time.", "You never have to figure out which card is next, or when to apply. I do that.")
      + li("Your credits and perks.", "My Stuff lists what your cards come with, and the most valuable ones are at the top.")
      + li("How to use your points.", "Redeem My Points shows you how, step by step, so the points you build turn into real trips.")
      + '</ul><div class="mc-btns">' + mbtn("cards", "Show me my cards") + mbtn("fee", "Show my annual fees") + mbtn("points", "Show me how to use my points") + "</div>";
  }
  /* A box to type (or talk) in, with a photo if they want. It goes to Scottie's inbox: functions/api/inbox.js. */
  function msgBox(label, key, hint) {
    var k = key || "tree", pic = (NX.pics || {})[k]; NX.n = NX.n || {};
    return '<div class="mc-msg" data-box="' + k + '">' + (label ? "<b>" + label + "</b>" : "") + '<textarea data-nt="note:' + k + '" data-clip="' + k + '" rows="3" maxlength="1500" aria-label="' + (label || "Message to Scottie") + '" placeholder="' + (hint || "Type or talk") + '" class="mc-ta">' + esc(NX.n[k] || "") + "</textarea>" +
      (pic ? '<div class="mc-pic"><img src="' + pic + '" alt="The photo you added"><button type="button" class="mc-x" data-nx="nopic" data-v="' + k + '">Remove photo</button></div>' : "") +
      '<div class="mc-btns"><button type="button" class="mc-b on" data-nx="send" data-v="' + k + '">Send to Scottie</button><label class="mc-b mc-add">' + (pic ? "Change photo" : "Add a photo") + '<input type="file" accept="image/*" data-pic="' + k + '"></label></div>' + (pic || k === "why" ? '<span class="mc-sm">Cover up any card, account, or Social Security numbers first.</span>' : "") + (NX.noteMsg && NX.noteAt === k ? '<span class="mc-sm mc-st" role="status">' + NX.noteMsg + "</span>" : "") + "</div>";
  }
  /* ---------- the inbox ---------- */
  function api(q, body) {
    var tk = ""; try { var ms = window.$memberstackDom; tk = (ms && ms.getMemberCookie && ms.getMemberCookie()) || ""; } catch (e) {}
    if (!tk) return Promise.reject(new Error("signed_out"));
    return fetch("/api/inbox" + (q || ""), { method: body ? "POST" : "GET", headers: { "content-type": "application/json", authorization: "Bearer " + tk }, body: body ? JSON.stringify(body) : undefined }).then(function (r) { if (!r.ok) throw new Error("http_" + r.status); return q && q.indexOf("?photo=") === 0 ? r.blob() : r.json(); });
  }
  function isSmp() { var el = document.getElementById("hrtMyNext"); return !el || el.getAttribute("data-sample") === "1"; }
  function redo() { ["hrtMyNext", "hrtNow"].forEach(function (i) { var el = document.getElementById(i); if (el) paintNext(el); }); }
  function post(m) { /* the preview has no login, so there it only looks sent */
    var show = function (d) { (NX.th = NX.th || []).push({ at: d && d.at || new Date().getTime(), from: "m", kind: m.kind, text: m.text, about: m.about, photo: d && d.photo, pic: d && d.photo ? "" : m.photo }); };
    return isSmp() ? Promise.resolve().then(function () { show(); return {}; }) : api("", m).then(function (d) { show(d); if (d.answer) NX.th.push({ at: d.at + 1, from: "a", kind: "message", text: d.answer }); return d; });
  }
  function getInbox() {
    if (NX.got || isSmp()) return; NX.got = 1;
    api("").then(function (d) { NX.th = (d.messages || []); NX.staff = !!d.staff; NX.ppl = d.people || []; redo(); }, function () {});
  }
  function when(ms) { var d = new Date(ms), h = d.getHours(), m = d.getMinutes(); return MON[d.getMonth()] + " " + d.getDate() + ", " + (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM"); }
  var OOPS = "I tapped the wrong button. Never mind my last update.";
  function thread(list, me) {
    var keep = []; /* a taken-back tap disappears along with the tap it takes back */
    list.forEach(function (m) { if (m.kind === "status" && m.text === OOPS) { for (var i = keep.length - 1; i >= 0; i--) if (keep[i].kind === "status") { keep.splice(i, 1); return; } } else keep.push(m); });
    list = keep.filter(function (m) { return m.kind !== "done" && (me !== "m" || m.kind !== "status"); }); /* members see their messages, not every tap */
    return list.length ? '<ol class="mc-th">' + list.slice(-20).map(function (m) {
      var own = me === "m" ? m.from === "m" : m.from !== "m", src = m.pic || (NX.ph || {})[m.photo];
      return '<li class="' + (own ? "me" : "") + '"><small>' + (m.from === "a" ? "Ask Scottie AI" : m.from === "s" ? (me === "m" ? "Scottie" : "You") : own ? "You" : "Member") + ", " + when(m.at) + "</small>" + (m.about ? "<i>" + esc(m.about) + "</i>" : "") + (m.text ? "<span>" + esc(m.text) + "</span>" : "") + (src ? '<img src="' + src + '" alt="Photo">' : m.photo ? '<button type="button" class="mc-x" data-nx="photo" data-v="' + esc(m.photo) + '">Show the photo</button>' : "") + "</li>";
    }).join("") + "</ol>" : "";
  }
  function inboxBox() {
    getInbox();
    var last = (NX.th || []).filter(function (m) { return m.kind !== "status"; }).slice(-1)[0];
    if (!NX.staff) return cbox("Message Scottie", "", "", "Got any questions for me?", "", thread(NX.th || [], "m") + (last && last.from === "a" ? '<div class="mc-btns" style="margin-top:10px"><button type="button" class="mc-b" data-nx="human">Send this to Scottie too</button></div>' : "") + msgBox("", "ask", "Type or talk"));
    var wait = (NX.ppl || []).filter(function (p) { return p.wait; }).length, w = NX.wi;
    if (w) return cbox("My inbox", "", "Only you can see this", esc(w.name || "Member"), "", '<button type="button" class="mc-x" data-nx="inback">&lsaquo; Everyone</button>' + (w.list ? thread(w.list, "s") : '<p class="mc-p">Loading...</p>') +
      '<div class="mc-msg"><textarea data-nt="note:reply" rows="3" maxlength="1500" aria-label="Your answer" placeholder="Type or talk" class="mc-ta">' + esc((NX.n || {}).reply || "") + '</textarea><div class="mc-btns"><button type="button" class="mc-b on" data-nx="reply">Send my answer</button><button type="button" class="mc-b" data-nx="indone">No answer needed</button></div>' + (NX.inMsg ? '<span class="mc-sm mc-st" role="status">' + NX.inMsg + "</span>" : "") + "</div>");
    return cbox("My inbox", wait ? "hot" : "", wait ? wait + " waiting for you" : "All caught up", "Messages from members", "Only you can see this.", (NX.ppl || []).length ? NX.ppl.map(function (p) {
      return '<button type="button" class="mc-ck' + (p.wait ? "" : " ok") + '" data-nx="inopen" data-v="' + esc(p.id) + '"><i aria-hidden="true">' + (p.wait ? "" : "&#10003;") + "</i><span><b>" + esc(p.name || "Member") + "</b><small>" + (p.mine ? "You: " : "") + esc(p.last) + "</small></span><em>" + when(p.at) + "</em></button>"; }).join("") : '<p class="mc-p">Nothing yet.</p>');
  }
  /* Any picture becomes a smaller JPEG, which also drops the location and other hidden details. */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"), q = 0.8, d;
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        do { d = c.toDataURL("image/jpeg", q); q -= 0.15; } while (d.length > 1900000 && q > 0.2); ok(d);
      };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error("picture")); }; im.src = u;
    });
  }
  function otherTime(key) { return msgBox("Other? Tell me your timetable.", key, "Like: after our trip in May"); }
  function timeRow(act, extra) { return '<div class="mc-btns">' + TIMES.map(function (x) { return '<button type="button" class="mc-b" data-nx="' + act + '" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") + (extra || "") + "</div>"; }
  function howLong() { return otherTimeRow(); }
  function otherTimeRow() { return timeRow("pause", '<button type="button" class="mc-x" data-nx="noask">Never mind</button>') + otherTime("pause"); }
  function tree(main, w, t) {
    var k = NX.tree, V = '<i class="fl-v" aria-hidden="true"></i>', leaf = STALL[k], br = /^soon/.test(k) ? "soon" : /^pause/.test(k) || STALL[k] ? "pause" : k === "other" ? "other" : "";
    var C = function (v, a, b) { return '<div class="fl-c"><button type="button" class="fl-r plain' + (br === v ? " on" : "") + '" data-nx="tree" data-v="' + v + '" aria-pressed="' + (br === v) + '"><b>' + a + "</b><small>" + b + "</small></button></div>"; };
    var P = function (list) { return Object.keys(list).map(function (x) { return '<button type="button" class="mc-b" data-nx="tree" data-v="' + x + '">' + list[x][0] + "</button>"; }).join(""); };
    var CHK = "<b>When should I check back?</b>";
    var h = '<i class="fl-el" aria-hidden="true"></i>' + V + '<div class="fl-n on"><b>What&#39;s going on?</b></div>' + V.replace("fl-v", "fl-v fl-nt") + '<div class="fl-3">' + C("soon", "Been busy, need more time", "I plan to apply") + C("pause", "I need to pause", "I can&#39;t apply right now") + C("other", "Something&#39;s in the way", "Message Scottie") + "</div>";
    if (!br) return h;
    h += (br === "pause" ? "" : '<i class="fl-el ' + (br === "soon" ? "l" : "r") + '" aria-hidden="true"></i>') + V;
    if (br === "soon") return h + '<div class="fl-n fl-opt">' + CHK + timeRow("plan") + otherTime() + "</div>" + V + '<div class="fl-n fl-back"><b>Got a few minutes now?</b>' + main + "</div>";
    if (br === "other") return h + '<div class="fl-n fl-opt">' + msgBox("Wassup?") + "</div>";
    if (!leaf) return h + '<div class="fl-n fl-opt"><p>That&#39;s okay. What&#39;s the reason?</p><div class="mc-btns">' + P(STALL) + "</div>" + msgBox("Or share with me what you&#39;re thinking") + "</div>";
    h += '<div class="fl-n on"><b>' + leaf[0] + '</b><button type="button" class="mc-x" data-nx="tree" data-v="' + br + '">Pick a different reason</button></div>' + V + '<div class="fl-n fl-opt">';
    if (k === "another") h += msgBox(leaf[1]);
    else {
      h += (k === "over" ? calm(w, t) : "<p>" + leaf[1] + "</p>") + faq(leaf[4]);
      if (k === "redeem") h += '<div class="mc-btns">' + mbtn("points", "Show me how to use my points", 1) + "</div>";
      h += '<div class="fl-or">' + (k === "over" ? "<b>Still want a break? When should I check back?</b>" : CHK) + timeRow("pause") + "</div>" + otherTime();
    }
    return h + "</div>" + (leaf[3] ? V + '<div class="fl-n fl-back"><b>Ready to get back on track?</b>' + main + "</div>" : "");
  }
  function nextFee(w, t) { return active(w).map(function (e) { return { e: e, f: feeOf(e, t) }; }).filter(function (x) { return x.f; }).sort(function (a, b) { return a.f.days - b.f.days; })[0]; }
  function usdCredits(t) { return creditsAll(t).timed.filter(function (x) { return x.b.unit === "usd" && x.b.amount > 0 && !x.p.bonus; }); }
  function balAge(w, t) { var o = null; (w.points || []).forEach(function (x) { if (x.balance == null) return; var g = agoDays(x.asOf, t); if (g == null) g = 999; if (o == null || g < o) o = g; }); return o; }
  /* One box per kind of coaching, each with its own header tag */
  function cbox(kind, tone, tag, title, body, inner) {
    return '<section class="mc-box mc-sec ' + tone + '" aria-label="' + kind + '"><div class="mc-hd"><i class="mc-lab">' + kind + "</i>" + (tag ? '<span class="mc-tag">' + tag + "</span>" : "") + '</div><b class="mc-t">' + title + "</b>" + (body ? '<p class="mc-p">' + body + "</p>" : "") + (inner || "") + "</section>";
  }
  function mbtn(go, l, on) { return '<button type="button" class="mc-b' + (on ? " on" : "") + '" data-mn="' + go + '">' + l + "</button>"; }
  function boxes(w, X, I, t) {
    var h = "", cred = "", has = active(w).length > 0, B = function (x) { return '<div class="mc-btns">' + x + "</div>"; };
    if (has) {
      var f = nextFee(w, t), st = f ? f.e.status : "", rec = f && REC[st], keep = /^keep/.test(st);
      if (!f) h += cbox("My annual fees", "", "Nothing to do", "No annual fees coming up", "");
      else {
        var fd = f.f.days, say = feeSay(f.e, f.f, t), act = fd <= 60 && !!say.act && !say.wait;
        h += cbox("My annual fees", act ? (fd <= 30 ? "hot" : "soon") : "", act ? (fd <= 30 ? "Action needed now" : "Coming up") : "Nothing to do" + (rec ? "" : " yet"),
          nick(f.e) + ": " + money(cardFor(f.e).fee) + (f.f.past ? " posted " : " posts ") + monDay(f.f), say.q + " " + (say.act ? "" : say.sub), B(mbtn("fee", act ? "Show me the steps" : "See all my annual fees", act)));
      }
      var c = usdCredits(t); /* most valuable first; no dates and no alerts, on purpose */
      cred = !c.length ? cbox("My credits and perks", "", "", "No credits to use right now", "") : cbox("My credits and perks", "", "", "Use your credits before they run out", OWN + " Your most valuable ones:",
        '<ul class="mc-ul">' + c.slice(0, 3).map(function (x) { return "<li><b>" + esc(perkLabel(x.b)) + "</b>, " + nick(x.e) + ". " + resets(x) + ".</li>"; }).join("") + "</ul>" + B(mbtn("credit", c.length > 1 ? "See all " + c.length + " credits" : "See my credits")));
    }
    if (I.lead) { /* the checklist is already at the top */ }
    else if (I.done < I.all || I.pre) h += (/^(bonus|done)$/.test(X.stage) && (bump(w, X) || !(X.mine && (X.mine.added || X.mine.base != null))) ? pointsBox(w, X, t, B) : "") + (I.empty ? "" : infoBox(I, false));
    else h += pointsBox(w, X, t, B);
    h += tripBox(w) + cred;
    return h + '<button type="button" class="mn-row mc-gl" data-mn="how"><span><i>How my coaching works</i><b>What Scottie will be doing.</b><b>What you will be doing.</b><small>Here&#39;s a refresher on our coaching plan.</small></span><em aria-hidden="true">&rsaquo;</em></button>';
  }
  /* A bonus we know about means their balance should have jumped. Offer the new number instead of making them do the math. */
  function bump(w, X) {
    var n = X.n || {}, pr = n.program && PROGRAMS.filter(function (x) { return x.id === n.program; })[0];
    if (!pr || !n.points || (X.mine && X.mine.added)) return null;
    var p = (w.points || []).filter(function (x) { return x.program === n.program; })[0];
    if (p && p.asOf && X.mine && p.asOf > X.mine.on) return null;
    if (X.stage === "done" && p && X.mine && X.mine.base != null && p.balance !== X.mine.base) return null; /* they already typed the new balance */
    return { id: n.program, name: esc(pr.short || pr.label), had: p && p.balance != null ? p.balance : null, plus: n.points, card: n.card ? esc(n.card) : "new card" };
  }
  function pointsBox(w, X, t, B) {
    var k = "My points and miles", old = balAge(w, t), sp = agoDays(prof(w).spendAsOf, t), b = /^(bonus|done)$/.test(X.stage) ? bump(w, X) : null;
    if (X.stage === "done" && b) {
      if (b.had != null) return cbox(k, "good", "Your points went up", "Is your " + b.name + " balance about " + fmtNum(b.had + b.plus) + " now?", "You had " + fmtNum(b.had) + ". Your " + b.card + " bonus added " + fmtNum(b.plus) + ". It may be a little more, because you also earned points on what you spent.",
        B('<button type="button" class="mc-b on" data-nx="bump">Yes, update it</button>' + mbtn("bal", "No, I&#39;ll type it in") + '<button type="button" class="mc-b" data-nx="nobump">It&#39;s already updated</button>'));
      return cbox(k, "good", "Your points went up", "Add your " + fmtNum(b.plus) + " new " + b.name + " points", "They came from your " + b.card + " bonus.", B('<button type="button" class="mc-b on" data-nx="bump">Add them for me</button>' + mbtn("bal", "I&#39;ll type it in")));
    }
    if (X.stage === "done" && !(X.mine && (X.mine.added || X.mine.base != null))) return cbox(k, "hot", "Action needed now", "Have your points and miles changed?", "When your balances are up to date, I know what you have to work with. Then I can help you redeem your points for your next trip, and recommend the next card that builds the points you still need. <b>Hint:</b> You recently got a welcome bonus, so your points and miles balances probably need to be updated.", B(mbtn("bal", "Update my points", 1)));
    if (b) return cbox(k, "", "More points on the way", "About " + fmtNum(b.plus) + " " + b.name + " points are coming", (b.had != null ? "You have " + fmtNum(b.had) + " now, so you&#39;ll have about " + fmtNum(b.had + b.plus) + ". " : "") + "When they show up, update your balance.", B(mbtn("bal", "Update my points")));
    if (old > 45) return cbox(k, "soon", "Time for an update", "Are your points balances still right?", old >= 999 ? "I don&#39;t know when these were last checked." : "You last updated them " + (old >= 60 ? "about " + Math.round(old / 30) + " months ago." : old + " days ago."), B(mbtn("bal", "Update my points", 1)));
    if (sp != null && sp > 180) return cbox(k, "soon", "Time for an update", "Is your spend rate still right?", lbl(SPEND, prof(w).spend) + " per month. You set this over 6 months ago.", B(mbtn("spend", "Update my spend rate", 1)));
    return cbox(k, "", "Up to date", "Have your points and miles changed?", "When your balances are up to date, I know what you have to work with. Then I can help you redeem your points for your next trip, and recommend the next card that builds the points you still need.", B(mbtn("bal", "Update my points and miles")));
  }
  function tripBox(w) {
    var top = (w.points || []).filter(function (x) { return x.balance > 0; }).sort(function (a, b) { return b.balance - a.balance; })[0], pro = NX.tier === "pro", wf = NX.wf === "1", p = prof(w), nm = "", d = NX.trip || {};
    if (top) { var pr = PROGRAMS.filter(function (x) { return x.id === top.program; })[0]; nm = pr ? (pr.short || pr.label) : top.name || ""; nm = fmtNum(top.balance) + " " + esc(nm) + (/point|mile/i.test(nm) ? "" : " points"); }
    var L = function (go, tag, a, b, own, price) { return '<button type="button" class="h2-link mc-3" data-mn="' + go + '"><span><i class="' + (own ? "free" : "") + '">' + tag + "</i>" + a + "<small>" + b + "</small>" + (price ? '<small class="pr">' + price + "</small>" : "") + '</span><span aria-hidden="true">&rsaquo;</span></button>'; };
    var hm = p.home ? esc(p.home) : "", home = '<div class="mc-home"><b>' + (hm ? "Home airport: " + hm + '</b> <button type="button" class="mc-x" data-nx="homeedit">Change</button>' : "What&#39;s your home airport?</b>") +
      (!hm || NX.homeEd ? '<div class="mc-btns">' + HOMES.map(function (x) { return '<button type="button" class="mc-b' + (p.home === x[0] ? " pick" : "") + '" data-nx="home" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") + '<button type="button" class="mc-b" data-mn="goals">Somewhere else</button></div>' : "") + "</div>";
    var help = home + '<b class="mc-q">Need help using your points?</b><div class="mc-ways">' + L("route", "Free", "Look up my route", "See which of your points and miles can get you from your home airport to your destination", 1) +
      L(pro ? "cal" : "pro", pro ? "Yours" : "See pricing", "See 330 days of Atmos seats", "Pick the days that cost the fewest points" + (hm && hm !== "Honolulu" ? ". Flights leave from Honolulu." : ""), pro, pro ? "" : "$15 per month, $60 for 6 months, or $99 for 12 months") +
      L("wf", wf ? "Yours" : "See pricing", "Have Scottie find my flights", "Save 10 to 20 hours of research, and book your flights with confidence", wf, wf ? "" : "$100 for one trip, $150 per month, $600 for 6 months, or $1,000 for 12 months") + "</div>";
    if (p.where) return cbox("My next trip", "", "", esc(p.where), [lbl(WHEN, p.when), p.people ? p.people + (p.people === 1 ? " person" : " people") : "", nm ? "You have " + nm : ""].filter(Boolean).join(". ") + '. <button type="button" class="mc-x" data-mn="goals">Change my plans</button>', help);
    return cbox("My next trip", "soon", "Tell me", "Where do you want to go next?", "I pick cards that get you closer to that destination.",
      '<textarea data-nt="where" rows="2" maxlength="500" aria-label="Where do you want to go next?" placeholder="Type or talk. Like: Tokyo with the kids" class="mc-ta">' + esc(d.where || "") + '</textarea><div class="mc-btns" role="group" aria-label="When" style="margin-bottom:12px">' +
      WHEN.map(function (x) { return '<button type="button" class="mc-b' + (d.when === x[0] ? " pick" : "") + '" data-nx="tripwhen" data-v="' + x[0] + '" aria-pressed="' + (d.when === x[0]) + '">' + x[1] + "</button>"; }).join("") + '</div><button type="button" class="mc-b on" data-nx="tripsave">Save my trip</button>' + (NX.tripMsg ? ' <span class="mc-sm" style="display:inline" role="status">' + NX.tripMsg + "</span>" : "") + help);
  }
  /* Preview only: sample members, one for each place someone can be */
  var DEMO = [["", "Same as My Stuff"], ["new", "Brand new, nothing filled in"], ["pre", "Scottie filled in part of it"], ["apply", "Link sent, needs to apply"], ["steps", "Sent as steps, card name hidden"], ["review", "Under review"], ["approved", "Approved, card in the mail"], ["spend", "Working on minimum spend"],
    ["bonus", "Hit the minimum spend"], ["denied", "Denied"], ["sched", "Next card has a date"], ["due", "Next card date is here"], ["pause", "On pause"]];
  function demoWallet(k) {
    var t = today(), w = sampleWallet(), ago = function (n) { return iso(addDays(t, -n)); }, sent = { review: 5, approved: 9, spend: 45, bonus: 80, done: 100, denied: 6 }[k] || 1;
    w.v = 1; w.profile = { spend: "3-4", big: ["none"], where: "Tokyo with the kids, then Italy someday", when: "1y", people: 4, home: "Honolulu", spendAsOf: ago(40), goalsAsOf: ago(40), checked: ago(40) };
    if (k === "new") return { v: 1, cards: [], points: [] };
    if (k === "pre") { w.cards.forEach(function (e, i) { e.addedBy = "hrt"; if (i % 2) e.opened = ""; }); w.points = []; delete w.profile; return w; }
    if (k === "sched" || k === "pause") { if (k === "pause") w.step = { key: "next|" + w.ops.nextCard.date, stage: "pause", on: ago(3), until: iso(addDays(t, 60)) }; return w; }
    if (k === "due") { w.ops.nextCard.date = ago(1); return w; }
    var st0 = k; if (k === "steps") k = "apply";
    if (k === "review") { delete w.profile.where; delete w.profile.when; delete w.profile.home; }
    var ap = addDays(t, -sent + 2);
    w.ops = { now: { stage: k, card: "Sample Travel Card", named: st0 !== "steps", bank: "chase", applyUrl: "https://www.hawaiirewardtravel.com/", sent: ago(sent), spend: 5000, months: 3, points: 75000, fee: 95, program: "chase", asOf: ago(sent) } };
    if (k !== "apply" && k !== "review" && k !== "denied") w.ops.now.deadline = iso(addMonths(ap, 3));
    return w;
  }
  /* ---------- The bar above the 8 tiles (Scottie, Jan 1, 9:25 PM): meet them where they are ----------
     One question from Scottie about the step they're on, answered with one tap. Same data and same taps as My Coaching.
     An annual fee that needs a decision shows too. Two looks on the draft: a = question and buttons, b = the path with a check on each step. */
  function nextWho(w) { var hs = {}; active(w).forEach(function (e) { hs[owner(e)] = 1; }); return Object.keys(hs).length > 1 ? "the next card for your household" : "your next card"; }
  function feeDue(w, t) { return active(w).map(function (e) { return { e: e, f: feeOf(e, t) }; }).filter(function (x) { return x.f && x.f.days <= 60 && !/^keep/.test(x.e.status || "") && !feeDid(x.e, t); }).sort(function (a, b) { return !!DOING[b.e.status] - !!DOING[a.e.status] || a.f.days - b.f.days; })[0] || null; }
  function paintNow(el) {
    var smp = el.getAttribute("data-sample") === "1", prev = el.getAttribute("data-prev") === "1", keep = S.wallet, t = today(), done = '<i data-ok="1" hidden></i>';
    if (smp && !prev) { el.innerHTML = done; return; }
    if (smp && !NX.w) { var hs = /[#&]stage=([a-z]+)/.exec(location.hash); if (hs && DEMO.some(function (x) { return x[0] === hs[1]; })) NX.stage = hs[1]; NX.w = NX.stage ? demoWallet(NX.stage) : sharedW(); }
    var w = smp ? NX.w : S.sample ? S.realW : S.wallet; if (!w) { if (!S.loading && !S.err) load(); el.innerHTML = S.err ? done : ""; return; }
    S.wallet = w;
    var X = nowOf(w, t), n = X.n || {}, st = X.stage, I = infoOf(w, t), fee = feeDue(w, t), age = balAge(w, t), p = prof(w), q = "", sub = "", B = [], hot = 0, step = -1;
    var nx = function (k, l, on, v) { B.push('<button type="button" class="nb-b' + (on ? " on" : "") + '" data-nx="' + k + '"' + (v ? ' data-v="' + v + '"' : "") + ">" + l + "</button>"); }, mn = function (k, l, on) { B.push('<button type="button" class="nb-b' + (on ? " on" : "") + '" data-mn="' + k + '">' + l + "</button>"); };
    var dl = n.deadline ? until(n.deadline, t) : null, named = n.card && (n.named || !/^(apply|review|denied)$/.test(st)) ? "the " + esc(n.card) : "", loan = (p.big || []).indexOf && bigOf(p).indexOf("loan") > -1;
    var feeQ = function () { var c = cardFor(fee.e), y = feeSay(fee.e, fee.f, t); return { act: y.act && !y.wait, sub: y.act && !y.wait ? "" : y.sub, q: "Your " + nick(fee.e) + " fee (" + money(c.fee) + ") " + (fee.f.past ? "posted " : "posts ") + monDay(fee.f) + ". " + y.q, b: y.act ? '<button type="button" class="nb-b on" data-mn="fee">Show me the steps</button>' + (y.wait ? "" : '<button type="button" class="nb-b" data-nowfee="' + fee.e.status + '" data-id="' + esc(fee.e.id) + '">Done. ' + DID[fee.e.status] + "</button>") : "" }; };
    if (st === "apply") { hot = 1; step = 0; q = "Did you apply for the card I sent you?"; sub = "Use my link first. Then tap what the bank said."; if (n.applyUrl) B.push('<a class="nb-b on" href="' + esc(n.applyUrl) + '" target="_blank" rel="noopener sponsored">Open my link &rsaquo;</a>'); nx("approved", "Approved"); nx("review", "Under review"); nx("denied", "Denied"); mn("coach", "Not yet"); }
    else if (st === "review") { step = 0; q = "Did you hear back from the bank?"; sub = "Most answers come in 7 to 10 days."; nx("approved", "Approved", 1); nx("denied", "Denied"); mn("coach", "Still waiting. What now?"); }
    else if (st === "denied") { hot = 1; step = 0; q = "Denied isn&#39;t always the final answer."; sub = "Let&#39;s see if we can turn it around."; mn("coach", "Show me what to do", 1); nx("approved", "I got approved after all"); }
    else if (st === "approved") { step = 2; q = "You&#39;re approved! Did your new card come in the mail yet?"; sub = "Your time to earn the welcome bonus has already started."; nx("spend", "My card has arrived", 1); mn("coach", "Not yet"); nx("bonus", "I hit my minimum spend"); }
    else if (st === "spend" || st === "close") { step = 2; hot = dl && dl.n <= 14 ? 1 : 0; q = dl && dl.n < 0 ? "Did you reach your minimum spend?" : "How&#39;s your minimum spend going?"; sub = (n.spend ? money(n.spend) + (dl ? " by about " + dl.txt : "") + (named ? " on " + named : "") + "." : "Keep using " + (named || "your new card") + " for everything you already buy."); nx("bonus", "I hit my minimum spend", 1); nx("track", "I&#39;m on pace"); mn("coach", "I need help"); }
    else if (st === "bonus" || st === "done") { step = 3; q = "Nice work! I got your message, and I&#39;m looking at " + nextWho(w) + "."; sub = "I&#39;ll text you when it&#39;s time. Nothing to do right now."; nx("askpause", "I need to pause"); }
    else if (st === "ready") { step = 3; q = "Got it. I&#39;m checking the timing for " + nextWho(w) + "."; sub = "I&#39;ll text you when it&#39;s time."; nx("askpause", "I need to pause instead"); }
    else if (st === "pause") { q = X.pu ? "You&#39;re on pause until " + X.pu.txt + ". Still good?" : "You&#39;re on pause. Still good?"; sub = loan ? "Please don&#39;t apply for any cards until your loan closes." : "Take the time you need."; nx("ready", loan ? "My loan closed. I&#39;m ready" : "I&#39;m ready now"); nx("askpause", "I need more time"); }
    else if (I.done < I.all && (I.done < 3 || st === "none")) { var m = I.list.filter(function (x) { return !x.ok; })[0]; hot = I.done === 0 ? 1 : 0; var who = el.getAttribute("data-first") || first; q = I.done === 0 ? "Welcome" + (who ? ", " + esc(who) : "") + "! First, which credit cards do you have now?" : "You&#39;re almost set up. " + I.done + " of " + I.all + " done."; sub = I.done === 0 ? "I need to know before I can recommend your next card. Just the names, not the numbers. They&#39;ll be saved in My Stuff, and it takes about 2 minutes." : "Next: " + m.a.charAt(0).toLowerCase() + m.a.slice(1) + ". I use it to recommend your next card and plan your trips."; mn(m.go, (I.done === 0 ? "Add my cards" : m.a) + " &rsaquo;", 1); }
    else if (fee && st !== "due" && st !== "back") { var F = feeQ(); q = F.q; sub = F.sub; hot = F.act && fee.f.days <= 30 ? 1 : 0; if (F.b) B.push(F.b); fee = null; }
    else if (age != null && age > 45) { var soon = p.when === "6m"; hot = soon ? 1 : 0; q = soon ? "You&#39;re getting close to booking. Are your points balances right?" : "Are your points balances still right?"; sub = soon ? "I need the real numbers to help you redeem them." : age >= 999 ? "I don&#39;t know when these were last checked." : "You last updated them about " + Math.round(age / 30) + (Math.round(age / 30) === 1 ? " month" : " months") + " ago."; mn("bal", "Update my balances", 1); B.push('<button type="button" class="nb-b" data-nowbal="1">They&#39;re still right</button>'); }
    else if (st === "sched") { q = "Nothing to do right now. Your next card is around " + MONTHS[X.u.d.m - 1] + "."; sub = "I&#39;ll text you when it&#39;s time. Please don&#39;t apply for anything else before then."; nx("askpause", "I need to pause"); mn("coach", "Something changed"); }
    else { q = st === "back" ? "Welcome back! Ready for your next card?" : "Ready for your next card?"; sub = "Tap it, and I&#39;ll look at your timing."; nx("ready", "I&#39;m ready for my next card", 1); nx("askpause", "I need to pause"); }
    if (NX.sure) { q = NX.sure.q; sub = "I want to make sure I have this right."; B = ['<button type="button" class="nb-b on" data-nx="' + NX.sure.k + '">Yes, that&#39;s right</button><button type="button" class="nb-b" data-nowno="1">No, I have a question</button>']; }
    else B.push('<button type="button" class="nb-b nb-q" data-nowask="1">I have a question</button>');
    var tst = /(^|\.)hrt-app\.pages\.dev$|^localhost$/.test(location.hostname), look = tst ? NX.look || (/[#&?]look=b/.test(location.hash + location.search) ? "b" : "a") : "a", path = "";
    if (look === "b") { if (step < 0) step = st === "sched" || st === "due" || st === "back" || st === "pause" ? 3 : 0; var L = ["Apply", "Approved", "Minimum spend", "Next card"], at = st === "apply" || st === "review" || st === "denied" ? (st === "apply" ? 0 : 1) : step; path = '<ol class="nb-path">' + L.map(function (x, i) { return '<li class="' + (i < at ? "ok" : i === at ? "on" : "") + '"' + (i === at ? ' aria-current="step"' : "") + "><i>" + (i < at ? "&#10003;" : i + 1) + "</i><span>" + x + (i === 1 && st === "review" ? " (waiting)" : i === 1 && st === "denied" ? " (denied)" : "") + "</span></li>"; }).join("") + "</ol>"; }
    var msg = NX.tell ? 'That saved, but it didn&#39;t reach me. <a href="' + sms(NX.tell) + '">Text me instead</a>' : NX.msg && NX.msg !== "Nice work!" ? NX.msg : "";
    var h = '<section class="nb' + (hot ? " hot" : "") + '" aria-label="My next step"><img class="nb-me" src="/v2/img/scottie-cutout.png?v=c2" alt="Scottie"><div class="nb-c">' + path + '<b class="nb-t">' + q + "</b>" + (sub ? '<span class="nb-s">' + sub + "</span>" : "") +
      (NX.ask ? '<div class="nb-w"><b>No problem. When should I check back?</b>' + howLong() + "</div>" : '<div class="nb-r">' + B.join("") + "</div>") + (msg ? '<span class="nb-m" role="status">' + msg + "</span>" : "") + "</div>";
    if (fee) { var F2 = feeQ(); h += '<div class="nb-also"><b>' + F2.q + (F2.sub ? ' <span style="font-weight: 400; color: #4a5563">Nothing for you to do yet.</span>' : "") + "</b>" + (F2.b ? '<div class="nb-r">' + F2.b + "</div>" : "") + "</div>"; }
    h += "</section>";
    if (tst) h = '<div class="nb-demo">Test site only. Look: <button type="button" data-look="a" aria-pressed="' + (look === "a") + '">A</button><button type="button" data-look="b" aria-pressed="' + (look === "b") + '">B</button>' + (smp ? ' Show me: <select data-nowdemo>' + DEMO.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === NX.stage ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select>" : "") + "</div>" + h;
    S.wallet = keep; el.innerHTML = '<div data-ok="1">' + h + "</div>";
    el.onclick = nowClick;
    el.onchange = function (ev) { if (!ev.target.hasAttribute("data-nowdemo")) return; NX.stage = ev.target.value; NX.w = NX.stage ? demoWallet(NX.stage) : sharedW(); NX.ask = false; NX.sure = null; NX.msg = NX.tell = NX.tree = ""; redo(); };
    el.oninput = function (ev) { var k = ev.target.getAttribute("data-nt"); if (k && k.indexOf("note:") === 0) (NX.n = NX.n || {})[k.slice(5)] = ev.target.value; };
  }
  function nowClick(ev) {
    var b = ev.target.closest("button"), el = ev.currentTarget, t = today(); if (!b) return;
    var A = function (k) { return b.getAttribute(k); }, askBox = function () { var a = document.getElementById("askBox"); if (a) { a.focus(); a.scrollIntoView({ block: "center", behavior: "smooth" }); } };
    if (A("data-look")) { NX.look = A("data-look"); paintNow(el); return; }
    if (A("data-nowask")) { askBox(); return; }
    if (A("data-nowno")) { var f = NX.sure && NX.sure.ask; NX.sure = null; paintNow(el); if (f) f(); return; }
    if (A("data-nowbal")) { nxSave(el, function (x) { (x.points || []).forEach(function (q) { if (q.balance != null) q.asOf = iso(t); }); }, "Mahalo! That helps me."); return; }
    if (A("data-nowfee")) { var v = A("data-nowfee"), id = A("data-id"), fw = el.getAttribute("data-sample") === "1" ? NX.w : S.sample ? S.realW : S.wallet, fc = fw.cards.filter(function (c) { return c.id === id; })[0], nm = fc ? shortName(cardFor(fc).name) : "card"; nxSave(el, function (x) { var e = x.cards.filter(function (c) { return c.id === id; })[0]; if (e) e.feeDone = iso(t); }, "Mahalo! I got your update.", DID[v].replace(/ it$/, "") + " my " + nm + "."); return; }
    NX.sure = null; nxClick(ev);
  }
  /* They can type it in the Ask Scottie bar too: "I hit my minimum spend." Check first, then save it the same way as a tap. Questions go to the AI. */
  function nowTyped(q, ask) {
    var el = document.getElementById("hrtNow"), x = String(q || "").toLowerCase(), t = today(); if (!el || !el.querySelector(".nb")) return false;
    if (/\?|^(how|what|when|where|why|who|which|if|can|could|should|do|does|did|is|are|will|would)\b/.test(x)) return false;
    var w = el.getAttribute("data-sample") === "1" ? NX.w : S.sample ? S.realW : S.wallet; if (!w) return false; var st = nowOf(w, t).stage, k = "", s1 = "";
    if (/\b(hit|met|reached|finished|completed|made|done)\b.*\b(min|minimum|mrs|msr)\b/.test(x) && !/\b(not|haven'?t|didn'?t|almost|close)\b/.test(x) && /^(approved|spend|close)$/.test(st)) { k = "bonus"; s1 = "It sounds like you hit your minimum spend. Is that right?"; }
    else if (/\b(denied|declined|rejected)\b/.test(x) && /^(apply|review)$/.test(st)) { k = "denied"; s1 = "It sounds like the bank said no. Is that right?"; }
    else if (/\bunder review\b|\bpending\b/.test(x) && st === "apply") { k = "review"; s1 = "It sounds like your application is under review. Is that right?"; }
    else if (/\bapproved\b/.test(x) && !/\b(not|wasn'?t|haven'?t)\b/.test(x) && /^(apply|review|denied)$/.test(st)) { k = "approved"; s1 = "It sounds like you were approved! Is that right?"; }
    else if (/\bready\b.*\bcard\b/.test(x) && !/\bnot\b/.test(x) && /^(none|due|back|sched|pause)$/.test(st)) { k = "ready"; s1 = "You&#39;re ready for your next card. Is that right?"; }
    if (!k) return false;
    NX.sure = { k: k, q: s1, ask: ask }; NX.msg = NX.tell = ""; NX.ask = false; paintNow(el); el.scrollIntoView({ block: "center", behavior: "smooth" }); return true;
  }
  window.HRT_NOW = { typed: nowTyped };
  function paintNext(el) {
    if (el.id === "hrtNow") { paintNow(el); return; }
    var smp = el.getAttribute("data-sample") === "1", prev = el.getAttribute("data-prev") === "1", keep = S.wallet, t = today();
    NX.tier = el.getAttribute("data-tier") || ""; NX.wf = el.getAttribute("data-wf") || "";
    if (smp && !prev) { el.innerHTML = '<span class="h2-wait" data-ok="1">Loading...</span>'; el.setAttribute("data-was", "1"); return; } /* a real member whose wallet isn't in yet: never show sample cards */
    if (smp) { if (!NX.w) { var hs = /[#&]stage=([a-z]+)/.exec(location.hash); if (hs && DEMO.some(function (x) { return x[0] === hs[1]; })) NX.stage = hs[1]; NX.w = NX.stage ? demoWallet(NX.stage) : sharedW(); } }
    var w = smp ? NX.w : S.sample ? S.realW : S.wallet;
    if (!w) { if (!S.loading && !S.err) load(); if (S.err) el.innerHTML = '<span class="h2-wait" data-ok="1">' + esc(S.err) + "</span>"; return; }
    S.wallet = w; /* creditsAll and friends read S.wallet */
    var h = "", X = nowOf(w, t), I = infoOf(w, t);
    if (smp) h += '<label class="mc-demo">Preview only. Show me: <select data-nxdemo>' + DEMO.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === NX.stage ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label>";
    var lead = X.stage === "none" && (I.done < 2 || !active(w).length);
    h += lead ? infoBox(I, true) : stageBox(X, w, t);
    h += boxes(w, X, lead ? { done: 1, all: 1, lead: 1, empty: true } : I, t);
    var ib = inboxBox(); h = NX.staff ? ib + h : h + ib; /* Scottie sees his inbox first */
    S.wallet = keep;
    el.innerHTML = '<div data-ok="1">' + h + "</div>";
    el.onclick = nxClick;
    el.onchange = function (ev) {
      var pk = ev.target.getAttribute("data-pic"), fl = pk && ev.target.files && ev.target.files[0];
      if (fl) { NX.noteAt = pk; shrink(fl).then(function (d) { (NX.pics = NX.pics || {})[pk] = d; NX.noteMsg = ""; redo(); }, function () { NX.noteMsg = "We couldn&#39;t open that picture. Try a screenshot of it."; redo(); }); return; }
      if (ev.target.hasAttribute("data-nxdemo")) { NX.stage = ev.target.value; NX.w = NX.stage ? demoWallet(NX.stage) : sharedW(); NX.ask = false; NX.n = {}; NX.pics = {}; NX.th = []; NX.den = 0; NX.more = false; NX.noteMsg = ""; NX.tree = NX.tell = NX.msg = NX.tripMsg = ""; NX.trip = null; paintNext(el); } };
    el.oninput = function (ev) { var k = ev.target.getAttribute("data-nt"); if (k && k.indexOf("note:") === 0) { (NX.n = NX.n || {})[k.slice(5)] = ev.target.value; return; } if (k) { NX.trip = NX.trip || {}; NX.trip[k] = ev.target.value; } };
  }
  /* A button here can take them to another page, so leave a button that brings them right back. */
  function wayBack() {
    var p = document.getElementById("hrtWayBack"); if (p) p.remove();
    p = document.createElement("button"); p.type = "button"; p.id = "hrtWayBack"; p.innerHTML = "&lsaquo; Back to My Coaching";
    p.onclick = function () { p.remove(); var g = window.HRT_MYNEXT_GO; if (g && g.coach) g.coach(); };
    setTimeout(function () { var c = document.getElementById("hrtMyNext"); if (c && c.offsetParent) return; if (!document.querySelector(".hb-grid")) window.scrollTo(0, 0); document.body.appendChild(p); }, 350); /* a new page starts at the top */
  }
  function nxSave(el, change, msg, tell) {
    NX.ask = false; NX.tree = "";
    var told = function () { NX.msg = msg; NX.tell = ""; };
    if (el.getAttribute("data-sample") === "1") { change(NX.w); if (NX.w === SW) keepSW(); NX.msg = msg; if (tell) { post({ kind: "status", text: tell }); told(); } redo(); return; }
    NX.msg = "Saving..."; NX.tell = ""; redo();
    store().update(change).then(function (w) {
      if (S.sample) S.realW = w; else S.wallet = w; NX.msg = msg;
      return tell ? post({ kind: "status", text: tell, push: /approved|denied|hit my minimum spend|I downgraded|I canceled|ready for my next|pause|wrong button/i.test(tell) || undefined }).then(told, function () { NX.tell = "Hi Scottie, " + tell; }) : null;
    }, function () { NX.msg = "That didn&#39;t save. Check your connection and try again."; }).then(redo);
  }
  function nxClick(ev) {
    var el = ev.currentTarget && ev.currentTarget.id === "hrtNow" ? ev.currentTarget : document.getElementById("hrtMyNext"), b = ev.target.closest("[data-mn]"), g = window.HRT_MYNEXT_GO, t = today();
    if (b) { if (b.getAttribute("data-mn") === "top") { el.scrollIntoView({ behavior: "smooth", block: "start" }); return; } if (g && g[b.getAttribute("data-mn")]) { g[b.getAttribute("data-mn")](); if (el.id !== "hrtNow") wayBack(); } return; }
    b = ev.target.closest("[data-nx]"); if (!b) return;
    var k = b.getAttribute("data-nx"), w = el.getAttribute("data-sample") === "1" ? NX.w : S.sample ? S.realW : S.wallet, X = nowOf(w, t), cd = X.n && X.n.card && (X.n.named || !/^(apply|review|denied)$/.test(X.stage)) ? "my " + X.n.card : "the card you sent me", hi = "Hi Scottie, ";
    var text = function (m) { location.href = sms(m); };
    if (k === "told") { setTimeout(function () { NX.tree = ""; NX.tell = ""; NX.msg = ""; paintNext(document.getElementById("hrtMyNext") || el); }, 800); return; }
    if (k === "more") { NX.more = !NX.more; paintNext(el); return; }
    var v = b.getAttribute("data-v") || "";
    if (k === "tree" || k === "untree") { NX.tree = k === "tree" ? v : ""; (NX.n = NX.n || {}).tree = ""; NX.noteMsg = ""; NX.msg = NX.tell = ""; paintNext(el); return; }
    if (k === "send") {
      var nt = String((NX.n || {})[v] || "").trim(), pic = (NX.pics || {})[v], pick = v !== "tree" ? "" : /^soon/.test(NX.tree) ? "I've been busy" : STALL[NX.tree] ? STALL[NX.tree][0].replace(/&#39;/g, "'") : "";
      var about = v === "ask" ? "" : v === "why" ? "I was denied for " + cd : v === "pause" ? "I want to pause my cards" : "About " + cd + (pick ? ". " + pick : "");
      NX.noteAt = v; if (!nt && !pic) { NX.noteMsg = "Type your message first."; paintNext(el); return; }
      if (NX.busy) return; NX.busy = 1; var ai = !pic && (v === "ask" || NX.tree === "other"); NX.noteMsg = ai ? "One moment. Ask Scottie AI is checking for an answer..." : "Sending..."; paintNext(el);
      post({ kind: "message", text: nt, about: about, photo: pic || undefined, ask: ai || undefined }).then(function (d) {
        NX.busy = 0; NX.n[v] = ""; if (NX.pics) delete NX.pics[v]; NX.noteMsg = d && d.answer ? (v === "ask" ? "" : "Ask Scottie AI answered you. It&#39;s at the bottom of this page.") : THX;
        if (v === "why") nxSave(el, function (x) { var y = nowOf(x, t); setStep(x, { key: y.key, stage: "denied", on: iso(t), plan: "told" }); }, "Mahalo! I&#39;ll take a look and work on your Plan B."); else redo();
      }, function () { NX.busy = 0; NX.noteMsg = 'That didn&#39;t send. <a href="' + sms("Hi Scottie, " + (about ? about + ": " : "") + nt) + '">Text it to Scottie instead</a>.'; redo(); });
      return;
    }
    if (k === "back") { /* one step at a time: first anything open on the page, then the last answer they saved */
      NX.msg = NX.tell = NX.noteMsg = "";
      if (NX.ask) NX.ask = false;
      else if (NX.tree) NX.tree = STALL[NX.tree] ? "pause" : /^(soon|pause|other)$/.test(NX.tree) ? "when" : "";
      else if (NX.den) NX.den = 0;
      else if (X.mine) { var so = X.mine.say || X.mine.plan === "told"; nxSave(el, function (x) { undoStep(x, t); }, "Okay, we took you back a step.", so ? OOPS : ""); return; }
      paintNext(el); return;
    }
    if (k === "human") { NX.noteAt = "ask"; NX.noteMsg = "Sending..."; paintNext(el); post({ kind: "message", text: "I'd like Scottie to answer this one.", human: true }).then(function () { NX.noteMsg = THX; redo(); }, function () { NX.noteMsg = "That didn&#39;t send. Try again."; redo(); }); return; }
    if (k === "nopic") { if (NX.pics) delete NX.pics[v]; paintNext(el); return; }
    if (k === "photo") { api("?photo=" + encodeURIComponent(v)).then(function (b) { (NX.ph = NX.ph || {})[v] = URL.createObjectURL(b); redo(); }, function () { b.textContent = "This photo is gone. Photos are deleted after 90 days."; }); return; }
    if (k === "still2") { NX.den = 1; paintNext(el); return; }
    if (k === "inback") { NX.wi = null; NX.inMsg = ""; NX.got = 0; paintNext(el); return; }
    if (k === "inopen") { var pp = NX.ppl.filter(function (p) { return p.id === v; })[0] || {}; NX.wi = { id: v, name: pp.name }; NX.inMsg = ""; (NX.n = NX.n || {}).reply = ""; paintNext(el); api("?with=" + encodeURIComponent(v)).then(function (d) { if (NX.wi && NX.wi.id === v) { NX.wi.list = d.messages || []; redo(); } }, function () { NX.inMsg = "That didn&#39;t load. Try again."; redo(); }); return; }
    if (k === "reply" || k === "indone") {
      var wi = NX.wi, rt = String((NX.n || {}).reply || "").trim(); if (!wi || NX.busy) return; if (k === "reply" && !rt) { NX.inMsg = "Type your answer first."; paintNext(el); return; }
      NX.busy = 1; NX.inMsg = "Sending..."; paintNext(el);
      api("", k === "reply" ? { to: wi.id, text: rt } : { to: wi.id, done: true }).then(function () { NX.busy = 0; if (k === "reply") { NX.n.reply = ""; (wi.list = wi.list || []).push({ at: new Date().getTime(), from: "s", kind: "message", text: rt }); NX.inMsg = "Sent."; } else { NX.wi = null; NX.inMsg = ""; NX.got = 0; } redo(); }, function () { NX.busy = 0; NX.inMsg = "That didn&#39;t send. Try again."; redo(); });
      return;
    }
    if (k === "help" || k === "changed") { /* takes them to the open box at the bottom, with a start */
      (NX.n = NX.n || {}).ask = k === "help" ? "I need some help with " + cd + ": " : "Something changed before my next card: "; NX.noteMsg = ""; paintNext(el);
      var ta = el.querySelector('[data-box="ask"] textarea'); if (ta) { ta.scrollIntoView({ block: "center" }); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      return;
    }
    if (k === "homeedit") { NX.homeEd = !NX.homeEd; paintNext(el); return; }
    if (k === "home") { NX.homeEd = 0; window.HRT_HOME_CITY = v; nxSave(el, function (x) { x.profile = x.profile || {}; x.profile.home = v; }, ""); return; }
    if (k === "tripwhen") { NX.trip = NX.trip || {}; NX.trip.when = NX.trip.when === v ? "" : v; paintNext(el); return; }
    if (k === "tripsave") {
      var tr = NX.trip || {}, wh = String(tr.where || "").trim();
      if (!wh) { NX.tripMsg = "Tell me at least one place first."; paintNext(el); return; }
      NX.tripMsg = ""; nxSave(el, function (x) { var q = x.profile = x.profile || {}; q.where = wh.slice(0, 500); if (tr.when) q.when = tr.when; q.goalsAsOf = iso(t); }, "Saved your trip."); NX.trip = null; return;
    }
    if (k === "bump" || k === "nobump") {
      var bp = bump(w, X);
      nxSave(el, function (x) {
        var y = nowOf(x, t); x.step = x.step && x.step.key === y.key ? x.step : { key: y.key, stage: y.stage, on: iso(t) }; x.step.added = true;
        if (k === "bump" && bp) { x.points = x.points || []; var q = x.points.filter(function (z) { return z.program === bp.id; })[0]; if (!q) x.points.push(q = { program: bp.id }); q.balance = (q.balance || 0) + bp.plus; q.asOf = iso(t); }
      }, k === "bump" ? "Your points are updated." : "Got it."); return;
    }
    if (k === "askpause") { NX.ask = true; NX.msg = NX.tell = ""; paintNext(el); return; }
    if (k === "noask") { NX.ask = false; paintNext(el); return; }
    if (k === "trip") { if (g && g.route) g.route(); return; }
    if (k === "track") { NX.msg = "Great. Keep going!"; NX.tell = ""; paintNext(el); return; }
    if (k === "checked") { nxSave(el, function (x) { x.profile = x.profile || {}; x.profile.checked = iso(t); }, "Thanks for checking."); return; }
    var SAY = { approved: ["approved", "I was approved for " + cd + "!", "Mahalo! I&#39;ll take a look and get back to you."], review: ["review", "I applied for " + cd + ". It's under review.", "Mahalo! I got your update."], denied: ["denied", "I was denied for " + cd + ".", "Sorry to hear that. I got your update. Here&#39;s what to do now."],
      spend: ["spend", cap(cd) + " has arrived.", "Mahalo! Now use it for everything you already buy."], close: ["close", "I'm close to my minimum spend on " + cd + ".", "Almost there!"], bonus: ["bonus", "I hit my minimum spend on " + cd + "!", "Nice work!"],
      done: ["done", "My bonus points posted for " + cd + ".", "Mahalo! I got your update."], ready: ["ready", "I'm ready for my next card.", "Mahalo! I&#39;ll take a look and get back to you."] }[k];
    if (k === "pause") {
      var ut = timeTo(t, v), wy = NX.tree && STALL[NX.tree], more = String((NX.n || {})[NX.tree ? "tree" : "pause"] || "").trim();
      SAY = ["pause", (wy && wy[2] ? wy[2] + " " : "") + "please pause my cards for " + lbl(TIMES, v) + "." + (more ? " " + more.slice(0, 120) : ""), "Okay, you&#39;re on pause."];
    }
    if (k === "plan") { ut = timeTo(t, v); SAY = ["apply", "I've been busy and haven't applied for " + cd + " yet. Please check back with me in " + lbl(TIMES, v) + ".", "Got it. Your link stays right here."]; }
    if (!SAY) return;
    var why = k === "pause" && NX.tree ? NX.tree : "";
    nxSave(el, function (x) { var y = nowOf(x, t); setStep(x, { key: y.key, stage: SAY[0], on: iso(t), say: (SAY[1]).slice(0, 200) }); if (ut) x.step.until = iso(ut); if (k === "plan") x.step.plan = "t" + v; if (k === "done" && y.n.program) { var bq = (x.points || []).filter(function (z) { return z.program === y.n.program; })[0]; x.step.base = bq && bq.balance != null ? bq.balance : 0; } if (why) x.step.why = why; }, SAY[2], cap(SAY[1]));
  }
  function checkNow() { var el = document.getElementById("hrtNow"); if (!el) return; var fl = el.getAttribute("data-sample") + "|" + el.getAttribute("data-prev"); if (el.querySelector("[data-ok]") && el.__fl === fl) return; el.__fl = fl; paintNow(el); }
  function checkNext() { var el = document.getElementById("hrtMyNext"); if (!el) return; var wb = document.getElementById("hrtWayBack"); if (wb && el.offsetParent) wb.remove(); var fl = el.getAttribute("data-sample") + "|" + el.getAttribute("data-tier") + "|" + el.getAttribute("data-wf"); if (el.querySelector("[data-ok]") && el.__fl === fl) return; el.__fl = fl; if (!first && el.getAttribute("data-first")) first = el.getAttribute("data-first"); paintNext(el); }

  /* ---------- mount ---------- */
  function check() {
    var el = document.getElementById("hrtW2");
    if (!el) { root = null; return; }
    var pg = el.getAttribute("data-page") || "cards", fn = el.getAttribute("data-first") || "";
    var smp = el.getAttribute("data-sample") === "1";
    if (smp !== !!S.sample) {
      if (smp) { S.realW = S.wallet; S.wallet = sharedW(); S.sample = true; if (!el.getAttribute("data-first")) el.setAttribute("data-first", "Kainoa"); }
      else { S.wallet = S.realW || null; S.realW = null; S.sample = false; }
      S.ui = {}; S.msg = "";
      if (el === root) { if (!S.wallet && !S.loading) load(); else paint(); return; }
    }
    if (el !== root) {
      root = el;
      el.addEventListener("click", onClick);
      el.addEventListener("input", onInput); el.addEventListener("change", onPic);
      try { S.view = localStorage.getItem("hrtW2view") === "list" ? "list" : "grid"; } catch (e) {}
      page = pg; first = fn; S.tier = el.getAttribute("data-tier") || ""; S.ui = {}; S.msg = "";
      if (pg === "home" && window.HRT_W2_OPEN) { var op = window.HRT_W2_OPEN; window.HRT_W2_OPEN = ""; S.pf = JSON.parse(JSON.stringify(prof(S.wallet))); S.ui = op === "bal" ? { bal: true } : op === "add" ? { add: true } : { pf: op }; S.msgAt = op === "bal" ? "points" : op === "add" ? "cards" : "prof"; }
      if (!S.wallet && !S.loading) load(); else paint();
      return;
    }
    var tr = el.getAttribute("data-tier") || "";
    if (pg !== page || fn !== first || tr !== S.tier) { page = pg; first = fn; S.tier = tr; S.ui = {}; S.msg = ""; paint(); }
  }
  function start() {
    new MutationObserver(function () { check(); checkHome(); checkNext(); checkNow(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-page", "data-first", "data-sample", "data-tier", "data-wf", "data-prev"] });
    check(); checkHome(); checkNext(); checkNow();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.HRT_WALLET2 = { _test: { nextRenewal: nextRenewal, nextFeeDate: nextFeeDate, periodEnd: periodEnd, matchCard: matchCard, shortName: shortName } };
})();
