#!/usr/bin/env python3
"""Emails Wayfinder results to members as soon as they are ready. Runs on Scottie's Mac mini every 2 minutes.

  python3 wayfinder_mail.py --test      send one sample email to Scottie (the first name on the daily report)
  python3 wayfinder_mail.py --dry-run   show what is waiting, send nothing
  python3 wayfinder_mail.py             send what is waiting

It uses the same sender as the daily report and the same private key as the Trip Watch job (tripwatch_key.txt).
Both stay on this Mac. The website writes each email. This only sends it.
"""
import os, sys, json, ssl, smtplib, urllib.request, datetime as D
from email.message import EmailMessage

HERE = os.environ.get("HRT_TRACKER") or os.path.expanduser("~/award-tracker")
sys.path.insert(0, HERE)
SITE = os.environ.get("HRT_SITE") or "https://tools.hawaiirewardtravel.com"
SENT = os.path.join(HERE, "wayfinder_sent.json")


def call(body=None):
    with open(os.path.join(HERE, "tripwatch_key.txt"), encoding="utf-8") as f:
        key = f.read().strip()
    q = urllib.request.Request(SITE + "/api/wayfinder-run", data=json.dumps(body).encode() if body else None,
                               headers={"authorization": "Bearer " + key, "content-type": "application/json", "user-agent": "hrt-wayfinder-mail/1"})
    with urllib.request.urlopen(q, timeout=60) as r:
        return json.load(r)


def connect():
    from send_report import SENDER, app_password
    s = smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ssl.create_default_context(), timeout=60)
    s.login(SENDER, app_password())
    return s, SENDER


def message(sender, m):
    e = EmailMessage()
    e["From"], e["To"], e["Subject"] = "Scottie at Hawaii Reward Travel <%s>" % sender, m["to"], m["subject"]
    e.set_content(m["text"])
    e.add_alternative(m["html"], subtype="html")
    return e


def main():
    if "--test" in sys.argv:
        from send_report import RECIPIENTS
        call()  # proves the website link works before anything is sent
        server, sender = connect()
        server.send_message(message(sender, {"to": RECIPIENTS[0], "subject": "Test: Wayfinder results email", "text": "This is a test. Wayfinder can email results.\n", "html": "<p>This is a test. Wayfinder can email results.</p>"}))
        server.quit()
        return print("wayfinder: test sent")
    try:
        with open(SENT) as f:
            done = json.load(f)
    except (OSError, ValueError):
        done = []
    d = call()
    waiting = [m for m in d["mails"] if m["id"] not in done]
    if "--dry-run" in sys.argv:
        for m in waiting:
            print(m["subject"] + "\n" + m["text"])
        return print("wayfinder: %d waiting, nothing sent" % len(waiting))
    sent = [m["id"] for m in d["mails"] if m["id"] in done]
    clear, server = list(d["drop"]) + [m["id"] for m in d["mails"] if m["id"] in done], None
    try:
        for m in waiting:
            if server is None:
                server, sender = connect()
            try:
                server.send_message(message(sender, m))
            except (smtplib.SMTPRecipientsRefused, smtplib.SMTPDataError, ValueError) as x:
                print(D.datetime.now().strftime("%Y-%m-%d %H:%M"), "wayfinder: one address was refused (%s)" % type(x).__name__)
                clear.append(m["id"])  # a bad address would fail forever. The result is still on the member's dashboard.
                continue
            done.append(m["id"])
            clear.append(m["id"])
            sent.append(m["id"])
            with open(SENT, "w") as f:
                json.dump(done[-500:], f)
            print(D.datetime.now().strftime("%Y-%m-%d %H:%M"), "wayfinder: 1 result emailed")
    finally:
        if server is not None:
            try:
                server.quit()
            except smtplib.SMTPException:
                pass
        if clear:
            r = call({"ids": clear, "sent": sent})
            if r.get("report"):  # once, after the first 5 member searches: how long the wait really is
                from send_report import RECIPIENTS
                s, sender = connect()
                s.send_message(message(sender, {"to": RECIPIENTS[0], "subject": "Wayfinder: how long results really take", "text": r["report"], "html": "<p>" + r["report"].replace("\n\n", "</p><p>") + "</p>"}))
                s.quit()


def still_here():
    """Tells the watchdog service this Mac is up and could reach the website. If these stop, the service emails Scottie."""
    try:
        with open(os.path.join(HERE, "heartbeat_url.txt"), encoding="utf-8") as f:
            url = f.read().strip()
        if url.startswith("https://hc-ping.com/"):
            urllib.request.urlopen(url, timeout=20).close()
    except OSError:
        pass


main()
if "--test" not in sys.argv and "--dry-run" not in sys.argv:
    still_here()
