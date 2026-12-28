#!/usr/bin/env python3
"""Add bilingual showcase media or validate the site."""

import argparse
import html
import ipaddress
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
CATALOG = Path("data/demos.json")
LIMIT = 50_000_000
IMAGE_TYPES = {".png", ".jpg", ".jpeg", ".webp", ".svg"}
REPO_NAMES = {
    "Generalized-Kalman-Filtering-for-Robotics",
    "All-Kalman-Filters-for-Quadruped-Robots",
    "MKCIKF-Matlab",
    "VINS-mobile-Android",
    "maniskill_myws",
    "IEKF-Matlab",
    "Cassie-IEKF",
    "Camera-and-hand-eye-calibrationn",
    "DMKCIEKF-OE",
    "bundle-adjustment",
}
ORG = "https://github.com/State-Estimation"
PUBLIC = {
    ORG, "https://state-estimation.github.io/",
    "https://github.com/MR-Chou-SH/BCI_Intelligent_Robot",
    "https://github.com/MR-Chou-SH/BCI_Intelligent_Robot/releases/tag/ssvep-20261211-v1",
    "https://huggingface.co/qjybit/pi05-kitchen-bci-v4",
    "https://huggingface.co/datasets/qjybit/kitchen-bci-v4",
} | {f"{ORG}/{name}" for name in REPO_NAMES}

def load_denylist(path=None):
    """Read one private term per line. An explicit file must exist."""
    if path is None:
        path = ROOT / ".privacy-denylist.txt"
        if not path.exists():
            return ()
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    return tuple(unicodedata.normalize("NFKC", term).casefold()
                 for line in lines if (term := line.strip()) and not term.startswith("#"))


URL = re.compile(r"""https?://[^\s<>"'`\])}]+""", re.I)
IPV6 = re.compile(r"(?<![\w:])(?:[\da-f]{0,4}:){2,7}[\da-f]{0,4}(?![\w:])", re.I)
SENSITIVE = re.compile(
    r"(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w.])"
    r"|\b[\w.+-]+@[\w.-]+\.\w+\b|\b(?:s3|oss|gs|ssh|file|sftp)://"
    r"|/(?:home|mnt)/|~/|\bcpfs\b|\bmain[.]pdf\b"
    r"|\b(?:localhost|port)\s*[:= ]\s*\d+|\[[\da-f:]*:[\da-f:]+\]"
    r"|passw(?:or)?d"
    r"""|(?:pwd|secret|access[_-]?key|api[_-]?key|private[_-]?key|access[_-]?token)["']?\s*[:=]\s*\S+"""
    r"""|\btoken["']?\s*[:=]\s*["'][^"']+"""
    r"|\b[\w.-]+@[\w.-]+:|\b(?:ssh|scp)\s+\S+",
    re.I,
)


def contains_ipv6(line):
    for candidate in IPV6.findall(line):
        try:
            ipaddress.IPv6Address(candidate)
        except ValueError:
            continue
        return True
    return False


def scan(text, name, terms=()):
    normalized = unicodedata.normalize("NFKC", html.unescape(unquote(text)))
    # The SVG namespace identifies the format and is never fetched.
    normalized = re.sub(r'\bxmlns="http://www\.w3\.org/2000/svg"', "", normalized)
    for n, line in enumerate(normalized.splitlines(), 1):
        # Only exact published URLs are exempt, never whole domains or lines.
        links = URL.findall(line)
        if any(url not in PUBLIC for url in links):
            raise ValueError(f"{name}, line {n}: unapproved external URL")
        line = URL.sub("", line).casefold()
        if SENSITIVE.search(line) or contains_ipv6(line) or any(word in line for word in terms):
            raise ValueError(f"{name}, line {n}: restricted content")


def check(condition, message):
    if not condition:
        raise ValueError(message)


def localized(value):
    return isinstance(value, dict) and all(
        isinstance(value.get(key), str) and value[key].strip() for key in ("zh", "en")
    )


def inspect_data(value, paths):
    if isinstance(value, list):
        for child in value:
            inspect_data(child, paths)
    elif isinstance(value, dict):
        if "zh" in value or "en" in value:
            check(localized(value), "Missing or empty translation")
        for key, child in value.items():
            if key in {"src", "poster"}:
                check(isinstance(child, str) and child.startswith(("media/", "projects/")),
                      "Invalid media reference")
                paths.add(Path(child))
            elif key in {"url", "github"}:
                check(child in PUBLIC, "Unapproved link")
            inspect_data(child, paths)
    elif isinstance(value, str) and value.startswith(("media/", "projects/")):
        paths.add(Path(value))


def validate(data, root=ROOT, terms=()):
    scan(json.dumps(data, ensure_ascii=False, indent=2), CATALOG, terms)
    paths = set()
    inspect_data(data, paths)
    check(data["meta"]["github"] == ORG, "Invalid organization")
    check(len(data["repos"]) == len(REPO_NAMES)
          and {repo["name"] for repo in data["repos"]} == REPO_NAMES,
          "Public repository list changed")
    tracks = {}
    for track in data["tracks"]:
        tid = track["id"]
        check(re.fullmatch(r"[a-z][a-z0-9_-]*", tid) and tid not in tracks,
              "Invalid or duplicate track id")
        check(track["status"] in data["meta"]["statuses"] and track["status"] != "all",
              "Unknown track status")
        check(set(track["tags"]) <= data["meta"]["categories"].keys(), "Unknown category")
        check(all(isinstance(track[key], list) for key in
                  ("videos", "figures", "findings", "metrics", "tables", "links", "tags", "upcomingSlots")),
              "Track arrays are required")
        check(track["videos"] or track["figures"], "A track needs a video or figure")
        check(all(localized(track[key]) for key in ("name", "description", "summary")),
              "Track copy needs both languages")
        if tid == "reanchor":
            check(track["status"] == "anonymous" and not track["links"],
                  "Anonymous preview must have no external links")
            check(not URL.search(json.dumps(track)) and not re.search(
                r'"(?:authors?|institutions?|bibtex|affiliations?|doi|pdf|homepage|logo)"\s*:', json.dumps(track), re.I),
                "Anonymous preview cannot contain attribution or external links")
            check(track["lab"]["src"] == "projects/reanchor-geometry-lab.html",
                  "Unexpected geometry lab")
        for kind in ("videos", "figures"):
            ids = set()
            for item in track[kind]:
                src = Path(item["src"])
                check(src.parent == Path("media") / tid and item["id"] not in ids,
                      "Incorrect media folder or duplicate id")
                ids.add(item["id"])
                check(localized(item["title"]) and localized(item["caption"]),
                      "Media title and caption need both languages")
                if kind == "videos":
                    check(src.suffix == ".mp4" and Path(item["poster"]) ==
                          src.parent / "posters" / (src.stem + ".jpg"), "Missing or mismatched poster")
                else:
                    check(src.suffix.lower() in IMAGE_TYPES, "Unsupported figure type")
        clips = {video["id"] for video in track["videos"]}
        tracks[tid] = clips
        if "cover" in track:
            check(track["cover"]["video"] in clips, "Missing cover video")
        if "comparison" in track:
            for side in ("before", "after"):
                check(track["comparison"][side]["video"] in clips, "Missing comparison clip")

    check(data["heroReel"], "Empty reel")
    for item in data["heroReel"]:
        check(item["video"] in tracks.get(item["track"], ()), "Missing reel video")
    for relative in paths:
        path = root / relative
        check(".." not in relative.parts and path.resolve().is_relative_to(root)
              and path.is_file() and not path.is_symlink(), "Missing or unsafe media: " + str(relative))

    text_files = [root / "index.html", root / "README.md", root / CATALOG]
    for folder in ("css", "js", "projects"):
        text_files.extend(p for p in (root / folder).rglob("*") if p.is_file())
    for path in text_files:
        if path.name == ".privacy-denylist.txt" or path.suffix.lower() == ".svg":
            continue
        source = path.read_text(encoding="utf-8")
        scan(source, path.relative_to(root), terms)
        if path.name == "reanchor-geometry-lab.html":
            check(not URL.search(source), "The anonymous lab must stay self-contained")
    for path in root.rglob("*"):
        relative = path.relative_to(root)
        if any(part.startswith(".") for part in relative.parts) or not path.is_file():
            continue
        check(path.stat().st_size < LIMIT, "File must be smaller than 50 MB: " + str(relative))
        if path.suffix.lower() == ".svg":
            check_svg(path, terms)
    for relative in paths:
        check((root / relative).stat().st_size in range(1, LIMIT), "Empty or oversized media")
    return paths


def check_svg(path, terms=()):
    source = path.read_text(encoding="utf-8")
    check(not re.search(r"<(?:script|foreignObject|!DOCTYPE)|\bon\w+\s*=|(?:href|url)\s*[=(]",
                        source, re.I), "Only self-contained static SVG figures are allowed")
    scan(re.sub(r'\sxmlns(?::\w+)?="[^"]+"', "", source), path.name, terms)


def ffmpeg(source, target, *options):
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-n",
                    "-i", str(source), "-map_metadata", "-1", *options, str(target)], check=True)


def add(args, data, terms):
    track = next((t for t in data["tracks"] if t["id"] == args.track), None)
    check(track, "Unknown track")
    source = args.src.resolve()
    check(source.is_file(), "Source must be a file")
    stem = args.id or source.stem
    check(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]*", stem),
          "Use --id with letters, digits, underscores or hyphens")
    video = args.type == "video"
    suffix = ".mp4" if video else source.suffix.lower()
    check(video or suffix in IMAGE_TYPES, "Unsupported figure type")
    folder = Path("media") / track["id"]
    dest = folder / (stem + suffix)
    files = [dest]
    item = {"id": stem, "src": dest.as_posix()}
    if video:
        poster = folder / "posters" / (stem + ".jpg")
        item["poster"] = poster.as_posix()
        files.append(poster)
    for field in ("title", "caption"):
        item[field] = {key: getattr(args, f"{field}_{key}").strip() for key in ("zh", "en")}
    scan(json.dumps(item, ensure_ascii=False), "new entry", terms)
    for relative in files:
        path = ROOT / relative
        check(path.resolve().is_relative_to(ROOT) and not path.exists() and not path.is_symlink(),
              "Destination exists or is unsafe")
    track[args.type + "s"].append(item)
    created = []
    with tempfile.TemporaryDirectory(dir=ROOT, prefix=".import-") as tmp:
        work = Path(tmp)
        output = work / dest.name
        if video:
            ffmpeg(source, output, "-map", "0:v:0", "-map", "0:a:0?",
                   "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264",
                   "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart")
            ffmpeg(output, work / poster.name, "-frames:v", "1", "-q:v", "2")
        else:
            check(source.stat().st_size < LIMIT, "Figure too large")
            if suffix == ".svg":
                check_svg(source, terms)
            shutil.copyfile(source, output)
        try:
            for relative in files:
                target = ROOT / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                target.hardlink_to(work / target.name)
                created.append(target)
            validate(data, terms=terms)
            new_catalog = work / CATALOG.name
            new_catalog.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                                   encoding="utf-8")
            new_catalog.replace(ROOT / CATALOG)
        except BaseException:
            for path in created:
                path.unlink()
            raise
    print("Added", dest)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    mode = cli.add_mutually_exclusive_group(required=True)
    mode.add_argument("--validate", action="store_true")
    mode.add_argument("--type", choices=("video", "figure"))
    cli.add_argument("--denylist", type=Path, metavar="PATH",
                     help="Private terms file (defaults to .privacy-denylist.txt if present)")
    cli.add_argument("--track")
    cli.add_argument("--src", type=Path)
    cli.add_argument("--id", help="Output filename stem and media id")
    for field in ("title", "caption"):
        for language in ("zh", "en"):
            cli.add_argument(f"--{field}-{language}")
    args = cli.parse_args()
    if args.type and not all((args.track, args.src, args.title_zh, args.title_en,
                              args.caption_zh, args.caption_en)):
        cli.error("Provide a track, source, and titles and captions in both languages")
    try:
        data = json.loads((ROOT / CATALOG).read_text(encoding="utf-8"))
        terms = load_denylist(args.denylist)
        paths = validate(data, terms=terms)
        if args.type:
            add(args, data, terms)
        else:
            print(f"OK · {len(data['tracks'])} tracks · {len(paths)} media references · "
                  "0 errors · 0 text privacy violations")
    except (KeyError, TypeError, OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Validation or import failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
