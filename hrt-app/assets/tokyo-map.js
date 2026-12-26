/* Scottie's Tokyo Map.
   Map: MapLibre (free) + OpenFreeMap tiles (free, no key, OpenStreetMap data), in our own colors.
   Places come from window.HRT_TOKYO_PLACES (placeholders for now, see data/tokyo-places-sample.js).
   Everything people click lives in a side panel on computers and a slide-up sheet on phones. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var TYPES = {
    "Food": ["#c2512b", "M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-2 1-3 4-3 7h3m0-7v18"],
    "Coffee and sweets": ["#8a5a3c", "M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"],
    "Sights": ["#8f2a20", "M3 6c6 2 12 2 18 0M5 10h14M7 7v14M17 7v14"],
    "Shopping": ["#7a3b69", "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"],
    "Nature": ["#2f7a48", "M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4"],
    "Family fun": ["#a86a00", "M12 3l2.7 5.8 6.3.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z"],
    "Hotels": ["#4a5563", "M3 6v14M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-8v6M6.500 12.500h.01"]
  };
  var STARTS = [["Tokyo Station", 139.7671, 35.6812], ["Shinjuku Station", 139.7003, 35.6896], ["Shibuya Station", 139.7016, 35.6580],
    ["Ueno Station", 139.7770, 35.7138], ["Asakusa Station", 139.7976, 35.7108], ["Ginza Station", 139.7640, 35.6717], ["Shinagawa Station", 139.7388, 35.6285], ["Ikebukuro Station", 139.7109, 35.7295]];
  var HOME = { center: [139.752, 35.683], zoom: 11.6, pitch: 48, bearing: -12 };
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var phone = function () { return matchMedia("(max-width:760px)").matches; };
  var places = (window.HRT_TOKYO_PLACES || []).filter(function (p) { return p.name && p.ll; });
  places.forEach(function (p, i) { p.id = i; if (!TYPES[p.type]) p.type = "Sights"; });
  var type = "All", sel = null, start = null, night = document.documentElement.getAttribute("data-theme") === "dark", threeD = true, map = null;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var icon = function (t) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + TYPES[t][1] + '"/></svg>'; };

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
        places: { type: "geojson", data: placeData(), cluster: true, clusterRadius: 38, clusterMaxZoom: 13 },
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
        L("stn", "symbol", "poi", { minzoom: 12.5, filter: ["all", ["==", ["get", "class"], "railway"], ["in", ["get", "subclass"], ["literal", ["station", "subway", "halt"]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 11, 17, 15], "text-max-width": 9, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.stn) }),
        L("area", "symbol", "place", { minzoom: 11, maxzoom: 16, filter: ["all", cls("suburb", "quarter", "neighbourhood", "town"), ["!", ["in", "丁目", ["coalesce", ["get", "name"], ""]]]], layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 15, 16], "text-max-width": 8, "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: label(C.text) }),
        L("city", "symbol", "place", { maxzoom: 12.5, filter: cls("city"), layout: { "text-field": both, "text-font": ["Noto Sans Bold"], "text-size": 17 }, paint: label(C.text, 2) }),
        { id: "me", type: "circle", source: "me", paint: { "circle-radius": 9, "circle-color": "#1b2430", "circle-stroke-color": "#fff", "circle-stroke-width": 3 } },
        { id: "clus", type: "symbol", source: "places", filter: ["has", "point_count"], layout: { "icon-image": "clus", "icon-allow-overlap": true, "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 16, "text-allow-overlap": true }, paint: { "text-color": "#fff" } },
        { id: "pin", type: "symbol", source: "places", filter: ["!", ["has", "point_count"]], layout: { "icon-image": ["concat", "pin-", ["get", "type"]], "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-size": pinSize(), "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-anchor": "top", "text-offset": [0, 0.2], "text-optional": true, "text-max-width": 9, "symbol-sort-key": ["get", "id"] }, paint: label(C.text, 2) }
      ]
    };
  }
  function drawIcon(id) {
    var s = 2, c = document.createElement("canvas"), x = c.getContext("2d");
    if (id === "clus") { c.width = c.height = 46 * s; x.scale(s, s); x.fillStyle = "#1b2430"; x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath(); x.arc(23, 23, 20, 0, 7); x.fill(); x.stroke(); }
    else {
      var t = TYPES[id.slice(4)]; if (!t) return;
      c.width = 44 * s; c.height = 54 * s; x.scale(s, s); x.fillStyle = t[0]; x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.lineJoin = "round";
      x.beginPath(); x.arc(22, 21, 18, Math.PI * 0.8, Math.PI * 0.2); x.lineTo(22, 51); x.closePath(); x.fill(); x.stroke();
      x.translate(11, 10); x.scale(0.92, 0.92); x.lineWidth = 2.1; x.lineCap = "round"; x.stroke(new Path2D(t[1]));
    }
    map.addImage(id, x.getImageData(0, 0, c.width, c.height), { pixelRatio: s });
  }

  /* ---------- places ---------- */
  function shown() {
    var q = $("q").value.trim().toLowerCase();
    return places.filter(function (p) { return (type === "All" || p.type === type) && (!q || [p.name, p.area, p.type, p.station, p.why, p.order].join(" ").toLowerCase().indexOf(q) > -1); });
  }
  function placeData() { return { type: "FeatureCollection", features: shown().map(function (p) { return { type: "Feature", properties: { id: p.id, name: p.name, type: p.type }, geometry: { type: "Point", coordinates: p.ll } }; }) }; }
  function meData() { return { type: "FeatureCollection", features: start ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [start[1], start[2]] } }] : [] }; }
  function put(id, d) { var s = map && map.getSource(id); if (s) s.setData(d); }
  function drawList() {
    var a = shown();
    $("list").innerHTML = a.length ? a.map(function (p) { return '<li><button type="button" data-id="' + p.id + '"><span class="ic" style="background:' + TYPES[p.type][0] + '">' + icon(p.type) + "</span><span><b>" + esc(p.name) + "</b><small>" + esc(p.type) + (p.area ? ", " + esc(p.area) : "") + "</small></span></button></li>"; }).join("")
      : '<li class="none">Nothing matches yet. Try another word or tap All.</li>';
    put("places", placeData());
  }
  function drawTypes() {
    var have = Object.keys(TYPES).filter(function (t) { return places.some(function (p) { return p.type === t; }); });
    $("types").innerHTML = ["All"].concat(have).map(function (t) { return '<button type="button" data-t="' + t + '" aria-pressed="' + (t === type) + '">' + t + "</button>"; }).join("");
  }

  /* ---------- how long it takes (our estimate, never shown as exact) ---------- */
  function km(a, b) { var r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function trip(p) {
    if (!start) return "";
    var d = km([start[1], start[2]], p.ll);
    if (d > 80) return "<p style='margin-top:12px'>You're not in Tokyo yet. Pick a station above to plan ahead.</p>";
    var r5 = function (n) { return Math.max(5, Math.round(n / 5) * 5); }, walk = r5(d * 1.3 / 4.6 * 60), train = r5(12 + d * 1.3 / 30 * 60);
    var w = walk > 90 ? "" : "<div><b>" + walk + " min</b><span>walking</span></div>", t = d > 1 ? "<div><b>" + train + " min</b><span>by train</span></div>" : "";
    return '<div class="t">' + w + t + "</div><small>Rough estimates. Tap Directions for live train times.</small>";
  }
  function drawCard() {
    var p = sel, el = $("card"); if (!p) return;
    var opts = '<option value="">Choose a starting point</option><option value="me"' + (start && start[0] === "me" ? " selected" : "") + ">Use my location</option>" + STARTS.map(function (s, i) { return '<option value="' + i + '"' + (start === s ? " selected" : "") + ">" + s[0] + "</option>"; }).join("");
    var url = "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" + encodeURIComponent(p.name + (p.area ? ", " + p.area : "") + ", Tokyo") + (start && start[0] !== "me" ? "&origin=" + encodeURIComponent(start[0] + ", Tokyo") : "");
    var photo = /^https:\/\/[^"'()\s]+$/.test(p.photo || "") ? p.photo : "";
    el.innerHTML = '<button type="button" class="back" id="bBack">&lsaquo; Back to the list</button>' +
      '<div class="pic" style="background-color:' + TYPES[p.type][0] + (photo ? ";background-image:url(" + photo + ")" : "") + '">' + (photo ? "" : icon(p.type) + "Scottie's photo goes here") + "</div>" +
      "<h2>" + esc(p.name) + '</h2><p class="sub">' + [p.type, p.area, p.price, p.kids === "Yes" ? "Good for kids" : "", p.station ? "Near " + p.station + " Station" : ""].filter(Boolean).map(esc).join(" &middot; ") + "</p>" +
      "<h3>Why Scottie loves it</h3><p>" + (p.why ? esc(p.why) : "Scottie's note goes here.") + "</p>" +
      (p.order ? "<h3>What to order or do</h3><p>" + esc(p.order) + "</p>" : "") +
      '<div class="go"><h3><label for="from">How long to get there?</label></h3><select id="from">' + opts + '</select><div id="trip" aria-live="polite">' + trip(p) + '</div><a class="btn" target="_blank" rel="noopener" href="' + esc(url) + '">Directions in Google Maps</a></div>';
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
  function pad() { return phone() ? { top: 60, bottom: Math.round(innerHeight * 0.52), left: 0, right: 0 } : { top: 60, bottom: 0, left: 0, right: 0 }; }
  function fly(o) { if (!map) return; if (calm) map.jumpTo(o); else map.flyTo(Object.assign({ speed: 1.1, curve: 1.5, maxDuration: 5000 }, o)); }
  function select(p) {
    sel = p; $("listView").hidden = !!p; $("card").hidden = !p; $("tk").classList.toggle("mid", !!p); $("tk").classList.remove("up");
    if (p) { drawCard(); $("card").scrollTop = 0; var tall = tower(p); fly({ center: p.ll, zoom: tall ? (/Skytree/.test(p.name) ? 15.2 : 15.9) : 16.6, pitch: threeD ? (tall ? 62 : 58) : 0, bearing: threeD ? 25 : 0, padding: pad() }); }
    if (map && map.getLayer("pin")) map.setLayoutProperty("pin", "icon-size", pinSize());
  }

  /* ---------- buttons ---------- */
  $("list").onclick = function (e) { var b = e.target.closest("button"); if (b) select(places[+b.dataset.id]); };
  $("types").onclick = function (e) { var b = e.target.closest("button"); if (b) { type = b.dataset.t; drawTypes(); drawList(); } };
  $("q").oninput = drawList;
  $("q").onfocus = function () { if (phone()) $("tk").classList.add("up"); };
  $("grab").onclick = function () { if (sel) select(null); else $("tk").classList.toggle("up"); };
  $("bAll").onclick = function () { select(null); fly(Object.assign({}, HOME, { zoom: phone() ? 10.4 : HOME.zoom, pitch: threeD ? HOME.pitch : 0, bearing: threeD ? HOME.bearing : 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } })); };
  $("b3d").onclick = function () { threeD = !threeD; this.setAttribute("aria-pressed", threeD); if (map) { map.setStyle(style(), { diff: true }); map.easeTo({ pitch: threeD ? 55 : 0, bearing: threeD ? 20 : 0, duration: calm ? 0 : 800 }); } };
  $("bNight").onclick = function () { night = !night; this.setAttribute("aria-pressed", night); if (map) map.setStyle(style(), { diff: true }); };
  $("bNight").setAttribute("aria-pressed", night);
  if (window.top !== window) document.documentElement.classList.add("inside");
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
    map = new maplibregl.Map({ container: "map", style: style(), center: HOME.center, zoom: phone() ? 10.4 : HOME.zoom, pitch: HOME.pitch, bearing: HOME.bearing, minZoom: 9, maxZoom: 19, maxPitch: 72,
      maxBounds: [[138.9, 35.2], [140.6, 36.2]], attributionControl: false, localIdeographFontFamily: "'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif" });
  } catch (e) { map = null; return fail("This browser can't show the 3D map. The list still works."); }
  window.__tokyo = map;
  map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-right");
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.on("styleimagemissing", function (e) { if (!map.hasImage(e.id)) drawIcon(e.id); });
  map.once("load", function () { $("msg").hidden = true; });
  setTimeout(function () { if (!$("msg").hidden) fail("The map is slow to load. The list still works."); }, 12000);
  map.on("click", function (e) {
    var f = map.queryRenderedFeatures(e.point, { layers: ["pin", "clus"] })[0];
    if (!f) return;
    if (f.layer.id === "pin") return select(places[f.properties.id]);
    map.getSource("places").getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { fly({ center: f.geometry.coordinates, zoom: z + 0.6 }); });
  });
  ["pin", "clus"].forEach(function (l) { map.on("mouseenter", l, function () { map.getCanvas().style.cursor = "pointer"; }); map.on("mouseleave", l, function () { map.getCanvas().style.cursor = ""; }); });
})();
