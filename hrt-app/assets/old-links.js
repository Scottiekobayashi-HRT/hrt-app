/* Launch (Dec 23, 2026): the new dashboard lives at tools.hawaiirewardtravel.com/.
   Old links from the website and bookmarks used the original dashboard's page names (/#lounges, /#kamaaina...).
   This turns them into the new dashboard's addresses. Used by / (new dashboard) and /classic (original, hidden). */
(function (w) {
  var MAP = { home: 'go=home', kamaaina: 'page=stay', atmos: 'page=calendar', lounges: 'page=lounges', transfers: 'page=transfers',
    welcome: 'go=deals', resy: 'page=resy', status: 'page=cte', communities: 'page=communities', wallet: 'page=wallet',
    account: 'page=account', plans: 'page=pro', picks: 'page=picks', coaching: 'go=coach', ask: 'page=chat' };
  w.HRT_NEW_HASH = function (hash) {
    var h = String(hash || '').replace(/^#/, '');
    if (!h) return '';
    if (/^[a-z]+=/i.test(h)) return '#' + h;          /* already a new-dashboard address (go=, page=, preview=, as=...); old links are single words */
    var r = h.split(/[?&\/]/)[0];
    return '#' + (MAP[r] || 'go=home');
  };
})(window);
