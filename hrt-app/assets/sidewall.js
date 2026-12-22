/* HRT side wall (Dec 21, 2026, Scottie): tiles in the right sidebar that travel from low to high.
   Every other tile is a deal; the tiles in between tell people something useful or show a tool.
   - Up / down buttons bring back tiles that went by, or bring in the next one.
   - Pause, and 1x / 2x / 3x speed (remembered per browser, same idea as the old deal wall).
   - Hovering or tabbing into a tile holds it still. Drag with a mouse to reposition.
   - The page still scrolls normally over the wall (it never traps the wheel or a finger).
   Deals come from the page (component value sw_deals), so they match the rest of the dashboard.
   Bonuses come from the live hrt-bonuses feed. Edit the words in PROMOS below. */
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

  function promos() {
    var v = vals(), P = [], hasCal = !!v.calHas, hasWf = !!v.wfHas;
    if (bonus) {
      var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(bonus.expiresDate || "");
      P.push({ cls: "sw-blue", go: "bonuses", k: "Transfer bonus",
        art: '<span class="sw-pct" aria-hidden="true">+' + esc(bonus.bonusPct) + "%</span>",
        t: (bonus.bank === "amex" ? "Amex" : bonus.bankName || bonus.bank) + " to " + String(bonus.partner).replace(/\s+(Flying Club|Red)$/i, ""),
        s: "10,000 points become " + bonusOut(bonus) + "." + (d ? " Ends " + MON[+d[2] - 1] + " " + +d[3] + "." : ""), c: "Show me how" });
    }
    /* Dec 21: these were fixed boxes under the wall. Free members see the Pro tile; the two sample
       reminders show in the Pro preview only, until real member dates are connected. */
    if (v.isFreeOnly) P.push({ cls: "sw-navy", go: "pro", k: "Hawaii Reward Travel Pro", art: '<span class="sw-big" aria-hidden="true">6 months</span>',
      t: "Try Pro. The first 6 months are free.", s: "Then $15 per month", c: "See what's in it" });
    if (v.sdSample) P.push({ cls: "sw-sage", go: "nextcard", k: "Your next card", art: '<span class="sw-big" aria-hidden="true">90,000</span>', t: "Time to apply. Scottie's pick is ready.", s: "Points up next", c: "See my next card" });
    P.push({ cls: "sw-navy", go: "calendar", k: "Scottie's Atmos Points Calendar", art: calArt(),
      t: "Same route. 15,000 points or 25,000. Which day would you pick?", s: hasCal ? "" : (v.calPrice || ""), c: hasCal ? "Open my calendar" : "See the green days" });
    P.push({ cls: "sw-clay", go: "coach", k: "Coaching", art: '<span class="sw-big" aria-hidden="true">75,000</span>',
      t: "Is it time for your next 75,000 points?", s: "", c: "Find out" });
    P.push({ cls: "sw-teal", go: "wayfinder", k: "Scottie's Wayfinder", art: bubble("wf"),
      t: hasWf ? "Where to next?" : "Tell me the trip. I'll find the flights.", s: hasWf ? "" : "There and back, $100", c: hasWf ? "Start a search" : "See how it works" });
    P.push({ cls: "sw-sage", go: "strengths", k: "Card strengths", art: bubble("hw"),
      t: "It may already be in your wallet.", s: "", c: "Show me which one" });
    P.push({ cls: "sw-clay sw-face", go: "coach", k: "Coaching", art: '<img src="./img/scottie-cutout.png" alt="" draggable="false">',
      t: "Is it time for your next rewards card?", s: "Let Scottie be your coach.", c: "Ask the coach" });
    if (v.sdSample) P.push({ cls: "sw-clay", go: "fee", k: "Renewal fee, due Feb 10", art: "", t: "Keep, downgrade, or cancel?", s: "See what your card is still worth", c: "Help me decide" });
    P.push({ cls: "sw-teal", go: "redeem", k: "Did you know?", art: "",
      t: "You can book Delta flights on the Virgin Atlantic website.", s: "", c: "Tell me more" });
    P.push({ cls: "sw-clay", go: "coach", k: "Annual fees", art: "",
      t: "Are you paying an annual fee you don't need?", s: "Keep it, downgrade it, or cancel it.", c: "Help me decide" });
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
      '<b class="sw-h">' + esc(p.t) + '</b><span class="sw-f"><span>' + esc(p.s) + '</span><span class="sw-c">' + esc(p.c) + " &rsaquo;</span></span></button>";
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
    ".sw-blue{background:linear-gradient(150deg,#24456e,#3f6b9b)}.sw-navy{background:linear-gradient(150deg,#0d1b2e,#24344a)}.sw-clay{background:linear-gradient(150deg,#74391f,#9a5233)}.sw-teal{background:linear-gradient(150deg,#0b4452,#17697c)}.sw-sage{background:linear-gradient(150deg,#35543f,#4d7259)}" +
    ".sw-art{display:block;margin:2px 0 4px}.sw-pct,.sw-big{display:block;font-family:Montserrat,sans-serif;font-weight:800;line-height:1;color:#ffe3a1}.sw-pct{font-size:58px}.sw-big{font-size:48px}" +
    ".sw-face{min-height:212px;justify-content:flex-end}.sw-face .sw-art{position:absolute;right:-6px;top:0;margin:0}.sw-face .sw-art img{display:block;height:112px;width:auto;pointer-events:none}.sw-face .sw-k{position:absolute;left:16px;top:14px}" +
    ".sw-cal{display:block;background:#fff;border-radius:12px;padding:8px}.sw-calh{display:flex;justify-content:space-between;align-items:center;color:#1b2430;font-size:12.5px;padding:0 2px 6px}.sw-calh i{font-style:normal;font-size:11px;color:#5d6874}" +
    ".sw-calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.sw-calg>span{display:flex;flex-direction:column;align-items:center;border-radius:6px;padding:3px 0;font-size:9.5px;font-weight:700;line-height:1.2;animation:swPop 9s ease-out infinite both}.sw-calg b{font-size:11px;color:#1b2430}" +
    ".sw-calg .g{background:#c6e9cd;color:#17652f}.sw-calg .y{background:#fbe6b0;color:#6f5300}.sw-calg .r{background:#f6cfcb;color:#9c1f14}" +
    "@keyframes swPop{0%{opacity:0;transform:scale(.5)}4%{opacity:1;transform:scale(1.12)}7%,94%{opacity:1;transform:none}100%{opacity:0;transform:none}}" +
    ".sw-chat{display:flex;flex-direction:column;gap:7px}.sw-me{display:block;background:#fff;color:#1b2430;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:14px;line-height:1.4;min-height:78px}.sw-caret{display:inline-block;width:2px;height:15px;background:#d97040;vertical-align:-2px;margin-left:1px;animation:swBl 1s steps(2) infinite}" +
    "@keyframes swBl{50%{opacity:0}}.sw-ans{align-self:flex-start;display:flex;gap:4px;background:rgba(255,255,255,.2);border-radius:12px 12px 12px 4px;padding:8px 10px;opacity:0;transition:opacity .3s}.sw-ans.on{opacity:1}.sw-ans i{width:6px;height:6px;border-radius:50%;background:#fff;animation:asxDot 1.2s infinite}.sw-ans i:nth-child(2){animation-delay:.15s}.sw-ans i:nth-child(3){animation-delay:.3s}" +
    ".sw-tall .sw-me{min-height:98px}" +
    "@media (max-width:860px){.sw-win{height:560px}}" +
    "@media (prefers-reduced-motion:reduce){.sw-calg>span,.sw-caret,.sw-ans i{animation:none}}";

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
      } else if (t && !(drag && drag.moved) && !justDragged) GO[t.getAttribute("data-go")]();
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
    window.__sidewall = { get y() { return y; }, get H() { return H; }, pickBonus: pickBonus };
  }
  boot();
})();
