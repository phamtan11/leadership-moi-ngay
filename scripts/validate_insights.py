#!/usr/bin/env python3
"""Kiểm tra data/insights.json trước khi dùng.

Kiểm tra: đủ trường, id không trùng, chủ đề và loại nguồn hợp lệ, mọi link là https,
mỗi bài có trích dẫn, câu chuyện có nguồn, tranh có file ảnh (cả bản nhỏ) đúng kích thước khai báo,
và bài mới (có addedOn) phải có hồ sơ kiểm chứng trong docs/kiem-chung/<id>.md.
"""
import json
import re
import struct
import sys
from datetime import date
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
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def jpeg_size(path):
    """Đọc (rộng, cao) từ header JPEG, không cần thư viện ngoài."""
    with open(path, "rb") as f:
        if f.read(2) != b"\xff\xd8":
            return None
        while True:
            b = f.read(1)
            while b and b != b"\xff":
                b = f.read(1)
            while b == b"\xff":
                b = f.read(1)
            if not b:
                return None
            marker = b[0]
            if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
                continue
            seg_len = struct.unpack(">H", f.read(2))[0]
            if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
                h, w = struct.unpack(">xHH", f.read(5))
                return w, h
            f.seek(seg_len - 2, 1)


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
    if "addedOn" in ins:
        added = str(ins["addedOn"])
        if not DATE.match(added):
            errors.append(f"{where}: addedOn phải có dạng YYYY-MM-DD ({added!r})")
        elif added > date.today().isoformat():
            errors.append(f"{where}: addedOn {added} ở tương lai")
        if not (ROOT / "docs" / "kiem-chung" / f"{ins.get('id')}.md").is_file():
            errors.append(f"{where}: bài mới cần hồ sơ kiểm chứng docs/kiem-chung/{ins.get('id')}.md")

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
        full = ROOT / "assets" / "art" / f"{name}.jpg"
        if full.is_file():
            size = jpeg_size(full)
            if size != (art.get("w"), art.get("h")):
                errors.append(f"{where}.art: w×h khai báo {art.get('w')}×{art.get('h')} khác file thật {size}")

for t in sorted(topics):
    n = sum(1 for x in data["insights"] if x.get("topic") == t)
    print(f"  {t:16} {n} insight")
print(f"Tổng: {len(data['insights'])} insight, {sum(1 for x in data['insights'] if 'addedOn' in x)} bài có addedOn")
if errors:
    print("\nLỖI:\n  " + "\n  ".join(errors))
    sys.exit(1)
print("OK")
