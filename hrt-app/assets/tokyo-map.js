/* Scottie's Tokyo Map.
   Map: MapLibre (free) + OpenFreeMap tiles (free, no key, OpenStreetMap data), in our own colors.
   Places: window.HRT_TOKYO_PLACES are public placeholders. Scottie's own list is data/tokyo-places.enc,
   locked with AES-256. The key is never in this repo; it arrives in the private link (#k=...) and is
   kept in that browser. This is for previews. Before launch the list should come from the server, by login.
   Photos: Wikimedia Commons, free licenses, credited on each card and under "Photo credits".
   Everything people click lives in a side panel on computers and a slide-up sheet on phones. */
(function () {
  "use strict";
  function run(list) {
  var $ = function (id) { return document.getElementById(id); };
  /* Nine groups (the color) and the icon kinds inside each one. */
  var GROUPS = {
    "Food": ["#c2512b", ["noodles", "sushi", "meat", "izakaya", "japanese", "bites", "western"]],
    "Coffee and tea": ["#6f4a33", ["coffee", "tea"]],
    "Sweets and bakeries": ["#b03a68", ["sweets", "bakery"]],
    "Bars": ["#5b3a7a", ["bars", "music"]],
    "Shops": ["#9a6200", ["shops"]],
    "Things to do": ["#1f7a74", ["classes", "baths", "beauty", "fun"]],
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
  var areas = Object.keys(SHORT).filter(function (a) { return places.some(function (p) { return p.area === a; }); });
  var small = function (u) { return u.replace("/960px-", "/330px-"); };
  var pic = function (p) { return p.photo && /^https:\/\/[^"'()\s]+$/.test(p.photo.u.replace(/[()']/g, "")) ? p.photo : null; };
  var css = function (u) { return "url('" + u.replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29") + "')"; };
  var hasPicks = places.some(function (p) { return p.pick; });
  var type = "All", kind = "", area = "", picks = false, sel = null, start = null, night = document.documentElement.getAttribute("data-theme") === "dark", threeD = true, map = null;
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
  function style() {
    var C = night ? { land: "#17212e", water: "#0c1722", park: "#1d3a30", wood: "#1b3a2d", school: "#1f2938", road: "#3a4658", main: "#58667c", hwy: "#a8683f", rail: "#5e6b7d", path: "#33485a", b1: "#263447", b2: "#33445b", b3: "#4a5d78", text: "#e8edf3", halo: "#121b27", street: "#b9c4d1", stn: "#f2a57d", sky: "#0c1420", hor: "#253449" }
      : { land: "#f7f2ea", water: "#8fc7dc", park: "#bfe0a8", wood: "#a9d394", school: "#efe5d3", road: "#ffffff", main: "#ffe3a8", hwy: "#f5b56b", rail: "#a59c92", path: "#e3d8c5", b1: "#f6ead9", b2: "#eebf98", b3: "#a9bcc6", text: "#1b2430", halo: "#ffffff", street: "#55493c", stn: "#a4481c", sky: "#a9d6ea", hor: "#f6ebdd" };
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
        me: { type: "geojson", data: meData() }
      },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": C.land } },
        L("green", "fill", "landcover", { filter: cls("grass", "wood", "farmland"), paint: { "fill-color": ["match", ["get", "class"], "wood", C.wood, C.park], "fill-opacity": 0.8 } }),
        L("use", "fill", "landuse", { filter: cls("school", "university", "hospital", "stadium", "cemetery"), paint: { "fill-color": C.school } }),
        L("park", "fill", "park", { paint: { "fill-color": C.park, "fill-opacity": 0.75 } }),
        L("water", "fill", "water", { filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "fill-color": C.water } }),
        L("river", "line", "waterway", { filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "line-color": C.water, "line-width": wide(0.5, 2, 8) } }),
        L("path", "line", "transportation", { minzoom: 14, filter: cls("path", "track"), layout: line, paint: { "line-color": C.path, "line-width": wide(0.4, 1, 5) } }),
        L("minor", "line", "transportation", { minzoom: 12, filter: cls("minor", "service"), layout: line, paint: { "line-color": C.road, "line-width": wide(0.3, 1.8, 14) } }),
        L("mid", "line", "transportation", { filter: cls("tertiary", "secondary"), layout: line, paint: { "line-color": C.road, "line-width": wide(0.8, 3.2, 20) } }),
        L("main", "line", "transportation", { filter: cls("primary", "trunk"), layout: line, paint: { "line-color": C.main, "line-width": wide(1.1, 4.2, 24) } }),
        L("hwy", "line", "transportation", { filter: cls("motorway"), layout: line, paint: { "line-color": C.hwy, "line-width": wide(1.3, 4, 20) } }),
        L("rail", "line", "transportation", { minzoom: 11, filter: ["all", cls("rail"), ["!=", ["get", "brunnel"], "tunnel"]], paint: { "line-color": C.rail, "line-width": wide(0.6, 1.5, 4) } }),
        L("bld", "fill-extrusion", "building", { minzoom: 13, filter: ["!=", ["get", "hide_3d"], true], paint: {
          "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 4, C.b1, 32, C.b2, 85, C.b3],
          "fill-extrusion-height": threeD ? ["interpolate", ["linear"], ["zoom"], 13, 0, 14.2, ["coalesce", ["get", "render_height"], 6]] : 0,
          "fill-extrusion-base": threeD ? ["interpolate", ["linear"], ["zoom"], 13, 0, 14.2, ["coalesce", ["get", "render_min_height"], 0]] : 0, "fill-extrusion-opacity": 0.92 } }),
        { id: "lm", type: "fill-extrusion", source: "lm", layout: { visibility: threeD ? "visible" : "none" }, paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-base": ["get", "b"], "fill-extrusion-height": ["get", "h"] } },
        L("street", "symbol", "transportation_name", { minzoom: 13.5, layout: { "symbol-placement": "line", "text-field": en, "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 11, 18, 15], "symbol-spacing": 320 }, paint: label(C.street) }),
        L("stn", "symbol", "poi", { minzoom: 13.2, filter: ["all", ["==", ["get", "class"], "railway"], ["in", ["get", "subclass"], ["literal", ["station", "subway", "halt"]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 11, 17, 15], "text-max-width": 9, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.stn) }),
        L("area", "symbol", "place", { minzoom: 11, maxzoom: 16, filter: ["all", cls("suburb", "quarter", "neighbourhood", "town"), ["!", ["in", "丁目", ["coalesce", ["get", "name"], ""]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 15, 16], "text-max-width": 8, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.text) }),
        L("city", "symbol", "place", { maxzoom: 12.5, filter: cls("city"), layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": 17 }, paint: label(C.text, 2) }),
        { id: "me", type: "circle", source: "me", paint: { "circle-radius": 9, "circle-color": "#1b2430", "circle-stroke-color": "#fff", "circle-stroke-width": 3 } },
        { id: "clus", type: "symbol", source: "places", minzoom: Z_PINS, filter: ["has", "point_count"], layout: { "icon-image": "clus", "icon-allow-overlap": true, "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 16, "text-allow-overlap": true }, paint: { "text-color": "#fff" } },
        { id: "pin", type: "symbol", source: "places", minzoom: Z_PINS, filter: ["!", ["has", "point_count"]], layout: { "icon-image": ["concat", "pin-", ["get", "kind"]], "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-size": pinSize(), "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-anchor": "top", "text-offset": [0, 0.2], "text-optional": true, "text-max-width": 9, "symbol-sort-key": ["case", ["get", "pick"], 0, 1] }, paint: label(C.text, 2) }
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
  function shown() { return places.filter(function (p) { return match(p); }); }
  function placeData() { return { type: "FeatureCollection", features: shown().map(function (p) { return { type: "Feature", properties: { id: p.id, name: p.name, kind: p.kind, pick: !!p.pick }, geometry: { type: "Point", coordinates: p.ll } }; }) }; }
  function meData() { return { type: "FeatureCollection", features: start ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [start[1], start[2]] } }] : [] }; }
  function put(id, d) { var s = map && map.getSource(id); if (s) s.setData(d); }
  function drawList() {
    var a = shown();
    $("count").textContent = (area ? SHORT[area] + ": " : "") + a.length + (a.length === 1 ? " place" : " places");
    $("bClear").hidden = !(area || type !== "All" || picks || $("q").value);
    $("list").innerHTML = (a.length ? a.map(function (p) {
      var im = pic(p), c = KINDS[p.kind][3];
      return '<li><button type="button" data-id="' + p.id + '"><span class="th" style="background:linear-gradient(145deg,' + c + "," + c + 'bb)">' + (im ? '<img loading="lazy" alt="" src="' + esc(small(im.u)) + '">' : icon(p.kind)) + "</span><span><strong>" + esc(p.name) + (p.pick ? ' <i class="star" title="Scottie\'s pick">&#9733;</i>' : "") + "</strong><small>" + esc(KINDS[p.kind][0]) + "</small>" + (p.near ? "<small>" + esc(p.near) + "</small>" : "") + "</span></button></li>";
    }).join("") : '<li class="none">Nothing matches yet. Try another word, or tap Show all of Tokyo.</li>') + '<li><button type="button" class="cred" id="bCred" style="display:block;width:auto">Photo credits</button></li>';
    put("places", placeData()); drawAreas(); drawStrip();
  }
  function drawStrip() {
    $("areas").innerHTML = areas.map(function (a) { var n = places.filter(function (p) { return p.area === a && match(p, true); }).length; return '<button type="button" data-a="' + esc(a) + '" aria-pressed="' + (a === area) + '" style="background-image:' + css(small(COVER[a].u)).replace(/"/g, "") + '"><span>' + esc(SHORT[a]) + "<small>" + n + " places</small></span></button>"; }).join("");
    var on = $("areas").querySelector("[aria-pressed=true]"); $("areas").scrollLeft = on ? on.offsetLeft - 16 : 0;
  }
  function chip(attr, val, on, label, svg, color) { return '<button type="button" data-' + attr + '="' + esc(val) + '" aria-pressed="' + on + '">' + (svg ? '<span class="dot" style="background:' + color + '">' + icon(svg) + "</span>" : "") + esc(label) + "</button>"; }
  function drawTypes() {
    var has = function (f) { return places.some(f); };
    $("types").innerHTML = (hasPicks ? '<button type="button" data-p="1" aria-pressed="' + picks + '">&#9733; Scottie\'s picks</button>' : "") + chip("t", "All", type === "All", "All") +
      Object.keys(GROUPS).filter(function (g) { return has(function (p) { return p.group === g; }); }).map(function (g) { return chip("t", g, g === type, g, GROUPS[g][1][0], GROUPS[g][0]); }).join("");
    var ks = type === "All" ? [] : GROUPS[type][1].filter(function (k) { return has(function (p) { return p.kind === k; }); });
    $("kinds").hidden = ks.length < 2;
    $("kinds").innerHTML = ks.length < 2 ? "" : ks.map(function (k) { return chip("k", k, k === kind, KINDS[k][0], k, KINDS[k][3]); }).join("");
  }

  /* ---------- area bubbles on the flat opening view ---------- */
  var bubbles = {};
  function drawAreas() {
    if (!map) return;
    areas.forEach(function (a) {
      var all = places.filter(function (p) { return p.area === a; }), n = all.filter(function (p) { return match(p, true); }).length, b = bubbles[a];
      if (!b) {
        var mid = function (i) { var v = all.map(function (p) { return p.ll[i]; }).sort(function (x, y) { return x - y; }); return v[Math.floor(v.length / 2)]; };
        var el = document.createElement("button"); el.type = "button"; el.className = "bub"; el.innerHTML = "<i><b></b></i><span>" + esc(SHORT[a]) + "</span>"; el.firstChild.style.backgroundImage = css(small(COVER[a].u));
        el.addEventListener("click", function (e) { e.stopPropagation(); goArea(a); });
        b = bubbles[a] = { el: el, n: el.querySelector("b"), mk: new maplibregl.Marker({ element: el }).setLngLat([mid(0), mid(1)]).addTo(map) };
      }
      b.n.textContent = n; b.el.setAttribute("aria-label", SHORT[a] + ", " + n + " places. Zoom in"); b.off = !n || (area && a !== area);
    });
    showAreas();
  }
  function showAreas() { var far = map && map.getZoom() < Z_PINS; Object.keys(bubbles).forEach(function (a) { bubbles[a].el.classList.toggle("off", !far || !!bubbles[a].off); }); }
  function goArea(a) {
    area = a; select(null); $("tk").classList.remove("up"); drawList(); if (!map) return;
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
    if (d > 80) return "<p style='margin-top:12px'>You're not in Tokyo yet. Pick a station above to plan ahead.</p>";
    var r5 = function (n) { return Math.max(5, Math.round(n / 5) * 5); }, walk = r5(d * 1.3 / 4.6 * 60), train = r5(12 + d * 1.3 / 30 * 60);
    var w = walk > 90 ? "" : "<div><b>" + walk + " min</b><span>walking</span></div>", t = d > 1 ? "<div><b>" + train + " min</b><span>by train</span></div>" : "";
    return '<div class="tm">' + w + t + "</div><small>Rough estimates. Tap Directions for live train times.</small>";
  }
  function drawCard() {
    var p = sel, el = $("card"); if (!p) return;
    var opts = '<option value="">Choose a starting point</option><option value="me"' + (start && start[0] === "me" ? " selected" : "") + ">Use my location</option>" + STARTS.map(function (s, i) { return '<option value="' + i + '"' + (start === s ? " selected" : "") + ">" + s[0] + "</option>"; }).join("");
    var at = p.ll[1] + "," + p.ll[0];
    var dir = "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" + encodeURIComponent(at) + (start && start[0] !== "me" ? "&origin=" + encodeURIComponent(start[0] + ", Tokyo") : "");
    var look = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + (p.near ? ", " + p.near : "") + ", Tokyo");
    var im = pic(p), c = KINDS[p.kind][3];
    var facts = [p.price, p.kids === "Yes" ? "Good for kids" : "", p.station ? "Near " + p.station + " Station" : ""].filter(Boolean).map(esc).join(" &middot; ");
    el.innerHTML = '<div class="pic" id="pic" style="background-color:' + c + '">' + (im ? "" : icon(p.kind)) + '<button type="button" class="back" id="bBack">&lsaquo; Back</button><div class="t"><h2>' + esc(p.name) + "</h2><p>" + esc(KINDS[p.kind][0]) + (p.near ? " &middot; " + esc(p.near) : "") + '</p></div></div><div class="body">' +
      '<div class="two"><a class="btn" target="_blank" rel="noopener" href="' + esc(dir) + '">Directions</a><a class="btn" target="_blank" rel="noopener" href="' + esc(look) + '">See current photos</a></div>' +
      (p.pick || p.by ? '<h3 class="pk">' + (p.pick ? "&#9733; Scottie's pick" : "Shared by " + esc(p.by)) + "</h3>" : "") +
      (p.why ? "<h3>" + (p.by ? "Why " + esc(p.by) + " loves it" : "Why Scottie loves it") + "</h3><p>" + esc(p.why) + "</p>" : "") + (p.order ? "<h3>What to order or do</h3><p>" + esc(p.order) + "</p>" : "") + (facts ? "<p>" + facts + "</p>" : "") +
      '<div class="go"><h3><label for="from">How long to get there?</label></h3><select id="from">' + opts + '</select><div id="trip" aria-live="polite">' + trip(p) + "</div></div>" + (im ? '<p class="src">Photo: ' + credit(im) + "</p>" : "") + "</div>";
    if (im) $("pic").style.backgroundImage = css(im.u);
    $("bBack").onclick = function () { select(null); };
    $("from").onchange = function () {
      var v = this.value;
      if (v === "me") {
        $("trip").innerHTML = "<p style='margin-top:12px'>Finding you...</p>";
        var no = function () { start = null; $("from").value = ""; $("trip").innerHTML = "<p style='margin-top:12px'>We couldn't get your location. Pick a station instead.</p>"; put("me", meData()); };
        if (!navigator.geolocation) return no();
        navigator.geolocation.getCurrentPosition(function (g) { start = ["me", g.coords.longitude, g.coords.latitude]; drawCard(); put("me", meData()); }, no, { timeout: 10000 });
      } else { start = v === "" ? null : STARTS[+v]; drawCard(); put("me", meData()); }
    };
  }
  function credit(im) { return !im.f ? esc(im.by || "Scottie") : '<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(im.f.replace(/ /g, "_")) + '">' + esc(im.by) + "</a>, " + esc(im.l) + ", " + im.y + ", via Wikimedia Commons"; }
  function credits() {
    var seen = {}, all = Object.keys(COVER).map(function (a) { return COVER[a]; }).concat(places.map(pic).filter(Boolean)).filter(function (x) { return x.f && !seen[x.f] && (seen[x.f] = 1); });
    $("listView").hidden = true; $("card").hidden = false; $("tk").classList.add("mid"); $("card").scrollTop = 0;
    $("card").innerHTML = '<div class="body"><button type="button" class="btn" id="bBack" style="padding:0 20px">&lsaquo; Back</button><h3>Photo credits</h3><p>Photos are cropped to fit. Map data is from OpenStreetMap.</p><ul>' + all.map(function (x) { return "<li>" + esc(x.f.replace(/\.\w+$/, "")) + ". " + credit(x) + "</li>"; }).join("") + "</ul></div>";
    $("bBack").onclick = function () { select(null); };
  }
  function pad() { return phone() ? { top: 60, bottom: Math.round(innerHeight * 0.6), left: 0, right: 0 } : { top: 60, bottom: 0, left: 420, right: 0 }; }
  function fly(o) { if (!map) return; if (calm) map.jumpTo(o); else map.flyTo(Object.assign({ speed: 1.1, curve: 1.5, maxDuration: 5000 }, o)); }
  function select(p) {
    sel = p; $("listView").hidden = !!p; $("card").hidden = !p; $("tk").classList.toggle("mid", !!p); $("tk").classList.remove("up");
    if (p) { drawCard(); $("card").scrollTop = 0; var tall = tower(p); fly({ center: p.ll, zoom: tall ? (/Skytree/.test(p.name) ? 15.2 : 15.9) : 16.6, pitch: threeD ? (tall ? 62 : 58) : 0, bearing: threeD ? 25 : 0, padding: pad() }); }
    if (map && map.getLayer("pin")) map.setLayoutProperty("pin", "icon-size", pinSize());
  }

  /* ---------- buttons ---------- */
  $("list").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.id === "bCred") credits(); else select(places[+b.dataset.id]); };
  $("types").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.p) picks = !picks; else { type = b.dataset.t; kind = ""; } drawTypes(); drawList(); };
  $("kinds").onclick = function (e) { var b = e.target.closest("button"); if (b) { kind = kind === b.dataset.k ? "" : b.dataset.k; drawTypes(); drawList(); } };
  $("areas").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.a === area) home(); else goArea(b.dataset.a); };
  $("bClear").onclick = function () { type = "All"; kind = ""; picks = false; $("q").value = ""; drawTypes(); home(); };
  document.querySelector(".hero").style.backgroundImage = "linear-gradient(180deg,rgba(20,30,42,.35),rgba(20,30,42,.86))," + css(COVER["Shibuya, Harajuku & Omotesando"].u);
  $("q").oninput = drawList;
  $("q").onfocus = function () { if (phone()) $("tk").classList.add("up"); };
  $("grab").onclick = function () { if (sel) select(null); else $("tk").classList.toggle("up"); };
  /* MapLibre adds the padding left by the last move to any new padding, so take that part out. */
  function fresh(p) { var o = map.getPadding(), x = {}; ["top", "bottom", "left", "right"].forEach(function (k) { x[k] = (typeof p === "number" ? p : p[k] || 0) - (o[k] || 0); }); return x; }
  function home() {
    area = ""; select(null); $("tk").classList.remove("up"); drawList(); if (!map) return;
    var cam = map.cameraForBounds(HOME.bounds, { padding: fresh(phone() ? { top: 120, bottom: 270, left: 24, right: 24 } : HOME.padding), bearing: 0, maxZoom: 12 });
    fly({ center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }
  $("bAll").onclick = home;
  $("b3d").onclick = function () { threeD = !threeD; this.setAttribute("aria-pressed", threeD); if (map) { map.setStyle(style(), { diff: true }); map.easeTo({ pitch: threeD && map.getZoom() > Z_PINS ? 55 : 0, bearing: threeD && map.getZoom() > Z_PINS ? 20 : 0, duration: calm ? 0 : 800 }); } };
  $("bNight").onclick = function () { night = !night; this.setAttribute("aria-pressed", night); document.documentElement.classList.toggle("night", night); if (map) map.setStyle(style(), { diff: true }); };
  $("bNight").setAttribute("aria-pressed", night); document.documentElement.classList.toggle("night", night);
  if (window.top !== window) { $("bDash").hidden = false; $("bDash").onclick = function () { try { parent.location.hash = "#go=tools"; } catch (e) {} }; }
  if (document.fullscreenEnabled) {
    $("bFull").hidden = false;
    $("bFull").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
    document.addEventListener("fullscreenchange", function () { $("bFull").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; });
  }
  addEventListener("keydown", function (e) { if (e.key === "Escape" && sel) select(null); });
  drawTypes(); drawList();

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
  map.on("styleimagemissing", function (e) { if (!map.hasImage(e.id)) drawIcon(e.id); });
  drawAreas(); map.on("zoom", showAreas);
  map.once("load", function () { $("msg").hidden = true; });
  setTimeout(function () { if (!$("msg").hidden) fail("The map is slow to load. The list still works."); }, 12000);
  map.on("click", function (e) {
    var f = map.queryRenderedFeatures(e.point, { layers: ["pin", "clus"] })[0];
    if (!f) return;
    if (f.layer.id === "pin") return select(places[f.properties.id]);
    map.getSource("places").getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { fly({ center: f.geometry.coordinates, zoom: z + 0.6 }); });
  });
  ["pin", "clus"].forEach(function (l) { map.on("mouseenter", l, function () { map.getCanvas().style.cursor = "pointer"; }); map.on("mouseleave", l, function () { map.getCanvas().style.cursor = ""; }); });
  }

  /* ---------- which list to show ---------- */
  var h = new URLSearchParams(location.hash.slice(1)), key = h.get("k"), store = null;
  try { if (key) localStorage.setItem("hrtTokyoKey", key); store = key || localStorage.getItem("hrtTokyoKey"); } catch (e) { store = key; }
  if (key) history.replaceState(null, "", location.pathname);
  if (key && h.get("go") === "dashboard" && window.top === window) { location.replace("/#page=tokyo"); return; }
  var sample = window.HRT_TOKYO_PLACES;
  if (window.HRT_TOKYO_READY || !store || !window.crypto || !crypto.subtle || !window.DecompressionStream) return run(sample);
  var bytes = function (t) { return Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); };
  fetch("/data/tokyo-places.enc").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
    return crypto.subtle.importKey("raw", bytes(store), "AES-GCM", false, ["decrypt"]).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12)); });
  }).then(function (d) { return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).json(); }).then(run, function () { run(sample); });
})();
