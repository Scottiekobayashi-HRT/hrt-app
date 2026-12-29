/* News page (Dec 29, 2026): fills #hrtNews with the newest articles from hawaiirewardtravel.com/bloghome.
   Source: /api/site-news, which reads the blog and refreshes every 15 minutes. Nothing here is typed in by hand:
   publish a post on the website and it shows up by itself. If the feed can't load, the box says so and links to the blog. */
(function () {
  var BLOG = "https://www.hawaiirewardtravel.com/bloghome", MAX_AGE = 15 * 60e3;
  var S = { items: null, at: 0, loading: false, failed: false };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  /* UTC, so the dates match the ones the blog page itself shows */
  function day(ms) { return ms ? new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : ""; }
  function link(u) { return /^https:\/\//i.test(u || "") ? esc(u) : BLOG; }
  function pic(u, w) { return "background: " + (/^https:\/\/[^"'()\s\\]+$/i.test(u || "") ? "url(&quot;" + esc(u + (u.indexOf("?") < 0 ? "?format=" + w + "w" : "")) + "&quot;) 50% 50% / cover no-repeat, " : "") + "#d5dee7"; }
  function meta(a) { return '<span style="font-size: 11.5px; font-weight: 800; letter-spacing: 1.1px; text-transform: uppercase; color: #b4501f">' + [a.cat, day(a.date)].filter(Boolean).map(esc).join(" &middot; ") + "</span>"; }
  var A = ' target="_blank" rel="noopener" style="text-decoration: none; color: #1b2430; ';
  /* The covers have words on them, so the top story shows its whole picture, never cropped */
  function lead(a) {
    var img = /^https:\/\//i.test(a.image || "") ? '<img src="' + esc(a.image + (a.image.indexOf("?") < 0 ? "?format=1500w" : "")) + '" alt="" style="display: block; width: 100%; height: auto; background: #d5dee7">' : "";
    return '<a href="' + link(a.url) + '"' + A + 'background: #ffffff; border: 1px solid #e4e0da; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column">' + img +
      '<span style="padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 8px"><span style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap"><span style="background: #1b2430; color: #ffffff; font-size: 11.5px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; padding: 4px 11px; border-radius: 99px">Newest</span>' + meta(a) + '</span><b style="font-family: Montserrat, sans-serif; font-size: 23px; line-height: 1.25">' + esc(a.title) + "</b>" + (a.text ? '<span style="font-size: 15px; line-height: 1.5; color: #4a5563">' + esc(a.text) + "</span>" : "") + '<span style="font-weight: 700; font-size: 15px; color: #d97040">Read the article &rarr;</span></span></a>';
  }
  function tile(a) {
    return '<a href="' + link(a.url) + '"' + A + 'background: #ffffff; border: 1px solid #e4e0da; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column"><span style="display: block; aspect-ratio: 16 / 9; ' + pic(a.image, 750) + '"></span><span style="padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 6px">' + meta(a) + '<b style="font-size: 16px; line-height: 1.3">' + esc(a.title) + "</b></span></a>";
  }
  function row(a) {
    return '<a href="' + link(a.url) + '"' + A + 'display: flex; gap: 14px; align-items: center; padding: 10px 14px; border-top: 1px solid #ece8e2"><span style="flex: none; width: 96px; height: 64px; border-radius: 10px; ' + pic(a.image, 300) + '"></span><span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px">' + meta(a) + '<b style="font-size: 15.5px; line-height: 1.3">' + esc(a.title) + "</b></span></a>";
  }
  function html() {
    var n = S.items;
    if (!n) return '<p style="margin: 0; padding: 18px 4px; font-size: 16px; color: #4a5563">' + (S.failed ? "The latest articles didn&#39;t load. Tap &ldquo;See all articles&rdquo; to read them on our website." : "Loading the latest articles&hellip;") + "</p>";
    return lead(n[0]) + (n.length > 1 ? '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 14px">' + n.slice(1, 7).map(tile).join("") + "</div>" : "") +
      (n.length > 7 ? '<div style="background: #ffffff; border: 1px solid #e4e0da; border-radius: 14px; overflow: hidden"><div style="padding: 12px 14px 8px; font-family: Montserrat, sans-serif; font-weight: 800; font-size: 17px">More <span style="color: #d97040">articles</span></div>' + n.slice(7).map(row).join("") + "</div>" : "");
  }
  function paint(el) { el.innerHTML = html(); el.__hrtNews = S.at + "|" + S.failed; }
  function load() {
    if (S.loading) return;
    S.loading = true;
    fetch("/api/site-news?v=4").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var n = ((d && (d.news || d.articles)) || []).filter(function (a) { return a && a.title && a.url; });
      if (!n.length) throw 0;
      S.items = n; S.failed = false;
    }).catch(function () { S.failed = !S.items; }).then(function () { S.at = Date.now(); S.loading = false; check(); });
  }
  function check() {
    var el = document.getElementById("hrtNews");
    if (!el) return;
    if (Date.now() - S.at > (S.failed ? 60e3 : MAX_AGE)) load();
    if (!el.firstChild || el.__hrtNews !== S.at + "|" + S.failed) paint(el);
  }
  new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
  check();
})();
