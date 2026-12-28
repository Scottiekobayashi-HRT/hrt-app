/* Scottie's Tokyo Map.
   Map: MapLibre (free) + OpenFreeMap tiles (free, no key, OpenStreetMap data), in our own colors.
   Who sees what: Pro Members get the full list from /api/tokyo-map, which checks their login on the server.
   Everyone else gets the teaser (data/tokyo-places-sample.js): one place per area, plus the counts.
   The list itself is data/tokyo-places.enc, locked with AES-256. The key is never in this repo. Scottie's private
   link (#k=...) opens it on test addresses only, never on the live site. /tokyo#teaser always shows the teaser.
   Photos: Wikimedia Commons, free licenses, credited on each card and under "Photo credits".
   Everything people click lives in a side panel on computers and a slide-up sheet on phones. */
(function () {
  "use strict";
  function run(list, opt) {
  var T = (opt && opt.teaser) || null, trouble = !!(opt && opt.trouble);
  /* Pricing: keep the same as PRICE_ALL in index.html. */
  var PRICE_ALL = "$15 per month, $60 for 6 months, or $99 for 12 months";
  var $ = function (id) { return document.getElementById(id); };
  /* Nine groups (the color) and the icon kinds inside each one. */
  var GROUPS = {
    "Food": ["#c2512b", ["noodles", "sushi", "meat", "izakaya", "japanese", "bites", "western"]],
    "Coffee and tea": ["#6f4a33", ["coffee", "tea"]],
    "Sweets and bakeries": ["#b03a68", ["sweets", "bakery"]],
    "Bars": ["#5b3a7a", ["bars", "music"]],
    "Shops": ["#9a6200", ["shops"]],
    "Things to do": ["#1f7a74", ["classes", "baths", "beauty", "fun", "hotels"]],
    "Sights": ["#8f2a20", ["landmarks", "shrines", "museums"]],
    "Parks": ["#2f7a48", ["parks"]],
    "Streets and areas": ["#4a5563", ["streets", "areas"]]
  };
  var KINDS = {
    noodles: ["Ramen, soba, and udon", "M3 12h18a9 9 0 0 1-5 8H8a9 9 0 0 1-5-8zM8 12V5M12 12V4M20 3L8 6.500"],
    sushi: ["Sushi and seafood", "M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11h.01"],
    meat: ["Meat, tempura, and yakitori", "M4 20L20 4M8.500 11l4.500 4.500M11 8.500l4.500 4.500M6.500 13.500l4 4M13.500 6l4.500 4.500"],
    izakaya: ["Izakaya", "M12 2v3M8 5h8M8 19h8M12 19v3M8 5c-4 3-4 11 0 14M16 5c4 3 4 11 0 14M5.500 10h13M5.500 14h13"],
    japanese: ["Japanese meals", "M4 11h16a8 8 0 0 1-5 7.500V20H9v-1.500A8 8 0 0 1 4 11zM6 11c0-4 12-4 12 0"],
    bites: ["Quick bites", "M12 3c2 0 9 12 9 14s-1 3-3 3H6c-2 0-3-1-3-3S10 3 12 3zM9 20v-5h6v5"],
    western: ["Pizza and Western", "M3 7c6-4 12-4 18 0L12 21zM9.500 10h.01M14 11h.01M12 15h.01"],
    coffee: ["Coffee", "M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3M12 3v3"],
    tea: ["Tea and matcha", "M5 10h14l-1.500 8a3 3 0 0 1-3 2h-5a3 3 0 0 1-3-2zM12 10c0-4 2-6 6-7 0 4-2 7-6 7z"],
    sweets: ["Sweets", "M7 11l5 10 5-10M6 11h12M7 11a5 5 0 0 1 10 0M12 6V3"],
    bakery: ["Bakeries", "M5 11a3.500 3.500 0 0 1 2-6h10a3.500 3.500 0 0 1 2 6v8H5zM10 9v4M14 9v4"],
    bars: ["Bars", "M4 4h16l-8 9zM12 13v7M8 20h8"],
    music: ["Music bars", "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"],
    shops: ["Shops", "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"],
    classes: ["Hands-on classes", "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"],
    baths: ["Baths and onsen", "M4 14c0 8 16 8 16 0M8 11c-2-3 2-4 0-7M12 11c-2-3 2-4 0-7M16 11c-2-3 2-4 0-7"],
    hotels: ["Hotels", "M3 20V6M3 12h18v8M3 17h18M7 12V9h8a4 4 0 0 1 4 3"],
    beauty: ["Beauty and spa", "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17v4M17 19h4"],
    fun: ["Fun", "M12 3l2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z"],
    landmarks: ["Landmarks", "M12 2v5M9 21l3-14 3 14M7 21h10M9.500 14h5M10.500 10h3"],
    shrines: ["Shrines and temples", "M3 6c6 2 12 2 18 0M5 10h14M7 7v14M17 7v14"],
    museums: ["Museums and art", "M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"],
    parks: ["Parks and gardens", "M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4"],
    streets: ["Streets and alleys", "M7 21L10 3M17 21L14 3M12 5v2M12 11v2M12 17v2"],
    areas: ["Neighborhoods", "M3 21V10l5-4 5 4v11M13 21V7l4-3 4 3v14M7 14h2M16.500 12h1"]
  };
  Object.keys(GROUPS).forEach(function (g) { GROUPS[g][1].forEach(function (k) { KINDS[k].push(g, GROUPS[g][0]); }); });
  /* Short names for the big bubbles on the opening view. */
  var SHORT = { "Shibuya, Harajuku & Omotesando": "Shibuya", "Shinjuku & Ikebukuro": "Shinjuku", "Ginza, Tsukiji & Tokyo Station": "Ginza", "Asakusa, Ueno & Yanaka": "Asakusa", "Ebisu, Daikanyama & Meguro": "Ebisu", "Roppongi, Azabu & Akasaka": "Roppongi", "Shimokitazawa & Western Tokyo": "Shimokitazawa", "Akihabara & Kanda": "Akihabara", "East Tokyo & Tokyo Bay": "East Tokyo" };
  var COVER = {"Shibuya, Harajuku & Omotesando": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Tokyo_Shibuya_Scramble_Crossing_2018-10-09.jpg/960px-Tokyo_Shibuya_Scramble_Crossing_2018-10-09.jpg", "f": "Tokyo Shibuya Scramble Crossing 2018-10-09.jpg", "y": 2018, "l": "CC BY-SA 2.0", "by": "Benh LIEU SONG"}, "Shinjuku & Ikebukuro": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Kabukicho_red_gate_and_colorful_neon_street_signs_at_night,_Shinjuku,_Tokyo,_Japan.jpg/960px-Kabukicho_red_gate_and_colorful_neon_street_signs_at_night,_Shinjuku,_Tokyo,_Japan.jpg", "f": "Kabukicho red gate and colorful neon street signs at night, Shinjuku, Tokyo, Japan.jpg", "y": 2019, "l": "CC BY-SA 4.0", "by": "Basile Morin"}, "Ginza, Tsukiji & Tokyo Station": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Illuminated_street_corner_at_blue_hour_-_facade_of_the_building_Fujiya_in_Ginza_Chuo-ku_Tokyo_Japan.jpg/960px-Illuminated_street_corner_at_blue_hour_-_facade_of_the_building_Fujiya_in_Ginza_Chuo-ku_Tokyo_Japan.jpg", "f": "Illuminated street corner at blue hour - facade of the building Fujiya in Ginza Chuo-ku Tokyo Japan.jpg", "y": 2019, "l": "CC BY-SA 4.0", "by": "Basile Morin"}, "Asakusa, Ueno & Yanaka": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Senso-ji_Temple_@_Asakusa_(13824517393).jpg/960px-Senso-ji_Temple_@_Asakusa_(13824517393).jpg", "f": "Senso-ji Temple @ Asakusa (13824517393).jpg", "y": 2014, "l": "CC BY 2.0", "by": "Guilhem Vellut"}, "Ebisu, Daikanyama & Meguro": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Cherry_blossoms_@_Meguro_River_(13592700445).jpg/960px-Cherry_blossoms_@_Meguro_River_(13592700445).jpg", "f": "Cherry blossoms @ Meguro River (13592700445).jpg", "y": 2014, "l": "CC BY 2.0", "by": "Guilhem Vellut"}, "Roppongi, Azabu & Akasaka": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Tokyo_Tower_Shinkoin.jpg/960px-Tokyo_Tower_Shinkoin.jpg", "f": "Tokyo Tower Shinkoin.jpg", "y": 2019, "l": "CC BY-SA 4.0", "by": "Matsujima"}, "Shimokitazawa & Western Tokyo": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Walk_in_Shimokitazawa_5.jpg/960px-Walk_in_Shimokitazawa_5.jpg", "f": "Walk in Shimokitazawa 5.jpg", "y": 2022, "l": "CC0", "by": "Syced"}, "Akihabara & Kanda": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Akihabara_Electric_Town_bei_Nacht_08.jpg/960px-Akihabara_Electric_Town_bei_Nacht_08.jpg", "f": "Akihabara Electric Town bei Nacht 08.jpg", "y": 2018, "l": "CC BY-SA 4.0", "by": "Zairon"}, "East Tokyo & Tokyo Bay": {"u": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Kiyosumi_Garden_pond.jpg/960px-Kiyosumi_Garden_pond.jpg", "f": "Kiyosumi Garden pond.jpg", "y": 2024, "l": "CC0", "by": "JuicyTomato56"}};
  var Z_PINS = 12.4;
  var STARTS = [["Tokyo Station", 139.7671, 35.6812], ["Shinjuku Station", 139.7003, 35.6896], ["Shibuya Station", 139.7016, 35.6580],
    ["Ueno Station", 139.7770, 35.7138], ["Asakusa Station", 139.7976, 35.7108], ["Ginza Station", 139.7640, 35.6717], ["Shinagawa Station", 139.7388, 35.6285], ["Ikebukuro Station", 139.7109, 35.7295]];
  /* Opens flat, looking straight down. Tapping an area or a place dives into 3D. */
  var HOME = { bounds: [[139.655, 35.622], [139.835, 35.742]], padding: { top: 90, bottom: 40, left: 450, right: 40 } };
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var phone = function () { return matchMedia("(max-width:760px)").matches; };
  var places = (list || []).filter(function (p) { return p.name && p.ll; });
  places.forEach(function (p, i) { p.id = i; if (!KINDS[p.kind]) p.kind = "landmarks"; p.group = KINDS[p.kind][2]; });
  var areas = Object.keys(SHORT).filter(function (a) { return T || places.some(function (p) { return p.area === a; }); });
  /* In the teaser, how many places the full map has (all areas or one, for the type picked). */
  var full = function (a, g) { var n = 0; Object.keys(T.counts).forEach(function (x) { if (!a || a === x) Object.keys(T.counts[x]).forEach(function (y) { if (!g || g === "All" || g === y) n += T.counts[x][y]; }); }); return n; };
  /* No photo of the place yet: borrow the closest one we have, under its color and icon, and say so on the card. */
  var stand = function (p) { if (p.st === undefined) { var b = null, m = 6; places.forEach(function (x) { if (x.photo && !x.photo.mine) { var d = km(p.ll, x.ll); if (d < m) { m = d; b = x; } } }); p.st = b || null; } return p.st; };
  var small = function (u) { return u.replace("/960px-", "/330px-").replace(/(staticflickr\.com\/.*)_b\.jpg$/, "$1_n.jpg"); };
  /* Scottie's own photos travel inside the locked list (data:), never as files in the public code. */
  var own = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;
  var thumb = function (im) { return im.s && own.test(im.s) ? im.s : small(im.u); };
  var pic = function (p) { if (p.photo && own.test(p.photo.u)) return p.photo; return p.photo && /^https:\/\/[^"'()\s]+$/.test(p.photo.u.replace(/[()']/g, "")) ? p.photo : null; };
  var css = function (u) { return "url('" + u.replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29") + "')"; };
  var via = function (u) { return "/api/tokyo-photo?u=" + encodeURIComponent(u); };
  document.addEventListener("error", function (e) { var i = e.target; if (!i || i.tagName !== "IMG" || !/^https:\/\/upload\.wikimedia\.org\//.test(i.src)) return; i.src = via(i.src); }, true);
  var hasPicks = places.some(function (p) { return p.pick; });
  var type = "All", kind = "", area = "", picks = false, sel = null, start = null, gps = null, watching = false, nearFirst = false, night = document.documentElement.getAttribute("data-theme") === "dark", threeD = true, map = null;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var icon = function (t) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + KINDS[t][1] + '"/></svg>'; };

  /* ---------- landmarks drawn by hand, as stacked rings ---------- */
  function ring(c, r, n, rot) {
    var a = [], k = Math.cos(c[1] * Math.PI / 180);
    for (var i = 0; i <= n; i++) { var t = (i % n) / n * 2 * Math.PI + rot; a.push([c[0] + r * Math.cos(t) / (111320 * k), c[1] + r * Math.sin(t) / 110540]); }
    return a;
  }
  function landmarks() {
    var f = [], add = function (c, r, b, h, col, n, rot) { f.push({ type: "Feature", properties: { b: b, h: h, c: col }, geometry: { type: "Polygon", coordinates: [ring(c, r, n || 4, rot == null ? Math.PI / 4 : rot)] } }); };
    var T = [139.74543, 35.65858], S = [139.81071, 35.71006], h, r;
    for (h = 0; h < 250; h += 10) { r = 5 + 46 * Math.pow(1 - h / 250, 2.1); add(T, r, h, h + 10, Math.floor(h / 40) % 2 ? "#fff6ee" : "#e2532a"); }
    add(T, 19, 120, 134, "#fdfbf7"); add(T, 9, 223, 233, "#fdfbf7"); add(T, 3, 250, 333, "#e2532a");
    for (h = 0; h < 490; h += 14) { r = 11 + 27 * Math.pow(1 - h / 490, 1.5); add(S, r, h, h + 14, "#dfe6ec", 12, 0); }
    add(S, 32, 340, 366, "#b9c7d3", 24, 0); add(S, 24, 445, 462, "#b9c7d3", 24, 0); add(S, 5, 490, 634, "#eef2f5", 8, 0);
    return { type: "FeatureCollection", features: f };
  }

  /* The chosen pin grows. Towers drawn in 3D lose their pin while chosen, so it doesn't cover them. */
  function tower(p) { return !!p && /^Tokyo (Tower|Skytree)$/.test(p.name); }
  function pinSize() { return ["case", ["==", ["get", "id"], sel ? sel.id : -1], tower(sel) && threeD ? 0 : 1.35, 1]; }

  /* ---------- the look of the map ---------- */
  /* Color and texture (Scottie, Dec 26: only if it doesn't slow anyone down). Nothing extra is downloaded: the waves, grass,
     and trees are tiny pictures drawn once here and repeated by the graphics chip. Slow phones and data-saver get the plain
     map, and if moving the map turns out choppy the texture switches itself off (watchSpeed). /tokyo?plain=1 shows it plain. */
  var rich = (function () { try { return !/[?&]plain=1/.test(location.search) && !((navigator.connection || {}).saveData) && (navigator.deviceMemory || 8) >= 3 && localStorage.getItem("hrtTokyoPlain") !== "1"; } catch (e) { return true; } })();
  function watchSpeed() {
    if (!rich) return; var on = false, last = 0, slow = 0, seen = 0;
    var tick = function (t) { if (!on) return; if (last && !document.hidden) gaps.push(t - last); last = t; requestAnimationFrame(tick); }, gaps = [];
    map.on("movestart", function () { if (on || !rich) return; on = true; last = 0; gaps = []; requestAnimationFrame(tick); });
    map.on("moveend", function () {
      on = false; if (!rich || gaps.length < 15 || seen > 11) return;
      seen++; gaps.sort(function (a, b) { return a - b; }); if (gaps[gaps.length >> 1] > 40) slow++;
      if (slow > 2) { rich = false; try { localStorage.setItem("hrtTokyoPlain", "1"); } catch (e) {} map.setStyle(style(), { diff: true }); }
    });
  }
  function drawTexture(id) {
    var dark = /-n$/.test(id), sea = id.indexOf("water") > 0, wood = id.indexOf("wood") > 0, n = 64, s = 2, c = document.createElement("canvas"), x = c.getContext("2d"), i, k;
    c.width = c.height = n * s; x.scale(s, s); x.lineCap = "round";
    x.fillStyle = sea ? (dark ? "#0d2030" : "#6fbfd8") : wood ? (dark ? "#1b3a2d" : "#9ccf86") : (dark ? "#1f3f33" : "#b9e09c"); x.fillRect(0, 0, n, n);
    /* Drawn again on every side, so the edges meet with no seam. */
    var all = function (fn) { for (i = -1; i < 2; i++) for (k = -1; k < 2; k++) { x.save(); x.translate(i * n, k * n); fn(); x.restore(); } };
    if (sea) [[8, 12, 0], [38, 26, 1], [14, 42, 1], [46, 56, 0]].forEach(function (w) { all(function () { x.strokeStyle = w[2] ? (dark ? "rgba(120,170,205,.16)" : "rgba(255,255,255,.5)") : (dark ? "rgba(0,0,0,.25)" : "rgba(38,128,164,.28)"); x.lineWidth = 1.6; x.beginPath(); x.moveTo(w[0], w[1]); x.quadraticCurveTo(w[0] + 5, w[1] - 4, w[0] + 10, w[1]); x.quadraticCurveTo(w[0] + 15, w[1] + 4, w[0] + 20, w[1]); x.stroke(); }); });
    else (wood ? [[10, 12, 7], [32, 8, 6], [52, 18, 8], [20, 32, 8], [42, 38, 7], [8, 50, 6], [30, 54, 8], [56, 54, 6]] : [[14, 16, 4.5], [46, 40, 5.5], [24, 52, 3.8]]).forEach(function (t) { all(function () {
      x.fillStyle = dark ? "rgba(0,0,0,.25)" : "rgba(52,96,48,.22)"; x.beginPath(); x.arc(t[0] + 1.6, t[1] + 2, t[2], 0, 7); x.fill();
      x.fillStyle = dark ? "#2a5a45" : wood ? "#79b566" : "#86c26f"; x.beginPath(); x.arc(t[0], t[1], t[2], 0, 7); x.fill();
      x.fillStyle = dark ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.28)"; x.beginPath(); x.arc(t[0] - t[2] * 0.3, t[1] - t[2] * 0.35, t[2] * 0.45, 0, 7); x.fill();
    }); });
    map.addImage(id, x.getImageData(0, 0, c.width, c.height), { pixelRatio: s });
  }
  function style() {
    var C = night ? { land: "#17212e", water: "#0c1722", park: "#1d3a30", wood: "#1b3a2d", school: "#1f2938", road: "#3a4658", main: "#58667c", hwy: "#a8683f", rail: "#5e6b7d", path: "#33485a", b1: "#263447", b2: "#33445b", b3: "#4a5d78", text: "#e8edf3", halo: "#121b27", street: "#b9c4d1", stn: "#f2a57d", sky: "#0c1420", hor: "#253449" }
      : { land: "#f7f2ea", water: "#8fc7dc", park: "#bfe0a8", wood: "#a9d394", school: "#efe5d3", road: "#ffffff", main: "#ffe3a8", hwy: "#f5b56b", rail: "#a59c92", path: "#e3d8c5", b1: "#f6ead9", b2: "#eebf98", b3: "#a9bcc6", text: "#1b2430", halo: "#ffffff", street: "#55493c", stn: "#a4481c", sky: "#a9d6ea", hor: "#f6ebdd" };
    var tx = function (n) { return "tx-" + n + (night ? "-n" : ""); };
    if (rich) {
      if (!night) { C.water = "#6fbfd8"; C.land = "#f8f0e2"; C.main = "#ffd98a"; C.hwy = "#f2a04e"; C.sky = "#86c9ea"; C.hor = "#fbe3c8"; }
    }
    var en = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
    var both = ["case", ["all", ["has", "name:en"], ["has", "name"], ["!=", ["get", "name:en"], ["get", "name"]]], ["format", ["get", "name:en"], {}, "\n", {}, ["get", "name"], { "font-scale": 0.82 }], ["format", en, {}]];
    var cls = function () { return ["in", ["get", "class"], ["literal", [].slice.call(arguments)]]; };
    var wide = function (a, b, c) { return ["interpolate", ["exponential", 1.6], ["zoom"], 10, a, 14, b, 18, c]; };
    var L = function (id, t, src, o) { var x = { id: id, type: t, source: "omt", "source-layer": src }; Object.keys(o).forEach(function (k) { x[k] = o[k]; }); return x; };
    var line = { "line-cap": "round", "line-join": "round" };
    var label = function (color, w) { return { "text-color": color, "text-halo-color": C.halo, "text-halo-width": w || 1.6 }; };
    return {
      version: 8, glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
      light: { anchor: "viewport", color: night ? "#b9c9e6" : "#fff4e2", intensity: night ? 0.25 : 0.38, position: [1.3, 215, 35] },
      sky: { "sky-color": C.sky, "horizon-color": C.hor, "fog-color": C.hor, "fog-ground-blend": 0.6, "horizon-fog-blend": 0.7, "sky-horizon-blend": 0.8 },
      sources: {
        omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
        lm: { type: "geojson", data: landmarks() },
        places: { type: "geojson", data: placeData(), cluster: true, clusterRadius: 34, clusterMaxZoom: 14 },
        me: { type: "geojson", data: meData() },
        trip: { type: "geojson", data: tripData() }
      },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": C.land } },
        /* Two layers, not one that picks its picture per shape: that version stuttered. */
        ...(rich ? [L("wood", "fill", "landcover", { filter: cls("wood"), paint: { "fill-pattern": tx("wood") } })] : []),
        L("green", "fill", "landcover", { filter: rich ? cls("grass", "farmland") : cls("grass", "wood", "farmland"), paint: rich ? { "fill-pattern": tx("grass") } : { "fill-color": ["match", ["get", "class"], "wood", C.wood, C.park], "fill-opacity": 0.8 } }),
        L("use", "fill", "landuse", { filter: rich ? cls("school", "university", "hospital", "stadium", "cemetery", "commercial", "retail", "industrial") : cls("school", "university", "hospital", "stadium", "cemetery"), paint: { "fill-color": rich ? ["match", ["get", "class"], ["commercial", "retail"], night ? "#22293b" : "#fbe2cf", "industrial", night ? "#1c2836" : "#e6e3e6", "cemetery", night ? "#1d3a30" : "#cfe0b8", night ? C.school : "#f3e3b8"] : C.school } }),
        L("park", "fill", "park", { paint: rich ? { "fill-pattern": tx("grass") } : { "fill-color": C.park, "fill-opacity": 0.75 } }),
        L("water", "fill", "water", { filter: ["!=", ["get", "brunnel"], "tunnel"], paint: rich ? { "fill-pattern": tx("water") } : { "fill-color": C.water } }),
        ...(rich ? [L("shore", "line", "water", { minzoom: 10, filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "line-color": night ? "#35566b" : "#e9dcb4", "line-width": wide(0.8, 2.4, 6) } })] : []),
        L("river", "line", "waterway", { filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "line-color": C.water, "line-width": wide(0.5, 2, 8) } }),
        L("path", "line", "transportation", { minzoom: 14, filter: cls("path", "track"), layout: line, paint: { "line-color": C.path, "line-width": wide(0.4, 1, 5) } }),
        L("minor", "line", "transportation", { minzoom: 12, filter: cls("minor", "service"), layout: line, paint: { "line-color": C.road, "line-width": wide(0.3, 1.8, 14) } }),
        L("mid", "line", "transportation", { filter: cls("tertiary", "secondary"), layout: line, paint: { "line-color": C.road, "line-width": wide(0.8, 3.2, 20) } }),
        ...(rich ? [L("edge", "line", "transportation", { minzoom: 11, filter: cls("motorway", "primary", "trunk"), layout: line, paint: { "line-color": night ? "#0f1722" : "#d9974f", "line-width": wide(1.9, 5.8, 27) } })] : []),
        L("main", "line", "transportation", { filter: cls("primary", "trunk"), layout: line, paint: { "line-color": C.main, "line-width": wide(1.1, 4.2, 24) } }),
        L("hwy", "line", "transportation", { filter: cls("motorway"), layout: line, paint: { "line-color": C.hwy, "line-width": wide(1.3, 4, 20) } }),
        L("rail", "line", "transportation", { minzoom: 11, filter: ["all", cls("rail"), ["!=", ["get", "brunnel"], "tunnel"]], paint: { "line-color": C.rail, "line-width": wide(0.6, 1.5, 4) } }),
        L("bld", "fill-extrusion", "building", { minzoom: 13, filter: ["!=", ["get", "hide_3d"], true], paint: {
          "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6]].concat(!rich ? [4, C.b1, 32, C.b2, 85, C.b3] : night ? [4, "#28374a", 14, "#33415a", 32, "#3d4d6a", 70, "#4c6484", 150, "#5f86a8"] : [4, "#fdf1de", 10, "#f9dfc1", 20, "#f0bf98", 36, "#dfa58f", 62, "#b9c3c4", 110, "#86afc6"]),
          "fill-extrusion-height": threeD ? ["interpolate", ["linear"], ["zoom"], 13, 0, 14.2, ["coalesce", ["get", "render_height"], 6]] : 0,
          "fill-extrusion-base": threeD ? ["interpolate", ["linear"], ["zoom"], 13, 0, 14.2, ["coalesce", ["get", "render_min_height"], 0]] : 0, "fill-extrusion-opacity": 0.92 } }),
        { id: "lm", type: "fill-extrusion", source: "lm", layout: { visibility: threeD ? "visible" : "none" }, paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-base": ["get", "b"], "fill-extrusion-height": ["get", "h"] } },
        L("street", "symbol", "transportation_name", { minzoom: 13.5, layout: { "symbol-placement": "line", "text-field": en, "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 11, 18, 15], "symbol-spacing": 320 }, paint: label(C.street) }),
        L("stn", "symbol", "poi", { minzoom: 13.2, filter: ["all", ["==", ["get", "class"], "railway"], ["in", ["get", "subclass"], ["literal", ["station", "subway", "halt"]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 11, 17, 15], "text-max-width": 9, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.stn) }),
        L("area", "symbol", "place", { minzoom: 11, maxzoom: 16, filter: ["all", cls("suburb", "quarter", "neighbourhood", "town"), ["!", ["in", "丁目", ["coalesce", ["get", "name"], ""]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 15, 16], "text-max-width": 8, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.text) }),
        L("city", "symbol", "place", { maxzoom: 12.5, filter: cls("city"), layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": 17 }, paint: label(C.text, 2) }),
        { id: "way", type: "line", source: "me", filter: ["==", ["get", "k"], "way"], layout: { "line-cap": "round" }, paint: { "line-color": "#d97040", "line-width": 4, "line-dasharray": [0.2, 2] } },
        { id: "halo", type: "circle", source: "me", filter: ["==", ["get", "k"], "me"], paint: { "circle-radius": 22, "circle-color": "#1a73e8", "circle-opacity": 0.2 } },
        { id: "me", type: "circle", source: "me", filter: ["any", ["==", ["get", "k"], "me"], ["==", ["get", "k"], "from"]], paint: { "circle-radius": 9, "circle-color": ["match", ["get", "k"], "me", "#1a73e8", "#1b2430"], "circle-stroke-color": "#fff", "circle-stroke-width": 3 } },
        { id: "tripB", type: "line", source: "trip", layout: line, paint: { "line-color": "#fff", "line-width": 9 } },
        { id: "trip", type: "line", source: "trip", layout: line, paint: { "line-color": "#d97040", "line-width": 5 } },
        { id: "clus", type: "symbol", source: "places", minzoom: Z_PINS, filter: ["has", "point_count"], layout: { "icon-image": "clus", "icon-allow-overlap": true, "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 16, "text-allow-overlap": true }, paint: { "text-color": "#fff", "icon-opacity": dim(), "text-opacity": dim() } },
        { id: "pin", type: "symbol", source: "places", minzoom: Z_PINS, filter: ["!", ["has", "point_count"]], layout: { "icon-image": ["concat", "pin-", ["get", "kind"]], "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-size": pinSize(), "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-anchor": "top", "text-offset": [0, 0.2], "text-optional": true, "text-max-width": 9, "symbol-sort-key": ["case", ["get", "pick"], 0, 1] }, paint: Object.assign({ "icon-opacity": dim(), "text-opacity": dim() }, label(C.text, 2)) }
      ]
    };
  }
  function drawIcon(id) {
    var s = 2, c = document.createElement("canvas"), x = c.getContext("2d");
    if (id === "clus") { c.width = c.height = 46 * s; x.scale(s, s); x.fillStyle = "#1b2430"; x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath(); x.arc(23, 23, 20, 0, 7); x.fill(); x.stroke(); }
    else {
      var t = KINDS[id.slice(4)]; if (!t) return;
      c.width = 44 * s; c.height = 54 * s; x.scale(s, s); x.fillStyle = t[3]; x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.lineJoin = "round";
      x.beginPath(); x.arc(22, 21, 18, Math.PI * 0.8, Math.PI * 0.2); x.lineTo(22, 51); x.closePath(); x.fill(); x.stroke();
      x.translate(11, 10); x.scale(0.92, 0.92); x.lineWidth = 2.1; x.lineCap = "round"; x.stroke(new Path2D(t[1]));
    }
    map.addImage(id, x.getImageData(0, 0, c.width, c.height), { pixelRatio: s });
  }

  /* ---------- places ---------- */
  function match(p, skipArea) {
    var q = $("q").value.trim().toLowerCase();
    return (type === "All" || p.group === type) && (!kind || p.kind === kind) && (skipArea || !area || p.area === area) && (!picks || p.pick) &&
      (!q || [p.name, p.area, p.near, p.group, KINDS[p.kind][0], p.why, p.order].join(" ").toLowerCase().indexOf(q) > -1);
  }
  function inTokyo() { return !!gps && gps[0] > 138.9 && gps[0] < 140.6 && gps[1] > 35.2 && gps[1] < 36.2; }
  function shown() {
    var a = places.filter(function (p) { return match(p); });
    return nearFirst && inTokyo() ? a.sort(function (x, y) { return km(gps, x.ll) - km(gps, y.ll); }) : a;
  }
  function away(p) { var m = km(gps, p.ll) * 0.6214; return (m < 0.1 ? "Right here" : m.toFixed(1) + " miles away"); }
  function placeData() { return { type: "FeatureCollection", features: shown().map(function (p) { return { type: "Feature", properties: { id: p.id, name: p.name, kind: p.kind, pick: !!p.pick }, geometry: { type: "Point", coordinates: p.ll } }; }) }; }
  function meData() {
    var at = start ? [start[1], start[2]] : gps, f = [], pt = function (c, k) { return { type: "Feature", properties: { k: k }, geometry: { type: "Point", coordinates: c } }; };
    if (start && start[0] !== "me") f.push(pt(at, "from"));
    if (gps) f.push(pt(gps, "me"));
    if (sel && at && km(at, sel.ll) < 80) f.push({ type: "Feature", properties: { k: "way" }, geometry: { type: "LineString", coordinates: [at, sel.ll] } });
    return { type: "FeatureCollection", features: f };
  }
  function put(id, d) { var s = map && map.getSource(id); if (s) s.setData(d); }
  function drawList() {
    var a = shown(), n = T && !$("q").value ? full(area, type) : a.length;
    $("count").textContent = (area ? SHORT[area] + ": " : nearFirst && inTokyo() ? "Closest to you: " : "") + n + (n === 1 ? " place" : " places");
    $("bClear").hidden = !(nearFirst || area || type !== "All" || picks || $("q").value);
    $("list").innerHTML = (a.length ? a.map(function (p) {
      var im = pic(p), c = KINDS[p.kind][3], st = im ? null : stand(p);
      return '<li><button type="button" data-id="' + p.id + '"><span class="th" style="background:linear-gradient(145deg,' + c + "," + c + 'bb)">' + (im ? '<img loading="lazy" alt="" src="' + esc(thumb(im)) + '">' : (st ? '<img class="st" loading="lazy" alt="" src="' + esc(thumb(st.photo)) + '"><i class="tint" style="background:' + c + '"></i>' : "") + icon(p.kind)) + "</span><span><strong>" + esc(p.name) + (p.pick ? ' <i class="star" title="Scottie\'s pick">&#9733;</i>' : "") + "</strong><small>" + esc(KINDS[p.kind][0]) + "</small>" + (nearFirst && inTokyo() ? "<small><b>" + away(p) + "</b></small>" : p.near ? "<small>" + esc(p.near) + "</small>" : "") + "</span></button>" + addBtn(p) + "</li>";
    }).join("") : T ? "" : '<li class="none">Nothing matches yet. Try another word, or tap Show all of Tokyo.</li>') + (T ? lockRow(a.length) : "") + '<li><button type="button" class="cred" id="bCred" style="display:block;width:auto">Photo credits</button></li>';
    put("places", placeData()); drawAreas(); drawStrip();
  }
  /* ---------- the teaser: what an Ohana Member sees ---------- */
  function lockRow(open) {
    if (trouble) return '<li class="lock"><b>The full map isn\'t loading right now</b><p>Please try again in a few minutes.</p><button type="button" class="btn main" id="bRetry">Try again</button></li>';
    var n = $("q").value ? 0 : full(area, type) - open, where = area ? " in " + SHORT[area] : "";
    return '<li class="lock"><span class="ghost" aria-hidden="true"><i></i><i></i><i></i></span><b>' + (n > 0 ? n + " more " + (n === 1 ? "place" : "places") + where : "Search all " + T.total + " places") + '</b><p>The full map comes with Pro.</p><button type="button" class="btn main" id="bPro">See what you get</button></li>';
  }
  function pitch() {
    keepList(); $("listView").hidden = true; $("card").hidden = false; snap("full"); $("card").scrollTop = 0; var im = COVER["Shinjuku & Ikebukuro"];
    $("card").innerHTML = '<div class="pic"><img class="big" alt="" src="' + esc(im.u) + '"><button type="button" class="back" id="bBack">&lsaquo; Back</button><div class="t"><h2>Tokyo, without the 40 open tabs</h2><p>' + T.total + ' places to eat, drink, shop, and explore</p></div></div><div class="body">' +
      "<h3>Sound familiar?</h3><p>It's 7 PM in Shibuya. The kids are hungry, your feet hurt, and everyone is on their phone reading reviews.</p>" +
      "<h3>What the full map does for you</h3><ul><li><b>See what's close.</b> Tap Near me and the list starts with the place closest to where you're standing.</li><li><b>Get there.</b> Tap Take me there and Google Maps gives you directions.</li><li><b>Keep your own list.</b> Save the places you like, and get directions to any of them from where you are.</li><li><b>Know why it's worth it.</b> Every place has a short note.</li><li><b>Plan by neighborhood.</b> Fly over " + areas.length + " areas in 3D and see what's around each one.</li></ul>" +
      '<div class="go cost"><h3>What does it cost?</h3><p>The full map comes with Pro.</p><p><b>' + PRICE_ALL + '</b></p><p>Pro also includes Scottie\'s full Atmos Points Calendar.</p><a class="btn main" id="bBuy" href="/#page=pro">See what Pro includes</a></div><p class="src">Photo: ' + credit(im) + "</p></div>";
    $("bBack").onclick = function () { select(null); };
    $("bBuy").onclick = function (e) { if (window.top !== window) { e.preventDefault(); try { parent.location.hash = "#page=pro"; } catch (x) {} } };
  }
  function drawStrip() {
    $("areas").innerHTML = areas.map(function (a) { var n = T ? full(a, type) : places.filter(function (p) { return p.area === a && match(p, true); }).length; return '<button type="button" data-a="' + esc(a) + '" aria-pressed="' + (a === area) + '"><img alt="" src="' + esc(small(COVER[a].u)) + '"><span>' + esc(SHORT[a]) + "<small>" + n + " places</small></span></button>"; }).join("");
    var on = $("areas").querySelector("[aria-pressed=true]"); $("areas").scrollLeft = on ? on.offsetLeft - 16 : 0;
  }
  function chip(attr, val, on, label, svg, color) { return '<button type="button" data-' + attr + '="' + esc(val) + '" aria-pressed="' + on + '">' + (svg ? '<span class="dot" style="background:' + color + '">' + icon(svg) + "</span>" : "") + esc(label) + "</button>"; }
  function drawTypes() {
    var has = function (f) { return places.some(f); };
    if (T) has = function (f) { return Object.keys(GROUPS).some(function (g) { return f({ group: g }) && full("", g) > 0; }); };
    $("types").innerHTML = (hasPicks ? '<button type="button" data-p="1" aria-pressed="' + picks + '">&#9733; Scottie\'s picks</button>' : "") + chip("t", "All", type === "All", "All") +
      Object.keys(GROUPS).filter(function (g) { return has(function (p) { return p.group === g; }); }).map(function (g) { return chip("t", g, g === type, g, GROUPS[g][1][0], GROUPS[g][0]); }).join("");
    var ks = type === "All" || T ? [] : GROUPS[type][1].filter(function (k) { return has(function (p) { return p.kind === k; }); });
    $("kinds").hidden = ks.length < 2;
    $("kinds").innerHTML = ks.length < 2 ? "" : ks.map(function (k) { return chip("k", k, k === kind, KINDS[k][0], k, KINDS[k][3]); }).join("");
  }

  /* ---------- area bubbles on the flat opening view ---------- */
  var bubbles = {};
  function drawAreas() {
    if (!map) return;
    areas.forEach(function (a) {
      var all = places.filter(function (p) { return p.area === a; }), n = T ? full(a, type) : all.filter(function (p) { return match(p, true); }).length, b = bubbles[a];
      if (!b) {
        var mid = function (i) { var v = all.map(function (p) { return p.ll[i]; }).sort(function (x, y) { return x - y; }); return v[Math.floor(v.length / 2)]; };
        var el = document.createElement("button"); el.type = "button"; el.className = "bub"; el.innerHTML = "<i><img alt='' src=\"" + esc(small(COVER[a].u)) + "\"><b></b></i><span>" + esc(SHORT[a]) + "</span>";
        el.addEventListener("click", function (e) { e.stopPropagation(); goArea(a); });
        b = bubbles[a] = { el: el, n: el.querySelector("b"), mk: new maplibregl.Marker({ element: el }).setLngLat(T ? T.centers[a] : [mid(0), mid(1)]).addTo(map) };
      }
      b.n.textContent = n; b.el.setAttribute("aria-label", SHORT[a] + ", " + n + " places. Zoom in"); b.off = !n || (area && a !== area);
    });
    showAreas();
  }
  function showAreas() { var far = map && !tripOn && map.getZoom() < Z_PINS; Object.keys(bubbles).forEach(function (a) { bubbles[a].el.classList.toggle("off", !far || !!bubbles[a].off); }); }
  function goArea(a) {
    area = a; select(null); snap("peek"); drawList(); if (!map) return;
    if (T) { snap(phone() ? "mid" : "peek"); fly({ center: T.centers[a], zoom: 14.2, pitch: threeD ? 50 : 0, bearing: threeD ? 15 : 0, padding: pad() }); return; }
    var ps = shown(); if (!ps.length) ps = places.filter(function (p) { return p.area === a; });
    var q = function (i, f) { var v = ps.map(function (p) { return p.ll[i]; }).sort(function (x, y) { return x - y; }); return v[Math.round((v.length - 1) * f)]; };
    var cam = map.cameraForBounds([[q(0, 0.08), q(1, 0.08)], [q(0, 0.92), q(1, 0.92)]], { padding: fresh(phone() ? { top: 120, bottom: 250, left: 40, right: 40 } : { top: 150, bottom: 90, left: 480, right: 80 }), maxZoom: 15.5 });
    fly({ center: cam.center, zoom: Math.max(cam.zoom, Z_PINS + 0.7), pitch: threeD ? 50 : 0, bearing: threeD ? 15 : 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }

  /* ---------- how long it takes (our estimate, never shown as exact) ---------- */
  function km(a, b) { var r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function trip(p) {
    if (!start) return "";
    var d = km([start[1], start[2]], p.ll);
    if (d > 80) return "<p style='margin-top:12px'>You're not in Tokyo yet, so pick a station above to plan ahead. Once you land, this starts from where you're standing.</p>";
    if (p.mode) return "<p style='margin-top:12px'>Trains don't stop here. Go by car or taxi, and tap below for the live drive time.</p>";
    var r5 = function (n) { return Math.max(5, Math.round(n / 5) * 5); }, walk = r5(d * 1.3 / 4.6 * 60), train = r5(12 + d * 1.3 / 30 * 60);
    var w = walk > 90 ? "" : "<div><b>" + walk + " min</b><span>walking</span></div>", t = d > 1 ? "<div><b>" + train + " min</b><span>by train</span></div>" : "";
    return '<div class="tm">' + w + t + "</div><small>Rough estimates. Google Maps has the live train times.</small>";
  }

  /* ---------- GPS: the phone's or the laptop's own location, only after the person says yes ---------- */
  var waiting = [];
  function gotFix(g) {
    var first = !gps; gps = [g.coords.longitude, g.coords.latitude];
    try { localStorage.setItem("hrtTokyoGps", "1"); } catch (e) {}
    if (start && start[0] === "me") start = ["me", gps[0], gps[1]];
    put("me", meData());
    if (sel && start && start[0] === "me" && $("trip")) { $("trip").innerHTML = trip(sel); links(); }
    if (first && nearFirst) drawList();
    if (tripOn && trip1.me) { if (first && !sel) drawTrip(); drawPath(); }
    waiting.splice(0).forEach(function (w) { w[0](); });
  }
  function noFix(e) {
    var why = e && e.code === 1 ? "Location is turned off for this site. Allow it in your browser's settings, or pick a station." : "We couldn't find you just now. Try again in a moment, or pick a station.";
    if (e && e.code === 1) try { localStorage.removeItem("hrtTokyoGps"); } catch (x) {}
    if (!gps) watching = false;
    waiting.splice(0).forEach(function (w) { w[1](why); });
  }
  var watchId = null;
  function locate(ok, no) {
    if (gps) return ok();
    if (!navigator.geolocation) return no("This browser can't share your location. Pick a station instead.");
    waiting.push([ok, no]);
    if (watching) return;
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watching = true; watchId = navigator.geolocation.watchPosition(gotFix, noFix, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }
  var toastT; function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { $("toast").hidden = true; }, 6000); }

  /* Google Maps links. With no starting point, the Google Maps app starts from where the phone is. */
  function gmaps(p, mode) {
    var from = start ? (start[0] === "me" ? start[2] + "," + start[1] : start[0] + ", Tokyo") : gps ? gps[1] + "," + gps[0] : "";
    if (phone() && (!start || start[0] === "me")) from = "";
    return "https://www.google.com/maps/dir/?api=1&travelmode=" + mode + "&destination=" + encodeURIComponent(p.ll[1] + "," + p.ll[0]) + (from ? "&origin=" + encodeURIComponent(from) : "");
  }
  function links() { [].forEach.call(document.querySelectorAll("#card [data-mode]"), function (a) { a.href = gmaps(sel, a.dataset.mode); }); }
  function drawCard() {
    var p = sel, el = $("card"); if (!p) return;
    var opts = '<option value="">Choose a starting point</option><option value="me"' + (start && start[0] === "me" ? " selected" : "") + ">My location now (GPS)</option>" + STARTS.map(function (s, i) { return '<option value="' + i + '"' + (start === s ? " selected" : "") + ">" + s[0] + "</option>"; }).join("");
    var look = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + (p.near ? ", " + p.near : "") + ", Tokyo");
    var im = pic(p), c = KINDS[p.kind][3], st = im ? null : stand(p);
    var facts = [p.price, p.kids === "Yes" ? "Good for kids" : "", p.station ? "Near " + p.station + " Station" : ""].filter(Boolean).map(esc).join(" &middot; ");
    el.innerHTML = '<div class="pic" id="pic" style="background-color:' + c + '">' + (im ? '<img class="big"' + (/^\d+% \d+%$/.test(im.pos || "") ? ' style="object-position:' + im.pos + '"' : "") + ' alt="' + esc(p.name) + '" src="' + esc(im.u) + '">' : (st ? '<img class="big st" alt="" src="' + esc(st.photo.u) + '"><i class="tint" style="background:' + c + '"></i><span class="tag">Nearby: ' + esc(st.name) + "</span>" : "") + icon(p.kind)) + '<button type="button" class="back" id="bBack">&lsaquo; Back</button><div class="t"><h2>' + esc(p.name) + "</h2><p>" + esc(KINDS[p.kind][0]) + (p.near ? " &middot; " + esc(p.near) : "") + '</p></div></div><div class="body">' +
      '<div class="two"><button type="button" class="btn main" id="bGo">Take me there</button><a class="btn" target="_blank" rel="noopener" href="' + esc(look) + '">See current photos</a></div>' +
      '<button type="button" class="btn addbig" id="bAdd" aria-pressed="' + saved(p) + '">' + addText(p) + "</button>" +
      (p.pick || p.by ? '<h3 class="pk">' + (p.pick ? "&#9733; Scottie's pick" : "Shared by " + esc(p.by)) + "</h3>" : "") +
      (p.why ? "<h3>" + (p.by ? "Why " + esc(p.by) + " loves it" : "Why it's on Scottie's list") + "</h3><p>" + esc(p.why) + "</p>" : "") + (p.order ? "<h3>What to order or do</h3><p>" + esc(p.order) + "</p>" : "") + (facts ? "<p>" + facts + "</p>" : "") +
      (im && im.mine ? '<h3>Scottie was here</h3><div class="strip mine">' + [im.u].concat(im.more || []).filter(function (u) { return own.test(u); }).map(function (u) { return '<img alt="Scottie\'s photo of ' + esc(p.name) + '" src="' + u + '">'; }).join("") + "</div>" : "") +
      '<div class="go"><h3><label for="from">Get there from</label></h3><select id="from">' + opts + '</select><div id="trip" aria-live="polite">' + trip(p) + '</div><div class="modes">' + (p.mode ? "" : '<a class="btn" target="_blank" rel="noopener" data-mode="transit">Train</a><a class="btn" target="_blank" rel="noopener" data-mode="walking">Walk</a>') + '<a class="btn" target="_blank" rel="noopener" data-mode="driving">Taxi</a></div><small>Opens Google Maps with the route ready.</small></div>' + (im ? '<p class="src">Photo: ' + credit(im) + "</p>" : st ? '<p class="src">The photo shows ' + esc(st.name) + ", close by. Tap See current photos for this place. Photo: " + credit(st.photo) + "</p>" : "") + "</div>";
    $("bBack").onclick = function () { if (tripOn) openTrip(); else select(null); };
    $("bAdd").onclick = function () { toggle(p); this.setAttribute("aria-pressed", saved(p)); this.innerHTML = addText(p); };
    links();
    $("from").onchange = function () {
      var v = this.value;
      if (v === "me") useMe(); else { start = v === "" ? null : STARTS[+v]; $("trip").innerHTML = trip(p); links(); put("me", meData()); showWay(); }
    };
    $("bGo").onclick = function () {
      if (phone()) { start = null; window.open(gmaps(p, p.mode || "transit"), "_blank", "noopener"); drawCard(); return; }
      /* Laptops: open the tab right away (or the browser blocks it), then point it at the route once we know where you are. */
      var w = window.open("", "_blank"), go = function () { var u = gmaps(p, p.mode || "transit"); if (w) { w.opener = null; w.location.href = u; } else location.href = u; };
      if (gps) { start = ["me", gps[0], gps[1]]; go(); drawCard(); return; }
      locate(function () { start = ["me", gps[0], gps[1]]; go(); if (sel === p) drawCard(); }, function () { go(); });
    };
  }
  function useMe() {
    var p = sel; $("trip").innerHTML = "<p style='margin-top:12px'>Finding you...</p>";
    locate(function () { start = ["me", gps[0], gps[1]]; if (sel !== p) return; $("from").value = "me"; $("trip").innerHTML = trip(p); links(); put("me", meData()); showWay(); },
      function (why) { start = null; if (sel !== p) return; $("from").value = ""; $("trip").innerHTML = "<p style='margin-top:12px'>" + why + "</p>"; links(); put("me", meData()); });
  }
  /* Show the start and the place together, looking straight down so the way there is easy to read. */
  function showWay() {
    if (!map || !sel || !start) return; var a = [start[1], start[2]], b = sel.ll; if (km(a, b) > 80) return;
    var cam = map.cameraForBounds([[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])]], { padding: fresh(phone() ? { top: 130, bottom: Math.round(innerHeight * 0.6) + 30, left: 50, right: 50 } : { top: 130, bottom: 100, left: 500, right: 90 }), maxZoom: 16.5, bearing: 0 });
    if (cam) fly({ center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }
  function credit(im) { if (im.link) return '<a target="_blank" rel="noopener" href="' + esc(im.link) + '">' + esc(im.by) + "</a>, " + esc(im.l) + ", via Flickr"; return !im.f ? esc(im.by || "Scottie") : '<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(im.f.replace(/ /g, "_")) + '">' + esc(im.by) + "</a>, " + esc(im.l) + ", " + im.y + ", via Wikimedia Commons"; }
  function credits() {
    var seen = {}, all = Object.keys(COVER).map(function (a) { return COVER[a]; }).concat(places.map(pic).filter(Boolean)).filter(function (x) { var k = x.f || x.link; return k && !seen[k] && (seen[k] = 1); });
    keepList(); $("listView").hidden = true; $("card").hidden = false; snap("full"); $("card").scrollTop = 0;
    $("card").innerHTML = '<div class="body"><button type="button" class="btn" id="bBack" style="padding:0 20px">&lsaquo; Back</button><h3>Photo credits</h3><p>Photos are cropped to fit. Map data is from OpenStreetMap.</p><ul>' + all.map(function (x) { return "<li>" + esc(x.t || x.f.replace(/\.\w+$/, "")) + ". " + credit(x) + "</li>"; }).join("") + "</ul></div>";
    $("bBack").onclick = function () { select(null); };
  }
  /* ---------- My trip: tap places in order, see the path. One list, no days or times ----------
     In the dashboard it saves to the member's account, through the dashboard's own wallet-store.js (key "tokyo").
     On Scottie's private link there is no account, so it stays in that browser. The page always says which. */
  var K = window.HRT_TOKYO_TRIP, trip1 = K.clean(null), tripOn = false, picking = false, busy = 0, trouble1 = "", marks = [], byPid = {};
  places.forEach(function (p) { if (p.pid) byPid[p.pid] = p; });
  var bank = null, home1 = null; try { if (!T && !(opt && opt.link) && window.parent !== window && window.parent.$memberstackDom) home1 = window.parent; } catch (e) {}
  /* The dashboard's own saving code. If no wallet page has asked for it yet, ask for it now. */
  function getBank(next) {
    var ok = function () { return !!(home1.HRT_WALLET_STORE && home1.HRT_WALLET_STORE.updateKey); };
    if (ok()) { bank = home1.HRT_WALLET_STORE; return next(); }
    var sc = home1.document.createElement("script"); sc.src = "/assets/wallet-store.js?v=w5";
    sc.onload = sc.onerror = function () { if (ok()) { bank = home1.HRT_WALLET_STORE; next(); } else { trouble1 = "load"; redraw(); } };
    home1.document.head.appendChild(sc);
  }
  function local(v) { try { if (v) localStorage.setItem("hrtTokyoTrip", JSON.stringify(v)); else return JSON.parse(localStorage.getItem("hrtTokyoTrip") || "null"); } catch (e) { if (v) throw e; } return null; }
  function loadTrip() {
    if (T) return;
    var got = function (x) { if (busy) return; trip1 = K.clean(x); trouble1 = ""; redraw(); };
    if (!home1) return got(local());
    if (!bank) return getBank(loadTrip);
    bank.loadKey("tokyo").then(got, function () { trouble1 = "load"; redraw(); });
  }
  /* Every change is a small step, replayed on a fresh copy from the account, so a phone and a laptop don't undo each other. */
  function change(step) {
    if (home1 && !bank) { toast("Your trip is still loading. Try again in a moment."); if (trouble1) loadTrip(); return; }
    step(trip1); redraw();
    if (!bank) { try { local(trip1); trouble1 = ""; } catch (e) { trouble1 = "save"; redraw(); } return; }
    busy++;
    bank.updateKey("tokyo", function (x) { var t = K.clean(x); step(t); return t; }).then(function (t) { busy--; if (!busy) { trip1 = K.clean(t); trouble1 = ""; redraw(); } }, function () {
      busy--; trouble1 = "save"; toast("That didn't save. Check your connection and try again.");
      if (!busy) bank.loadKey("tokyo").then(function (x) { if (!busy) { trip1 = K.clean(x); redraw(); } }, redraw);
    });
  }
  function saved(p) { return !!p.pid && K.has(trip1, p.pid); }
  function addText(p) { return saved(p) ? "&#10003; On my trip" : "+ Add to my trip"; }
  function addBtn(p) { var on = !T && saved(p); return '<button type="button" class="add" data-add="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? "Take " + esc(p.name) + " off my trip" : "Add " + esc(p.name) + " to my trip") + '">' + (on ? "&#10003;" : "+") + "</button>"; }
  function toggle(p) {
    if (T) { if (!trouble) pitch(); return; }
    if (!p.pid) return;
    if (saved(p)) { change(function (t) { K.remove(t, p.pid); }); return; }
    if (trip1.stops.length >= K.MAX) return toast("Your trip is full at " + K.MAX + " places. Take one off to add another.");
    change(function (t) { K.add(t, p.pid); });
    if (trip1.stops.length === 1) toast("Saved. Tap My trip any time to see your list.");
  }
  function redraw() {
    var n = T ? 0 : stops().length;
    $("bTrip").innerHTML = "My trip" + (n ? " <b>" + n + "</b>" : "");
    [].forEach.call(document.querySelectorAll("#list .add"), function (b) { b.outerHTML = addBtn(places[+b.dataset.add]); });
    if (tripOn) { if (!sel) drawTrip(); drawPath(); }
  }
  function stops() { return trip1.stops.map(function (i) { return byPid[i]; }).filter(Boolean); }
  /* Where the path begins: where they're standing, their hotel, a station, or just the first stop. */
  function begin() { return !trip1.link ? null : trip1.me ? (inTokyo() ? { n: "Where you are now", ll: gps } : null) : trip1.from; }
  function dim() { return tripOn ? 0.3 : 1; }
  function tripData() {
    var b = begin(), a = tripOn && trip1.link ? stops().map(function (p) { return p.ll; }) : []; if (a.length && b) a.unshift(b.ll);
    return { type: "FeatureCollection", features: a.length > 1 ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: a } }] : [] };
  }
  function drawPath() {
    if (!map) return;
    put("trip", tripData());
    [["pin", "icon-opacity"], ["pin", "text-opacity"], ["clus", "icon-opacity"], ["clus", "text-opacity"]].forEach(function (x) { if (map.getLayer(x[0])) map.setPaintProperty(x[0], x[1], dim()); });
    marks.splice(0).forEach(function (m) { m.remove(); });
    if (tripOn) {
      var put1 = function (ll, text, cls, label, go) { var b = document.createElement("button"); b.type = "button"; b.className = "num " + cls; b.textContent = text; b.setAttribute("aria-label", label); b.onclick = function (e) { e.stopPropagation(); if (go) go(); }; marks.push(new maplibregl.Marker({ element: b }).setLngLat(ll).addTo(map)); };
      var b0 = begin(); if (b0) put1(b0.ll, "Start", "st0", "Start: " + b0.n, null);
      stops().forEach(function (p, i) {
        put1(p.ll, trip1.link ? i + 1 : pic(p) ? "" : "\u2605", trip1.link ? "" : "face", (trip1.link ? "Stop " + (i + 1) + ": " : "On my trip: ") + p.name, function () { select(p); });
        if (!trip1.link && pic(p)) { var im = document.createElement("img"); im.alt = ""; im.src = thumb(pic(p)); marks[marks.length - 1].getElement().appendChild(im); }
      });
    }
    showAreas();
  }
  function fitTrip() {
    if (!map) return; var b = begin(), a = stops().map(function (p) { return p.ll; }); if (b) a.push(b.ll); if (!a.length) return;
    var lo = [0, 1].map(function (i) { return Math.min.apply(null, a.map(function (x) { return x[i]; })); }), hi = [0, 1].map(function (i) { return Math.max.apply(null, a.map(function (x) { return x[i]; })); });
    var cam = map.cameraForBounds([lo, hi], { padding: fresh(phone() ? { top: 90, bottom: Math.round(innerHeight * 0.6) + 40, left: 45, right: 45 } : { top: 130, bottom: 100, left: 490, right: 90 }), maxZoom: 15.5, bearing: 0 });
    if (cam) fly({ center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }
  function openTrip() {
    keepList(); $("toast").hidden = true; tripOn = true; sel = null; if (trip1.link && trip1.me && !gps) locate(function () { if (tripOn && !sel) fitTrip(); }, function () {}); put("me", meData()); if (map && map.getLayer("pin")) map.setLayoutProperty("pin", "icon-size", pinSize());
    $("listView").hidden = true; $("card").hidden = false; snap("mid"); drawTrip(); $("card").scrollTop = 0; drawPath(); fitTrip();
  }
  function closeTrip() { tripOn = false; picking = false; drawPath(); }
  /* From where the person is standing. Only a connected route on a laptop (planning at home) starts from the stop before. */
  function wayTo(p, prev) { return "https://www.google.com/maps/dir/?api=1&travelmode=" + (p.mode || "transit") + (prev && !phone() ? "&origin=" + encodeURIComponent(prev[1] + "," + prev[0]) : "") + "&destination=" + encodeURIComponent(p.ll[1] + "," + p.ll[0]); }
  function face(p) { var im = pic(p) || (stand(p) || {}).photo; return '<span class="th" style="background:' + KINDS[p.kind][3] + '">' + (pic(p) ? '<img alt="" src="' + esc(thumb(im)) + '">' : icon(p.kind)) + "</span>"; }
  /* "Kainoa's Tokyo trip". No name on the account, or no account: "My Tokyo trip". */
  var who = "";
  function askName() {
    if (!home1) return;
    try { Promise.resolve(home1.$memberstackDom.getCurrentMember()).then(function (m) { var c = (m && m.data && m.data.customFields) || {}; who = String(c["first-name"] || c.firstName || "").trim().slice(0, 24); if (who && tripOn && !sel) drawTrip(); }).catch(function () {}); } catch (e) {}
  }
  function tripName() { return who ? esc(who) + "&rsquo;s Tokyo trip" : "My Tokyo trip"; }
  function drawTrip() {
    var el = $("card"), top = el.scrollTop, a = stops(), b = begin(), L = trip1.link && a.length > 1, f = trip1.from, isStation = f && STARTS.some(function (s) { return s[0] === f.n; });
    var where = trouble1 === "load" ? "We couldn't open your saved trip just now. Close the map and try again." : trouble1 ? "Your last change didn't save. Try it again." : home1 ? "Saved to your account, on your phone and your computer." : "Saved in this browser only.";
    var head = '<div class="tripTop"><button type="button" class="back in" id="bBack">&lsaquo; Back</button><h2>' + tripName() + '</h2><p class="' + (trouble1 ? "bad" : "") + '">' + where + "</p></div>";
    if (!a.length) { el.innerHTML = head + '<div class="body"><h3>Where do you want to go?</h3><p>Tap the <b>+</b> next to any place to save it here. Go to any of them, in any order, or skip some.</p><button type="button" class="btn main" id="bBrowse">Find places</button></div>'; $("bBack").onclick = $("bBrowse").onclick = function () { select(null); }; return; }
    el.innerHTML = head + '<div class="body">' +
      (L ? '<label class="from1">Start from<select id="tFrom"><option value="">My first stop</option><option value="me"' + (trip1.me ? " selected" : "") + ">Where I am now (GPS)</option>" + (!trip1.me && f && !isStation ? '<option value="keep" selected>' + esc(f.n) + "</option>" : "") + '<option value="map">Tap my hotel on the map</option>' + STARTS.map(function (s, i) { return '<option value="' + i + '"' + (!trip1.me && f && f.n === s[0] ? " selected" : "") + ">" + s[0] + "</option>"; }).join("") + "</select></label>" : "") +
      (L && trip1.me && !b ? '<p class="src">' + (gps ? "You're not in Tokyo yet. When you land, your path starts from where you're standing." : "Waiting for your location. If nothing happens, allow location for this site.") + "</p>" : "") +
      (L ? '<ol class="stops">' : '<ul class="stops">') + a.map(function (p, i) {
        return '<li class="stop"><button type="button" class="open" data-pid="' + p.pid + '">' + (L ? "<i>" + (i + 1) + "</i>" : "") + face(p) + "<span><strong>" + esc(p.name) + "</strong><small>" + esc(p.near || SHORT[p.area]) + "</small></span></button>" +
          '<div class="mv"><a class="btn" target="_blank" rel="noopener" href="' + esc(wayTo(p, !L ? null : i ? a[i - 1].ll : b && b.ll)) + '">Directions</a>' + (L ? '<button type="button" data-up="' + p.pid + '" aria-label="Move ' + esc(p.name) + ' up"' + (i ? "" : " disabled") + '>&uarr;</button><button type="button" data-down="' + p.pid + '" aria-label="Move ' + esc(p.name) + ' down"' + (i < a.length - 1 ? "" : " disabled") + '>&darr;</button>' : "") + '<button type="button" data-off="' + p.pid + '" aria-label="Take ' + esc(p.name) + ' off my trip">&times;</button></div></li>';
      }).join("") + (L ? "</ol>" : "</ul>") +
      (a.length > 1 ? '<button type="button" class="link1" id="tLink" role="switch" aria-checked="' + L + '"><span><b>Connect my stops</b><small>' + (L ? "Turn off to go back to a simple list." : "Optional. Shows a path from one to the next.") + "</small></span><i></i></button>" : "") +
      (L && a.length > 2 ? '<button type="button" class="btn wide" id="tShort">Put them in the shortest order</button>' : "") + '<button type="button" class="btn wide" id="bBrowse">+ Add another place</button><p class="src">' + (L ? "The line shows the order of your stops. Directions gives you the exact way in Google Maps." : "Directions opens Google Maps and takes you there from where you are.") + "</p></div>";
    el.scrollTop = top;
    $("bBack").onclick = $("bBrowse").onclick = function () { select(null); };
    if ($("tLink")) $("tLink").onclick = function () { var on = !L; change(function (t) { t.link = on; }); if (on && trip1.me && !gps) locate(function () { redraw(); }, function () {}); fitTrip(); };
    if ($("tFrom")) $("tFrom").onchange = function () {
      var v = this.value; if (v === "keep") return;
      if (v === "map") { picking = true; snap("peek"); toast("Zoom in and tap your hotel on the map."); return; }
      if (v === "me") { change(function (t) { t.me = true; }); locate(function () { redraw(); if (tripOn && !sel) fitTrip(); }, function (why) { change(function (t) { t.me = false; }); toast(why); }); return; }
      var s = STARTS[+v], n = v === "" ? null : { n: s[0], ll: [s[1], s[2]] }; change(function (t) { t.me = false; t.from = n; }); fitTrip();
    };
    if ($("tShort")) $("tShort").onclick = function () { var ids = K.shortest(stops(), b && b.ll).map(function (p) { return p.pid; }); change(function (t) { K.arrange(t, ids); }); fitTrip(); };
    el.querySelectorAll("[data-pid]").forEach(function (x) { x.onclick = function () { select(byPid[x.dataset.pid]); }; });
    [["up", -1], ["down", 1], ["off", 0]].forEach(function (x) { el.querySelectorAll("[data-" + x[0] + "]").forEach(function (q) { q.onclick = function () { var id = q.dataset[x[0]]; change(function (t) { if (x[1]) K.nudge(t, id, x[1]); else K.remove(t, id); }); }; }); });
  }
  function dropHotel(ll) { picking = false; $("toast").hidden = true; change(function (t) { t.me = false; t.from = { n: "My hotel", ll: [+ll[0].toFixed(6), +ll[1].toFixed(6)] }; }); openTrip(); }

  function pad() { return phone() ? { top: 60, bottom: Math.round(innerHeight * 0.6), left: 0, right: 0 } : { top: 60, bottom: 0, left: 420, right: 0 }; }
  function fly(o) { if (!map) return; if (calm) map.jumpTo(o); else map.flyTo(Object.assign({ speed: 1.1, curve: 1.5, maxDuration: 5000 }, o)); }
  var listTop = 0, listSnap = "peek";
  function keepList() { if (!$("listView").hidden) { listTop = $("list").scrollTop; listSnap = snapAt; } }
  function select(p) {
    var wasCard = !$("card").hidden; if (p) keepList(); else if (tripOn) closeTrip();
    sel = p; $("listView").hidden = !!p; $("card").hidden = !p;
    if (p) { if (gps && !start && inTokyo()) start = ["me", gps[0], gps[1]]; snap("mid"); }
    else if (wasCard) { $("list").scrollTop = listTop; snap(listSnap); }
    put("me", meData());
    if (p) { drawCard(); if (p.photo && p.photo.mine) bigPhotos(); $("card").scrollTop = 0; var tall = tower(p); fly({ center: p.ll, zoom: tall ? (/Skytree/.test(p.name) ? 15.2 : 15.9) : 16.6, pitch: threeD ? (tall ? 62 : 58) : 0, bearing: threeD ? 25 : 0, padding: pad() }); }
    if (map && map.getLayer("pin")) map.setLayoutProperty("pin", "icon-size", pinSize());
  }

  /* ---------- the phone sheet: drag it up and down like Google Maps ---------- */
  var snapAt = "peek", side = $("side");
  function rest(k) { var h = side.offsetHeight; return k === "full" ? 0 : k === "mid" ? Math.max(0, h - Math.round(innerHeight * 0.6)) : Math.max(0, h - 214); }
  function snap(k) {
    snapAt = k; ["peek", "mid", "full"].forEach(function (x) { $("tk").classList.toggle(x, x === k); });
    if (phone()) side.style.setProperty("--y", rest(k) + "px"); else side.style.removeProperty("--y");
  }
  (function () {
    var t0 = null, moved = false;
    var scroller = function (el) { return el.closest("#list, #card"); };
    side.addEventListener("touchstart", function (e) {
      moved = false; if (!phone() || e.touches.length > 1) { t0 = null; return; }
      var t = e.touches[0]; t0 = { x: t.clientX, y: t.clientY, base: rest(snapAt), sc: scroller(e.target), strip: !!e.target.closest(".strip"), mode: "", last: t.clientY, at: e.timeStamp, v: 0 };
    }, { passive: true });
    side.addEventListener("touchmove", function (e) {
      if (!t0 || t0.mode === "no") return;
      var t = e.touches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
      if (!t0.mode) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        if (Math.abs(dx) > Math.abs(dy)) { t0.mode = "no"; return; }
        /* Fully open: the list scrolls as usual. Pulling down from the very top moves the sheet. */
        if (snapAt === "full" && t0.sc && !(dy > 0 && t0.sc.scrollTop <= 0)) { t0.mode = "no"; return; }
        t0.mode = "drag"; side.classList.add("drag"); if (document.activeElement === $("q")) $("q").blur();
      }
      if (e.cancelable) e.preventDefault(); moved = true;
      var dt = e.timeStamp - t0.at; if (dt > 0) t0.v = 0.6 * (t.clientY - t0.last) / dt + 0.4 * t0.v; t0.last = t.clientY; t0.at = e.timeStamp;
      t0.now = Math.min(side.offsetHeight - 90, Math.max(0, t0.base + dy)); side.style.setProperty("--y", t0.now + "px");
    }, { passive: false });
    var end = function (e) {
      setTimeout(function () { moved = false; }, 350);
      if (!t0 || t0.mode !== "drag") { t0 = null; return; }
      side.classList.remove("drag"); var y = t0.now, v = e.timeStamp - t0.at > 90 ? 0 : t0.v, was = snapAt; t0 = null;
      var ks = ["full", "mid", "peek"], i = ks.indexOf(was);
      if (Math.abs(v) > 0.45) { var next = v > 0 ? ks.filter(function (k) { return rest(k) > y; })[0] || "peek" : ks.slice().reverse().filter(function (k) { return rest(k) < y; })[0] || "full"; }
      else next = ks.slice().sort(function (a, b) { return Math.abs(rest(a) - y) - Math.abs(rest(b) - y); })[0];
      /* Pulling a place card down when it is already small puts it away. */
      if (was === "peek" && !$("card").hidden && y > rest("peek") + 30) { listSnap = "peek"; select(null); return; }
      snap(next);
    };
    side.addEventListener("touchend", end); side.addEventListener("touchcancel", end);
    side.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    addEventListener("resize", function () { snap(snapAt); });
  })();

  /* ---------- buttons ---------- */
  $("list").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.add) { toggle(places[+b.dataset.add]); return; } if (b.id === "bCred") credits(); else if (b.id === "bPro") pitch(); else if (b.id === "bRetry") location.reload(); else select(places[+b.dataset.id]); };
  $("types").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.p) picks = !picks; else { type = b.dataset.t; kind = ""; } if (!$("card").hidden) select(null); drawTypes(); drawList(); };
  $("kinds").onclick = function (e) { var b = e.target.closest("button"); if (b) { kind = kind === b.dataset.k ? "" : b.dataset.k; if (!$("card").hidden) select(null); drawTypes(); drawList(); } };
  $("areas").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.a === area) home(); else goArea(b.dataset.a); };
  $("bClear").onclick = function () { type = "All"; kind = ""; picks = false; nearFirst = false; $("bNear").setAttribute("aria-pressed", false); $("q").value = ""; drawTypes(); home(); };
  (function () { var i = new Image(); i.alt = ""; i.className = "bg"; document.querySelector(".hero").prepend(i); i.src = COVER["Shibuya, Harajuku & Omotesando"].u; })();
  $("q").oninput = drawList;
  $("q").onfocus = function () { if (phone()) snap("full"); };
  $("grab").onclick = function () { snap(snapAt === "peek" ? "mid" : "peek"); };
  /* MapLibre adds the padding left by the last move to any new padding, so take that part out. */
  function fresh(p) { var o = map.getPadding(), x = {}; ["top", "bottom", "left", "right"].forEach(function (k) { x[k] = (typeof p === "number" ? p : p[k] || 0) - (o[k] || 0); }); return x; }
  function home() {
    area = ""; select(null); snap("peek"); drawList(); if (!map) return;
    var cam = map.cameraForBounds(HOME.bounds, { padding: fresh(phone() ? { top: 120, bottom: 270, left: 24, right: 24 } : HOME.padding), bearing: 0, maxZoom: 12 });
    fly({ center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }
  $("bAll").onclick = home;
  $("bNear").onclick = function () {
    if (T) { if (!trouble) pitch(); return; }
    toast("Finding you...");
    locate(function () {
      if (!inTokyo()) { toast("You're not in Tokyo yet. When you land, tap this to see what's closest to you."); return; }
      $("toast").hidden = true; area = ""; nearFirst = true; $("bNear").setAttribute("aria-pressed", true); select(null); snap(phone() ? "mid" : "peek"); drawList(); $("list").scrollTop = 0; put("me", meData());
      fly({ center: gps, zoom: 15.5, pitch: threeD ? 50 : 0, bearing: 0, padding: pad() });
    }, toast);
  };
  $("b3d").onclick = function () { threeD = !threeD; this.setAttribute("aria-pressed", threeD); if (map) { map.setStyle(style(), { diff: true }); map.easeTo({ pitch: threeD && map.getZoom() > Z_PINS ? 55 : 0, bearing: threeD && map.getZoom() > Z_PINS ? 20 : 0, duration: calm ? 0 : 800 }); } };
  $("bNight").onclick = function () { night = !night; this.setAttribute("aria-pressed", night); document.documentElement.classList.toggle("night", night); if (map) map.setStyle(style(), { diff: true }); };
  $("bNight").setAttribute("aria-pressed", night); document.documentElement.classList.toggle("night", night);
  if (window.top !== window) { $("bDash").hidden = false; $("bDash").onclick = function () { try { parent.location.hash = "#go=tools"; } catch (e) {} }; }
  if (document.fullscreenEnabled) {
    $("bFull").hidden = false;
    $("bFull").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
    document.addEventListener("fullscreenchange", function () { $("bFull").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; });
  }
  addEventListener("keydown", function (e) { if (e.key === "Escape" && picking) { picking = false; $("toast").hidden = true; openTrip(); } else if (e.key === "Escape" && !$("card").hidden) select(null); });
  $("bTrip").onclick = function () { if (T) { if (!trouble) pitch(); } else openTrip(); };
  loadTrip(); askName();
  /* Scottie's own full-size photos come after the list, or as soon as one of his places is opened. If they fail, the small ones stay. */
  var bigAsked = false;
  function bigPhotos() {
    if (bigAsked || !opt || !opt.big) return; bigAsked = true;
    opt.big().then(function (b) {
      places.forEach(function (p) { var x = p.photo && p.photo.mine && b[p.pid]; if (x && own.test(x.u)) { p.photo.u = x.u; p.photo.more = x.more || []; } });
      if (sel && sel.photo && sel.photo.mine) { var top = $("card").scrollTop; drawCard(); $("card").scrollTop = top; }
    }).catch(function () { bigAsked = false; });
  }
  if (T && !trouble) { $("bUp").hidden = false; $("bUp").textContent = "Preview. See all " + T.total + " places \u203a"; $("bUp").onclick = pitch; $("q").placeholder = "Search comes with Pro"; $("q").readOnly = true; $("q").onfocus = null; $("q").onclick = pitch; }
  drawTypes(); drawList(); snap("peek");
  /* If they already said yes to location on an earlier visit, start it quietly. */
  try { if (localStorage.getItem("hrtTokyoGps") && navigator.permissions) navigator.permissions.query({ name: "geolocation" }).then(function (x) { if (x.state === "granted") locate(function () {}, function () {}); }, function () {}); } catch (e) {}

  /* ---------- start the map ---------- */
  function fail(t) { $("msg").hidden = false; $("msg").textContent = t; }
  if (!window.maplibregl) return fail("The map could not load. The list still works.");
  try {
    map = new maplibregl.Map({ container: "map", style: style(), bounds: HOME.bounds, fitBoundsOptions: { padding: phone() ? { top: 120, bottom: 270, left: 24, right: 24 } : HOME.padding, maxZoom: 12 }, pitch: 0, bearing: 0, minZoom: 9, maxZoom: 19, maxPitch: 72,
      maxBounds: [[138.9, 35.2], [140.6, 36.2]], attributionControl: false, localIdeographFontFamily: "'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif" });
  } catch (e) { map = null; return fail("This browser can't show the 3D map. The list still works."); }
  window.__tokyo = map;
  map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-right");
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.on("styleimagemissing", function (e) { if (map.hasImage(e.id)) return; if (e.id.indexOf("tx-") === 0) drawTexture(e.id); else drawIcon(e.id); });
  drawAreas(); map.on("zoom", showAreas);
  map.once("load", function () { $("msg").hidden = true; watchSpeed(); if (!(navigator.connection || {}).saveData) setTimeout(bigPhotos, 1500); });
  setTimeout(function () { if (!$("msg").hidden) fail("The map is slow to load. The list still works."); }, 12000);
  map.on("click", function (e) {
    if (picking) return dropHotel([e.lngLat.lng, e.lngLat.lat]);
    var b = phone() ? 8 : 2, f = map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ["pin", "clus"] })[0];
    if (!f) { if (phone()) snap("peek"); return; }
    if (f.layer.id === "pin") return select(places[f.properties.id]);
    map.getSource("places").getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { fly({ center: f.geometry.coordinates, zoom: z + 0.6 }); });
  });
  ["pin", "clus"].forEach(function (l) { map.on("mouseenter", l, function () { map.getCanvas().style.cursor = "pointer"; }); map.on("mouseleave", l, function () { map.getCanvas().style.cursor = ""; }); });
  }

  /* ---------- which list to show ---------- */
  var h = new URLSearchParams(location.hash.slice(1)), key = h.get("k"), store = null, test = /(\.pages\.dev|^localhost|^127\.0\.0\.1)$/.test(location.hostname);
  var teaser = function (why) { run(window.HRT_TOKYO_PLACES, { teaser: window.HRT_TOKYO_TEASER, trouble: why === "trouble" }); };
  if (test) { try { if (key) localStorage.setItem("hrtTokyoKey", key); store = key || localStorage.getItem("hrtTokyoKey"); } catch (e) { store = key; } }
  if (key) history.replaceState(null, "", location.pathname);
  if (key && h.get("go") === "dashboard" && window.top === window) { location.replace("/#page=tokyo"); return; }
  if (h.has("teaser")) return teaser();
  if (store && window.crypto && crypto.subtle && window.DecompressionStream) {
    var bytes = function (t) { return Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); };
    var open1 = function (file) { return fetch("/data/" + file).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
      return crypto.subtle.importKey("raw", bytes(store), "AES-GCM", false, ["decrypt"]).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12)); });
    }).then(function (d) { return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).json(); }); };
    open1("tokyo-places.enc").then(function (l) { run(l, { link: true, big: function () { return open1("tokyo-photos.enc"); } }); }, member);
    return;
  }
  member();
  /* The member's login token, from the dashboard around this page or from this browser. */
  function member() {
    var t = "";
    try { var ms = window.parent.$memberstackDom; t = (ms && ms.getMemberCookie && ms.getMemberCookie()) || ""; } catch (e) {}
    if (!t) try { t = localStorage.getItem("_ms-mid") || ""; } catch (e) {}
    if (!t) { var m = document.cookie.match(/(?:^|; )_ms-mid=([^;]+)/); if (m) t = decodeURIComponent(m[1]); }
    if (!t) return teaser();
    fetch("/api/tokyo-map", { headers: { authorization: "Bearer " + t } }).then(function (r) {
      if (r.status === 401 || r.status === 403) return null;
      if (!r.ok) throw 0; return r.json();
    }).then(function (j) { return j && j.places && j.places.length ? { list: j.places } : { no: "" }; }, function () { return { no: "trouble" }; }).then(function (x) { if (x.list) run(x.list, { big: function () { return fetch("/api/tokyo-map?photos=1", { headers: { authorization: "Bearer " + t } }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return j.photos; }); } }); else teaser(x.no); });
  }
})();
