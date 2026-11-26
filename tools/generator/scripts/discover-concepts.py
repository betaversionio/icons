# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Find icon *concepts* BetaIcons doesn't have yet, ranked by how much people use them.

usage:
    uv run tools/generator/scripts/discover-concepts.py [--top 200] [--refresh]

Reads concept names, categories and search tags (never artwork) from:
  - Material Symbols metadata (Apache 2.0): ~2,100 names with a popularity score
  - Unicode emoji list + CLDR English keywords (Unicode licence): everyday objects
Downloads them into .cache/sources/ on first run (--refresh to re-download).

Drops glyph-style concepts that don't work as 3D objects (arrows, chevrons, text
formatting, toggles, numbered/"off"/"outline" variants), merges duplicates across
sources, skips what's already in catalog/, and writes .cache/sources/candidates.json
plus a readable candidates.md, both ranked: popular Material concepts interleaved with
emoji objects so a batch isn't all UI.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / ".cache/sources"
SOURCES = {
    "material.json": "https://fonts.google.com/metadata/icons",
    "emoji-test.txt": "https://unicode.org/Public/emoji/latest/emoji-test.txt",
    "cldr-annotations.json": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-full/annotations/en/annotations.json",
}

# Material names that are glyphs/UI furniture rather than objects.
GLYPH = re.compile(
    r"^(arrow|chevron|expand|unfold|keyboard_(arrow|double|return|tab|backspace|capslock|hide|control|option|command)|navigate|first_page|last_page|"
    r"subdirectory|north|south|east|west|turn_|u_turn|merge_type|call_(made|received|split|merge|missed)|trending_(flat|down)|"
    r"format_|align_|border_|vertical_|horizontal_|space_bar|wrap_text|text_|title|short_text|notes|subject|segment|sort|"
    r"view_|splitscreen|grid_|table_rows|calendar_view|dashboard_customize|crop|panorama|flip|rotate|filter_\d|filter_none|"
    r"looks_|exposure|brightness_\d|hdr|timer_\d|\d|mp$|signal_|network_wifi_\d|battery_\d|battery_(alert|unknown|saver|full)|"
    r"radio_button|check_box|indeterminate|toggle|drag_|more_|menu|close|cancel|clear|remove|add_circle|add_box|done|check$|"
    r"star_(half|border|outline|rate)|horizontal|density|line_|linear_scale|maximize|minimize|fullscreen|open_in|launch|"
    r"pivot|swipe|switch_|keyboard$|space_|data_(array|object)|functions|superscript|subscript|strikethrough|"
    r"exposure|blur_|gradient|tonality|vignette|filter_(b_and_w|center|frames|hdr|drama|tilt|vintage)|grain|"
    r"input|output|label|bookmark_(border|added|remove)|sync_(alt|problem|disabled)|refresh|replay|redo|undo|autorenew|cached)"
)
VARIANT = re.compile(r"_(outline|outlined|border|rounded|sharp|alt|off|on|add|remove|disabled|filled|new|outline_blank)$")
# Material categories that are almost all glyphs.
GLYPH_CATEGORIES = {"navigation", "toggle", "editor"}
# Emoji groups that are concrete objects.
EMOJI_GROUPS = {"Animals & Nature", "Food & Drink", "Travel & Places", "Activities", "Objects"}
EMOJI_SKIP_SUBGROUPS = {"sky & weather", "time", "transport-sign", "flag"}


def fetch(refresh: bool) -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        path = CACHE / name
        if refresh or not path.exists():
            req = urllib.request.Request(url, headers={"User-Agent": "betaicons-discover"})
            path.write_bytes(urllib.request.urlopen(req, timeout=60).read())


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def words(text: str) -> set[str]:
    out = set()
    for w in re.split(r"[^a-z0-9]+", text.lower()):
        if len(w) > 2:
            out |= {w, w[:-1] if w.endswith("s") else w}
    return out


# Words too generic to say two concepts are the same thing.
GENERIC = {"account", "manage", "local", "add", "auto", "new", "app", "apps", "mode", "data", "settings", "circle", "box", "square",
           "person", "general", "other", "custom", "public", "active", "today", "month", "range", "long", "list", "more", "all"}


def existing() -> tuple[set[str], set[str]]:
    """Keys and the words that describe icons already in the catalog (keys, tags, category ids)."""
    keys, have = set(), set()
    for f in (ROOT / "catalog").glob("*.json"):
        if f.name.startswith("_"):
            continue
        data = json.loads(f.read_text())
        have |= words(f.stem) | words(data["title"])
        for icon in data["icons"]:
            keys.add(icon["key"])
            have |= words(icon["key"]) | {w for t in icon.get("tags", []) for w in words(t)}
    return keys, have - GENERIC


def material() -> list[dict]:
    data = json.loads((CACHE / "material.json").read_text().split("\n", 1)[1])
    seen, out = set(), []
    for icon in sorted(data["icons"], key=lambda i: -i.get("popularity", 0)):
        name = icon["name"]
        cats = set(icon.get("categories", []))
        if GLYPH.search(name) or cats & GLYPH_CATEGORIES and not cats - GLYPH_CATEGORIES:
            continue
        base = VARIANT.sub("", name)
        base = re.sub(r"_\d+$", "", base)
        key = slug(base)
        if key in seen:
            continue
        seen.add(key)
        out.append({"key": key, "name": base.replace("_", " "), "source": "material", "popularity": icon.get("popularity", 0),
                    "group": sorted(cats)[0] if cats else "", "tags": icon.get("tags", [])[:8]})
    return out


def emoji() -> list[dict]:
    cldr = json.loads((CACHE / "cldr-annotations.json").read_text())["annotations"]["annotations"]
    group = sub = None
    out, seen = [], set()
    for line in (CACHE / "emoji-test.txt").read_text().splitlines():
        if line.startswith("# group:"):
            group = line.split(":", 1)[1].strip()
        elif line.startswith("# subgroup:"):
            sub = line.split(":", 1)[1].strip()
        elif "; fully-qualified" in line and group in EMOJI_GROUPS and sub not in EMOJI_SKIP_SUBGROUPS:
            char = line.split("#", 1)[1].split()[0]
            name = re.sub(r"^E\d+\.\d+ ", "", line.split("#", 1)[1].split(" ", 2)[2]).strip()
            key = slug(name)
            if key in seen or ":" in name:  # skip "family: …" style compounds
                continue
            seen.add(key)
            tags = cldr.get(char, {}).get("default", [])[:8]
            out.append({"key": key, "name": name, "source": "emoji", "emoji": char, "popularity": 0, "group": f"{group} / {sub}", "tags": tags})
    return out


def main() -> None:
    args = sys.argv[1:]
    top = int(args[args.index("--top") + 1]) if "--top" in args else 200
    fetch("--refresh" in args)
    have_keys, have_words = existing()

    mat, emo = material(), emoji()
    by_key = {c["key"]: c for c in mat}
    merged_emoji = []
    for e in emo:  # same concept in both: keep Material's rank, add the emoji and its keywords
        if e["key"] in by_key:
            by_key[e["key"]]["emoji"] = e["emoji"]
            by_key[e["key"]]["tags"] = list(dict.fromkeys(by_key[e["key"]]["tags"] + e["tags"]))[:10]
        else:
            merged_emoji.append(e)

    def have(c: dict) -> bool:
        """Already covered if its key exists, or any meaningful word of its name is one we use."""
        return c["key"] in have_keys or bool((words(c["name"]) - GENERIC) & have_words)

    # Material: also collapse variants of one concept (calendar_today / calendar_month / date_range…)
    # by their first meaningful word, keeping the most popular.
    mat_new, heads = [], set()
    for c in mat:
        if have(c):
            continue
        head = next(iter(sorted(words(c["name"]) - GENERIC, key=c["name"].find)), c["key"])
        if head in heads:
            continue
        heads.add(head)
        mat_new.append(c)

    # Emoji have no usage data; how often the concept shows up in Material's names and tags is a fair
    # proxy (dog, car, pizza: often; dodo: never). Then round-robin across subgroups so no group floods.
    vocab: dict[str, int] = {}
    for c in mat:
        for w in words(c["name"]) | {w for t in c["tags"] for w in words(t)}:
            vocab[w] = vocab.get(w, 0) + 1
    for e in merged_emoji:
        e["score"] = max((vocab.get(w, 0) for w in words(e["name"]) - GENERIC), default=0)
    pool = sorted((e for e in merged_emoji if not have(e) and e["score"] > 0), key=lambda e: -e["score"])
    by_group: dict[str, list[dict]] = {}
    for e in pool:
        by_group.setdefault(e["group"], []).append(e)
    emo_new = []
    while any(by_group.values()):
        for g in list(by_group):
            if by_group[g]:
                emo_new.append(by_group[g].pop(0))
    # Interleave: 3 popular Material concepts, then 2 emoji objects, so batches mix UI and objects.
    ranked, mi, ei = [], 0, 0
    while mi < len(mat_new) or ei < len(emo_new):
        ranked += mat_new[mi : mi + 3]
        ranked += emo_new[ei : ei + 2]
        mi, ei = mi + 3, ei + 2
    for i, c in enumerate(ranked, 1):
        c["rank"] = i

    (CACHE / "candidates.json").write_text(json.dumps(ranked, indent=1, ensure_ascii=False))
    lines = [f"# Icon candidates ({len(ranked)} new concepts; top {top} shown)", "",
             f"Sources: Material Symbols metadata ({len(mat)} after filtering), Unicode emoji objects ({len(emo)}). "
             f"Already in BetaIcons: {len(mat) - len(mat_new)} Material and {len(merged_emoji) - len(emo_new)} emoji concepts.", "",
             "| # | Concept | From | Group | Tags |", "|---:|---|---|---|---|"]
    for c in ranked[:top]:
        src = f"{c['source']}{' ' + c['emoji'] if c.get('emoji') else ''}"
        lines.append(f"| {c['rank']} | {c['name']} | {src} | {c['group']} | {', '.join(c['tags'][:5])} |")
    (CACHE / "candidates.md").write_text("\n".join(lines) + "\n")
    print(f"✔ {len(ranked)} candidate concepts ({len(mat_new)} Material, {len(emo_new)} emoji); top {top} in .cache/sources/candidates.md")


if __name__ == "__main__":
    main()
