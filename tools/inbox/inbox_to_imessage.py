#!/usr/bin/env python3
"""Sends Scottie an iMessage for each new dashboard message. Runs on his Mac mini every 2 minutes.

  python3 inbox_to_imessage.py --test      send one sample iMessage to Scottie
  python3 inbox_to_imessage.py --dry-run   show what is waiting, send nothing
  python3 inbox_to_imessage.py             send what is waiting

It uses the same private key as the Trip Watch job (tripwatch_key.txt), which stays on this Mac.
The number or email to text goes in inbox_to.txt in the same folder. No number is written in this file.
Only Scottie ever gets these. It never texts a member.
"""
import os, sys, json, subprocess, urllib.request, datetime as D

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


def words(m):
    when = D.datetime.fromtimestamp(m["at"] / 1000).strftime("%b %-d, %-I:%M %p")
    out = [TOP, m["name"] + ", " + when]
    if m.get("about"):
        out.append(m["about"])
    if m.get("text"):
        out.append('"' + m["text"] + '"')
    if m.get("photo"):
        out.append("(They added a photo. It's in your inbox.)")
    return "\n".join(out + ["Answer: " + SITE + "/#go=coach", END])


def send(text):
    subprocess.run(["osascript", "-e", SCRIPT, read("inbox_to.txt"), text], check=True, timeout=40, capture_output=True)


def main():
    if "--test" in sys.argv:
        send(words({"at": D.datetime.now().timestamp() * 1000, "name": "Test Member", "about": "About my Sample Travel Card", "text": "This is only a test."}))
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
