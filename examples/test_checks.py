import unittest

from checks import CASES, check_search


class PublicSearch(unittest.TestCase):
    def test_exact_lookup_per_product(self):
        searches = [case["body"] for case in CASES if case["service"] == "Bitpont"]
        self.assertEqual([(case["product"], case["q"]) for case in searches], [
            ("swap", "swapQuote"), ("bridge", "bridgeQuote"),
            ("earn", "earnWalletExposure"), ("perps", "perpMarkets"),
        ])
        for body in searches:
            hit = {"mcp": "bitpont_" + body["q"], "products": [body["product"]]}
            check_search(body, {"state": "available", "data": {"items": [{}, hit]}})

    def test_unavailable_missing_or_different_product(self):
        wrong_product = {"mcp": "bitpont_swapQuote", "products": ["bridge"]}
        wrong_tool = {"mcp": "bitpont_other", "products": ["swap"]}
        for response in (
            None, {},
            {"state": "unavailable", "data": {"items": []}},
            {"state": "available", "data": {"items": [wrong_product]}},
            {"state": "available", "data": {"items": []}},
            {"state": "available", "data": {"items": [wrong_tool]}},
        ):
            with self.subTest(response=response), self.assertRaises(ValueError):
                check_search(CASES[0]["body"], response)
