#!/usr/bin/env python3
"""Trip Watch emails for HRT Pro Members. Runs on Scottie's Mac at the end of refresh.sh, after the seats are fresh.

  python3 trip_watch_mail.py --setup     make the key (first time only) and print its fingerprint
  python3 trip_watch_mail.py --dry-run   show what would be sent, send nothing, remember nothing
  python3 trip_watch_mail.py --test      send one test email, right now, to Scottie only
  python3 trip_watch_mail.py             send

A file named tripwatch_test_request.txt in this folder makes the next morning run send that same test email once.

It never pulls seats itself: it reads finder_data.json. If that file isn't from today or yesterday, it stops.
A trip's first run only takes notes, so nobody gets an email about dates they could already see. After that, an email goes
out only when a date in the member's price range has new seats or a lower price. One email per member per day, at most.
TEST_MODE: while it is True, only HRT admin logins get mail. False sends to every Pro Member.
No email address is written in this file. The sender is the one send_report.py already uses.
"""
import os, sys, json, ssl, smtplib, hashlib, secrets, datetime as D, html, urllib.request, urllib.parse
from email.message import EmailMessage

HERE = os.environ.get("HRT_TRACKER") or os.path.expanduser("~/award-tracker")
sys.path.insert(0, HERE)
SITE = os.environ.get("HRT_SITE") or "https://tools.hawaiirewardtravel.com"
TEST_MODE = False  # Scottie, Dec 30, 2026, 2:49 AM: on for every Pro Member
KEY, STATE, ASK = os.path.join(HERE, "tripwatch_key.txt"), os.path.join(HERE, "tripwatch_state.json"), os.path.join(HERE, "tripwatch_test_request.txt")
CITY = {"HND": "Tokyo", "KIX": "Osaka", "LAS": "Las Vegas", "LAX": "Los Angeles", "SFO": "San Francisco", "SAN": "San Diego", "LGB": "Long Beach", "SEA": "Seattle", "PDX": "Portland", "PHX": "Phoenix", "SLC": "Salt Lake City", "JFK": "New York", "ANC": "Anchorage", "MNL": "Manila", "SYD": "Sydney"}
BIZ = {"HND", "KIX", "MNL", "SYD"}
LEN = [(3, 5), (6, 9), (10, 14), (15, 30)]
AIR = {"AS": "Alaska", "AA": "American", "JL": "Japan Airlines", "PR": "Philippine Airlines", "QF": "Qantas", "QR": "Qatar Airways", "JX": "Starlux", "HA": "Hawaiian", "FJ": "Fiji Airways", "TN": "Air Tahiti Nui"}
MAX_ROWS = 6
day = D.date.fromisoformat


def today():
    return day(os.environ["HRT_TODAY"]) if os.environ.get("HRT_TODAY") else D.date.today()


def nice(d, wd=False):
    return (d.strftime("%A, ") if wd else "") + d.strftime("%B ") + str(d.day)


def cabin(to, cab):
    return "economy" if not cab else ("business" if to in BIZ else "first")


def load_seats():
    data = json.load(open(os.path.join(HERE, "finder_data.json"), encoding="utf-8"))
    fresh = day(data["updated"][:10])
    if data.get("demo") or (today() - fresh).days > 1:
        sys.exit("trip_watch: seats are from %s, too old to email about. Nothing sent." % fresh)
    seats, band = {}, {}
    for r in data["routes"]:
        for cab, x in (r["programs"].get("atmos") or {}).items():
            if not x:
                continue
            band[(r["o"], r["d"], cab)] = x["band"]
            ix = seats.setdefault((r["o"], r["d"], cab), {})
            for q in x["days"]:
                if q["miles"] > 0:
                    ix.setdefault(q["date"], []).append(q)
    return seats, band


def span(w):
    if w["when"] == 99:
        a, b = day(w["r1"]), day(w["r2"])
    elif w["when"] == -1:
        a, b = today(), today() + D.timedelta(400)
    else:
        y, m = 2027 + w["when"] // 12, w["when"] % 12 + 1
        a = D.date(y, m, 1)
        b = D.date(y + m // 12, m % 12 + 1, 1) - D.timedelta(1)
    return max(a, today()), b


def best(S, w, to, out, d):
    seats, band = S
    cab = cabin(to, w["cab"])
    k = ("HNL", to, cab) if out else (to, "HNL", cab)
    if k not in band:
        return None
    lim = [band[k][0], band[k][1], 10 ** 9, w.get("max") or 0][w["tier"]]
    ok = [q for q in seats[k].get(d.isoformat(), []) if (q.get("seats") or 0) >= w["seats"] and (not w["non"] or q.get("nonstop")) and (w["air"] == "any" or w["air"] in (q.get("air") or "AS").split(",")) and q["miles"] <= lim]
    return min(ok, key=lambda q: (q["miles"], not q.get("nonstop"))) if ok else None


def matches(S, w):
    """Same rules as the Trip Watch page. {"HND|2027-06-05": (points there, points back, seat, seat back, date back)}"""
    a, b = span(w)
    found, out = {}, w["dir"] == "out"
    for to in w["tos"]:
        if to not in CITY:
            continue
        cab = cabin(to, w["cab"])
        last = max([""] + list(S[0].get(("HNL", to, cab), {})) + list(S[0].get((to, "HNL", cab), {})))
        d = a
        while d <= b and d.isoformat() <= last:
            q = best(S, w, to, out, d)
            back = None
            if q and w["home"]:
                lo, hi = LEN[w["len"]]
                if w.get("h1"):  # they picked the days to fly back
                    lo, hi = max(1, (day(w["h1"]) - d).days), (day(w["h2"]) - d).days
                for n in range(lo, hi + 1):
                    z = best(S, w, to, not out, d + D.timedelta(n))
                    if z and (back is None or z["miles"] < back[0]["miles"]):
                        back = (z, d + D.timedelta(n))
            if q and (back or not w["home"]):
                found["%s|%s" % (to, d)] = (q["miles"], back[0]["miles"] if back else 0, q, back[0] if back else None, back[1] if back else None)
            d += D.timedelta(1)
    return found


def sig(w):
    return hashlib.sha256(json.dumps([w.get(k) for k in ("dir", "tos", "when", "cab", "seats", "tier", "non", "air", "home", "len", "kind", "r1", "r2", "max", "h1", "h2")]).encode()).hexdigest()[:16]


def trip(w):
    c = [CITY[t] for t in w["tos"] if t in CITY]
    c = " or ".join(c) if len(c) < 3 else ", ".join(c[:-1]) + ", or " + c[-1]
    return "Honolulu to " + c if w["dir"] == "out" else c + " to Honolulu"


def link(o, d, dt):
    return "https://www.alaskaair.com/search/results?" + urllib.parse.urlencode({"A": 1, "C": 0, "L": 0, "O": o, "D": d, "OD": dt, "RT": "false", "ShoppingMethod": "onlineaward", "awardType": "miles"})


def leg(to, out, d, q):
    n = q.get("seats") or 0
    air = " or ".join(AIR.get(a, a) for a in (q.get("air") or "AS").split(","))
    return {"route": ("Honolulu to " + CITY[to]) if out else (CITY[to] + " to Honolulu"), "day": nice(d, True), "pts": "{:,} points".format(q["miles"]),
            "info": ("9 or more seats" if n >= 9 else "%d seat%s" % (n, "" if n == 1 else "s")) + ", " + ("nonstop" if q.get("nonstop") else "with a connection") + ", " + air,
            "url": link("HNL" if out else to, to if out else "HNL", d.isoformat())}


def build(member, groups, note=""):
    """groups = [(trip, [(key, match, why)])]. Returns the subject, the plain text, and the designed version."""
    e = html.escape
    hi = "Aloha" + (" " + member["first"] if member.get("first") else "") + ","
    total = sum(len(g[1]) for g in groups)
    w0 = groups[0][0]
    subject = "%s: %d date%s to look at" % (w0.get("name") or trip(w0), total, "" if total == 1 else "s") if len(groups) == 1 else "New dates for %d of your trips" % len(groups)
    if total == 1 and len(groups) == 1:  # one flight: say it all in the subject
        k, m, _ = groups[0][1][0]
        subject = "%s, %s: now {:,} points".format(m[0] + m[1]) % (leg(k.split("|")[0], w0["dir"] == "out", day(k.split("|")[1]), m[2])["route"], nice(day(k.split("|")[1])))
    lead = "I found Atmos seats for your trip%s." % ("" if len(groups) == 1 else "s")
    btn = "display:inline-block;background:#b4501f;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:99px;padding:10px 20px;font-size:15px"
    text, body = ["TRIP WATCH FOR ATMOS REWARDS", ""] + ([note, ""] if note else []) + [hi, "", lead], []
    if note:
        subject = "[Test] " + subject
        body.append('<p style="margin:18px 0 0;background:#fdefc8;color:#5f4305;border-radius:12px;padding:12px 16px;font-size:15px">%s</p>' % e(note))
    for w, rows in groups:
        rows = sorted(rows, key=lambda r: (r[1][0] + r[1][1], r[0].split("|")[1]))
        out, people = w["dir"] == "out", w["seats"]
        head = (w["name"] + ": " if w.get("name") else "") + trip(w)
        text += ["", head]
        body.append('<h2 style="margin:26px 0 4px;font-size:21px;color:#1b2430">%s</h2>' % e(head))
        for key, m, why in rows[:MAX_ROWS]:
            to, ds = key.split("|")
            legs = [leg(to, out, day(ds), m[2])] + ([leg(to, not out, m[4], m[3])] if m[3] else [])
            sumup = "{:,} points for {}, {}.".format((m[0] + m[1]) * people, "1 person" if people == 1 else "%d people" % people, "both ways" if m[3] else "one way")
            text += ["", why] + ["%s, %s: %s each. %s. %s" % (g["day"], g["route"], g["pts"], g["info"], g["url"]) for g in legs] + [sumup]
            cards = "".join('<div style="margin-top:10px"><b style="font-size:17px">%s</b><br>%s<br><span style="background:#d5efd9;color:#174d26;font-weight:bold;border-radius:8px;padding:3px 10px;display:inline-block;margin:6px 0">%s each</span><br><span style="color:#4a5563;font-size:15px">%s</span><br><a href="%s" style="%s;margin-top:8px">See it on Alaska</a></div>' % (e(g["day"]), e(g["route"]), g["pts"], e(g["info"]), e(g["url"]), btn) for g in legs)
            body.append('<div style="border:1px solid #f0c9a8;border-radius:14px;padding:16px 18px;margin:12px 0;background:#fdf9f5"><div style="font-size:14px;font-weight:bold;color:#a8420f">%s</div>%s<div style="margin-top:10px;font-size:15px;color:#4a5563">%s</div></div>' % (e(why), cards, sumup))
        if len(rows) > MAX_ROWS:
            more = "Plus %d more date%s on your Trip Watch page." % (len(rows) - MAX_ROWS, "" if len(rows) == MAX_ROWS + 1 else "s")
            text += ["", more]
            body.append('<p style="font-size:16px">%s</p>' % more)
        if w["kind"] == "once":
            stop = "You asked for just one email about this trip, so I've stopped looking."
            text += [stop]
            body.append('<p style="font-size:15px;color:#4a5563">%s</p>' % e(stop))
    page = SITE + "/#page=tripwatch"
    end = "Seats can go fast, so check Alaska before you make plans or transfer any points."
    foot = "You're getting this because you saved a trip in Trip Watch for Atmos Rewards, part of HRT Pro. To change a trip or stop these emails, open Trip Watch and tap Edit, Pause, or Remove."
    addr = "Yumi Consulting LLC d/b/a Hawaii Reward Travel, Waipahu, HI"
    text += ["", end, "", "See all my trips: " + page, "", "Scottie", "Hawaii Reward Travel", "", foot, addr]
    page_html = ('<div style="background:#eef1f4;padding:20px 10px"><div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1b2430;font-size:17px;line-height:1.5">'
                 '<div style="background:#13202f;padding:18px 24px 20px"><img src="cid:hrtlogo" alt="Scottie&#39;s Hawaii Reward Travel" width="172" height="80" style="width:172px;height:80px;display:block;border:0"><div style="margin-top:16px;font-size:26px;line-height:1.2;font-weight:bold;color:#ffffff">Trip Watch <span style="color:#f5c75a;white-space:nowrap">for Atmos Rewards</span></div></div><div style="height:5px;background:#e8924f"></div>'
                 '<div style="padding:22px 24px 26px"><p style="margin:0 0 6px">%s</p><p style="margin:0;font-size:22px;font-weight:bold">%s</p>%s<p style="margin:22px 0 16px">%s</p><a href="%s" style="%s">See all my trips</a><p style="margin:24px 0 0">Scottie<br>Hawaii Reward Travel</p></div>'
                 '<div style="background:#f6f4f1;padding:16px 24px;font-size:13px;color:#4a5563">%s<br><br>%s</div></div></div>') % (e(hi), e(lead), "".join(body), e(end), page, btn, e(foot), addr)
    return subject, "\n".join(text), page_html


def compare(S, w, old):
    """Notes to keep, and what's worth an email. A note is the lowest price seen for a date, in range or not. Above the
    member's limit it is kept as a minus number, so a date that falls into range is reported as a price drop."""
    now = matches(S, w)
    note = {k: -(m[0] + m[1]) for k, m in matches(S, dict(w, tier=2)).items()}
    note.update({k: m[0] + m[1] for k, m in now.items()})
    if old is None and w["kind"] != "once":
        return note, []
    old, news = old or {}, []
    for k, m in now.items():
        was, cost = old.get(k), m[0] + m[1]
        if was is not None and abs(was) > cost:
            news.append((k, m, "Price drop: was {:,} points{}, now {:,}".format(abs(was), " both ways" if m[3] else "", cost)))
        elif was is None or was < 0:
            news.append((k, m, "Open now" if w["kind"] == "once" else "Seats just opened"))
    return note, news


def api(method="GET", data=None):
    q = urllib.request.Request(SITE + "/api/trip-watch-run", method=method, data=json.dumps(data).encode() if data else None, headers={"authorization": "Bearer " + open(KEY).read().strip(), "content-type": "application/json", "user-agent": "trip-watch"})
    with urllib.request.urlopen(q, timeout=60) as r:
        return json.load(r)


def send(server, sender, to, subject, text, body):
    m = EmailMessage()
    m["From"], m["To"], m["Subject"] = "Scottie at Hawaii Reward Travel <%s>" % sender, ", ".join(to), subject
    if os.environ.get("HRT_REPLY_TO"):
        m["Reply-To"] = os.environ["HRT_REPLY_TO"]
    m.set_content(text)
    m.add_alternative(body, subtype="html")
    logo = os.path.join(HERE, "assets", "trip-watch-logo.png")
    if os.path.exists(logo):
        m.get_payload()[-1].add_related(open(logo, "rb").read(), maintype="image", subtype="png", cid="<hrtlogo>")
    server.send_message(m)


def connect():
    from send_report import SENDER, app_password
    s = smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ssl.create_default_context(), timeout=60)
    s.login(SENDER, app_password())
    return s, SENDER


def test(S):
    """One email to Scottie (the first name on the daily report) through the same steps a member's email takes. The flight and
    its price are real. Yesterday's price is made up, 5,000 points higher, so there is a drop to report. Changes no notes."""
    from send_report import RECIPIENTS
    trips, site = [], "The website link worked."
    try:
        trips = [w for m in api()["members"] if m.get("admin") for w in m["list"] if not w.get("done") and not w.get("off")]
        site += " I found %d saved trip%s to use." % (len(trips), "" if len(trips) == 1 else "s")
    except Exception as x:
        site = "The website link did NOT work (%s), so saved trips can't be read yet." % type(x).__name__
    sample = [dict(id=0, dir="out", tos=[c], when=-1, cab=0, seats=1, tier=0, non=False, air="any", home=False, len=1, kind="keep", name="") for c in ("HND", "LAX", "LAS")]
    for w in trips + sample:
        now = matches(S, w)
        far = sorted((k for k in now if day(k.split("|")[1]) >= today() + D.timedelta(30)), key=lambda k: k.split("|")[1])
        if not far:
            continue
        k = far[0]
        _, news = compare(S, w, {**{x: m[0] + m[1] for x, m in now.items()}, k: -(now[k][0] + now[k][1] + 5000)})
        note = "This is a test. The flight and today's price are real. Yesterday's price is made up. " + site
        subject, text, body = build({"first": "Scottie"}, [(w, news)], note)
        server, sender = connect()
        send(server, sender, RECIPIENTS[:1], subject, text, body)
        server.quit()
        print("trip_watch: test email sent. " + site)
        return
    print("trip_watch: no flight fit the test, nothing sent. " + site)


def main():
    if "--setup" in sys.argv:
        if not os.path.exists(KEY):
            fd = os.open(KEY, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            os.write(fd, secrets.token_urlsafe(48).encode())
            os.close(fd)
        print("fingerprint", hashlib.sha256(open(KEY).read().strip().encode()).hexdigest())
        return
    dry = "--dry-run" in sys.argv
    S = load_seats()
    if "--test" in sys.argv:
        return test(S)
    if os.path.exists(ASK) and not dry:
        os.replace(ASK, ASK + ".done")  # once only, even if the test fails
        try:
            test(S)
        except Exception as x:
            print("trip_watch: test email FAILED,", type(x).__name__, x)
    state = json.load(open(STATE)) if os.path.exists(STATE) else {}
    members, server, sender, sent, bad = api()["members"], None, "", 0, 0
    try:
        for mb in members:
            try:
                if TEST_MODE and not mb.get("admin"):
                    continue
                mine, fresh, groups, done = state.get(mb["id"], {}), {}, [], {}
                for w in mb["list"]:
                    key = "%s:%s" % (w["id"], sig(w))
                    if w.get("done"):
                        continue
                    if w.get("off"):
                        if key in mine:
                            fresh[key] = mine[key]
                        continue
                    if w["when"] != -1 and span(w)[1] < today():
                        done[str(w["id"])] = nice(today())
                        continue
                    price, news = compare(S, w, mine.get(key))
                    fresh[key] = price
                    if news:
                        groups.append((w, news))
                        if w["kind"] == "once":
                            done[str(w["id"])] = nice(today())
                if groups:
                    subject, text, body = build(mb, groups)
                    to = [a for a in dict.fromkeys([mb["m1"], mb["m2"]]) if a]
                    if dry:
                        print("WOULD SEND to %d address(es): %s\n%s\n" % (len(to), subject, text))
                    else:
                        if server is None:
                            server, sender = connect()
                        send(server, sender, to, subject, text, body)
                    sent += 1
                if dry:
                    continue
                state[mb["id"]] = fresh
                with open(STATE + ".tmp", "w") as f:
                    json.dump(state, f)
                os.replace(STATE + ".tmp", STATE)  # saved right after each send, so nobody is emailed twice
                if done:
                    api("POST", {"id": mb["id"], "done": done})
            except Exception as x:  # one member's problem never stops the rest; theirs is tried again tomorrow
                bad += 1
                print("trip_watch: skipped one member,", type(x).__name__)
                if isinstance(x, (smtplib.SMTPServerDisconnected, OSError)):
                    server = None  # sign in again for the next one
    finally:
        if server:
            try:
                server.quit()
            except Exception:
                pass
    print("trip_watch: %d member(s) with trips, %d email(s) %s" % (len(members), sent, "previewed" if dry else "sent"))


if __name__ == "__main__":
    main()
