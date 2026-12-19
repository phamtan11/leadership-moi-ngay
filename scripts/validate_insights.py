#!/usr/bin/env python3
"""Kiểm tra data/insights.json trước khi dùng.

Kiểm tra: đủ trường, id không trùng, chủ đề và loại nguồn hợp lệ, mọi link là https,
mỗi bài có trích dẫn, câu chuyện có nguồn, và tranh có file ảnh (cả bản nhỏ) thật sự tồn tại.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data" / "insights.json").read_text(encoding="utf-8"))
errors = []
topics = {t["id"] for t in data["topics"]}
types = set(data["sourceTypes"])
ids = set()
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
FOCUS = re.compile(r"^\d{1,3}% \d{1,3}%$")
FILE = re.compile(r"^[a-z0-9-]+$")


def need(obj, fields, where):
    for f in fields:
        if not obj.get(f):
            errors.append(f"{where}: thiếu '{f}'")


def https(url, where):
    if not str(url or "").startswith("https://"):
        errors.append(f"{where}: link phải là https ({url!r})")


for k in ("museum", "license"):
    if not (data.get("artCredit") or {}).get(k):
        errors.append(f"artCredit: thiếu '{k}'")

for n, ins in enumerate(data["insights"]):
    where = ins.get("id", f"#{n}")
    need(ins, ("id", "topic", "title", "explanation", "action", "question", "source", "quote", "story", "art"), where)
    if ins.get("id") in ids:
        errors.append(f"{where}: id bị trùng")
    ids.add(ins.get("id"))
    if ins.get("topic") not in topics:
        errors.append(f"{where}: chủ đề '{ins.get('topic')}' không có trong topics")

    src = ins.get("source") or {}
    need(src, ("type", "name", "url"), f"{where}.source")
    if src.get("type") not in types:
        errors.append(f"{where}: loại nguồn '{src.get('type')}' không hợp lệ")
    https(src.get("url"), f"{where}.source")

    quote = ins.get("quote") or {}
    need(quote, ("text", "original", "by", "where", "url"), f"{where}.quote")
    https(quote.get("url"), f"{where}.quote")

    story = ins.get("story") or {}
    need(story, ("label", "title", "text", "source"), f"{where}.story")
    need(story.get("source") or {}, ("name", "url"), f"{where}.story.source")
    https((story.get("source") or {}).get("url"), f"{where}.story.source")

    art = ins.get("art") or {}
    need(art, ("file", "w", "h", "tone", "title", "titleVi", "artist", "date", "series", "url", "alt", "why"), f"{where}.art")
    https(art.get("url"), f"{where}.art")
    if not HEX.match(str(art.get("tone", ""))):
        errors.append(f"{where}.art: tone phải có dạng #rrggbb")
    if "focus" in art and not FOCUS.match(str(art["focus"])):
        errors.append(f"{where}.art: focus phải có dạng '50% 50%'")
    name = str(art.get("file", ""))
    if not FILE.match(name):
        errors.append(f"{where}.art: tên file '{name}' chỉ nên gồm a-z, 0-9 và '-'")
    else:
        for p in (ROOT / "assets" / "art" / f"{name}.jpg", ROOT / "assets" / "art" / "thumb" / f"{name}.jpg"):
            if not p.is_file():
                errors.append(f"{where}.art: không thấy file {p.relative_to(ROOT)}")

for t in sorted(topics):
    n = sum(1 for x in data["insights"] if x.get("topic") == t)
    print(f"  {t:16} {n} insight")
print(f"Tổng: {len(data['insights'])} insight")
if errors:
    print("\nLỖI:\n  " + "\n  ".join(errors))
    sys.exit(1)
print("OK")
