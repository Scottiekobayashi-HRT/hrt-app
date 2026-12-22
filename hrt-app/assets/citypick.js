/* HRT city picker (Dec 21, 2026, Scottie). One city list for every place a member picks a city to fly.
   Use: <input data-city>. Tap it to see the list, or type to narrow it. Any 3-letter airport code still works.
   Order: Honolulu, Maui, Kona, and Kauai on top, a line, then everything else A to Z.
   New York is one choice for JFK, LaGuardia, and Newark. */
(function () {
  "use strict";
  var TOP = ["Honolulu (HNL)", "Maui (OGG)", "Kona (KOA)", "Kauai (LIH)"];
  var REST = ["Amsterdam (AMS)", "Anchorage (ANC)", "Athens (ATH)", "Atlanta (ATL)", "Auckland (AKL)", "Austin (AUS)", "Bangkok (BKK)", "Barcelona (BCN)", "Boise (BOI)", "Boston (BOS)", "Brisbane (BNE)", "Burbank (BUR)", "Calgary (YYC)", "Cancun (CUN)", "Charlotte (CLT)", "Chicago (ORD)", "Dallas Fort Worth (DFW)", "Denver (DEN)", "Detroit (DTW)", "Dubai (DXB)", "Dublin (DUB)", "Fiji (NAN)", "Frankfurt (FRA)", "Fresno (FAT)", "Fukuoka (FUK)", "Guam (GUM)", "Hilo (ITO)", "Hong Kong (HKG)", "Houston (IAH)", "Istanbul (IST)", "Las Vegas (LAS)", "Lisbon (LIS)", "London Heathrow (LHR)", "Long Beach (LGB)", "Los Angeles (LAX)", "Los Cabos (SJD)", "Madrid (MAD)", "Manila (MNL)", "Melbourne (MEL)", "Mexico City (MEX)", "Miami (MIA)", "Minneapolis (MSP)", "Munich (MUC)", "Nagoya (NGO)", "Nashville (BNA)", "New York (All)", "Oakland (OAK)", "Okinawa (OKA)", "Ontario (ONT)", "Orange County (SNA)", "Orlando (MCO)", "Osaka (KIX)", "Paris (CDG)", "Philadelphia (PHL)", "Phoenix (PHX)", "Portland (PDX)", "Reno (RNO)", "Rome (FCO)", "Sacramento (SMF)", "Salt Lake City (SLC)", "San Diego (SAN)", "San Francisco (SFO)", "San Jose (SJC)", "Sapporo (CTS)", "Seattle (SEA)", "Seoul (ICN)", "Shanghai (PVG)", "Singapore (SIN)", "Spokane (GEG)", "Sydney (SYD)", "Tahiti (PPT)", "Taipei (TPE)", "Tampa (TPA)", "Tokyo Haneda (HND)", "Tokyo Narita (NRT)", "Toronto (YYZ)", "Tucson (TUS)", "Vancouver (YVR)", "Washington DC Dulles (IAD)", "Washington DC Reagan (DCA)", "Zurich (ZRH)"];
  REST.sort(function (a, b) { return a.localeCompare(b); });
  /* old airport codes that now belong to one city choice */
  var SAME = { JFK: "NYC", LGA: "NYC", EWR: "NYC" };
  var ALSO = { NYC: "new york jfk laguardia lga newark ewr", OGG: "kahului", LIH: "lihue", ORD: "ohare", KIX: "kansai", NAN: "nadi", PPT: "papeete", ICN: "incheon" };
  function cc(x) { return x === "New York (All)" ? "NYC" : x.slice(-4, -1); } /* a list entry's code */
  function code(s) { var t = String(s || "").trim(), m = /^new york \(all\)$/i.test(t) ? [0, "NYC"] : t.match(/\(([A-Za-z]{3})\)\s*$/) || t.match(/^([A-Za-z]{3})$/); if (!m) { /* a city typed out in full */
      var q = t.toLowerCase(); if (q.length < 3) return ""; var hit = TOP.concat(REST).filter(function (x) { return x.toLowerCase().replace(/\s*\([a-z]{3}\)$/, "") === q; }); return hit.length === 1 ? cc(hit[0]) : ""; }
    var c = m[1].toUpperCase(); return SAME[c] || c; }
  function name(c) { c = SAME[c] || c; var all = TOP.concat(REST); for (var i = 0; i < all.length; i++) if (cc(all[i]) === c) return all[i]; return c; }
  window.HRT_CITIES = { top: TOP, rest: REST, code: code, name: name };

  var box = null, inp = null, typed = false, at = -1;
  function hay(x) { return (x + " " + (ALSO[cc(x)] || "")).toLowerCase(); }
  function show(x) { return x; }
  function paint() {
    var q = typed ? inp.value.trim().toLowerCase() : "", f = function (x) { return !q || hay(x).indexOf(q) > -1; };
    var a = TOP.filter(f), b = REST.filter(f), cur = code(inp.value), n = 0;
    var row = function (x) { return '<div role="option" id="hrt-cp-' + n + '" data-n="' + n++ + '" data-v="' + x + '" aria-selected="' + (cc(x) === cur) + '">' + show(x) + "</div>"; };
    box.innerHTML = a.map(row).join("") + (a.length && b.length ? '<div class="hrt-cp-line" role="separator"></div>' : "") + b.map(row).join("") ||
      '<div class="hrt-cp-none">Not on the list. You can type its 3-letter airport code.</div>';
    at = -1; place();
  }
  function place() {
    if (!inp || !document.body.contains(inp)) return close();
    /* the page may be drawn with CSS zoom; measure how the box itself is scaled and undo it */
    box.style.left = "100px"; box.style.right = "auto"; var z = box.getBoundingClientRect().left / 100 || 1;
    var q = inp.getBoundingClientRect(), VH = window.innerHeight / z, VW = window.innerWidth / z, r = { top: q.top / z, bottom: q.bottom / z, left: q.left / z, width: q.width / z }, below = VH - r.bottom, h = Math.min(300, Math.max(below, r.top) - 14), up = below < 200 && r.top > below;
    box.style.maxHeight = h + "px"; box.style.width = Math.max(r.width, 200) + "px"; box.style.left = Math.min(r.left, VW - Math.max(r.width, 200) - 8) + "px";
    box.style.top = up ? "auto" : r.bottom + 4 + "px"; box.style.bottom = up ? VH - r.top + 4 + "px" : "auto";
  }
  function open(el) {
    if (!box) {
      var st = document.createElement("style");
      st.textContent = ".hrt-cp{position:fixed;z-index:9999;overflow:auto;background:#fff;color:#1b2430;border:1px solid #cfc9c1;border-radius:12px;box-shadow:0 12px 30px rgba(13,27,46,.22);padding:6px;font:16px Inter,sans-serif;box-sizing:border-box}.hrt-cp [role=option]{padding:9px 12px;border-radius:8px;cursor:pointer}.hrt-cp [role=option]:hover,.hrt-cp .on{background:#fdf1ea}.hrt-cp [aria-selected=true]{font-weight:700}.hrt-cp-line{border-top:2px dashed #cfc9c1;margin:6px 8px}.hrt-cp-none{padding:9px 12px;color:#4a5563;font-size:15px}";
      document.head.appendChild(st);
      box = document.createElement("div"); box.className = "hrt-cp"; box.id = "hrt-cp"; box.setAttribute("role", "listbox"); box.setAttribute("aria-label", "Cities"); document.body.appendChild(box);
      box.addEventListener("mousedown", function (e) { e.preventDefault(); });
      box.addEventListener("click", function (e) { var o = e.target.closest("[data-v]"); if (o) choose(o.getAttribute("data-v")); });
    }
    inp = el; typed = false; box.style.display = "block"; box.scrollTop = 0;
    el.setAttribute("role", "combobox"); el.setAttribute("aria-expanded", "true"); el.setAttribute("aria-controls", "hrt-cp"); el.setAttribute("autocomplete", "off");
    paint(); try { el.select(); } catch (e) {}
  }
  function close() { if (box) box.style.display = "none"; if (inp) { inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); } inp = null; }
  function choose(v) { var el = inp; el.value = v; close(); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
  function isCity(e) { return e.target && e.target.hasAttribute && e.target.hasAttribute("data-city"); }
  document.addEventListener("focusin", function (e) { if (isCity(e)) open(e.target); else if (inp) close(); });
  document.addEventListener("click", function (e) { if (isCity(e) && inp !== e.target) open(e.target); });
  document.addEventListener("focusout", function (e) { if (e.target === inp) close(); });
  document.addEventListener("input", function (e) { if (isCity(e) && e.isTrusted) { if (inp !== e.target) open(e.target); typed = true; paint(); } });
  document.addEventListener("keydown", function (e) {
    if (!inp || e.target !== inp) return;
    var os = box.querySelectorAll("[data-v]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!os.length) return; at = (at + (e.key === "ArrowDown" ? 1 : -1) + os.length) % os.length;
      os.forEach(function (o, i) { o.classList.toggle("on", i === at); }); os[at].scrollIntoView({ block: "nearest" }); inp.setAttribute("aria-activedescendant", os[at].id);
    } else if (e.key === "Enter" && (at > -1 || (typed && os.length === 1))) { e.preventDefault(); choose(os[at > -1 ? at : 0].getAttribute("data-v")); }
    else if (e.key === "Escape") close();
  });
  window.addEventListener("scroll", function (e) { if (inp && e.target !== box) place(); }, true);
  window.addEventListener("resize", function () { if (inp) place(); });
})();
