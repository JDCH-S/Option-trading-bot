"""Writes POSTING.md (captions and schedule) from the rendered groups' results."""
import json
WHEN = {"A": "Thu 24 Dec, 12:00", "B": "Thu 24 Dec, 19:00", "C": "Fri 25 Dec, 12:00", "D": "Fri 25 Dec, 19:00", "E": "Sat 26 Dec, 12:00", "F": "Sat 26 Dec, 19:00", "G": "Sun 27 Dec, 12:00", "H": "Sun 27 Dec, 19:00"}
o = ["# Posting kit", "", "Post each video to YouTube Shorts, TikTok and Instagram Reels at the same time. Times are Brussels time.", ""]
seen = []
for g, w in WHEN.items():
    d = json.load(open(f"out/group-{g}.json")); c = d["countries"]; seen += c
    assert len(d["through"]) == 3 and sum(e["k"] == "out" for e in d["events"]) == d["n"] - 1
    o += [f"## Group {g}: {w}", "", f"**Title:** {c[0]}, {c[1]} or {c[2]}: who enters 2027 first? (Group {g})", "",
          f"**Caption:** 195 countries. Only one enters 2027 first. Group {g}: is yours in it? 👀 " + ", ".join(c) + ". #flags #countries #2027 #simulation", "",
          "**Pinned comment:** Which country are you from? Real physics, nobody picks the winner. 🌍", ""]
assert len(seen) == len(set(seen)) == 195
open("POSTING.md", "w").write("\n".join(o)); print("ok, 195 unique countries")
