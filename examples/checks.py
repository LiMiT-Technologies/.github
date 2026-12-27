"""Python 3.10+. Offline by default. Run with --live for six public POSTs."""
import argparse
import json
import urllib.request

CASES = [
    {
        "service": "Bitpont",
        "url": "https://www.bitpont.com/api/v1/agent/tools",
        "body": {
            "product": "swap",
            "q": "swapQuote",
            "limit": 5
        }
    },
    {
        "service": "Bitpont",
        "url": "https://www.bitpont.com/api/v1/agent/tools",
        "body": {
            "product": "bridge",
            "q": "bridgeQuote",
            "limit": 5
        }
    },
    {
        "service": "Bitpont",
        "url": "https://www.bitpont.com/api/v1/agent/tools",
        "body": {
            "product": "earn",
            "q": "earnWalletExposure",
            "limit": 5
        }
    },
    {
        "service": "Bitpont",
        "url": "https://www.bitpont.com/api/v1/agent/tools",
        "body": {
            "product": "perps",
            "q": "perpMarkets",
            "limit": 5
        }
    },
    {
        "service": "BTCMox",
        "url": "https://www.btcmox.com/api/v1/research/bitcoin-fee",
        "body": {
            "vbytes": 140,
            "sat_per_vbyte": 8
        },
        "expected": 1120,
        "unit": "sat"
    },
    {
        "service": "FeuTex",
        "url": "https://feutex.com/api/v1/tools/rectangle-area-calculator/run",
        "body": {
            "w": 5,
            "h": 7
        },
        "expected": 35,
        "unit": "square units"
    }
]

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def check_search(body, response):
    """Require the named capability for the requested product. Never call it."""
    data = response.get("data") if isinstance(response, dict) else None
    items = data.get("items") if isinstance(data, dict) else None
    if not isinstance(items, list) or response.get("state") != "available":
        raise ValueError("tool catalogue unavailable")
    for item in items:
        if (isinstance(item, dict) and item.get("mcp") == "bitpont_" + body["q"]
                and isinstance(item.get("products"), list) and body["product"] in item["products"]):
            return
    raise ValueError("expected capability missing for " + body["product"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    live = parser.parse_args().live
    client = urllib.request.build_opener(NoRedirect)
    agent = "LiMiT-Agent-Lab/1.0 (+https://github.com/LiMiT-Technologies/.github; Python urllib)"
    client.addheaders = [("User-Agent", agent)]
    failed = False
    for case in CASES:
        if not live:
            print(json.dumps(case))
            continue
        request = urllib.request.Request(case["url"], json.dumps(case["body"]).encode(),
                                         {"Content-Type": "application/json", "Accept": "application/json"})
        try:
            with client.open(request, timeout=15) as response:
                raw = response.read(1048577)
                if len(raw) > 1048576:
                    raise ValueError("response exceeds 1 MiB")
                data = json.loads(raw)
                if not isinstance(data, (dict, list)) or not data:
                    raise ValueError("empty or unexpected response")
                if isinstance(data, dict) and (data.get("error") or data.get("ok") is False):
                    raise ValueError("API reported an error")
                if case["service"] == "Bitpont":
                    check_search(case["body"], data)
                print(json.dumps({"case": case, "response": data}))
        except (OSError, ValueError) as error:
            failed = True
            print(json.dumps({"case": case, "error": str(error)}))
    return int(failed)

if __name__ == "__main__":
    raise SystemExit(main())
