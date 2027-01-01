/* Phone navigation (Dec 24, 2026): bottom tabs, section buttons under the top bar, wide tables as cards.
   Only runs at 860px and narrower. The dashboard itself (index.html) stays in charge of what each page shows;
   this file reads its state through window.HRT_APP and opens pages through setState, the same as the sidebar does. */
(function () {
  "use strict";
  var root = document.documentElement, mq = window.matchMedia("(max-width:860px)");
  var ico = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  /* sub = the box's first link in the Home menu, so each tab has its own address and the Back button works */
  var TABS = [
    { k: "home", t: "Home", i: ico('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>') },
    { k: "cards", t: "My Stuff", sub: 1, i: ico('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>') },
    { k: "build", t: "Build", sub: 4, i: ico('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>') },
    { k: "redeem", t: "Redeem", sub: 7, i: ico('<path d="M2.5 19h19"/><path d="M3.5 13.5l4.5 1.5 9.5-6.5a1.8 1.8 0 0 1 2.5 2.5l-9 6-6.5-1.5z"/>') },
    { k: "deals", t: "Deals", sub: 10, i: ico('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>') }
  ];
  /* which tab lights up on the pages behind the boxes */
  var PAGE_TAB = { wallet: "cards", points: "cards", alerts: "cards", credits: "cards", whichcard: "build", route: "redeem", howredeem: "redeem", airlines: "redeem", wayfinder: "redeem", calendar: "redeem", transfers: "deals", stay: "deals" };
  /* shorter names for the section buttons; anything not listed shows its own title */
  var SHORT = {
    "My Points & Miles": "Points & Miles", "My Renewal Fees": "Renewal Fees", "My Credits & Perks": "Credits & Perks", "Which card should I get next?": "Next Card", "Why have Scottie recommend your cards?": "Why Scottie", "Quick Start Guide": "Quick Start",
    "Scottie's Atmos Points Calendar": "Atmos Calendar", "Wayfinder: Finds Your Award Flights": "Wayfinder", "Global Award Deals": "Global Deals", "Live Transfer Bonuses": "Transfer Bonuses",
    "What coaching means": "What it means", "What it costs": "Cost", "Coaching example": "Example", "Find your exact award flights": "Award Flights", "Find best Atmos fares & seats": "Atmos Calendar",
    "HNL Lounge Map": "Lounges", "Staycation Deals Finder": "Staycations", "Resy Hawaii Map": "Resy", "See all tools": "All Tools", "About Ask Scottie AI": "Ask Scottie", "Get our newsletter": "Newsletter",
    "What does it cost?": "Cost", "What the calendar shows": "What it shows", "See every open Atmos seat": "Open Seats", "See 330 days of every open Atmos seat": "Atmos Calendar", "All Ohana Tools": "Ohana Tools", "My Pro Tools": "Pro Tools", "Airline Transfer Partners": "Transfer Partners", "11 months (330 days) of prices on one screen": "11 Months", "Login & security": "Login", "Plan & billing": "Plan & Billing"
  };
  var app = function () { return window.HRT_APP; };
  var tabs, jump, secs = [], lastSig = "", quietUntil = 0;

  function vis(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function openBox() { var s = (app() || {}).state || {}, hb = s.hbOpen || {}; if (s.pg || s.row2 || s.shown || (s.nav || "home") !== "home") return null; for (var k in hb) if (hb[k]) return k; return null; }
  function current() { var s = (app() || {}).state || {}; if (s.pg) return PAGE_TAB[s.pg] || ""; var n = s.nav || "home"; if (n !== "home") return /^(cards|build|redeem|deals)$/.test(n) ? n : ""; return s.row2 ? "" : (openBox() || "home"); }

  function goTab(t) {
    var a = app(); if (!a) return; var hb = {}; if (t.sub !== undefined) hb[t.k] = true;
    a.setState({ pg: null, nav: "home", sub: t.sub === undefined ? null : t.sub, open: {}, back: [], shown: null, row2: false, hbOpen2: {}, hbOpen: hb, navOpen: false });
    window.scrollTo(0, 0); later();
  }

  function build() {
    if (tabs) return;
    tabs = document.createElement("nav"); tabs.className = "hm-tabs"; tabs.setAttribute("aria-label", "Main sections");
    TABS.forEach(function (t) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = t.i + "<span>" + t.t + "</span>"; b.onclick = function () { goTab(t); }; t.b = b; tabs.appendChild(b); });
    jump = document.createElement("nav"); jump.className = "hm-jump"; jump.setAttribute("aria-label", "On this page");
    document.body.appendChild(jump); document.body.appendChild(tabs);
  }

  /* ---- section buttons ---- */
  function findSections() {
    if (current() === "home") return [];
    var out = [], seen = {};
    document.querySelectorAll("#app main h2").forEach(function (h) {
      if (!vis(h)) return; var c = h.cloneNode(true); c.querySelectorAll("span[style*='font-size: 1'],svg").forEach(function (x) { if (/Wayfinder members/.test(x.textContent)) x.remove(); });
      var t = c.textContent.replace(/\s+/g, " ").replace(/[\u2018\u2019]/g, "'").trim(); if (!t || seen[t]) return; seen[t] = 1; out.push({ h: h, t: SHORT[t] || t });
    });
    /* some pages change the order on screen, so go by where each title sits */
    out.sort(function (a, b) { return a.h.getBoundingClientRect().top - b.h.getBoundingClientRect().top; });
    return out.length > 2 ? out : [];
  }
  function drawJump() {
    var list = findSections(), sig = list.map(function (s) { return s.t; }).join("|");
    secs = list; root.classList.toggle("hm-hasjump", !!list.length);
    if (sig === lastSig) return; lastSig = sig; jump.innerHTML = ""; jump.scrollLeft = 0;
    list.forEach(function (s, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = s.t;
      b.onclick = function () { var x = secs[i]; if (!x) return; quietUntil = Date.now() + 900; mark(i);
        var top = i === 0 ? 0 : cardTop(x.h) + window.pageYOffset - offset(); window.scrollTo({ top: top, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
      jump.appendChild(b);
    });
    mark(0);
  }
  function offset() { return (jump ? jump.getBoundingClientRect().bottom : 0) + 12; }
  /* the top of the box a title sits in, so the box's edge or photo banner shows too */
  function cardTop(h) { var y = h.getBoundingClientRect().top, best = y; for (var p = h.parentElement, n = 0; p && n < 5 && p.tagName !== "MAIN"; p = p.parentElement, n++) { var t = p.getBoundingClientRect().top; if (y - t > 90) break; best = t; } return best; }
  function mark(i) {
    [].forEach.call(jump.children, function (b, n) { if (n === i) { if (!b.hasAttribute("aria-current")) { b.setAttribute("aria-current", "true"); jump.scrollTo({ left: b.offsetLeft - 60, behavior: "smooth" }); } } else b.removeAttribute("aria-current"); });
  }
  function onScroll() {
    if (!secs.length || Date.now() < quietUntil) return; var at = 0, line = offset() + 60;
    secs.forEach(function (s, i) { if (s.h.isConnected && s.h.getBoundingClientRect().top < line) at = i; });
    mark(at);
  }

  /* ---- wide tables become cards ---- */
  function tables() {
    document.querySelectorAll("#app main table").forEach(function (t) {
      if (!/min-width: (5|7)\d\dpx/.test(t.getAttribute("style") || "")) return;
      var heads = [].map.call(t.querySelectorAll("thead th"), function (h) { return h.textContent.trim(); });
      t.classList.add("hm-t"); if (t.parentElement) t.parentElement.classList.add("hm-wrap");
      var bank = heads[0] === "Program" && heads.indexOf("Chase") > 0; if (bank) t.classList.add("hm-bank");
      t.querySelectorAll("tbody tr").forEach(function (r) {
        if (r.children.length < 2) { r.classList.add("hm-g"); return; }
        [].forEach.call(r.children, function (c, i) { if (i && heads[i]) c.setAttribute("data-l", heads[i]); if (bank && i) c.classList.toggle("hm-yes", /\d/.test(c.textContent)); });
      });
      if (bank && !t.__chips) { t.__chips = true; bankChips(t, heads); }
    });
  }
  function bankChips(t, heads) {
    var bar = document.createElement("div"); bar.className = "hm-chips"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Show one bank");
    ["All banks"].concat(heads.slice(1)).forEach(function (name, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", i ? "false" : "true");
      b.onclick = function () { [].forEach.call(bar.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        t.querySelectorAll("tbody tr").forEach(function (r) { var c = r.children[i]; r.classList.toggle("hm-hide", !!(i && r.children.length > 1 && !(c && c.classList.contains("hm-yes")))); }); };
      bar.appendChild(b);
    });
    t.parentElement.insertBefore(bar, t);
  }

  /* ---- keep in step with the dashboard ---- */
  function sync() {
    if (mq.matches && !app()) return; /* dashboard not drawn yet: keep the phone layout index.html started with */
    var on = mq.matches; root.classList.toggle("hm", on);
    if (!on) { root.classList.remove("hm-hasjump", "hm-more", "hm-box", "hm-menu", "hm-kb"); return; }
    build(); var s = app().state, cur = current(), box = openBox();
    var bar = document.querySelector("#app header"); if (bar) root.style.setProperty("--hm-top", Math.round(bar.getBoundingClientRect().height) + "px");
    root.style.setProperty("--hm-tab", (tabs.offsetHeight || 66) + "px");
    root.classList.toggle("hm-off", !!s.fsTool); root.classList.toggle("hm-menu", !!s.navOpen); root.classList.toggle("hm-box", !!box);
    var h2 = s.hbOpen2 || {}, more = false; if (!s.pg && s.row2 && (s.nav || "home") === "home") for (var k in h2) if (h2[k]) more = true; root.classList.toggle("hm-more", more);
    document.querySelectorAll(".hb-grid>div:not([class*='-wide'])").forEach(function (c) { var b = c.querySelector("button"); c.classList.toggle("hm-on", !!b && b.getAttribute("aria-expanded") === "true"); });
    TABS.forEach(function (t) { if (t.k === cur) t.b.setAttribute("aria-current", "page"); else t.b.removeAttribute("aria-current"); });
    tables(); drawJump(); onScroll();
  }
  /* runs at most every 60ms; a waiting run is never pushed back, because the demo animations redraw the page nonstop */
  var tm = 0; function later() { if (!tm) tm = setTimeout(function () { tm = 0; sync(); }, 60); }

  document.addEventListener("click", function (e) {
    if (!root.classList.contains("hm")) return; var el = e.target.closest ? e.target : null; if (!el) return;
    /* tapping a Home box = tapping its tab (so Back returns to Home); tapping an open box closes it */
    var c = el.closest(".hb-grid:not(.hb-row2)>[class^='hb-c']>button");
    if (c) { var n = ["hb-c1", "hb-c2", "hb-c3", "hb-c4"].indexOf(c.parentElement.className.split(" ")[0]); if (n > -1) { e.preventDefault(); e.stopPropagation(); goTab(c.getAttribute("aria-expanded") === "true" ? TABS[0] : TABS[n + 1]); return; } }
    /* the menu's Home links are the same as the tabs, and picking anything in the menu closes it */
    var mb = el.closest('nav[aria-label="Main"] button');
    if (mb) { var name = mb.textContent.trim(), hit = { "Home": 0, "My Stuff": 1, "Build My Points": 2, "Redeem My Points": 3, "Deals & Transfer Bonuses": 4 }[name];
      if (hit !== undefined) { e.preventDefault(); e.stopPropagation(); goTab(TABS[hit]); return; }
      setTimeout(function () { window.scrollTo(0, 0); }, 0); }
    if (el.closest('nav[aria-label="Main"]') && el.closest("button,a,[role=link]")) setTimeout(function () { if (app().state.navOpen) app().setState({ navOpen: false }); }, 0);
    later();
  }, true);
  document.addEventListener("focusin", function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/checkbox|radio|range|date|button/.test(e.target.type)) root.classList.add("hm-kb"); });
  document.addEventListener("focusout", function () { root.classList.remove("hm-kb"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && app() && app().state.navOpen && mq.matches) app().setState({ navOpen: false }); });
  /* Back to plain Home closes the box that was open */
  window.addEventListener("hashchange", function () { if (mq.matches && app() && /^#go=home(&|$)/.test(location.hash)) app().setState({ hbOpen: {}, row2: false, hbOpen2: {} }); later(); });
  window.addEventListener("scroll", function () { if (root.classList.contains("hm")) onScroll(); }, { passive: true });
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { var a = app(); if (a && a._setZoom) a._setZoom(); later(); });
  window.addEventListener("resize", later); window.addEventListener("load", later);
  var host = document.getElementById("app"); if (host) new MutationObserver(later).observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-expanded", "aria-hidden"] });
  sync();
})();
