"""Print one URL-based MCP configuration fragment without installing anything."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

INDEX = Path(__file__).with_name("servers.json")
PUBLIC = {"data", "research", "energy", "documentation", "utilities"}
OTHER = {"full", "adaptive", "wallet"}


def load_index():
    data = json.loads(INDEX.read_text(encoding="utf-8"))
    if data["version"] != 1 or data["transport"] != "streamable-http":
        raise ValueError("unrecognized index")
    result, urls = {}, set()
    for entry in data["servers"]:
        key, url = entry["id"], entry["url"]
        if not key or key in result or url in urls or entry["scope"] not in PUBLIC | OTHER:
            raise ValueError("duplicate or invalid entry")
        for value in (url, entry["docs"]):
            address = urlsplit(value)
            if (address.scheme != "https" or not address.hostname or
                    address.netloc != address.hostname or address.query or address.fragment):
                raise ValueError("expected a direct HTTPS URL without credentials")
        result[key] = entry
        urls.add(url)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("server", nargs="?", help="omit for a list of IDs")
    parser.add_argument("--include-wallet-capable", action="store_true",
                        help="allow printing a connection that may expose wallet operations")
    args = parser.parse_args()
    entries = load_index()
    if not args.server:
        for name, item in entries.items():
            print(name, item["scope"], item["docs"], sep="\t")
        return
    if args.server not in entries:
        parser.error("unknown server ID")
    entry = entries[args.server]
    if entry["scope"] not in PUBLIC and not args.include_wallet_capable:
        parser.error("review permissions or select bitpont-discovery for limited reads")
    print(json.dumps({"mcpServers": {args.server: {"url": entry["url"]}}}, indent=2))


if __name__ == "__main__":
    main()
