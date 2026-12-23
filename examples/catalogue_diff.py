"""Compare complete MCP tools/list exports locally. Python 3.10+, standard library."""
import argparse
import json
import sys
from pathlib import Path

MAX_BYTES = 16 * 1024 * 1024
FIELDS = ("inputSchema", "outputSchema", "annotations", "execution")


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate JSON key")
    return obj


def reject_constant(_):
    raise ValueError("non-finite number")


def read(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("snapshot exceeds 16 MiB")
    return catalogue(json.loads(raw, object_pairs_hook=unique, parse_constant=reject_constant))


def catalogue(snapshot):
    pages = snapshot if isinstance(snapshot, list) else [snapshot]
    seen, index = set(), {}
    if not pages:
        raise ValueError("missing pages")
    for number, page in enumerate(pages, 1):
        if not isinstance(page, dict) or "error" in page:
            raise ValueError(f"page {number}: expected successful tools/list response")
        result = page.get("result", page)
        if not isinstance(result, dict) or not isinstance(result.get("tools"), list):
            raise ValueError(f"page {number}: missing tools array")
        cursor = result.get("nextCursor")
        if cursor is not None:
            if not isinstance(cursor, str) or not cursor.strip() or cursor in seen:
                raise ValueError(f"page {number}: invalid or repeated cursor")
            seen.add(cursor)
        if (number < len(pages)) != (cursor is not None):
            raise ValueError(f"page {number}: missing continuation or extra page")
        for tool in result["tools"]:
            if not isinstance(tool, dict):
                raise ValueError(f"page {number}: invalid tool")
            name = tool.get("name")
            if not isinstance(name, str) or not name.strip() or name in index:
                raise ValueError(f"page {number}: missing or duplicate tool name")
            for field in FIELDS:
                if field in tool and not isinstance(tool[field], dict):
                    raise ValueError(f"page {number}: invalid {field}")
            for field in ("inputSchema", "outputSchema"):
                if field == "inputSchema" or field in tool:
                    if tool.get(field, {}).get("type") != "object":
                        raise ValueError(f"page {number}: expected object {field}")
            index[name] = {key: json.dumps(tool[key], sort_keys=True, allow_nan=False)
                           for key in FIELDS if key in tool}
    return index


def compare(before, after):
    changes = {}
    for name in sorted(before.keys() & after.keys()):
        fields = [k for k in FIELDS if before[name].get(k) != after[name].get(k)]
        if fields:
            changes[name] = fields
    return {"before": len(before), "after": len(after),
            "added": sorted(after.keys() - before.keys()),
            "removed": sorted(before.keys() - after.keys()), "changed": changes}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline")
    parser.add_argument("candidate")
    parser.add_argument("--expected-count", type=int)
    parser.add_argument("--strict", action="store_true", help="also flag additions")
    args = parser.parse_args(argv)
    if args.expected_count is not None and args.expected_count < 0:
        parser.error("count must be non-negative")
    try:
        report = compare(read(args.baseline), read(args.candidate))
    except (ValueError, OSError, RecursionError, OverflowError) as error:
        print(f"Invalid export: {error}", file=sys.stderr)
        return 2
    mismatch = args.expected_count is not None and args.expected_count != report["after"]
    report["count_mismatch"] = mismatch
    review = bool(mismatch or report["removed"] or report["changed"] or
                  (args.strict and report["added"]))
    report["review_required"] = review
    print(json.dumps(report, indent=2, sort_keys=True))
    return int(review)


if __name__ == "__main__":
    raise SystemExit(main())
