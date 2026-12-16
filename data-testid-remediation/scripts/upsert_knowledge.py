#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Upsert one knowledge section into a stack reference file.

Identical bodies are rejected across files so shared knowledge is stored once
(in references/common.md). Same heading + same body is a no-op.
"""

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REF_DIR = ROOT / "references"


def safe_stack(name: str) -> str:
    return re.sub(r"[^a-z0-9-]+", "-", name.strip().lower()).strip("-")


def normalize_heading(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip()).lower()


def parse(path: Path):
    if not path.exists():
        return [], []
    preamble, sections = [], []
    current = None
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            current = {"heading": line[3:].strip(), "body": []}
            sections.append(current)
        elif current is None:
            preamble.append(line)
        else:
            current["body"].append(line)
    return preamble, sections


def body_text(lines) -> str:
    return "\n".join(lines).strip()


def all_sections():
    for path in sorted(REF_DIR.glob("*.md")):
        _, sections = parse(path)
        for section in sections:
            yield path, section, body_text(section["body"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stack", help="common, vue2, vue3, react, miniprogram, or a new stack name")
    ap.add_argument("--heading", help="section heading (deduped after whitespace/case normalisation)")
    ap.add_argument("--text", help="section body as a string")
    ap.add_argument("--file", help="read section body from a UTF-8 file")
    ap.add_argument("--dry-run", action="store_true", help="print the action without writing")
    ap.add_argument("--list", action="store_true", help="list stacks and their section headings")
    args = ap.parse_args()

    if args.list:
        for path in sorted(REF_DIR.glob("*.md")):
            _, sections = parse(path)
            print(f"{path.stem}: " + (", ".join(s["heading"] for s in sections) or "(no sections)"))
        return

    if not args.stack or not args.heading:
        sys.exit("--stack and --heading are required unless --list is used")

    if bool(args.text) == bool(args.file):
        sys.exit("provide exactly one of --text or --file")

    body = Path(args.file).read_text(encoding="utf-8") if args.file else args.text
    body = body.strip()
    if not body:
        sys.exit("section body is empty")

    stack = safe_stack(args.stack)
    if not stack:
        sys.exit("--stack must contain at least one letter or digit")

    target = REF_DIR / f"{stack}.md"
    if stack != "common":
        for path, section, existing in all_sections():
            if existing == body and path.name != target.name:
                sys.exit(
                    f"duplicate body already in {path.name}#{section['heading']}; "
                    "move shared knowledge to common.md or edit the existing section"
                )

    preamble, sections = parse(target)
    wanted = normalize_heading(args.heading)
    match = next((s for s in sections if normalize_heading(s["heading"]) == wanted), None)

    if match:
        if body_text(match["body"]) == body:
            print(f"unchanged {target.name}#{match['heading']}")
            return
        action = "updated"
        match["heading"] = args.heading.strip()
        match["body"] = body.splitlines()
    else:
        action = "added"
        sections.append({"heading": args.heading.strip(), "body": body.splitlines()})

    if args.dry_run:
        print(f"dry-run {action} {target.name}#{args.heading.strip()}")
        return

    target.parent.mkdir(parents=True, exist_ok=True)
    out = list(preamble)
    if out and out[-1] != "":
        out.append("")
    for section in sections:
        out.extend([f"## {section['heading']}", ""])
        out.extend(section["body"])
        out.append("")
    target.write_text("\n".join(out).rstrip() + "\n", encoding="utf-8")
    print(f"{action} {target.name}#{args.heading.strip()}")


if __name__ == "__main__":
    main()
