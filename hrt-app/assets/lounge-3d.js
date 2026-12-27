/* HRT HNL Lounge Map in 3D (window.HRT_LOUNGE_3D), Dec 25, 2026. Pro members only.
   lounge-map.js loads this file and assets/vendor/three-0.159.0.min.js the first time a Pro member taps "See it in 3D",
   so nobody else downloads them. No AI and no outside service runs here: everything is drawn in the browser.

   create({ map, osm, lounges, place, still }) returns the 3D view that lounge-map.js drives.
   Real: building, garage, jet bridge and gate positions (OpenStreetMap, same data as the flat map).
   Approximate: lounge spots. Exaggerated: building heights. Scenery only: planes, vehicles, trees, runway, ocean,
   mountains and the furniture in a lounge. 1 unit is about 1 metre; x and z are the flat map's x and y minus OX, OZ. */
(function () {
  "use strict";
  var OX = 765, OZ = 500, FLH = 10, ROOF = 30;
  /* floor of each lounge, where HRT's own notes confirm it */
  var FLOOR = { plumeria: 3, ana: 3, sakura: 3, admirals: 3, united: 3, qantas: 1, iass: 1, koolina: 1, deltanew: 2 };
  var CAT = { pp: "#d97040", air: "#2f6f9f", resort: "#1f7a55", soon: "#a86f0c" };
  var LIGHT = {
    day: { a: "#5f9fce", b: "#dfeaf1", h: "#f4f9ff", hg: "#b9b7a6", hi: 1.35, s: "#fff3e0", si: 2.3, p: [-820, 1150, 760], e: 0 },
    sunset: { a: "#54528c", b: "#ffbd8a", h: "#d9c4dd", hg: "#94796c", hi: 1.25, s: "#ff9d58", si: 2.5, p: [1300, 430, -330], e: .7 },
    night: { a: "#060b18", b: "#1c2c48", h: "#6f8dc4", hg: "#1d2636", hi: .7, s: "#9fbaf0", si: .5, p: [-600, 1200, -500], e: 1.25 }
  };

  function create(o) {
    var T = window.THREE, map = o.map, OSM = o.osm, L = o.lounges, STILL = !!o.still;
    var cv = document.createElement("canvas"), ov = document.createElement("canvas"), cx = ov.getContext("2d");
    cv.className = "gl3"; ov.className = "ov3"; ov.setAttribute("aria-hidden", "true");
    var R = new T.WebGLRenderer({ canvas: cv, antialias: true });
    map.insertBefore(ov, map.firstChild.nextSibling); map.insertBefore(cv, ov);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    var aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(12, 1, 10, 9000); sc.fog = new T.Fog(0xffffff, 2000, 9000);
    var world = new T.Group(), extras = new T.Group(); sc.add(world, extras);
    function P(v, u) { return [(8740 - u) * 1.0241 - OX, (v - 32840) * 1.1 - OZ]; }
    function ring(f) { var r = []; for (var i = 0; i < f.length; i += 2) r.push(P(f[i], f[i + 1])); return r; }
    function G() { return Array.prototype.map.call(arguments, function (q) { return P(q[0], q[1]); }); }
    var seed = 7; function rnd() { return (seed = (seed * 16807) % 2147483647) / 2147483647; }
    function lam(c, x) { return new T.MeshLambertMaterial(Object.assign({ color: c }, x)); }
    function std(c, x) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, envMapIntensity: .6 }, x)); }

    /* ---------- textures, all drawn here ---------- */
    function tex(w, h, draw, data) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
      var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (!data) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; t.userData = { draw: draw, w: w, h: h }; return t; }
    function speck(g, w, h, n, a, dark, light, big) { for (var i = 0; i < n; i++) { g.fillStyle = (rnd() < .5 ? dark : light) + (a * rnd()).toFixed(3) + ")"; var r = big ? 10 + rnd() * big : 1 + rnd() * 2, x = rnd() * w, y = rnd() * h;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { if (x + dx * w < -r || x + dx * w > w + r || y + dy * h < -r || y + dy * h > h + r) continue; g.beginPath(); g.arc(x + dx * w, y + dy * h, r, 0, 7); g.fill(); } } }
    var DK = "rgba(40,48,56,", LT = "rgba(255,255,255,";
    function ground(base, unit, extra, big) { var t = tex(512, 512, function (g, w, h) { g.fillStyle = base; g.fillRect(0, 0, w, h); speck(g, w, h, 60, big ? .022 : .05, DK, LT, big || 70); speck(g, w, h, 5200, .09, DK, LT); if (extra) extra(g, w, h); }); t.repeat.set(1 / unit, 1 / unit); return t; }
    var concrete = ground("#cfd6db", 90, function (g, w, h) { g.strokeStyle = "rgba(70,84,98,.34)"; g.lineWidth = 1.6; for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6 + .5, 0); g.lineTo(i * w / 6 + .5, h); g.moveTo(0, i * h / 6 + .5); g.lineTo(w, i * h / 6 + .5); g.stroke(); }
      for (var k = 0; k < 9; k++) { g.fillStyle = "rgba(50,60,70," + (.03 + rnd() * .05) + ")"; g.fillRect(((rnd() * 6) | 0) * w / 6, ((rnd() * 6) | 0) * h / 6, w / 6, h / 6); } });
    var asphalt = ground("#9aa5af", 70), grass = ground("#c9d8b8", 260, function (g, w, h) { for (var i = 0; i < 5000; i++) { g.strokeStyle = (rnd() < .5 ? "rgba(110,142,88," : "rgba(232,238,206,") + (.05 + rnd() * .16) + ")"; var x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 3 - 1.5, y - 3 - rnd() * 3); g.stroke(); } }, 90);
    var lawn = ground("#a5c68f", 60), roofT = ground("#f1f1ec", 80, function (g, w, h) { g.strokeStyle = "rgba(96,108,118,.22)"; g.lineWidth = 1.4; for (var i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); }
      for (var k = 0; k < 26; k++) { var x = rnd() * w, y = rnd() * h, s = g.createRadialGradient(x, y, 1, x, y, 26); s.addColorStop(0, "rgba(120,112,96,.16)"); s.addColorStop(1, "rgba(120,112,96,0)"); g.fillStyle = s; g.fillRect(x - 26, y - 26, 52, 52); } });
    /* terminal walls: concrete frame, glass, mullions and a kick panel on each of three floors */
    var BAY = 40, panes = []; for (var pi = 0; pi < 30; pi++) panes.push(rnd());
    function wall(kind) { return function (g, w, h) {
      var fh = h / 3; g.fillStyle = kind === "c" ? "#eeefec" : kind === "m" ? "rgb(0,214,0)" : "#000"; g.fillRect(0, 0, w, h);
      if (kind === "c") speck(g, w, h, 1500, .08, DK, LT);
      for (var f = 0; f < 3; f++) for (var i = 0; i < 10; i++) {
        var x = i * w / 10, y = f * fh, lit = panes[f * 10 + i], pw = w / 10, col = i % 5 === 0;
        var gx = x + (col ? 9 : 2), gw = pw - (col ? 11 : 4), gy = y + fh * .2, gh = fh * .56;
        if (kind === "c") { var q = g.createLinearGradient(0, gy, 0, gy + gh); q.addColorStop(0, "#5f8099"); q.addColorStop(.55, "#86a6bb"); q.addColorStop(1, "#54717f"); g.fillStyle = q; g.fillRect(gx, gy, gw, gh);
          g.fillStyle = "rgba(20,34,48," + (lit * .28).toFixed(2) + ")"; g.fillRect(gx, gy, gw, gh); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(gx, gy + gh * .3, gw, 1.5);
          g.fillStyle = "rgba(60,72,84,.28)"; g.fillRect(x, y + fh * .15, pw, fh * .05); g.fillStyle = "rgba(60,72,84,.12)"; g.fillRect(x, y + fh * .8, pw, 2); if (col) { g.fillStyle = "rgba(60,72,84,.16)"; g.fillRect(x + 7, y, 2, fh); } }
        else if (kind === "m") { g.fillStyle = "rgb(0,34,150)"; g.fillRect(gx, gy, gw, gh); }
        else { g.fillStyle = lit > .3 ? ["#ffd596", "#ffc476", "#ffe2b4"][(i + f) % 3] : "#3a2c18"; g.fillRect(gx, gy, gw, gh); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(gx, gy + gh * .7, gw, gh * .3); }
      } if (kind === "c") { var s = g.createLinearGradient(0, h, 0, h * .8); s.addColorStop(0, "rgba(40,50,60,.35)"); s.addColorStop(1, "rgba(40,50,60,0)"); g.fillStyle = s; g.fillRect(0, h * .8, w, h * .2); } }; }
    function wallTex(k) { var t = tex(1024, 768, wall(k), k === "m"); t.repeat.set(1 / BAY, -1 / ROOF); t.offset.set(0, 1 / ROOF); return t; }
    var mr = wallTex("m"), side = std(0xffffff, { map: wallTex("c"), roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1, envMapIntensity: .9, emissive: 0xffffff, emissiveMap: wallTex("e"), emissiveIntensity: 0 });
    var roof = std(0xffffff, { map: roofT, roughness: .95, envMapIntensity: .3 }), slabM = std(0xf7f7f3, { roughness: .85, envMapIntensity: .35 }), unitM = std(0xd9dee2, { envMapIntensity: .4 }), fanM = std(0x6f7b86);
    var gside = std(0xffffff, { envMapIntensity: .3, map: (function () { var t = tex(256, 128, function (g, w, h) { g.fillStyle = "#e3e2dc"; g.fillRect(0, 0, w, h); speck(g, w, h, 700, .1, DK, LT); var q = g.createLinearGradient(0, 40, 0, 100); q.addColorStop(0, "#39434c"); q.addColorStop(1, "#69747d"); g.fillStyle = q; g.fillRect(0, 40, w, 56); g.fillStyle = "#d6d6d0"; for (var i = 0; i < 4; i++) g.fillRect(i * 64, 40, 9, 56); }); t.repeat.set(1 / 48, -1 / 8); t.offset.set(0, 1 / 8); return t; })() });
    var groof = std(0xffffff, { envMapIntensity: .3, map: ground("#d5d7d6", 60, function (g, w, h) { g.fillStyle = "rgba(255,255,255,.75)"; for (var i = 0; i < 12; i++) { g.fillRect(i * w / 12, h * .06, 2, h * .3); g.fillRect(i * w / 12, h * .56, 2, h * .3); } }) });

    /* ---------- ground ---------- */
    function shape(r) { var s = new T.Shape(); r.forEach(function (p, i) { if (i) s.lineTo(p[0], -p[1]); else s.moveTo(p[0], -p[1]); }); return s; }
    function flat(r, y, m) { var g = new T.ShapeGeometry(shape(r)); g.rotateX(-Math.PI / 2); var q = new T.Mesh(g, m); q.position.y = y; q.receiveShadow = true; sc.add(q); return q; }
    function rect(x, z, w, d) { return [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; }
    function ribbon(p, w, y, m) { var v = [], ix = [], uv = [], run = 0; p.forEach(function (q, i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
        if (i) run += Math.hypot(q[0] - a[0], q[1] - a[1]); v.push(q[0] + nx, y, q[1] + nz, q[0] - nx, y, q[1] - nz); uv.push(run, 0, run, w); if (i) { var k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); m.side = T.DoubleSide; var q2 = new T.Mesh(g, m); q2.receiveShadow = true; sc.add(q2); }
    var white = lam(0xffffff), yellow = lam(0xe6b840), road_ = lam(0xffffff, { map: asphalt });
    flat(rect(0, 4600, 26000, 11900), -3, lam(0xffffff, { map: grass }));
    var ripple = tex(256, 256, function (g, w, h) { var im = g.createImageData(w, h), k = 2 * Math.PI / w; function H(x, y) { return Math.sin((3 * x + y) * k) + .7 * Math.sin((2 * x - 5 * y) * k + 1) + .5 * Math.sin((7 * x + 4 * y) * k + 2) + .35 * Math.sin((-9 * x + 11 * y) * k); }
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = (y * w + x) * 4; im.data[i] = 128 + (H(x + 1, y) - H(x - 1, y)) * 120; im.data[i + 1] = 128 + (H(x, y + 1) - H(x, y - 1)) * 120; im.data[i + 2] = 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, true);
    ripple.repeat.set(1 / 430, 1 / 610);
    var sea = std(0x3f8fae, { roughness: .3, metalness: .1, normalMap: ripple, normalScale: new T.Vector2(.13, .13), envMapIntensity: 1 });
    flat(rect(0, -7350, 26000, 12000), -4, sea); flat(rect(0, -1440, 26000, 190), -3.4, std(0x8fcfcb, { roughness: .35, transparent: true, opacity: .75 })); flat(rect(0, -1330, 26000, 60), -2.6, lam(0xeadfc3));
    flat(rect(0, -840, 3800, 62), -1.6, road_); var i, x;
    for (x = -1750; x < 1800; x += 70) flat(rect(x, -840, 36, 1.6), -1, white);
    [-1, 1].forEach(function (s) { flat(rect(0, -840 + s * 27, 3700, 1.4), -1, white); for (var n = 0; n < 6; n++) [-1, 1].forEach(function (e) { flat(rect(e * 1820, -840 + s * (4 + n * 3.6), 40, 1.8), -1, white); }); });
    flat(rect(-40, -505, 2300, 52), -1.4, road_); ribbon([[-1190, -505], [1110, -505]], 1.4, -.3, yellow);
    OSM.apron.forEach(function (a) { flat(ring(a), -.8, lam(0xffffff, { map: concrete })); });
    flat(G([33070, 7976], [33152, 7936], [33138, 8082], [33066, 8016]), -.2, lam(0xffffff, { map: lawn }));
    var road = G([33222, 8330], [33306, 7770], [33302, 7720], [33320, 7700], [33500, 7700], [33560, 7695]), hwy = [[-3200, 575], [-1200, 545], [0, 560], [900, 590], [3200, 660]];
    ribbon(road, 27, .1, lam(0xffffff, { map: asphalt })); ribbon(road, 28.5, .05, lam(0xe8ebec)); ribbon(road, .7, .35, white);
    ribbon(hwy, 48, -.6, lam(0xffffff, { map: asphalt })); ribbon(hwy, 5, -.2, lam(0xffffff, { map: lawn }));
    [-12, 12].forEach(function (s) { ribbon(hwy.map(function (p) { return [p[0], p[1] + s]; }), .7, -.2, white); });

    /* ---------- buildings ---------- */
    var bld = OSM.terminal.map(function (t) { return ring(t[1]); }), gar = OSM.garage.map(function (t) { return ring(t[1]); });
    function inside(p, r) { var c = false; for (var a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > p[1]) !== (r[b][1] > p[1]) && p[0] < (r[b][0] - r[a][0]) * (p[1] - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) c = !c; return c; }
    var lineM = new T.LineBasicMaterial({ color: 0x8396a8, transparent: true, opacity: .55 });
    function ext(r, y, d, bevel, m, par) { var g = new T.ExtrudeGeometry(shape(r), bevel ? { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: Math.min(.3, d), bevelSegments: 1 } : { depth: d, bevelEnabled: false }); g.rotateX(-Math.PI / 2); var q = new T.Mesh(g, m); q.position.y = y; q.castShadow = q.receiveShadow = true; (par || world).add(q); return q; }
    function shade(r) { [[3, .13], [8, .08], [15, .05]].forEach(function (q, n) { var m = new T.MeshBasicMaterial({ color: 0x1b2430, transparent: true, opacity: q[1], depthWrite: false }), s = ext(r, .5 + n * .12, .02, q[0], m, sc); s.castShadow = s.receiveShadow = false; }); }
    var units = [], fans = [], ducts = [];
    bld.forEach(function (r) {
      var w = ext(r, 0, ROOF, 0, [roof, side]); world.add(new T.LineSegments(new T.EdgesGeometry(w.geometry, 30), lineM)); shade(r);
      [1, 2].forEach(function (f) { ext(r, f * FLH - .5, 1, 1.3, [slabM, slabM]); }); ext(r, ROOF, 1.1, 2.6, [roof, slabM]);
      var X = r.map(function (p) { return p[0]; }), Z = r.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, X), x1 = Math.max.apply(0, X), z0 = Math.min.apply(0, Z), z1 = Math.max.apply(0, Z);
      for (var n = 0; n < 420; n++) { var p = [x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)];
        if (![[-9, -9], [9, -9], [9, 9], [-9, 9]].every(function (d) { return inside([p[0] + d[0], p[1] + d[1]], r); }) || units.some(function (q) { return Math.hypot(q[0] - p[0], q[2] - p[1]) < 24; })) continue;
        var a = 7 + rnd() * 5, b = 5 + rnd() * 4, h = 2.6 + rnd() * 2; units.push([p[0], ROOF + 1.4 + h / 2, p[1], 0, [a, h, b]]); fans.push([p[0] - a / 4, ROOF + 1.5 + h, p[1]], [p[0] + a / 4, ROOF + 1.5 + h, p[1]]); if (rnd() < .5) ducts.push([p[0] + a / 2 + 4, ROOF + 2.2, p[1], 0, [9, 1.4, 1.6]]); }
    });
    gar.forEach(function (r) { ext(r, 0, 24, 0, [groof, gside]); ext(r, 24, 1.6, .8, [groof, slabM]); shade(r); });
    var M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), C = new T.Color();
    function inst(g, m, a, par, noShadow) { if (!a.length) return null; var q = new T.InstancedMesh(g, m, a.length); a.forEach(function (k, n) { M.compose(V.set(k[0], k[1], k[2]), Q.setFromAxisAngle(UP, k[3] || 0), k[4] ? S.set(k[4][0], k[4][1], k[4][2]) : S.set(1, 1, 1)); q.setMatrixAt(n, M); if (k[5]) q.setColorAt(n, C.set(k[5])); }); q.castShadow = !noShadow; q.receiveShadow = !noShadow; q.frustumCulled = false; (par || world).add(q); return q; }
    var BOX = new T.BoxGeometry(1, 1, 1);
    inst(BOX, unitM, units.concat(ducts)); inst(new T.CylinderGeometry(1.5, 1.5, .5, 14), fanM, fans);

    /* ---------- planes: 100 units long, nose toward -z ---------- */
    function merge(gs) { var p = [], n = [], u = []; gs.forEach(function (g) { g = g.index ? g.toNonIndexed() : g; Array.prototype.push.apply(p, Array.from(g.attributes.position.array)); Array.prototype.push.apply(n, Array.from(g.attributes.normal.array)); Array.prototype.push.apply(u, g.attributes.uv ? Array.from(g.attributes.uv.array) : new Array(g.attributes.position.count * 2).fill(0)); });
      var q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); q.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); return q; }
    function plate(pts, h, y) { var g = new T.ExtrudeGeometry(shape(pts), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
    var prof = [[0, -50], [1.7, -49.3], [3.1, -47.6], [4.5, -44.6], [5.5, -40.5], [6, -35], [6, 20], [5.5, 28], [4.3, 37], [2.6, 45], [1.2, 49], [0, 50]];
    var fus = new T.LatheGeometry(prof.map(function (q) { return new T.Vector2(q[0], q[1]); }), 22), fuv = fus.attributes.uv; for (i = 0; i < fuv.count; i++) fuv.setY(i, prof[i % prof.length][1] / 100 + .5);
    fus.rotateX(Math.PI / 2); for (i = 0; i < fus.attributes.position.count; i++) { var pz = fus.attributes.position.getZ(i); if (pz > 20) fus.attributes.position.setY(i, fus.attributes.position.getY(i) + (pz - 20) * .13); } fus.translate(0, 13, 0);
    var skin = tex(256, 1024, function (g, w, h) { g.fillStyle = "#fbfbfa"; g.fillRect(0, 0, w, h); g.fillStyle = "#cfd6dc"; g.fillRect(0, 0, w * .13, h); g.fillRect(w * .87, 0, w * .13, h);
      function yy(z) { return h - (z / 100 + .5) * h; } [.29, .71].forEach(function (u) { for (var z = -36; z < 26; z += 1.25) { if (Math.abs(z + 14) < 1 || Math.abs(z - 8) < 1) continue; g.fillStyle = "#2d3c4b"; g.fillRect(u * w - 3, yy(z) - 3, 6, 6); } g.strokeStyle = "rgba(60,72,84,.55)"; g.lineWidth = 1.4; [-38, 27].forEach(function (z) { g.strokeRect(u * w - 13, yy(z) - 9, 24, 18); }); });
      g.fillStyle = "#1d2935"; g.beginPath(); g.moveTo(w * .33, yy(-44.6)); g.lineTo(w * .67, yy(-44.6)); g.lineTo(w * .62, yy(-47)); g.lineTo(w * .38, yy(-47)); g.fill(); });
    var skinM = std(0xffffff, { map: skin, roughness: .32, metalness: .05, envMapIntensity: .8 }), metal = std(0xdfe5ea, { roughness: .38, metalness: .25, envMapIntensity: .8 }), paint = std(0xffffff, { roughness: .4, envMapIntensity: .7 }), dark = std(0x2a333c);
    var wings = merge([plate([[2, -13], [48, 13], [48.6, 17.5], [28, 11.5], [2, 11]], 1.3, 10), plate([[-2, -13], [-2, 11], [-28, 11.5], [-48.6, 17.5], [-48, 13]], 1.3, 10), plate([[1, 35], [18.5, 45], [18.5, 49], [1, 46]], 1, 17), plate([[-1, 35], [-1, 46], [-18.5, 49], [-18.5, 45]], 1, 17)]);
    function upright(pts, t, x) { var s = new T.Shape(); pts.forEach(function (q, n) { if (n) s.lineTo(q[0], q[1]); else s.moveTo(q[0], q[1]); }); var g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); return g; }
    function nac(x) { var g = new T.CylinderGeometry(2.4, 3.3, 13, 16, 1); g.rotateX(Math.PI / 2); g.translate(x, 6.8, -5); return g; }
    function fanF(x) { var g = new T.CircleGeometry(2.8, 16); g.rotateY(Math.PI); g.translate(x, 6.8, -11.6); return g; }
    function gear(x, z) { var a = new T.CylinderGeometry(.4, .4, 7, 6), b = new T.CylinderGeometry(1.7, 1.7, 2.4, 12); a.translate(x, 4.6, z); b.rotateZ(Math.PI / 2); b.translate(x, 1.7, z); return merge([a, b]); }
    var colorG = merge([upright([[27, 18], [42, 39], [50, 39], [47, 20]], 1.3, 0), nac(16), nac(-16), upright([[13, 11], [17.4, 11], [19.4, 16.5], [17, 16.5]], .5, 48), upright([[13, 11], [17.4, 11], [19.4, 16.5], [17, 16.5]], .5, -48)]), darkG = merge([fanF(16), fanF(-16), gear(0, -38), gear(6.5, 4), gear(-6.5, 4)]);
    function segD(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
    function toB(p) { var m = 1e9; bld.forEach(function (r) { for (var n = 0; n < r.length - 1; n++) m = Math.min(m, segD(p, r[n], r[n + 1])); }); return m; }
    var planes = [], bridge = [], bwin = [], legs = [], heads = [], lead = [], cars = { body: [], cab: [], wheel: [] }, TAIL = ["#d97040", "#2f6f9f", "#1b2f4c", "#1f7a55", "#8c2f45", "#5a4a8a", "#c98a1c"];
    function veh(px, pz, rot, kind) { var c = Math.cos(rot), s = Math.sin(rot); function put(list, dx, y, dz, sz, col) { list.push([px + dx * c + dz * s, y, pz - dx * s + dz * c, rot, sz, col]); }
      if (kind === 0) { put(cars.body, 0, 1.5, 0, [2, 1.6, 3.4], "#e8b23a"); for (var n = 1; n < 4; n++) { put(cars.body, 0, 1, n * 4.2, [2.2, .5, 3.2], "#7b8791"); put(cars.body, 0, 2.1, n * 4.2, [1.9, 1.7, 2.7], ["#2f6f9f", "#9a4f3a", "#46525e"][n - 1]); } }
      else if (kind === 1) { put(cars.body, 0, 2.6, 1.6, [3, 3, 8.4], "#eef1f3"); put(cars.body, 0, 2.2, -4.4, [2.9, 2.6, 2.8], "#d97040"); put(cars.cab, 0, 2.9, -5.6, [2.5, 1, .6]); }
      else { put(cars.body, 0, 1.4, 0, [2, 1.4, 6], "#e9ecee"); put(cars.body, 0, 2.6, 1, [1.6, .4, 8], "#39444e"); } }
    OSM.jet.forEach(function (j, n) {
      var p = ring(j), a = p[0], b = p[p.length - 1], ac = toB(a) > toB(b) ? a : b, te = ac === a ? b : a, dx = ac[0] - te[0], dz = ac[1] - te[1], l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      for (var k = 1; k < p.length; k++) { var q = p[k - 1], s = p[k], len = Math.hypot(s[0] - q[0], s[1] - q[1]), rot = Math.atan2(s[0] - q[0], s[1] - q[1]), mx = (q[0] + s[0]) / 2, mz = (q[1] + s[1]) / 2; bridge.push([mx, 12.6, mz, rot, [4.4, 4.8, len + 2], "#eceff1"], [mx, 15.2, mz, rot, [4.9, .5, len + 2.4], "#cbd3da"]); bwin.push([mx, 13, mz, rot, [4.55, 1.6, Math.max(1, len - 3)]]); }
      legs.push([ac[0] - dx * 3, 5, ac[1] - dz * 3]); heads.push([ac[0], 12.6, ac[1], Math.atan2(dx, dz), [6.4, 6, 5], "#5b6772"]);
      var big = ac[1] < -370, Ln = big ? 60 : 44, c = [ac[0] + dx * Ln * .42, ac[1] + dz * Ln * .42], sx = -dz, sz = dx, rot2 = Math.atan2(dx, dz); lead.push([ac[0] + dx * 44, -.45, ac[1] + dz * 44, rot2, [.8, .1, 82]]);
      if ((n * 7) % 10 < 3 || planes.some(function (q) { return Math.hypot(q[0] - c[0], q[2] - c[1]) < Ln * .85; })) { if (n % 2) veh(ac[0] + dx * 12, ac[1] + dz * 12, rot2 + .4, n % 3); return; }
      planes.push([c[0], -.5, c[1], rot2, [Ln / 100, Ln / 100, Ln / 100], TAIL[(n * 5) % 7]]);
      veh(c[0] + sx * Ln * .2 - dx * Ln * .22, c[1] + sz * Ln * .2 - dz * Ln * .22, rot2 + Math.PI / 2, 0); veh(c[0] - sx * Ln * .24 + dx * Ln * .16, c[1] - sz * Ln * .24 + dz * Ln * .16, rot2, 1); if (n % 2) veh(c[0] + sx * Ln * .13 + dx * Ln * .3, c[1] + sz * Ln * .13 + dz * Ln * .3, rot2 + 1.4, 2);
    });
    var tint = std(0xffffff, { roughness: .6 }); inst(BOX, tint, bridge.concat(heads)); inst(BOX, std(0x49606f, { roughness: .2, metalness: .5 }), bwin); inst(new T.CylinderGeometry(.9, 1.2, 10, 8), metal, legs); inst(BOX, yellow, lead, sc, true);
    [[fus, skinM], [wings, metal], [colorG, paint], [darkG, dark]].forEach(function (q, n) { inst(q[0], q[1], n === 2 ? planes : planes.map(function (p) { return p.slice(0, 5); })); });
    inst(BOX, tint, cars.body); inst(BOX, dark, cars.cab);

    /* ---------- trees and palms ---------- */
    var palms = [], trees = [], ccol = ["#7fae6d", "#8dba79", "#719f62", "#98c183"];
    function palm(px, pz) { palms.push([px, 0, pz, rnd() * 6, [.7 + rnd() * .3, .75 + rnd() * .45, .7 + rnd() * .3], ccol[(rnd() * 4) | 0]]); }
    G([33088, 7990], [33100, 8012], [33112, 7972], [33120, 8040], [33132, 7998], [33094, 8030], [33140, 7958], [33126, 8060], [33108, 7990], [33082, 8004], [33118, 8018], [33136, 8030]).forEach(function (p) { palm(p[0], p[1]); });
    for (i = 0; i < 110; i++) { x = -1500 + i * 28 + rnd() * 12; palm(x, 520 + x * .02 + rnd() * 6); if (i % 2) palm(x, 604 + x * .03 + rnd() * 8); }
    for (i = 0; i < 10; i++) palm(road[0][0] + (road[1][0] - road[0][0]) * i / 10, road[0][1] + (road[1][1] - road[0][1]) * i / 10 + 22);
    var solid = bld.concat(gar);
    for (i = 0; i < 260 && trees.length < 95; i++) { var tx = -900 + rnd() * 1650, tz = 60 + rnd() * 420; if (solid.some(function (r) { return [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].some(function (d) { return inside([tx + d[0], tz + d[1]], r); }); }) || OSM.apron.some(function (a) { return inside([tx, tz], ring(a)); }) || road.some(function (p, n) { return n && segD([tx, tz], road[n - 1], p) < 30; }) || trees.some(function (q) { return Math.hypot(q[0] - tx, q[2] - tz) < 24; })) continue; var ts = .8 + rnd() * .8; trees.push([tx, 0, tz, rnd() * 6, [ts, ts * (.8 + rnd() * .3), ts], ccol[(rnd() * 4) | 0]]); }
    var trunk = new T.CylinderGeometry(.45, .85, 19, 7, 4); for (i = 0; i < trunk.attributes.position.count; i++) { var ty = trunk.attributes.position.getY(i) + 9.5; trunk.attributes.position.setX(i, trunk.attributes.position.getX(i) + ty * ty * .008); } trunk.translate(0, 9.5, 0);
    var fr = []; for (i = 0; i < 13; i++) { var ang = i * 2.4, lift = i % 3 * .28, fx = 0, fy = 19, w0 = 2.1; for (var sg = 0; sg < 4; sg++) { var a0 = .55 + lift - sg * .52, sl = 3.1, g0 = new T.BoxGeometry(sl + .3, .16, w0 * [.8, 1, .75, .35][sg]); g0.rotateZ(a0); g0.translate(fx + Math.cos(a0) * sl / 2, fy + Math.sin(a0) * sl / 2, 0); g0.rotateY(ang); g0.translate(2.9, 0, 0); fr.push(g0); fx += Math.cos(a0) * sl; fy += Math.sin(a0) * sl; } }
    inst(trunk, lam(0xa8947a), palms.map(function (p) { return p.slice(0, 5); })); var leaf = lam(0xffffff, { side: T.DoubleSide }); inst(merge(fr), leaf, palms);
    var blobs = []; [[0, 13, 0, 8.5], [6, 11, 3, 6], [-6, 11.5, -2, 6.5], [1, 11, -6.5, 6], [-2, 10.5, 6.5, 6]].forEach(function (b) { var g = new T.IcosahedronGeometry(b[3], 2), p = g.attributes.position; for (var n = 0; n < p.count; n++) { var k = 1 + .13 * Math.sin(p.getX(n) * 2.1 + b[0]) * Math.cos(p.getZ(n) * 1.9 + b[2]) + .08 * Math.sin(p.getY(n) * 3); p.setXYZ(n, p.getX(n) * k, p.getY(n) * k * .62, p.getZ(n) * k); } g.computeVertexNormals(); g.translate(b[0], b[1], b[2]); blobs.push(g); });
    var tt = new T.CylinderGeometry(.8, 1.2, 10, 7); tt.translate(0, 5, 0); inst(tt, lam(0x8f7c66), trees.map(function (p) { return p.slice(0, 5); })); inst(merge(blobs), lam(0xffffff), trees);

    /* ---------- lights for sunset and night ---------- */
    var masts = legs.filter(function (_, n) { return n % 5 === 2; }).map(function (p) { return [p[0], 19, p[2]]; });
    inst(new T.CylinderGeometry(.4, .7, 38, 6), metal, masts); var headM = new T.MeshBasicMaterial({ color: 0xdfe5ea }); inst(new T.BoxGeometry(6, 1, 1.6), headM, masts.map(function (p) { return [p[0], 38, p[2]]; }), world, true);
    var poolM = new T.MeshBasicMaterial({ color: 0xffd9a0, map: tex(128, 128, function (g) { var q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, "#fff"); q.addColorStop(.4, "#777"); q.addColorStop(1, "#000"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false });
    var pg = new T.PlaneGeometry(150, 150); pg.rotateX(-Math.PI / 2); inst(pg, poolM, masts.map(function (p) { return [p[0], .9, p[2]]; }), sc, true);
    var edge = []; for (x = -1850; x <= 1850; x += 50) edge.push([x, 0, -872], [x, 0, -808]); var edgeM = new T.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0 }); inst(new T.SphereGeometry(2, 6, 5), edgeM, edge, sc, true);
    var blue = []; for (x = -1150; x <= 1100; x += 38) blue.push([x, 0, -533], [x, 0, -477]); var blueM = new T.MeshBasicMaterial({ color: 0x5fa0ff, transparent: true, opacity: 0 }); inst(new T.SphereGeometry(1.5, 6, 5), blueM, blue, sc, true);

    /* ---------- moving cars and a departing jet ---------- */
    var RL = [0]; road.forEach(function (p, n) { if (n) RL.push(RL[n - 1] + Math.hypot(p[0] - road[n - 1][0], p[1] - road[n - 1][1])); });
    var CN = 24, carG = merge([(function () { var g = new T.BoxGeometry(3, 1.5, 7.2); g.translate(0, 1.4, 0); return g; })(), (function () { var g = new T.BoxGeometry(2.6, 1.3, 3.8); g.translate(0, 2.7, .3); return g; })()]);
    var carM = inst(carG, paint, Array.apply(null, Array(CN)).map(function (_, n) { return [0, 0, 0, 0, null, ["#f4f5f6", "#c0c8cf", "#2b3a4c", "#b5432f", "#5b86a8", "#e6e0d2"][n % 6]]; }), extras, true);
    var hc = []; for (i = 0; i < 70; i++) { x = -1500 + rnd() * 3200; var ln = i % 4; hc.push([x, -.4, 560 + (x < 0 ? x * -.0 : x * .035) + [-17, -8, 8, 17][ln], ln < 2 ? Math.PI / 2 : -Math.PI / 2, null, ["#f4f5f6", "#c0c8cf", "#2b3a4c", "#b5432f", "#5b86a8"][i % 5]]); } inst(carG, paint, hc);
    function moveCars(t) { var tot = RL[RL.length - 1]; for (var n = 0; n < CN; n++) { var dir = n % 2 ? 1 : -1, s = (n * 61.7 + t * 13) % tot; if (dir < 0) s = tot - s; var k = 1; while (k < RL.length - 1 && RL[k] < s) k++; var f = (s - RL[k - 1]) / (RL[k] - RL[k - 1]), a = road[k - 1], b = road[k], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
        M.compose(V.set(a[0] + dx * f - dz / l * 6.5 * dir, .2, a[1] + dz * f + dx / l * 6.5 * dir), Q.setFromAxisAngle(UP, Math.atan2(dx, dz)), S.set(1, 1, 1)); carM.setMatrixAt(n, M); } carM.instanceMatrix.needsUpdate = true; }
    moveCars(0);
    var jet = new T.Group(); [[fus, skinM], [wings, metal], [colorG, std(0xd97040, { roughness: .4 })], [darkG, dark]].forEach(function (q) { jet.add(new T.Mesh(q[0], q[1])); }); jet.scale.setScalar(.62); jet.rotation.order = "YXZ"; jet.rotation.y = Math.PI / 2; extras.add(jet);

    /* ---------- Diamond Head, the Koʻolau and clouds ---------- */
    function land(x0, z0, w, d, nx, nz, H, c1, c2) { var g = new T.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); var p = g.attributes.position, col = [], a = new T.Color(c1), b = new T.Color(c2); for (var n = 0; n < p.count; n++) { var h = H(p.getX(n) / w, p.getZ(n) / d); p.setY(n, h - 6); C.copy(a).lerp(b, Math.max(0, Math.min(1, h / 700 + (Math.sin(n * 12.9) * .06)))); col.push(C.r, C.g, C.b); } g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); var q = new T.Mesh(g, lam(0xffffff, { vertexColors: true })); q.position.set(x0, 0, z0); extras.add(q); }
    land(0, 6300, 15000, 3600, 170, 34, function (u, v) { var e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - .25) / 1.25, 1.5)), 1.1), pk = 640 + 190 * Math.sin(u * 17) + 130 * Math.sin(u * 41 + 1) + 70 * Math.sin(u * 97), fl = Math.pow(Math.abs(Math.sin(u * 150 + v * 5 + Math.sin(u * 60))), .7); return e * pk * (.72 + .28 * fl) * Math.min(1, (0.5 - Math.abs(u)) * 7); }, "#93b07f", "#6d9470");
    land(-6300, -1500, 2700, 2700, 64, 64, function (u, v) { var r = Math.hypot(u, v * 1.15) * 2, t = Math.atan2(v, u), rim = 300 + 210 * Math.max(0, Math.cos(t + 2.1)) + 24 * Math.sin(t * 9) + 16 * Math.sin(t * 23); return r > 1 ? 0 : r > .52 ? rim * Math.pow((1 - r) / .48, .8) : 90 + (rim - 90) * Math.pow(r / .52, 3.2); }, "#b9ad83", "#8f9a6c");
    var puff = tex(256, 128, function (g) { for (var n = 0; n < 34; n++) { var px = 50 + rnd() * 156, py = 78 - Math.sin((px - 50) / 156 * 3.14) * 34 * rnd(), r = 14 + rnd() * 22, q = g.createRadialGradient(px, py, 1, px, py, r); q.addColorStop(0, "rgba(255,255,255,.34)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); } }), cloudM = new T.SpriteMaterial({ map: puff, transparent: true, opacity: .85, depthWrite: false, fog: false });
    for (i = 0; i < 16; i++) { var ca = i / 16 * 6.28 + rnd() * .3, cr = 5200 + rnd() * 1800, sp = new T.Sprite(cloudM), cs = 1500 + rnd() * 1300; sp.position.set(Math.cos(ca) * cr, 1050 + rnd() * 900, Math.sin(ca) * cr); sp.scale.set(cs, cs * .42, 1); extras.add(sp); }

    /* ---------- the chosen lounge: a lit room with simple furniture (an illustration, not the real layout) ---------- */
    var room = new T.Group(), rug = std(0xffffff), wood = std(0xffffff, { map: (function () { var t = tex(256, 256, function (g, w, h) { for (var n = 0; n < 8; n++) { g.fillStyle = ["#c69a6b", "#bd9062", "#cfa678", "#b98a5b"][n % 4]; g.fillRect(0, n * 32, w, 31); g.fillStyle = "rgba(70,44,20,.35)"; g.fillRect(0, n * 32 + 31, w, 1); g.fillRect((n * 97) % w, n * 32, 1, 31); } }); return t; })() }), sofa = std(0x37506a), cream = std(0xf3ece0), glowM = new T.MeshBasicMaterial({ color: 0xffa365, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide });
    function rb(m, a, b, c, d, e, f) { var q = new T.Mesh(BOX, m); q.position.set(d, e, f); q.scale.set(a, b, c); room.add(q); }
    rb(wood, 40, .5, 28, 0, .3, 0); rb(cream, 40, 5, .6, 0, 2.6, -14); rb(cream, .6, 5, 28, -20, 2.6, 0); rb(rug, 15, .15, 10, 6, .65, 5); rb(std(0x7a5236), 13, 2.6, 2, -10, 1.8, -8); rb(rug, 13.6, .3, 2.6, -10, 3.2, -8); rb(std(0xffe2b0, { emissive: 0xffc477, emissiveIntensity: .7 }), 12, 2, .3, -10, 4, -13.5);
    [[0, 5, 0], [12, 5, Math.PI], [6, -.5, -1.57], [-13, 7, 0], [-6.5, 7, Math.PI], [12, -9, Math.PI], [5, -9, 0]].forEach(function (c) { var g = new T.Group(); [[3, 1.2, 4.4, 0, .6, 0], [.8, 2.6, 4.4, -1.4, 1.3, 0]].forEach(function (b) { var q = new T.Mesh(BOX, sofa); q.scale.set(b[0], b[1], b[2]); q.position.set(b[3], b[4], b[5]); g.add(q); }); g.position.set(c[0], .6, c[1]); g.rotation.y = c[2]; room.add(g); });
    [[6, 5], [-9.8, 7], [8.5, -9]].forEach(function (c) { var q = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, .3, 18), cream); q.position.set(c[0], 1.9, c[1]); room.add(q); }); [-14, -11, -8, -5].forEach(function (c) { var q = new T.Mesh(new T.CylinderGeometry(.7, .5, 1.8, 10), sofa); q.position.set(c, 1.4, -5.4); room.add(q); });
    [[-17.5, 11.5], [17.5, -11.5], [17.5, 11.5]].forEach(function (c) { var q = new T.Mesh(new T.IcosahedronGeometry(1.7, 1), lam(0x5f9a5a)); q.position.set(c[0], 2.6, c[1]); room.add(q); });
    var beam = new T.Mesh(new T.CylinderGeometry(20, 20, 60, 28, 1, true), glowM); beam.position.y = 30; room.add(beam); room.visible = false; world.add(room);
    var gring = new T.Mesh(new T.TorusGeometry(13, 1.8, 10, 44), new T.MeshBasicMaterial({ color: 0xd9541f })); gring.rotation.x = Math.PI / 2; gring.visible = false; sc.add(gring);

    /* ---------- light and sky ---------- */
    var hemi = new T.HemisphereLight(0xffffff, 0x889977, 1.5), sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(o.small ? 2048 : 4096, o.small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 760, bottom: -760, near: 100, far: 3600 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .8; sun.shadow.radius = 2; sc.add(hemi, sun, sun.target);
    function skyMesh() { var m = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, sd: { value: new T.Vector3(0, 1, 0) }, sc: { value: new T.Color() } }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 a,b,sd,sc;varying vec3 p;void main(){vec3 n=normalize(p);vec3 c=mix(b,a,pow(clamp(n.y*2.2,0.,1.),.65));float s=max(0.,dot(n,normalize(sd)));c+=sc*(.28*pow(s,7.)+.9*pow(s,900.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" })); m.renderOrder = -1; m.frustumCulled = false; return m; }
    var sky = skyMesh(); sc.add(sky); var pm = new T.PMREMGenerator(R), envSc = new T.Scene(), envSky = skyMesh(), envGr = new T.Mesh(new T.CircleGeometry(40, 24), new T.MeshBasicMaterial()), envRT = null; envSky.scale.setScalar(50); envGr.rotation.x = -Math.PI / 2; envGr.position.y = -2; envSc.add(envSky, envGr);
    function mk(k) { var q = LIGHT[k]; return { a: new T.Color(q.a), b: new T.Color(q.b), h: new T.Color(q.h), hg: new T.Color(q.hg), s: new T.Color(q.s), hi: q.hi, si: q.si, e: q.e, p: new T.Vector3(q.p[0], q.p[1], q.p[2]) }; }
    function env(q) { var u = envSky.material.uniforms; u.a.value.copy(q.a); u.b.value.copy(q.b); u.sd.value.copy(q.p); u.sc.value.copy(q.s).multiplyScalar(q.si * .3); envGr.material.color.copy(q.hg).multiplyScalar(q.hi * .6); var n = pm.fromScene(envSc, .02); if (envRT) envRT.dispose(); envRT = n; sc.environment = n.texture; }
    var now = mk("day"), want = mk("day"), settle = 0; env(now);

    /* ---------- camera ---------- */
    var W = 1, H = 1, asp = 1, v = { x: 0, z: -20, h: 1000, p: 0, a: 0, f: 12, g: 0, o: 0, k: 0 }, tw = null, sel = null, gate = null, running = false, raf = 0, bad = 0, D3 = { f: 34, g: 1 };
    var GATES = OSM.gate.map(function (g) { var p = P(g[1], g[2]); return { id: g[0], x: p[0], z: p[1] }; });
    L.forEach(function (l) { l.gx = l.px - OX; l.gz = l.py - OZ; l.fl = FLOOR[l.id] || 0; });
    function fit() { return Math.max(960, 1390 / asp); }
    function clampH(h) { return Math.max(62, Math.min(fit() * 1.1, h)); }
    function to(t, ms, done) { var k = t.a == null ? v.a : t.a; t = Object.assign({}, v, t, { a: v.a + Math.atan2(Math.sin(k - v.a), Math.cos(k - v.a)) }); if (STILL) ms = 0; if (!ms) { Object.assign(v, t); tw = null; if (done) done(); } else tw = { f: Object.assign({}, v), t: t, t0: performance.now(), ms: ms, done: done }; }
    function phone() { return W < 640; }
    function home(ms) { to(Object.assign(asp < .85 ? { x: 110, z: -110, h: Math.max(900, 640 / asp), a: -1.05, p: .9, o: 0, k: 0 } : { x: 85, z: -40, h: Math.max(620, 1200 / asp), a: -.34, p: 1.06, o: 0, k: 0 }, D3), ms == null ? 1900 : ms); }
    function look(l) { to(Object.assign({ x: l.gx, z: l.gz, h: phone() ? 230 : 190, a: l.gx > 380 ? .6 : l.gx < -300 ? -.75 : -.35, p: .8, o: phone() ? .05 : .03, k: 0 }, D3), 1600); }
    function focus(p) { var X = p.map(function (l) { return l.gx; }), Z = p.map(function (l) { return l.gz; }), x0 = Math.min.apply(0, X), x1 = Math.max.apply(0, X), z0 = Math.min.apply(0, Z), z1 = Math.max.apply(0, Z); to(Object.assign({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, h: Math.min(Math.max(620, 1200 / asp), Math.max(260, (x1 - x0) * 1.25 / asp, (z1 - z0) * 1.2)), p: .95, o: 0, k: 0 }, D3), 1300); }
    function from2d(t) { return { x: (W / 2 - t.x) / t.s - OX, z: (H / 2 - t.y) / t.s - OZ, h: H / t.s, p: 0, a: 0, f: 12, g: 0, o: 0, k: 0 }; }
    function place() {
      var d = v.h / 2 / Math.tan(v.f * Math.PI / 360), sp = Math.sin(v.p), cp = Math.cos(v.p), sa = Math.sin(v.a), ca = Math.cos(v.a), y0 = 10 * v.g;
      cam.fov = v.f; cam.aspect = asp; cam.near = Math.max(3, d * .1); cam.far = d + 15000; cam.up.set(-cp * sa, sp, -cp * ca); cam.position.set(v.x + d * sp * sa, d * cp + y0, v.z + d * sp * ca); cam.lookAt(v.x, y0, v.z);
      if (v.o > .001 || v.k > .001) cam.setViewOffset(W, H, -W * v.k, H * v.o, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      sc.fog.near = d + 2200; sc.fog.far = d + 11500; sky.position.copy(cam.position); sky.scale.setScalar(cam.near * 4); world.scale.y = Math.max(.02, v.g); extras.visible = v.g > .35;
    }
    function px(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) * W / 2, (1 - V.y) * H / 2, V.z]; }
    var scr = {}; L.forEach(function (l) { scr[l.id] = [0, 0, 0]; });
    function spread() { /* push pins that would cover each other apart; a line shows the true spot */
      var N = L.map(function (l) { return px(l.gx, (ROOF + 12) * v.g, l.gz); }), near = 34; for (var k = 0; k < 30; k++) { var mv = 0; for (var a = 0; a < N.length; a++) for (var b = a + 1; b < N.length; b++) { var dx = N[b][0] - N[a][0], dy = N[b][1] - N[a][1], d = Math.hypot(dx, dy); if (d < near) { if (d < .5) { dx = 1; dy = .3; d = 1; } var m = (near - d) / 2 / d * Math.min(1, v.g * 1.5); N[a][0] -= dx * m; N[a][1] -= dy * m; N[b][0] += dx * m; N[b][1] += dy * m; mv = 1; } } if (!mv) break; }
      L.forEach(function (l, n) { scr[l.id] = N[n]; }); }
    function pill(x, y, w, h) { var q = h / 2; cx.beginPath(); cx.moveTo(x + q, y); cx.arcTo(x + w, y, x + w, y + h, q); cx.arcTo(x + w, y + h, x, y + h, q); cx.arcTo(x, y + h, x, y, q); cx.arcTo(x, y, x + w, y, q); cx.closePath(); }
    var NAMES = [["TERMINAL 1", P(33480, 7770)], ["TERMINAL 2", P(33262, 8170)], ["RUNWAY", [-250, -840]], ["DIAMOND HEAD CONCOURSE", P(32985, 8470)], ["ʻEWA CONCOURSE", P(32985, 7510)], ["CONCOURSE E", P(33000, 8060)], ["PARKING", P(33345, 7990)]];
    function overlay(taken) {
      var k = ov.width / W; cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, W, H); if (v.g < .3) return; cx.globalAlpha = Math.min(1, (v.g - .3) * 2);
      function hit(x, y, w, h) { return taken.some(function (b) { return x < b.x1 && x + w > b.x0 && y < b.y1 && y + h > b.y0; }); }
      L.forEach(function (l) { var n = scr[l.id], b = px(l.gx, (l.fl ? l.fl * FLH - 5 : ROOF) * v.g, l.gz); if (n[2] > 1 || l.el.classList.contains("dim")) return; cx.beginPath(); cx.moveTo(n[0], n[1]); cx.lineTo(b[0], b[1]); cx.lineWidth = 4; cx.strokeStyle = "rgba(255,255,255,.9)"; cx.stroke(); cx.lineWidth = 1.8; cx.strokeStyle = "#1b2430"; cx.stroke(); cx.beginPath(); cx.arc(b[0], b[1], 3, 0, 7); cx.fillStyle = "#1b2430"; cx.fill(); });
      cx.textAlign = "center"; cx.textBaseline = "middle"; var used = taken.slice(); taken = used;
      (gate ? [gate].concat(GATES) : GATES).forEach(function (g) { var big = g === gate, q = px(g.x, 5 * v.g, g.z), w = big ? 86 : 31, h = big ? 30 : 20, x = q[0] - w / 2, y = q[1] - h / 2 - (big ? 34 : 0); if (q[2] > 1 || x < 2 || y < 2 || x + w > W - 2 || y + h > H - 2 || (!big && hit(x - 1, y - 1, w + 2, h + 2))) return; used.push({ x0: x, y0: y, x1: x + w, y1: y + h }); pill(x, y, w, h); cx.fillStyle = big ? "#b84f20" : "rgba(255,255,255,.95)"; cx.fill(); if (!big) { cx.lineWidth = 1.6; cx.strokeStyle = "#8a9aab"; cx.stroke(); } cx.fillStyle = big ? "#fff" : "#3f5064"; cx.font = (big ? "800 15px" : "800 11.5px") + ' "DM Sans",Arial,sans-serif'; cx.fillText(big ? "Gate " + g.id : g.id, q[0], y + h / 2 + .5); });
      cx.lineJoin = "round"; cx.font = '800 12.5px "DM Sans",Arial,sans-serif'; NAMES.forEach(function (n) { var q = px(n[1][0], 0, n[1][1]), w = cx.measureText(n[0]).width; if (q[2] > 1 || q[0] - w / 2 < 4 || q[0] + w / 2 > W - 4 || hit(q[0] - w / 2, q[1] - 9, w, 18)) return; used.push({ x0: q[0] - w / 2, y0: q[1] - 9, x1: q[0] + w / 2, y1: q[1] + 9 }); cx.lineWidth = 4; cx.strokeStyle = "rgba(255,255,255,.88)"; cx.strokeText(n[0], q[0], q[1]); cx.fillStyle = "#3f5064"; cx.fillText(n[0], q[0], q[1]); });
      cx.globalAlpha = 1;
    }

    /* ---------- loop ---------- */
    var orange = std(0xf0672a), qual = 1, slow = 0, seen = 0, lastT = 0;
    function pace(ms) { var d = ms - lastT; lastT = ms; if (d > 250 || tw) return; seen++; if (d > 27) slow++; if (seen >= 70) { if (slow > 35 && qual > .5) { if (boost > 1) boost = 1; else qual -= .2; size(); refined = true; steps.length = 0; } else if (slow < 4 && !refined && v.g > .95) { refined = true; steps = extrasList(); } seen = slow = 0; }
      /* one small step at a time, and only while nobody is dragging and no camera move is running */
      if (steps.length && !pt.size && ms - stepT > 260) { stepT = ms; var st = steps.shift(); try { st(); } catch (e) { steps.length = 0; } seen = slow = 0; } }
    /* ---------- extra detail, after the map is already open ----------
       Nothing here is downloaded and nothing waits for it. It is skipped on any device that is not keeping up. */
    var boost = 1, refined = false, steps = [], stepT = 0;
    function crisp(t) { return function () { var u = t.userData, k = 2, c = document.createElement("canvas"); c.width = u.w * k; c.height = u.h * k; var g = c.getContext("2d"); g.scale(k, k); u.draw(g, u.w, u.h); t.dispose(); t.image = c; t.needsUpdate = true; }; }
    function extrasList() {
      var a = [crew, guests];
      if (!o.small) { [side.map, skin, concrete, roofT, gside.map, side.emissiveMap].forEach(function (t) { a.push(crisp(t)); }); if ((window.devicePixelRatio || 1) < 1.5) a.push(function () { boost = 1.5; size(); }); }
      return a; }
    /* ramp crew in safety vests, and cones around each plane */
    function crew() {
      var vest = [], legs2 = [], skinT = [], cones = [], base = [], TONE = ["#8d5b3c", "#c68d64", "#e0ac84", "#6f4630"];
      planes.forEach(function (q, n) { var k = q[4][0] * 100, c = Math.cos(q[3]), s0 = Math.sin(q[3]); function at(lx, lz) { return [q[0] + (lx * c + lz * s0) * k, q[2] + (-lx * s0 + lz * c) * k]; }
        [[.5, .17], [-.5, .17], [.05, -.56], [-.05, -.56], [.2, -.16], [-.2, -.16], [0, .56]].forEach(function (z) { var p = at(z[0], z[1]); cones.push([p[0], .5, p[1]]); base.push([p[0], -.2, p[1], q[3], [1.2, .2, 1.2]]); });
        for (var m = 0; m < 3 + n % 3; m++) { var p2 = at((m % 2 ? .3 : -.27) + rnd() * .1, -.3 + rnd() * .6), rt = rnd() * 6; legs2.push([p2[0], .1, p2[1], rt, [.62, 1.2, .45], "#28323d"]); vest.push([p2[0], 1.15, p2[1], rt, [.85, 1, .55], m % 3 ? "#c9e03a" : "#f07a2a"]); skinT.push([p2[0], 1.95, p2[1], rt, null, TONE[(n + m) % 4]]); } });
      inst(new T.ConeGeometry(.38, 1.5, 10), orange, cones); inst(BOX, dark, base); inst(BOX, tint, vest.concat(legs2)); inst(new T.SphereGeometry(.32, 10, 8), tint, skinT); settle = 3; }
    /* a few guests in the lounge you picked */
    function guests() { var sh = ["#d97040", "#f3ece0", "#1f7a55", "#8c2f45", "#5b86a8"]; [[0, 5, 0], [12, 5, Math.PI], [-13, 7, 0], [12, -9, Math.PI], [5, -9, 0]].forEach(function (c, n) { var g = new T.Group(), m1 = std(sh[n]), hd = std(["#c68d64", "#8d5b3c", "#e0ac84"][n % 3]), hr = std(["#241a14", "#4a3524", "#8f8a84"][n % 3]);
        function q(geo, m, x, y, z, sx, sy, sz) { var e = new T.Mesh(geo, m); e.position.set(x, y, z); e.scale.set(sx, sy, sz); g.add(e); } var ball = new T.SphereGeometry(1, 14, 10); q(ball, m1, -.4, 2.3, 0, .62, 1.05, .8); q(BOX, dark, .5, 1.5, 0, 1.7, .5, 1); q(BOX, dark, 1.2, .8, 0, .45, 1.4, 1); q(ball, hd, -.35, 3.75, 0, .48, .55, .48); q(ball, hr, -.45, 3.95, 0, .5, .46, .52); g.position.set(c[0], .6, c[1]); g.rotation.y = c[2]; room.add(g); });
      [[6, 4], [-10, 7], [8.5, -9]].forEach(function (c) { var a = new T.Mesh(new T.SphereGeometry(.7, 14, 10), new T.MeshBasicMaterial({ color: 0xffd99a })); a.position.set(c[0], 7.4, c[1]); room.add(a); }); }
    function size() { W = map.clientWidth || 1; H = map.clientHeight || 1; asp = W / H; var d = Math.max(1, Math.min(o.small ? 1.75 : 2, (window.devicePixelRatio || 1) * boost) * qual); R.setPixelRatio(d); R.setSize(W, H, false); ov.width = W * d; ov.height = H * d; }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function pop(t) { t = Math.max(0, Math.min(1, (t - .1) / .9)); return 1 + 2 * Math.pow(t - 1, 3) + Math.pow(t - 1, 2); }
    var last = 0, op = 1, fades = [side, roof, slabM, unitM, fanM], seaT = 0;
    function frame(ms, force) {
      var dt = Math.min(.05, (ms - last) / 1000 || 0), n; last = ms;
      if (tw) { var q = tw, t = Math.min(1, Math.max(0, (ms - q.t0) / q.ms)), e = ease(t); for (n in v) v[n] = q.f[n] + (q.t[n] - q.f[n]) * e; if (q.t.g > q.f.g) v.g = q.f.g + (q.t.g - q.f.g) * pop(t); if (q.f.g !== q.t.g) settle = 3; if (t >= 1) { tw = null; if (q.done) { q.done(); if (!running) return; } } }
      var k = STILL || force ? 1 : 1 - Math.exp(-dt * 3); ["a", "b", "h", "hg", "s"].forEach(function (c) { now[c].lerp(want[c], k); }); if (now.p.distanceTo(want.p) > 4) settle = 3; now.p.lerp(want.p, k); ["hi", "si", "e"].forEach(function (c) { now[c] += (want[c] - now[c]) * k; });
      hemi.color.copy(now.h); hemi.groundColor.copy(now.hg); hemi.intensity = now.hi; sun.color.copy(now.s); sun.intensity = now.si; sun.position.copy(now.p); side.emissiveIntensity = now.e; var u = sky.material.uniforms; u.a.value.copy(now.a); u.b.value.copy(now.b); u.sd.value.copy(now.p); u.sc.value.copy(now.s).multiplyScalar(now.si * .4); sc.fog.color.copy(now.b);
      poolM.opacity = Math.max(0, now.e - .3) * .42 * v.g; edgeM.opacity = blueM.opacity = Math.min(1, now.e * 1.2) * v.g; headM.color.setRGB(.8 + now.e * .2, .84 + now.e * .1, .88 - now.e * .1); cloudM.opacity = now.e > 1 ? .12 : .85 - now.e * .35;
      var goal = sel ? .2 : 1; op += (goal - op) * k; fades.forEach(function (m) { var tr = op < .985; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } m.opacity = tr ? op : 1; });
      room.visible = !!sel && v.g > .5; if (gring.visible && !STILL) gring.scale.setScalar(1 + .12 * Math.sin(ms / 300));
      if (!STILL && extras.visible) { moveCars(ms / 1000); seaT += dt; ripple.offset.set(seaT * .012, seaT * .02); var jt = (ms / 1000) % 26, jx = 1500 - Math.min(jt, 3) * 18 - Math.pow(Math.max(0, jt - 3), 2) * 11, c = Math.max(0, -300 - jx); jet.position.set(jx, c * .2, -840); jet.rotation.x = Math.min(.22, c * .0009); } else jet.position.set(700, 0, -840);
      place(); if (settle > 0) { settle--; R.shadowMap.needsUpdate = true; } R.render(sc, cam); spread(); overlay(o.place() || []);
    }
    var vis = true; if (window.IntersectionObserver) new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; }).observe(map);
    function loop(ms) { if (!running) return; raf = requestAnimationFrame(loop); if (!vis || document.hidden) return; try { pace(ms); frame(ms); } catch (e) { if (!bad++ && window.console) console.error(e); } }
    if (window.ResizeObserver) new ResizeObserver(function () { if (running && map.clientWidth) { size(); settle = 2; } }).observe(map);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (o.lost) o.lost(); });

    /* ---------- drag to turn, two fingers or Shift to move ---------- */
    function pan(dx, dy) { var s = v.h / H, ca = Math.cos(v.a), sa = Math.sin(v.a), k = s / Math.max(.45, Math.cos(v.p)); v.x = Math.max(-800, Math.min(800, v.x - (dx * ca * s + dy * sa * k))); v.z = Math.max(-560, Math.min(560, v.z + (dx * sa * s - dy * ca * k))); }
    /* A drag can start anywhere on the map, on a pin too: it only becomes a drag after 5px, so a plain click still opens the lounge.
       It ends on release, and also if the browser never reports the release (mouse let go outside the window, Mac Control-click,
       switching apps): a mouse that moves with no button down is not dragging. */
    var pt = new Map(), moved = 0, pinch = null, drag = false;
    function endDrag() { pt.clear(); pinch = null; drag = false; map.classList.remove("drag"); }
    map.addEventListener("pointerdown", function (e) {
      if (!running || (o.skip && o.skip(e))) return; if (e.pointerType === "mouse") { endDrag(); if (e.button === 1) return; }
      if (!pt.size) { moved = 0; drag = false; } pt.set(e.pointerId, [e.clientX, e.clientY]); pinch = null; });
    window.addEventListener("pointermove", function (e) {
      var q = pt.get(e.pointerId); if (!q) return; if (!running || (e.pointerType === "mouse" && !e.buttons)) { endDrag(); return; }
      var dx = e.clientX - q[0], dy = e.clientY - q[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (!drag) { if (moved < 5) return; if (v.g < .9) { pt.set(e.pointerId, [e.clientX, e.clientY]); return; } drag = true; map.classList.add("drag"); try { cv.setPointerCapture(e.pointerId); } catch (_) {} tw = null; if (o.touched) o.touched(); }
      pt.set(e.pointerId, [e.clientX, e.clientY]); tw = null;
      if (pt.size === 1) { if (e.buttons !== 2 && !e.shiftKey) { v.a -= dx * .005; v.p = Math.max(.12, Math.min(1.4, v.p - dy * .004)); } else pan(dx, dy); }
      else if (pt.size === 2) { var a = Array.from(pt.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pinch) { v.h = clampH(v.h * pinch.d / d); pan(m[0] - pinch.m[0], m[1] - pinch.m[1]); } pinch = { d: d, m: m }; } });
    function up(e) { if (!pt.has(e.pointerId)) return; pt.delete(e.pointerId); pinch = null; if (!pt.size) endDrag(); }
    ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, up, true); }); cv.addEventListener("lostpointercapture", up);
    window.addEventListener("blur", endDrag); document.addEventListener("visibilitychange", endDrag);
    map.addEventListener("dragstart", function (e) { if (running) e.preventDefault(); }); cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    return {
      enter: function (t2) { size(); Object.assign(v, from2d(t2)); tw = null; running = true; settle = 3; op = sel ? .2 : 1; if (R.compile) R.compile(sc, cam); frame(performance.now(), true); raf = requestAnimationFrame(loop); if (sel) look(sel); else home(); },
      leave: function (t2, done) { endDrag(); sel = null; to(from2d(t2), 1100, function () { running = false; cancelAnimationFrame(raf); cx.clearRect(0, 0, ov.width, ov.height); done(); }); },
      stop: function () { endDrag(); running = false; cancelAnimationFrame(raf); tw = null; },
      sel: function (l) { var had = sel; sel = l; if (l) { var y = ((l.fl || 2) - 1) * FLH + .4; room.position.set(l.gx, y, l.gz); rug.color.set(CAT[l.cat]); glowM.color.set(CAT[l.cat]); } else if (had && running) home(1300); },
      look: look, focus: focus, home: home,
      gate: function (id) { gate = GATES.filter(function (g) { return g.id === id; })[0] || null; gring.visible = !!gate; if (!gate) { home(1200); return []; } gring.position.set(gate.x, 1.5, gate.z); to(Object.assign({ x: gate.x, z: gate.z, h: 300, p: .92, a: gate.x > 380 ? .55 : gate.x < -300 ? -.7 : -.3, o: 0, k: 0 }, D3), 1500);
        return L.filter(function (l) { return l.cat !== "soon"; }).map(function (l) { return { l: l, ft: Math.round(Math.hypot(l.gx - gate.x, l.gz - gate.z) * 3.31 / 50) * 50 }; }).sort(function (a, b) { return a.ft - b.ft; }); },
      zoom: function (f, ms) { to({ h: clampH(v.h * f) }, ms == null ? 300 : ms); }, zoomTo: function (cx0, cy0, f) { /* keep the spot that was double-clicked under the pointer */
        var h = clampH(v.h * f), k = h / v.h; if (k > .97 && f < 1) return false; var b = map.getBoundingClientRect(), d = V.set((cx0 - b.left) / W * 2 - 1, 1 - (cy0 - b.top) / H * 2, .5).unproject(cam).sub(cam.position), t = (6 - cam.position.y) / d.y, x = v.x, z = v.z;
        if (d.y < 0 && t > 0) { var gx = cam.position.x + d.x * t, gz = cam.position.z + d.z * t; if (Math.hypot(gx - v.x, gz - v.z) < v.h * 1.6) { x = v.x + (gx - v.x) * (1 - k); z = v.z + (gz - v.z) * (1 - k); } }
        to({ h: h, x: Math.max(-800, Math.min(800, x)), z: Math.max(-560, Math.min(560, z)) }, 420); return true; },
      turn: function (r) { to({ a: v.a + r }, 450); },
      time: function (k) { want = mk(k); env(want); settle = 3; },
      _detail: function () { return [refined, steps.length, qual, boost].join(); },
      _refine: function () { refined = true; steps.length = 0; extrasList().forEach(function (f) { f(); }); },
      _view: function () { return [v.a, v.p, v.x, v.z, v.h].join(); },
      pos: function (l) { return scr[l.id]; }, gates: GATES.map(function (g) { return g.id; }),
      _skip: function () { if (tw) tw.t0 = -1e9; frame(performance.now(), true); settle = 2; frame(performance.now(), true); return R.info.render; }, _hold: function () { cancelAnimationFrame(raf); running = true; }
    };
  }
  window.HRT_LOUNGE_3D = { create: create };
})();
