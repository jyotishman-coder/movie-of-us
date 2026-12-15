#!/usr/bin/env python3
"""Movie Of Us review checker (team only; runs on the server, never served to the web).

    python3 reviews.py                 list reviews waiting to be checked
    python3 reviews.py all             list every review
    python3 reviews.py publish <id>    show it on the site
    python3 reviews.py hide <id>       take it off the site

<id> can be the first few characters shown in the list.

THE RULE: publish every genuine review, whatever its star rating. Hide a review only because of
its CONTENT (rude words, someone's private details, spam, or not about the movie), never because
the rating is low. Hiding bad ratings is illegal under consumer-protection law (e.g. the US FTC
rule on fake reviews and review suppression) and makes the average dishonest.
A hidden review's stars still count in the average; only its words are kept off the site.
"""
import json
import os
import sys
import time

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "db.json")


def load():
    with open(DB_PATH, encoding="utf-8") as f:
        return json.load(f)


def save(db):
    tmp = DB_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=1)
    os.replace(tmp, DB_PATH)


def show(r):
    when = time.strftime("%d %b %Y", time.localtime(r["at"] / 1000))
    text = r.get("text") or "(no text)"
    shown = "text shown" if r.get("showText") else "stars only (customer said don't show text)"
    print("%s  %-9s  %s  %s, %s, order %s" % (r["id"][:8], r["status"], "*" * r["rating"] + "." * (5 - r["rating"]),
                                              r["name"], when, r.get("orderId")))
    print("          \"%s\"  [%s]\n" % (text, shown))


def find(db, prefix):
    hits = [r for k, r in db.get("reviews", {}).items() if k.startswith(prefix)]
    if len(hits) != 1:
        sys.exit("No single review matches '%s' (%d found)." % (prefix, len(hits)))
    return hits[0]


def main(args):
    db = load()
    rv = db.get("reviews", {})
    cmd = args[0] if args else "pending"
    if cmd in ("pending", "all"):
        items = sorted(rv.values(), key=lambda r: -r["at"])
        if cmd == "pending":
            items = [r for r in items if r["status"] == "pending"]
        if not items:
            print("No %s reviews." % ("waiting" if cmd == "pending" else ""))
        for r in items:
            show(r)
        return
    if cmd in ("publish", "hide") and len(args) == 2:
        r = find(db, args[1])
        r["status"] = "published" if cmd == "publish" else "hidden"
        r["checkedAt"] = int(time.time() * 1000)
        save(db)
        print("Review %s is now %s." % (r["id"][:8], r["status"]))
        return
    print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
