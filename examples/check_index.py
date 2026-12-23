"""Check a services.json snapshot against simple llms.txt list links offline."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


def check(data, index):
    rows = data.get("services") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a nonempty services array")
    links = Counter(re.findall(r"^[-*] +\[[^\]\n]+\]\((https://[^\s()]+)\)", index, re.M))
    ids, urls = set(), set()
    for n, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            raise ValueError(f"Invalid record {n}")
        key, url = row.get("id"), row.get("markdown")
        if not isinstance(key, str) or not key.strip() or key in ids:
            raise ValueError(f"Missing or duplicate ID at record {n}")
        if not isinstance(url, str) or not re.fullmatch(r"https://[^\s()]+", url):
            raise ValueError(f"Expected HTTPS at record {n}")
        parts = urlsplit(url)
        if not parts.hostname or parts.username is not None or url in urls:
            raise ValueError(f"Invalid or duplicate URL at record {n}")
        if links[url] != 1:
            raise ValueError(f"Record {n} has {links[url]} index entries, expected one")
        ids.add(key)
        urls.add(url)
    return len(ids)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("index", type=Path)
    args = parser.parse_args()
    try:
        count = check(json.loads(args.catalog.read_text("utf-8-sig")),
                      args.index.read_text("utf-8-sig"))
    except (ValueError, OSError) as exc:
        parser.exit(1, f"{exc}\n")
    print(f"{count} services each have one index entry")
