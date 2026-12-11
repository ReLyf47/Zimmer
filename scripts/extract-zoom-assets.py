#!/usr/bin/env python3
"""
Extract official Zoom Workplace 6.5.11 SVG/PNG assets from /opt/zoom/zoom
embedded Qt QRC resource tables into public/zoom-assets/.
"""

import json
import mmap
import os
import re
import struct
import zlib
from pathlib import Path

ZOOM_BIN = "/opt/zoom/zoom"
PLT_ADDR = 0x11787670
TEXT_START = 0x05EEA000
TEXT_SIZE = 0x0B896F65
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "zoom-assets"

PREFIX_MAP = [
    ("/images/workplace/caption/", "workplace/"),
    ("/images/NewToolbar/", "toolbar/"),
    ("/images/topbar/", "topbar/"),
    ("/images/PT/", "pt/"),
    ("/images/NewSettings/", "settings/"),
    ("/images/MeetingInfoPanel/", "info/"),
    ("/images/Participants/", "participants/"),
    ("/images/video/", "video/"),
    ("/images/AI/", "ai/"),
    ("/images/Annotate/", "annotate/"),
    ("/images/NewPTUI/tab/", "tab/"),
    ("/images/NewPTUI/chat/LeftSidebarTabIcon/", "chat/"),
    ("/images/NewPTUI/icon/", "ptui-icon/"),
    ("/images/NewPTUI/mainframe/", "mainframe/"),
    ("/images/audio/", "audio/"),
]

EXTRA_EXACT = {
    "/images/icon_setting_home_normal.svg": "pt/icon_setting_home_normal.svg",
    "/images/icon_setting_home_hover.svg": "pt/icon_setting_home_hover.svg",
    "/images/icon_setting_home_pressed.svg": "pt/icon_setting_home_pressed.svg",
}


def find_qrc_trees(mm: mmap.mmap):
    data = mm[TEXT_START : TEXT_START + TEXT_SIZE]
    trees = []
    for m in re.finditer(rb"[\xe8\xe9]", data):
        i = m.start()
        if i + 5 > len(data):
            continue
        rel = struct.unpack_from("<i", data, i + 1)[0]
        va = TEXT_START + i
        if va + 5 + rel == PLT_ADDR:
            chunk = mm[va - 64 : va]
            rsi = rdx = rcx = edi = None
            for off in range(len(chunk) - 6):
                b0, b1, b2 = chunk[off], chunk[off + 1], chunk[off + 2]
                if b0 == 0x48 and b1 == 0x8D and b2 in (0x35, 0x15, 0x0D):
                    disp = struct.unpack_from("<i", chunk, off + 3)[0]
                    target = (va - 64 + off + 7) + disp
                    if b2 == 0x35:
                        rsi = target
                    elif b2 == 0x15:
                        rdx = target
                    elif b2 == 0x0D:
                        rcx = target
                elif b0 == 0xBF and off + 5 <= len(chunk):
                    edi = struct.unpack_from("<I", chunk, off + 1)[0]
            if rsi and rdx and rcx:
                trees.append((va, edi or 3, rsi, rdx, rcx))
    return trees


def parse_qrc(mm: mmap.mmap, version: int, tree_off: int, name_off: int, data_off: int):
    entry_size = 22 if version >= 2 else 14
    files = {}

    def walk(node: int, prefix: str):
        off = tree_off + node * entry_size
        name_idx = struct.unpack_from(">I", mm, off)[0]
        flags = struct.unpack_from(">H", mm, off + 4)[0]
        if flags & 2:
            child_count = struct.unpack_from(">I", mm, off + 6)[0]
            first_child = struct.unpack_from(">I", mm, off + 10)[0]
            if node == 0:
                name = ""
            else:
                nlen = struct.unpack_from(">H", mm, name_off + name_idx)[0]
                name = mm[
                    name_off + name_idx + 6 : name_off + name_idx + 6 + nlen * 2
                ].decode("utf-16-be", "ignore")
            cur = (prefix + "/" + name) if name else prefix
            for c in range(first_child, first_child + child_count):
                walk(c, cur)
        else:
            nlen = struct.unpack_from(">H", mm, name_off + name_idx)[0]
            name = mm[
                name_off + name_idx + 6 : name_off + name_idx + 6 + nlen * 2
            ].decode("utf-16-be", "ignore")
            d_idx = struct.unpack_from(">I", mm, off + 10)[0]
            d_len = struct.unpack_from(">I", mm, data_off + d_idx)[0]
            files[prefix + "/" + name] = (flags, data_off + d_idx + 4, d_len)

    try:
        walk(0, "")
    except Exception:
        pass
    return files


def map_dest(qrc_path: str):
    if qrc_path in EXTRA_EXACT:
        return EXTRA_EXACT[qrc_path]
    for src_prefix, dst_prefix in PREFIX_MAP:
        if qrc_path.startswith(src_prefix):
            rel = qrc_path[len(src_prefix) :]
            if rel.lower().endswith((".svg", ".png")):
                return dst_prefix + rel
    return None


def main():
    if not os.path.exists(ZOOM_BIN):
        raise SystemExit(f"Missing {ZOOM_BIN}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(ZOOM_BIN, "rb") as f:
        mm = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
        trees = find_qrc_trees(mm)
        print(f"Found {len(trees)} QRC resource trees")
        all_files = {}
        for _, ver, rsi, rdx, rcx in trees:
            all_files.update(parse_qrc(mm, ver, rsi, rdx, rcx))
        print(f"Indexed {len(all_files)} embedded resource entries")

        manifest = []
        svg_count = 0
        png_count = 0
        for qrc_path, (flags, doff, dlen) in sorted(all_files.items()):
            rel_dest = map_dest(qrc_path)
            if not rel_dest:
                continue
            raw = mm[doff : doff + dlen]
            if flags & 1:
                try:
                    payload = zlib.decompress(raw[4:])
                except Exception as exc:
                    print(f"WARN decompress failed for {qrc_path}: {exc}")
                    continue
            else:
                payload = raw

            dest_path = OUT_DIR / rel_dest
            dest_path.parent.mkdir(parents=True, exist_ok=True)
            dest_path.write_bytes(payload)
            manifest.append(rel_dest)
            if rel_dest.endswith(".svg"):
                svg_count += 1
            elif rel_dest.endswith(".png"):
                png_count += 1

    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps({"count": len(manifest), "assets": manifest}, indent=2))
    print(f"Extracted {len(manifest)} assets ({svg_count} SVG, {png_count} PNG) to {OUT_DIR}")


if __name__ == "__main__":
    main()
