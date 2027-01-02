#!/usr/bin/env python3
"""Sends Scottie an iMessage for each new dashboard message. Runs on his Mac mini every 2 minutes.

  python3 inbox_to_imessage.py --test      send one sample iMessage to Scottie
  python3 inbox_to_imessage.py --dry-run   show what is waiting, send nothing
  python3 inbox_to_imessage.py             send what is waiting

It uses the same private key as the Trip Watch job (tripwatch_key.txt), which stays on this Mac.
The number or email to text goes in inbox_to.txt in the same folder. No number is written in this file.
Only Scottie ever gets these. It never texts a member.

Each message shows the member's phone number, so Scottie can tap it and text them back himself. The number comes from
member_phones.csv in the same folder (columns: email, phone, type), which Ops keeps up to date from the master sheet.
That file stays on this Mac. A member who isn't on it still comes through, with a note that says so.
"""
import os, sys, csv, json, subprocess, urllib.request, datetime as D

HERE = os.environ.get("HRT_TRACKER") or os.path.expanduser("~/award-tracker")
SITE = os.environ.get("HRT_SITE") or "https://tools.hawaiirewardtravel.com"
SENT = os.path.join(HERE, "inbox_sent.json")
TOP = "/*/*/*/ FROM THE DASHBOARD /*/*/*/"
END = "/*/*/*/*/*/*/*/*/*/*/*/*/*/*/*/"
SCRIPT = '''on run argv
  tell application "Messages"
    set s to 1st account whose service type = iMessage
    send (item 2 of argv) to participant (item 1 of argv) of s
  end tell
end run'''


def read(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        return f.read().strip()


def call(body=None):
    q = urllib.request.Request(SITE + "/api/inbox-run", data=json.dumps(body).encode() if body else None,
                               headers={"authorization": "Bearer " + read("tripwatch_key.txt"), "content-type": "application/json", "user-agent": "hrt-inbox/1"})
    with urllib.request.urlopen(q, timeout=30) as r:
        return json.load(r)


def phone(email):
    """The member's number and phone type, or a plain note when we don't have it."""
    try:
        with open(os.path.join(HERE, "member_phones.csv"), encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                r = {str(k).strip().lower(): str(v or "").strip() for k, v in r.items()}
                if email and r.get("email", "").lower() == email.lower() and r.get("phone"):
                    return "Text them back: %s (%s)" % (r["phone"], "iPhone" if r.get("type", "").lower() == "iphone" else "Android")
    except OSError:
        pass
    return "No phone number on file for them."


def words(m):
    when = D.datetime.fromtimestamp(m["at"] / 1000).strftime("%b %-d, %-I:%M %p")
    out = [TOP, m["name"] + ", " + when]
    if m.get("about"):
        out.append(m["about"])
    if m.get("text"):
        out.append('"' + m["text"] + '"')
    if m.get("photo"):
        out.append("(They added a photo. It's in your inbox.)")
    if m.get("tried"):
        out.append('The AI passed this on. It said: "' + m["tried"] + '"')
    return "\n".join(out + [m.get("call") or phone(m.get("email", "")), "Don't reply to this message. It only comes back to you.", END])


def send(text):
    subprocess.run(["osascript", "-e", SCRIPT, read("inbox_to.txt"), text], check=True, timeout=40, capture_output=True)


def main():
    if "--test" in sys.argv:
        send(words({"at": D.datetime.now().timestamp() * 1000, "name": "Test Member", "about": "About my Sample Travel Card", "text": "This is only a test.", "call": "Text them back: (their number shows here)"}))
        return print("inbox: test sent")
    try:
        done = json.load(open(SENT))
    except (OSError, ValueError):
        done = []
    waiting, dry = call()["messages"], "--dry-run" in sys.argv
    for m in waiting:
        if m["id"] in done:
            continue
        if dry:
            print(words(m) + "\n")
            continue
        send(words(m))            # if this fails, the message stays on the list and goes out next time
        done.append(m["id"])
        json.dump(done[-500:], open(SENT, "w"))
    if waiting and not dry:
        call({"ids": [m["id"] for m in waiting if m["id"] in done]})
        print(D.datetime.now().strftime("%Y-%m-%d %H:%M"), "inbox: %d handled" % len(waiting))


main()
