"""LiMiT Quant public feed monitor. Python 3.10+. Never unlocks or trades."""
import argparse
import datetime as dt
import json
import re
import urllib.request

URL = "https://www.limitquant.com/api/tickets"
UTC = dt.timezone.utc


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def summarize(payload, now):
    if not isinstance(payload, dict) or not isinstance(payload.get("as_of"), str):
        raise ValueError("missing timestamp")
    stamp = dt.datetime.fromisoformat(payload["as_of"].removesuffix("Z") +
                                     ("+00:00" if payload["as_of"].endswith("Z") else ""))
    if stamp.tzinfo is None or now.tzinfo is None:
        raise ValueError("timezone required")
    stamp = stamp.astimezone(UTC)
    if stamp > now or stamp.date() != now.astimezone(UTC).date():
        raise ValueError("future or stale UTC snapshot")
    rows = payload.get("tickets")
    if not isinstance(rows, list) or not rows:
        raise ValueError("no tickets")
    pairs = set()
    for row in rows:
        if not isinstance(row, dict) or row.get("status") != "LOCKED":
            raise ValueError("unexpected ticket status")
        pair = row.get("pair")
        if not isinstance(pair, str) or not re.fullmatch(r"[A-Z0-9]{2,12}/[A-Z0-9]{2,12}", pair):
            raise ValueError("unexpected pair format")
        pairs.add(pair)
    return {"source": URL, "as_of": stamp.isoformat(), "ticket_count": len(rows),
            "pairs": sorted(pairs), "access": "locked"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="read the public feed once")
    args = parser.parse_args()
    now = dt.datetime.now(UTC)
    sample = {"as_of": now.isoformat(), "tickets": [{"pair": "BTC/USD", "status": "LOCKED"}]}
    try:
        if args.live:
            with urllib.request.build_opener(NoRedirect).open(URL, timeout=12) as response:
                raw = response.read(262145)
                if len(raw) > 262144:
                    raise ValueError("oversized response")
                sample = json.loads(raw)
        result = summarize(sample, dt.datetime.now(UTC))
        result["mode"] = "public" if args.live else "synthetic"
        print(json.dumps(result))
    except (OSError, ValueError, OverflowError, RecursionError):
        parser.exit(1, "Feed unavailable or outside the expected public schema. No report generated.\n")


if __name__ == "__main__":
    main()
